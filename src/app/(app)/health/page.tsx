import { ComponentRow } from "@/components/health/component-row";
import {
  HEALTH_BAND_BADGE,
  HEALTH_BAND_BAR,
  ScoreGauge,
} from "@/components/health/score-gauge";
import { MonthSwitcher } from "@/components/month-switcher";
import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import {
  HEALTH_BAND_DESCRIPTION,
  HEALTH_BAND_LABEL,
  HEALTH_BAND_ORDER,
  HEALTH_BAND_RANGE,
  HEALTH_WEIGHT_TOTAL,
  healthBand,
  type HealthBand,
} from "@/lib/health";
import { cn } from "@/lib/utils";
import { currentMonth, monthLabel } from "@/server/queries";
import {
  getHealthOverview,
  type HealthHistoryPoint,
} from "@/server/health";

export const metadata = { title: "Saúde financeira" };
export const dynamic = "force-dynamic";

function isMonth(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function HistoryChart({
  history,
  selected,
}: {
  history: HealthHistoryPoint[];
  selected: string;
}) {
  return (
    <div
      role="list"
      aria-label="Evolução da nota de saúde financeira nos últimos 6 meses"
      className="flex items-end gap-2"
    >
      {history.map((point) => {
        const isSelected = point.month === selected;
        const band = point.score === null ? null : healthBand(point.score);
        const description =
          point.score === null || band === null
            ? "nota indisponível por falta de dados"
            : `nota ${point.score} de 100, faixa ${HEALTH_BAND_LABEL[band]}`;

        return (
          <div
            key={point.month}
            role="listitem"
            aria-label={`${monthLabel(point.month)}: ${description}`}
            className="flex min-w-0 flex-1 flex-col items-center gap-1"
          >
            <span
              className={cn(
                "tabular text-xs",
                isSelected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {point.score === null ? "s/d" : point.score}
            </span>

            <div
              className={cn(
                "flex h-32 w-full items-end justify-center border-2 border-ink bg-paper-raised px-1 pt-1",
                isSelected && "ring-2 ring-ink/50",
              )}
              aria-hidden="true"
            >
              {point.score === null || band === null ? (
                <div className="h-1.5 w-full bg-muted-foreground/25" />
              ) : (
                <div
                  className={cn("w-full", HEALTH_BAND_BAR[band])}
                  style={{ height: `${Math.max(4, point.score)}%` }}
                />
              )}
            </div>

            <span
              className={cn(
                "text-[11px] capitalize",
                isSelected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {point.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function BandLegend({ currentBand }: { currentBand: HealthBand | null }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Faixas da nota">
      {HEALTH_BAND_ORDER.map((band) => {
        const isCurrent = band === currentBand;
        return (
          <li
            key={band}
            className={cn(
              "border-2 px-3 py-2 text-xs leading-relaxed",
              isCurrent
                ? HEALTH_BAND_BADGE[band]
                : "border-ink/25 text-muted-foreground",
            )}
          >
            <span className="font-semibold">{HEALTH_BAND_LABEL[band]}</span>
            <span className="tabular"> ({HEALTH_BAND_RANGE[band]} pontos)</span>
            {isCurrent ? (
              <span className="font-medium"> · faixa do mês</span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default async function HealthPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const requested = typeof params.mes === "string" ? params.mes : undefined;
  const month = isMonth(requested) ? requested : currentMonth();

  const overview = await getHealthOverview(user.id, month);
  const { score, metrics, history } = overview;
  const insufficient = score.insufficientData;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b-2 border-ink pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ui-label text-ink/55">
            Diagnóstico / {monthLabel(month)}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Saúde financeira
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            Nota de 0 a 100 de{" "}
            <span className="capitalize">{monthLabel(month)}</span>, calculada
            somente com lançamentos confirmados.
          </p>
        </div>
        <MonthSwitcher month={month} basePath="/health" />
      </header>

      {insufficient ? (
        <Alert variant="warning" title="Nota indisponível neste mês">
          <div className="space-y-2">
            {metrics.monthsWithEntries < 2 ? (
              <p>
                Precisamos de pelo menos 2 meses com receita ou despesa
                confirmada para calcular a nota com honestidade. Importe ou
                registre mais um mês e volte aqui.
              </p>
            ) : null}
            {metrics.incomeCents <= 0 ? (
              <p>
                O mês selecionado não tem receita confirmada. Sem receita, a
                taxa de poupança e o peso das despesas não podem ser medidos.
              </p>
            ) : null}
            <p className="text-xs opacity-80">
              A nota combina reserva de emergência (25 pontos), taxa de poupança
              (25), despesas fixas sobre a renda (20), despesa sobre receita
              (15), regularidade dos gastos (10) e evolução do patrimônio (5).
            </p>
          </div>
        </Alert>
      ) : null}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Nota do mês</CardTitle>
            <CardDescription className="capitalize">
              {monthLabel(month)}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <ScoreGauge
              score={insufficient ? null : score.score}
              band={score.band}
            />

            {insufficient ? (
              <p className="text-center text-sm text-muted-foreground">
                Sem nota para este mês. O que falta está explicado acima.
              </p>
            ) : (
              <div className="space-y-3 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center border-2 px-2 py-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wider",
                      HEALTH_BAND_BADGE[score.band],
                    )}
                  >
                    Faixa {HEALTH_BAND_LABEL[score.band]}
                  </span>
                  <span className="tabular text-xs text-muted-foreground">
                    {HEALTH_BAND_RANGE[score.band]} pontos
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {HEALTH_BAND_DESCRIPTION[score.band]}
                </p>
                <p className="text-xs text-muted-foreground">
                  A nota é a soma de 6 componentes que totalizam{" "}
                  {HEALTH_WEIGHT_TOTAL} pontos. Cada um está explicado logo
                  abaixo.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Evolução da nota</CardTitle>
            <CardDescription>
              Cada mês é recalculado a partir dos lançamentos dos 6 meses
              anteriores a ele. Meses com dados insuficientes aparecem como s/d.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <HistoryChart history={history} selected={month} />
            <BandLegend
              currentBand={insufficient ? null : score.band}
            />
          </CardContent>
        </Card>
      </section>

      {!insufficient ? (
        <Card>
          <CardHeader>
            <CardTitle>De onde vem a nota</CardTitle>
            <CardDescription>
              Cada componente vale de 0 ao seu peso. A soma fecha em{" "}
              {HEALTH_WEIGHT_TOTAL} pontos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {score.components.map((component) => (
                <ComponentRow key={component.key} component={component} />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
