"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileUp, Loader2, Upload } from "lucide-react";

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@/components/ui";
import { formatDateBR } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { commitImportAction, previewImportAction } from "@/server/actions/import";
import type { ImportPreviewPayload } from "@/server/import-types";

type AccountOption = { id: string; name: string };
type CategoryOption = { id: string; name: string; kind: "INCOME" | "EXPENSE" };

export function ImportWizard({
  accounts,
  categories,
  defaultAccountId,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
  defaultAccountId: string;
}) {
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [preview, setPreview] = useState<ImportPreviewPayload | null>(null);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imported, setImported] = useState<number | null>(null);

  const selectedIndexes = useMemo(
    () => Object.entries(selected).filter(([, value]) => value).map(([key]) => Number(key)),
    [selected],
  );

  const allSelected =
    preview !== null &&
    preview.rows.length > 0 &&
    selectedIndexes.length === preview.rows.length;

  async function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    setImported(null);

    try {
      const result = await previewImportAction(formData);
      if (result.error || !result.preview) {
        setError(result.error ?? "Não foi possível ler o arquivo.");
        return;
      }

      setPreview(result.preview);
      const initial: Record<number, boolean> = {};
      result.preview.rows.forEach((row, index) => {
        initial[index] = !row.duplicate;
      });
      setSelected(initial);
      setOverrides({});
    } catch {
      setError("Falha inesperada ao ler o arquivo. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCommit() {
    if (!preview || selectedIndexes.length === 0) {
      setError("Selecione ao menos uma transação para importar.");
      return;
    }

    setImporting(true);
    setError(null);

    const rows = preview.rows
      .map((row, index) => ({ row, index }))
      .filter(({ index }) => selected[index])
      .map(({ row, index }) => ({
        date: row.date,
        amountCents: row.amountCents,
        description: row.description,
        externalId: row.externalId,
        categoryId: overrides[index] ?? row.categoryId,
      }));

    try {
      const result = await commitImportAction({ accountId, rows });
      if (result.error) {
        setError(result.error);
        return;
      }
      setImported(result.imported ?? 0);
      setPreview(null);
      setSelected({});
    } catch {
      setError("Falha inesperada ao importar. Tente novamente.");
    } finally {
      setImporting(false);
    }
  }

  function reset() {
    setPreview(null);
    setSelected({});
    setOverrides({});
    setError(null);
    setImported(null);
  }

  if (imported !== null) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 text-stamp-green"
              aria-hidden="true"
            />
            <CardTitle>Importação concluída</CardTitle>
          </div>
          <CardDescription>
            {imported} transaç{imported === 1 ? "ão" : "ões"} importada
            {imported === 1 ? "" : "s"} para a conta selecionada.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/entries" className={buttonVariants("default", "md")}>
            Ver lançamentos
          </Link>
          <Link href="/dashboard" className={buttonVariants("outline", "md")}>
            Ir para o dashboard
          </Link>
          <Button variant="ghost" onClick={reset}>
            Importar outro arquivo
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!preview) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Enviar extrato</CardTitle>
          <CardDescription>
            Aceita arquivos OFX (a maioria dos bancos brasileiros) ou CSV com
            colunas de data, valor e descrição.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePreview} className="space-y-4">
            {error ? (
              <Alert variant="destructive" title="Arquivo não processado">
                {error}
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="import-file">Arquivo OFX ou CSV</Label>
              <Input
                id="import-file"
                name="file"
                type="file"
                accept=".ofx,.qfx,.csv,.txt"
                required
                className="cursor-pointer file:mr-3 file:border-2 file:border-ink file:bg-paper file:px-3 file:py-1 file:font-mono file:text-xs file:font-bold file:uppercase file:tracking-wider"
              />
              <p className="text-xs text-muted-foreground">
                Tamanho máximo de 5 MB. Nada é salvo antes da confirmação.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="import-account">Conta de destino</Label>
              <Select
                id="import-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileUp className="h-4 w-4" aria-hidden="true" />
              )}
              {loading ? "Analisando..." : "Analisar arquivo"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <Alert variant="destructive" title="Não foi possível importar">
          {error}
        </Alert>
      ) : null}

      {preview.errors.length > 0 ? (
        <Alert variant="warning" title="Avisos na leitura do arquivo">
          <ul className="list-disc space-y-1 pl-4">
            {preview.errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="gap-2">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Pré-visualização</CardTitle>
              <CardDescription>
                {preview.fileName} · {preview.rows.length} transações
                {preview.skipped > 0 ? ` · ${preview.skipped} linhas ignoradas` : ""}
              </CardDescription>
            </div>
            <div className="flex gap-2 text-sm">
              <Badge variant="success">Entradas {formatBRL(preview.totalInCents)}</Badge>
              <Badge variant="destructive">
                Saídas {formatBRL(preview.totalOutCents)}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 px-0 sm:px-0">
          <div className="max-h-[480px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Selecionar todas as transações"
                      checked={allSelected}
                      onChange={(event) => {
                        const next: Record<number, boolean> = {};
                        preview.rows.forEach((_, index) => {
                          next[index] = event.target.checked;
                        });
                        setSelected(next);
                      }}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
                    />
                  </TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="hidden md:table-cell">Categoria</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.rows.map((row, index) => (
                  <TableRow
                    key={`${row.date}-${index}`}
                    className={cn(!selected[index] && "opacity-50")}
                  >
                    <TableCell>
                      <input
                        type="checkbox"
                        aria-label={`Incluir ${row.description}`}
                        checked={Boolean(selected[index])}
                        onChange={(event) =>
                          setSelected((current) => ({
                            ...current,
                            [index]: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateBR(row.date)}
                    </TableCell>
                    <TableCell>
                      <p className="line-clamp-1">{row.description}</p>
                      {row.duplicate ? (
                        <Badge variant="outline" className="mt-1">
                          Já importado
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Select
                        aria-label={`Categoria de ${row.description}`}
                        value={overrides[index] ?? row.categoryId ?? ""}
                        onChange={(event) =>
                          setOverrides((current) => ({
                            ...current,
                            [index]: event.target.value,
                          }))
                        }
                        className="h-8 min-w-40 text-xs"
                      >
                        <option value="">Sem categoria</option>
                        {categories
                          .filter((category) =>
                            row.amountCents > 0
                              ? category.kind === "INCOME"
                              : category.kind === "EXPENSE",
                          )
                          .map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                      </Select>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "tabular whitespace-nowrap text-right font-medium",
                        row.amountCents > 0
                          ? "text-stamp-green"
                          : "text-foreground",
                      )}
                    >
                      {row.amountCents > 0 ? "+" : "−"}
                      {formatBRL(Math.abs(row.amountCents))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col-reverse items-stretch gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-muted-foreground">
              {selectedIndexes.length} de {preview.rows.length} selecionadas
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button variant="outline" onClick={reset} disabled={importing}>
                Voltar
              </Button>
              <Button onClick={handleCommit} disabled={importing}>
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                {importing ? "Importando..." : "Confirmar importação"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
