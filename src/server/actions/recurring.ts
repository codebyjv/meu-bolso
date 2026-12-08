"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { formatDateBR } from "@/lib/format";
import { parseAmountToCents } from "@/lib/money";
import {
  firstOccurrenceOnOrAfter,
  nextOccurrence,
  parseDateOnly,
  startOfDayUTC,
  toDateKey,
} from "@/lib/recurring";
import { fail, succeed, type ActionState } from "@/server/action-state";

const recurringRuleSchema = z.object({
  id: z.string().optional(),
  accountId: z.string().min(1, "Escolha uma conta"),
  categoryId: z.string().optional(),
  description: z
    .string()
    .trim()
    .min(2, "Informe uma descrição")
    .max(200, "A descrição pode ter no máximo 200 caracteres"),
  amount: z.string().min(1, "Informe o valor"),
  kind: z.enum(["INCOME", "EXPENSE"]),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  interval: z.coerce
    .number({ invalid_type_error: "Intervalo inválido" })
    .int("O intervalo deve ser um número inteiro")
    .min(1, "O intervalo mínimo é 1")
    .max(365, "O intervalo máximo é 365"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de início inválida").optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de término inválida").optional(),
  autoPost: z.string().optional(),
});

function revalidateRecurringPages() {
  revalidatePath("/recurring");
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/budgets");
  revalidatePath("/insights");
  revalidatePath("/health");
}

function readId(formData: FormData): string {
  return String(formData.get("id") ?? "").trim();
}

async function findOwnedRule(userId: string, id: string) {
  if (!id) return null;
  return prisma.recurringRule.findFirst({ where: { id, userId } });
}

export async function saveRecurringRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = recurringRuleSchema.safeParse({
    id: formData.get("id") || undefined,
    accountId: formData.get("accountId"),
    categoryId: formData.get("categoryId") || undefined,
    description: formData.get("description"),
    amount: formData.get("amount"),
    kind: formData.get("kind"),
    frequency: formData.get("frequency"),
    interval: formData.get("interval"),
    startDate: formData.get("startDate") || undefined,
    endDate: formData.get("endDate") || undefined,
    autoPost: formData.get("autoPost") || undefined,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const amountCents = parseAmountToCents(parsed.data.amount);
  if (amountCents === null || amountCents === 0) {
    return fail("Valor inválido. Use o formato 1.234,56");
  }

  const account = await prisma.account.findFirst({
    where: { id: parsed.data.accountId, userId: user.id },
    select: { id: true },
  });
  if (!account) return fail("Conta não encontrada");

  let categoryId: string | null = null;
  if (parsed.data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, userId: user.id },
      select: { id: true, kind: true },
    });
    if (!category) return fail("Categoria não encontrada");
    if (category.kind !== parsed.data.kind) {
      return fail("A categoria escolhida não combina com o tipo da regra");
    }
    categoryId = category.id;
  }

  const existing = parsed.data.id
    ? await findOwnedRule(user.id, parsed.data.id)
    : null;
  if (parsed.data.id && !existing) return fail("Regra não encontrada");

  const parsedStart = parsed.data.startDate ? parseDateOnly(parsed.data.startDate) : null;
  if (parsed.data.startDate && !parsedStart) return fail("Data de início inválida");

  const parsedEnd = parsed.data.endDate ? parseDateOnly(parsed.data.endDate) : null;
  if (parsed.data.endDate && !parsedEnd) return fail("Data de término inválida");

  const today = startOfDayUTC(new Date());
  const startDate = parsedStart ?? existing?.startDate ?? today;

  if (parsedEnd && parsedEnd.getTime() < startDate.getTime()) {
    return fail("A data de término precisa ser depois do início");
  }

  const autoPost = parsed.data.autoPost === "on";
  const shared = {
    accountId: account.id,
    categoryId,
    description: parsed.data.description,
    amountCents: Math.abs(amountCents),
    kind: parsed.data.kind,
    frequency: parsed.data.frequency,
    interval: parsed.data.interval,
    startDate,
    endDate: parsedEnd,
    autoPost,
  };

  if (existing) {
    const scheduleChanged =
      toDateKey(existing.startDate) !== toDateKey(startDate) ||
      existing.frequency !== parsed.data.frequency ||
      existing.interval !== parsed.data.interval;

    let nextRunDate = existing.nextRunDate;
    if (scheduleChanged) {
      nextRunDate = firstOccurrenceOnOrAfter(
        startDate,
        parsed.data.frequency,
        parsed.data.interval,
        today,
      );
    } else if (startOfDayUTC(nextRunDate).getTime() < startDate.getTime()) {
      nextRunDate = startDate;
    }

    const ended = Boolean(parsedEnd && nextRunDate.getTime() > parsedEnd.getTime());

    await prisma.recurringRule.update({
      where: { id: existing.id },
      data: {
        ...shared,
        nextRunDate,
        ...(ended ? { active: false } : {}),
      },
    });

    revalidateRecurringPages();
    return succeed("Regra atualizada");
  }

  await prisma.recurringRule.create({
    data: {
      ...shared,
      userId: user.id,
      nextRunDate: startDate,
      active: true,
    },
  });

  revalidateRecurringPages();
  return succeed("Regra criada");
}

