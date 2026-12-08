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
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DEMO_READ_ONLY_MESSAGE } from "@/lib/demo";
import {
  ENTRY_KIND_LABEL,
  formatDateBR,
  toDateInputValue,
} from "@/lib/format";
import { formatBRL } from "@/lib/money";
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
    <div className="space-y-6">
      {showDemoWarning ? (
        <Alert variant="warning" title="Conta de demonstração">
          {DEMO_READ_ONLY_MESSAGE}
        </Alert>
      ) : null}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Lançamentos</h1>
          <p className="text-sm text-muted-foreground">
            {entries.length} lançamento{entries.length === 1 ? "" : "s"} encontrado
            {entries.length === 1 ? "" : "s"}
          </p>
        </div>
        <NewEntryButton accounts={accountOptions} categories={categoryOptions} />
      </header>

      <Card>
        <CardContent className="pt-6">
          <form method="get" className="grid gap-3 md:grid-cols-6">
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

      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
        <span>
          Entradas:{" "}
          <strong className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatBRL(totalIn)}
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Saídas:{" "}
          <strong className="font-medium text-destructive">{formatBRL(totalOut)}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Resultado:{" "}
          <strong className="tabular font-medium text-foreground">
            {formatBRL(totalIn - totalOut)}
          </strong>
        </span>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead className="hidden md:table-cell">Conta</TableHead>
            <TableHead className="hidden sm:table-cell">Categoria</TableHead>
            <TableHead className="hidden lg:table-cell">Tipo</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead className="w-24 text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableEmpty
              colSpan={7}
              title="Nenhum lançamento encontrado"
              description="Ajuste os filtros ou registre um novo lançamento."
              action={
                <NewEntryButton accounts={accountOptions} categories={categoryOptions} />
              }
            />
          ) : (
            entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDateBR(entry.date)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="line-clamp-1 font-medium">{entry.description}</p>
                    {entry.status === "PLANNED" ? (
                      <Badge variant="outline">Previsto</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {entry.kind === "TRANSFER" && entry.transferAccount
                    ? transferLabel(
                        entry.account.name,
                        entry.transferAccount.name,
                      )
                    : entry.account.name}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {entry.category ? (
                    <Badge variant="secondary">
                      <span
                        className="mr-1.5 h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.category.color }}
                        aria-hidden="true"
                      />
                      {entry.category.name}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Sem categoria</span>
                  )}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Badge
                    variant={
                      entry.kind === "INCOME"
                        ? "success"
                        : entry.kind === "TRANSFER"
                          ? "outline"
                          : "destructive"
                    }
                  >
                    {ENTRY_KIND_LABEL[entry.kind]}
                  </Badge>
                </TableCell>
                <TableCell
                  className={cn(
                    "tabular whitespace-nowrap text-right font-medium",
                    entry.kind === "INCOME"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-foreground",
                  )}
                >
                  {entry.kind === "INCOME" ? "+" : entry.kind === "EXPENSE" ? "−" : ""}
                  {formatBRL(entry.amountCents)}
                </TableCell>
                <TableCell>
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
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {entries.length >= 300 ? (
        <p className="text-xs text-muted-foreground">
          Exibindo no máximo 300 lançamentos. Refine os filtros para ver outros períodos.
        </p>
      ) : null}
    </div>
  );
}
