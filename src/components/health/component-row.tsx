import { Progress } from "@/components/ui";
import type { HealthComponent } from "@/types";

function formatPoints(points: number): string {
  return Number.isInteger(points)
    ? String(points)
    : points.toFixed(1).replace(".", ",");
}

function tone(score: number): "default" | "warning" | "danger" {
  if (score >= 0.7) return "default";
  if (score >= 0.4) return "warning";
  return "danger";
}

export function ComponentRow({ component }: { component: HealthComponent }) {
  const percentage = Math.round(component.score * 100);
  const points = formatPoints(component.points);

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <h3 className="text-sm font-medium">{component.label}</h3>
          <span className="text-xs text-muted-foreground">
            peso {component.weight}
          </span>
        </div>
        <p className="tabular text-sm">
          <span className="font-semibold">{points}</span>
          <span className="text-muted-foreground">
            {" "}
            de {component.weight} pontos
          </span>
        </p>
      </div>

      <Progress
        value={percentage}
        tone={tone(component.score)}
        className="mt-2"
        aria-label={`${component.label}: ${points} de ${component.weight} pontos`}
      />

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {component.detail}
      </p>
    </li>
  );
}
