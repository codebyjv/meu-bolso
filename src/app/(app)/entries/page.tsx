import Link from "next/link";
import { Search, Trash2 } from "lucide-react";

import { ConfirmSubmitButton } from "@/components/confirm-submit";
import {
  EditEntryButton,
  NewEntryButton,
  type CategoryOption,
} from "@/components/entries/entry-dialog";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DEMO_READ_ONLY_MESSAGE } from "@/lib/demo";
import { ENTRY_KIND_LABEL, formatDateBR, toDateInputValue } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import { groupStampColor } from "@/lib/spending-groups";
import { transferLabel } from "@/lib/transfers";
import { cn } from "@/lib/utils";
import { deleteEntryAction } from "@/server/actions/entries";
import {
  listAccounts,
  listCategories,
  listEntries,
  type EntryFilters,
} from "@/server/queries";

export const metadata = { title: "Lançamentos" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EntriesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  };
  const showDemoWarning = read("aviso") === "demo";

  const kindParam = read("tipo");
  const filters: EntryFilters = {
    q: read("q"),
    kind:
      kindParam === "INCOME" || kindParam === "EXPENSE" || kindParam === "TRANSFER"
        ? kindParam
        : undefined,
    categoryId: read("categoria"),
    accountId: read("conta"),
    from: read("de") && /^\d{4}-\d{2}-\d{2}$/.test(read("de")!) ? read("de") : undefined,
    to: read("ate") && /^\d{4}-\d{2}-\d{2}$/.test(read("ate")!) ? read("ate") : undefined,
  };

  const [accounts, categories, entries] = await Promise.all([
    listAccounts(user.id),
    listCategories(user.id),
    listEntries(user.id, filters),
  ]);

  const categoryOptions: CategoryOption[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    kind: category.kind,
  }));
  const accountOptions = accounts.map((account) => ({
    id: account.id,
    name: account.name,
  }));

  const totalIn = entries
    .filter((entry) => entry.kind === "INCOME")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const totalOut = entries
    .filter((entry) => entry.kind === "EXPENSE")
    .reduce((sum, entry) => sum + entry.amountCents, 0);

  return (
    <div className="space-y-5">
      {showDemoWarning ? (
        <Alert variant="warning" title="Conta de demonstração">
          {DEMO_READ_ONLY_MESSAGE}
        </Alert>
      ) : null}

      <header className="flex flex-col gap-4 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">Extrato / Bobina contínua</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Lançamentos
          </h1>
          <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-wider text-ink/55">
            {entries.length} lançamento{entries.length === 1 ? "" : "s"} encontrado
            {entries.length === 1 ? "" : "s"}
          </p>
        </div>
        <NewEntryButton accounts={accountOptions} categories={categoryOptions} />
      </header>

      <Card>
        <CardContent className="pt-5">
          <form method="get" className="grid grid-cols-1 gap-3 md:grid-cols-6">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="filtro-q">Buscar</Label>
              <Input
                id="filtro-q"
                name="q"
                placeholder="Descrição"
                defaultValue={filters.q ?? ""}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filtro-tipo">Tipo</Label>
              <Select id="filtro-tipo" name="tipo" defaultValue={filters.kind ?? ""}>
                <option value="">Todos</option>
                <option value="INCOME">Receitas</option>
                <option value="EXPENSE">Despesas</option>
                <option value="TRANSFER">Transferências</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filtro-categoria">Categoria</Label>
              <Select
                id="filtro-categoria"
                name="categoria"
                defaultValue={filters.categoryId ?? ""}
              >
                <option value="">Todas</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filtro-conta">Conta</Label>
              <Select id="filtro-conta" name="conta" defaultValue={filters.accountId ?? ""}>
                <option value="">Todas</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="filtro-de">De</Label>
              <Input
                id="filtro-de"
                name="de"
                type="date"
                defaultValue={filters.from ?? ""}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="filtro-ate">Até</Label>
              <Input
                id="filtro-ate"
                name="ate"
                type="date"
                defaultValue={filters.to ?? ""}
              />
            </div>

            <div className="flex items-end gap-2 md:col-span-2">
              <button type="submit" className={buttonVariants("default", "md")}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Filtrar
              </button>
              <Link href="/entries" className={buttonVariants("ghost", "md")}>
                Limpar
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="border-2 border-ink bg-paper-raised p-2.5 shadow-hard-sm">
          <p className="ui-label text-ink/50">Entradas</p>
          <p className="tabular mt-1 text-sm font-bold text-stamp-green">
            {formatBRL(totalIn)}
          </p>
        </div>
        <div className="border-2 border-ink bg-paper-raised p-2.5 shadow-hard-sm">
          <p className="ui-label text-ink/50">Saídas</p>
          <p className="tabular mt-1 text-sm font-bold text-stamp-red">
            {formatBRL(totalOut)}
          </p>
        </div>
        <div className="border-2 border-ink bg-ink p-2.5 text-paper shadow-hard-accent">
          <p className="ui-label text-paper/55">Resultado</p>
          <p className="tabular mt-1 text-sm font-bold text-accent">
            {formatBRL(totalIn - totalOut)}
          </p>
        </div>
      </div>

      <section aria-label="Extrato carimbado" className="receipt mx-auto max-w-4xl">
        <div className="receipt-teeth" aria-hidden="true" />
        <div className="px-4 pb-4 pt-4 sm:px-6">
          <div className="text-center">
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.32em] text-ink/50">
              Meu Bolso / Extrato
            </p>
            <h2 className="mt-1 text-lg font-bold uppercase tracking-[0.14em]">
              Comprovante de lançamentos
            </h2>
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/45">
              {entries.length} registro{entries.length === 1 ? "" : "s"} / somente leitura
            </p>
          </div>

          <div className="my-4 dashed-rule" />

          <div className="mb-2 flex items-center justify-between font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/45">
            <span>Data / descrição</span>
            <span>Valor</span>
          </div>

          {entries.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <span className="stamp stamp-red">[VAZIO]</span>
              <p className="text-sm font-semibold">Nenhum lançamento encontrado</p>
              <p className="max-w-xs text-sm text-ink/55">
                Ajuste os filtros ou registre um novo lançamento.
              </p>
              <NewEntryButton accounts={accountOptions} categories={categoryOptions} />
            </div>
          ) : (
            <ul>
              {entries.map((entry) => (
                <li key={entry.id} className="ledger-row py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[0.65rem] text-ink/50">
                          {formatDateBR(entry.date)}
                        </span>
                        <p className="min-w-0 truncate text-sm font-semibold">
                          {entry.description}
                        </p>
                        {entry.status === "PLANNED" ? (
                          <Badge variant="outline">Previsto</Badge>
                        ) : null}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {entry.category ? (
                          <span
                            className="stamp stamp-tilt"
                            style={{ color: groupStampColor(entry.category.name, entry.kind) }}
                          >
                            [{entry.category.name}]
                          </span>
                        ) : (
                          <span className="stamp stamp-tilt text-ink/45">[SEM CATEGORIA]</span>
                        )}
                        <span
                          className={cn(
                            "stamp stamp-tilt-right",
                            entry.kind === "INCOME"
                              ? "stamp-green"
                              : entry.kind === "TRANSFER"
                                ? "stamp-blue"
                                : "stamp-red",
                          )}
                        >
                          [{ENTRY_KIND_LABEL[entry.kind]}]
                        </span>
                        <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink/40">
                          {entry.kind === "TRANSFER" && entry.transferAccount
                            ? transferLabel(
                                entry.account.name,
                                entry.transferAccount.name,
                              )
                            : entry.account.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={cn(
                          "tabular whitespace-nowrap font-mono text-sm font-bold",
                          entry.kind === "INCOME"
                            ? "text-stamp-green"
                            : entry.kind === "TRANSFER"
                              ? "text-stamp-blue"
                              : "text-ink",
                        )}
                      >
                        {entry.kind === "INCOME" ? "+" : entry.kind === "EXPENSE" ? "-" : ""}
                        {formatBRL(entry.amountCents)}
                      </span>
                      <div className="flex justify-end gap-1">
                        <EditEntryButton
                          accounts={accountOptions}
                          categories={categoryOptions}
                          entry={{
                            id: entry.id,
                            accountId: entry.accountId,
                            transferAccountId: entry.transferAccountId,
                            categoryId: entry.categoryId,
                            kind: entry.kind,
                            amountCents: entry.amountCents,
                            date: toDateInputValue(entry.date),
                            description: entry.description,
                          }}
                        />
                        <form action={deleteEntryAction}>
                          <input type="hidden" name="id" value={entry.id} />
                          <ConfirmSubmitButton
                            message={`Excluir "${entry.description}"? Essa ação não pode ser desfeita.`}
                            size="icon"
                            variant="ghost"
                            aria-label={`Excluir ${entry.description}`}
                            className="h-11 w-11 text-ink/45 hover:text-stamp-red sm:h-8 sm:w-8"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="my-4 dashed-rule" />

          <div className="flex items-center justify-between">
            <span className="stamp stamp-green stamp-tilt">[PAGO // OK]</span>
            <span className="font-mono text-[0.625rem] uppercase tracking-[0.15em] text-ink/50">
              {entries.length} itens
            </span>
          </div>

          <div className="barcode mt-4" aria-hidden="true" />
          <p className="mt-1 text-center font-mono text-[0.625rem] tracking-[0.2em] text-ink/45">
            MB-EXTRATO / {String(entries.length).padStart(4, "0")}
          </p>
        </div>
        <div className="receipt-teeth rotate-180" aria-hidden="true" />
      </section>

      {entries.length >= 300 ? (
        <p className="text-center font-mono text-[0.625rem] uppercase tracking-wider text-ink/45">
          Exibindo no máximo 300 lançamentos. Refine os filtros para ver outros períodos.
        </p>
      ) : null}
    </div>
  );
}
