"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { fail, succeed, type ActionState } from "@/server/action-state";

const ruleSchema = z.object({
  pattern: z.string().trim().min(2, "Informe o padrão").max(80),
  categoryId: z.string().min(1, "Escolha uma categoria"),
  priority: z.coerce.number().int().min(0).max(100).default(5),
});

function revalidateAll() {
  revalidatePath("/settings");
  revalidatePath("/import");
}

export async function saveRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = ruleSchema.safeParse({
    pattern: formData.get("pattern"),
    categoryId: formData.get("categoryId"),
    priority: formData.get("priority") || 5,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, userId: user.id },
    select: { id: true },
  });
  if (!category) return fail("Categoria não encontrada");

  await prisma.rule.create({
    data: {
      userId: user.id,
      pattern: parsed.data.pattern,
      categoryId: category.id,
      priority: parsed.data.priority,
    },
  });

  revalidateAll();
  return succeed("Regra criada");
}

export async function deleteRuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/settings?aviso=demo");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.rule.deleteMany({ where: { id, userId: user.id } });
  revalidateAll();
}
