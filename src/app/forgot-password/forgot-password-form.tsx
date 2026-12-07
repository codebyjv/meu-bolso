"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { requestPasswordResetAction } from "@/server/actions/auth";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    IDLE_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível enviar o link">
          {state.message}
        </Alert>
      ) : null}

      {state.status === "success" ? (
        <Alert variant="success" title="Verifique seu e-mail">
          {state.message}
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Enviando..." : "Enviar link"}
      </Button>
    </form>
  );
}
