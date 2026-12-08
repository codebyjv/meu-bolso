"use client";

import { useActionState } from "react";
import { Ban, Pause, Play, Trash2 } from "lucide-react";

import { ConfirmSubmitButton } from "@/components/confirm-submit";
import {
  Badge,
  Card,
  CardContent,
  Button,
  type BadgeVariant,
} from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { IDLE_STATE } from "@/server/action-state";
import { SkipButton } from "@/components/recurring/skip-button";
import {
  EditRecurringButton,
  type RecurringAccountOption,
  type RecurringCategoryOption,
  type RecurringRuleFormValues,
} from "@/components/recurring/rule-form";
import {
  deleteRecurringRuleAction,
  endRecurringRuleAction,
  toggleRecurringRuleAction,
} from "@/server/actions/recurring";

export type RecurringRuleStatus = "active" | "paused" | "ended";

export type RecurringRuleView = RecurringRuleFormValues & {
  frequencyLabel: string;
  accountName: string;
  categoryName: string | null;
  categoryColor: string | null;
  nextRunLabel: string;
  startDateLabel: string;
  endDateLabel: string | null;
  active: boolean;
  status: RecurringRuleStatus;
};

const STATUS_LABEL: Record<RecurringRuleStatus, string> = {
  active: "Ativa",
  paused: "Pausada",
  ended: "Encerrada",
};

const STATUS_VARIANT: Record<RecurringRuleStatus, BadgeVariant> = {
  active: "success",
  paused: "secondary",
  ended: "outline",
};

export function RuleCard({
  rule,
  accounts,
  categories,
}: {
  rule: RecurringRuleView;
  accounts: RecurringAccountOption[];
  categories: RecurringCategoryOption[];
}) {
  const [toggleState, toggleFormAction, toggling] = useActionState(
    toggleRecurringRuleAction,
    IDLE_STATE,
  );
  const [endState, endFormAction, ending] = useActionState(
    endRecurringRuleAction,
    IDLE_STATE,
  );
  const [deleteState, deleteFormAction, deleting] = useActionState(
    deleteRecurringRuleAction,
    IDLE_STATE,
  );

  const errorMessage = [toggleState, endState, deleteState].find(
    (state) => state.status === "error",
  )?.message;

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{rule.description}</h2>
              <Badge variant={STATUS_VARIANT[rule.status]}>
                {STATUS_LABEL[rule.status]}
              </Badge>
              <Badge variant={rule.kind === "INCOME" ? "success" : "destructive"}>
                {rule.kind === "INCOME" ? "Receita" : "Despesa"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {rule.frequencyLabel} · {rule.accountName}
              {rule.categoryName ? ` · ${rule.categoryName}` : " · Sem categoria"}
            </p>
          </div>

          <p
            className={cn(
              "tabular whitespace-nowrap text-lg font-semibold",
              rule.kind === "INCOME"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-foreground",
            )}
          >
            {rule.kind === "INCOME" ? "+" : "−"}
            {formatBRL(rule.amountCents)}
          </p>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Próxima data
            </dt>
            <dd className="font-medium">
              {rule.status === "ended" ? "Série encerrada" : rule.nextRunLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Início
            </dt>
            <dd className="font-medium">{rule.startDateLabel}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Término
            </dt>
            <dd className="font-medium">{rule.endDateLabel ?? "Sem término"}</dd>
          </div>
        </dl>

        <p className="text-xs text-muted-foreground">
          {rule.autoPost
            ? "Geração automática ativada: as ocorrências vencidas viram lançamentos confirmados."
            : "Geração automática desativada: a regra serve apenas como lembrete."}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <EditRecurringButton
            accounts={accounts}
            categories={categories}
            rule={rule}
          />

          {rule.status !== "ended" ? (
            <>
              <SkipButton ruleId={rule.id} nextDateLabel={rule.nextRunLabel} />

              <form action={toggleFormAction}>
                <input type="hidden" name="id" value={rule.id} />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={toggling}
                >
                  {rule.active ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      {toggling ? "Pausando..." : "Pausar"}
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {toggling ? "Retomando..." : "Retomar"}
                    </>
                  )}
                </Button>
              </form>

              <form action={endFormAction}>
                <input type="hidden" name="id" value={rule.id} />
                <ConfirmSubmitButton
                  message={`Encerrar "${rule.description}"? Os lançamentos já gerados são mantidos.`}
                  variant="outline"
                  size="sm"
                  disabled={ending}
                >
                  <Ban className="h-4 w-4" aria-hidden="true" />
                  {ending ? "Encerrando..." : "Encerrar"}
                </ConfirmSubmitButton>
              </form>
            </>
          ) : null}

          <form action={deleteFormAction} className="ml-auto">
            <input type="hidden" name="id" value={rule.id} />
            <ConfirmSubmitButton
              message={`Excluir a regra "${rule.description}"? Os lançamentos já gerados continuam no histórico.`}
              variant="ghost"
              size="sm"
              disabled={deleting}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {deleting ? "Excluindo..." : "Excluir"}
            </ConfirmSubmitButton>
          </form>
        </div>

        {errorMessage ? (
          <p className="text-sm text-destructive">{errorMessage}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
