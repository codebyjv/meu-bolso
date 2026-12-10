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
    accent: string;
    iconClass: string;
  }
> = {
  alert: {
    label: "Alerta",
    icon: TriangleAlert,
    badge: "destructive",
    accent: "shadow-[4px_4px_0_var(--stamp-red)]",
    iconClass: "text-stamp-red",
  },
  positive: {
    label: "Positivo",
    icon: TrendingUp,
    badge: "success",
    accent: "shadow-[4px_4px_0_var(--stamp-green)]",
    iconClass: "text-stamp-green",
  },
  neutral: {
    label: "Informativo",
    icon: Info,
    badge: "secondary",
    accent: "shadow-hard",
    iconClass: "text-ink/55",
  },
};

export function InsightCard({ insight }: { insight: Insight }) {
  const tone = TONE_CONFIG[insight.tone];
  const Icon = tone.icon;
  const headingId = `insight-${insight.id}`;

  return (
    <article className="h-full" aria-labelledby={headingId}>
      <Card className={cn("h-full", tone.accent)}>
        <CardContent className="flex h-full flex-col gap-2.5 pt-4">
          <div className="flex items-center gap-2">
            <span className="border-2 border-ink bg-paper p-1">
              <Icon className={cn("h-3.5 w-3.5 shrink-0", tone.iconClass)} aria-hidden="true" />
            </span>
            <Badge variant={tone.badge}>{tone.label}</Badge>
            {typeof insight.metricCents === "number" ? (
              <span className="tabular ml-auto font-mono text-xs font-bold">
                {formatBRL(insight.metricCents)}
              </span>
            ) : null}
          </div>

          <h3 id={headingId} className="text-sm font-bold leading-snug">
            {insight.title}
          </h3>
          <p className="flex-1 text-xs leading-relaxed text-ink/60">{insight.detail}</p>

          {insight.href ? (
            <Link
              href={insight.href}
              aria-label={`Ver detalhes de ${insight.title}`}
              className="inline-flex min-h-11 items-center gap-1 py-2 font-mono text-[0.625rem] font-bold uppercase tracking-wider text-ink underline decoration-2 underline-offset-2"
            >
              Ver detalhes
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </CardContent>
      </Card>
    </article>
  );
}
