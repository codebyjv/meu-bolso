"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveBudgetAction } from "@/server/actions/budgets";

export function BudgetForm({
  month,
  categories,
}: {
  month: string;
  categories: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveBudgetAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="month" value={month} />

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success" title="Orçamento atualizado">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="budget-category">Categoria</Label>
          <Select
            id="budget-category"
            name="categoryId"
            required
            defaultValue={categories[0]?.id ?? ""}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="budget-limit">Limite mensal</Label>
          <Input
            id="budget-limit"
            name="limit"
            inputMode="decimal"
            required
            placeholder="800,00"
          />
          <p className="text-xs text-muted-foreground">
            Salvar de novo para a mesma categoria atualiza o limite.
          </p>
        </div>
      </div>

      <Button type="submit" disabled={pending || categories.length === 0}>
        {pending ? "Salvando..." : "Salvar orçamento"}
      </Button>
    </form>
  );
}
