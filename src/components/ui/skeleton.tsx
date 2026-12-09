import * as React from "react";
import { cn } from "@/lib/utils";

export type SkeletonProps = React.HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn("animate-pulse border-2 border-ink/20 bg-muted", className)}
      aria-hidden="true"
      {...props}
    />
  );
}
