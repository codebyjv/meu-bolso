"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Upload,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import type { SessionUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entries", label: "Lançamentos", icon: ArrowLeftRight },
  { href: "/import", label: "Importar", icon: Upload },
  { href: "/budgets", label: "Orçamento", icon: Target },
  { href: "/finances", label: "Finanças", icon: PiggyBank },
  { href: "/recurring", label: "Recorrentes", icon: Repeat },
  { href: "/insights", label: "Insights", icon: Sparkles },
  { href: "/health", label: "Saúde", icon: HeartPulse },
  { href: "/settings", label: "Ajustes", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <Wallet className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="text-lg font-semibold">Meu Bolso</span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="mb-2 px-3">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
              <Wallet className="h-5 w-5 text-primary" aria-hidden="true" />
              Meu Bolso
            </Link>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm" aria-label="Sair">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sair
              </Button>
            </form>
          </div>
          <nav
            className="flex gap-1 overflow-x-auto px-2 pb-2"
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
                    "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
