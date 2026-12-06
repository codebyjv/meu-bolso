import { describe, expect, it } from "vitest";
import {
  centsToNumber,
  formatBRL,
  formatCentsSigned,
  numberToCents,
  parseAmountToCents,
} from "@/lib/money";

describe("parseAmountToCents", () => {
  it("interpreta o formato brasileiro completo", () => {
    expect(parseAmountToCents("1.234,56")).toBe(123456);
  });

  it("interpreta valores negativos", () => {
    expect(parseAmountToCents("-1.234,56")).toBe(-123456);
  });

  it("remove o símbolo de moeda e espaços", () => {
    expect(parseAmountToCents("R$ 1.234,56")).toBe(123456);
    expect(parseAmountToCents("R$ -1.234,56")).toBe(-123456);
    expect(parseAmountToCents("R$ 0,00")).toBe(0);
  });

  it("interpreta o formato norte-americano", () => {
    expect(parseAmountToCents("1234.56")).toBe(123456);
    expect(parseAmountToCents("1,234.56")).toBe(123456);
  });

  it("trata parênteses como valor negativo", () => {
    expect(parseAmountToCents("(123,45)")).toBe(-12345);
    expect(parseAmountToCents("R$ (1.234,56)")).toBe(-123456);
  });

  it("trata um único separador com 3 dígitos depois como milhar", () => {
    // Regra documentada: "1.234" são 1234 reais, não 1,234 real.
    expect(parseAmountToCents("1.234")).toBe(123400);
    expect(parseAmountToCents("1,234")).toBe(123400);
    expect(parseAmountToCents("12.345")).toBe(1234500);
  });

  it("trata vários separadores iguais como milhar", () => {
    expect(parseAmountToCents("1.234.567")).toBe(123456700);
    expect(parseAmountToCents("1.234.567,89")).toBe(123456789);
  });

  it("completa centavos com zero à direita", () => {
    expect(parseAmountToCents("0,5")).toBe(50);
    expect(parseAmountToCents("1,2")).toBe(120);
  });

  it("retorna null para entradas vazias ou inválidas", () => {
    expect(parseAmountToCents("")).toBeNull();
    expect(parseAmountToCents("   ")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
    expect(parseAmountToCents("R$")).toBeNull();
    expect(parseAmountToCents("1.234,56-")).toBeNull();
  });
});

describe("formatBRL", () => {
  it("formata centavos como reais", () => {
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
    expect(formatBRL(-4590)).toBe("-R$ 45,90");
    expect(formatBRL(0)).toBe("R$ 0,00");
  });
});

describe("formatCentsSigned", () => {
  it("prefixa o sinal de mais em valores positivos", () => {
    expect(formatCentsSigned(123456)).toBe("+R$ 1.234,56");
  });

  it("mantém o sinal negativo e não altera o zero", () => {
    expect(formatCentsSigned(-4590)).toBe("-R$ 45,90");
    expect(formatCentsSigned(0)).toBe("R$ 0,00");
  });
});

describe("conversão entre centavos e reais", () => {
  it("converte centavos em reais", () => {
    expect(centsToNumber(123456)).toBe(1234.56);
    expect(centsToNumber(-4590)).toBe(-45.9);
  });

  it("arredonda ao converter reais para centavos", () => {
    expect(numberToCents(1234.56)).toBe(123456);
    expect(numberToCents(19.99)).toBe(1999);
    expect(numberToCents(-19.99)).toBe(-1999);
    // 1.005 é 1.004999... em binário; o epsilon garante o arredondamento correto.
    expect(numberToCents(1.005)).toBe(101);
    expect(numberToCents(-1.005)).toBe(-101);
  });
});
