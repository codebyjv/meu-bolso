import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { ExpensePieChart } from "@/components/charts/expense-pie-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { InsightCard } from "@/components/insights/insight-card";
import { MonthSwitcher } from "@/components/month-switcher";
import { StatCard } from "@/components/stat-card";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDateBR, percentChange } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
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
    <span className={good ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>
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

  const [data, budgets, insights] = await Promise.all([
    getDashboard(user.id, month),
    getBudgetProgress(user.id, month),
    getInsights(user.id, month),
  ]);

  const resultCents = data.incomeCents - data.expenseCents;
  const incomeDelta = percentChange(data.incomeCents, data.previousIncomeCents);
  const expenseDelta = percentChange(data.expenseCents, data.previousExpenseCents);
  const isEmpty =
    data.recent.length === 0 && data.incomeCents === 0 && data.expenseCents === 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Resumo de <span className="capitalize">{monthLabel(month)}</span>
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
              Você ainda não tem lançamentos neste mês. Importe um extrato OFX/CSV
              ou cadastre uma conta e um lançamento manual.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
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

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Saldo total"
          valueCents={data.balanceCents}
          icon={Wallet}
          tone={data.balanceCents >= 0 ? "default" : "negative"}
          hint="Saldo inicial + receitas − despesas"
        />
        <StatCard
          title="Receitas do mês"
          valueCents={data.incomeCents}
          icon={TrendingUp}
          tone="positive"
          hint={<Delta value={incomeDelta} />}
        />
        <StatCard
          title="Despesas do mês"
          valueCents={data.expenseCents}
          icon={TrendingDown}
          tone="negative"
          hint={<Delta value={expenseDelta} invert />}
        />
        <StatCard
          title="Resultado do mês"
          valueCents={resultCents}
          icon={PiggyBank}
          tone={resultCents >= 0 ? "positive" : "negative"}
          hint={resultCents >= 0 ? "Sobrou no mês" : "Gastou mais do que recebeu"}
        />
      </section>

      <section className="space-y-4" aria-labelledby="dashboard-insights">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="dashboard-insights"
              className="flex items-center gap-2 text-lg font-semibold tracking-tight"
            >
              <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
              Insights
            </h2>
            <p className="text-sm text-muted-foreground">
              O que chama atenção em{" "}
              <span className="capitalize">{monthLabel(month)}</span>
            </p>
          </div>
          <Link
            href={`/insights?mes=${month}`}
            aria-label="Ver todos os insights"
            className={buttonVariants("outline", "sm")}
          >
            Ver todos
          </Link>
        </div>

        {insights.length === 0 ? (
          <Card>
            <CardContent className="py-6">
              <p className="text-sm text-muted-foreground">
                Ainda não há histórico suficiente para gerar insights neste
                mês. Importe extratos antigos ou continue registrando seus
                lançamentos.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {insights.slice(0, 3).map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Receitas x despesas</CardTitle>
            <CardDescription>Últimos 6 meses</CardDescription>
          </CardHeader>
          <CardContent>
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
          <CardContent className="space-y-4">
            <ExpensePieChart data={data.byCategory} />
            {data.byCategory.length > 0 ? (
              <ul className="space-y-2">
                {data.byCategory.slice(0, 5).map((category) => (
                  <li
                    key={category.categoryName}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{category.categoryName}</span>
                    </span>
                    <span className="tabular shrink-0 text-muted-foreground">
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
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {budgets.slice(0, 3).map((budget) => (
              <div key={budget.categoryId} className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{budget.categoryName}</span>
                  <span
                    className={cn(
                      "tabular text-xs",
                      budget.percentage >= 100
                        ? "text-destructive"
                        : "text-muted-foreground",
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
                <p className="tabular text-xs text-muted-foreground">
                  {formatBRL(budget.spentCents)} de {formatBRL(budget.limitCents)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Lançamentos recentes</CardTitle>
            <CardDescription>Últimas movimentações registradas</CardDescription>
          </div>
          <Link href="/entries" className={buttonVariants("outline", "sm")}>
            Ver todos
          </Link>
        </CardHeader>
        <CardContent className="px-0 pb-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="hidden sm:table-cell">Categoria</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.recent.length === 0 ? (
                <TableEmpty
                  colSpan={4}
                  title="Nenhum lançamento ainda"
                  description="Importe um extrato ou cadastre manualmente."
                />
              ) : (
                data.recent.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateBR(entry.date)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {entry.kind === "INCOME" ? (
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowDownLeft
                            className="h-4 w-4 shrink-0 text-destructive"
                            aria-hidden="true"
                          />
                        )}
                        <span className="line-clamp-1">{entry.description}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {entry.category ? (
                        <Badge variant="secondary">
                          <span
                            className="mr-1.5 h-2 w-2 rounded-full"
                            style={{ backgroundColor: entry.category.color }}
                            aria-hidden="true"
                          />
                          {entry.category.name}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sem categoria</span>
                      )}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "tabular whitespace-nowrap text-right font-medium",
                        entry.kind === "INCOME"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-foreground",
                      )}
                    >
                      {entry.kind === "INCOME" ? "+" : "−"}
                      {formatBRL(entry.amountCents)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
