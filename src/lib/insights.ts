import { formatBRL } from "@/lib/money";
import type { BudgetProgress, Insight } from "@/types";

/** Total de despesa de uma categoria em um mês. */
export interface CategoryAmount {
  categoryId: string;
  categoryName: string;
  totalCents: number;
}

/** Totais de despesa por categoria em um mês. */
export interface MonthCategoryTotals {
  month: string;
  categories: CategoryAmount[];
}

/** Total de despesa de um mês, usado nas regras de delivery e transporte. */
export interface MonthTotal {
  month: string;
  totalCents: number;
}

export interface FixedExpenseInput {
  fixedExpenseCents: number;
  incomeCents: number;
  /** recurring = lançamentos ligados a recorrências ativas; heuristic = nomes de categorias fixas */
  source: "recurring" | "heuristic";
}

export interface InsightsInput {
  month: string;
  monthLabel: string;
  currentCategories: CategoryAmount[];
  /** Meses anteriores em ordem cronológica, do mais antigo para o mais recente. */
  previousMonths: MonthCategoryTotals[];
  delivery: {
    currentCents: number;
    previousMonths: MonthTotal[];
  };
  /** Últimos 3 meses em ordem cronológica, incluindo o mês atual. */
  transport: MonthTotal[];
  fixedExpenses: FixedExpenseInput;
  currentExpenseCents: number;
  previousExpenseCents: number;
  budgets: BudgetProgress[];
}

const TONE_ORDER: Record<Insight["tone"], number> = {
  alert: 0,
  positive: 1,
  neutral: 2,
};

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function categoryTotal(month: MonthCategoryTotals, categoryId: string): number {
  return (
    month.categories.find((category) => category.categoryId === categoryId)
      ?.totalCents ?? 0
  );
}

export function sortInsights(insights: Insight[]): Insight[] {
  return [...insights].sort((a, b) => {
    const toneDiff = TONE_ORDER[a.tone] - TONE_ORDER[b.tone];
    if (toneDiff !== 0) return toneDiff;
    return Math.abs(b.metricCents ?? 0) - Math.abs(a.metricCents ?? 0);
  });
}

/**
 * Categoria em alta: compara o mês atual com a média dos 3 meses anteriores.
 * Alerta quando o aumento é de pelo menos 20% e de pelo menos R$ 50,00.
 */
export function buildCategoryRisingInsights(
  current: CategoryAmount[],
  previousMonths: MonthCategoryTotals[],
  monthLabel: string,
): Insight[] {
  const window = previousMonths.slice(-3);
  if (window.length < 3) return [];

  const candidates = current
    .map((category) => {
      const history = window.map((month) =>
        categoryTotal(month, category.categoryId),
      );
      const averageCents = average(history);
      if (averageCents <= 0) return null;

      const diffCents = category.totalCents - averageCents;
      const ratio = diffCents / averageCents;
      if (diffCents < 5000 || ratio < 0.2) return null;

      return {
        category,
        averageCents,
        diffCents,
        changePercent: Math.round(ratio * 100),
      };
    })
    .filter((candidate) => candidate !== null);

  if (candidates.length === 0) return [];

  const biggest = candidates.reduce((best, candidate) =>
    candidate.diffCents > best.diffCents ? candidate : best,
  );

  return [
    {
      id: `category-rising-${biggest.category.categoryId}`,
      tone: "alert",
      title: `${biggest.category.categoryName} subiu ${biggest.changePercent}% em ${monthLabel}`,
      detail: `Você gastou ${formatBRL(biggest.category.totalCents)} nesta categoria, contra uma média de ${formatBRL(biggest.averageCents)} nos 3 meses anteriores.`,
      metricCents: Math.round(biggest.diffCents),
      changePercent: biggest.changePercent,
      href: `/entries?categoria=${encodeURIComponent(biggest.category.categoryId)}`,
    },
  ];
}

/**
 * Delivery: compara o mês atual com a média dos 3 meses anteriores.
 * Alerta quando o aumento é de pelo menos 20% e de pelo menos R$ 30,00.
 */
