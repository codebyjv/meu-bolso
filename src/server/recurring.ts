import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  listDueOccurrences,
  startOfDayUTC,
  toDateKey,
} from "@/lib/recurring";

type RuleWithSkips = Prisma.RecurringRuleGetPayload<{
  include: { skips: { select: { date: true } } };
}>;

/**
 * Lista as regras do usuário já com a conta e a categoria resolvidas.
 *
 * O schema guarda apenas os ids de conta e categoria na regra (sem relação
 * declarada), então a junção é feita aqui em memória.
 */
export async function listRecurringRules(userId: string) {
  const rules = await prisma.recurringRule.findMany({
    where: { userId },
    include: {
      skips: { select: { date: true }, orderBy: { date: "asc" } },
    },
    orderBy: [{ active: "desc" }, { nextRunDate: "asc" }, { createdAt: "desc" }],
  });

  const accountIds = Array.from(new Set(rules.map((rule) => rule.accountId)));
  const categoryIds = Array.from(
    new Set(
      rules
        .map((rule) => rule.categoryId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const [accounts, categories] = await Promise.all([
    accountIds.length
      ? prisma.account.findMany({
          where: { userId, id: { in: accountIds } },
          select: { id: true, name: true, type: true, archived: true },
        })
      : Promise.resolve([]),
    categoryIds.length
      ? prisma.category.findMany({
          where: { userId, id: { in: categoryIds } },
          select: { id: true, name: true, color: true, kind: true },
        })
      : Promise.resolve([]),
  ]);

  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  return rules.map((rule) => ({
    ...rule,
    account: accountById.get(rule.accountId) ?? null,
    category: rule.categoryId ? categoryById.get(rule.categoryId) ?? null : null,
  }));
}

export interface EnsureRecurringResult {
  rulesProcessed: number;
  entriesCreated: number;
}

/**
 * Gera os lançamentos vencidos das regras ativas com geração automática.
 *
 * Segurança para rodar várias vezes:
 * - só considera datas até hoje;
 * - antes de criar, verifica o que já existe para a regra naquela data;
 * - avança nextRunDate para a próxima ocorrência ainda não processada.
 */
export async function ensureRecurringEntries(
  userId: string,
  now: Date = new Date(),
): Promise<EnsureRecurringResult> {
  const today = startOfDayUTC(now);
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

  const rules = await prisma.recurringRule.findMany({
    where: {
      userId,
      active: true,
      autoPost: true,
      nextRunDate: { lt: tomorrow },
    },
    include: { skips: { select: { date: true } } },
    orderBy: { nextRunDate: "asc" },
  });

  let entriesCreated = 0;
  for (const rule of rules) {
    entriesCreated += await ensureRule(rule, today);
  }

  return { rulesProcessed: rules.length, entriesCreated };
}

async function ensureRule(rule: RuleWithSkips, today: Date): Promise<number> {
  const due = listDueOccurrences(
    {
      startDate: rule.startDate,
      endDate: rule.endDate,
      frequency: rule.frequency,
      interval: rule.interval,
      nextRunDate: rule.nextRunDate,
    },
    today,
    rule.skips.map((skip) => skip.date),
  );

  const pendingDates = due.occurrences
    .filter((occurrence) => !occurrence.skipped)
    .map((occurrence) => occurrence.date);

  const nextRunChanged =
    toDateKey(due.nextRunDate) !== toDateKey(rule.nextRunDate);
  const shouldDeactivate = due.ended && rule.active;

  if (pendingDates.length === 0 && !nextRunChanged && !shouldDeactivate) {
    return 0;
  }

  return prisma.$transaction(async (tx) => {
    let created = 0;

    if (pendingDates.length > 0) {
      // Idempotência: ignora datas que já têm lançamento desta regra.
      const existing = await tx.entry.findMany({
        where: {
          userId: rule.userId,
          recurringRuleId: rule.id,
          date: { in: pendingDates },
        },
        select: { date: true },
      });
      const existingKeys = new Set(existing.map((entry) => toDateKey(entry.date)));
      const data = pendingDates
        .filter((date) => !existingKeys.has(toDateKey(date)))
        .map((date) => ({
          userId: rule.userId,
          accountId: rule.accountId,
          categoryId: rule.categoryId,
          kind: rule.kind,
          amountCents: Math.abs(rule.amountCents),
          date,
          description: rule.description,
          status: "CONFIRMED" as const,
          recurringRuleId: rule.id,
        }));

      if (data.length > 0) {
        const result = await tx.entry.createMany({ data });
        created = result.count;
      }
    }

    await tx.recurringRule.update({
      where: { id: rule.id },
      data: {
        nextRunDate: due.nextRunDate,
        ...(shouldDeactivate ? { active: false } : {}),
      },
    });

    return created;
  });
}
