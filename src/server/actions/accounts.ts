"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseAmountToCents } from "@/lib/money";
import { fail, succeed, type ActionState } from "@/server/action-state";

const accountSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome da conta").max(60),
  type: z.enum(["CASH", "CHECKING", "CREDIT"]),
  initialBalance: z.string().optional(),
});

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/settings");
}

export async function saveAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = accountSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance") || undefined,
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

  const data = {
    name: parsed.data.name,
    type: parsed.data.type,
    initialBalanceCents,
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
