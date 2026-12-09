import * as React from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "destructive";

const variantClasses: Record<AlertVariant, string> = {
  info: "border-ink bg-paper-raised text-ink",
  success: "border-stamp-green bg-stamp-green/10 text-stamp-green",
  warning: "border-ink bg-accent/25 text-ink",
  destructive: "border-stamp-red bg-stamp-red/10 text-stamp-red",
};

const icons: Record<AlertVariant, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  destructive: AlertCircle,
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

export function Alert({
  className,
  variant = "info",
  title,
  children,
  ...props
}: AlertProps) {
  const Icon = icons[variant];
  return (
    <div
      role="alert"
      className={cn(
        "relative flex w-full gap-3 border-2 p-3 text-sm shadow-hard-sm",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? (
          <h5 className="mb-1 font-mono text-[0.65rem] font-bold uppercase tracking-[0.12em]">
            {title}
          </h5>
        ) : null}
        {children ? <div className="text-sm leading-relaxed [&_p]:leading-relaxed">{children}</div> : null}
      </div>
    </div>
  );
}
