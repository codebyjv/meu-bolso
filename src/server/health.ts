import "server-only";

import {
  computeHealthScore,
  isFixedExpenseCategory,
  type FixedExpenseSource,
  type HealthMetrics,
} from "@/lib/health";
import { prisma } from "@/lib/db";
import { getAccountBalances } from "@/server/balances";
import { monthRange, shiftMonth } from "@/server/queries";
import type { HealthScore } from "@/types";

const HISTORY_MONTHS = 6;

export interface HealthHistoryPoint {
  month: string;
  /** Rótulo curto do mês, por exemplo "jan" */
  label: string;
  /** null quando o mês não tem dados suficientes para uma nota honesta */
  score: number | null;
  insufficientData: boolean;
}

export interface HealthOverview {
  month: string;
  score: HealthScore;
  metrics: HealthMetrics;
  /** Últimos 6 meses terminando no mês selecionado */
  history: HealthHistoryPoint[];
}

interface MonthBucket {
  incomeCents: number;
  expenseCents: number;
  recurringFixedCents: number;
  heuristicFixedCents: number;
  hasEntries: boolean;
}

interface BalanceSnapshot {
  totalCents: number;
  reserveCents: number;
  reserveAccountCount: number;
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function shortMonthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(new Date(`${month}-01T00:00:00Z`))
    .replace(".", "");
}

