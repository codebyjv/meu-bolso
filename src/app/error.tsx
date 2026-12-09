"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 border-2 border-ink bg-paper-raised p-8 text-center shadow-hard-lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-ink bg-stamp-red/10 text-stamp-red">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="ui-label text-ink/45">Erro / 500</p>
        <h1 className="text-xl font-bold">Algo deu errado</h1>
        <p className="text-sm text-ink/60">
          Ocorreu um erro inesperado ao carregar esta página. Você pode tentar de
          novo ou voltar para o dashboard.
        </p>
        <div className="flex justify-center gap-2">
          <Button onClick={reset}>Tentar de novo</Button>
          <Link href="/dashboard" className={buttonVariants("outline", "md")}>
            Ir para o dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
