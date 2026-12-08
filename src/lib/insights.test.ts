import { describe, expect, it } from "vitest";

import {
  buildAtypicalSpendingInsights,
  buildBudgetInsights,
  buildCategoryRisingInsights,
  buildDeliveryInsight,
  buildFixedExpenseInsight,
  buildInsights,
  buildSavingsInsight,
  buildTransportInsight,
  sortInsights,
  type CategoryAmount,
  type MonthCategoryTotals,
  type MonthTotal,
} from "@/lib/insights";
import type { BudgetProgress, Insight } from "@/types";

function category(
  categoryId: string,
  categoryName: string,
  totalCents: number,
): CategoryAmount {
  return { categoryId, categoryName, totalCents };
}

function month(
  monthKey: string,
  categories: CategoryAmount[],
): MonthCategoryTotals {
  return { month: monthKey, categories };
}

function total(monthKey: string, totalCents: number): MonthTotal {
  return { month: monthKey, totalCents };
}

function budget(
  categoryId: string,
  categoryName: string,
  limitCents: number,
  spentCents: number,
): BudgetProgress {
  return {
    id: `budget-${categoryId}`,
    categoryId,
    categoryName,
    color: "#64748b",
    limitCents,
    spentCents,
    percentage: Math.round((spentCents / limitCents) * 100),
  };
}