function emptyBucket(): MonthBucket {
  return {
    incomeCents: 0,
    expenseCents: 0,
    recurringFixedCents: 0,
    heuristicFixedCents: 0,
    hasEntries: false,
  };
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

async function balanceSnapshot(
  userId: string,
  endExclusive: Date,
): Promise<BalanceSnapshot> {
  const balances = await getAccountBalances(userId, { asOf: endExclusive });
  const reserveAccounts = balances.filter((account) => account.reserve);

  return {
    totalCents: balances.reduce((sum, account) => sum + account.balanceCents, 0),
    reserveCents: reserveAccounts.reduce(
      (sum, account) => sum + account.balanceCents,
      0,
    ),
    reserveAccountCount: reserveAccounts.length,
  };
}

/**
 * Métricas da saúde financeira para o mês selecionado e para os 5 meses
 * anteriores, usadas no gráfico de evolução.
 *
 * Só entram lançamentos confirmados, para a nota refletir o que de fato
 * aconteceu no mês. Os saldos são reconstruídos no fim de cada mês com a
 * mesma regra de `getAccountBalances`, limitando a data dos lançamentos.
 */
export async function getHealthOverview(
  userId: string,
  month: string,
): Promise<HealthOverview> {
  const windowMonths = Array.from({ length: HISTORY_MONTHS }, (_, index) =>
    shiftMonth(month, index - (HISTORY_MONTHS - 1)),
  );
  const firstLookbackMonth = shiftMonth(month, -10);

  const [entries, activeRules] = await Promise.all([
    prisma.entry.findMany({
      where: {
        userId,
        status: "CONFIRMED",
        kind: { in: ["INCOME", "EXPENSE"] },
        date: {
          gte: monthRange(firstLookbackMonth).start,
          lt: monthRange(month).end,
        },
      },
      select: {
        kind: true,
        amountCents: true,
        date: true,
        recurringRuleId: true,
        category: { select: { name: true } },
      },
    }),
    prisma.recurringRule.findMany({
      where: { userId, active: true },
      select: { id: true },
    }),
  ]);

  const activeRuleIds = new Set(activeRules.map((rule) => rule.id));
  const hasRecurringRules = activeRuleIds.size > 0;

  const buckets = new Map<string, MonthBucket>();
  const bucketFor = (key: string): MonthBucket => {
    const existing = buckets.get(key);
    if (existing) return existing;
    const created = emptyBucket();
    buckets.set(key, created);
    return created;
  };

  for (const entry of entries) {
    const bucket = bucketFor(monthKey(entry.date));
    bucket.hasEntries = true;

    if (entry.kind === "INCOME") {
      bucket.incomeCents += entry.amountCents;
      continue;
    }

    bucket.expenseCents += entry.amountCents;

    if (entry.recurringRuleId && activeRuleIds.has(entry.recurringRuleId)) {
      bucket.recurringFixedCents += entry.amountCents;
    }

    if (entry.category?.name && isFixedExpenseCategory(entry.category.name)) {
      bucket.heuristicFixedCents += entry.amountCents;
    }
  }

  // Saldo no fim de cada mês do gráfico e 3 meses antes de cada um deles.
  // O conjunto de datas vai de M-7 até o início de M+1.
  const cutoffKeys = new Set<string>();
  for (const windowMonth of windowMonths) {
    cutoffKeys.add(monthRange(shiftMonth(windowMonth, 1)).start.toISOString());
    cutoffKeys.add(monthRange(shiftMonth(windowMonth, -2)).start.toISOString());
  }

  const snapshots = new Map<string, BalanceSnapshot>();
  await Promise.all(
    Array.from(cutoffKeys).map(async (isoDate) => {
      snapshots.set(
        isoDate,
        await balanceSnapshot(userId, new Date(isoDate)),
      );
    }),
  );

  const metricsByMonth = new Map<string, HealthMetrics>();

  for (const windowMonth of windowMonths) {
    const bucket = buckets.get(windowMonth) ?? emptyBucket();

    const averageExpenseCents = Math.round(
      average(
        [
          shiftMonth(windowMonth, -2),
          shiftMonth(windowMonth, -1),
          windowMonth,
        ].map((key) => buckets.get(key)?.expenseCents ?? 0),
      ),
    );

    const historyMonths = Array.from({ length: HISTORY_MONTHS }, (_, index) =>
      shiftMonth(windowMonth, index - (HISTORY_MONTHS - 1)),
    );
    const firstWithEntries = historyMonths.findIndex(
      (key) => buckets.get(key)?.hasEntries,
    );
    const expenseHistoryCents = (
      firstWithEntries === -1 ? [] : historyMonths.slice(firstWithEntries)
    ).map((key) => buckets.get(key)?.expenseCents ?? 0);

    const monthsWithEntries = historyMonths.filter(
      (key) => buckets.get(key)?.hasEntries,
    ).length;

    const endOfMonth = snapshots.get(
      monthRange(shiftMonth(windowMonth, 1)).start.toISOString(),
    );
    const threeMonthsAgo = snapshots.get(
      monthRange(shiftMonth(windowMonth, -2)).start.toISOString(),
    );

    if (!endOfMonth || !threeMonthsAgo) {
      throw new Error("Não foi possível calcular o saldo do mês");
    }

    const fixedExpenseSource: FixedExpenseSource = hasRecurringRules
      ? "recurring"
      : bucket.heuristicFixedCents > 0
        ? "heuristic"
        : "none";
    const fixedExpenseCents = hasRecurringRules
      ? bucket.recurringFixedCents
      : bucket.heuristicFixedCents;

    metricsByMonth.set(windowMonth, {
      incomeCents: bucket.incomeCents,
      expenseCents: bucket.expenseCents,
      reserveAccountCount: endOfMonth.reserveAccountCount,
      reserveBalanceCents: endOfMonth.reserveCents,
      averageExpenseCents,
      fixedExpenseCents,
      fixedExpenseSource,
      expenseHistoryCents,
      monthsWithEntries,
      totalBalanceCents: endOfMonth.totalCents,
      balanceThreeMonthsAgoCents: threeMonthsAgo.totalCents,
    });
  }

  const selectedMetrics = metricsByMonth.get(month);
  if (!selectedMetrics) {
    throw new Error("Mês fora da janela de cálculo da saúde financeira");
  }

  const history: HealthHistoryPoint[] = windowMonths.map((windowMonth) => {
    const windowMetrics = metricsByMonth.get(windowMonth);
    if (!windowMetrics) {
      throw new Error("Mês fora da janela de cálculo da saúde financeira");
    }
    const windowScore = computeHealthScore(windowMonth, windowMetrics);
    return {
      month: windowMonth,
      label: shortMonthLabel(windowMonth),
      score: windowScore.insufficientData ? null : windowScore.score,
      insufficientData: windowScore.insufficientData,
    };
  });

  return {
    month,
    score: computeHealthScore(month, selectedMetrics),
    metrics: selectedMetrics,
    history,
  };
}
