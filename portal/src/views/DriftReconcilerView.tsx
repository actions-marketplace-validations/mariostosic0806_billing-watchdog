import { useRef, useState, type DragEvent } from "react";
import {
  ArrowLeftRight,
  Check,
  Copy,
  FileSpreadsheet,
  GitCompareArrows,
  Play,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatUsdCents,
  getKernel,
  type SubscriptionDiffRow,
  type WatchdogKernelState,
} from "@/lib/kernel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VaultLockCurtain } from "@/components/instruments/VaultLockCurtain";

interface DriftReconcilerViewProps {
  state: WatchdogKernelState;
}

const BYPASSRLS_ROLE_SQL = [
  "-- Read-only reconciliation role with least-privilege BYPASSRLS (never runs as postgres superuser)",
  "CREATE ROLE watchdog_reconciler WITH LOGIN PASSWORD 'replace-with-kms-secret' BYPASSRLS;",
  "GRANT USAGE ON SCHEMA public TO watchdog_reconciler;",
  "GRANT SELECT ON public.users, public.subscriptions, public.wallets, public.credit_transactions TO watchdog_reconciler;",
  "REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM watchdog_reconciler;",
].join("\n");

function plainDiffStatus(classification: SubscriptionDiffRow["classification"]): {
  badgeLabel: string;
  plainSummary: string;
  variant: "leak" | "warn";
} {
  if (classification === "ZOMBIE_SUBSCRIPTION") {
    return {
      badgeLabel: "Zombie active",
      plainSummary: "Canceled in Stripe, still active in Postgres",
      variant: "leak",
    };
  }
  if (classification === "MISSING_IN_STRIPE") {
    return {
      badgeLabel: "Missing in Stripe",
      plainSummary: "Missing in Stripe (404), still active in Postgres",
      variant: "leak",
    };
  }
  return {
    badgeLabel: "Past-due grace",
    plainSummary: "Past-due payment inside Stripe retry grace",
    variant: "warn",
  };
}

