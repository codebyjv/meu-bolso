"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { categorize } from "@/lib/categorize";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseAmountToCents } from "@/lib/money";
import { listRules } from "@/server/queries";

export type QuickEntryResult = {
  status: "success" | "error";
  message: string;
  entry?: {
    description: string;
    amountCents: number;
    kind: "INCOME" | "EXPENSE";
    categoryName: string | null;
    dateISO: string;
  };
};

/**
 * Lançamento por comando, no formato:
 *   -42,50 almoço pix
 *   +1200 freela
 *
 * O sinal define o tipo. A categoria vem das regras existentes ou da
 * categoria escolhida nas carimbos do teclado mobile.
 */
export async function quickEntryAction(
  raw: string,
  categoryId?: string,
): Promise<QuickEntryResult> {
  const user = await requireUser();
  if (isDemoUser(user.email)) {
    return { status: "error", message: DEMO_READ_ONLY_MESSAGE };
  }

  const input = raw.trim().replace(/\s+/g, " ");
  if (!input) {
    return { status: "error", message: "Digite um valor e uma descrição" };
  }

  const [amountToken, ...rest] = input.split(" ");
  const amountCents = parseAmountToCents(amountToken ?? "");
  if (amountCents === null || amountCents === 0) {
    return {
      status: "error",
      message: "Valor inválido. Use -42,50 para saída ou +1200 para entrada",
    };
  }

  const description = rest.join(" ").trim() || "Lançamento rápido";
  const kind = amountCents < 0 ? "EXPENSE" : "INCOME";

  const account = await prisma.account.findFirst({
    where: { userId: user.id, archived: false },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!account) {
    return { status: "error", message: "Cadastre uma conta antes de lançar" };
  }

  let resolvedCategoryId: string | null = null;
  let categoryName: string | null = null;

  if (categoryId) {
    const chosen = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id, kind },
      select: { id: true, name: true },
    });
    if (!chosen) {
      return { status: "error", message: "Categoria incompatível com o valor" };
    }
    resolvedCategoryId = chosen.id;
    categoryName = chosen.name;
  } else {
    const rules = await listRules(user.id);
    const suggested = categorize(description, rules);
    if (suggested) {
      const category = await prisma.category.findFirst({
        where: { id: suggested, userId: user.id, kind },
        select: { id: true, name: true },
      });
      if (category) {
        resolvedCategoryId = category.id;
        categoryName = category.name;
      }
    }
  }

  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12),
  );

  await prisma.entry.create({
    data: {
      userId: user.id,
      accountId: account.id,
      categoryId: resolvedCategoryId,
      kind,
      amountCents: Math.abs(amountCents),
      date,
      description: description.slice(0, 200),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/budgets");
  revalidatePath("/finances");
  revalidatePath("/health");

  return {
    status: "success",
    message: "Lançamento carimbado no extrato",
    entry: {
      description,
      amountCents: Math.abs(amountCents),
      kind,
      categoryName,
      dateISO: date.toISOString(),
    },
  };
}
