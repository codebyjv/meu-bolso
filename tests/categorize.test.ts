import { describe, expect, it } from "vitest";
import type { CategoryRule, ParsedTransaction } from "@/types";
import {
  applyRulesToTransactions,
  categorize,
  normalize,
} from "@/lib/categorize";

const rules: CategoryRule[] = [
  {
    id: "rule-sao-joao",
    pattern: "padaria sao joao",
    categoryId: "cat-padaria",
    priority: 1,
  },
  {
    id: "rule-padaria",
    pattern: "padaria",
    categoryId: "cat-alimentacao",
    priority: 5,
  },
];

describe("normalize", () => {
  it("remove acentos e coloca em minúsculas", () => {
    expect(normalize("Padaria São João")).toBe("padaria sao joao");
    expect(normalize("  AÇÃO   à Vista ")).toBe("acao a vista");
  });
});

describe("categorize", () => {
  it("casa sem diferenciar acentos", () => {
    const onlyAccentRule = rules.filter((rule) => rule.id === "rule-sao-joao");

    expect(categorize("Padaria São João", onlyAccentRule)).toBe("cat-padaria");
    expect(categorize("PADARIA SAO JOAO - CENTRO", onlyAccentRule)).toBe(
      "cat-padaria",
    );
  });

  it("dá prioridade à regra de maior priority", () => {
    // A regra "padaria" é mais curta, mas tem priority maior.
    expect(categorize("Padaria São João", rules)).toBe("cat-alimentacao");
  });

  it("em empate de priority, vence o padrão mais longo", () => {
    const tied: CategoryRule[] = [
      { id: "curta", pattern: "padaria", categoryId: "cat-curta", priority: 3 },
      {
        id: "longa",
        pattern: "padaria sao joao",
        categoryId: "cat-longa",
        priority: 3,
      },
    ];

    expect(categorize("Padaria São João", tied)).toBe("cat-longa");
  });

  it("ignora regras com padrão vazio", () => {
    const empty: CategoryRule[] = [
      { id: "vazia", pattern: "   ", categoryId: "cat-vazia", priority: 99 },
    ];

    expect(categorize("Padaria São João", empty)).toBeNull();
  });

  it("retorna null quando nenhuma regra casa", () => {
    expect(categorize("Posto de gasolina", rules)).toBeNull();
  });
});

describe("applyRulesToTransactions", () => {
  it("acrescenta suggestedCategoryId a cada transação", () => {
    const transactions: ParsedTransaction[] = [
      {
        date: "2024-01-15",
        amountCents: -1500,
        description: "Padaria São João",
      },
      {
        date: "2024-01-16",
        amountCents: -20000,
        description: "Posto de gasolina",
      },
    ];

    const result = applyRulesToTransactions(transactions, rules);

    expect(result).toHaveLength(2);
    expect(result[0]?.suggestedCategoryId).toBe("cat-alimentacao");
    expect(result[1]?.suggestedCategoryId).toBeNull();
    // Preserva os dados originais.
    expect(result[0]?.date).toBe("2024-01-15");
    expect(result[0]?.amountCents).toBe(-1500);
  });
});
