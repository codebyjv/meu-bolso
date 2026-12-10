"use client";

import { useActionState } from "react";

import { Alert, Button, Input, Label, Select } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveRuleAction } from "@/server/actions/rules";

export function RuleForm({
  categories,
}: {
  categories: { id: string; name: string; kind: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveRuleAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success" title="Regra criada">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2 sm:col-span-1">
          <Label htmlFor="rule-pattern">Se a descrição contém</Label>
          <Input
            id="rule-pattern"
            name="pattern"
            required
            maxLength={80}
            placeholder="Ex.: padaria"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="rule-category">Categorizar como</Label>
          <Select
            id="rule-category"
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
          <Label htmlFor="rule-priority">Prioridade</Label>
          <Input
            id="rule-priority"
            name="priority"
            type="number"
            min={0}
            max={100}
            defaultValue={5}
          />
          <p className="text-xs text-muted-foreground">
            Maior prioridade vence quando duas regras batem.
          </p>
        </div>
      </div>

      <Button type="submit" disabled={pending || categories.length === 0}>
        {pending ? "Salvando..." : "Adicionar regra"}
      </Button>
    </form>
  );
}
