"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Alert, Button, Input, Label } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { loginAction } from "@/server/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível entrar">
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

      <div className="space-y-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          required
        />
        <div className="text-right">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Entrando..." : "Entrar"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Criar conta
        </Link>
      </p>

      <div className="border-2 border-dashed border-ink/40 bg-paper p-3 font-mono text-[0.65rem] leading-relaxed text-ink/60">
        <p className="font-medium text-foreground">Conta de demonstração</p>
        <p>
          E-mail: <span className="font-mono">demo@meubolso.app</span>
        </p>
        <p>
          Senha: <span className="font-mono">demo1234</span>
        </p>
      </div>
    </form>
  );
}
