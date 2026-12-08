"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseAmountToCents } from "@/lib/money";
import { fail, succeed, type ActionState } from "@/server/action-state";

const accountSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome da conta").max(60),
  type: z.enum(["CASH", "CHECKING", "CREDIT", "SAVINGS"]),
  initialBalance: z.string().optional(),
  goal: z.string().optional(),
  reserve: z.string().optional(),
});

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/finances");
  revalidatePath("/settings");
}

export async function saveAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = accountSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance") || undefined,
    goal: formData.get("goal") || undefined,
    reserve: formData.get("reserve") || undefined,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const initialBalanceCents = parsed.data.initialBalance
    ? parseAmountToCents(parsed.data.initialBalance)
    : 0;

  if (initialBalanceCents === null) {
    return fail("Saldo inicial inválido");
  }

  const isSavings = parsed.data.type === "SAVINGS";
  let goalCents: number | null = null;

  if (isSavings && parsed.data.goal?.trim()) {
    const value = parseAmountToCents(parsed.data.goal);
    if (value === null || value <= 0) {
      return fail("Informe uma meta válida. Use o formato 1.234,56");
    }
    goalCents = value;
  }

  const data = {
    name: parsed.data.name,
    type: parsed.data.type,
    // Caixinha criada por aqui também começa zerada: o dinheiro entra por
    // transferência na tela de Finanças.
    initialBalanceCents: isSavings ? 0 : initialBalanceCents,
    goalCents,
    reserve: isSavings && parsed.data.reserve === "on",
  };

  if (parsed.data.id) {
    const updated = await prisma.account.updateMany({
      where: { id: parsed.data.id, userId: user.id },
      data,
    });
    if (updated.count === 0) return fail("Conta não encontrada");
  } else {
    await prisma.account.create({ data: { ...data, userId: user.id } });
  }

  revalidateAll();
  return succeed("Conta salva");
}

export async function archiveAccountAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/settings?aviso=demo");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Nunca deixa o usuário sem conta ativa.
  const active = await prisma.account.count({
    where: { userId: user.id, archived: false },
  });
  if (active <= 1) return;

  await prisma.account.updateMany({
    where: { id, userId: user.id },
    data: { archived: true },
  });
  revalidateAll();
}
