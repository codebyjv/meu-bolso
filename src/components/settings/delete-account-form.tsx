"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { deleteAccountAction } from "@/server/actions/account";

export function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState(deleteAccountAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        A exclusão é permanente e apaga suas contas, lançamentos, categorias, regras e
        orçamentos. Essa ação não pode ser desfeita.
      </p>

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível excluir a conta">
          {state.message}
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha atual"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirm">Digite EXCLUIR para confirmar</Label>
        <Input
          id="confirm"
          name="confirm"
          type="text"
          autoComplete="off"
          placeholder="EXCLUIR"
          required
        />
      </div>

      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? "Excluindo..." : "Excluir minha conta"}
      </Button>
    </form>
  );
}
