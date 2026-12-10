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
import { toDateInputValue } from "@/lib/format";
import { IDLE_STATE } from "@/server/action-state";
import { saveEntryAction } from "@/server/actions/entries";

export type AccountOption = { id: string; name: string };
export type CategoryOption = {
  id: string;
  name: string;
  kind: "INCOME" | "EXPENSE";
};

export type EntryFormValues = {
  id: string;
  accountId: string;
  transferAccountId: string | null;
  categoryId: string | null;
  kind: "INCOME" | "EXPENSE" | "TRANSFER";
  amountCents: number;
  date: string;
  description: string;
};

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

function EntryForm({
  accounts,
  categories,
  entry,
  onDone,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
  entry?: EntryFormValues;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveEntryAction, IDLE_STATE);
  const [kind, setKind] = useState<EntryFormValues["kind"]>(
    entry?.kind ?? "EXPENSE",
  );
  const [accountId, setAccountId] = useState(
    entry?.accountId ?? accounts[0]?.id ?? "",
  );
  const [transferAccountId, setTransferAccountId] = useState(
    entry?.transferAccountId ?? "",
  );

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  const visibleCategories =
    kind === "TRANSFER" ? [] : categories.filter((item) => item.kind === kind);

  return (
    <form action={formAction} className="space-y-4">
      {entry ? <input type="hidden" name="id" value={entry.id} /> : null}

      {state.status === "error" ? (
        <Alert variant="destructive" title="Não foi possível salvar">
          {state.message}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="entry-kind">Tipo</Label>
          <Select
            id="entry-kind"
            name="kind"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as EntryFormValues["kind"])
            }
          >
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
            <option value="TRANSFER">Transferência</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="entry-date">Data</Label>
          <Input
            id="entry-date"
            name="date"
            type="date"
            required
            defaultValue={entry ? toDateInputValue(entry.date) : todayInput()}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="entry-description">Descrição</Label>
        <Input
          id="entry-description"
          name="description"
          required
          maxLength={200}
          placeholder="Ex.: Mercado Extra"
          defaultValue={entry?.description ?? ""}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="entry-amount">Valor</Label>
          <Input
            id="entry-amount"
            name="amount"
            inputMode="decimal"
            required
            placeholder="0,00"
            defaultValue={entry ? centsToInput(entry.amountCents) : ""}
          />
          <p className="text-xs text-muted-foreground">
            Use vírgula para centavos: 1.234,56
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="entry-account">Conta</Label>
          <Select
            id="entry-account"
            name="accountId"
            required
            value={accountId}
            onChange={(event) => {
              const nextAccountId = event.target.value;
              setAccountId(nextAccountId);
              if (transferAccountId === nextAccountId) setTransferAccountId("");
            }}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {kind === "TRANSFER" ? (
        <div className="space-y-2">
          <Label htmlFor="entry-transfer-account">Conta de destino</Label>
          <Select
            id="entry-transfer-account"
            name="transferAccountId"
            value={transferAccountId}
            onChange={(event) => setTransferAccountId(event.target.value)}
          >
            <option value="">Fora do app</option>
            {accounts
              .filter((account) => account.id !== accountId)
              .map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
          </Select>
          <p className="text-xs text-muted-foreground">
            Opcional. Sem destino, a transferência conta apenas como saída da conta
            de origem.
          </p>
        </div>
      ) : null}

      {kind !== "TRANSFER" ? (
        <div className="space-y-2">
          <Label htmlFor="entry-category">Categoria</Label>
          <Select
            id="entry-category"
            name="categoryId"
            defaultValue={entry?.categoryId ?? ""}
          >
            <option value="">Sem categoria</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
      ) : (
        <p className="border-2 border-dashed border-ink/40 bg-paper p-3 text-xs text-ink/60">
          Transferências não entram nas somas de receita/despesa do dashboard.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : entry ? "Salvar alterações" : "Adicionar"}
        </Button>
      </div>
    </form>
  );
}

export function NewEntryButton({
  accounts,
  categories,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} disabled={accounts.length === 0}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Novo lançamento
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Novo lançamento"
        description="Registre uma receita, despesa ou transferência."
      >
        <EntryForm
          accounts={accounts}
          categories={categories}
          onDone={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}

export function EditEntryButton({
  accounts,
  categories,
  entry,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
  entry: EntryFormValues;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={`Editar ${entry.description}`}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Editar lançamento"
        description="Altere os dados e salve para atualizar o dashboard."
      >
        <EntryForm
          accounts={accounts}
          categories={categories}
          entry={entry}
          onDone={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