/** Pausa uma regra ativa ou retoma uma pausada. */
export async function toggleRecurringRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const rule = await findOwnedRule(user.id, readId(formData));
  if (!rule) return fail("Regra não encontrada");

  if (rule.active) {
    await prisma.recurringRule.update({
      where: { id: rule.id },
      data: { active: false },
    });
    revalidateRecurringPages();
    return succeed("Regra pausada");
  }

  const today = startOfDayUTC(new Date());
  let nextRunDate = startOfDayUTC(rule.nextRunDate);

  // Ao retomar, evita gerar de uma vez todo o histórico pausado.
  if (nextRunDate.getTime() < today.getTime()) {
    nextRunDate = firstOccurrenceOnOrAfter(
      rule.startDate,
      rule.frequency,
      rule.interval,
      today,
    );
  }

  if (rule.endDate && nextRunDate.getTime() > startOfDayUTC(rule.endDate).getTime()) {
    return fail("Esta regra já chegou à data de término. Edite o término para retomar.");
  }

  await prisma.recurringRule.update({
    where: { id: rule.id },
    data: { active: true, nextRunDate },
  });
  revalidateRecurringPages();
  return succeed("Regra retomada");
}

/** Marca a próxima ocorrência como pulada e avança o calendário da regra. */
export async function skipNextRecurringAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const rule = await findOwnedRule(user.id, readId(formData));
  if (!rule) return fail("Regra não encontrada");

  const skipDate = startOfDayUTC(rule.nextRunDate);
  const endDate = rule.endDate ? startOfDayUTC(rule.endDate) : null;

  if (endDate && skipDate.getTime() > endDate.getTime()) {
    return fail("Esta regra não tem próximas ocorrências");
  }

  const nextRunDate = nextOccurrence(
    skipDate,
    rule.frequency,
    rule.interval,
    startOfDayUTC(rule.startDate).getUTCDate(),
  );
  const ended = Boolean(endDate && nextRunDate.getTime() > endDate.getTime());
  const label = formatDateBR(skipDate);

  await prisma.$transaction([
    prisma.recurringSkip.upsert({
      where: { ruleId_date: { ruleId: rule.id, date: skipDate } },
      create: { ruleId: rule.id, date: skipDate },
      update: {},
    }),
    prisma.recurringRule.update({
      where: { id: rule.id },
      data: {
        nextRunDate,
        ...(ended ? { active: false } : {}),
      },
    }),
  ]);

  revalidateRecurringPages();
  return succeed(`Ocorrência de ${label} pulada`);
}

/** Encerra a regra: mantém o histórico e para de gerar lançamentos. */
export async function endRecurringRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const rule = await findOwnedRule(user.id, readId(formData));
  if (!rule) return fail("Regra não encontrada");

  const today = startOfDayUTC(new Date());
  const existingEnd = rule.endDate ? startOfDayUTC(rule.endDate) : null;
  const endDate = existingEnd && existingEnd.getTime() < today.getTime() ? existingEnd : today;

  await prisma.recurringRule.update({
    where: { id: rule.id },
    data: { active: false, endDate },
  });

  revalidateRecurringPages();
  return succeed("Regra encerrada");
}

/** Exclui a regra. Os lançamentos já gerados continuam no histórico. */
export async function deleteRecurringRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const result = await prisma.recurringRule.deleteMany({
    where: { id: readId(formData), userId: user.id },
  });
  if (result.count === 0) return fail("Regra não encontrada");

  revalidateRecurringPages();
  return succeed("Regra excluída");
}
