import Link from "next/link";
import {
  ArrowDownLeft,
  PiggyBank,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { ExpensePieChart } from "@/components/charts/expense-pie-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { InsightCard } from "@/components/insights/insight-card";
import { MonthSwitcher } from "@/components/month-switcher";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDateBR, formatShortDateBR, percentChange } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import {
  SPENDING_GROUPS,
  groupExpenses,
  groupStampColor,
} from "@/lib/spending-groups";
import { cn } from "@/lib/utils";
import { getFinances } from "@/server/finances";
import { getInsights } from "@/server/insights";
import {
  currentMonth,
  getBudgetProgress,
  getDashboard,
  monthLabel,
} from "@/server/queries";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

function isMonth(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function Delta({
  value,
  invert = false,
}: {
  value: number | null;
  invert?: boolean;
}) {
  if (value === null) return <span>Sem base no mês anterior</span>;

  const good = invert ? value <= 0 : value >= 0;
  return (
    <span className={good ? "text-stamp-green" : "text-stamp-red"}>
      {value > 0 ? "+" : ""}
      {value}% vs mês anterior
    </span>
  );
}

function budgetTone(percentage: number): "default" | "warning" | "danger" {
  if (percentage >= 100) return "danger";
  if (percentage >= 80) return "warning";
  return "default";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const requested = typeof params.mes === "string" ? params.mes : undefined;
  const month = isMonth(requested) ? requested : currentMonth();

  const [data, budgets, insights, finances] = await Promise.all([
    getDashboard(user.id, month),
    getBudgetProgress(user.id, month),
    getInsights(user.id, month),
    getFinances(user.id),
  ]);

  const resultCents = data.incomeCents - data.expenseCents;
  const incomeDelta = percentChange(data.incomeCents, data.previousIncomeCents);
  const expenseDelta = percentChange(data.expenseCents, data.previousExpenseCents);
  const isEmpty =
    data.recent.length === 0 && data.incomeCents === 0 && data.expenseCents === 0;

  const reserveCents = Math.max(finances.totalReserveCents, 0);
  const groupTotals = groupExpenses(data.byCategory);
  const barTotal = groupTotals.essential + groupTotals.leisure + reserveCents;
  const freeCents = data.balanceCents - reserveCents;

  const segments = [
    { key: "essential" as const, value: groupTotals.essential },
    { key: "leisure" as const, value: groupTotals.leisure },
    { key: "reserve" as const, value: reserveCents },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">Painel / {month}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Seu mês em papel.
          </h1>
          <p className="mt-1 max-w-xl text-sm text-ink/60">
            Saldo livre, divisão dos gastos e o extrato carimbado de{" "}
            <span className="capitalize">{monthLabel(month)}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/import" className={buttonVariants("default", "md")}>
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            Importar extrato
          </Link>
          <MonthSwitcher month={month} basePath="/dashboard" />
        </div>
      </header>

      {isEmpty ? (
        <Card>
          <CardHeader>
            <CardTitle>Comece por aqui</CardTitle>
            <CardDescription>
              Sem lançamentos neste mês ainda
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 pt-4">
            <p className="mb-2 w-full text-sm text-ink/65">
              Importe um extrato OFX/CSV, use o comando{" "}
              <kbd className="border border-ink px-1 font-mono text-[0.65rem]">Ctrl K</kbd>{" "}
              ou cadastre uma conta e um lançamento manual.
            </p>
            <Link href="/import" className={buttonVariants("default", "md")}>
              Importar extrato
            </Link>
            <Link href="/entries" className={buttonVariants("outline", "md")}>
              Novo lançamento
            </Link>
            <Link href="/settings" className={buttonVariants("ghost", "md")}>
              Configurar contas
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <div className="relative border-2 border-ink bg-paper-raised p-5 shadow-hard">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="ui-label text-ink/55">Saldo livre</p>
                <p
                  className={cn(
                    "tabular mt-2 text-[clamp(1.7rem,8vw,2.1rem)] font-bold leading-none tracking-tight sm:text-5xl",
                    freeCents < 0 ? "text-stamp-red" : "text-ink",
                  )}
                >
                  {formatBRL(freeCents)}
                </p>
                <p className="mt-2 break-words font-mono text-[0.65rem] text-ink/55">
                  Saldo total {formatBRL(data.balanceCents)} · reserva{" "}
                  {formatBRL(reserveCents)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge variant="success" className="stamp-tilt-right">
                  [DISPONÍVEL]
                </Badge>
                <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/40">
                  ref. {month}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between">
                <p className="ui-label text-ink/55">Divisão do dinheiro</p>
                <p className="font-mono text-[0.625rem] text-ink/45">
                  {barTotal > 0 ? formatBRL(barTotal) : "sem base"}
                </p>
              </div>
              <div
                className="mt-2 flex h-9 w-full overflow-hidden border-2 border-ink bg-paper"
                role="img"
                aria-label="Barra proporcional entre essenciais, lazer e reserva"
              >
                {segments.map((segment) => {
                  const percentage =
                    barTotal > 0 ? (segment.value / barTotal) * 100 : 0;
                  return (
                    <div
                      key={segment.key}
                      className="h-full border-r-2 border-ink last:border-r-0"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: SPENDING_GROUPS[segment.key].color,
                      }}
                      title={`${SPENDING_GROUPS[segment.key].label}: ${formatBRL(segment.value)}`}
                    />
                  );
                })}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {segments.map((segment) => (
                  <div key={segment.key} className="min-w-0">
                    <p className="flex items-center gap-1.5 font-mono text-[0.625rem] uppercase tracking-wider text-ink/55">
                      <span
                        className="inline-block h-2 w-2 shrink-0 border border-ink"
                        style={{ backgroundColor: SPENDING_GROUPS[segment.key].color }}
                        aria-hidden="true"
                      />
                      {SPENDING_GROUPS[segment.key].label}
                    </p>
                    <p className="tabular mt-0.5 break-words text-[0.7rem] font-bold leading-tight sm:text-xs">
                      {formatBRL(segment.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="border-2 border-ink bg-paper-raised p-3 shadow-hard-sm">
              <p className="flex items-center gap-1.5 ui-label text-ink/55">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                Entradas
              </p>
              <p className="tabular mt-2 text-lg font-bold text-stamp-green">
                {formatBRL(data.incomeCents)}
              </p>
              <p className="mt-1 font-mono text-[0.625rem] text-ink/50">
                <Delta value={incomeDelta} />
              </p>
            </div>
            <div className="border-2 border-ink bg-paper-raised p-3 shadow-hard-sm">
              <p className="flex items-center gap-1.5 ui-label text-ink/55">
                <TrendingDown className="h-3 w-3" aria-hidden="true" />
                Saídas
              </p>
              <p className="tabular mt-2 text-lg font-bold text-stamp-red">
                {formatBRL(data.expenseCents)}
              </p>
              <p className="mt-1 font-mono text-[0.625rem] text-ink/50">
                <Delta value={expenseDelta} invert />
              </p>
            </div>
            <div className="col-span-2 border-2 border-ink bg-ink p-3 text-paper shadow-hard-accent sm:col-span-1">
              <p className="flex items-center gap-1.5 ui-label text-paper/60">
                <PiggyBank className="h-3 w-3" aria-hidden="true" />
                Resultado
              </p>
              <p
                className={cn(
                  "tabular mt-2 text-lg font-bold",
                  resultCents >= 0 ? "text-accent" : "text-white",
                )}
              >
                {formatBRL(resultCents)}
              </p>
              <p className="mt-1 font-mono text-[0.625rem] text-paper/50">
                {resultCents >= 0 ? "sobrou no mês" : "gastou mais do que recebeu"}
              </p>
            </div>
          </div>

          <section className="space-y-3" aria-labelledby="dashboard-insights">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="dashboard-insights"
                  className="flex items-center gap-2 text-lg font-bold tracking-tight"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Insights
                </h2>
                <p className="font-mono text-[0.625rem] uppercase tracking-wider text-ink/50">
                  O que chama atenção em {monthLabel(month)}
                </p>
              </div>
              <Link
                href={`/insights?mes=${month}`}
                aria-label="Ver todos os insights"
                className={cn(buttonVariants("outline", "sm"), "shrink-0")}
              >
                Ver todos
              </Link>
            </div>

            {insights.length === 0 ? (
              <Card>
                <CardContent className="py-5">
                  <p className="text-sm text-ink/60">
                    Ainda não há histórico suficiente para gerar insights neste mês.
                    Importe extratos antigos ou continue registrando lançamentos.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {insights.slice(0, 2).map((insight) => (
                  <InsightCard key={insight.id} insight={insight} />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="receipt">
            <div className="receipt-teeth" aria-hidden="true" />
            <div className="px-4 pb-4 pt-3">
              <div className="text-center">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.3em] text-ink/50">
                  Meu Bolso / Caixa
                </p>
                <p className="mt-1 text-sm font-bold uppercase tracking-[0.12em]">
                  Extrato de {monthLabel(month)}
                </p>
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/45">
                  emitido {formatDateBR(new Date())}
                </p>
              </div>

              <div className="my-3 dashed-rule" />

              <div className="flex items-center justify-between font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/50">
                <span>Operações recentes</span>
                <span>{data.recent.length} reg.</span>
              </div>

              <ul className="mt-2">
                {data.recent.slice(0, 7).map((entry) => (
                  <li key={entry.id} className="ledger-row py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[0.625rem] text-ink/50">
                        {formatShortDateBR(entry.date)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                        {entry.description}
                      </span>
                      <span
                        className={cn(
                          "tabular shrink-0 font-mono text-[0.7rem] font-bold",
                          entry.kind === "INCOME"
                            ? "text-stamp-green"
                            : entry.kind === "TRANSFER"
                              ? "text-stamp-blue"
                              : "text-ink",
                        )}
                      >
                        {entry.kind === "INCOME" ? "+" : entry.kind === "EXPENSE" ? "-" : ""}
                        {formatBRL(entry.amountCents)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span
                        className="stamp stamp-tilt"
                        style={{ color: groupStampColor(entry.category?.name, entry.kind) }}
                      >
                        [{entry.category?.name ?? "SEM CATEGORIA"}]
                      </span>
                      <span className="font-mono text-[0.625rem] uppercase tracking-[0.15em] text-ink/35">
                        {entry.account?.name ?? ""}
                      </span>
                    </div>
                  </li>
                ))}
                {data.recent.length === 0 ? (
                  <li className="py-6 text-center font-mono text-[0.625rem] uppercase tracking-wider text-ink/45">
                    Nenhuma operação carimbada
                  </li>
                ) : null}
              </ul>

              <div className="my-3 dashed-rule" />

              <div className="flex items-end justify-between">
                <div>
                  <p className="font-mono text-[0.625rem] uppercase tracking-[0.2em] text-ink/50">
                    Resultado
                  </p>
                  <p className="font-mono text-[0.625rem] uppercase tracking-[0.15em] text-ink/40">
                    entradas - saídas
                  </p>
                </div>
                <p
                  className={cn(
                    "tabular font-mono text-xl font-bold",
                    resultCents >= 0 ? "text-stamp-green" : "text-stamp-red",
                  )}
                >
                  {formatBRL(resultCents)}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="stamp stamp-green stamp-tilt">[PAGO // OK]</span>
                <span className="stamp stamp-red stamp-tilt-right">[{month}]</span>
              </div>

              <div className="barcode mt-4" aria-hidden="true" />
              <p className="mt-1 text-center font-mono text-[0.625rem] tracking-[0.2em] text-ink/45">
                MB {month.replace("-", "")} / {String(data.recent.length).padStart(4, "0")}
              </p>

              <Link
                href="/entries"
                className={cn(buttonVariants("outline", "sm"), "mt-3 w-full")}
              >
                Abrir extrato completo
              </Link>
            </div>
            <div className="receipt-teeth rotate-180" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Receitas x despesas</CardTitle>
            <CardDescription>Últimos 6 meses</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <TrendChart data={data.series} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Gastos por categoria</CardTitle>
            <CardDescription>
              {data.byCategory.length > 0
                ? `${data.byCategory.length} categorias com despesa`
                : "Sem despesas no período"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <ExpensePieChart data={data.byCategory} />
            {data.byCategory.length > 0 ? (
              <ul className="space-y-1.5">
                {data.byCategory.slice(0, 5).map((category) => (
                  <li
                    key={category.categoryName}
                    className="flex items-center justify-between gap-2 border-b border-dashed border-ink/25 pb-1 text-sm last:border-0"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 border border-ink"
                        style={{ backgroundColor: category.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{category.categoryName}</span>
                    </span>
                    <span className="tabular shrink-0 font-mono text-[0.65rem] text-ink/60">
                      {formatBRL(category.totalCents)} · {category.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>
      </section>

      {budgets.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle>Orçamento do mês</CardTitle>
              <CardDescription>Quanto você já usou de cada limite</CardDescription>
            </div>
            <Link href="/budgets" className={buttonVariants("outline", "sm")}>
              Gerenciar
            </Link>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
            {budgets.slice(0, 3).map((budget) => (
              <div key={budget.categoryId} className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-semibold">{budget.categoryName}</span>
                  <span
                    className={cn(
                      "tabular font-mono text-[0.65rem]",
                      budget.percentage >= 100 ? "text-stamp-red" : "text-ink/55",
                    )}
                  >
                    {budget.percentage}%
                  </span>
                </div>
                <Progress
                  value={budget.percentage}
                  tone={budgetTone(budget.percentage)}
                  aria-label={`Orçamento de ${budget.categoryName}`}
                />
                <p className="tabular font-mono text-[0.625rem] text-ink/55">
                  {formatBRL(budget.spentCents)} de {formatBRL(budget.limitCents)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
