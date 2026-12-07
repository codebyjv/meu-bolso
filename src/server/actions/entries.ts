"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseAmountToCents } from "@/lib/money";
import { fail, succeed, type ActionState } from "@/server/action-state";

const entrySchema = z.object({
  id: z.string().optional(),
  accountId: z.string().min(1, "Escolha uma conta"),
  categoryId: z.string().optional(),
  kind: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
  amount: z.string().min(1, "Informe o valor"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  description: z.string().trim().min(2, "Informe uma descrição").max(200),
});

function revalidateMoneyPages() {
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/budgets");
}

export async function saveEntryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = entrySchema.safeParse({
    id: formData.get("id") || undefined,
    accountId: formData.get("accountId"),
    categoryId: formData.get("categoryId") || undefined,
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    date: formData.get("date"),
    description: formData.get("description"),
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
  if (parsed.data.kind !== "TRANSFER" && parsed.data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, userId: user.id },
      select: { id: true },
    });
    if (!category) return fail("Categoria não encontrada");
    categoryId = category.id;
  }

  const data = {
    accountId: account.id,
    categoryId,
    kind: parsed.data.kind,
    amountCents: Math.abs(amountCents),
    date: new Date(`${parsed.data.date}T12:00:00Z`),
    description: parsed.data.description,
  };

  if (parsed.data.id) {
    const updated = await prisma.entry.updateMany({
      where: { id: parsed.data.id, userId: user.id },
      data,
    });
    if (updated.count === 0) return fail("Lançamento não encontrado");
  } else {
    await prisma.entry.create({ data: { ...data, userId: user.id } });
  }

  revalidateMoneyPages();
  return succeed(parsed.data.id ? "Lançamento atualizado" : "Lançamento criado");
}

export async function deleteEntryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/entries?aviso=demo");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.entry.deleteMany({ where: { id, userId: user.id } });
  revalidateMoneyPages();
}
