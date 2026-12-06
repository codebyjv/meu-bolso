import Link from "next/link";
import { Wallet } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-black/10 blur-2xl"
        />

        <Link href="/" className="relative flex items-center gap-2 text-lg font-semibold">
          <Wallet className="h-6 w-6" aria-hidden="true" />
          Meu Bolso
        </Link>

        <div className="relative max-w-md space-y-4">
          <h2 className="text-3xl font-semibold leading-tight">
            Saiba para onde seu dinheiro vai sem abrir uma planilha.
          </h2>
          <p className="text-primary-foreground/80">
            Importe o extrato do banco em OFX ou CSV, categorize automaticamente
            com regras e acompanhe o orçamento de cada mês.
          </p>
          <ul className="space-y-2 text-sm text-primary-foreground/90">
            <li>• Importação com pré-visualização e deduplicação</li>
            <li>• Categorização automática por palavra-chave</li>
            <li>• Orçamento por categoria e dashboard de 6 meses</li>
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/60">
          Projeto pessoal de João Vitor Arão Santos · 2026
        </p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex items-center gap-2 text-lg font-semibold lg:hidden">
            <Wallet className="h-6 w-6 text-primary" aria-hidden="true" />
            Meu Bolso
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {children}

          <div className="text-sm text-muted-foreground">{footer}</div>
        </div>
      </section>
    </main>
  );
}
