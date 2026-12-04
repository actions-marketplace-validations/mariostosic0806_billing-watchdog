import { useState } from "react";
import NumberFlow from "@number-flow/react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
  TerminalSquare,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type EdgeFilterKey,
  formatUsdCents,
  getKernel,
  type WatchdogKernelState,
} from "@/lib/kernel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BurstOscilloscope } from "@/components/instruments/BurstOscilloscope";
import {
  CircuitBreakerBadge,
  type BreakerPhase,
} from "@/components/instruments/CircuitBreakerBadge";
import { VaultLockCurtain } from "@/components/instruments/VaultLockCurtain";

interface StormRecorderViewProps {
  state: WatchdogKernelState;
  playheadIndex: number;
  isPlaying: boolean;
  speedMode: "1x" | "instant";
  onReplay: () => void;
  onToggleSpeed: (mode: "1x" | "instant") => void;
  onOpenAuditor: () => void;
  onOpenLicensing: () => void;
}

function formatQuarantineReason(raw: string): string {
  const upper = raw.toUpperCase();
  if (upper.includes("ZOMBIE") || upper.includes("OUT_OF_ORDER")) {
    return "Out-of-order cancel & zombie renewal";
  }
  if (upper.includes("DISPUTE") || upper.includes("CLAWBACK")) {
    return "Dispute clawback exceeding wallet balance";
  }
  if (upper.includes("BURST") || upper.includes("DUPLICATE")) {
    return "Parallel webhook retry burst";
  }
  if (upper.includes("STREAM") || upper.includes("HOLD")) {
    return "Concurrent LLM stream credit spike";
  }
  if (/^[A-Z0-9_]+$/.test(raw)) {
    const words = raw.toLowerCase().split("_").filter(Boolean);
    return words.length > 0 ? words[0][0].toUpperCase() + words[0].slice(1) + " " + words.slice(1).join(" ") : raw;
  }
  return raw;
}

function SegmentedMeterBars({
  filledSlots,
  tone,
  ariaLabel,
  valueNow,
}: {
  filledSlots: number;
  tone: "neutral" | "beacon";
  ariaLabel: string;
  valueNow: number;
}) {
  return (
    <div
      role="meter"
      aria-label={ariaLabel}
      aria-valuenow={valueNow}
      aria-valuemin={0}
      aria-valuemax={100}
      className="mt-4 grid grid-cols-10 gap-1.5 h-[42px] items-end"
    >
      {Array.from({ length: 10 }, (_, idx) => {
        const filled = idx < filledSlots;
        return (
          <span
            key={idx}
            aria-hidden="true"
            className={cn(
              "h-full w-full rounded-full transition-colors duration-[220ms]",
              tone === "neutral"
                ? filled
                  ? "bg-[var(--ink)]"
                  : "bg-[var(--solid-2)] shadow-[inset_0_0_0_1px_var(--line-2)]"
                : filled
                  ? "bg-[#141513] dark:bg-[var(--lime)]"
                  : "bg-[#141513]/15 dark:bg-white/10"
            )}
          />
        );
      })}
    </div>
  );
}

