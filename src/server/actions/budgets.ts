"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseAmountToCents } from "@/lib/money";
import { fail, succeed, type ActionState } from "@/server/action-state";

const budgetSchema = z.object({
  categoryId: z.string().min(1, "Escolha uma categoria"),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido"),
  limit: z.string().min(1, "Informe o limite"),
});

export async function saveBudgetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = budgetSchema.safeParse({
    categoryId: formData.get("categoryId"),
    month: formData.get("month"),
    limit: formData.get("limit"),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const limitCents = parseAmountToCents(parsed.data.limit);
  if (limitCents === null || limitCents <= 0) {
    return fail("Limite inválido. Use o formato 1.234,56");
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, userId: user.id, kind: "EXPENSE" },
    select: { id: true },
  });
  if (!category) return fail("Categoria de despesa não encontrada");

  await prisma.budget.upsert({
    where: {
      userId_categoryId_month: {
        userId: user.id,
        categoryId: category.id,
        month: parsed.data.month,
      },
    },
    create: {
      userId: user.id,
      categoryId: category.id,
      month: parsed.data.month,
      limitCents,
    },
    update: { limitCents },
  });

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return succeed("Orçamento salvo");
}

export async function deleteBudgetAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/budgets?aviso=demo");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.budget.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

/** Copia os orçamentos do mês anterior para o mês informado. */
export async function copyBudgetsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/budgets?aviso=demo");
  const month = String(formData.get("month") ?? "");
  const previous = String(formData.get("previous") ?? "");
  if (!/^\d{4}-\d{2}$/.test(month) || !/^\d{4}-\d{2}$/.test(previous)) return;

  const budgets = await prisma.budget.findMany({
    where: { userId: user.id, month: previous },
    select: { categoryId: true, limitCents: true },
  });
  if (budgets.length === 0) return;

  await prisma.$transaction(
    budgets.map((budget) =>
      prisma.budget.upsert({
        where: {
          userId_categoryId_month: {
            userId: user.id,
            categoryId: budget.categoryId,
            month,
          },
        },
        create: {
          userId: user.id,
          categoryId: budget.categoryId,
          month,
          limitCents: budget.limitCents,
        },
        update: { limitCents: budget.limitCents },
      }),
    ),
  );

  revalidatePath("/budgets");
}