describe("buildCategoryRisingInsights", () => {
  it("gera alerta quando a categoria sobe pelo menos 20% e R$ 50,00", () => {
    const previous = [
      month("2026-08", [category("mercado", "Mercado", 20000)]),
      month("2026-09", [category("mercado", "Mercado", 20000)]),
      month("2026-10", [category("mercado", "Mercado", 20000)]),
    ];

    const insights = buildCategoryRisingInsights(
      [category("mercado", "Mercado", 30000)],
      previous,
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].title).toContain("Mercado");
    expect(insights[0].title).toContain("50%");
    expect(insights[0].metricCents).toBe(10000);
    expect(insights[0].href).toContain("categoria=mercado");
  });

  it("não gera sem os 3 meses anteriores", () => {
    const previous = [
      month("2026-09", [category("mercado", "Mercado", 20000)]),
      month("2026-10", [category("mercado", "Mercado", 20000)]),
    ];

    expect(
      buildCategoryRisingInsights(
        [category("mercado", "Mercado", 40000)],
        previous,
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera para categoria sem histórico", () => {
    const previous = [
      month("2026-08", [category("mercado", "Mercado", 20000)]),
      month("2026-09", [category("mercado", "Mercado", 20000)]),
      month("2026-10", [category("mercado", "Mercado", 20000)]),
    ];

    expect(
      buildCategoryRisingInsights(
        [category("nova", "Categoria nova", 50000)],
        previous,
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera quando a diferença fica abaixo de R$ 50,00", () => {
    const previous = [
      month("2026-08", [category("mercado", "Mercado", 15000)]),
      month("2026-09", [category("mercado", "Mercado", 15000)]),
      month("2026-10", [category("mercado", "Mercado", 15000)]),
    ];

    expect(
      buildCategoryRisingInsights(
        [category("mercado", "Mercado", 19000)],
        previous,
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("mostra apenas a categoria com maior aumento", () => {
    const previous = [
      month("2026-08", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-09", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-10", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
    ];

    const insights = buildCategoryRisingInsights(
      [
        category("mercado", "Mercado", 25000),
        category("lazer", "Lazer", 18000),
      ],
      previous,
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].title).toContain("Mercado");
  });
});

describe("buildDeliveryInsight", () => {
  it("gera alerta quando delivery sobe pelo menos 20% e R$ 30,00", () => {
    const insights = buildDeliveryInsight(
      12000,
      [total("2026-08", 8000), total("2026-09", 8000), total("2026-10", 8000)],
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].metricCents).toBe(4000);
    expect(insights[0].title).toContain("Delivery");
  });

  it("não gera quando o aumento fica abaixo de R$ 30,00", () => {
    expect(
      buildDeliveryInsight(
        10000,
        [total("2026-08", 9000), total("2026-09", 9000), total("2026-10", 9000)],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera sem histórico de 3 meses", () => {
    expect(
      buildDeliveryInsight(
        30000,
        [total("2026-09", 8000), total("2026-10", 8000)],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera quando a média anterior é zero", () => {
    expect(
      buildDeliveryInsight(
        30000,
        [
          total("2026-08", 0),
          total("2026-09", 0),
          total("2026-10", 0),
        ],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });
});

describe("buildTransportInsight", () => {
  it("gera alerta quando os 3 meses são crescentes", () => {
    const insights = buildTransportInsight(
      [
        total("2026-09", 10000),
        total("2026-10", 15000),
        total("2026-11", 20000),
      ],
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].changePercent).toBe(100);
    expect(insights[0].metricCents).toBe(10000);
  });

  it("não gera quando a série não é crescente mês a mês", () => {
    expect(
      buildTransportInsight(
        [
          total("2026-09", 10000),
          total("2026-10", 12000),
          total("2026-11", 11000),
        ],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera quando o primeiro mês é zero", () => {
    expect(
      buildTransportInsight(
        [
          total("2026-09", 0),
          total("2026-10", 10000),
          total("2026-11", 20000),
        ],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });
});

describe("buildFixedExpenseInsight", () => {
  it("alerta quando despesas fixas passam de 50% da renda", () => {
    const insights = buildFixedExpenseInsight({
      fixedExpenseCents: 60000,
      incomeCents: 100000,
      source: "recurring",
    });

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].title).toContain("60%");
    expect(insights[0].detail).toContain("regras recorrentes ativas");
  });

  it("mostra no detalhe quando o número veio da heurística", () => {
    const insights = buildFixedExpenseInsight({
      fixedExpenseCents: 55000,
      incomeCents: 100000,
      source: "heuristic",
    });

    expect(insights[0].detail).toContain("categorias de despesa fixa");
    expect(insights[0].detail).toContain("não há recorrência cadastrada");
  });

  it("não alerta exatamente em 50%", () => {
    expect(
      buildFixedExpenseInsight({
        fixedExpenseCents: 50000,
        incomeCents: 100000,
        source: "recurring",
      }),
    ).toEqual([]);
  });

  it("não gera sem renda no mês", () => {
    expect(
      buildFixedExpenseInsight({
        fixedExpenseCents: 60000,
        incomeCents: 0,
        source: "recurring",
      }),
    ).toEqual([]);
  });
});

describe("buildSavingsInsight", () => {
  it("gera insight positivo quando a despesa cai pelo menos 10% e R$ 100,00", () => {
    const insights = buildSavingsInsight(
      80000,
      100000,
      "novembro de 2026",
      "2026-11",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("positive");
    expect(insights[0].metricCents).toBe(20000);
    expect(insights[0].href).toBe("/dashboard?mes=2026-11");
  });

  it("não gera quando a queda fica abaixo de R$ 100,00", () => {
    expect(
      buildSavingsInsight(91000, 100000, "novembro de 2026"),
    ).toEqual([]);
  });

  it("não gera quando a queda fica abaixo de 10%", () => {
    expect(
      buildSavingsInsight(110000, 120000, "novembro de 2026"),
    ).toEqual([]);
  });

  it("não gera sem despesa no mês anterior", () => {
    expect(buildSavingsInsight(0, 0, "novembro de 2026")).toEqual([]);
  });

  it("não gera sem despesa no mês atual", () => {
    expect(buildSavingsInsight(0, 100000, "novembro de 2026")).toEqual([]);
  });
});

describe("buildBudgetInsights", () => {
  it("alerta estouro e mostra no máximo 2 categorias", () => {
    const insights = buildBudgetInsights(
      [
        budget("mercado", "Mercado", 10000, 12000),
        budget("lazer", "Lazer", 10000, 9500),
        budget("transporte", "Transporte", 10000, 9100),
      ],
      "novembro de 2026",
      "2026-11",
    );

    expect(insights).toHaveLength(2);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].title).toContain("estourado");
    expect(insights[1].tone).toBe("neutral");
    expect(insights[0].href).toBe("/budgets?mes=2026-11");
  });

  it("não gera abaixo de 90% do limite", () => {
    expect(
      buildBudgetInsights(
        [budget("mercado", "Mercado", 10000, 8900)],
        "novembro de 2026",
      ),
    ).toEqual([]);
  });
});

describe("buildAtypicalSpendingInsights", () => {
  it("alerta quando a categoria passa de média + 2 desvios padrão", () => {
    const previous = [
      month("2026-05", [category("mercado", "Mercado", 10000)]),
      month("2026-06", [category("mercado", "Mercado", 10000)]),
      month("2026-07", [category("mercado", "Mercado", 10000)]),
      month("2026-08", [category("mercado", "Mercado", 10000)]),
      month("2026-09", [category("mercado", "Mercado", 10000)]),
      month("2026-10", [category("mercado", "Mercado", 10000)]),
    ];

    const insights = buildAtypicalSpendingInsights(
      [category("mercado", "Mercado", 30000)],
      previous,
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].tone).toBe("alert");
    expect(insights[0].title).toContain("Gasto atípico");
  });

  it("não gera com menos de 4 meses de dados", () => {
    const previous = [
      month("2026-05", [category("mercado", "Mercado", 10000)]),
      month("2026-06", [category("mercado", "Mercado", 10000)]),
      month("2026-07", [category("mercado", "Mercado", 10000)]),
      month("2026-08", []),
      month("2026-09", []),
      month("2026-10", []),
    ];

    expect(
      buildAtypicalSpendingInsights(
        [category("mercado", "Mercado", 30000)],
        previous,
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("não gera quando o valor fica dentro do esperado", () => {
    const previous = [
      month("2026-05", [category("mercado", "Mercado", 10000)]),
      month("2026-06", [category("mercado", "Mercado", 10000)]),
      month("2026-07", [category("mercado", "Mercado", 10000)]),
      month("2026-08", [category("mercado", "Mercado", 10000)]),
      month("2026-09", [category("mercado", "Mercado", 10000)]),
      month("2026-10", [category("mercado", "Mercado", 10000)]),
    ];

    expect(
      buildAtypicalSpendingInsights(
        [category("mercado", "Mercado", 10000)],
        previous,
        "novembro de 2026",
      ),
    ).toEqual([]);
  });

  it("mostra no máximo 1 categoria atípica", () => {
    const previous = [
      month("2026-05", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-06", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-07", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-08", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-09", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
      month("2026-10", [
        category("mercado", "Mercado", 10000),
        category("lazer", "Lazer", 10000),
      ]),
    ];

    const insights = buildAtypicalSpendingInsights(
      [
        category("mercado", "Mercado", 30000),
        category("lazer", "Lazer", 25000),
      ],
      previous,
      "novembro de 2026",
    );

    expect(insights).toHaveLength(1);
    expect(insights[0].title).toContain("Mercado");
  });
});

describe("sortInsights", () => {
  it("ordena por tom e depois pelo maior impacto em centavos", () => {
    const insights: Insight[] = [
      { id: "neutro", tone: "neutral", title: "", detail: "", metricCents: 100000 },
      { id: "positivo", tone: "positive", title: "", detail: "", metricCents: 10000 },
      { id: "alerta-pequeno", tone: "alert", title: "", detail: "", metricCents: 100 },
      { id: "alerta-grande", tone: "alert", title: "", detail: "", metricCents: 500 },
    ];

    expect(sortInsights(insights).map((insight) => insight.id)).toEqual([
      "alerta-grande",
      "alerta-pequeno",
      "positivo",
      "neutro",
    ]);
  });
});

describe("buildInsights", () => {
  it("retorna lista vazia quando não há histórico", () => {
    expect(
      buildInsights({
        month: "2026-11",
        monthLabel: "novembro de 2026",
        currentCategories: [],
        previousMonths: [],
        delivery: { currentCents: 0, previousMonths: [] },
        transport: [],
        fixedExpenses: {
          fixedExpenseCents: 0,
          incomeCents: 0,
          source: "heuristic",
        },
        currentExpenseCents: 0,
        previousExpenseCents: 0,
        budgets: [],
      }),
    ).toEqual([]);
  });
});