export function buildDeliveryInsight(
  currentCents: number,
  previousMonths: MonthTotal[],
  monthLabel: string,
): Insight[] {
  const window = previousMonths.slice(-3);
  if (window.length < 3) return [];

  const averageCents = average(window.map((month) => month.totalCents));
  if (averageCents <= 0) return [];

  const diffCents = currentCents - averageCents;
  const ratio = diffCents / averageCents;
  if (diffCents < 3000 || ratio < 0.2) return [];

  const changePercent = Math.round(ratio * 100);

  return [
    {
      id: "delivery-rising",
      tone: "alert",
      title: `Delivery subiu ${changePercent}% em ${monthLabel}`,
      detail: `Os gastos com delivery somaram ${formatBRL(currentCents)}, contra uma média de ${formatBRL(averageCents)} nos 3 meses anteriores.`,
      metricCents: Math.round(diffCents),
      changePercent,
      href: "/entries?tipo=EXPENSE",
    },
  ];
}

/**
 * Transporte: alerta quando a soma dos últimos 3 meses cresce mês a mês.
 * A variação total é a diferença entre o primeiro e o último mês da série.
 */
export function buildTransportInsight(
  lastThreeMonths: MonthTotal[],
  monthLabel: string,
): Insight[] {
  const window = lastThreeMonths.slice(-3);
  if (window.length < 3) return [];

  const [first, middle, last] = window.map((month) => month.totalCents);
  if (first <= 0 || middle <= first || last <= middle) return [];

  const diffCents = last - first;
  const changePercent = Math.round((diffCents / first) * 100);

  return [
    {
      id: "transport-rising",
      tone: "alert",
      title: "Transporte em alta há 3 meses",
      detail: `Os gastos com transporte passaram de ${formatBRL(first)} para ${formatBRL(last)} nos últimos 3 meses, uma alta de ${changePercent}% em ${monthLabel}.`,
      metricCents: diffCents,
      changePercent,
      href: "/entries?tipo=EXPENSE",
    },
  ];
}

/**
 * Despesas fixas sobre a renda: alerta quando passam de 50% da receita do mês.
 * O detalhe informa se o número veio de recorrências ativas ou da heurística.
 */
export function buildFixedExpenseInsight(input: FixedExpenseInput): Insight[] {
  const { fixedExpenseCents, incomeCents, source } = input;
  if (fixedExpenseCents <= 0 || incomeCents <= 0) return [];

  const ratio = fixedExpenseCents / incomeCents;
  if (ratio <= 0.5) return [];

  const percent = Math.round(ratio * 100);
  const sourceText =
    source === "recurring"
      ? "lançamentos vinculados a regras recorrentes ativas"
      : "categorias de despesa fixa (moradia, aluguel, assinatura, internet, telefone, energia, água), porque não há recorrência cadastrada";

  return [
    {
      id: "fixed-expenses-high",
      tone: "alert",
      title: `Despesas fixas usam ${percent}% da renda`,
      detail: `As despesas fixas somam ${formatBRL(fixedExpenseCents)} de ${formatBRL(incomeCents)} de receita. O valor veio de ${sourceText}.`,
      metricCents: fixedExpenseCents,
      changePercent: percent,
    },
  ];
}

/**
 * Economia: positivo quando a despesa cai pelo menos 10% e pelo menos R$ 100,00
 * em relação ao mês anterior.
 */
export function buildSavingsInsight(
  currentExpenseCents: number,
  previousExpenseCents: number,
  monthLabel: string,
  month?: string,
): Insight[] {
  if (currentExpenseCents <= 0 || previousExpenseCents <= 0) return [];

  const dropCents = previousExpenseCents - currentExpenseCents;
  const ratio = dropCents / previousExpenseCents;
  if (dropCents < 10000 || ratio < 0.1) return [];

  const percent = Math.round(ratio * 100);

  return [
    {
      id: "spending-down",
      tone: "positive",
      title: `Você gastou ${percent}% menos em ${monthLabel}`,
      detail: `As despesas caíram de ${formatBRL(previousExpenseCents)} para ${formatBRL(currentExpenseCents)} em relação ao mês anterior.`,
      metricCents: dropCents,
      changePercent: -percent,
      href: month ? `/dashboard?mes=${month}` : "/dashboard",
    },
  ];
}

