import { useMemo, useState } from "react";
import { RotateCcw, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { type EdgeFilterKey, type OscilloscopeTick, formatUsdCents } from "@/lib/kernel";

interface BurstOscilloscopeProps {
  ticks: OscilloscopeTick[];
  playheadIndex: number; // 0..49
  isPlaying: boolean;
  speedMode: "1x" | "instant";
  activeFilter: EdgeFilterKey;
  thresholdCents: number;
  planCredits: number;
  onSelectPhase: (phase: EdgeFilterKey) => void;
  onReplay: () => void;
  onToggleSpeed: (mode: "1x" | "instant") => void;
}

const PHASE_SEGMENTS: Array<{
  key: Exclude<EdgeFilterKey, "ALL">;
  label: string;
  countLabel: string;
}> = [
  { key: "BURST", label: "Parallel burst & echo", countLabel: "20 events" },
  { key: "OOO", label: "Out-of-order cancel", countLabel: "10 events" },
  { key: "MULTI", label: "Manual, multi & 404", countLabel: "12 events" },
  { key: "STREAM", label: "Clawback & LLM hold", countLabel: "8 events" },
];

interface CapsuleBucket {
  bucketIdx: number;
  startIndex: number;
  endIndex: number;
  phase: Exclude<EdgeFilterKey, "ALL">;
  phaseLabel: string;
  tLabel: string;
  reached: boolean;
  isCurrentPlayhead: boolean;
  naiveDeltaCents: number;
  hasTrip: boolean;
  topFillPct: number;
  bottomFillPct: number;
  watchdogAction: string;
}

const ACTION_LABELS: Record<string, string> = {
  GRANTED_ONCE: "Granted once (locked)",
  DUPLICATE_IGNORED: "Duplicate retry blocked",
  STALE_IGNORED: "Out-of-order event ignored",
  MANUAL_PRESERVED: "Manual grant preserved",
  BUCKETS_CONSERVED: "Multi-bucket ledger conserved",
  DELETED_ENTITY_SKIPPED: "Deleted Stripe entity skipped",
  CLAWBACK_CLAMPED: "Overdraft clamped safely",
  FLOOR_CLAMPED: "$0.01 floor guard applied",
  PREFLIGHT_HOLD: "Pre-flight stream hold locked",
  RELEASED_HOLD: "Pre-flight hold settled",
  BREAKER_TRIPPED: "Circuit breaker tripped",
  ACCOUNT_QUARANTINED: "Account quarantined",
};

function formatWatchdogAction(raw: string | undefined): string {
  if (!raw) return "Conserved";
  if (ACTION_LABELS[raw]) return ACTION_LABELS[raw];
  if (/^[A-Z0-9_]+$/.test(raw)) {
    const words = raw.toLowerCase().split("_").filter(Boolean);
    return words.length > 0 ? words[0][0].toUpperCase() + words[0].slice(1) + " " + words.slice(1).join(" ") : raw;
  }
  return raw;
}

export function BurstOscilloscope({
  ticks,
  playheadIndex,
  isPlaying,
  speedMode,
  activeFilter,
  thresholdCents,
  planCredits,
  onSelectPhase,
  onReplay,
  onToggleSpeed,
}: BurstOscilloscopeProps) {
  const [inspectedBucket, setInspectedBucket] = useState<number | null>(null);

  const buckets = useMemo<CapsuleBucket[]>(() => {
    const out: CapsuleBucket[] = [];
    for (let i = 0; i < ticks.length; i += 2) {
      const a = ticks[i];
      const b = ticks[i + 1] ?? a;
      if (!a || !b) continue;
      const reached = a.index <= playheadIndex;
      const isCurrentPlayhead = playheadIndex >= a.index && playheadIndex <= b.index;
      const naiveDeltaCents = (a.naiveCentsDelta ?? 0) + (b.naiveCentsDelta ?? 0);
      const hasTrip = Boolean(a.isTripPoint || b.isTripPoint);
      const isInitialGrant = a.index === 0;

      // Option 06 stacked capsule geometry: bottom = protected ledger (--data-2), top = blocked burst exposure (--data)
      const bottomFillPct = !reached ? 12 : isInitialGrant ? 34 : hasTrip ? 42 : 24;
      const topFillPct = !reached
        ? 0
        : hasTrip
          ? 48
          : naiveDeltaCents > 0
            ? Math.min(44, 24 + Math.round((naiveDeltaCents / 9800) * 18))
            : 14;

      out.push({
        bucketIdx: i / 2,
        startIndex: a.index,
        endIndex: b.index,
        phase: b.phase,
        phaseLabel: a.phaseLabel,
        tLabel: `${a.tLabel}–${b.tLabel}`,
        reached,
        isCurrentPlayhead,
        naiveDeltaCents,
        hasTrip,
        topFillPct,
        bottomFillPct,
        watchdogAction: b.watchdogAction,
      });
    }
    return out;
  }, [playheadIndex, ticks]);

  const activeBucket =
    inspectedBucket !== null
      ? buckets[inspectedBucket]
      : buckets[Math.min(Math.floor(playheadIndex / 2), Math.max(buckets.length - 1, 0))];

  return (
    <div className="space-y-3.5">
      {/* Chart Sub-Bar: Fixed Option 06 Legend (FIX-01) + Live Tick Readout + Speed Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="dv-legend" aria-label="Chart series legend">
            <span className="inline-flex items-center gap-1.5">
              <span className="dv-legend-swatch" data-series="1" aria-hidden="true" />
              <span>Blocked burst exposure</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="dv-legend-swatch" data-series="2" aria-hidden="true" />
              <span>Protected ledger ({planCredits.toLocaleString("en-US")} cr)</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Replay speed"
            className="inline-flex items-center rounded-full bg-[var(--card-2)] p-1 shadow-[inset_0_0_0_1px_var(--line)]"
          >
            <button
              type="button"
              onClick={() => onToggleSpeed("1x")}
              aria-pressed={speedMode === "1x"}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                speedMode === "1x"
                  ? "bg-[var(--card)] text-[var(--ink)] shadow-[var(--shadow-card)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              1x sweep
            </button>
            <button
              type="button"
              onClick={() => onToggleSpeed("instant")}
              aria-pressed={speedMode === "instant"}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                speedMode === "instant"
                  ? "bg-[var(--card)] text-[var(--ink)] shadow-[var(--shadow-card)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              Instant
            </button>
          </div>

          <button
            type="button"
            onClick={onReplay}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--card-2)] px-3.5 text-[12.5px] font-semibold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors duration-[150ms] hover:bg-[var(--solid-2)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Live Hover/Scrubber Telemetry Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[var(--card-2)]/75 px-3.5 py-2 text-[12.5px] shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-full shrink-0",
              isPlaying ? "bg-[var(--warn)]" : "bg-[var(--good)]"
            )}
          />
          <span className="font-mono text-[12px] font-semibold text-[var(--ink)] tabular-nums">
            Events {(activeBucket?.startIndex ?? 48) + 1}–{(activeBucket?.endIndex ?? 49) + 1}/50
          </span>
          <span className="text-[var(--muted)]">·</span>
          <span className="font-semibold text-[var(--ink-2)] truncate">
            {activeBucket?.phaseLabel ?? "Storm complete"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11.5px] tabular-nums">
          <span className="text-[var(--bad)] font-semibold">
            Naive:{" "}
            {activeBucket && activeBucket.naiveDeltaCents > 0
              ? `+${formatUsdCents(activeBucket.naiveDeltaCents)}`
              : "$0.00"}
          </span>
          <span className="text-[var(--good)] font-semibold">
            Watchdog: {formatWatchdogAction(activeBucket?.watchdogAction)}
          </span>
        </div>
      </div>

      {/* Signature Option 06 Stacked Capsule Plot */}
      <div className="relative rounded-[18px] bg-[var(--card-2)]/45 px-3 sm:px-4 pt-6 pb-3 shadow-[inset_0_0_0_1px_var(--line)]">
        {/* Dashed Circuit-Breaker Allowance Threshold Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 right-3 sm:left-4 sm:right-4 top-[42%] z-10 border-t-[1.5px] border-dashed border-[var(--bad)]/75"
        >
          <span className="absolute -top-3 right-0 rounded-full bg-[var(--card)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--bad)] shadow-[inset_0_0_0_1px_var(--line-2)] tabular-nums">
            Breaker threshold · {formatUsdCents(thresholdCents)}
          </span>
        </div>

        {/* Desktop 25-Track Stacked Capsules (Hover/Click Scrubber) */}
        <div
          className="relative grid grid-cols-25 gap-1 sm:gap-1.5 items-end h-[180px] select-none"
          onMouseLeave={() => setInspectedBucket(null)}
        >
          {buckets.map((b) => {
            const isSelectedPhase = activeFilter === b.phase;
            const isInspected = inspectedBucket === b.bucketIdx;
            return (
              <div
                key={b.bucketIdx}
                onMouseEnter={() => setInspectedBucket(b.bucketIdx)}
                onClick={() => onSelectPhase(b.phase)}
                role="presentation"
                className={cn(
                  "group relative flex h-full flex-col justify-end rounded-full p-[2px] transition-colors duration-[150ms] cursor-pointer",
                  b.hasTrip && b.reached
                    ? "border-[2px] border-[var(--lime)] bg-[var(--lime)]/12"
                    : isSelectedPhase || isInspected
                      ? "border-[1.5px] border-dashed border-[var(--ink-2)]/60 bg-[var(--card)]/70"
                      : "border-[1.5px] border-dashed border-[var(--line-2)]"
                )}
              >
                {b.hasTrip && b.reached && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-5 left-1/2 -translate-x-1/2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--rail)] text-[var(--lime)]"
                  >
                    <Zap className="h-2.5 w-2.5 fill-current" strokeWidth={1.8} />
                  </span>
                )}

                <div className="flex h-full w-full flex-col justify-end gap-[3px]">
                  {/* Top Series 1: Blocked Burst Exposure (--data) */}
                  {b.topFillPct > 0 && (
                    <span
                      className="relative w-full rounded-full bg-[var(--data)] transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{ height: `${b.topFillPct}%` }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-1/2 top-1.5 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[var(--card)] opacity-85"
                      />
                    </span>
                  )}

                  {/* Bottom Series 2: Protected Ledger Baseline (--data-2) */}
                  <span
                    className={cn(
                      "relative w-full rounded-full transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                      b.reached ? "bg-[var(--data-2)]" : "bg-[var(--solid-2)]"
                    )}
                    style={{ height: `${b.bottomFillPct}%` }}
                  >
                    {b.reached && (
                      <span
                        aria-hidden="true"
                        className="absolute left-1/2 top-1.5 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[var(--on-lime)] opacity-80"
                      />
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Axis Event Ticks (11px --fs-2xs restricted strictly to chart axis ticks) */}
        <div className="mt-2 flex items-center justify-between px-1 font-mono text-[11px] font-semibold text-[var(--muted)] tabular-nums">
          <span>E1</span>
          <span>E10</span>
          <span className="rounded-full bg-[var(--rail)] px-2 py-0.5 text-[var(--lime)]">
            E25 · Trip
          </span>
          <span>E40</span>
          <span>E50</span>
        </div>

        {/* Coarse-Pointer Accessible Scrubber Slider (FIX-06: zero <44px bar taps required on mobile) */}
        <div className="mt-2.5 flex items-center gap-3 sm:hidden">
          <label
            htmlFor="mobile-storm-scrubber"
            className="text-[12px] font-semibold text-[var(--muted)] whitespace-nowrap"
          >
            Inspect event
          </label>
          <input
            id="mobile-storm-scrubber"
            type="range"
            min={0}
            max={Math.max(buckets.length - 1, 0)}
            value={inspectedBucket ?? Math.min(Math.floor(playheadIndex / 2), Math.max(buckets.length - 1, 0))}
            onChange={(e) => setInspectedBucket(parseInt(e.target.value, 10))}
            className="h-11 flex-1 accent-[var(--accent)] cursor-pointer"
          />
        </div>
      </div>

      {/* Interactive Phase Filter Pills (>= 44px coarse target floor) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {PHASE_SEGMENTS.map((seg) => {
          const active = activeFilter === seg.key;
          return (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectPhase(active ? "ALL" : seg.key)}
              aria-pressed={active}
              className={cn(
                "flex min-h-[44px] items-center justify-between gap-2 rounded-[14px] px-3.5 py-2 text-left text-[12.5px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                active
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "bg-[var(--card-2)] text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)] hover:bg-[var(--solid-2)] hover:text-[var(--ink)]"
              )}
            >
              <span className="leading-snug">{seg.label}</span>
              <span
                className={cn(
                  "font-mono text-[11px] shrink-0 tabular-nums",
                  active ? "text-[var(--accent-ink)]/80" : "text-[var(--muted)]"
                )}
              >
                {seg.countLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
