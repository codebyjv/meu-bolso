/**
 * Cálculo da saúde financeira do Meu Bolso.
 *
 * A nota vai de 0 a 100 e é a soma de seis componentes com pesos fixos.
 * Este arquivo é puro (sem server-only) para poder ser testado e reutilizado.
 * Todas as métricas chegam em centavos e são calculadas a partir dos
 * lançamentos do mês e dos meses anteriores.
 */

import { formatBRL } from "@/lib/money";
import type { HealthComponent, HealthScore } from "@/types";

export type HealthBand = HealthScore["band"];
export type FixedExpenseSource = "recurring" | "heuristic" | "none";

export interface HealthMetrics {
  /** Receita confirmada do mês, em centavos */
  incomeCents: number;
  /** Despesa confirmada do mês, em centavos */
  expenseCents: number;
  /** Quantidade de contas marcadas como reserva de emergência */
  reserveAccountCount: number;
  /** Saldo somado das contas marcadas como reserva, em centavos */
  reserveBalanceCents: number;
  /** Despesa média dos últimos 3 meses (inclui o mês), em centavos */
  averageExpenseCents: number;
  /** Despesas fixas identificadas no mês, em centavos */
  fixedExpenseCents: number;
  /** De onde vieram as despesas fixas: recorrências, heurística de categoria ou nenhuma */
  fixedExpenseSource: FixedExpenseSource;
  /**
   * Despesas dos últimos 6 meses em ordem cronológica, com o mês da nota por
   * último. Meses anteriores ao primeiro lançamento do usuário já vêm
   * removidos para não distorcer a variação.
   */
  expenseHistoryCents: number[];
  /** Meses com receita ou despesa nos últimos 6 meses */
  monthsWithEntries: number;
  /** Saldo total das contas no fim do mês, em centavos */
  totalBalanceCents: number;
  /** Saldo total das contas 3 meses antes do mês, em centavos */
  balanceThreeMonthsAgoCents: number;
}

/** Pesos dos componentes. A soma é 100. */
export const HEALTH_WEIGHTS = {
  reserve: 25,
  savings: 25,
  fixedExpenses: 20,
  expenseRatio: 15,
  regularity: 10,
  netWorth: 5,
} as const;

export const HEALTH_WEIGHT_TOTAL =
  HEALTH_WEIGHTS.reserve +
  HEALTH_WEIGHTS.savings +
  HEALTH_WEIGHTS.fixedExpenses +
  HEALTH_WEIGHTS.expenseRatio +
  HEALTH_WEIGHTS.regularity +
  HEALTH_WEIGHTS.netWorth;

export const HEALTH_BAND_LABEL: Record<HealthBand, string> = {
  critical: "Crítica",
  warning: "Atenção",
  healthy: "Saudável",
  excellent: "Excelente",
};

export const HEALTH_BAND_RANGE: Record<HealthBand, string> = {
  critical: "0 a 39",
  warning: "40 a 59",
  healthy: "60 a 79",
  excellent: "80 a 100",
};

export const HEALTH_BAND_DESCRIPTION: Record<HealthBand, string> = {
  critical:
    "A estrutura financeira está sob pressão. Reserva e peso das despesas costumam ser os primeiros pontos a ajustar.",
  warning:
    "Alguns pontos pedem atenção. Pequenas mudanças no mês já costumam mover a nota.",
  healthy:
    "As contas estão equilibradas, com espaço para reforçar a reserva de emergência.",
  excellent:
    "Reserva, poupança e gastos estão sob controle. Mantenha o ritmo para a nota continuar alta.",
};

export const HEALTH_BAND_ORDER: HealthBand[] = [
  "critical",
  "warning",
  "healthy",
  "excellent",
];

/** Palavras de categoria usadas quando não há recorrências ativas. */
export const FIXED_EXPENSE_KEYWORDS = [
  "moradia",
  "aluguel",
  "assinatura",
  "internet",
  "telefone",
  "energia",
  "agua",
];

/** Limites dos componentes, usados nos detalhes exibidos na tela. */
export const HEALTH_LIMITS = {
  reserveFullMonths: 6,
  savingsFullRate: 0.2,
  fixedBestRate: 0.2,
  fixedWorstRate: 0.5,
  expenseRatioBestRate: 0.7,
  expenseRatioWorstRate: 1,
  regularityBestCv: 0.4,
  regularityWorstCv: 0.7,
  netWorthFullGrowth: 0.1,
} as const;

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});

const decimalFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

function percent(value: number): string {
  return `${percentFormatter.format(value * 100)}%`;
}

function signedPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${percent(value)}`;
}

function decimal(value: number): string {
  return decimalFormatter.format(value);
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function roundPoints(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Faixa da nota: 0 a 39 crítica, 40 a 59 atenção, 60 a 79 saudável, 80 a 100 excelente. */
export function healthBand(score: number): HealthBand {
  if (score >= 80) return "excellent";
  if (score >= 60) return "healthy";
  if (score >= 40) return "warning";
  return "critical";
}

/**
 * Coeficiente de variação (desvio padrão dividido pela média).
 * Retorna null quando há menos de dois valores para comparar.
 * Média zero significa variação nula.
 */
export function coefficientOfVariation(values: number[]): number | null {
  if (values.length < 2) return null;

  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean === 0) return 0;

  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / Math.abs(mean);
}

/** Remove acentos e deixa o nome de categoria minúsculo para comparação. */
export function normalizeCategoryName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Indica se o nome da categoria parece ser de despesa fixa. */
export function isFixedExpenseCategory(name: string): boolean {
  const normalized = normalizeCategoryName(name);
  return FIXED_EXPENSE_KEYWORDS.some((keyword) => normalized.includes(keyword));
}

interface ComponentInput {
  key: string;
  label: string;
  weight: number;
  score: number;
  detail: string;
}

function buildComponent(input: ComponentInput): HealthComponent {
  const score = clamp01(input.score);
  return {
    key: input.key,
    label: input.label,
    weight: input.weight,
    score,
    points: roundPoints(input.weight * score),
    detail: input.detail,
  };
}

function reserveComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.reserve;

  if (metrics.reserveAccountCount === 0) {
    return buildComponent({
      key: "reserve",
      label: "Reserva de emergência",
      weight,
      score: 0,
      detail:
        "Nenhuma conta está marcada como reserva de emergência, então este componente zera. " +
        "Marque uma conta ou caixinha como reserva na tela de Finanças para que o saldo dela entre no cálculo.",
    });
  }

  if (metrics.averageExpenseCents <= 0) {
    const subject =
      metrics.reserveAccountCount === 1
        ? "A conta de reserva soma"
        : `As ${metrics.reserveAccountCount} contas de reserva somam`;

    return buildComponent({
      key: "reserve",
      label: "Reserva de emergência",
      weight,
      score: 0,
      detail:
        `${subject} ${formatBRL(metrics.reserveBalanceCents)}, mas não há despesa média ` +
        "nos últimos 3 meses para comparar.",
    });
  }

  const coveredMonths = Math.max(
    0,
    metrics.reserveBalanceCents / metrics.averageExpenseCents,
  );
  const score = coveredMonths / HEALTH_LIMITS.reserveFullMonths;
  const subject =
    metrics.reserveAccountCount === 1
      ? `A conta de reserva tem ${formatBRL(metrics.reserveBalanceCents)} e cobre`
      : `As ${metrics.reserveAccountCount} contas de reserva somam ${formatBRL(metrics.reserveBalanceCents)} e cobrem`;

  return buildComponent({
    key: "reserve",
    label: "Reserva de emergência",
    weight,
    score,
    detail:
      `${subject} ${decimal(coveredMonths)} meses da despesa média de ` +
      `${formatBRL(metrics.averageExpenseCents)}. ` +
      `A nota fica cheia com ${HEALTH_LIMITS.reserveFullMonths} meses de cobertura.`,
  });
}

function savingsComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.savings;

  if (metrics.incomeCents <= 0) {
    return buildComponent({
      key: "savings",
      label: "Taxa de poupança",
      weight,
      score: 0,
      detail:
        "Sem receita registrada no mês, não há como medir quanto sobrou do que entrou.",
    });
  }

  const savedCents = metrics.incomeCents - metrics.expenseCents;
  const rate = savedCents / metrics.incomeCents;

  if (savedCents < 0) {
    return buildComponent({
      key: "savings",
      label: "Taxa de poupança",
      weight,
      score: 0,
      detail:
        `As despesas superaram a receita em ${formatBRL(Math.abs(savedCents))}. ` +
        "A taxa de poupança ficou negativa e o componente zera.",
    });
  }

  return buildComponent({
    key: "savings",
    label: "Taxa de poupança",
    weight,
    score: rate / HEALTH_LIMITS.savingsFullRate,
    detail:
      `Sobraram ${formatBRL(savedCents)} dos ${formatBRL(metrics.incomeCents)} de receita, ` +
      `uma taxa de ${percent(rate)}. A nota fica cheia a partir de ${percent(HEALTH_LIMITS.savingsFullRate)}.`,
  });
}

function fixedExpensesComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.fixedExpenses;
  const ratio =
    metrics.incomeCents > 0
      ? Math.max(0, metrics.fixedExpenseCents / metrics.incomeCents)
      : 1;

  const score =
    (HEALTH_LIMITS.fixedWorstRate - ratio) /
    (HEALTH_LIMITS.fixedWorstRate - HEALTH_LIMITS.fixedBestRate);

  const baseDetail =
    `A nota fica cheia até ${percent(HEALTH_LIMITS.fixedBestRate)} da receita e zera em ` +
    `${percent(HEALTH_LIMITS.fixedWorstRate)}.`;

  if (metrics.incomeCents <= 0) {
    return buildComponent({
      key: "fixedExpenses",
      label: "Despesas fixas sobre a renda",
      weight,
      score: 0,
      detail: `Sem receita registrada no mês, não há como medir o peso das despesas fixas. ${baseDetail}`,
    });
  }

  if (metrics.fixedExpenseSource === "heuristic") {
    return buildComponent({
      key: "fixedExpenses",
      label: "Despesas fixas sobre a renda",
      weight,
      score,
      detail:
        "Sem recorrências ativas, usamos a heurística por nome de categoria " +
        "(moradia, aluguel, assinatura, internet, telefone, energia, água). " +
        `Ela encontrou ${formatBRL(metrics.fixedExpenseCents)}, ou ${percent(ratio)} da receita de ` +
        `${formatBRL(metrics.incomeCents)}. ${baseDetail}`,
    });
  }

  if (metrics.fixedExpenseSource === "none") {
    return buildComponent({
      key: "fixedExpenses",
      label: "Despesas fixas sobre a renda",
      weight,
      score: 1,
      detail:
        "Não há recorrências ativas nem despesas em categorias de gasto fixo conhecidas neste mês. " +
        `O componente fica com a nota cheia. ${baseDetail}`,
    });
  }

  if (metrics.fixedExpenseCents === 0) {
    return buildComponent({
      key: "fixedExpenses",
      label: "Despesas fixas sobre a renda",
      weight,
      score: 1,
      detail:
        "Nenhuma despesa vinculada a recorrências ativas foi lançada neste mês, então o componente fica com a nota cheia. " +
        baseDetail,
    });
  }

  return buildComponent({
    key: "fixedExpenses",
    label: "Despesas fixas sobre a renda",
    weight,
    score,
    detail:
      `${formatBRL(metrics.fixedExpenseCents)} de despesas vinculadas a recorrências ativas ` +
      `equivalem a ${percent(ratio)} da receita de ${formatBRL(metrics.incomeCents)}. ${baseDetail}`,
  });
}

function expenseRatioComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.expenseRatio;

  if (metrics.incomeCents <= 0) {
    return buildComponent({
      key: "expenseRatio",
      label: "Despesa sobre receita",
      weight,
      score: 0,
      detail: "Sem receita registrada no mês, não há como comparar despesa e receita.",
    });
  }

  const ratio = Math.max(0, metrics.expenseCents / metrics.incomeCents);
  const score =
    (HEALTH_LIMITS.expenseRatioWorstRate - ratio) /
    (HEALTH_LIMITS.expenseRatioWorstRate - HEALTH_LIMITS.expenseRatioBestRate);

  return buildComponent({
    key: "expenseRatio",
    label: "Despesa sobre receita",
    weight,
    score,
    detail:
      `As despesas de ${formatBRL(metrics.expenseCents)} equivalem a ${percent(ratio)} da receita de ` +
      `${formatBRL(metrics.incomeCents)}. A nota fica cheia até ${percent(HEALTH_LIMITS.expenseRatioBestRate)} ` +
      `e zera em ${percent(HEALTH_LIMITS.expenseRatioWorstRate)}.`,
  });
}

function regularityComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.regularity;
  const values = metrics.expenseHistoryCents;
  const cv = coefficientOfVariation(values);

  if (cv === null) {
    return buildComponent({
      key: "regularity",
      label: "Regularidade dos gastos",
      weight,
      score: 0,
      detail:
        "São necessários pelo menos 2 meses com despesas para medir a variação dos gastos.",
    });
  }

  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;

  if (mean === 0) {
    return buildComponent({
      key: "regularity",
      label: "Regularidade dos gastos",
      weight,
      score: 1,
      detail:
        "As despesas ficaram em zero nos meses analisados, então não houve variação. " +
        "O componente fica com a nota cheia.",
    });
  }

  const score =
    (HEALTH_LIMITS.regularityWorstCv - cv) /
    (HEALTH_LIMITS.regularityWorstCv - HEALTH_LIMITS.regularityBestCv);

  return buildComponent({
    key: "regularity",
    label: "Regularidade dos gastos",
    weight,
    score,
    detail:
      `A despesa variou ${percent(cv)} em torno da média de ${formatBRL(mean)} nos ` +
      `${plural(values.length, "mês analisado", "meses analisados")}. A nota fica cheia até ` +
      `${percent(HEALTH_LIMITS.regularityBestCv)} de variação e zera em ` +
      `${percent(HEALTH_LIMITS.regularityWorstCv)}.`,
  });
}

function netWorthComponent(metrics: HealthMetrics): HealthComponent {
  const weight = HEALTH_WEIGHTS.netWorth;
  const before = metrics.balanceThreeMonthsAgoCents;
  const now = metrics.totalBalanceCents;

  if (before === 0) {
    const grew = now > 0;
    return buildComponent({
      key: "netWorth",
      label: "Evolução do patrimônio",
      weight,
      score: grew ? 1 : 0,
      detail:
        `O saldo total estava em ${formatBRL(0)} três meses atrás e agora é ${formatBRL(now)}. ` +
        (grew
          ? "Houve crescimento a partir de zero, então o componente fica com a nota cheia. "
          : "Não houve evolução no período, então o componente zera. ") +
        `A nota fica cheia com crescimento de ${percent(HEALTH_LIMITS.netWorthFullGrowth)} ou mais.`,
    });
  }

  const growth = (now - before) / Math.abs(before);
  const score = growth > 0 ? growth / HEALTH_LIMITS.netWorthFullGrowth : 0;

  return buildComponent({
    key: "netWorth",
    label: "Evolução do patrimônio",
    weight,
    score,
    detail:
      `O saldo total passou de ${formatBRL(before)} para ${formatBRL(now)} nos últimos 3 meses ` +
      `(${signedPercent(growth)}). ` +
      (growth > 0
        ? `A nota fica cheia com crescimento de ${percent(HEALTH_LIMITS.netWorthFullGrowth)} ou mais.`
        : "Como o saldo não cresceu, o componente zera."),
  });
}

/**
 * Monta a nota do mês. Com menos de 2 meses de lançamentos ou sem receita no
 * mês, devolve insufficientData e não inventa nota: a lista de componentes fica
 * vazia para a tela explicar o que falta.
 */
export function computeHealthScore(
  month: string,
  metrics: HealthMetrics,
): HealthScore {
  const insufficientData =
    metrics.monthsWithEntries < 2 || metrics.incomeCents <= 0;

  if (insufficientData) {
    return {
      month,
      score: 0,
      band: "critical",
      components: [],
      insufficientData: true,
    };
  }

  const components = [
    reserveComponent(metrics),
    savingsComponent(metrics),
    fixedExpensesComponent(metrics),
    expenseRatioComponent(metrics),
    regularityComponent(metrics),
    netWorthComponent(metrics),
  ];

  const score = clamp(
    Math.round(components.reduce((sum, component) => sum + component.points, 0)),
    0,
    100,
  );

  return {
    month,
    score,
    band: healthBand(score),
    components,
    insufficientData: false,
  };
}
