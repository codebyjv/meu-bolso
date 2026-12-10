"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Upload,
  X,
} from "lucide-react";

import { Logo, LogoMark } from "@/components/logo";
import {
  MobileKeypad,
  OPEN_KEYPAD_EVENT,
  type MobileCategory,
} from "@/components/mobile-keypad";
import {
  OPEN_QUICK_ENTRY_EVENT,
  QuickCommandBar,
} from "@/components/quick-command-bar";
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

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function openKeypad() {
  window.dispatchEvent(new Event(OPEN_KEYPAD_EVENT));
}

function openQuickEntry() {
  window.dispatchEvent(new Event(OPEN_QUICK_ENTRY_EVENT));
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
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [menuOpen]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const dockItems = [
    { href: "/dashboard", label: "Painel", icon: LayoutDashboard },
    { href: "/entries", label: "Extrato", icon: Receipt },
    { href: "/finances", label: "Caixinhas", icon: PiggyBank },
  ];

  return (
    <div className="min-h-screen bg-transparent">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r-2 border-ink bg-paper lg:flex">
        <div className="border-b-2 border-ink px-5 py-5">
          <Link href="/dashboard" className="block">
            <Logo />
          </Link>
        </div>

        <div className="border-b-2 border-ink px-5 py-2">
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.24em] text-ink/50">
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
                    "font-mono text-[0.625rem] tracking-wider",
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
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.2em] text-ink/50">
              Operador
            </p>
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate font-mono text-[0.625rem] text-ink/55">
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
        <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper/95 lg:bg-paper">
          <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center gap-3 px-3 sm:px-5">
            <Link
              href="/dashboard"
              className="flex min-h-11 shrink-0 items-center gap-2 lg:hidden"
              aria-label="Meu Bolso, ir para o painel"
            >
              <LogoMark className="h-7 w-10" />
              <span className="font-display text-sm font-bold uppercase tracking-wider">
                Meu Bolso
              </span>
            </Link>

            <div className="hidden min-w-0 flex-1 lg:block">
              <QuickCommandBar />
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={menuOpen}
              className="ml-auto flex h-10 w-10 items-center justify-center border-2 border-ink bg-paper-raised text-ink hard-shadow-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-5 lg:pb-12 lg:pt-7">
          <div className="mb-4 lg:hidden">
            <QuickCommandBar />
          </div>
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navegação rápida"
      >
        {dockItems.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wider",
                active ? "bg-ink text-paper" : "text-ink/70",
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
          className="flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 border-x-2 border-ink bg-accent font-mono text-[0.625rem] font-bold uppercase tracking-wider text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Lançar
        </button>
        {dockItems.slice(2).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wider",
                active ? "bg-ink text-paper" : "text-ink/70",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          className={cn(
            "flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wider",
            menuOpen ? "bg-ink text-paper" : "text-ink/70",
          )}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </button>
      </nav>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setMenuOpen(false)}
          />
          <section
            id="menu-mobile"
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
            className="relative z-10 max-h-[88vh] overflow-y-auto border-t-2 border-ink bg-paper pb-[calc(1rem+env(safe-area-inset-bottom))] hard-shadow-lg"
          >
            <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-4 py-2 text-paper">
              <span className="font-mono text-[0.625rem] font-bold tracking-[0.22em]">
                ÍNDICE // MENU
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fechar menu"
                className="flex h-9 w-9 items-center justify-center border-2 border-paper/40 text-paper"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 px-4 pt-4">
              <div className="border-2 border-ink bg-paper-raised p-3">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.2em] text-ink/50">
                  Operador
                </p>
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate font-mono text-[0.65rem] text-ink/55">
                  {user.email}
                </p>
              </div>

              <nav className="grid grid-cols-2 gap-2" aria-label="Todas as seções">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex min-h-[3.5rem] items-center gap-2 border-2 px-2.5 py-2 text-sm font-semibold",
                        active
                          ? "border-ink bg-ink text-paper"
                          : "border-ink/20 bg-paper-raised text-ink",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <span
                        className={cn(
                          "font-mono text-[0.625rem]",
                          active ? "text-paper/50" : "text-ink/35",
                        )}
                      >
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openQuickEntry();
                  }}
                  className="flex min-h-[3rem] items-center justify-center gap-2 border-2 border-ink bg-paper-raised px-3 font-mono text-[0.65rem] font-bold uppercase tracking-wider"
                >
                  Comando rápido
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openKeypad();
                  }}
                  className="flex min-h-[3rem] items-center justify-center gap-2 border-2 border-ink bg-accent px-3 font-mono text-[0.65rem] font-bold uppercase tracking-wider text-ink"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Lançar
                </button>
              </div>

              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  className="w-full justify-center border-2 border-ink font-mono text-[0.65rem] uppercase tracking-wider text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sair da conta
                </Button>
              </form>
            </div>
          </section>
        </div>
      ) : null}

      <MobileKeypad categories={categories} />
    </div>
  );
}
