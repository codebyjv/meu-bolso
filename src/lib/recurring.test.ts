import { describe, expect, it } from "vitest";

import {
  daysInMonthUTC,
  describeFrequency,
  dueEntryDates,
  firstOccurrenceOnOrAfter,
  listDueOccurrences,
  nextOccurrence,
  parseDateOnly,
  startOfDayUTC,
  toDateKey,
  type RecurringSchedule,
} from "@/lib/recurring";

/** Atalho para criar uma data UTC a partir de "aaaa-mm-dd". */
function day(value: string): Date {
  const parsed = parseDateOnly(value);
  if (!parsed) throw new Error(`Data inválida no teste: ${value}`);
  return parsed;
}

describe("parseDateOnly", () => {
  it("converte aaaa-mm-dd em meia-noite UTC", () => {
    const date = parseDateOnly("2026-12-08");
    expect(date?.toISOString()).toBe("2026-12-08T00:00:00.000Z");
    expect(toDateKey(date!)).toBe("2026-12-08");
  });

  it("rejeita datas inexistentes", () => {
    expect(parseDateOnly("2026-02-31")).toBeNull();
    expect(parseDateOnly("2026-13-01")).toBeNull();
    expect(parseDateOnly("08/12/2026")).toBeNull();
  });

  it("normaliza horário para o começo do dia UTC", () => {
    const date = startOfDayUTC(new Date("2026-12-08T23:45:10.000Z"));
    expect(date.toISOString()).toBe("2026-12-08T00:00:00.000Z");
  });
});

describe("nextOccurrence", () => {
  it("ajusta 31 de janeiro para o fim de fevereiro em ano bissexto", () => {
    const next = nextOccurrence(day("2024-01-31"), "MONTHLY", 1, 31);
    expect(toDateKey(next)).toBe("2024-02-29");
  });

  it("ajusta 31 de janeiro para 28 de fevereiro em ano comum", () => {
    const next = nextOccurrence(day("2023-01-31"), "MONTHLY", 1, 31);
    expect(toDateKey(next)).toBe("2023-02-28");
  });

  it("volta para o dia 31 quando o mês seguinte tem o dia", () => {
    const february = nextOccurrence(day("2024-01-31"), "MONTHLY", 1, 31);
    const march = nextOccurrence(february, "MONTHLY", 1, 31);
    expect(toDateKey(march)).toBe("2024-03-31");
  });

  it("a cada dois meses mantém o âncora do dia 31", () => {
    const march = nextOccurrence(day("2026-01-31"), "MONTHLY", 2, 31);
    const may = nextOccurrence(march, "MONTHLY", 2, 31);
    expect(toDateKey(march)).toBe("2026-03-31");
    expect(toDateKey(may)).toBe("2026-05-31");
  });

  it("trata 29 de fevereiro em regra anual e volta em ano bissexto", () => {
    const start = day("2024-02-29");
    const y2025 = nextOccurrence(start, "YEARLY", 1, 29);
    const y2026 = nextOccurrence(y2025, "YEARLY", 1, 29);
    const y2027 = nextOccurrence(y2026, "YEARLY", 1, 29);
    const y2028 = nextOccurrence(y2027, "YEARLY", 1, 29);

    expect(toDateKey(y2025)).toBe("2025-02-28");
    expect(toDateKey(y2026)).toBe("2026-02-28");
    expect(toDateKey(y2027)).toBe("2027-02-28");
    expect(toDateKey(y2028)).toBe("2028-02-29");
  });

  it("soma semanas e respeita o intervalo", () => {
    const weekly = nextOccurrence(day("2026-12-08"), "WEEKLY", 1);
    const biweekly = nextOccurrence(day("2026-12-08"), "WEEKLY", 2);
    expect(toDateKey(weekly)).toBe("2026-12-15");
    expect(toDateKey(biweekly)).toBe("2026-12-22");
  });

  it("soma dias e respeita o intervalo", () => {
    const next = nextOccurrence(day("2026-12-30"), "DAILY", 3);
    expect(toDateKey(next)).toBe("2027-01-02");
  });
});

