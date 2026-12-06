import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";

import { ImportWizard } from "@/components/import/import-wizard";
import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listAccounts, listCategories } from "@/server/queries";

export const metadata = { title: "Importar extrato" };
export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const user = await requireUser();
  const [accounts, categories] = await Promise.all([
    listAccounts(user.id),
    listCategories(user.id),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Importar extrato</h1>
        <p className="text-sm text-muted-foreground">
          Envie o OFX ou CSV do banco, revise as transações e confirme. Transações
          repetidas são ignoradas automaticamente.
        </p>
      </header>

      {accounts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Você precisa de uma conta primeiro</CardTitle>
            <CardDescription>
              Crie uma conta em Ajustes para poder importar lançamentos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/settings" className={buttonVariants("default", "md")}>
              Ir para Ajustes
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ImportWizard
          accounts={accounts.map((account) => ({
            id: account.id,
            name: account.name,
          }))}
          categories={categories.map((category) => ({
            id: category.id,
            name: category.name,
            kind: category.kind,
          }))}
          defaultAccountId={accounts[0].id}
        />
      )}

      <Alert variant="info" title="Como funciona a categorização">
        <p>
          As regras de Ajustes são aplicadas na pré-visualização: se a descrição
          contém o padrão, a categoria é sugerida. Você pode trocar a categoria de
          cada linha antes de confirmar.
        </p>
      </Alert>

      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <p>
          CSV aceito: primeira linha com cabeçalho contendo data, valor e descrição
          (ou histórico). Separador <code>;</code> ou <code>,</code>, datas em
          dd/mm/aaaa ou aaaa-mm-dd. Valores como <code>1.234,56</code> ou{" "}
          <code>1234.56</code>.
        </p>
      </div>
    </div>
  );
}