/**
 * Orçamento: alerta a partir de 100% do limite e informativo a partir de 90%.
 * Gera no máximo 2 insights, um por categoria.
 */
export function buildBudgetInsights(
  budgets: BudgetProgress[],
  monthLabel: string,
  month?: string,
): Insight[] {
  const candidates = budgets
    .map((budget) => {
      const rawPercentage =
        budget.limitCents > 0
          ? (budget.spentCents / budget.limitCents) * 100
          : 0;
      return { budget, rawPercentage };
    })
    .filter(({ rawPercentage }) => rawPercentage >= 90)
    .sort((a, b) => b.rawPercentage - a.rawPercentage)
    .slice(0, 2);

  return candidates.map(({ budget, rawPercentage }) => {
    const percent = Math.round(rawPercentage);
    const exceeded = rawPercentage >= 100;
    return {
      id: `budget-${budget.categoryId}`,
      tone: exceeded ? "alert" : "neutral",
      title: exceeded
        ? `Orçamento de ${budget.categoryName} estourado`
        : `Orçamento de ${budget.categoryName} perto do limite`,
      detail: `Você usou ${percent}% do limite em ${monthLabel}: ${formatBRL(budget.spentCents)} de ${formatBRL(budget.limitCents)}.`,
      metricCents: budget.spentCents,
      changePercent: percent,
      href: month ? `/budgets?mes=${month}` : "/budgets",
    };
  });
}

/**
 * Gasto atípico: categoria acima da média mais 2 desvios padrão dos 6 meses
 * anteriores, com pelo menos 4 meses de dados. Gera no máximo 1 insight.
 */
export function buildAtypicalSpendingInsights(
  current: CategoryAmount[],
  previousMonths: MonthCategoryTotals[],
  monthLabel: string,
): Insight[] {
  const window = previousMonths.slice(-6);
  if (window.length < 4) return [];

  const candidates = current
    .map((category) => {
      const history = window.map((month) =>
        categoryTotal(month, category.categoryId),
      );
      const monthsWithData = history.filter((value) => value > 0).length;
      if (monthsWithData < 4) return null;

      const mean = average(history);
      const variance = average(history.map((value) => (value - mean) ** 2));
      const standardDeviation = Math.sqrt(variance);
      const threshold = mean + 2 * standardDeviation;
      if (category.totalCents <= threshold) return null;

      return {
        category,
        mean,
        threshold,
        excessCents: category.totalCents - threshold,
      };
    })
    .filter((candidate) => candidate !== null);

  if (candidates.length === 0) return [];

  const biggest = candidates.reduce((best, candidate) =>
    candidate.excessCents > best.excessCents ? candidate : best,
  );

  return [
    {
      id: `atypical-${biggest.category.categoryId}`,
      tone: "alert",
      title: `Gasto atípico em ${biggest.category.categoryName}`,
      detail: `Você gastou ${formatBRL(biggest.category.totalCents)} em ${monthLabel}, acima do limite esperado de ${formatBRL(biggest.threshold)}. O cálculo usa a média de ${formatBRL(biggest.mean)} mais 2 desvios padrão dos meses anteriores com histórico.`,
      metricCents: Math.round(biggest.excessCents),
      href: `/entries?categoria=${encodeURIComponent(biggest.category.categoryId)}`,
    },
  ];
}

/** Monta todos os insights do mês e aplica a ordenação por tom e impacto. */
export function buildInsights(input: InsightsInput): Insight[] {
  const insights: Insight[] = [
    ...buildCategoryRisingInsights(
      input.currentCategories,
      input.previousMonths,
      input.monthLabel,
    ),
    ...buildDeliveryInsight(
      input.delivery.currentCents,
      input.delivery.previousMonths,
      input.monthLabel,
    ),
    ...buildTransportInsight(input.transport, input.monthLabel),
    ...buildFixedExpenseInsight(input.fixedExpenses),
    ...buildSavingsInsight(
      input.currentExpenseCents,
      input.previousExpenseCents,
      input.monthLabel,
      input.month,
    ),
    ...buildBudgetInsights(input.budgets, input.monthLabel, input.month),
    ...buildAtypicalSpendingInsights(
      input.currentCategories,
      input.previousMonths,
      input.monthLabel,
    ),
  ];

  return sortInsights(insights);
}
