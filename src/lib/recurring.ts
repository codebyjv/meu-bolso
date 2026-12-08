/**
 * Cálculos de transações recorrentes.
 *
 * As datas são tratadas como "dia inteiro" em UTC, do mesmo jeito que o resto
 * do app formata e compara lançamentos. Nada aqui toca no banco: são funções
 * puras para poder testar as bordas de calendário com facilidade.
 */

export type RecurringFrequencyValue = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

/** Limite de segurança para laços que percorrem ocorrências. */
const MAX_OCCURRENCES = 100_000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Zera horas, minutos e segundos preservando o dia no fuso UTC. */
export function startOfDayUTC(value: Date): Date {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
  );
}

/** Converte "2026-01-31" em uma Date UTC à meia-noite. Retorna null se inválida. */
export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));

  // Rejeita datas que "transbordam", como 2026-02-31.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== monthIndex ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

/** Chave estável de um dia: "2026-01-31". */
export function toDateKey(value: Date): string {
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(
    value.getUTCDate(),
  )}`;
}

/** Quantidade de dias do mês (monthIndex começa em zero). */
export function daysInMonthUTC(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addDaysUTC(value: Date, days: number): Date {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate() + days),
  );
}

/**
 * Avança meses mantendo o "dia âncora" da regra.
 *
 * O âncora é importante: uma regra do dia 31 precisa cair em 28/29/30 nos meses
 * curtos, mas voltar para 31 no mês seguinte. Por isso a próxima data é
 * calculada a partir do âncora, e não do dia já ajustado.
 */
function addMonthsUTC(value: Date, months: number, anchorDay: number): Date {
  const totalMonths = value.getUTCMonth() + months;
  const targetYear = value.getUTCFullYear() + Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const day = Math.min(
    Math.max(anchorDay, 1),
    daysInMonthUTC(targetYear, targetMonth),
  );

  return new Date(Date.UTC(targetYear, targetMonth, day));
}

function normalizeInterval(interval: number): number {
  if (!Number.isFinite(interval)) return 1;
  return Math.max(1, Math.trunc(interval));
}

/**
 * Próxima data depois de `value` para a frequência e o intervalo informados.
 *
 * `anchorDay` deve ser o dia do mês da data de início da regra. Ele garante o
 * ajuste de fim de mês sem perder o dia original nos meses seguintes.
 */
export function nextOccurrence(
  value: Date,
  frequency: RecurringFrequencyValue,
  interval: number,
  anchorDay: number = value.getUTCDate(),
): Date {
  const step = normalizeInterval(interval);

  switch (frequency) {
    case "DAILY":
      return addDaysUTC(value, step);
    case "WEEKLY":
      return addDaysUTC(value, step * 7);
    case "MONTHLY":
      return addMonthsUTC(value, step, anchorDay);
    case "YEARLY":
      return addMonthsUTC(value, step * 12, anchorDay);
  }

  throw new Error(`Frequência inválida: ${frequency}`);
}

/** Primeira ocorrência da regra que seja igual ou posterior a `from`. */
export function firstOccurrenceOnOrAfter(
  startDate: Date,
  frequency: RecurringFrequencyValue,
  interval: number,
  from: Date,
): Date {
  const start = startOfDayUTC(startDate);
  const limit = startOfDayUTC(from);
  const anchorDay = start.getUTCDate();

  let current = start;
  let guard = 0;
  while (current.getTime() < limit.getTime() && guard < MAX_OCCURRENCES) {
    current = nextOccurrence(current, frequency, interval, anchorDay);
    guard += 1;
  }

  return current;
}

export interface RecurringSchedule {
  startDate: Date;
  endDate?: Date | null;
  frequency: RecurringFrequencyValue;
  interval: number;
  nextRunDate: Date;
}

export interface DueOccurrence {
  date: Date;
  skipped: boolean;
}

export interface DueOccurrencesResult {
  /** Datas vencidas, incluindo as puladas (marcadas com skipped). */
  occurrences: DueOccurrence[];
  /** Próxima data ainda não processada, mesmo quando já passou do fim. */
  nextRunDate: Date;
  /** Verdadeiro quando a próxima data ultrapassa endDate. */
  ended: boolean;
}

/**
 * Lista as ocorrências vencidas desde nextRunDate até `today` (inclusive).
 *
 * Regras:
 * - só entram datas até hoje; o futuro fica como "próxima ocorrência";
 * - datas puladas continuam na lista com skipped = true, para que a regra
 *   avance nextRunDate sem criar lançamento;
 * - endDate encerra a série, mesmo que ainda haja datas até hoje;
 * - chamar de novo com o nextRunDate retornado não devolve nada, o que torna
 *   a geração idempotente.
 */
export function listDueOccurrences(
  schedule: RecurringSchedule,
  today: Date,
  skippedDates: readonly Date[] = [],
): DueOccurrencesResult {
  const start = startOfDayUTC(schedule.startDate);
  const end = schedule.endDate ? startOfDayUTC(schedule.endDate) : null;
  const todayStart = startOfDayUTC(today);
  const anchorDay = start.getUTCDate();

  const skippedKeys = new Set(skippedDates.map((date) => toDateKey(startOfDayUTC(date))));

  let cursor = startOfDayUTC(schedule.nextRunDate);
  if (cursor.getTime() < start.getTime()) cursor = start;

  const occurrences: DueOccurrence[] = [];
  let guard = 0;

  while (cursor.getTime() <= todayStart.getTime() && guard < MAX_OCCURRENCES) {
    if (end && cursor.getTime() > end.getTime()) break;

    occurrences.push({
      date: cursor,
      skipped: skippedKeys.has(toDateKey(cursor)),
    });

    cursor = nextOccurrence(cursor, schedule.frequency, schedule.interval, anchorDay);
    guard += 1;
  }

  return {
    occurrences,
    nextRunDate: cursor,
    ended: Boolean(end && cursor.getTime() > end.getTime()),
  };
}

/** Datas efetivamente geradas (vencidas e não puladas). */
export function dueEntryDates(result: DueOccurrencesResult): Date[] {
  return result.occurrences
    .filter((occurrence) => !occurrence.skipped)
    .map((occurrence) => occurrence.date);
}

const SINGLE_FREQUENCY_LABEL: Record<RecurringFrequencyValue, string> = {
  DAILY: "Todo dia",
  WEEKLY: "Toda semana",
  MONTHLY: "Todo mês",
  YEARLY: "Todo ano",
};

const PLURAL_FREQUENCY: Record<RecurringFrequencyValue, string> = {
  DAILY: "dias",
  WEEKLY: "semanas",
  MONTHLY: "meses",
  YEARLY: "anos",
};

/** Texto legível da recorrência: "Todo mês", "A cada 2 semanas". */
export function describeFrequency(
  frequency: RecurringFrequencyValue,
  interval: number,
): string {
  const step = normalizeInterval(interval);
  if (step === 1) return SINGLE_FREQUENCY_LABEL[frequency];
  return `A cada ${step} ${PLURAL_FREQUENCY[frequency]}`;
}
