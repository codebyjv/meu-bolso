import "server-only";

import { prisma } from "@/lib/db";

/**
 * Cria a estrutura mínima de um usuário novo: uma conta e as categorias
 * padrão usadas pelas regras de categorização automática.
 */
export async function bootstrapUser(userId: string): Promise<void> {
  const categories = [
    { name: "Alimentação", kind: "EXPENSE" as const, color: "#f97316", icon: "utensils" },
    { name: "Mercado", kind: "EXPENSE" as const, color: "#22c55e", icon: "shopping-cart" },
    { name: "Transporte", kind: "EXPENSE" as const, color: "#3b82f6", icon: "car" },
    { name: "Moradia", kind: "EXPENSE" as const, color: "#8b5cf6", icon: "home" },
    { name: "Saúde", kind: "EXPENSE" as const, color: "#ef4444", icon: "heart-pulse" },
    { name: "Lazer", kind: "EXPENSE" as const, color: "#eab308", icon: "gamepad-2" },
    { name: "Educação", kind: "EXPENSE" as const, color: "#06b6d4", icon: "graduation-cap" },
    { name: "Assinaturas", kind: "EXPENSE" as const, color: "#ec4899", icon: "repeat" },
    { name: "Outros", kind: "EXPENSE" as const, color: "#64748b", icon: "tag" },
    { name: "Salário", kind: "INCOME" as const, color: "#16a34a", icon: "wallet" },
    { name: "Outras receitas", kind: "INCOME" as const, color: "#0ea5e9", icon: "plus-circle" },
  ];

  const rules: { pattern: string; category: string; priority: number }[] = [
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
    { pattern: "farmacia", category: "Saúde", priority: 5 },
    { pattern: "drogaria", category: "Saúde", priority: 5 },
    { pattern: "netflix", category: "Assinaturas", priority: 10 },
    { pattern: "spotify", category: "Assinaturas", priority: 10 },
    { pattern: "salario", category: "Salário", priority: 10 },
  ];

  await prisma.account.create({
    data: {
      userId,
      name: "Conta principal",
      type: "CHECKING",
      initialBalanceCents: 0,
    },
  });

  const created = await prisma.$transaction(
    categories.map((category) =>
      prisma.category.create({
        data: { ...category, userId },
        select: { id: true, name: true },
      }),
    ),
  );

  const byName = new Map(created.map((category) => [category.name, category.id]));

  await prisma.rule.createMany({
    data: rules
      .filter((rule) => byName.has(rule.category))
      .map((rule) => ({
        userId,
        pattern: rule.pattern,
        categoryId: byName.get(rule.category)!,
        priority: rule.priority,
      })),
  });
}
