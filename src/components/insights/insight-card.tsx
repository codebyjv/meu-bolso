import Link from "next/link";
import { ArrowRight, Info, TrendingUp, TriangleAlert } from "lucide-react";

import { Badge, Card, CardContent } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Insight } from "@/types";

const TONE_CONFIG: Record<
  Insight["tone"],
  {
    label: string;
    icon: typeof TriangleAlert;
    badge: "destructive" | "success" | "secondary";
    border: string;
    iconClass: string;
  }
> = {
  alert: {
    label: "Alerta",
    icon: TriangleAlert,
    badge: "destructive",
    border: "border-destructive/30",
    iconClass: "text-destructive",
  },
  positive: {
    label: "Positivo",
    icon: TrendingUp,
    badge: "success",
    border: "border-emerald-200 dark:border-emerald-900/60",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
  neutral: {
    label: "Informativo",
    icon: Info,
    badge: "secondary",
    border: "border-border",
    iconClass: "text-muted-foreground",
  },
};

export function InsightCard({ insight }: { insight: Insight }) {
  const tone = TONE_CONFIG[insight.tone];
  const Icon = tone.icon;
  const headingId = `insight-${insight.id}`;

  return (
    <article className="h-full" aria-labelledby={headingId}>
      <Card className={cn("h-full", tone.border)}>
        <CardContent className="flex h-full flex-col gap-3 pt-6">
          <div className="flex items-center gap-2">
            <Icon className={cn("h-4 w-4 shrink-0", tone.iconClass)} aria-hidden="true" />
            <Badge variant={tone.badge}>{tone.label}</Badge>
            {typeof insight.metricCents === "number" ? (
              <span className="tabular ml-auto text-sm font-semibold">
                {formatBRL(insight.metricCents)}
              </span>
            ) : null}
          </div>

          <h3 id={headingId} className="text-base font-semibold leading-snug">
            {insight.title}
          </h3>
          <p className="flex-1 text-sm text-muted-foreground">{insight.detail}</p>

          {insight.href ? (
            <Link
              href={insight.href}
              aria-label={`Ver detalhes de ${insight.title}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Ver detalhes
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </CardContent>
      </Card>
    </article>
  );
}
