import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Criar conta" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Sua conta já vem com categorias e regras de categorização prontas."
      footer="Ao criar a conta você concorda com o uso dos seus próprios dados financeiros."
    >
      <RegisterForm />
    </AuthShell>
  );
}
