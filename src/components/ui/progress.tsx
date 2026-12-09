import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  tone?: "default" | "warning" | "danger";
}

const toneClasses: Record<NonNullable<ProgressProps["tone"]>, string> = {
  default: "bg-ink",
  warning: "bg-accent",
  danger: "bg-stamp-red",
};

export function Progress({
  value = 0,
  tone = "default",
  className,
  ...props
}: ProgressProps) {
  // Garante que o valor fique entre 0 e 100
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "relative h-3 w-full overflow-hidden border-2 border-ink bg-paper-raised",
        className,
      )}
      {...props}
    >
      <div
        className={cn("h-full transition-all duration-300", toneClasses[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
