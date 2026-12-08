import "server-only";

import { prisma } from "@/lib/db";
import { goalProgress, type GoalProgress } from "@/lib/transfers";
import { getAccountBalances, totalReserve, totalSavings } from "@/server/balances";
import type { AccountType } from "@/types";

export interface FinancePot {
  id: string;
  name: string;
  balanceCents: number;
  goalCents: number | null;
  reserve: boolean;
  progress: GoalProgress;
}

/** Conta usada para guardar ou resgatar dinheiro de uma caixinha. */
export interface FinanceSourceAccount {
  id: string;
  name: string;
  type: AccountType;
  balanceCents: number;
}

export interface FinanceMovement {
  id: string;
  date: Date;
  description: string;
  amountCents: number;
  potId: string;
  potName: string;
  /** in = dinheiro guardado, out = dinheiro resgatado */
  direction: "in" | "out";
  counterpartName: string | null;
}

export interface FinancesData {
  pots: FinancePot[];
  totalSavedCents: number;
  totalReserveCents: number;
  sources: FinanceSourceAccount[];
  movements: FinanceMovement[];
}

/** Caixinhas visíveis: contas SAVINGS não arquivadas. */
const SOURCE_TYPES: AccountType[] = ["CASH", "CHECKING"];

export async function getFinances(userId: string): Promise<FinancesData> {
  const balances = await getAccountBalances(userId);

  const pots = balances
    .filter((account) => account.type === "SAVINGS")
    .map<FinancePot>((account) => ({
      id: account.id,
      name: account.name,
      balanceCents: account.balanceCents,
      goalCents: account.goalCents,
      reserve: account.reserve,
      progress: goalProgress(account.balanceCents, account.goalCents),
    }))
    .sort((a, b) => {
      if (a.reserve !== b.reserve) return a.reserve ? -1 : 1;
      return a.name.localeCompare(b.name, "pt-BR");
    });

  const sources = balances
    .filter((account) => SOURCE_TYPES.includes(account.type))
    .map<FinanceSourceAccount>((account) => ({
      id: account.id,
      name: account.name,
      type: account.type,
      balanceCents: account.balanceCents,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  const potIds = pots.map((pot) => pot.id);

  const rows =
    potIds.length === 0
      ? []
      : await prisma.entry.findMany({
          where: {
            userId,
            kind: "TRANSFER",
            status: "CONFIRMED",
            OR: [
              { accountId: { in: potIds } },
              { transferAccountId: { in: potIds } },
            ],
          },
          include: {
            account: { select: { name: true } },
            transferAccount: { select: { name: true } },
          },
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          take: 12,
        });

  const potIdsSet = new Set(potIds);
  const movements: FinanceMovement[] = [];

  for (const row of rows) {
    // Saída da caixinha: a origem é uma caixinha.
    if (potIdsSet.has(row.accountId)) {
      movements.push({
        id: row.id,
        date: row.date,
        description: row.description,
        amountCents: row.amountCents,
        potId: row.accountId,
        potName: row.account.name,
        direction: "out",
        counterpartName: row.transferAccount?.name ?? null,
      });
      continue;
    }

    // Entrada na caixinha: o destino é uma caixinha.
    if (row.transferAccountId && potIdsSet.has(row.transferAccountId)) {
      movements.push({
        id: row.id,
        date: row.date,
        description: row.description,
        amountCents: row.amountCents,
        potId: row.transferAccountId,
        potName: row.transferAccount?.name ?? "",
        direction: "in",
        counterpartName: row.account.name,
      });
    }
  }

  return {
    pots,
    totalSavedCents: totalSavings(balances),
    totalReserveCents: totalReserve(balances),
    sources,
    movements,
  };
}
