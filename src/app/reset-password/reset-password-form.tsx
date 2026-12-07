"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Alert, Button, Input, Label } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { resetPasswordAction } from "@/server/actions/auth";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível alterar a senha">
          {state.message}
        </Alert>
      ) : null}

      {state.status === "success" ? (
        <Alert variant="success" title="Senha alterada">
          {state.message ?? "Sua senha foi alterada com sucesso."}{" "}
          <Link href="/login" className="font-medium underline">
            Ir para o login
          </Link>
        </Alert>
      ) : null}

      <input type="hidden" name="token" value={token} />

      <div className="space-y-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          minLength={8}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmar senha</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Digite a senha novamente"
          minLength={8}
          required
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Salvando..." : "Salvar nova senha"}
      </Button>
    </form>
  );
}
