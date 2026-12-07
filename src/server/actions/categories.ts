"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { fail, succeed, type ActionState } from "@/server/action-state";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da categoria").max(40),
  kind: z.enum(["INCOME", "EXPENSE"]),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
    .default("#64748b"),
});

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/entries");
  revalidatePath("/budgets");
  revalidatePath("/settings");
}

export async function saveCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    kind: formData.get("kind"),
    color: formData.get("color") || "#64748b",
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const existing = await prisma.category.findFirst({
    where: {
      userId: user.id,
      name: parsed.data.name,
      kind: parsed.data.kind,
    },
    select: { id: true },
  });
  if (existing) return fail("Já existe uma categoria com esse nome");

  await prisma.category.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      kind: parsed.data.kind,
      color: parsed.data.color,
    },
  });

  revalidateAll();
  return succeed("Categoria criada");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (isDemoUser(user.email)) redirect("/settings?aviso=demo");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Lançamentos ficam sem categoria (onDelete: SetNull) e as regras caem junto.
  await prisma.category.deleteMany({ where: { id, userId: user.id } });
  revalidateAll();
}
