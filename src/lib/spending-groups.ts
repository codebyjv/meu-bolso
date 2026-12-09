import type { CategoryTotal } from "@/types";

export type SpendingGroupKey = "essential" | "leisure" | "reserve";

export const SPENDING_GROUPS: Record<
  SpendingGroupKey,
  { label: string; short: string; color: string }
> = {
  essential: { label: "Essenciais", short: "ESS", color: "#1f4c8c" },
  leisure: { label: "Lazer & Extra", short: "LAZ", color: "#b07a00" },
  reserve: { label: "Reserva", short: "RES", color: "#1f6b4f" },
};

const ESSENTIAL = new Set([
  "alimentacao",
  "mercado",
  "transporte",
  "moradia",
  "saude",
  "educacao",
]);

/** Normaliza o nome da categoria sem depender de acentos. */
function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function groupForCategory(name: string): SpendingGroupKey {
  return ESSENTIAL.has(normalizeName(name)) ? "essential" : "leisure";
}

export interface GroupTotals {
  essential: number;
  leisure: number;
  reserve: number;
}

export function groupExpenses(byCategory: CategoryTotal[]): GroupTotals {
  return byCategory.reduce<GroupTotals>(
    (totals, category) => {
      totals[groupForCategory(category.categoryName)] += category.totalCents;
      return totals;
    },
    { essential: 0, leisure: 0, reserve: 0 },
  );
}

export function groupStampColor(name: string | null | undefined, kind: "INCOME" | "EXPENSE" | "TRANSFER") {
  if (kind === "INCOME") return "#1f6b4f";
  if (kind === "TRANSFER") return "#1f4c8c";
  if (!name) return "#5b5b5b";
  return SPENDING_GROUPS[groupForCategory(name)].color;
}
