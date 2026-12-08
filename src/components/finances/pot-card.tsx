"use client";

import { useActionState, useState } from "react";
import {
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  Pencil,
  Star,
  StarOff,
} from "lucide-react";

import { ConfirmSubmitButton } from "@/components/confirm-submit";
import { PotForm } from "@/components/finances/pot-form";
import { TransferForm } from "@/components/finances/transfer-form";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  Progress,
} from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { IDLE_STATE } from "@/server/action-state";
import {
  archivePotAction,
  setPotReserveAction,
} from "@/server/actions/finances";
import type {
  FinancePot,
  FinanceSourceAccount,
} from "@/server/finances";

function ReserveToggleForm({ pot }: { pot: FinancePot }) {
  const [state, formAction, pending] = useActionState(
    setPotReserveAction,
    IDLE_STATE,
  );
  const nextValue = pot.reserve ? "false" : "true";

  return (
    <form action={formAction} className="inline-flex flex-col gap-1">
      <input type="hidden" name="id" value={pot.id} />
      <input type="hidden" name="reserve" value={nextValue} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={pending}
        className="justify-start text-muted-foreground"
      >
        {pot.reserve ? (
          <StarOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Star className="h-4 w-4" aria-hidden="true" />
        )}
        {pot.reserve ? "Desmarcar reserva" : "Marcar reserva"}
      </Button>
      {state.status === "error" ? (
        <span className="text-xs text-destructive">{state.message}</span>
      ) : null}
    </form>
  );
}

function ArchivePotForm({ pot }: { pot: FinancePot }) {
  const [state, formAction, pending] = useActionState(
    archivePotAction,
    IDLE_STATE,
  );
  const blocked = pot.balanceCents !== 0;

  return (
    <form action={formAction} className="flex flex-col items-start gap-1 sm:items-end">
      <input type="hidden" name="id" value={pot.id} />
      {blocked ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled
          className="text-muted-foreground"
        >
          <Archive className="h-4 w-4" aria-hidden="true" />
          Arquivar
        </Button>
      ) : (
        <ConfirmSubmitButton
          message={`Arquivar a caixinha "${pot.name}"? O histórico é mantido, mas ela deixa de aparecer.`}
          size="sm"
          disabled={pending}
          className="text-muted-foreground hover:text-destructive"
        >
          <Archive className="h-4 w-4" aria-hidden="true" />
          Arquivar
        </ConfirmSubmitButton>
      )}
      {blocked ? (
        <span className="text-xs text-muted-foreground">
          Resgate o saldo para arquivar.
        </span>
      ) : null}
      {state.status === "error" ? (
        <span className="text-xs text-destructive">{state.message}</span>
      ) : null}
    </form>
  );
}

export function PotCard({
  pot,
  sources,
}: {
  pot: FinancePot;
  sources: FinanceSourceAccount[];
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const { progress } = pot;

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-medium">{pot.name}</h3>
              {pot.reserve ? <Badge variant="success">Reserva</Badge> : null}
            </div>
            <p className="tabular text-2xl font-semibold tracking-tight">
              {formatBRL(pot.balanceCents)}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditOpen(true)}
            className="text-muted-foreground"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Editar
          </Button>
        </div>

        {progress.hasGoal ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                Meta {formatBRL(pot.goalCents ?? 0)}
              </span>
              <span
                className={cn(
                  "tabular font-medium",
                  progress.reached
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground",
                )}
              >
                {progress.percentage}%
              </span>
            </div>
            <Progress
              value={progress.percentage}
              aria-label={`Meta da caixinha ${pot.name}`}
            />
            <p
              className={cn(
                "text-xs text-muted-foreground",
                progress.reached && "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {progress.reached
                ? "Meta alcançada"
                : `${formatBRL(progress.remainingCents)} para a meta`}
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Sem meta definida. Edite a caixinha para acompanhar um objetivo.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" onClick={() => setDepositOpen(true)}>
            <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
            Guardar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setWithdrawOpen(true)}
            disabled={pot.balanceCents <= 0}
          >
            <ArrowUpFromLine className="h-4 w-4" aria-hidden="true" />
            Resgatar
          </Button>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap items-center gap-1">
            <ReserveToggleForm pot={pot} />
          </div>
          <ArchivePotForm pot={pot} />
        </div>

        <Dialog
          open={editOpen}
          onOpenChange={setEditOpen}
          title="Editar caixinha"
          description="Altere o nome, a meta e a marcação de reserva."
        >
          <PotForm
            pot={{
              id: pot.id,
              name: pot.name,
              goalCents: pot.goalCents,
              reserve: pot.reserve,
            }}
            onDone={() => setEditOpen(false)}
          />
        </Dialog>

        <Dialog
          open={depositOpen}
          onOpenChange={setDepositOpen}
          title={`Guardar em ${pot.name}`}
          description="O valor sai de uma conta e entra na caixinha como transferência."
        >
          <TransferForm
            mode="deposit"
            potId={pot.id}
            potName={pot.name}
            potBalanceCents={pot.balanceCents}
            accounts={sources}
            onDone={() => setDepositOpen(false)}
          />
        </Dialog>

        <Dialog
          open={withdrawOpen}
          onOpenChange={setWithdrawOpen}
          title={`Resgatar de ${pot.name}`}
          description="O valor sai da caixinha e volta para uma conta."
        >
          <TransferForm
            mode="withdraw"
            potId={pot.id}
            potName={pot.name}
            potBalanceCents={pot.balanceCents}
            accounts={sources}
            onDone={() => setWithdrawOpen(false)}
          />
        </Dialog>
      </CardContent>
    </Card>
  );
}
