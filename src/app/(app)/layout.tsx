import { AppShell } from "@/components/app-shell";
import { Alert } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";
import { ensureRecurringEntries } from "@/server/recurring";
import { listCategories } from "@/server/queries";

export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const demo = isDemoUser(user.email);

  // Gera as ocorrências vencidas ao abrir o app. Falhas aqui nunca podem
  // derrubar a navegação: a tela continua funcionando sem a geração.
  if (!demo) {
    try {
      await ensureRecurringEntries(user.id);
    } catch (error) {
      console.error("Falha ao gerar lançamentos recorrentes", error);
    }
  }

  const categories = await listCategories(user.id);
  const keypadCategories = categories.map((category) => ({
    id: category.id,
    name: category.name,
    kind: category.kind,
  }));

  return (
    <AppShell user={user} categories={keypadCategories}>
      <div className="space-y-6">
        {demo ? (
          <Alert variant="info" title="Conta de demonstração">
            Você está na conta de demonstração. Os dados são somente leitura; crie uma
            conta para testar à vontade.
          </Alert>
        ) : null}
        {children}
      </div>
    </AppShell>
  );
}
