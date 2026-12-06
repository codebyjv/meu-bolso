/**
 * Utilitários de dinheiro do Meu Bolso.
 *
 * Internamente os valores são sempre inteiros em centavos para evitar
 * imprecisão de ponto flutuante.
 */

/**
 * Converte um texto monetário em centavos.
 *
 * Aceita formatos brasileiros e norte-americanos:
 * - "1.234,56", "-1.234,56", "R$ 1.234,56"
 * - "1234.56", "1,234.56"
 * - "(123,45)" indica valor negativo
 *
 * Regra de desambiguação (documentada de propósito):
 * 1. Se os dois separadores aparecem, o ÚLTIMO é o decimal
 *    ("1.234,56" => 123456 e "1,234.56" => 123456).
 * 2. Se aparece apenas UM separador e ele tem exatamente 3 dígitos depois,
 *    ele é tratado como separador de milhar ("1.234" = 1234 reais).
 * 3. Vários separadores iguais são tratados como separadores de milhar
 *    ("1.234.567" = 1234567 reais).
 *
 * Retorna null para texto vazio ou inválido.
 */
export function parseAmountToCents(raw: string): number | null {
  if (typeof raw !== "string") return null;

  let text = raw.trim();
  if (!text) return null;

  let negative = false;

  // Parênteses em qualquer posição indicam valor negativo: "(123,45)" ou "R$ (123,45)".
  const parenthesized = text.match(/\(([^)]*)\)/);
  if (parenthesized) {
    negative = true;
    text = parenthesized[1] ?? "";
  }

  // Remove símbolos de moeda, letras e espaços; mantém dígitos e separadores.
  text = text.replace(/[^\d.,+\-]/g, "");

  // Sinal explícito no início.
  if (text.startsWith("-")) {
    negative = true;
    text = text.slice(1);
  } else if (text.startsWith("+")) {
    text = text.slice(1);
  }

  // Sobrou algo que não seja dígito/separador? Inválido.
  if (!text || !/^[\d.,]+$/.test(text)) return null;

  const dotCount = (text.match(/\./g) ?? []).length;
  const commaCount = (text.match(/,/g) ?? []).length;
  const lastDot = text.lastIndexOf(".");
  const lastComma = text.lastIndexOf(",");

  let decimalSeparator: "." | "," | null = null;

  if (dotCount > 0 && commaCount > 0) {
    // Os dois separadores existem: o último é o decimal.
    decimalSeparator = lastDot > lastComma ? "." : ",";
  } else if (dotCount === 1) {
    // Apenas um ponto. Se houver exatamente 3 dígitos depois, é milhar ("1.234").
    decimalSeparator = text.length - lastDot - 1 === 3 ? null : ".";
  } else if (commaCount === 1) {
    // Apenas uma vírgula. Se houver exatamente 3 dígitos depois, é milhar ("1,234").
    decimalSeparator = text.length - lastComma - 1 === 3 ? null : ",";
  }
  // Vários separadores iguais (ou nenhum) => todos tratados como milhar.

  let integerPart: string;
  let fractionPart = "";

  if (decimalSeparator) {
    const index = decimalSeparator === "." ? lastDot : lastComma;
    integerPart = text.slice(0, index);
    fractionPart = text.slice(index + 1);
  } else {
    integerPart = text;
  }

  integerPart = integerPart.replace(/[.,]/g, "");

  if (!/^\d*$/.test(integerPart) || !/^\d*$/.test(fractionPart)) return null;
  if (integerPart === "" && fractionPart === "") return null;

  const whole = integerPart === "" ? 0 : Number(integerPart);
  if (!Number.isSafeInteger(whole)) return null;

  let cents: number;

  if (fractionPart.length === 0) {
    cents = whole * 100;
  } else if (fractionPart.length <= 2) {
    // Completa com zero à direita: "1,5" => 150 centavos.
    cents = whole * 100 + Number(fractionPart.padEnd(2, "0"));
  } else {
    // Mais de duas casas decimais: arredonda para o centavo mais próximo.
    const value = Number(`${whole}.${fractionPart}`);
    if (!Number.isFinite(value)) return null;
    cents = Math.round(value * 100);
  }

  if (!Number.isSafeInteger(cents)) return null;

  // Evita "-0".
  if (cents === 0) return 0;

  return negative ? -cents : cents;
}

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Formata centavos como moeda brasileira: 123456 => "R$ 1.234,56". */
export function formatBRL(cents: number): string {
  // O Intl usa espaço não separável (U+00A0); trocamos por espaço comum para
  // manter a saída previsível em testes, telas e relatórios.
  return brlFormatter.format(centsToNumber(cents)).replace(/\u00A0/g, " ");
}

/** Como formatBRL, mas prefixa "+" quando o valor é positivo. */
export function formatCentsSigned(cents: number): string {
  const formatted = formatBRL(cents);
  return cents > 0 ? `+${formatted}` : formatted;
}

/** Converte centavos para reais: 123456 => 1234.56. */
export function centsToNumber(cents: number): number {
  return cents / 100;
}

/**
 * Converte reais para centavos arredondando para o centavo mais próximo.
 * O epsilon corrige casos como 1.005, que em binário fica 1.004999...
 */
export function numberToCents(value: number): number {
  const sign = value < 0 ? -1 : 1;
  return sign * Math.round((Math.abs(value) + Number.EPSILON) * 100);
}
