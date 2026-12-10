import Link from "next/link";
import { Download, Landmark, Tags, Wand2 } from "lucide-react";

import { AccountForm } from "@/components/settings/account-form";
import { CategoryForm } from "@/components/settings/category-form";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { RuleForm } from "@/components/settings/rule-form";
import { ConfirmSubmitButton } from "@/components/confirm-submit";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { ACCOUNT_TYPE_LABEL } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import { archiveAccountAction } from "@/server/actions/accounts";
import { deleteCategoryAction } from "@/server/actions/categories";
import { deleteRuleAction } from "@/server/actions/rules";
import { listAccounts, listCategories, listRules } from "@/server/queries";

export const metadata = { title: "Ajustes" };
export const dynamic = "force-dynamic";

const SECTIONS = [
  { href: "#contas", label: "Contas" },
  { href: "#categorias", label: "Categorias" },
  { href: "#regras", label: "Regras" },
  { href: "#dados", label: "Dados" },
  { href: "#conta", label: "Conta" },
];

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const showDemoWarning = params.aviso === "demo";
  const [accounts, categories, rules] = await Promise.all([
    listAccounts(user.id),
    listCategories(user.id),
    listRules(user.id),
  ]);

  const expenseCategories = categories.filter(
    (category) => category.kind === "EXPENSE",
  );
  const incomeCategories = categories.filter((category) => category.kind === "INCOME");

  return (
    <div className="space-y-8">
      {showDemoWarning ? (
        <Alert variant="warning" title="Conta de demonstração">
          {DEMO_READ_ONLY_MESSAGE}
        </Alert>
      ) : null}
      <header className="space-y-3 border-b-2 border-ink pb-4">
        <div>
          <p className="ui-label text-ink/55">Sistema / Preferências</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Ajustes
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            Contas, categorias, regras de categorização e exportação dos dados.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Atalhos de ajustes">
          {SECTIONS.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className={buttonVariants("outline", "sm")}
            >
              {section.label}
            </a>
          ))}
        </nav>
      </header>

      <section id="contas" className="scroll-mt-20 space-y-4">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Contas</h2>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Adicionar conta</CardTitle>
            <CardDescription>
              Contas corrente, cartão e dinheiro aparecem nos lançamentos e no saldo.
              Caixinhas aparecem em Finanças.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AccountForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suas contas</CardTitle>
            <CardDescription>
              Arquivar uma conta mantém o histórico, mas ela deixa de aparecer nos
              formulários.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accounts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma conta ativa.</p>
            ) : (
              <ul className="divide-y divide-border">
                {accounts.map((account) => (
                  <li
                    key={account.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{account.name}</span>
                      <Badge variant="secondary">
                        {ACCOUNT_TYPE_LABEL[account.type] ?? account.type}
                      </Badge>
                      {account.reserve ? (
                        <Badge variant="success">Reserva</Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular text-sm text-muted-foreground">
                        {account.type === "SAVINGS"
                          ? account.goalCents
                            ? `Meta ${formatBRL(account.goalCents)}`
                            : "Sem meta"
                          : `Inicial ${formatBRL(account.initialBalanceCents)}`}
                      </span>
                      <form action={archiveAccountAction}>
                        <input type="hidden" name="id" value={account.id} />
                        <ConfirmSubmitButton
                          message={`Arquivar a conta "${account.name}"?`}
                          disabled={accounts.length <= 1}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          Arquivar
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <section id="categorias" className="scroll-mt-20 space-y-4">
        <div className="flex items-center gap-2">
          <Tags className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Categorias</h2>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Adicionar categoria</CardTitle>
            <CardDescription>
              Categorias de despesa aparecem no orçamento; as de receita, nos
              lançamentos de entrada.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryForm />
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { title: "Despesas", items: expenseCategories },
            { title: "Receitas", items: incomeCategories },
          ].map((group) => (
            <Card key={group.title}>
              <CardHeader>
                <CardTitle>{group.title}</CardTitle>
                <CardDescription>{group.items.length} categorias</CardDescription>
              </CardHeader>
              <CardContent>
                {group.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma categoria.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {group.items.map((category) => (
                      <li
                        key={category.id}
                        className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 border border-ink"
                            style={{ backgroundColor: category.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-sm">{category.name}</span>
                        </span>
                        <form action={deleteCategoryAction}>
                          <input type="hidden" name="id" value={category.id} />
                          <ConfirmSubmitButton
                            message={`Excluir a categoria "${category.name}"? Os lançamentos ficam sem categoria e as regras dela são removidas.`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            Excluir
                          </ConfirmSubmitButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="regras" className="scroll-mt-20 space-y-4">
        <div className="flex items-center gap-2">
          <Wand2 className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Regras de categorização</h2>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Nova regra</CardTitle>
            <CardDescription>
              Na importação, a regra sugere a categoria quando a descrição contém o
              padrão (sem diferenciar maiúsculas ou acentos).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RuleForm categories={categories} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Regras ativas</CardTitle>
            <CardDescription>{rules.length} regras cadastradas</CardDescription>
          </CardHeader>
          <CardContent>
            {rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma regra cadastrada.</p>
            ) : (
              <ul className="divide-y divide-border">
                {rules.map((rule) => (
                  <li
                    key={rule.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <code className="truncate border border-ink/20 bg-muted px-1.5 py-0.5 text-xs">
                        {rule.pattern}
                      </code>
                      <span className="text-muted-foreground" aria-hidden="true">
                        →
                      </span>
                      <Badge variant="secondary">{rule.category.name}</Badge>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        prioridade {rule.priority}
                      </span>
                    </div>
                    <form action={deleteRuleAction}>
                      <input type="hidden" name="id" value={rule.id} />
                      <ConfirmSubmitButton
                        message={`Excluir a regra "${rule.pattern}"?`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        Excluir
                      </ConfirmSubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <section id="dados" className="scroll-mt-20 space-y-4">
        <h2 className="text-lg font-semibold">Dados</h2>
        <Card>
          <CardHeader>
            <CardTitle>Exportar lançamentos</CardTitle>
            <CardDescription>
              Baixe um CSV com todos os lançamentos (até 5.000) para abrir no Excel,
              Google Sheets ou fazer backup.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/api/export" className={buttonVariants("outline", "md")}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar CSV
            </Link>
          </CardContent>
        </Card>
      </section>

      <section id="conta" className="scroll-mt-20 space-y-4">
        <h2 className="text-lg font-semibold">Conta</h2>
        <Card>
          <CardHeader>
            <CardTitle>Excluir conta</CardTitle>
            <CardDescription>
              Esta ação remove permanentemente sua conta e todos os dados associados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isDemoUser(user.email) ? (
              <Alert variant="warning">{DEMO_READ_ONLY_MESSAGE}</Alert>
            ) : (
              <DeleteAccountForm />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
