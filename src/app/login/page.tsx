import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <AuthShell
      title="Entrar na sua conta"
      subtitle="Acesse o painel para acompanhar seus gastos e orçamentos."
      footer="Seus dados ficam no seu próprio banco PostgreSQL."
    >
      <LoginForm />
    </AuthShell>
  );
}
