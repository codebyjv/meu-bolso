"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoUser } from "@/lib/demo";
import { buildPasswordResetEmail, sendMail } from "@/lib/mail";
import { createResetToken, hashToken, isTokenExpired } from "@/lib/tokens";
import { fail, succeed, type ActionState } from "@/server/action-state";
import { bootstrapUser } from "@/server/bootstrap";

const FORGOT_PASSWORD_MESSAGE =
  "Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha em alguns minutos.";
const INVALID_RESET_TOKEN_MESSAGE =
  "Link inválido ou expirado. Solicite um novo.";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
});

const requestPasswordResetSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
});

const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, INVALID_RESET_TOKEN_MESSAGE),
    password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem.",
    path: ["confirmPassword"],
  });

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: String(formData.get("password") ?? ""),
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { email, password } = credentials(formData);

  if (!email || !password) {
    return fail("Preencha e-mail e senha.");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return fail("E-mail ou senha inválidos.");
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return fail(
      "Este e-mail já está cadastrado. Entre com sua conta ou recupere a senha.",
    );
  }

  let user: { id: string };
  try {
    user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return fail(
        "Este e-mail já está cadastrado. Entre com sua conta ou recupere a senha.",
      );
    }
    throw error;
  }

  await bootstrapUser(user.id);
  await createSession(user.id);
  redirect("/dashboard");
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return succeed(FORGOT_PASSWORD_MESSAGE);
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true },
  });

  if (user && !isDemoUser(user.email)) {
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, usedAt: null },
    });

    const { token, tokenHash, expiresAt } = createResetToken();
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const baseUrl = (
      process.env.APP_URL ??
      process.env.NEXT_PUBLIC_APP_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : undefined) ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
      "http://localhost:3000"
    ).replace(/\/+$/, "");
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;
    const message = buildPasswordResetEmail(user.name, resetUrl);

    try {
      await sendMail({ ...message, to: user.email });
    } catch (error) {
      console.error(
        "[mail] Falha ao enviar o e-mail de redefinição de senha:",
        error instanceof Error ? error.message : "erro desconhecido",
      );
    }
  }

  return succeed(FORGOT_PASSWORD_MESSAGE);
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (
    !resetToken ||
    resetToken.usedAt ||
    isTokenExpired(resetToken.expiresAt)
  ) {
    return fail(INVALID_RESET_TOKEN_MESSAGE);
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.deleteMany({
      where: { userId: resetToken.userId, id: { not: resetToken.id } },
    }),
  ]);

  return succeed("Senha alterada. Entre com a nova senha.");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
