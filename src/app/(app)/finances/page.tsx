import Link from "next/link";
import { PiggyBank, ShieldCheck } from "lucide-react";

import { PotCard } from "@/components/finances/pot-card";
import { PotForm } from "@/components/finances/pot-form";
import { StatCard } from "@/components/stat-card";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { DEMO_READ_ONLY_MESSAGE, isDemoUser } from "@/lib/demo";
import { formatDateBR } from "@/lib/format";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getFinances } from "@/server/finances";

export const metadata = { title: "Finanças" };
export const dynamic = "force-dynamic";

export default async function FinancesPage() {
  const user = await requireUser();
  const data = await getFinances(user.id);

  const reservePots = data.pots.filter((pot) => pot.reserve).length;
  const reserveShare =
    data.totalSavedCents > 0
      ? Math.round((data.totalReserveCents / data.totalSavedCents) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {isDemoUser(user.email) ? (
        <Alert variant="warning" title="Conta de demonstração">
          {DEMO_READ_ONLY_MESSAGE}
        </Alert>
      ) : null}

      <header className="flex flex-col gap-3 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">Reserva / Caixinhas</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Finanças
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            Caixinhas para separar objetivos e a reserva de emergência.
          </p>
        </div>
        <Link href="/entries?tipo=TRANSFER" className={buttonVariants("outline", "md")}>
          Ver transferências
        </Link>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total guardado"
          valueCents={data.totalSavedCents}
          icon={PiggyBank}
          tone="positive"
          hint={`${data.pots.length} caixinha${data.pots.length === 1 ? "" : "s"} ativa${data.pots.length === 1 ? "" : "s"}`}
        />
        <StatCard
          title="Reserva de emergência"
          valueCents={data.totalReserveCents}
          icon={ShieldCheck}
          hint={
            reservePots === 0
              ? "Nenhuma caixinha marcada como reserva"
              : `${reservePots} caixinha${reservePots === 1 ? "" : "s"} · ${reserveShare}% do total guardado`
          }
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <PiggyBank className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle>Nova caixinha</CardTitle>
            </div>
            <CardDescription>
              A caixinha começa zerada. Depois use Guardar para transferir dinheiro
              de uma conta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PotForm />
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Suas caixinhas</h2>
            <span className="text-sm text-muted-foreground">
              {data.pots.length} ativa{data.pots.length === 1 ? "" : "s"}
            </span>
          </div>

          {data.pots.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <PiggyBank
                  className="h-7 w-7 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">Nenhuma caixinha ainda</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Crie uma caixinha ao lado para separar dinheiro por objetivo.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {data.pots.map((pot) => (
                <PotCard key={pot.id} pot={pot} sources={data.sources} />
              ))}
            </div>
          )}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Movimentações recentes</CardTitle>
          <CardDescription>
            Últimas entradas e saídas das caixinhas
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Caixinha</TableHead>
                <TableHead className="hidden sm:table-cell">Movimento</TableHead>
                <TableHead className="hidden md:table-cell">Conta</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.movements.length === 0 ? (
                <TableEmpty
                  colSpan={5}
                  title="Nenhuma movimentação ainda"
                  description="Use Guardar em uma caixinha para começar o histórico."
                />
              ) : (
                data.movements.map((movement) => {
                  const entrada = movement.direction === "in";
                  return (
                    <TableRow key={movement.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateBR(movement.date)}
                      </TableCell>
                      <TableCell>
                        <p className="line-clamp-1 font-medium">
                          {movement.potName}
                        </p>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge variant={entrada ? "success" : "outline"}>
                          {entrada ? "Guardar" : "Resgatar"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {movement.counterpartName ?? "Fora do app"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "tabular whitespace-nowrap text-right font-medium",
                          entrada && "text-stamp-green",
                        )}
                      >
                        {entrada ? "+" : "−"}
                        {formatBRL(movement.amountCents)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
