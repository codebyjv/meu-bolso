import "server-only";

import { prisma } from "@/lib/db";
import type { AccountBalance } from "@/types";

/**
 * Saldo de cada conta a partir dos lançamentos.
 *
 * Regra: receita soma, despesa subtrai e transferência move dinheiro entre
 * contas (sai de `accountId`, entra em `transferAccountId`). Transferência
 * antiga, sem destino, conta só como saída da conta de origem.
 *
 * `asOf` opcional limita o cálculo a lançamentos anteriores à data informada.
 * É usado pela Saúde financeira para montar o saldo no fim de cada mês.
 */
export async function getAccountBalances(
  userId: string,
  options: { asOf?: Date } = {},
): Promise<AccountBalance[]> {
  const dateFilter = options.asOf ? { date: { lt: options.asOf } } : {};
  const [accounts, byAccount, transfersIn] = await Promise.all([
    prisma.account.findMany({
      where: { userId, archived: false },
      select: {
        id: true,
        name: true,
        type: true,
        reserve: true,
        goalCents: true,
        initialBalanceCents: true,
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    prisma.entry.groupBy({
      by: ["accountId", "kind"],
      where: { userId, status: "CONFIRMED", ...dateFilter },
      _sum: { amountCents: true },
    }),
    prisma.entry.groupBy({
      by: ["transferAccountId"],
      where: {
        userId,
        status: "CONFIRMED",
        kind: "TRANSFER",
        transferAccountId: { not: null },
        ...dateFilter,
      },
      _sum: { amountCents: true },
    }),
  ]);

  const income = new Map<string, number>();
  const expense = new Map<string, number>();
  const transferOut = new Map<string, number>();

  for (const row of byAccount) {
    const total = row._sum.amountCents ?? 0;
    if (row.kind === "INCOME") income.set(row.accountId, total);
    else if (row.kind === "EXPENSE") expense.set(row.accountId, total);
    else transferOut.set(row.accountId, total);
  }

  const incoming = new Map<string, number>();
  for (const row of transfersIn) {
    if (row.transferAccountId) {
      incoming.set(row.transferAccountId, row._sum.amountCents ?? 0);
    }
  }

  return accounts.map((account) => ({
    id: account.id,
    name: account.name,
    type: account.type,
    reserve: account.reserve,
    goalCents: account.goalCents,
    balanceCents:
      account.initialBalanceCents +
      (income.get(account.id) ?? 0) -
      (expense.get(account.id) ?? 0) -
      (transferOut.get(account.id) ?? 0) +
      (incoming.get(account.id) ?? 0),
  }));
}

/** Soma o saldo das caixinhas (contas do tipo SAVINGS). */
export function totalSavings(accounts: AccountBalance[]): number {
  return accounts
    .filter((account) => account.type === "SAVINGS")
    .reduce((sum, account) => sum + account.balanceCents, 0);
}

/** Soma o saldo das contas marcadas como reserva de emergência. */
export function totalReserve(accounts: AccountBalance[]): number {
  return accounts
    .filter((account) => account.reserve)
    .reduce((sum, account) => sum + account.balanceCents, 0);
}
