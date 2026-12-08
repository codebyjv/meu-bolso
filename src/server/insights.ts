import "server-only";

import { normalize } from "@/lib/categorize";
import { prisma } from "@/lib/db";
import {
  buildInsights,
  type CategoryAmount,
  type MonthCategoryTotals,
  type MonthTotal,
} from "@/lib/insights";
import { getBudgetProgress, monthLabel, monthRange, shiftMonth } from "@/server/queries";
import type { Insight } from "@/types";

const DELIVERY_TERMS = ["ifood", "rappi", "keeta", "uber eats", "99food"];
const TRANSPORT_TERMS = [
  "transporte",
  "carro",
  "combustivel",
  "gasolina",
  "uber",
  "estacionamento",
];
const FIXED_EXPENSE_TERMS = [
  "moradia",
  "aluguel",
  "assinatura",
  "internet",
  "telefone",
  "energia",
  "agua",
];

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function includesAny(text: string, terms: string[]): boolean {
  const normalized = normalize(text)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return terms.some((term) => normalized.includes(term));
}

/**
 * Monta os dados agregados do mês e dos meses anteriores e devolve os
 * insights já ordenados por tom e impacto em centavos.
 */
export async function getInsights(
  userId: string,
  month: string,
): Promise<Insight[]> {
  const historyStart = monthRange(shiftMonth(month, -6)).start;
  const currentRange = monthRange(month);

  const [expenses, income, recurringRules, budgets] = await Promise.all([
    prisma.entry.findMany({
      where: {
        userId,
        kind: "EXPENSE",
        date: { gte: historyStart, lt: currentRange.end },
      },
      select: {
        categoryId: true,
        amountCents: true,
        description: true,
        recurringRuleId: true,
        date: true,
        category: { select: { name: true } },
      },
    }),
    prisma.entry.aggregate({
      where: {
        userId,
        kind: "INCOME",
        date: { gte: currentRange.start, lt: currentRange.end },
      },
      _sum: { amountCents: true },
    }),
    prisma.recurringRule.count({ where: { userId, active: true } }),
    getBudgetProgress(userId, month),
  ]);

  const monthKeys = Array.from({ length: 7 }, (_, index) =>
    shiftMonth(month, index - 6),
  );
  const emptyCategories = () => new Map<string, { name: string; totalCents: number }>();
  const categoriesByMonth = new Map<string, Map<string, { name: string; totalCents: number }>>(
    monthKeys.map((key) => [key, emptyCategories()]),
  );
  const expenseByMonth = new Map<string, number>(
    monthKeys.map((key) => [key, 0]),
  );
  const deliveryByMonth = new Map<string, number>(
    monthKeys.map((key) => [key, 0]),
  );
  const transportByMonth = new Map<string, number>(
    monthKeys.map((key) => [key, 0]),
  );

  let recurringCents = 0;
  let heuristicFixedCents = 0;

  for (const entry of expenses) {
    const key = monthKey(entry.date);

    expenseByMonth.set(key, (expenseByMonth.get(key) ?? 0) + entry.amountCents);

    if (includesAny(entry.description, DELIVERY_TERMS)) {
      deliveryByMonth.set(key, (deliveryByMonth.get(key) ?? 0) + entry.amountCents);
    }

    const categoryName = entry.category?.name ?? "";
    if (categoryName && includesAny(categoryName, TRANSPORT_TERMS)) {
      transportByMonth.set(
        key,
        (transportByMonth.get(key) ?? 0) + entry.amountCents,
      );
    }

    if (key === month) {
      if (entry.recurringRuleId) {
        recurringCents += entry.amountCents;
      }
      if (categoryName && includesAny(categoryName, FIXED_EXPENSE_TERMS)) {
        heuristicFixedCents += entry.amountCents;
      }
    }

    if (!entry.categoryId || !entry.category) continue;

    const bucket = categoriesByMonth.get(key);
    if (!bucket) continue;
    const current = bucket.get(entry.categoryId) ?? {
      name: entry.category.name,
      totalCents: 0,
    };
    current.totalCents += entry.amountCents;
    bucket.set(entry.categoryId, current);
  }

  const categoriesFor = (key: string): CategoryAmount[] => {
    const bucket = categoriesByMonth.get(key);
    if (!bucket) return [];
    return Array.from(bucket.entries())
      .map(([categoryId, value]) => ({
        categoryId,
        categoryName: value.name,
        totalCents: value.totalCents,
      }))
      .filter((category) => category.totalCents > 0);
  };

  const currentCategories = categoriesFor(month);
  const previousMonths: MonthCategoryTotals[] = monthKeys
    .slice(0, 6)
    .map((key) => ({ month: key, categories: categoriesFor(key) }));

  const previousTotals = monthKeys
    .slice(3, 6)
    .map((key) => ({ month: key, totalCents: deliveryByMonth.get(key) ?? 0 }));

  const fixedSource = recurringRules > 0 ? "recurring" : "heuristic";
  const fixedExpenseCents =
    fixedSource === "recurring" ? recurringCents : heuristicFixedCents;

  return buildInsights({
    month,
    monthLabel: monthLabel(month),
    currentCategories,
    previousMonths,
    delivery: {
      currentCents: deliveryByMonth.get(month) ?? 0,
      previousMonths: previousTotals,
    },
    transport: monthKeys.slice(4, 7).map<MonthTotal>((key) => ({
      month: key,
      totalCents: transportByMonth.get(key) ?? 0,
    })),
    fixedExpenses: {
      fixedExpenseCents,
      incomeCents: income._sum.amountCents ?? 0,
      source: fixedSource,
    },
    currentExpenseCents: expenseByMonth.get(month) ?? 0,
    previousExpenseCents:
      expenseByMonth.get(shiftMonth(month, -1)) ?? 0,
    budgets,
  });
}
