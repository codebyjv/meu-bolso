export type EntryKind = "INCOME" | "EXPENSE" | "TRANSFER";
export type CategoryKind = "INCOME" | "EXPENSE";
export type AccountType = "CASH" | "CHECKING" | "SAVINGS" | "CREDIT";
export type EntryStatus = "PLANNED" | "CONFIRMED";
export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

/** Conta com saldo calculado a partir dos lançamentos. */
export interface AccountBalance {
  id: string;
  name: string;
  type: AccountType;
  reserve: boolean;
  goalCents: number | null;
  balanceCents: number;
}

/** Insight financeiro derivado dos lançamentos. */
export interface Insight {
  id: string;
  /** alert = algo para olhar, positive = boa notícia, neutral = informativo */
  tone: "alert" | "positive" | "neutral";
  title: string;
  detail: string;
  metricCents?: number;
  /** Percentual de variação, quando faz sentido */
  changePercent?: number;
  href?: string;
}

export interface HealthComponent {
  key: string;
  label: string;
  weight: number;
  /** 0 a 1 */
  score: number;
  points: number;
  detail: string;
}

export interface HealthScore {
  month: string;
  score: number;
  band: "critical" | "warning" | "healthy" | "excellent";
  components: HealthComponent[];
  /** Dados insuficientes para calcular com honestidade */
  insufficientData: boolean;
}


/** Uma transação lida de um arquivo OFX ou CSV, antes de virar lançamento. */
export interface ParsedTransaction {
  /** Data no formato ISO curto: YYYY-MM-DD */
  date: string;
  /** Valor em centavos. Positivo = entrada, negativo = saída. */
  amountCents: number;
  /** Descrição/histórico da transação */
  description: string;
  /** Identificador do banco (FITID no OFX). Usado para não importar duplicado. */
  externalId?: string;
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  /** Linhas que não puderam ser interpretadas */
  errors: string[];
  /** Linhas ignoradas de propósito (cabeçalho, saldo, linha em branco) */
  skipped: number;
}

/** Regra de categorização: se a descrição contém o padrão, aplica a categoria. */
export interface CategoryRule {
  id: string;
  pattern: string;
  categoryId: string;
  priority: number;
}

export interface ImportPreviewRow extends ParsedTransaction {
  suggestedCategoryId: string | null;
  duplicate: boolean;
}

export interface ImportPreview {
  rows: ImportPreviewRow[];
  errors: string[];
  skipped: number;
  totalInCents: number;
  totalOutCents: number;
}

export interface MonthSummary {
  month: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

export interface CategoryTotal {
  categoryId: string | null;
  categoryName: string;
  color: string;
  totalCents: number;
  percentage: number;
}

export interface BudgetProgress {
  id: string;
  categoryId: string;
  categoryName: string;
  color: string;
  limitCents: number;
  spentCents: number;
  percentage: number;
}
