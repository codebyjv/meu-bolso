"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { applyRulesToTransactions } from "@/lib/categorize";
import { parseCSV } from "@/lib/csv";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { parseOFX } from "@/lib/ofx";
import { countImportableExternalIds, listRules } from "@/server/queries";
import type {
  CommitImportResult,
  CommitImportRow,
  PreviewImportResult,
} from "@/server/import-types";
import type { CategoryRule } from "@/types";

const MAX_ROWS = 2000;

/**
 * Extratos bancários brasileiros costumam vir em Windows-1252. O TextDecoder
 * de UTF-8 gera "\uFFFD" nesses arquivos, então detectamos e trocamos a tabela.
 */
async function readFileText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder("utf-8").decode(buffer);
  if (utf8.includes("\uFFFD")) {
    return new TextDecoder("windows-1252").decode(buffer);
  }
  return utf8;
}

export async function previewImportAction(
  formData: FormData,
): Promise<PreviewImportResult> {
  const user = await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecione um arquivo OFX ou CSV." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: "Arquivo muito grande (máximo 5 MB)." };
  }

  const fileName = file.name;
  const lower = fileName.toLowerCase();
  const content = await readFileText(file);

  let parsed;
  if (lower.endsWith(".ofx") || lower.endsWith(".qfx")) {
    parsed = parseOFX(content);
  } else if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    parsed = parseCSV(content);
  } else {
    return { error: "Formato não suportado. Envie um arquivo .ofx ou .csv." };
  }

  if (parsed.transactions.length === 0) {
    const detail = parsed.errors[0] ? ` ${parsed.errors[0]}` : "";
    return { error: `Nenhuma transação encontrada no arquivo.${detail}` };
  }

  const rules = await listRules(user.id);
  const categoryRules: CategoryRule[] = rules.map((rule) => ({
    id: rule.id,
    pattern: rule.pattern,
    categoryId: rule.categoryId,
    priority: rule.priority,
  }));

  const classified = applyRulesToTransactions(parsed.transactions, categoryRules);
  const limited = classified.slice(0, MAX_ROWS);

  const externalIds = limited
    .map((row) => row.externalId)
    .filter((id): id is string => Boolean(id));
  const existing = await countImportableExternalIds(user.id, externalIds);

  const rows = limited.map((row) => ({
    date: row.date,
    amountCents: row.amountCents,
    description: row.description,
    externalId: row.externalId,
    categoryId: row.suggestedCategoryId,
    duplicate: row.externalId ? existing.has(row.externalId) : false,
  }));

  const errors = [...parsed.errors];
  if (classified.length > MAX_ROWS) {
    errors.push(
      `O arquivo tem ${classified.length} transações; exibindo as primeiras ${MAX_ROWS}.`,
    );
  }

  return {
    error: null,
    preview: {
      fileName,
      rows,
      errors: errors.slice(0, 20),
      skipped: parsed.skipped,
      totalInCents: rows
        .filter((row) => row.amountCents > 0)
        .reduce((sum, row) => sum + row.amountCents, 0),
      totalOutCents: rows
        .filter((row) => row.amountCents < 0)
        .reduce((sum, row) => sum + Math.abs(row.amountCents), 0),
    },
  };
}

const commitSchema = z.object({
  accountId: z.string().min(1, "Escolha uma conta"),
  rows: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        amountCents: z.number().int().refine((value) => value !== 0, {
          message: "Valor não pode ser zero",
        }),
        description: z.string().trim().min(1).max(200),
        externalId: z.string().max(120).optional(),
        categoryId: z.string().optional().nullable(),
      }),
    )
    .min(1, "Selecione ao menos uma transação")
    .max(MAX_ROWS),
});

export async function commitImportAction(
  input: unknown,
): Promise<CommitImportResult> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return { error: DEMO_READ_ONLY_MESSAGE };

  const parsed = commitSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Dados de importação inválidos.",
    };
  }

  const account = await prisma.account.findFirst({
    where: { id: parsed.data.accountId, userId: user.id },
    select: { id: true },
  });
  if (!account) return { error: "Conta não encontrada." };

  const categoryIds = Array.from(
    new Set(
      parsed.data.rows
        .map((row) => row.categoryId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const ownedCategories =
    categoryIds.length > 0
      ? await prisma.category.findMany({
          where: { userId: user.id, id: { in: categoryIds } },
          select: { id: true },
        })
      : [];
  const owned = new Set(ownedCategories.map((category) => category.id));

  const data = parsed.data.rows.map((row: CommitImportRow) => ({
    userId: user.id,
    accountId: account.id,
    categoryId: row.categoryId && owned.has(row.categoryId) ? row.categoryId : null,
    kind: row.amountCents > 0 ? ("INCOME" as const) : ("EXPENSE" as const),
    amountCents: Math.abs(row.amountCents),
    date: new Date(`${row.date}T12:00:00Z`),
    description: row.description,
    externalId: row.externalId ?? null,
  }));

  const result = await prisma.entry.createMany({
    data,
    skipDuplicates: true,
  });

  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/import");
  revalidatePath("/budgets");

  return { error: null, imported: result.count };
}
