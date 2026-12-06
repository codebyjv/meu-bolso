import type { CategoryRule, ParsedTransaction } from "@/types";

/**
 * Normaliza texto para comparação:
 * minúsculas, sem acentos (NFD + remoção de diacríticos) e com espaços simples.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Descobre a categoria de uma descrição aplicando as regras.
 *
 * A regra casa quando a descrição normalizada CONTÉM o padrão normalizado.
 * Critérios de escolha:
 * 1. maior `priority`;
 * 2. em caso de empate, o padrão mais longo vence.
 *
 * Retorna o categoryId ou null quando nenhuma regra casa.
 */
export function categorize(description: string, rules: CategoryRule[]): string | null {
  const target = normalize(description);

  let best: { categoryId: string; priority: number; length: number } | null = null;

  for (const rule of rules) {
    const pattern = normalize(rule.pattern ?? "");
    if (!pattern) continue;
    if (!target.includes(pattern)) continue;

    const length = pattern.length;

    if (
      !best ||
      rule.priority > best.priority ||
      (rule.priority === best.priority && length > best.length)
    ) {
      best = { categoryId: rule.categoryId, priority: rule.priority, length };
    }
  }

  return best ? best.categoryId : null;
}

/** Aplica as regras a uma lista de transações, sugerindo uma categoria para cada uma. */
export function applyRulesToTransactions(
  txs: ParsedTransaction[],
  rules: CategoryRule[],
): (ParsedTransaction & { suggestedCategoryId: string | null })[] {
  return txs.map((tx) => ({
    ...tx,
    suggestedCategoryId: categorize(tx.description, rules),
  }));
}
