"use client";

import { useActionState, useState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveAccountAction } from "@/server/actions/accounts";

export function AccountForm() {
  const [state, formAction, pending] = useActionState(saveAccountAction, IDLE_STATE);
  const [type, setType] = useState("CHECKING");
  const isSavings = type === "SAVINGS";

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success" title="Conta criada">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="account-name">Nome</Label>
          <Input
            id="account-name"
            name="name"
            required
            maxLength={60}
            placeholder="Ex.: Nubank"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="account-type">Tipo</Label>
          <Select
            id="account-type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="CHECKING">Conta corrente</option>
            <option value="CREDIT">Cartão de crédito</option>
            <option value="CASH">Dinheiro</option>
            <option value="SAVINGS">Caixinha / cofrinho</option>
          </Select>
        </div>
      </div>

      {isSavings ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="account-goal">Meta da caixinha</Label>
            <Input
              id="account-goal"
              name="goal"
              inputMode="decimal"
              placeholder="0,00"
            />
            <p className="text-xs text-muted-foreground">
              Opcional. Também pode ser alterada em Finanças.
            </p>
          </div>

          <label className="flex items-start gap-2 self-start pt-7 text-sm">
            <input
              type="checkbox"
              name="reserve"
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span>
              Reserva de emergência
              <span className="block text-xs text-muted-foreground">
                O saldo desta caixinha conta como reserva.
              </span>
            </span>
          </label>
        </div>
      ) : null}

      {isSavings ? (
        <p className="border-2 border-dashed border-ink/40 bg-paper p-3 text-xs text-ink/60">
          A caixinha começa com saldo zero. Guarde e resgate valores pela tela de
          Finanças.
        </p>
      ) : (
        <div className="space-y-2 sm:max-w-xs">
          <Label htmlFor="account-balance">Saldo inicial</Label>
          <Input
            id="account-balance"
            name="initialBalance"
            inputMode="decimal"
            placeholder="0,00"
          />
          <p className="text-xs text-muted-foreground">
            Opcional. Entra no cálculo do saldo total.
          </p>
        </div>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Adicionar conta"}
      </Button>
    </form>
  );
}
