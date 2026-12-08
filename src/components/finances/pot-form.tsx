"use client";

import { useActionState, useEffect, useId } from "react";

import { Alert, Button, Input, Label } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { savePotAction } from "@/server/actions/finances";

export type PotFormValues = {
  id: string;
  name: string;
  goalCents: number | null;
  reserve: boolean;
};

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function PotForm({
  pot,
  onDone,
}: {
  pot?: PotFormValues;
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState(savePotAction, IDLE_STATE);
  const fieldId = useId();

  useEffect(() => {
    if (state.status === "success") onDone?.();
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      {pot ? <input type="hidden" name="id" value={pot.id} /> : null}

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}
      {state.status === "success" && !onDone ? (
        <Alert variant="success" title="Caixinha salva">
          {state.message}
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={`${fieldId}-name`}>Nome da caixinha</Label>
        <Input
          id={`${fieldId}-name`}
          name="name"
          required
          maxLength={60}
          placeholder="Ex.: Viagem"
          defaultValue={pot?.name ?? ""}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${fieldId}-goal`}>Meta</Label>
        <Input
          id={`${fieldId}-goal`}
          name="goal"
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={
            pot?.goalCents != null ? centsToInput(pot.goalCents) : ""
          }
        />
        <p className="text-xs text-muted-foreground">
          Opcional. Use vírgula para centavos: 1.500,00
        </p>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="reserve"
          defaultChecked={pot?.reserve ?? false}
          className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
        />
        <span>
          Reserva de emergência
          <span className="block text-xs text-muted-foreground">
            O saldo desta caixinha conta como reserva.
          </span>
        </span>
      </label>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending
          ? "Salvando..."
          : pot
            ? "Salvar alterações"
            : "Criar caixinha"}
      </Button>
    </form>
  );
}
