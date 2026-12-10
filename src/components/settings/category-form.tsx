"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveCategoryAction } from "@/server/actions/categories";

export function CategoryForm() {
  const [state, formAction, pending] = useActionState(saveCategoryAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success" title="Categoria criada">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2 sm:col-span-1">
          <Label htmlFor="category-name">Nome</Label>
          <Input
            id="category-name"
            name="name"
            required
            maxLength={40}
            placeholder="Ex.: Pet"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-kind">Tipo</Label>
          <Select id="category-kind" name="kind" defaultValue="EXPENSE">
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-color">Cor</Label>
          <Input
            id="category-color"
            name="color"
            type="color"
            defaultValue="#64748b"
            className="h-10 cursor-pointer p-1"
          />
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Adicionar categoria"}
      </Button>
    </form>
  );
}
