import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "buy" | "sell";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center border px-1.5 py-0.5 text-[11px] font-normal tabular-nums",
        variant === "default" && "border-border text-muted-foreground",
        variant === "secondary" && "border-border bg-muted text-muted-foreground",
        variant === "outline" && "border-border text-muted-foreground",
        variant === "buy" && "border-transparent text-buy",
        variant === "sell" && "border-transparent text-sell",
        className
      )}
      {...props}
    />
  );
}

export { Badge };
