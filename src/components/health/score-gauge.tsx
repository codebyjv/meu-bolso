import { HEALTH_BAND_LABEL, type HealthBand } from "@/lib/health";
import { cn } from "@/lib/utils";

export const HEALTH_BAND_STROKE: Record<HealthBand, string> = {
  critical: "#b3261e",
  warning: "#e0a800",
  healthy: "#1f6b4f",
  excellent: "#1f4c8c",
};

export const HEALTH_BAND_TEXT: Record<HealthBand, string> = {
  critical: "text-stamp-red",
  warning: "text-[#8a6400]",
  healthy: "text-stamp-green",
  excellent: "text-stamp-blue",
};

export const HEALTH_BAND_BAR: Record<HealthBand, string> = {
  critical: "bg-stamp-red",
  warning: "bg-stamp-yellow",
  healthy: "bg-stamp-green",
  excellent: "bg-stamp-blue",
};

export const HEALTH_BAND_BADGE: Record<HealthBand, string> = {
  critical: "border-ink bg-paper-raised text-stamp-red",
  warning: "border-ink bg-paper-raised text-[#8a6400]",
  healthy: "border-ink bg-paper-raised text-stamp-green",
  excellent: "border-ink bg-paper-raised text-stamp-blue",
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
