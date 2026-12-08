const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

/** Formata uma data (Date ou ISO) como dd/mm/aaaa, sempre em UTC. */
export function formatDateBR(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return dateFormatter.format(date);
}

/** Formata uma data (Date ou ISO) como dd/mm. */
export function formatShortDateBR(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return shortDateFormatter.format(date);
}

/** Converte uma Date para o valor aceito por <input type="date">. */
export function toDateInputValue(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}

/** Variação percentual entre dois valores. Retorna null quando não há base. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Formato curto para eixos de gráfico: R$ 1,2 mil. */
export function formatCompactBRL(cents: number): string {
  const value = cents / 100;
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1000000) {
    return `${sign}R$ ${(abs / 1000000).toFixed(1).replace(".", ",")} mi`;
  }
  if (abs >= 1000) {
    return `${sign}R$ ${(abs / 1000).toFixed(1).replace(".", ",")} mil`;
  }
  return `${sign}R$ ${Math.round(abs)}`;
}

export const ENTRY_KIND_LABEL: Record<string, string> = {
  INCOME: "Receita",
  EXPENSE: "Despesa",
  TRANSFER: "Transferência",
};

export const ACCOUNT_TYPE_LABEL: Record<string, string> = {
  CASH: "Dinheiro",
  CHECKING: "Conta corrente",
  SAVINGS: "Caixinha",
  CREDIT: "Cartão de crédito",
};
