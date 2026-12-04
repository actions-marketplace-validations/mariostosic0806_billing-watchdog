import { ShieldAlert, ShieldCheck, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatUsdCents } from "@/lib/kernel";

export type BreakerPhase = "ARMED" | "TRIPPED" | "QUARANTINED";

interface CircuitBreakerBadgeProps {
  state: BreakerPhase;
  frozenCount: number;
  thresholdCents: number;
  compact?: boolean;
  className?: string;
}

export function CircuitBreakerBadge({
  state,
  frozenCount,
  thresholdCents,
  compact = false,
  className,
}: CircuitBreakerBadgeProps) {
  const isTripped = state === "TRIPPED";
  const isQuarantined = state === "QUARANTINED" && frozenCount > 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold leading-tight tabular-nums transition-colors whitespace-nowrap",
        isQuarantined
          ? "bg-[var(--warn-soft)] text-[var(--warn)]"
          : isTripped
            ? "bg-[var(--bad-soft)] text-[var(--bad)]"
            : "bg-[var(--good-soft)] text-[var(--good)]",
        className
      )}
    >
      {isQuarantined ? (
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      ) : isTripped ? (
        <Activity className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      ) : (
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      )}
      <span>
        {isQuarantined
          ? compact
            ? `Quarantined (${frozenCount})`
            : `Quarantined · ${frozenCount} frozen >= ${formatUsdCents(thresholdCents)}`
          : isTripped
            ? "Breaker tripped"
            : "Armed · $0.00 leaked"}
      </span>
    </span>
  );
}
