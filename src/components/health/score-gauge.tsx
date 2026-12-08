import { HEALTH_BAND_LABEL, type HealthBand } from "@/lib/health";
import { cn } from "@/lib/utils";

export const HEALTH_BAND_STROKE: Record<HealthBand, string> = {
  critical: "#dc2626",
  warning: "#d97706",
  healthy: "#059669",
  excellent: "#0d9488",
};

export const HEALTH_BAND_TEXT: Record<HealthBand, string> = {
  critical: "text-red-600 dark:text-red-400",
  warning: "text-amber-600 dark:text-amber-400",
  healthy: "text-emerald-600 dark:text-emerald-400",
  excellent: "text-teal-600 dark:text-teal-400",
};

export const HEALTH_BAND_BAR: Record<HealthBand, string> = {
  critical: "bg-red-500",
  warning: "bg-amber-500",
  healthy: "bg-emerald-500",
  excellent: "bg-teal-500",
};

export const HEALTH_BAND_BADGE: Record<HealthBand, string> = {
  critical:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
  warning:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  healthy:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  excellent:
    "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300",
};

interface ScoreGaugeProps {
  /** Nota de 0 a 100. Use null quando não há dados suficientes. */
  score: number | null;
  band: HealthBand;
  className?: string;
}

export function ScoreGauge({ score, band, className }: ScoreGaugeProps) {
  const available = score !== null;
  const clamped = score === null ? 0 : Math.min(100, Math.max(0, score));

  const size = 200;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  const description = available
    ? `Nota de saúde financeira: ${clamped} de 100, faixa ${HEALTH_BAND_LABEL[band]}`
    : "Nota de saúde financeira indisponível por falta de dados";

  return (
    <div
      role="img"
      aria-label={description}
      className={cn("relative h-[200px] w-[200px]", className)}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        {available ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={HEALTH_BAND_STROKE[band]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </svg>

      <div
        className="absolute inset-0 flex flex-col items-center justify-center gap-1"
        aria-hidden="true"
      >
        <span
          className={cn(
            "tabular text-5xl font-semibold tracking-tight",
            available ? HEALTH_BAND_TEXT[band] : "text-muted-foreground",
          )}
        >
          {available ? clamped : "s/d"}
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {available ? "de 100 pontos" : "nota indisponível"}
        </span>
      </div>
    </div>
  );
}
