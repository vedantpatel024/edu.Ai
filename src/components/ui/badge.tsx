import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--accent-soft-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]",
        secondary:
          "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
        success:
          "border-emerald-200 bg-[var(--success-soft)] text-emerald-800",
        warning:
          "border-amber-200 bg-[var(--warning-soft)] text-amber-800",
        destructive:
          "border-red-200 bg-[var(--danger-soft)] text-red-700",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