describe("daysInMonthUTC", () => {
  it("conhece fevereiro bissexto", () => {
    expect(daysInMonthUTC(2024, 1)).toBe(29);
    expect(daysInMonthUTC(2026, 1)).toBe(28);
    expect(daysInMonthUTC(2026, 0)).toBe(31);
  });
});

describe("firstOccurrenceOnOrAfter", () => {
  it("avança até a primeira data igual ou posterior ao limite", () => {
    const next = firstOccurrenceOnOrAfter(
      day("2026-01-31"),
      "MONTHLY",
      1,
      day("2026-04-01"),
    );
    expect(toDateKey(next)).toBe("2026-04-30");
  });
});

describe("listDueOccurrences", () => {
  const base: RecurringSchedule = {
    startDate: day("2026-01-01"),
    frequency: "MONTHLY",
    interval: 1,
    nextRunDate: day("2026-01-01"),
  };

  it("lista somente ocorrências até hoje", () => {
    const result = listDueOccurrences(base, day("2026-03-15"));
    expect(result.occurrences.map((item) => toDateKey(item.date))).toEqual([
      "2026-01-01",
      "2026-02-01",
      "2026-03-01",
    ]);
    expect(toDateKey(result.nextRunDate)).toBe("2026-04-01");
    expect(result.ended).toBe(false);
  });

  it("não lista nada quando nextRunDate está no futuro", () => {
    const result = listDueOccurrences(
      { ...base, nextRunDate: day("2026-06-01") },
      day("2026-03-15"),
    );
    expect(result.occurrences).toHaveLength(0);
    expect(toDateKey(result.nextRunDate)).toBe("2026-06-01");
  });

  it("não passa do fim do contrato", () => {
    const result = listDueOccurrences(
      { ...base, endDate: day("2026-03-15") },
      day("2026-05-01"),
    );
    expect(result.occurrences.map((item) => toDateKey(item.date))).toEqual([
      "2026-01-01",
      "2026-02-01",
      "2026-03-01",
    ]);
    expect(toDateKey(result.nextRunDate)).toBe("2026-04-01");
    expect(result.ended).toBe(true);
  });

  it("para imediatamente quando o fim já passou", () => {
    const result = listDueOccurrences(
      { ...base, endDate: day("2025-12-31") },
      day("2026-05-01"),
    );
    expect(result.occurrences).toHaveLength(0);
    expect(result.ended).toBe(true);
  });

  it("respeita a data pulada e mantém a ocorrência na lista", () => {
    const result = listDueOccurrences(base, day("2026-03-15"), [day("2026-02-01")]);
    expect(result.occurrences.map((item) => [toDateKey(item.date), item.skipped])).toEqual([
      ["2026-01-01", false],
      ["2026-02-01", true],
      ["2026-03-01", false],
    ]);
    expect(dueEntryDates(result).map(toDateKey)).toEqual(["2026-01-01", "2026-03-01"]);
  });

  it("é idempotente ao reaproveitar o nextRunDate retornado", () => {
    const first = listDueOccurrences(base, day("2026-03-15"));
    const second = listDueOccurrences(
      { ...base, nextRunDate: first.nextRunDate },
      day("2026-03-15"),
    );
    expect(second.occurrences).toHaveLength(0);
    expect(second.nextRunDate.getTime()).toBe(first.nextRunDate.getTime());
  });

  it("nunca começa antes da data de início", () => {
    const result = listDueOccurrences(
      { ...base, nextRunDate: day("2025-10-01") },
      day("2026-02-10"),
    );
    expect(result.occurrences.map((item) => toDateKey(item.date))).toEqual([
      "2026-01-01",
      "2026-02-01",
    ]);
  });
});

describe("describeFrequency", () => {
  it("traduz a frequência para pt-BR", () => {
    expect(describeFrequency("MONTHLY", 1)).toBe("Todo mês");
    expect(describeFrequency("WEEKLY", 2)).toBe("A cada 2 semanas");
    expect(describeFrequency("YEARLY", 1)).toBe("Todo ano");
    expect(describeFrequency("DAILY", 5)).toBe("A cada 5 dias");
  });
});
