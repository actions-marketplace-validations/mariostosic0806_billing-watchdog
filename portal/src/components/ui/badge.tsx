import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold leading-tight whitespace-nowrap tabular-nums",
  {
    variants: {
      variant: {
        neutral:
          "bg-[var(--card-2)] text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)]",
        sheet:
          "bg-[var(--card)] text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)]",
        leak: "bg-[var(--bad-soft)] text-[var(--bad)]",
        ok: "bg-[var(--good-soft)] text-[var(--good)]",
        warn: "bg-[var(--warn-soft)] text-[var(--warn)]",
        info: "bg-[var(--info-soft)] text-[var(--info)]",
        lime: "bg-[var(--lime)] text-[var(--on-lime)]",
        bay: "bg-[var(--rail)] text-[var(--on-rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]",
        night: "bg-[var(--night)] text-[var(--on-night)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
