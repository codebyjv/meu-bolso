import Link from "next/link";
import { Sparkles } from "lucide-react";

import { InsightCard } from "@/components/insights/insight-card";
import { MonthSwitcher } from "@/components/month-switcher";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getInsights } from "@/server/insights";
import { currentMonth, monthLabel } from "@/server/queries";

export const metadata = { title: "Insights" };
export const dynamic = "force-dynamic";

function isMonth(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const requested = typeof params.mes === "string" ? params.mes : undefined;
  const month = isMonth(requested) ? requested : currentMonth();

  const insights = await getInsights(user.id, month);
  const visible = insights.slice(0, 8);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">
            Leitura / {monthLabel(month)}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Insights
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            O que chama atenção em{" "}
            <span className="capitalize">{monthLabel(month)}</span>
          </p>
        </div>
        <MonthSwitcher month={month} basePath="/insights" />
      </header>

      {visible.length === 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle>Ainda não há insights suficientes</CardTitle>
            </div>
            <CardDescription>
              Os insights aparecem quando você tem pelo menos alguns meses de
              histórico de despesas. Importe extratos antigos ou continue
              registrando seus lançamentos para liberar as comparações.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link href="/import" className={buttonVariants("default", "md")}>
              Importar extrato
            </Link>
            <Link href="/entries" className={buttonVariants("outline", "md")}>
              Ver lançamentos
            </Link>
          </CardContent>
        </Card>
      ) : (
        <section aria-label="Insights do mês" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {visible.length} insight{visible.length === 1 ? "" : "s"} do mês,{" "}
            {visible.length === 1 ? "ordenado" : "ordenados"} por impacto.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visible.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
