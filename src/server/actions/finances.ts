"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseAmountToCents } from "@/lib/money";
import { validateTransfer } from "@/lib/transfers";
import { getAccountBalances } from "@/server/balances";
import { fail, succeed, type ActionState } from "@/server/action-state";

const SOURCE_TYPES = ["CASH", "CHECKING"] as const;

const potSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome da caixinha").max(60),
});

const movementSchema = z.object({
  potId: z.string().min(1, "Escolha a caixinha"),
  accountId: z.string().min(1, "Escolha a conta"),
  amount: z.string().min(1, "Informe o valor"),
  date: z.string().optional(),
});

const idSchema = z.object({ id: z.string().min(1) });

const reserveSchema = z.object({
  id: z.string().min(1),
  reserve: z.enum(["true", "false"]),
});

function revalidateFinancePages() {
  revalidatePath("/finances");
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/budgets");
  revalidatePath("/health");
}

function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function resolveDate(raw: FormDataEntryValue | null): Date {
  const value = typeof raw === "string" ? raw : "";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayISO();
  return new Date(`${iso}T12:00:00Z`);
}

export async function savePotAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = potSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const rawGoal = formData.get("goal");
  const goalText = typeof rawGoal === "string" ? rawGoal.trim() : "";
  let goalCents: number | null = null;

  if (goalText) {
    const value = parseAmountToCents(goalText);
    if (value === null || value <= 0) {
      return fail("Informe uma meta válida. Use o formato 1.234,56");
    }
    goalCents = value;
  }

  const reserveValue = formData.get("reserve");
  const reserve = reserveValue === "on" || reserveValue === "true";

  if (parsed.data.id) {
    const updated = await prisma.account.updateMany({
      where: {
        id: parsed.data.id,
        userId: user.id,
        type: "SAVINGS",
      },
      data: {
        name: parsed.data.name,
        goalCents,
        reserve,
      },
    });
    if (updated.count === 0) return fail("Caixinha não encontrada");

    revalidateFinancePages();
    return succeed("Caixinha atualizada");
  }

  await prisma.account.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      type: "SAVINGS",
      // Caixinha criada pela tela começa zerada. O dinheiro entra por transferência.
      initialBalanceCents: 0,
      goalCents,
      reserve,
    },
  });

  revalidateFinancePages();
  return succeed("Caixinha criada");
}

export async function archivePotAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = idSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return fail("Caixinha não encontrada");

  const balances = await getAccountBalances(user.id);
  const pot = balances.find(
    (account) =>
      account.id === parsed.data.id && account.type === "SAVINGS",
  );

  if (!pot) return fail("Caixinha não encontrada");
  if (pot.balanceCents !== 0) {
    return fail("Resgate o saldo da caixinha antes de arquivar");
  }

  // Arquivamos em vez de excluir para manter o histórico de lançamentos.
  await prisma.account.updateMany({
    where: {
      id: parsed.data.id,
      userId: user.id,
      type: "SAVINGS",
    },
    data: { archived: true },
  });

  revalidateFinancePages();
  return succeed("Caixinha arquivada");
}

export async function setPotReserveAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = reserveSchema.safeParse({
    id: formData.get("id"),
    reserve: formData.get("reserve"),
  });

  if (!parsed.success) return fail("Caixinha não encontrada");

  const reserve = parsed.data.reserve === "true";
  const updated = await prisma.account.updateMany({
    where: {
      id: parsed.data.id,
      userId: user.id,
      type: "SAVINGS",
    },
    data: { reserve },
  });

  if (updated.count === 0) return fail("Caixinha não encontrada");

  revalidateFinancePages();
  return succeed(
    reserve ? "Caixinha marcada como reserva" : "Reserva desmarcada",
  );
}

export async function depositToPotAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = movementSchema.safeParse({
    potId: formData.get("potId"),
    accountId: formData.get("accountId"),
    amount: formData.get("amount"),
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const amountCents = parseAmountToCents(parsed.data.amount);
  if (amountCents === null) {
    return fail("Valor inválido. Use o formato 1.234,56");
  }

  const [pot, source] = await Promise.all([
    prisma.account.findFirst({
      where: {
        id: parsed.data.potId,
        userId: user.id,
        type: "SAVINGS",
        archived: false,
      },
      select: { id: true, name: true },
    }),
    prisma.account.findFirst({
      where: {
        id: parsed.data.accountId,
        userId: user.id,
        archived: false,
        type: { in: [...SOURCE_TYPES] },
      },
      select: { id: true, name: true },
    }),
  ]);

  if (!pot) return fail("Caixinha não encontrada");
  if (!source) return fail("Conta de origem não encontrada");

  const balances = await getAccountBalances(user.id);
  const sourceBalance =
    balances.find((account) => account.id === source.id)?.balanceCents ?? 0;

  const validation = validateTransfer({
    amountCents,
    fromAccountId: source.id,
    toAccountId: pot.id,
    fromBalanceCents: sourceBalance,
  });
  if (!validation.ok) return fail(validation.message);

  await prisma.entry.create({
    data: {
      userId: user.id,
      accountId: source.id,
      transferAccountId: pot.id,
      kind: "TRANSFER",
      amountCents,
      date: resolveDate(formData.get("date")),
      description: `Guardar em ${pot.name}`,
    },
  });

  revalidateFinancePages();
  return succeed(`Valor guardado em ${pot.name}`);
}

export async function withdrawFromPotAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = movementSchema.safeParse({
    potId: formData.get("potId"),
    accountId: formData.get("accountId"),
    amount: formData.get("amount"),
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const amountCents = parseAmountToCents(parsed.data.amount);
  if (amountCents === null) {
    return fail("Valor inválido. Use o formato 1.234,56");
  }

  const [pot, destination] = await Promise.all([
    prisma.account.findFirst({
      where: {
        id: parsed.data.potId,
        userId: user.id,
        type: "SAVINGS",
        archived: false,
      },
      select: { id: true, name: true },
    }),
    prisma.account.findFirst({
      where: {
        id: parsed.data.accountId,
        userId: user.id,
        archived: false,
        type: { in: [...SOURCE_TYPES] },
      },
      select: { id: true, name: true },
    }),
  ]);

  if (!pot) return fail("Caixinha não encontrada");
  if (!destination) return fail("Conta de destino não encontrada");

  const balances = await getAccountBalances(user.id);
  const potBalance =
    balances.find((account) => account.id === pot.id)?.balanceCents ?? 0;

  const validation = validateTransfer({
    amountCents,
    fromAccountId: pot.id,
    toAccountId: destination.id,
    fromBalanceCents: potBalance,
  });
  if (!validation.ok) return fail(validation.message);

  await prisma.entry.create({
    data: {
      userId: user.id,
      accountId: pot.id,
      transferAccountId: destination.id,
      kind: "TRANSFER",
      amountCents,
      date: resolveDate(formData.get("date")),
      description: `Resgatar de ${pot.name}`,
    },
  });

  revalidateFinancePages();
  return succeed(`Valor resgatado de ${pot.name}`);
}
