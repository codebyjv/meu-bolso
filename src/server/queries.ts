import "server-only";

import { prisma } from "@/lib/db";
import type {
  BudgetProgress,
  CategoryTotal,
  MonthSummary,
} from "@/types";

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function monthRange(month: string): { start: Date; end: Date } {
  const [year, monthIndex] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthIndex - 1, 1));
  const end = new Date(Date.UTC(year, monthIndex, 1));
  return { start, end };
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthIndex - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [year, monthIndex] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthIndex - 1, 1));
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export async function listAccounts(userId: string) {
  return prisma.account.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: "asc" },
  });
}

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
}

export async function listRules(userId: string) {
  return prisma.rule.findMany({
    where: { userId },
    include: { category: { select: { name: true } } },
    orderBy: [{ priority: "desc" }, { pattern: "asc" }],
  });
}

export interface EntryFilters {
  from?: string;
  to?: string;
  kind?: "INCOME" | "EXPENSE" | "TRANSFER";
  categoryId?: string;
  accountId?: string;
  q?: string;
}

export async function listEntries(userId: string, filters: EntryFilters) {
  return prisma.entry.findMany({
    where: {
      userId,
      ...(filters.kind ? { kind: filters.kind } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.accountId ? { accountId: filters.accountId } : {}),
      ...(filters.q
        ? { description: { contains: filters.q, mode: "insensitive" } }
        : {}),
      ...(filters.from || filters.to
        ? {
            date: {
              ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00Z`) } : {}),
              ...(filters.to ? { lt: new Date(`${filters.to}T23:59:59Z`) } : {}),
            },
          }
        : {}),
    },
    include: {
      account: { select: { name: true } },
      transferAccount: { select: { name: true } },
      category: { select: { name: true, color: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 300,
  });
}

async function expenseByCategory(
  userId: string,
  start: Date,
  end: Date,
): Promise<CategoryTotal[]> {
  const grouped = await prisma.entry.groupBy({
    by: ["categoryId"],
    where: { userId, kind: "EXPENSE", date: { gte: start, lt: end } },
    _sum: { amountCents: true },
  });

  const total = grouped.reduce((sum, row) => sum + (row._sum.amountCents ?? 0), 0);
  const categories = await prisma.category.findMany({
    where: { userId },
    select: { id: true, name: true, color: true },
  });
  const byId = new Map(categories.map((category) => [category.id, category]));

  return grouped
    .map((row) => {
      const category = row.categoryId ? byId.get(row.categoryId) : undefined;
      const totalCents = row._sum.amountCents ?? 0;
      return {
        categoryId: row.categoryId,
        categoryName: category?.name ?? "Sem categoria",
        color: category?.color ?? "#64748b",
        totalCents,
        percentage: total > 0 ? Math.round((totalCents / total) * 100) : 0,
      };
    })
    .filter((row) => row.totalCents > 0)
    .sort((a, b) => b.totalCents - a.totalCents);
}

export interface DashboardData {
  month: string;
  incomeCents: number;
  expenseCents: number;
  previousIncomeCents: number;
  previousExpenseCents: number;
  balanceCents: number;
  byCategory: CategoryTotal[];
  series: { month: string; label: string; incomeCents: number; expenseCents: number }[];
  recent: Awaited<ReturnType<typeof listEntries>>;
}

export async function getDashboard(
  userId: string,
  month: string,
): Promise<DashboardData> {
  const { start, end } = monthRange(month);
  const previous = monthRange(shiftMonth(month, -1));

  const [income, expense, previousIncome, previousExpense, accounts, allTime] =
    await Promise.all([
      prisma.entry.aggregate({
        where: { userId, kind: "INCOME", date: { gte: start, lt: end } },
        _sum: { amountCents: true },
      }),
      prisma.entry.aggregate({
        where: { userId, kind: "EXPENSE", date: { gte: start, lt: end } },
        _sum: { amountCents: true },
      }),
      prisma.entry.aggregate({
        where: { userId, kind: "INCOME", date: { gte: previous.start, lt: previous.end } },
        _sum: { amountCents: true },
      }),
      prisma.entry.aggregate({
        where: { userId, kind: "EXPENSE", date: { gte: previous.start, lt: previous.end } },
        _sum: { amountCents: true },
      }),
      prisma.account.aggregate({
        where: { userId, archived: false },
        _sum: { initialBalanceCents: true },
      }),
      prisma.entry.groupBy({
        by: ["kind"],
        where: { userId },
        _sum: { amountCents: true },
      }),
    ]);

  const sixMonthsStart = monthRange(shiftMonth(month, -5)).start;
  const seriesEntries = await prisma.entry.findMany({
    where: {
      userId,
      kind: { in: ["INCOME", "EXPENSE"] },
      date: { gte: sixMonthsStart, lt: end },
    },
    select: { kind: true, amountCents: true, date: true },
  });

  const seriesMap = new Map<string, { incomeCents: number; expenseCents: number }>();
  for (let index = 5; index >= 0; index -= 1) {
    seriesMap.set(shiftMonth(month, -index), { incomeCents: 0, expenseCents: 0 });
  }
  for (const entry of seriesEntries) {
    const key = `${entry.date.getUTCFullYear()}-${String(entry.date.getUTCMonth() + 1).padStart(2, "0")}`;
    const bucket = seriesMap.get(key);
    if (!bucket) continue;
    if (entry.kind === "INCOME") bucket.incomeCents += entry.amountCents;
    else bucket.expenseCents += entry.amountCents;
  }

  const series = Array.from(seriesMap.entries()).map(([key, value]) => ({
    month: key,
    label: new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
      .format(new Date(`${key}-01T00:00:00Z`))
      .replace(".", ""),
    ...value,
  }));

  const incomeCents = income._sum.amountCents ?? 0;
  const expenseCents = expense._sum.amountCents ?? 0;
  const accountsBalance = accounts._sum.initialBalanceCents ?? 0;

  // Saldo = saldo inicial das contas + receitas - despesas.
  // Transferências ficam de fora: é dinheiro mudando de conta, não entrando.
  const totals = new Map(
    allTime.map((row) => [row.kind, row._sum.amountCents ?? 0]),
  );
  const balanceCents =
    accountsBalance + (totals.get("INCOME") ?? 0) - (totals.get("EXPENSE") ?? 0);

  return {
    month,
    incomeCents,
    expenseCents,
    previousIncomeCents: previousIncome._sum.amountCents ?? 0,
    previousExpenseCents: previousExpense._sum.amountCents ?? 0,
    balanceCents,
    byCategory: await expenseByCategory(userId, start, end),
    series,
    recent: await listEntries(userId, {}).then((rows) => rows.slice(0, 8)),
  };
}

export async function getBudgetProgress(
  userId: string,
  month: string,
): Promise<BudgetProgress[]> {
  const { start, end } = monthRange(month);

  const [budgets, spent] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month },
      include: { category: { select: { name: true, color: true } } },
    }),
    prisma.entry.groupBy({
      by: ["categoryId"],
      where: { userId, kind: "EXPENSE", date: { gte: start, lt: end } },
      _sum: { amountCents: true },
    }),
  ]);

  const spentByCategory = new Map(
    spent.map((row) => [row.categoryId, row._sum.amountCents ?? 0]),
  );

  return budgets
    .map((budget) => {
      const spentCents = spentByCategory.get(budget.categoryId) ?? 0;
      return {
        id: budget.id,
        categoryId: budget.categoryId,
        categoryName: budget.category.name,
        color: budget.category.color,
        limitCents: budget.limitCents,
        spentCents,
        percentage:
          budget.limitCents > 0
            ? Math.round((spentCents / budget.limitCents) * 100)
            : 0,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export async function getMonthSummary(
  userId: string,
  month: string,
): Promise<MonthSummary> {
  const { start, end } = monthRange(month);
  const [income, expense] = await Promise.all([
    prisma.entry.aggregate({
      where: { userId, kind: "INCOME", date: { gte: start, lt: end } },
      _sum: { amountCents: true },
    }),
    prisma.entry.aggregate({
      where: { userId, kind: "EXPENSE", date: { gte: start, lt: end } },
      _sum: { amountCents: true },
    }),
  ]);

  const incomeCents = income._sum.amountCents ?? 0;
  const expenseCents = expense._sum.amountCents ?? 0;
  return { month, incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

export async function countImportableExternalIds(
  userId: string,
  externalIds: string[],
): Promise<Set<string>> {
  if (externalIds.length === 0) return new Set();
  const existing = await prisma.entry.findMany({
    where: { userId, externalId: { in: externalIds } },
    select: { externalId: true },
  });
  return new Set(existing.map((row) => row.externalId!).filter(Boolean));
}