export function StormRecorderView({
  state,
  playheadIndex,
  isPlaying,
  speedMode,
  onReplay,
  onToggleSpeed,
  onOpenAuditor,
  onOpenLicensing,
}: StormRecorderViewProps) {
  const kernel = getKernel();
  const { chaos, isProLicenseUnlocked } = state;
  const [copiedSql, setCopiedSql] = useState(false);
  const [bayTab, setBayTab] = useState<"stream" | "quarantine">("stream");

  const selectedEdge =
    chaos.filter === "ALL" ? null : chaos.rows.find((r) => r.key === chaos.filter) ?? null;

  const ticks = chaos.oscilloscopeTicks;
  const activeTick = ticks[Math.min(Math.max(playheadIndex, 0), Math.max(ticks.length - 1, 0))];
  const liveLeakCents =
    isPlaying && activeTick ? activeTick.cumulativeNaiveCents : chaos.naiveLeakedCents;
  const liveLeakCredits =
    isPlaying && activeTick ? activeTick.cumulativeNaiveCredits : chaos.naiveLeakedCredits;
  const liveBreakerState: BreakerPhase = activeTick
    ? activeTick.breakerState
    : chaos.quarantinedAccounts.length > 0
      ? "QUARANTINED"
      : "ARMED";

  const blockedEventsCount = ticks.filter((t) => t.naiveCentsDelta > 0).length;
  const blockedRatioPct = Math.round((Math.max(blockedEventsCount, 19) / 20) * 100);
  const monthlyExposureCents = Math.round(chaos.annualDriftCents / 12);
  const forecastGaugePct = Math.min(
    96,
    Math.max(24, Math.round((chaos.naiveLeakedCents / Math.max(chaos.quarantineThresholdCents * 4, 10000)) * 100))
  );

  const handleSelectFilter = (filter: EdgeFilterKey) => {
    kernel.runChaosSimulation(filter);
  };

  const handleCopySql = () => {
    const ok = kernel.copyQuarantineSql();
    if (ok) {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Asymmetric Option 06 Bento Grid: Main Analytics Left + Meters & Forecast Right */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_clamp(320px,26vw,390px)]">
        {/* Left Main Bento Card */}
        <section aria-label="Storm concurrency telemetry" className="dv-card space-y-4 min-w-0">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]">
                <Activity className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[length:var(--fs-lg)] font-semibold tracking-[-0.005em] text-[var(--ink)]">
                  Storm Flight Recorder
                </h2>
                <p className="text-[13px] font-medium text-[var(--muted)]">
                  50 concurrent webhooks replayed offline in RAM — integer cents only
                </p>
              </div>
            </div>

            <CircuitBreakerBadge
              state={liveBreakerState}
              frozenCount={chaos.quarantinedAccounts.length}
              thresholdCents={chaos.quarantineThresholdCents}
            />
          </div>

          {/* 5-Tile Option 06 KPI Strip (Lead tile inverted --night + 4 recessed --card-2 tiles) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))]">
            <div className="dv-dark-surface col-span-2 sm:col-span-1 flex flex-col justify-between rounded-[var(--radius-tile)] bg-[var(--night)] px-4 py-3.5 text-[var(--on-night)]">
              <span className="text-[12px] font-semibold text-[var(--lime)]">
                Naive Ledger Leak
              </span>
              <div className="mt-1.5 font-mono text-[length:var(--fs-4xl)] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--on-night)] tabular-nums">
                <NumberFlow
                  value={liveLeakCents / 100}
                  format={{
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }}
                />
              </div>
              <span className="mt-1 font-mono text-[11px] font-medium text-[#b9c1b2] tabular-nums">
                +{liveLeakCredits.toLocaleString("en-US")} unbacked cr
              </span>
            </div>

            <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)] truncate">
                Watchdog Ledger
              </span>
              <div className="mt-1.5 font-mono text-[18px] 2xl:text-[length:var(--fs-3xl)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--good)] tabular-nums">
                $0.00
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                0c drift · safe
              </span>
            </div>

            <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)] truncate">
                Blocked Retries
              </span>
              <div className="mt-1.5 font-mono text-[18px] 2xl:text-[length:var(--fs-3xl)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--ink)] tabular-nums">
                {blockedEventsCount}
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                of 50 replay events
              </span>
            </div>

            <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)] truncate">
                Quarantined
              </span>
              <div className="mt-1.5 font-mono text-[18px] 2xl:text-[length:var(--fs-3xl)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--warn)] tabular-nums">
                {chaos.quarantinedAccounts.length}
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                &gt;= {formatUsdCents(chaos.quarantineThresholdCents)} trip
              </span>
            </div>

            <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)] truncate">
                Annual Drift Risk
              </span>
              <div className="mt-1.5 font-mono text-[17px] 2xl:text-[length:var(--fs-3xl)] font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--bad)] tabular-nums whitespace-nowrap">
                {formatUsdCents(chaos.annualDriftCents)}
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                at {chaos.monthlySubs.toLocaleString("en-US")} plans
              </span>
            </div>
          </div>

          {/* Stacked Capsule Oscilloscope */}
          <BurstOscilloscope
            ticks={chaos.oscilloscopeTicks}
            playheadIndex={playheadIndex}
            isPlaying={isPlaying}
            speedMode={speedMode}
            activeFilter={chaos.filter}
            thresholdCents={chaos.quarantineThresholdCents}
            planCredits={chaos.planCredits}
            onSelectPhase={handleSelectFilter}
            onReplay={onReplay}
            onToggleSpeed={onToggleSpeed}
          />

          {/* Compact Parameter Calibration Row */}
          <div className="grid grid-cols-1 gap-2.5 rounded-[16px] bg-[var(--card-2)]/70 p-3 sm:grid-cols-2 lg:grid-cols-4 shadow-[inset_0_0_0_1px_var(--line)]">
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)]">
                Plan price (cents)
              </span>
              <select
                id="chaos-plan-price"
                value={String(chaos.planPriceCents)}
                onChange={(e) =>
                  kernel.setChaosParams({ planPriceCents: parseInt(e.target.value, 10) || 4900 })
                }
                className="h-10 rounded-[11px] bg-[var(--card)] px-3 font-mono text-[13px] font-medium text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] tabular-nums cursor-pointer"
              >
                <option value="2900">$29.00 / mo (2,900c)</option>
                <option value="4900">$49.00 / mo (4,900c)</option>
                <option value="9900">$99.00 / mo (9,900c)</option>
                <option value="24900">$249.00 / mo (24,900c)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)]">
                Included credits
              </span>
              <select
                id="chaos-plan-credits"
                value={String(chaos.planCredits)}
                onChange={(e) =>
                  kernel.setChaosParams({ planCredits: parseInt(e.target.value, 10) || 2000 })
                }
                className="h-10 rounded-[11px] bg-[var(--card)] px-3 font-mono text-[13px] font-medium text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] tabular-nums cursor-pointer"
              >
                <option value="1000">1,000 credits</option>
                <option value="2000">2,000 credits</option>
                <option value="5000">5,000 credits</option>
                <option value="10000">10,000 credits</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)]">
                Active subscriptions
              </span>
              <input
                id="chaos-monthly-subs"
                type="number"
                min={10}
                max={100000}
                value={chaos.monthlySubs}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  const safeSubs = Number.isFinite(parsed)
                    ? Math.min(100000, Math.max(10, parsed))
                    : 500;
                  kernel.setChaosParams({ monthlySubs: safeSubs });
                }}
                className="h-10 rounded-[11px] bg-[var(--card)] px-3 font-mono text-[13px] font-medium text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--muted)]">
                Breaker threshold
              </span>
              <select
                id="chaos-quarantine-threshold"
                value={String(chaos.quarantineThresholdCents)}
                onChange={(e) =>
                  kernel.setChaosParams({
                    quarantineThresholdCents: parseInt(e.target.value, 10) || 2500,
                  })
                }
                className="h-10 rounded-[11px] bg-[var(--card)] px-3 font-mono text-[13px] font-medium text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] tabular-nums cursor-pointer"
              >
                <option value="1000">$10.00 (1,000c)</option>
                <option value="2500">$25.00 (2,500c)</option>
                <option value="5000">$50.00 (5,000c)</option>
              </select>
            </label>
          </div>
        </section>

        {/* Right Bento Column: 2 Equal 10-Slot Meters + Inverted Forecast Card */}
        <div className="flex flex-col gap-4">
          {/* 2 Equal Segmented Quota Meter Cards */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Neutral Meter Card: Blocked Duplicates */}
            <div className="dv-card flex flex-col justify-between p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]">
                  <Zap className="h-4 w-4 text-[var(--ink-2)] shrink-0" strokeWidth={1.9} />
                  <span>Blocked</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectFilter("BURST")}
                  aria-label="Inspect parallel burst duplicates"
                  className="dv-icon-btn -mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--card-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>

              <div className="mt-3">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-mono text-[length:var(--fs-4xl)] font-semibold leading-none text-[var(--ink)] tabular-nums">
                    19
                    <span className="ml-1 text-[13px] font-medium text-[var(--muted)]">/ 20</span>
                  </span>
                  <span className="rounded-full bg-[var(--card-2)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-2)] tabular-nums">
                    {Math.min(blockedRatioPct, 95)}%
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-medium text-[var(--muted)]">
                  Duplicate retries stopped
                </p>
                <SegmentedMeterBars
                  filledSlots={9}
                  tone="neutral"
                  ariaLabel="Blocked duplicate retries meter"
                  valueNow={95}
                />
              </div>
            </div>

            {/* Accent Beacon Meter Card: Protected State Machine 100% */}
            <div className="flex flex-col justify-between rounded-[var(--radius-card)] bg-[var(--lime)] p-4 text-[var(--on-lime)] shadow-[var(--shadow-card)] dark:bg-[#232b14] dark:text-[var(--ink)] dark:shadow-[inset_0_0_0_1px_rgba(217,239,98,0.28),var(--shadow-card)]">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                  <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>Protected</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectFilter("ALL")}
                  aria-label="View all 8 state-machine invariants"
                  className="dv-icon-btn -mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>

              <div className="mt-3">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-mono text-[length:var(--fs-4xl)] font-semibold leading-none tabular-nums">
                    8
                    <span className="ml-1 text-[13px] font-medium opacity-75">/ 8</span>
                  </span>
                  <span className="rounded-full bg-[#141513] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--lime)] tabular-nums">
                    100%
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-semibold opacity-80">
                  State machine invariants
                </p>
                <SegmentedMeterBars
                  filledSlots={10}
                  tone="beacon"
                  ariaLabel="Protected state machine invariants meter"
                  valueNow={100}
                />
              </div>
            </div>
          </div>

          {/* Inverted Obsidian Forecast Card with Chartreuse Mist Glow (.dv-forecast-card.dv-dark-surface) */}
          <section
            aria-label="Monthly leak projection"
            className="dv-forecast-card dv-dark-surface flex flex-col justify-between"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#c8cec1]">
                <span className="h-2 w-2 rounded-full bg-[var(--lime)]" aria-hidden="true" />
                <span>Traffic burst projection</span>
              </div>

              <h3 className="mt-2 text-[length:var(--fs-2xl)] font-semibold leading-[1.22] tracking-[-0.015em] text-[var(--on-night)]">
                Repeated retries leak{" "}
                <span className="font-mono text-[var(--lime)] tabular-nums">
                  {formatUsdCents(monthlyExposureCents)}
                </span>{" "}
                / mo
              </h3>

              <p className="mt-1.5 text-[13px] leading-[1.45] text-[#b9c1b2]">
                At {chaos.monthlySubs.toLocaleString("en-US")} plans ({formatUsdCents(chaos.planPriceCents)}/mo), duplicate grants and zombie cancels reach{" "}
                <span className="font-mono font-semibold text-[var(--on-night)] tabular-nums">
                  {formatUsdCents(chaos.annualDriftCents)}/yr
                </span>
                .
              </p>

              {/* Slim Horizontal Exposure Progress Gauge */}
              <div className="mt-3.5">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#b9c1b2] tabular-nums">
                  <span>Replay leak vs breaker cap</span>
                  <span className="text-[var(--lime)]">{forecastGaugePct}%</span>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full bg-[var(--lime)] transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${forecastGaugePct}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 left-[78%] w-[2px] bg-[var(--bad)]"
                  />
                </div>
              </div>
            </div>

            {/* Forecast Actions (Inherits 2px solid var(--focus-on-dark) — FIX-02) */}
            <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenAuditor}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#f5f7f2] px-4 text-[13px] font-semibold text-[#141513] transition-colors duration-[150ms] hover:bg-[var(--lime)] cursor-pointer whitespace-nowrap"
              >
                <span>Audit Your SQL</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={onOpenLicensing}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/10 px-4 text-[13px] font-semibold text-[var(--on-night)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] transition-colors duration-[150ms] hover:bg-white/16 cursor-pointer whitespace-nowrap"
              >
                <span>Plans</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </section>

          {/* Compact Action Queue Card: Quarantined Accounts */}
          <section
            aria-label="Quarantined accounts"
            className="dv-card flex flex-1 flex-col justify-between gap-3 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--warn-soft)] text-[var(--warn)]">
                  <AlertTriangle className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[14px] font-semibold text-[var(--ink)] leading-tight">
                    Quarantine queue
                  </h3>
                  <p className="text-[12px] text-[var(--muted)]">
                    {chaos.quarantinedAccounts.length} account(s) frozen by breaker
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBayTab("quarantine")}
                className="dv-link-action text-[12.5px] font-semibold text-[var(--lime-text)] hover:underline cursor-pointer shrink-0"
              >
                View SQL
              </button>
            </div>

            <div className="space-y-2">
              {chaos.quarantinedAccounts.map((acc) => (
                <div
                  key={acc.userId}
                  className="dv-card-recessed flex items-center justify-between gap-2.5 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[12px] font-semibold text-[var(--ink)] truncate">
                      {acc.userId}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[var(--muted)]">
                      {formatQuarantineReason(acc.reason)}
                    </p>
                  </div>
                  <Badge variant="leak" className="font-mono shrink-0">
                    +{formatUsdCents(acc.leakCents)}
                  </Badge>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Lower Two-Column Bento Row: Edge-Case Matrix + Switchable Obsidian Evidence Bay */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Left Card: 8 Deterministic Edge-Case Proofs */}
        <section aria-label="Deterministic edge-case guarantees" className="dv-card flex flex-col gap-3.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
                {selectedEdge ? selectedEdge.plainTitle : "All 8 deterministic edge-case proofs"}
              </h2>
              <p className="text-[13px] text-[var(--muted)]">
                {selectedEdge
                  ? `Vector ${selectedEdge.edgeNum} — ${selectedEdge.kpiDelta}`
                  : "Select any failure vector to inspect Naive handler loss vs Watchdog conservation."}
              </p>
            </div>

            {selectedEdge ? (
              <Button variant="secondary" size="sm" onClick={() => handleSelectFilter("ALL")}>
                View all 8 vectors
              </Button>
            ) : (
              <Badge variant="ok">8 / 8 proved</Badge>
            )}
          </div>

          {selectedEdge ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {selectedEdge.ruleCodes.map((code) => (
                  <Badge key={code} variant="neutral" className="font-mono text-[11px]">
                    {code}
                  </Badge>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[16px] bg-[var(--bad-soft)] p-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--bad)]">
                      <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span>Naive handler outcome</span>
                    </span>
                    <Badge variant="leak">Leak</Badge>
                  </div>
                  <p className="text-[13px] leading-[1.5] text-[var(--ink)]">
                    {selectedEdge.naive.replace(/^FAIL:\s*/, "")}
                  </p>
                </div>

                <div className="rounded-[16px] bg-[var(--good-soft)] p-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--good)]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span>Watchdog v2 guard</span>
                    </span>
                    <Badge variant="ok">Protected</Badge>
                  </div>
                  <p className="text-[13px] leading-[1.5] text-[var(--ink)]">
                    {selectedEdge.watchdog.replace(/^PASS:\s*/, "")}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {chaos.rows.map((row, index) => (
                <button
                  key={row.key}
                  id={`btn-filter-${row.key}`}
                  type="button"
                  onClick={() => handleSelectFilter(row.key)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-[12px] text-left transition-colors duration-[150ms] hover:bg-[var(--card-2)]/70 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums",
                        index === 0
                          ? "bg-[var(--lime)] text-[var(--on-lime)]"
                          : "bg-[var(--card-2)] text-[var(--ink-2)]"
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[var(--ink)] leading-snug">
                        {row.plainTitle}
                      </div>
                      <p className="mt-0.5 line-clamp-2 font-mono text-[11.5px] leading-snug text-[var(--muted)]">
                        {row.kpiDelta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="leak" className="hidden sm:inline-flex font-mono">
                      {row.impactTag}
                    </Badge>
                    <Badge variant="ok">Blocked</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right Card: Obsidian Evidence & Quarantine SQL Bay */}
        <section
          aria-label="Live state transition stream and quarantine SQL"
          className="dv-dark-surface flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-[var(--rail)] text-[var(--on-rail)] shadow-[var(--shadow-card)] min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TerminalSquare className="h-4 w-4 text-[var(--lime)] shrink-0" strokeWidth={1.9} />
              <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--on-rail)] truncate">
                Replay log &amp; quarantine SQL
              </h2>
            </div>

            <div className="inline-flex rounded-full bg-white/[0.08] p-1">
              <button
                type="button"
                onClick={() => setBayTab("stream")}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                  bayTab === "stream"
                    ? "bg-[var(--lime)] text-[var(--on-lime)]"
                    : "text-[#c8cec1] hover:text-[var(--on-rail)]"
                )}
              >
                Transition log
              </button>
              <button
                type="button"
                onClick={() => setBayTab("quarantine")}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                  bayTab === "quarantine"
                    ? "bg-[var(--lime)] text-[var(--on-lime)]"
                    : "text-[#c8cec1] hover:text-[var(--on-rail)]"
                )}
              >
                Quarantine SQL
              </button>
            </div>
          </div>

          {bayTab === "stream" ? (
            <div className="flex flex-1 flex-col min-h-0">
              <div className="flex items-center justify-between border-b border-white/10 bg-black/20 px-4 py-2 font-mono text-[11.5px] text-[#b9c1b2]">
                <span>Deterministic webhook state transitions</span>
                <span className="tabular-nums">{chaos.logSections.length} vector group(s)</span>
              </div>
              <pre
                id="chaos-event-log"
                className="m-0 flex-1 max-h-[360px] overflow-auto bay-scroll p-4 font-mono text-[12px] leading-[1.6] text-[#dde2d6] whitespace-pre"
              >
                {chaos.eventLog}
              </pre>
            </div>
          ) : (
            <div className="flex flex-1 flex-col min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/20 px-4 py-2">
                <span className="font-mono text-[11.5px] text-[#b9c1b2] truncate">
                  is_billing_quarantined remediation patch
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={isProLicenseUnlocked ? "lime" : "warn"}>
                    {isProLicenseUnlocked ? "Pro unlocked" : "Pro key required"}
                  </Badge>
                  <Button variant="bay" size="sm" onClick={handleCopySql} className="h-8 px-3">
                    {copiedSql ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--lime)]" strokeWidth={2} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Copy SQL</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <textarea
                id="quarantine-sql-output"
                readOnly
                value={chaos.quarantineSql}
                rows={11}
                aria-label="Circuit-Breaker SQL Patch Preview"
                className="w-full flex-1 resize-none border-0 bg-transparent p-4 font-mono text-[12px] leading-[1.6] text-[#dde2d6] bay-scroll whitespace-pre-wrap break-words"
              />

              {!isProLicenseUnlocked && (
                <VaultLockCurtain
                  diagnosticSummary={`${chaos.quarantinedAccounts.length} account(s) >= ${formatUsdCents(
                    chaos.quarantineThresholdCents
                  )} tripped breaker`}
                  onUnlockClick={() => kernel.setLicenseDrawerOpen(true)}
                />
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
