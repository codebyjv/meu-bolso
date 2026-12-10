import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  default:
    "border-2 border-ink bg-ink text-paper shadow-hard-sm hover:-translate-y-px hover:shadow-hard active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
  secondary:
    "border-2 border-ink bg-accent text-ink shadow-hard-sm hover:-translate-y-px hover:shadow-hard active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
  outline:
    "border-2 border-ink bg-paper-raised text-ink shadow-hard-sm hover:-translate-y-px hover:shadow-hard hover:bg-paper active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
  ghost:
    "border-2 border-transparent bg-transparent text-ink hover:border-ink hover:bg-paper-raised",
  destructive:
    "border-2 border-ink bg-stamp-red text-white shadow-hard-sm hover:-translate-y-px hover:shadow-hard active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-11 px-3 text-[0.65rem] sm:h-8 sm:px-2.5 sm:text-[0.625rem]",
  md: "h-11 px-3.5 text-[0.68rem] sm:h-10 sm:text-[0.65rem]",
  icon: "h-11 w-11 sm:h-9 sm:w-9",
};

export function buttonVariants(
  variant: ButtonVariant = "default",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-mono font-bold uppercase tracking-[0.08em] transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonVariants(variant, size, className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
