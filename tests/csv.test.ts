import { describe, expect, it } from "vitest";
import { parseCSV } from "@/lib/csv";

describe("parseCSV", () => {
  it("detecta ';' e lê datas dd/mm/yyyy com valores 1.234,56", () => {
    const content = [
      "Data;Valor;Descrição;ID",
      "15/01/2024;1.234,56;Salário de janeiro;PIX-1",
      "16/01/2024;-45,90;Padaria São João;PIX-2",
    ].join("\n");

    const result = parseCSV(content);

    expect(result.errors).toEqual([]);
    expect(result.transactions).toHaveLength(2);
    // Cabeçalho é ignorado de propósito.
    expect(result.skipped).toBe(1);

    expect(result.transactions[0]).toEqual({
      date: "2024-01-15",
      amountCents: 123456,
      description: "Salário de janeiro",
      externalId: "PIX-1",
    });

    expect(result.transactions[1]).toEqual({
      date: "2024-01-16",
      amountCents: -4590,
      description: "Padaria São João",
      externalId: "PIX-2",
    });
  });

  it("detecta ',' e lê datas ISO com valores 1234.56", () => {
    const content = [
      "date,value,description",
      "2024-01-20,1234.56,Compra no exterior",
      "2024-01-21,-99.90,Assinatura",
    ].join("\n");

    const result = parseCSV(content);

    expect(result.errors).toEqual([]);
    expect(result.transactions).toHaveLength(2);
    expect(result.skipped).toBe(1);

    expect(result.transactions[0]).toEqual({
      date: "2024-01-20",
      amountCents: 123456,
      description: "Compra no exterior",
    });

    expect(result.transactions[1]).toEqual({
      date: "2024-01-21",
      amountCents: -9990,
      description: "Assinatura",
    });
  });

  it("retorna erro quando não há coluna de valor", () => {
    const content = ["Data;Descrição", "15/01/2024;Teste"].join("\n");

    const result = parseCSV(content);

    expect(result.transactions).toEqual([]);
    expect(result.errors).toEqual(["Coluna de valor não encontrada"]);
  });

  it("aceita colunas com acento/caixa diferentes e descrição entre aspas", () => {
    const content = [
      "DATA;Valor;HISTÓRICO",
      '15/01/2024;100,00;"Mercado; centro"',
    ].join("\n");

    const result = parseCSV(content);

    expect(result.errors).toEqual([]);
    expect(result.transactions).toHaveLength(1);
    expect(result.transactions[0]?.description).toBe("Mercado; centro");
    expect(result.transactions[0]?.externalId).toBeUndefined();
  });

  it("ignora linhas em branco e reporta linhas com poucas colunas", () => {
    const content = [
      "Data;Valor;Descrição",
      "",
      "15/01/2024;10,00;Ok",
      "16/01/2024;20,00",
    ].join("\n");

    const result = parseCSV(content);

    expect(result.transactions).toHaveLength(1);
    // Cabeçalho + linha em branco + linha incompleta.
    expect(result.skipped).toBe(3);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("Linha 4");
    expect(result.errors[0]).toContain("colunas insuficientes");
  });

  it("reporta data ou valor inválidos com o número da linha", () => {
    const content = [
      "Data;Valor;Descrição",
      "31/02/2024;10,00;Data impossível",
      "15/01/2024;abc;Valor inválido",
    ].join("\n");

    const result = parseCSV(content);

    expect(result.transactions).toEqual([]);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toContain("Linha 2");
    expect(result.errors[0]).toContain("data inválida");
    expect(result.errors[1]).toContain("Linha 3");
    expect(result.errors[1]).toContain("valor inválido");
  });

  it("retorna erro para conteúdo vazio", () => {
    const result = parseCSV("");

    expect(result.transactions).toEqual([]);
    expect(result.errors).toEqual(["Arquivo CSV vazio"]);
  });
});
