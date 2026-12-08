/**
 * Seed de demonstração do Meu Bolso.
 *
 * Cria (ou recria) o usuário demo@meubolso.app com contas, categorias, regras,
 * lançamentos dos últimos 4 meses e orçamentos do mês atual.
 *
 * Rodar com: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@meubolso.app";
const DEMO_PASSWORD = "demo1234";

const CATEGORIES = [
  { name: "Alimentação", kind: "EXPENSE", color: "#f97316" },
  { name: "Mercado", kind: "EXPENSE", color: "#22c55e" },
  { name: "Transporte", kind: "EXPENSE", color: "#3b82f6" },
  { name: "Moradia", kind: "EXPENSE", color: "#8b5cf6" },
  { name: "Saúde", kind: "EXPENSE", color: "#ef4444" },
  { name: "Lazer", kind: "EXPENSE", color: "#eab308" },
  { name: "Educação", kind: "EXPENSE", color: "#06b6d4" },
  { name: "Assinaturas", kind: "EXPENSE", color: "#ec4899" },
  { name: "Outros", kind: "EXPENSE", color: "#64748b" },
  { name: "Salário", kind: "INCOME", color: "#16a34a" },
  { name: "Outras receitas", kind: "INCOME", color: "#0ea5e9" },
] as const;

const RULES: { pattern: string; category: string; priority: number }[] = [
  { pattern: "ifood", category: "Alimentação", priority: 10 },
  { pattern: "rappi", category: "Alimentação", priority: 10 },
  { pattern: "uber eats", category: "Alimentação", priority: 10 },
  { pattern: "padaria", category: "Alimentação", priority: 5 },
  { pattern: "restaurante", category: "Alimentação", priority: 5 },
  { pattern: "lanchonete", category: "Alimentação", priority: 5 },
  { pattern: "mercado", category: "Mercado", priority: 5 },
  { pattern: "supermercado", category: "Mercado", priority: 5 },
  { pattern: "carrefour", category: "Mercado", priority: 10 },
  { pattern: "pao de acucar", category: "Mercado", priority: 10 },
  { pattern: "uber", category: "Transporte", priority: 5 },
  { pattern: "99", category: "Transporte", priority: 3 },
  { pattern: "posto", category: "Transporte", priority: 5 },
  { pattern: "combustivel", category: "Transporte", priority: 5 },
  { pattern: "aluguel", category: "Moradia", priority: 10 },
  { pattern: "condominio", category: "Moradia", priority: 10 },
  { pattern: "energia", category: "Moradia", priority: 5 },
  { pattern: "internet", category: "Moradia", priority: 5 },
  { pattern: "farmacia", category: "Saúde", priority: 5 },
  { pattern: "drogaria", category: "Saúde", priority: 5 },
  { pattern: "academia", category: "Saúde", priority: 5 },
  { pattern: "netflix", category: "Assinaturas", priority: 10 },
  { pattern: "spotify", category: "Assinaturas", priority: 10 },
  { pattern: "cinema", category: "Lazer", priority: 5 },
  { pattern: "salario", category: "Salário", priority: 10 },
];

type EntrySeed = {
  day: number;
  description: string;
  amountCents: number;
  category: string | null;
  kind: "INCOME" | "EXPENSE" | "TRANSFER";
};

function monthKey(offset: number): string {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function dateFor(offset: number, day: number): Date {
  const now = new Date();
  const base = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1, 12),
  );
  const lastDay = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return new Date(
    Date.UTC(
      base.getUTCFullYear(),
      base.getUTCMonth(),
      Math.min(day, lastDay),
      12,
    ),
  );
}

function entriesForMonth(offset: number): EntrySeed[] {
  const variation = [0, 1800, -2400, 900][Math.abs(offset) % 4];

  const fixed: EntrySeed[] = [
    { day: 5, description: "Salário WL Pesos Padrão", amountCents: 520000, category: "Salário", kind: "INCOME" },
    { day: 8, description: "Netflix assinatura", amountCents: 3990, category: "Assinaturas", kind: "EXPENSE" },
    { day: 8, description: "Spotify Premium", amountCents: 2190, category: "Assinaturas", kind: "EXPENSE" },
    { day: 10, description: "Aluguel apartamento", amountCents: 180000, category: "Moradia", kind: "EXPENSE" },
    { day: 12, description: "Conta de energia Enel", amountCents: 17500 + variation, category: "Moradia", kind: "EXPENSE" },
    { day: 15, description: "Internet fibra Vivo", amountCents: 9990, category: "Moradia", kind: "EXPENSE" },
    { day: 6, description: "Academia Smart Fit", amountCents: 8990, category: "Saúde", kind: "EXPENSE" },
    { day: 17, description: "Drogaria São Paulo", amountCents: 3450, category: "Saúde", kind: "EXPENSE" },
    { day: 23, description: "Restaurante Nossa Casa", amountCents: 8750, category: "Alimentação", kind: "EXPENSE" },
    { day: 14, description: "Cinema Cinépolis", amountCents: 6200, category: "Lazer", kind: "EXPENSE" },
    { day: 7, description: "iFood pedido", amountCents: 4290, category: "Alimentação", kind: "EXPENSE" },
    { day: 21, description: "iFood pedido", amountCents: 5690, category: "Alimentação", kind: "EXPENSE" },
    { day: 4, description: "Mercado Extra", amountCents: 26480 + variation, category: "Mercado", kind: "EXPENSE" },
    { day: 11, description: "Supermercado Carrefour", amountCents: 31200, category: "Mercado", kind: "EXPENSE" },
    { day: 18, description: "Mercado Extra", amountCents: 23890, category: "Mercado", kind: "EXPENSE" },
    { day: 25, description: "Padaria São João", amountCents: 4890, category: "Alimentação", kind: "EXPENSE" },
    { day: 3, description: "Uber viagem", amountCents: 1890, category: "Transporte", kind: "EXPENSE" },
    { day: 16, description: "Uber viagem", amountCents: 2340, category: "Transporte", kind: "EXPENSE" },
    { day: 27, description: "Posto Shell combustível", amountCents: 15000, category: "Transporte", kind: "EXPENSE" },
  ];

  if (offset % 2 === 0) {
    fixed.push({
      day: 20,
      description: "Freelance landing page",
      amountCents: 120000,
      category: "Outras receitas",
      kind: "INCOME",
    });
  }

  const now = new Date();
  const isCurrentMonth = offset === 0;
  return fixed.filter(
    (entry) => !isCurrentMonth || entry.day <= now.getUTCDate(),
  );
}

async function main() {
  console.log("Limpando usuário demo anterior...");
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  console.log("Criando usuário demo...");
  const user = await prisma.user.create({
    data: {
      name: "Usuário Demo",
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    },
  });

  const categories = await prisma.$transaction(
    CATEGORIES.map((category) =>
      prisma.category.create({
        data: { ...category, userId: user.id },
      }),
    ),
  );
  const categoryIds = new Map(categories.map((c) => [c.name, c.id]));

  await prisma.rule.createMany({
    data: RULES.map((rule) => ({
      userId: user.id,
      pattern: rule.pattern,
      categoryId: categoryIds.get(rule.category)!,
      priority: rule.priority,
    })),
  });

  const checking = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Conta corrente",
      type: "CHECKING",
      initialBalanceCents: 250000,
    },
  });
  const card = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Cartão de crédito",
      type: "CREDIT",
      initialBalanceCents: 0,
    },
  });
  await prisma.account.create({
    data: {
      userId: user.id,
      name: "Carteira",
      type: "CASH",
      initialBalanceCents: 15000,
    },
  });

  const reservePot = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Reserva de emergência",
      type: "SAVINGS",
      initialBalanceCents: 0,
      reserve: true,
      goalCents: 1500000,
    },
  });
  const tripPot = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Caixinha viagem",
      type: "SAVINGS",
      initialBalanceCents: 0,
      goalCents: 800000,
    },
  });

  console.log("Gerando lançamentos dos últimos 4 meses...");
  const entries = [];
  for (const offset of [-3, -2, -1, 0]) {
    for (const entry of entriesForMonth(offset)) {
      entries.push({
        userId: user.id,
        accountId: entry.category === "Assinaturas" ? card.id : checking.id,
        categoryId: entry.category ? categoryIds.get(entry.category) ?? null : null,
        kind: entry.kind,
        amountCents: entry.amountCents,
        date: dateFor(offset, entry.day),
        description: entry.description,
      });
    }
  }
  await prisma.entry.createMany({ data: entries });

  // Transferências mensais para as caixinhas (não entram como despesa).
  const potTransfers = [-3, -2, -1, 0].flatMap((offset) => [
    {
      userId: user.id,
      accountId: checking.id,
      transferAccountId: reservePot.id,
      kind: "TRANSFER" as const,
      amountCents: 50000,
      date: dateFor(offset, 6),
      description: "Guardar na reserva de emergência",
    },
    {
      userId: user.id,
      accountId: checking.id,
      transferAccountId: tripPot.id,
      kind: "TRANSFER" as const,
      amountCents: 20000,
      date: dateFor(offset, 7),
      description: "Guardar na caixinha viagem",
    },
  ]);
  await prisma.entry.createMany({ data: potTransfers });

  console.log("Criando despesas e receitas recorrentes...");
  const recurringPlan = [
    { description: "Aluguel apartamento", amountCents: 180000, kind: "EXPENSE" as const, category: "Moradia", day: 10 },
    { description: "Netflix assinatura", amountCents: 3990, kind: "EXPENSE" as const, category: "Assinaturas", day: 8 },
    { description: "Academia Smart Fit", amountCents: 8990, kind: "EXPENSE" as const, category: "Saúde", day: 6 },
    { description: "Salário WL Pesos Padrão", amountCents: 520000, kind: "INCOME" as const, category: "Salário", day: 5 },
  ];

  for (const rule of recurringPlan) {
    const created = await prisma.recurringRule.create({
      data: {
        userId: user.id,
        accountId: rule.category === "Assinaturas" ? card.id : checking.id,
        categoryId: categoryIds.get(rule.category) ?? null,
        description: rule.description,
        amountCents: rule.amountCents,
        kind: rule.kind,
        frequency: "MONTHLY",
        interval: 1,
        startDate: dateFor(-3, rule.day),
        nextRunDate: dateFor(1, rule.day),
        autoPost: true,
        active: true,
      },
    });

    await prisma.entry.updateMany({
      where: { userId: user.id, description: rule.description },
      data: { recurringRuleId: created.id },
    });
  }

  const budgetPlan: { category: string; limitCents: number }[] = [
    { category: "Alimentação", limitCents: 90000 },
    { category: "Mercado", limitCents: 120000 },
    { category: "Transporte", limitCents: 40000 },
    { category: "Moradia", limitCents: 250000 },
    { category: "Lazer", limitCents: 30000 },
    { category: "Assinaturas", limitCents: 15000 },
  ];

  console.log("Criando orçamentos do mês atual e do anterior...");
  await prisma.budget.createMany({
    data: [0, -1].flatMap((offset) =>
      budgetPlan.map((budget) => ({
        userId: user.id,
        categoryId: categoryIds.get(budget.category)!,
        month: monthKey(offset),
        limitCents: budget.limitCents,
      })),
    ),
  });

  console.log("");
  console.log("Seed concluído.");
  console.log(`  Login: ${DEMO_EMAIL}`);
  console.log(`  Senha: ${DEMO_PASSWORD}`);
  console.log(`  Lançamentos: ${entries.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
