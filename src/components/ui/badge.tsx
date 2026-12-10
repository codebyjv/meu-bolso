import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "default" | "secondary" | "success" | "destructive" | "outline";

const variantClasses: Record<BadgeVariant, string> = {
  default: "border-ink bg-ink text-paper",
  secondary: "border-ink/40 bg-paper-raised text-ink",
  success: "border-stamp-green bg-stamp-green/10 text-stamp-green",
  destructive: "border-stamp-red bg-stamp-red/10 text-stamp-red",
  outline: "border-ink/60 bg-transparent text-ink",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center border-2 px-1.5 py-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-[0.1em] transition-colors",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
