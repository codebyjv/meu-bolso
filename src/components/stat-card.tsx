import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  title,
  valueCents,
  icon: Icon,
  hint,
  tone = "default",
}: {
  title: string;
  valueCents: number;
  icon: LucideIcon;
  hint?: React.ReactNode;
  tone?: "default" | "positive" | "negative";
}) {
  return (
    <div className="border-2 border-ink bg-paper-raised p-4 shadow-hard-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="ui-label text-ink/60">{title}</p>
        <span className="border-2 border-ink bg-paper p-1.5 text-ink">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <p
        className={cn(
          "tabular mt-3 text-2xl font-bold leading-none tracking-tight",
          tone === "positive" && "text-stamp-green",
          tone === "negative" && "text-stamp-red",
        )}
      >
        {formatBRL(valueCents)}
      </p>
      {hint ? (
        <p className="mt-2 font-mono text-[0.65rem] leading-relaxed text-ink/55">{hint}</p>
      ) : null}
    </div>
  );
}
