import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth-shell";
import { Alert } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const avisoParam = params.aviso;
  const aviso = typeof avisoParam === "string" ? avisoParam : "";

  return (
    <AuthShell
      title="Entrar na sua conta"
      subtitle="Acesse o painel para acompanhar seus gastos e orçamentos."
      footer="Seus dados ficam no seu próprio banco PostgreSQL."
    >
      <div className="space-y-4">
        {aviso === "senha-alterada" ? (
          <Alert variant="success">Senha alterada. Entre com a nova senha.</Alert>
        ) : null}
        {aviso === "conta-excluida" ? (
          <Alert variant="info">Sua conta e todos os dados foram excluídos.</Alert>
        ) : null}
        <LoginForm />
      </div>
    </AuthShell>
  );
}
