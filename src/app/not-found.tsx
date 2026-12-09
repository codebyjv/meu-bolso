import Link from "next/link";

import { LogoMark } from "@/components/logo";
import { buttonVariants } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 border-2 border-ink bg-paper-raised p-8 text-center shadow-hard-lg">
        <LogoMark className="mx-auto h-10 w-16" />
        <p className="ui-label text-ink/45">Erro / 404</p>
        <h1 className="text-xl font-bold">Página não encontrada</h1>
        <p className="text-sm text-ink/60">
          O endereço que você tentou abrir não existe ou foi movido.
        </p>
        <Link href="/dashboard" className={buttonVariants("default", "md")}>
          Voltar para o dashboard
        </Link>
      </div>
    </main>
  );
}
