"use client";

import { useActionState, useEffect, useId, useState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { IDLE_STATE } from "@/server/action-state";
import {
  depositToPotAction,
  withdrawFromPotAction,
} from "@/server/actions/finances";

export type TransferAccount = {
  id: string;
  name: string;
  balanceCents: number;
};

export type TransferMode = "deposit" | "withdraw";

function todayInput(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function TransferForm({
  mode,
  potId,
  potName,
  potBalanceCents,
  accounts,
  onDone,
}: {
  mode: TransferMode;
  potId: string;
  potName: string;
  potBalanceCents: number;
  accounts: TransferAccount[];
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    mode === "deposit" ? depositToPotAction : withdrawFromPotAction,
    IDLE_STATE,
  );
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const fieldId = useId();

  useEffect(() => {
    if (state.status === "success") onDone?.();
  }, [state, onDone]);

  const deposit = mode === "deposit";
  const selected = accounts.find((account) => account.id === accountId);
  const availableCents = deposit
    ? (selected?.balanceCents ?? 0)
    : potBalanceCents;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="potId" value={potId} />

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível concluir">
          {state.message}
        </Alert>
      ) : null}

      {accounts.length === 0 ? (
        <Alert variant="info" title="Nenhuma conta disponível">
          Cadastre uma conta corrente ou de dinheiro em Ajustes para movimentar
          a caixinha {potName}.
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={`${fieldId}-account`}>
          {deposit ? "Conta de origem" : "Conta de destino"}
        </Label>
        <Select
          id={`${fieldId}-account`}
          name="accountId"
          required
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
          disabled={accounts.length === 0}
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-amount`}>Valor</Label>
          <Input
            id={`${fieldId}-amount`}
            name="amount"
            inputMode="decimal"
            required
            placeholder="0,00"
          />
          <p className="text-xs text-muted-foreground">
            Use vírgula para centavos: 250,00
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-date`}>Data</Label>
          <Input
            id={`${fieldId}-date`}
            name="date"
            type="date"
            required
            defaultValue={todayInput()}
          />
        </div>
      </div>

      <p className="tabular border-2 border-dashed border-ink/40 bg-paper p-3 text-xs text-ink/60">
        {deposit ? "Saldo disponível na conta: " : "Saldo na caixinha: "}
        <strong className="font-medium text-foreground">
          {formatBRL(availableCents)}
        </strong>
      </p>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={pending || accounts.length === 0}
        >
          {pending
            ? "Salvando..."
            : deposit
              ? "Guardar"
              : "Resgatar"}
        </Button>
      </div>
    </form>
  );
}
