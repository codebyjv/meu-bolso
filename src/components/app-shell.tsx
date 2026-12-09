"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";

import { Logo, LogoMark } from "@/components/logo";
import {
  MobileKeypad,
  OPEN_KEYPAD_EVENT,
  type MobileCategory,
} from "@/components/mobile-keypad";
import { QuickCommandBar } from "@/components/quick-command-bar";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import type { SessionUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, code: "01" },
  { href: "/entries", label: "Lançamentos", icon: ArrowLeftRight, code: "02" },
  { href: "/import", label: "Importar", icon: Upload, code: "03" },
  { href: "/budgets", label: "Orçamento", icon: Target, code: "04" },
  { href: "/finances", label: "Finanças", icon: PiggyBank, code: "05" },
  { href: "/recurring", label: "Recorrentes", icon: Repeat, code: "06" },
  { href: "/insights", label: "Insights", icon: Sparkles, code: "07" },
  { href: "/health", label: "Saúde", icon: HeartPulse, code: "08" },
  { href: "/settings", label: "Ajustes", icon: Settings, code: "09" },
];

const MOBILE_ITEMS = [
  { href: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { href: "/entries", label: "Extrato", icon: Receipt },
  { href: "/finances", label: "Caixinhas", icon: PiggyBank },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function openKeypad() {
  window.dispatchEvent(new Event(OPEN_KEYPAD_EVENT));
}

export function AppShell({
  user,
  categories,
  children,
}: {
  user: SessionUser;
  categories: MobileCategory[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-transparent">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r-2 border-ink bg-paper lg:flex">
        <div className="border-b-2 border-ink px-5 py-5">
          <Link href="/dashboard" className="block">
            <Logo />
          </Link>
        </div>

        <div className="border-b-2 border-ink px-5 py-2">
          <p className="font-mono text-[0.55rem] uppercase tracking-[0.24em] text-ink/50">
            Sessão ativa / Pt-BR
          </p>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-3"
          aria-label="Navegação principal"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group mb-1 grid grid-cols-[2rem_1fr_auto] items-center gap-2 border-2 px-2 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "border-ink bg-ink text-paper shadow-[3px_3px_0_var(--accent)]"
                    : "border-transparent text-ink/75 hover:border-ink hover:bg-paper-raised hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[0.6rem] tracking-wider",
                    active ? "text-paper/60" : "text-ink/35",
                  )}
                >
                  {item.code}
                </span>
                <span className="flex items-center gap-2 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span
                  className={cn(
                    "h-1.5 w-1.5",
                    active ? "bg-accent" : "bg-transparent group-hover:bg-ink/30",
                  )}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </nav>

        <div className="border-t-2 border-ink p-3">
          <div className="mb-3 border-2 border-ink bg-paper-raised p-2.5">
            <p className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-ink/50">
              Operador
            </p>
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate font-mono text-[0.6rem] text-ink/55">
              {user.email}
            </p>
          </div>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="w-full justify-start border-2 border-transparent font-mono text-[0.65rem] uppercase tracking-wider text-ink/70 hover:border-ink hover:bg-transparent"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b-2 border-ink bg-paper/95 lg:bg-paper">
          <div className="mx-auto flex w-full max-w-[1400px] items-center gap-3 px-3 py-2.5 sm:px-5">
            <Link href="/dashboard" className="flex shrink-0 items-center gap-2 lg:hidden">
              <LogoMark className="h-7 w-10" />
              <span className="font-display text-sm font-bold uppercase tracking-wider">
                Meu Bolso
              </span>
            </Link>

            <div className="hidden min-w-0 flex-1 lg:block">
              <QuickCommandBar />
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={openKeypad}
                className="hidden h-8 items-center gap-1.5 border-2 border-ink bg-accent px-2.5 font-mono text-[0.6rem] font-bold uppercase tracking-wider text-ink hard-shadow-sm sm:flex lg:hidden"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Lançar
              </button>
              <form action={logoutAction} className="lg:hidden">
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  aria-label="Sair"
                  className="h-8 w-8 border-2 border-ink"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </form>
            </div>
          </div>

          <nav
            className="flex gap-1 overflow-x-auto border-t border-ink/20 px-2 pb-2 lg:hidden"
            aria-label="Navegação principal"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 border-2 px-2.5 py-1.5 font-mono text-[0.6rem] font-bold uppercase tracking-wide",
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-transparent text-ink/65",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-3 pb-24 pt-5 sm:px-5 lg:pb-12 lg:pt-7">
          <div className="mb-4 lg:hidden">
            <QuickCommandBar />
          </div>
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Ações rápidas"
      >
        {MOBILE_ITEMS.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 font-mono text-[0.55rem] font-bold uppercase tracking-wider",
                active ? "bg-ink text-paper" : "text-ink/65",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={openKeypad}
          className="flex flex-col items-center gap-1 border-x-2 border-ink bg-accent py-2.5 font-mono text-[0.55rem] font-bold uppercase tracking-wider text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Lançar
        </button>
        {MOBILE_ITEMS.slice(2).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 font-mono text-[0.55rem] font-bold uppercase tracking-wider",
                active ? "bg-ink text-paper" : "text-ink/65",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <MobileKeypad categories={categories} />
    </div>
  );
}
