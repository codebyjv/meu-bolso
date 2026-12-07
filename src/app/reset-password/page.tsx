import Link from "next/link";

import { AuthShell } from "@/components/auth-shell";
import { Alert } from "@/components/ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = { title: "Nova senha" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const tokenParam = params.token;
  const token = typeof tokenParam === "string" ? tokenParam : "";

  return (
    <AuthShell
      title="Nova senha"
      subtitle="Defina uma nova senha para acessar sua conta."
      footer={
        <p className="text-center">
          <Link href="/login" className="font-medium text-primary hover:underline">
            Voltar para o login
          </Link>
        </p>
      }
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="space-y-4">
          <Alert variant="destructive" title="Link inválido ou expirado.">
            Solicite um novo link para redefinir sua senha.
          </Alert>
          <Link href="/forgot-password" className="inline-block text-sm font-medium text-primary hover:underline">
            Solicitar novo link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
