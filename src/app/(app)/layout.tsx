import { AppShell } from "@/components/app-shell";
import { Alert } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";

export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const demo = isDemoUser(user.email);

  return (
    <AppShell user={user}>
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
