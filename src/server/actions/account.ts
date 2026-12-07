"use server";

import { redirect } from "next/navigation";

import { destroySession, requireUser, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { fail, type ActionState } from "@/server/action-state";

export async function deleteAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (isDemoUser(user.email)) return fail(DEMO_READ_ONLY_MESSAGE);

  const confirm = String(formData.get("confirm") ?? "")
    .trim()
    .toUpperCase();
  if (confirm !== "EXCLUIR") {
    return fail("Digite EXCLUIR para confirmar.");
  }

  const password = String(formData.get("password") ?? "");
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  if (!account || !(await verifyPassword(password, account.passwordHash))) {
    return fail("Senha incorreta.");
  }

  await destroySession();
  await prisma.user.delete({ where: { id: user.id } });

  redirect("/login?aviso=conta-excluida");
}