export function DriftReconcilerView({ state }: DriftReconcilerViewProps) {
  const kernel = getKernel();
  const { reconciler, isProLicenseUnlocked } = state;
  const diff = reconciler.diff;

  const [stripeDraft, setStripeDraft] = useState<string>(() => diff?.stripeInput ?? "");
  const [dbDraft, setDbDraft] = useState<string>(() => diff?.dbInput ?? "");
  const [bayMode, setBayMode] = useState<"report" | "bypassrls">("report");
  const [copiedRole, setCopiedRole] = useState(false);
  const [copiedDiffSql, setCopiedDiffSql] = useState(false);

  const stripeFileRef = useRef<HTMLInputElement | null>(null);
  const dbFileRef = useRef<HTMLInputElement | null>(null);

  const handleFileLoad = async (file: File | undefined, side: "stripe" | "db") => {
    if (!file) return;
    const text = await file.text();
    if (side === "stripe") {
      setStripeDraft(text);
      kernel.runSubscriptionDiffReconciler(text, dbDraft);
    } else {
      setDbDraft(text);
      kernel.runSubscriptionDiffReconciler(stripeDraft, text);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, side: "stripe" | "db") => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    void handleFileLoad(file, side);
  };

  const handleLoadIncidentSample = () => {
    const sampleRes = kernel.loadSampleZombieDiff();
    setStripeDraft(sampleRes.stripeInput);
    setDbDraft(sampleRes.dbInput);
  };

  const handleCopyDiffSql = () => {
    const ok = kernel.copyDiffSql();
    if (ok) {
      setCopiedDiffSql(true);
      setTimeout(() => setCopiedDiffSql(false), 1800);
    }
  };

  const handleCopyRole = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(BYPASSRLS_ROLE_SQL);
      setCopiedRole(true);
      setTimeout(() => setCopiedRole(false), 1800);
    }
  };

  const actionableDiffCount = (diff?.zombieCount ?? 0) + (diff?.missingInStripeCount ?? 0);

  return (
    <div className="space-y-4">
      {/* Main Bento Card: Offline Zombie Subscription CSV/JSON Diff Inspector */}
      <section aria-label="Offline zombie subscription diff inspector" className="dv-card space-y-4">
        {/* Header + Single Leading Primary CTA */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]">
              <GitCompareArrows className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
                  Emergency CSV / JSON Zombie Subscription Diff
                </h2>
                <Badge variant="ok" className="font-mono">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>0 bytes uploaded · In-browser RAM</span>
                </Badge>
              </div>
              <p className="mt-1 max-w-[74ch] text-[13px] leading-[1.45] text-[var(--muted)]">
                Drop or paste your Stripe <code className="font-mono text-[12px]">subscriptions</code> export and Postgres{" "}
                <code className="font-mono text-[12px]">public.subscriptions</code> export to measure exact integer-cent zombie bleed and generate Dry-Run cut-off SQL.
              </p>
            </div>
          </div>

          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-10 flex-1 sm:flex-none rounded-full px-3.5"
              onClick={handleLoadIncidentSample}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Load $99/mo Sample</span>
            </Button>
            <Button
              size="pill"
              className="h-10 flex-1 sm:flex-none px-4"
              onClick={() => kernel.runSubscriptionDiffReconciler(stripeDraft, dbDraft)}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Reconcile CSV / JSON</span>
            </Button>
          </div>
        </div>

        {/* 4-Tile Option 06 Zombie Bleed KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[1.35fr_repeat(3,minmax(0,1fr))]">
          <div className="dv-dark-surface col-span-2 lg:col-span-1 flex flex-col justify-between rounded-[var(--radius-tile)] bg-[var(--night)] px-4 py-3.5 text-[var(--on-night)]">
            <span className="text-[12px] font-semibold text-[var(--lime)]">
              Monthly zombie bleed
            </span>
            <div className="mt-1.5 font-mono text-[length:var(--fs-4xl)] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--on-night)] tabular-nums">
              {formatUsdCents(diff?.totalMonthlyBleedCents ?? 0)}
              <span className="ml-1 text-[13px] font-medium text-[#b9c1b2]">/mo</span>
            </div>
            <span className="mt-1 font-mono text-[11px] text-[#b9c1b2] tabular-nums">
              {(diff?.totalMonthlyBleedCents ?? 0).toLocaleString("en-US")} integer cents
            </span>
          </div>

          <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3">
            <span className="text-[12px] font-semibold text-[var(--muted)]">
              Zombie subscriptions
            </span>
            <div className="mt-1.5 font-mono text-[length:var(--fs-3xl)] font-semibold leading-[1.1] text-[var(--bad)] tabular-nums">
              {diff?.zombieCount ?? 0}
            </div>
            <span className="mt-1 text-[12px] text-[var(--muted)]">
              Active on canceled Stripe plan
            </span>
          </div>

          <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3">
            <span className="text-[12px] font-semibold text-[var(--muted)]">
              Missing in Stripe (404)
            </span>
            <div className="mt-1.5 font-mono text-[length:var(--fs-3xl)] font-semibold leading-[1.1] text-[var(--bad)] tabular-nums">
              {diff?.missingInStripeCount ?? 0}
            </div>
            <span className="mt-1 text-[12px] text-[var(--muted)]">
              Orphaned active DB rows
            </span>
          </div>

          <div className="dv-card-recessed flex flex-col justify-between px-3.5 py-3">
            <span className="text-[12px] font-semibold text-[var(--muted)]">
              Past-due grace window
            </span>
            <div className="mt-1.5 font-mono text-[length:var(--fs-3xl)] font-semibold leading-[1.1] text-[var(--warn)] tabular-nums">
              {diff?.pastDueGraceCount ?? 0}
            </div>
            <span className="mt-1 text-[12px] text-[var(--muted)]">
              Inside dunning retry window
            </span>
          </div>
        </div>

        {/* Zero-Egress Two-Column Drag-and-Drop Dropzones */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {/* Stripe Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, "stripe")}
            className="flex flex-col gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[var(--line-2)] bg-[var(--card-2)]/65 p-3.5 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <label htmlFor="stripe-subs-input" className="block text-[13.5px] font-semibold text-[var(--ink)]">
                  1. Stripe Subscriptions (CSV or JSON)
                </label>
                <div className="font-mono text-[11px] text-[var(--muted)]">
                  id, customer, status, unit_amount (integer cents)
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[11.5px] font-semibold text-[var(--muted)] tabular-nums">
                  {diff?.stripeRowsCount ?? 0} rows
                </span>
                <input
                  ref={stripeFileRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(e) => void handleFileLoad(e.target.files?.[0], "stripe")}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full px-3"
                  onClick={() => stripeFileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Drop / Load</span>
                </Button>
              </div>
            </div>

            <div className="dv-dark-surface overflow-hidden rounded-[14px] bg-[var(--rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
              <textarea
                id="stripe-subs-input"
                value={stripeDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setStripeDraft(next);
                  kernel.runSubscriptionDiffReconciler(next, dbDraft);
                }}
                rows={6}
                spellCheck={false}
                className="w-full resize-none border-0 bg-transparent p-3 font-mono text-[12px] leading-[1.55] text-[var(--on-rail)] bay-scroll"
              />
            </div>
          </div>

          {/* Postgres / Supabase Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, "db")}
            className="flex flex-col gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-[var(--line-2)] bg-[var(--card-2)]/65 p-3.5 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <label htmlFor="db-subs-input" className="block text-[13.5px] font-semibold text-[var(--ink)]">
                  2. Postgres / Supabase Subscriptions (CSV or JSON)
                </label>
                <div className="font-mono text-[11px] text-[var(--muted)]">
                  stripe_subscription_id (or id), user_id / org_id, status
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[11.5px] font-semibold text-[var(--muted)] tabular-nums">
                  {diff?.dbRowsCount ?? 0} rows
                </span>
                <input
                  ref={dbFileRef}
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(e) => void handleFileLoad(e.target.files?.[0], "db")}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full px-3"
                  onClick={() => dbFileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Drop / Load</span>
                </Button>
              </div>
            </div>

            <div className="dv-dark-surface overflow-hidden rounded-[14px] bg-[var(--rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
              <textarea
                id="db-subs-input"
                value={dbDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setDbDraft(next);
                  kernel.runSubscriptionDiffReconciler(stripeDraft, next);
                }}
                rows={6}
                spellCheck={false}
                className="w-full resize-none border-0 bg-transparent p-3 font-mono text-[12px] leading-[1.55] text-[var(--on-rail)] bay-scroll"
              />
            </div>
          </div>
        </div>

        {/* Detected Drift Ledger Table */}
        {diff?.parseError ? (
          <div className="rounded-[14px] bg-[var(--bad-soft)] p-3.5 font-mono text-[12.5px] font-semibold text-[var(--bad)]">
            Parse error: {diff.parseError}
          </div>
        ) : diff && diff.rows.length > 0 ? (
          <div className="overflow-x-auto rounded-[16px] bg-[var(--card-2)]/40 shadow-[inset_0_0_0_1px_var(--line)] sheet-scroll">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--card-2)]/80 text-[12px] font-semibold text-[var(--muted)]">
                  <th className="px-4 py-2.5">Drift finding</th>
                  <th className="px-4 py-2.5">Subscription &amp; owner</th>
                  <th className="px-4 py-2.5">Postgres → Stripe truth</th>
                  <th className="px-4 py-2.5 text-right">Monthly exposure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {diff.rows.map((r) => {
                  const plain = plainDiffStatus(r.classification);
                  return (
                    <tr key={`${r.subId}-${r.ownerId}`} className="bg-[var(--card)]/70">
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant={plain.variant}>{plain.badgeLabel}</Badge>
                          <span className="text-[12.5px] font-medium leading-snug text-[var(--ink-2)]">
                            {plain.plainSummary}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-[12px]">
                        <div className="font-semibold text-[var(--ink)] break-all">{r.subId}</div>
                        <div className="text-[11px] text-[var(--muted)] break-all">{r.ownerId}</div>
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap font-mono text-[12px]">
                        <span className="font-semibold text-[var(--bad)]">{r.dbStatus}</span>
                        <span className="mx-1.5 text-[var(--muted)]">→</span>
                        <span className="font-semibold text-[var(--good)]">{r.stripeStatus}</span>
                      </td>
                      <td className="px-4 py-3 align-top text-right whitespace-nowrap font-mono tabular-nums">
                        <div
                          className={cn(
                            "text-[13px] font-semibold",
                            r.classification === "PAST_DUE_GRACE"
                              ? "text-[var(--warn)]"
                              : "text-[var(--bad)]"
                          )}
                        >
                          {formatUsdCents(r.monthlyBleedCents)}/mo
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {r.monthlyBleedCents.toLocaleString("en-US")}c
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {/* Obsidian SQL Cut-Off Bay */}
      <section
        aria-label="Dry-run verification and zombie cut-off SQL"
        className="dv-dark-surface flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-[var(--rail)] text-[var(--on-rail)] shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <TerminalSquare className="h-4 w-4 text-[var(--lime)] shrink-0" strokeWidth={1.9} />
            <h3 className="text-[14px] font-semibold text-[var(--on-rail)] truncate">
              Dry-Run Verification SELECT &amp; Zombie Cut-Off SQL (public.subscriptions)
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="bay" size="sm" onClick={handleCopyDiffSql} className="h-8 px-3">
              {copiedDiffSql ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--lime)]" strokeWidth={2} />
                  <span>Copied Cut-Off SQL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Copy Cut-Off SQL</span>
                </>
              )}
            </Button>
            <Badge variant={isProLicenseUnlocked ? "lime" : "warn"}>
              {isProLicenseUnlocked ? "Pro unlocked" : "Pro key required"}
            </Badge>
          </div>
        </div>

        <pre className="m-0 max-h-[220px] overflow-auto bay-scroll p-4 font-mono text-[12px] leading-[1.6] text-[#dde2d6] whitespace-pre-wrap break-words">
          {diff?.remediationSql ?? ""}
        </pre>

        {!isProLicenseUnlocked && actionableDiffCount > 0 && (
          <VaultLockCurtain
            diagnosticSummary={`${actionableDiffCount} active zombie/orphaned subscription(s) (${formatUsdCents(
              diff?.totalMonthlyBleedCents ?? 0
            )}/mo bleed)`}
            onUnlockClick={() => kernel.setLicenseDrawerOpen(true)}
          />
        )}
      </section>

      {/* Automated CLI Snapshot Reconciler Preview Bento Card */}
      <section aria-label="Automated CLI snapshot reconciler preview" className="dv-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
              Automated CLI Snapshot Reconciler Preview (Checks 4, 5 &amp; 6)
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              Previews <code className="font-mono text-[12px] text-[var(--ink)]">billing-watchdog scan --config reconcile.config.json</code> inside a single deterministic{" "}
              <code className="font-mono text-[12px] text-[var(--ink)]">REPEATABLE READ</code> snapshot.
            </p>
          </div>

          <Button variant="outline" size="sm" className="h-10 rounded-full px-4" onClick={() => kernel.toggleGroupBDemo()}>
            <Play className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Run 6-Check Snapshot Demo</span>
          </Button>
        </div>

        {/* 4-Tile Snapshot Isolation Proof Strip */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="dv-card-recessed px-3.5 py-2.5">
            <div className="text-[11.5px] font-semibold text-[var(--muted)]">Transaction isolation</div>
            <div className="mt-0.5 font-mono text-[12px] font-semibold text-[var(--ink)]">
              REPEATABLE READ, READ ONLY
            </div>
          </div>
          <div className="dv-card-recessed px-3.5 py-2.5">
            <div className="text-[11.5px] font-semibold text-[var(--muted)]">Session RLS override</div>
            <div className="mt-0.5 font-mono text-[12px] font-semibold text-[var(--ink)]">
              SET LOCAL row_security = off
            </div>
          </div>
          <div className="dv-card-recessed px-3.5 py-2.5">
            <div className="text-[11.5px] font-semibold text-[var(--muted)]">Monetary precision</div>
            <div className="mt-0.5 font-mono text-[12px] font-semibold text-[var(--ink)]">
              Integer cents only (0 float)
            </div>
          </div>
          <div className="dv-card-recessed px-3.5 py-2.5">
            <div className="text-[11.5px] font-semibold text-[var(--muted)]">Deterministic clock</div>
            <div className="mt-0.5 font-mono text-[12px] font-semibold text-[var(--ink)] tabular-nums">
              UTC 2026-11-01T10:00:00.000Z
            </div>
          </div>
        </div>

        {/* 3 Structured Drift Cards (Preserves h2 -> h3 outline integrity) */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {reconciler.checks.map((chk) => (
            <article
              key={chk.id}
              className="dv-card-recessed flex flex-col justify-between gap-3 p-4"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge variant="leak" className="font-mono">
                    {chk.id}
                  </Badge>
                  <span className="font-mono text-[11px] text-[var(--muted)] truncate">
                    {chk.entity}
                  </span>
                </div>

                <h3 className="text-[14.5px] font-semibold leading-snug text-[var(--ink)]">
                  {chk.title}
                </h3>
                <div className="mt-1 inline-block rounded-[6px] bg-[var(--card)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)]">
                  {chk.code}
                </div>

                <div className="mt-3 space-y-1.5 rounded-[12px] bg-[var(--card)] p-3 font-mono text-[11.5px] shadow-[inset_0_0_0_1px_var(--line)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted)] shrink-0">Postgres DB:</span>
                    <span className="font-semibold text-[var(--bad)] text-right">{chk.dbState}</span>
                  </div>
                  <div className="flex items-center justify-center text-[var(--muted)]" aria-hidden="true">
                    <ArrowLeftRight className="h-3 w-3" strokeWidth={1.8} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted)] shrink-0">Stripe truth:</span>
                    <span className="font-semibold text-[var(--good)] text-right">{chk.stripeTruth}</span>
                  </div>
                </div>

                {chk.conservation && (
                  <div className="mt-2.5 rounded-[12px] bg-[var(--bad-soft)] px-3 py-2 font-mono text-[11px] text-[var(--bad)] tabular-nums">
                    ({chk.conservation.free} + {chk.conservation.paid.toLocaleString("en-US")}) −{" "}
                    {chk.conservation.used} = <strong>{chk.conservation.expectedMax} max</strong> vs{" "}
                    <strong>{chk.conservation.actual.toLocaleString("en-US")} actual</strong> (+
                    {chk.conservation.delta.toLocaleString("en-US")} unbacked)
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 font-mono text-[11.5px]">
                <span className="font-semibold text-[var(--bad)] tabular-nums">{chk.variance}</span>
                <Badge variant="warn">{chk.action}</Badge>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom Switchable Obsidian Bay */}
        <div className="dv-dark-surface overflow-hidden rounded-[18px] bg-[var(--rail)] text-[var(--on-rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
            <div className="inline-flex rounded-full bg-white/[0.08] p-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setBayMode("report")}
                className={cn(
                  "rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer",
                  bayMode === "report"
                    ? "bg-[var(--lime)] text-[var(--on-lime)]"
                    : "text-[#c8cec1] hover:text-[var(--on-rail)]"
                )}
              >
                Raw CLI Snapshot Log
              </button>
              <button
                type="button"
                onClick={() => setBayMode("bypassrls")}
                className={cn(
                  "rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer",
                  bayMode === "bypassrls"
                    ? "bg-[var(--lime)] text-[var(--on-lime)]"
                    : "text-[#c8cec1] hover:text-[var(--on-rail)]"
                )}
              >
                Read-Only BYPASSRLS Role SQL
              </button>
            </div>

            {bayMode === "bypassrls" ? (
              <Button variant="bay" size="sm" onClick={handleCopyRole} className="h-8 px-3">
                {copiedRole ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--lime)]" strokeWidth={2} />
                    <span>Copied SQL</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Copy Role SQL</span>
                  </>
                )}
              </Button>
            ) : (
              <span className="font-mono text-[11px] font-semibold text-[var(--lime)]">
                INTEGER CENTS · UTC ISO-8601
              </span>
            )}
          </div>

          <pre
            id="group-b-report"
            className="m-0 max-h-[280px] overflow-auto bay-scroll p-4 font-mono text-[12px] leading-[1.6] text-[#dde2d6] whitespace-pre"
          >
            {bayMode === "report" ? reconciler.rawReport : BYPASSRLS_ROLE_SQL}
          </pre>
        </div>
      </section>
    </div>
  );
}
