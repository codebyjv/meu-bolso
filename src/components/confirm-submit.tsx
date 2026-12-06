"use client";

import { Button } from "@/components/ui";

export function ConfirmSubmitButton({
  message,
  children,
  variant = "ghost",
  size = "sm",
  className,
  disabled,
  "aria-label": ariaLabel,
}: {
  message: string;
  children: React.ReactNode;
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "icon";
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </Button>
  );
}
