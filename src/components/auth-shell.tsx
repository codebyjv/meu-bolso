import Link from "next/link";

import { Logo } from "@/components/logo";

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
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r-2 border-ink bg-ink p-10 text-paper lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(#f4f1ea 1px, transparent 1px), linear-gradient(90deg, #f4f1ea 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <Link href="/" className="relative">
          <Logo inverted />
        </Link>

        <div className="relative max-w-lg space-y-6">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-paper/50">
            Controle financeiro / edição papel
          </p>
          <h2 className="text-4xl font-bold leading-[1.05] tracking-tight xl:text-5xl">
            Seu dinheiro em papel.
            <br />
            <span className="text-accent">Sem planilha.</span>
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-paper/70">
            Importe o extrato em OFX ou CSV, categorize por regras e acompanhe
            orçamento, caixinhas e saúde financeira num painel só.
          </p>

          <div className="max-w-sm border-2 border-paper bg-paper text-ink shadow-[6px_6px_0_var(--accent)]">
            <div className="receipt-teeth" aria-hidden="true" />
            <div className="space-y-1.5 px-4 py-3 font-mono text-[0.65rem] uppercase tracking-wider">
              <div className="flex justify-between">
                <span>Mercado</span>
                <span>-89,90</span>
              </div>
              <div className="flex justify-between">
                <span>Salário</span>
                <span className="text-stamp-green">+4.200,00</span>
              </div>
              <div className="flex justify-between">
                <span>Reserva</span>
                <span className="text-stamp-blue">1.150,00</span>
              </div>
            </div>
            <div className="receipt-teeth rotate-180" aria-hidden="true" />
          </div>
        </div>

        <p className="relative font-mono text-[0.625rem] uppercase tracking-[0.18em] text-paper/40">
          Projeto pessoal de João Vitor Arão Santos / 2026
        </p>
      </aside>

      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm space-y-7">
          <div className="flex items-center justify-between">
            <Link href="/" className="lg:hidden">
              <Logo />
            </Link>
            <span className="ml-auto border-2 border-ink px-2 py-1 font-mono text-[0.625rem] font-bold uppercase tracking-[0.18em]">
              Acesso restrito
            </span>
          </div>

          <div className="space-y-2 border-l-4 border-ink pl-3">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-ink/60">{subtitle}</p>
          </div>

          <div className="border-2 border-ink bg-paper-raised p-5 shadow-hard">
            {children}
          </div>

          <div className="font-mono text-[0.65rem] leading-relaxed text-ink/55">{footer}</div>
        </div>
      </section>
    </main>
  );
}
