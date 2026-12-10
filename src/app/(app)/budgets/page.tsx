import { Copy, Target, Trash2 } from "lucide-react";

import { BudgetForm } from "@/components/budgets/budget-form";
import { ConfirmSubmitButton } from "@/components/confirm-submit";
import { MonthSwitcher } from "@/components/month-switcher";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DEMO_READ_ONLY_MESSAGE } from "@/lib/demo";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { copyBudgetsAction, deleteBudgetAction } from "@/server/actions/budgets";
import {
  currentMonth,
  getBudgetProgress,
  listCategories,
  monthLabel,
  shiftMonth,
} from "@/server/queries";

export const metadata = { title: "Orçamento" };
export const dynamic = "force-dynamic";

function isMonth(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function tone(percentage: number): "default" | "warning" | "danger" {
  if (percentage >= 100) return "danger";
  if (percentage >= 80) return "warning";
  return "default";
}

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[]; aviso?: string | string[] }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const requested = typeof params.mes === "string" ? params.mes : undefined;
  const month = isMonth(requested) ? requested : currentMonth();
  const previous = shiftMonth(month, -1);
  const showDemoWarning = params.aviso === "demo";

  const [budgets, categories] = await Promise.all([
    getBudgetProgress(user.id, month),
    listCategories(user.id),
  ]);

  const expenseCategories = categories
    .filter((category) => category.kind === "EXPENSE")
    .map((category) => ({ id: category.id, name: category.name }));

  const totalLimit = budgets.reduce((sum, budget) => sum + budget.limitCents, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spentCents, 0);
  const totalRemaining = totalLimit - totalSpent;

  return (
    <div className="space-y-6">
      {showDemoWarning ? (
        <Alert variant="warning" title="Conta de demonstração">
          {DEMO_READ_ONLY_MESSAGE}
        </Alert>
      ) : null}
      <header className="flex flex-col gap-4 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">
            Orçamento / {monthLabel(month)}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Orçamento
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            Limites por categoria em <span className="capitalize">{monthLabel(month)}</span>
          </p>
        </div>
        <MonthSwitcher month={month} basePath="/budgets" />
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total orçado</p>
            <p className="tabular mt-1 text-2xl font-semibold">{formatBRL(totalLimit)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Gasto no mês</p>
            <p className="tabular mt-1 text-2xl font-semibold">{formatBRL(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Disponível</p>
            <p
              className={cn(
                "tabular mt-1 text-2xl font-semibold",
                totalRemaining < 0 && "text-destructive",
              )}
            >
              {formatBRL(totalRemaining)}
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle>Definir limite</CardTitle>
            </div>
            <CardDescription>
              Escolha uma categoria de despesa e o limite para o mês selecionado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BudgetForm month={month} categories={expenseCategories} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Limites por categoria</CardTitle>
              <CardDescription>
                {budgets.length === 0
                  ? "Nenhum orçamento definido para este mês"
                  : `${budgets.length} categoria${budgets.length === 1 ? "" : "s"} com limite`}
              </CardDescription>
            </div>
            <form action={copyBudgetsAction}>
              <input type="hidden" name="month" value={month} />
              <input type="hidden" name="previous" value={previous} />
              <Button type="submit" variant="outline" size="sm">
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copiar mês anterior
              </Button>
            </form>
          </CardHeader>
          <CardContent>
            {budgets.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/40 bg-paper-raised py-12 text-center">
                <Target className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-medium">Sem limites neste mês</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Defina um limite ao lado ou copie os orçamentos do mês anterior.
                </p>
              </div>
            ) : (
              <ul className="space-y-5">
                {budgets.map((budget) => {
                  const remaining = budget.limitCents - budget.spentCents;
                  return (
                    <li key={budget.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 border border-ink"
                            style={{ backgroundColor: budget.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-sm font-medium">
                            {budget.categoryName}
                          </span>
                          <Badge
                            variant={
                              budget.percentage >= 100
                                ? "destructive"
                                : budget.percentage >= 80
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {budget.percentage}%
                          </Badge>
                        </div>
                        <form action={deleteBudgetAction}>
                          <input type="hidden" name="id" value={budget.id} />
                          <ConfirmSubmitButton
                            message={`Remover o orçamento de ${budget.categoryName}?`}
                            size="icon"
                            aria-label={`Remover orçamento de ${budget.categoryName}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                      <Progress
                        value={budget.percentage}
                        tone={tone(budget.percentage)}
                        aria-label={`Orçamento de ${budget.categoryName}`}
                      />
                      <div className="tabular flex justify-between text-xs text-muted-foreground">
                        <span>
                          {formatBRL(budget.spentCents)} de{" "}
                          {formatBRL(budget.limitCents)}
                        </span>
                        <span
                          className={cn(
                            remaining < 0 && "font-medium text-destructive",
                          )}
                        >
                          {remaining >= 0
                            ? `${formatBRL(remaining)} restantes`
                            : `excedeu ${formatBRL(Math.abs(remaining))}`}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
