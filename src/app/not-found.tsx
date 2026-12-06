import Link from "next/link";
import { Wallet } from "lucide-react";

import { buttonVariants } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <Wallet className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
        <p className="text-sm font-medium text-muted-foreground">404</p>
        <h1 className="text-xl font-semibold">Página não encontrada</h1>
        <p className="text-sm text-muted-foreground">
          O endereço que você tentou abrir não existe ou foi movido.
        </p>
        <Link href="/dashboard" className={buttonVariants("default", "md")}>
          Voltar para o dashboard
        </Link>
      </div>
    </main>
  );
}
