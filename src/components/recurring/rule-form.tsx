"use client";

import { useActionState, useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";

import {
  Alert,
  Button,
  Dialog,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { saveRecurringRuleAction } from "@/server/actions/recurring";

export type RecurringAccountOption = { id: string; name: string };

export type RecurringCategoryOption = {
  id: string;
  name: string;
  kind: "INCOME" | "EXPENSE";
};

export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export type RecurringRuleFormValues = {
  id: string;
  accountId: string;
  categoryId: string | null;
  description: string;
  amountCents: number;
  kind: "INCOME" | "EXPENSE";
  frequency: RecurringFrequency;
  interval: number;
  startDate: string;
  endDate: string | null;
  autoPost: boolean;
};

const FREQUENCY_OPTIONS: { value: RecurringFrequency; label: string }[] = [
  { value: "DAILY", label: "Diária" },
  { value: "WEEKLY", label: "Semanal" },
  { value: "MONTHLY", label: "Mensal" },
  { value: "YEARLY", label: "Anual" },
];

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function todayInput(): string {
  // Data local (não UTC) para o formulário bater com o fuso do usuário.
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function RecurringForm({
  accounts,
  categories,
  rule,
  onDone,
}: {
  accounts: RecurringAccountOption[];
  categories: RecurringCategoryOption[];
  rule?: RecurringRuleFormValues;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    saveRecurringRuleAction,
    IDLE_STATE,
  );
  const [kind, setKind] = useState<"INCOME" | "EXPENSE">(
    rule?.kind ?? "EXPENSE",
  );
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    rule?.frequency ?? "MONTHLY",
  );

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  const visibleCategories = categories.filter((category) => category.kind === kind);

  const intervalHint =
    frequency === "DAILY"
      ? "1 = todo dia, 2 = a cada dois dias"
      : frequency === "WEEKLY"
        ? "1 = toda semana, 2 = a cada duas semanas"
        : frequency === "MONTHLY"
          ? "1 = todo mês, 2 = a cada dois meses"
          : "1 = todo ano, 2 = a cada dois anos";

  return (
    <form action={formAction} className="space-y-4">
      {rule ? <input type="hidden" name="id" value={rule.id} /> : null}

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="recurring-kind">Tipo</Label>
          <Select
            id="recurring-kind"
            name="kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as "INCOME" | "EXPENSE")}
          >
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recurring-amount">Valor</Label>
          <Input
            id="recurring-amount"
            name="amount"
            inputMode="decimal"
            required
            placeholder="0,00"
            defaultValue={rule ? centsToInput(rule.amountCents) : ""}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="recurring-description">Descrição</Label>
        <Input
          id="recurring-description"
          name="description"
          required
          maxLength={200}
          placeholder="Ex.: Aluguel"
          defaultValue={rule?.description ?? ""}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="recurring-account">Conta</Label>
          <Select
            id="recurring-account"
            name="accountId"
            required
            defaultValue={rule?.accountId ?? accounts[0]?.id ?? ""}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recurring-category">Categoria</Label>
          <Select
            key={kind}
            id="recurring-category"
            name="categoryId"
            defaultValue={rule?.categoryId ?? ""}
          >
            <option value="">Sem categoria</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="recurring-frequency">Frequência</Label>
          <Select
            id="recurring-frequency"
            name="frequency"
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as RecurringFrequency)
            }
          >
            {FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recurring-interval">Intervalo</Label>
          <Input
            id="recurring-interval"
            name="interval"
            type="number"
            inputMode="numeric"
            min={1}
            max={365}
            required
            defaultValue={rule?.interval ?? 1}
          />
          <p className="text-xs text-muted-foreground">{intervalHint}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="recurring-start">Início</Label>
          <Input
            id="recurring-start"
            name="startDate"
            type="date"
            defaultValue={rule?.startDate ?? todayInput()}
          />
          <p className="text-xs text-muted-foreground">
            Se ficar vazio, usamos a data de hoje.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recurring-end">Término</Label>
          <Input
            id="recurring-end"
            name="endDate"
            type="date"
            defaultValue={rule?.endDate ?? ""}
          />
          <p className="text-xs text-muted-foreground">
            Opcional. Sem término, a regra segue até você pausar ou encerrar.
          </p>
        </div>
      </div>

      <label className="flex items-start gap-2 border-2 border-dashed border-ink/40 bg-paper p-3 text-sm">
        <input
          type="checkbox"
          name="autoPost"
          defaultChecked={rule?.autoPost ?? true}
          className="mt-0.5 h-4 w-4 rounded border-border"
        />
        <span>
          Gerar lançamentos automaticamente ao abrir o app.
          <span className="block text-xs text-muted-foreground">
            Só entram ocorrências até hoje. As futuras ficam como próxima data.
          </span>
        </span>
      </label>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending || accounts.length === 0}>
          {pending ? "Salvando..." : rule ? "Salvar alterações" : "Criar regra"}
        </Button>
      </div>
    </form>
  );
}

export function NewRecurringButton({
  accounts,
  categories,
}: {
  accounts: RecurringAccountOption[];
  categories: RecurringCategoryOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        disabled={accounts.length === 0}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Nova regra
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Nova transação recorrente"
        description="Cadastre uma receita ou despesa que se repete no tempo."
        className="max-h-[90vh] overflow-y-auto"
      >
        <RecurringForm
          accounts={accounts}
          categories={categories}
          onDone={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}

export function EditRecurringButton({
  accounts,
  categories,
  rule,
}: {
  accounts: RecurringAccountOption[];
  categories: RecurringCategoryOption[];
  rule: RecurringRuleFormValues;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={`Editar ${rule.description}`}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Editar
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Editar transação recorrente"
        description="Alterar o calendário recalcula a próxima ocorrência sem duplicar lançamentos."
        className="max-h-[90vh] overflow-y-auto"
      >
        <RecurringForm
          accounts={accounts}
          categories={categories}
          rule={rule}
          onDone={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
