import { describe, expect, it } from "vitest";

import {
  HEALTH_WEIGHT_TOTAL,
  coefficientOfVariation,
  computeHealthScore,
  healthBand,
  isFixedExpenseCategory,
  type HealthMetrics,
} from "@/lib/health";

function metrics(overrides: Partial<HealthMetrics> = {}): HealthMetrics {
  return {
    incomeCents: 1_000_000,
    expenseCents: 500_000,
    reserveAccountCount: 1,
    reserveBalanceCents: 3_000_000,
    averageExpenseCents: 500_000,
    fixedExpenseCents: 200_000,
    fixedExpenseSource: "recurring",
    expenseHistoryCents: [500_000, 500_000, 500_000, 500_000, 500_000, 500_000],
    monthsWithEntries: 6,
    totalBalanceCents: 1_100_000,
    balanceThreeMonthsAgoCents: 1_000_000,
    ...overrides,
  };
}

function component(result: ReturnType<typeof computeHealthScore>, key: string) {
  const found = result.components.find((item) => item.key === key);
  if (!found) throw new Error(`Componente ${key} não encontrado`);
  return found;
}

describe("computeHealthScore", () => {
  it("atinge a nota máxima com todos os componentes cheios", () => {
    const result = computeHealthScore("2026-12", metrics());

    expect(result.insufficientData).toBe(false);
    expect(result.score).toBe(100);
    expect(result.band).toBe("excellent");
    expect(result.components).toHaveLength(6);
    expect(result.components.every((item) => item.points === item.weight)).toBe(
      true,
    );
    expect(HEALTH_WEIGHT_TOTAL).toBe(100);
  });

  it("atinge a nota mínima quando todos os componentes zeram", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({
        incomeCents: 100_000,
        expenseCents: 100_000,
        reserveAccountCount: 1,
        reserveBalanceCents: 0,
        averageExpenseCents: 100_000,
        fixedExpenseCents: 60_000,
        fixedExpenseSource: "heuristic",
        expenseHistoryCents: [1_000, 100_000, 20_000, 5_000, 80_000, 100_000],
        totalBalanceCents: 0,
        balanceThreeMonthsAgoCents: 100_000,
      }),
    );

    expect(result.insufficientData).toBe(false);
    expect(result.score).toBe(0);
    expect(result.band).toBe("critical");
    expect(result.components.every((item) => item.points === 0)).toBe(true);
  });

  it("marca dados insuficientes com menos de 2 meses de lançamentos", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({ monthsWithEntries: 1 }),
    );

    expect(result.insufficientData).toBe(true);
    expect(result.score).toBe(0);
    expect(result.components).toHaveLength(0);
  });

  it("marca dados insuficientes quando o mês não tem receita", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 0, expenseCents: 250_000 }),
    );

    expect(result.insufficientData).toBe(true);
    expect(result.components).toHaveLength(0);
  });

  it("zera a reserva e explica como marcar quando não há conta de reserva", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({ reserveAccountCount: 0, reserveBalanceCents: 0 }),
    );
    const reserve = component(result, "reserve");

    expect(reserve.score).toBe(0);
    expect(reserve.points).toBe(0);
    expect(reserve.detail).toContain("reserva de emergência");
    expect(reserve.detail).toContain("Finanças");
  });

  it("dá nota cheia à taxa de poupança em 20% ou mais", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 1_000_000, expenseCents: 800_000 }),
    );

    expect(component(result, "savings").score).toBe(1);
    expect(component(result, "savings").points).toBe(25);
  });

  it("dá nota cheia às despesas fixas em 20% e zera em 50%", () => {
    const best = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 1_000_000, fixedExpenseCents: 200_000 }),
    );
    const worst = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 1_000_000, fixedExpenseCents: 500_000 }),
    );

    expect(component(best, "fixedExpenses").score).toBe(1);
    expect(component(worst, "fixedExpenses").score).toBe(0);
  });

  it("dá nota cheia à despesa sobre receita em 70% e zera em 100%", () => {
    const best = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 1_000_000, expenseCents: 700_000 }),
    );
    const worst = computeHealthScore(
      "2026-12",
      metrics({ incomeCents: 1_000_000, expenseCents: 1_000_000 }),
    );

    expect(component(best, "expenseRatio").score).toBe(1);
    expect(component(worst, "expenseRatio").score).toBe(0);
  });

  it("dá nota cheia à regularidade em 40% de variação e zera em 70%", () => {
    const best = computeHealthScore(
      "2026-12",
      metrics({ expenseHistoryCents: [6_000, 14_000] }),
    );
    const worst = computeHealthScore(
      "2026-12",
      metrics({ expenseHistoryCents: [3_000, 17_000] }),
    );

    expect(component(best, "regularity").score).toBe(1);
    expect(component(worst, "regularity").score).toBe(0);
  });

  it("dá nota cheia à evolução do patrimônio com crescimento de 10%", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({ balanceThreeMonthsAgoCents: 1_000_000, totalBalanceCents: 1_100_000 }),
    );

    expect(component(result, "netWorth").score).toBe(1);
    expect(component(result, "netWorth").points).toBe(5);
  });

  it("mantém cada componente entre 0 e 1 e a nota entre 0 e 100", () => {
    const result = computeHealthScore(
      "2026-12",
      metrics({
        incomeCents: 100_000,
        expenseCents: 900_000,
        reserveBalanceCents: 100_000_000,
        fixedExpenseCents: 500_000,
        expenseHistoryCents: [0, 900_000, 10_000, 700_000, 50_000, 300_000],
        totalBalanceCents: 5_000_000,
        balanceThreeMonthsAgoCents: 100_000,
      }),
    );

    for (const item of result.components) {
      expect(item.score).toBeGreaterThanOrEqual(0);
      expect(item.score).toBeLessThanOrEqual(1);
      expect(item.points).toBeGreaterThanOrEqual(0);
      expect(item.points).toBeLessThanOrEqual(item.weight);
    }
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe("healthBand", () => {
  it("respeita os limites das faixas", () => {
    expect(healthBand(0)).toBe("critical");
    expect(healthBand(39)).toBe("critical");
    expect(healthBand(40)).toBe("warning");
    expect(healthBand(59)).toBe("warning");
    expect(healthBand(60)).toBe("healthy");
    expect(healthBand(79)).toBe("healthy");
    expect(healthBand(80)).toBe("excellent");
    expect(healthBand(100)).toBe("excellent");
  });
});

describe("coefficientOfVariation", () => {
  it("retorna null com menos de dois valores", () => {
    expect(coefficientOfVariation([])).toBeNull();
    expect(coefficientOfVariation([10])).toBeNull();
  });

  it("retorna zero quando não há variação", () => {
    expect(coefficientOfVariation([500, 500, 500])).toBe(0);
  });

  it("calcula a variação em relação à média", () => {
    expect(coefficientOfVariation([6_000, 14_000])).toBeCloseTo(0.4, 5);
  });
});

describe("isFixedExpenseCategory", () => {
  it("reconhece categorias fixas mesmo com acento e maiúsculas", () => {
    expect(isFixedExpenseCategory("Água")).toBe(true);
    expect(isFixedExpenseCategory("ALUGUEL")).toBe(true);
    expect(isFixedExpenseCategory("Assinaturas de streaming")).toBe(true);
    expect(isFixedExpenseCategory("Energia elétrica")).toBe(true);
  });

  it("não confunde categorias variáveis", () => {
    expect(isFixedExpenseCategory("Mercado")).toBe(false);
    expect(isFixedExpenseCategory("Lazer")).toBe(false);
  });
});
