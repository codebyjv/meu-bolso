import { Repeat } from "lucide-react";

import {
  NewRecurringButton,
  type RecurringAccountOption,
  type RecurringCategoryOption,
} from "@/components/recurring/rule-form";
import {
  RuleCard,
  type RecurringRuleStatus,
  type RecurringRuleView,
} from "@/components/recurring/rule-card";
import { Alert, Card, CardContent } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDateBR, toDateInputValue } from "@/lib/format";
import {
  describeFrequency,
  startOfDayUTC,
  toDateKey,
} from "@/lib/recurring";
import { listAccounts, listCategories } from "@/server/queries";
import { listRecurringRules } from "@/server/recurring";

export const metadata = { title: "Recorrentes" };
export const dynamic = "force-dynamic";

function ruleStatus(
  active: boolean,
  endDate: Date | null,
  nextRunDate: Date,
  todayKey: string,
): RecurringRuleStatus {
  const endKey = endDate ? toDateKey(startOfDayUTC(endDate)) : null;
  const nextKey = toDateKey(startOfDayUTC(nextRunDate));
  if (endKey && endKey < todayKey) return "ended";
  if (endKey && !active && (endKey <= todayKey || nextKey > endKey)) {
    return "ended";
  }
  return active ? "active" : "paused";
}

export default async function RecurringPage() {
  const user = await requireUser();

  const [rules, accounts, categories] = await Promise.all([
    listRecurringRules(user.id),
    listAccounts(user.id),
    listCategories(user.id),
  ]);

  const accountOptions: RecurringAccountOption[] = accounts.map((account) => ({
    id: account.id,
    name: account.name,
  }));
  const categoryOptions: RecurringCategoryOption[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    kind: category.kind,
  }));

  const todayKey = toDateKey(startOfDayUTC(new Date()));

  const ruleViews: RecurringRuleView[] = rules.map((rule) => ({
    id: rule.id,
    accountId: rule.accountId,
    categoryId: rule.categoryId,
    description: rule.description,
    amountCents: rule.amountCents,
    kind: rule.kind === "INCOME" ? "INCOME" : "EXPENSE",
    frequency: rule.frequency,
    interval: rule.interval,
    startDate: toDateInputValue(rule.startDate),
    endDate: rule.endDate ? toDateInputValue(rule.endDate) : null,
    autoPost: rule.autoPost,
    active: rule.active,
    status: ruleStatus(rule.active, rule.endDate, rule.nextRunDate, todayKey),
    frequencyLabel: describeFrequency(rule.frequency, rule.interval),
    accountName: rule.account?.name ?? "Conta removida",
    categoryName: rule.category?.name ?? null,
    categoryColor: rule.category?.color ?? null,
    nextRunLabel: formatDateBR(rule.nextRunDate),
    startDateLabel: formatDateBR(rule.startDate),
    endDateLabel: rule.endDate ? formatDateBR(rule.endDate) : null,
  }));

  const activeCount = ruleViews.filter((rule) => rule.status === "active").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">Rotina / Regras</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Transações recorrentes
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            {ruleViews.length === 0
              ? "Cadastre receitas e despesas que se repetem no tempo."
              : `${ruleViews.length} regra${ruleViews.length === 1 ? "" : "s"} cadastrada${
                  ruleViews.length === 1 ? "" : "s"
                }, ${activeCount} ativa${activeCount === 1 ? "" : "s"}.`}
          </p>
        </div>
        <NewRecurringButton accounts={accountOptions} categories={categoryOptions} />
      </header>

      {accounts.length === 0 ? (
        <Alert variant="warning" title="Nenhuma conta cadastrada">
          Crie uma conta em Ajustes antes de cadastrar uma transação recorrente.
        </Alert>
      ) : null}

      {ruleViews.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="border-2 border-ink bg-paper p-3">
              <Repeat className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="font-semibold">Nenhuma regra recorrente ainda</h2>
              <p className="text-sm text-muted-foreground">
                Aluguel, salário, assinaturas e outras contas fixas podem ser cadastrados
                aqui. As ocorrências vencidas entram em Lançamentos automaticamente.
              </p>
            </div>
            <NewRecurringButton
              accounts={accountOptions}
              categories={categoryOptions}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {ruleViews.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              accounts={accountOptions}
              categories={categoryOptions}
            />
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Só são geradas ocorrências com data até hoje. As datas futuras aparecem como
        próxima ocorrência e não viram lançamento até chegar o dia.
      </p>
    </div>
  );
}
