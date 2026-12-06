"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveAccountAction } from "@/server/actions/accounts";

export function AccountForm() {
  const [state, formAction, pending] = useActionState(saveAccountAction, IDLE_STATE);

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

      <div className="grid gap-4 sm:grid-cols-2">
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
          <Select id="account-type" name="type" defaultValue="CHECKING">
            <option value="CHECKING">Conta corrente</option>
            <option value="CREDIT">Cartão de crédito</option>
            <option value="CASH">Dinheiro</option>
          </Select>
        </div>
      </div>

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

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Adicionar conta"}
      </Button>
    </form>
  );
}
