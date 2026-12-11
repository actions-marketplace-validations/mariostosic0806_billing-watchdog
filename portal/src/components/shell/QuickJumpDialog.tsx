import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Activity,
  CornerDownLeft,
  FileCode2,
  GitCompareArrows,
  KeyRound,
  Moon,
  PackageCheck,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SampleSqlPresetMode } from "@/lib/kernel";
import type { MotionMode, ResolvedTheme } from "@/lib/theme";
import { Badge } from "@/components/ui/badge";
import { type WorkbenchTabId, WORKBENCH_NAV_ITEMS } from "@/components/shell/ObsidianRail";

interface QuickJumpRule {
  code: string;
  title: string;
  severity: "CRITICAL" | "HIGH";
  preset: SampleSqlPresetMode;
}

/**
 * Exact 20 static billing/security rules verified in scripts/public-ci-gate.mjs.
 */
const STATIC_CI_RULES: QuickJumpRule[] = [
  {
    code: "RLS_PERMISSIVE_NO_TENANT_FILTER",
    title: "Permissive RLS policy USING (true) leaks tenant billing rows",
    severity: "CRITICAL",
    preset: "rls_idor",
  },
  {
    code: "MISSING_RLS_OR_POLICY",
    title: "Public billing table missing Row-Level Security or tenant policy",
    severity: "CRITICAL",
    preset: "vulnerable",
  },
  {
    code: "MISSING_WEBHOOK_UNIQUE_CONSTRAINT",
    title: "Webhook event column lacks unconditional UNIQUE constraint for ON CONFLICT",
    severity: "CRITICAL",
    preset: "vulnerable",
  },
  {
    code: "MISSING_NON_NEGATIVE_CHECK",
    title: "Credit wallet balance missing CHECK (credits >= 0) constraint",
    severity: "CRITICAL",
    preset: "vulnerable",
  },
  {
    code: "FLOATING_POINT_MONEY_ARITHMETIC",
    title: "Floating-point money or credit arithmetic risks IEEE-754 rounding drift",
    severity: "CRITICAL",
    preset: "vulnerable",
  },
  {
    code: "NON_ATOMIC_READ_MODIFY_WRITE_CREDITS",
    title: "Non-atomic read-modify-write credit deduction races under burst traffic",
    severity: "CRITICAL",
    preset: "vulnerable",
  },
  {
    code: "SECURITY_DEFINER_CALLER_ID_WITHOUT_AUTH_UID",
    title: "SECURITY DEFINER RPC trusts caller-supplied user_id without auth.uid() guard",
    severity: "CRITICAL",
    preset: "rls_idor",
  },
  {
    code: "SECURITY_DEFINER_MISSING_SEARCH_PATH",
    title: "SECURITY DEFINER function missing explicit SET search_path = pg_catalog, public",
    severity: "HIGH",
    preset: "rls_idor",
  },
  {
    code: "MISSING_STRIPE_SIGNATURE_VERIFICATION",
    title: "Stripe webhook route skips raw-body HMAC signature verification",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "DUAL_WEBHOOK_GRANT_WITHOUT_CANONICAL_LOCK",
    title: "Dual checkout + invoice webhook handlers double-grant without canonical lock",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "DUPLICATE_WEBHOOK_CREDIT_GRANT",
    title: "Duplicate credit grant on Stripe webhook retry delivery",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "UNRESERVED_STREAMING_LLM_DEDUCTION",
    title: "Unreserved LLM streamText credit deduction deferred to onFinish callback",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "DENIAL_OF_WALLET_UNGUARDED_AI_ROUTE",
    title: "Paid AI route executes model without caller auth or pre-flight credit hold",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "UNIDEMPOTENT_STRIPE_METER_EVENT",
    title: "Stripe billing meterEvents.create omits deterministic idempotency identifier",
    severity: "HIGH",
    preset: "nextjs",
  },
  {
    code: "DRIZZLE_MISSING_BILLING_CONSTRAINTS",
    title: "Drizzle pgTable schema omits unique webhook key, integer cents, or check()",
    severity: "CRITICAL",
    preset: "orm",
  },
  {
    code: "PRISMA_MISSING_BILLING_CONSTRAINTS",
    title: "Prisma schema uses Float money fields or omits @unique on webhook event ID",
    severity: "CRITICAL",
    preset: "prisma",
  },
  {
    code: "MCP_TOOL_POISONING_DIRECTIVE",
    title: "MCP manifest contains hidden prompt-injection tool poisoning directive",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "MCP_LETHAL_TRIFECTA_EXPOSED",
    title: "MCP config combines private data, untrusted input, and external egress",
    severity: "CRITICAL",
    preset: "nextjs",
  },
  {
    code: "MCP_SILENT_DESCRIPTION_RUG_PULL",
    title: "MCP tool description hash mutated silently vs pinned lockfile",
    severity: "HIGH",
    preset: "nextjs",
  },
  {
    code: "MCP_UNPINNED_ADDED_TOOL",
    title: "Unpinned MCP tool added outside reviewed lockfile digest",
    severity: "HIGH",
    preset: "nextjs",
  },
];

const SAMPLE_PRESET_ITEMS: Array<{
  mode: SampleSqlPresetMode;
  label: string;
  subtitle: string;
}> = [
  {
    mode: "vulnerable",
    label: "Supabase SQL (Vulnerable Baseline)",
    subtitle: "Missing CHECK >= 0, partial unique index, float money & missing RLS",
  },
  {
    mode: "rls_idor",
    label: "Broken Org / Tenant RLS & RPC",
    subtitle: "USING (true) tenant leak + SECURITY DEFINER caller-ID spoofing",
  },
  {
    mode: "nextjs",
    label: "Next.js Webhook + AI streamText Route",
    subtitle: "Unverified Stripe HMAC, dual grant & unreserved onFinish billing",
  },
  {
    mode: "orm",
    label: "Drizzle ORM pgTable Schema",
    subtitle: "Float billing column, missing wallet check() & unindexed stripeEventId",
  },
  {
    mode: "prisma",
    label: "Prisma Billing Schema",
    subtitle: "Float money field & missing @unique constraint on webhook events",
  },
  {
    mode: "hardened",
    label: "Hardened Zero-Defect SQL",
    subtitle: "Passes all integer cents, tenant RLS, and unconditional ON CONFLICT checks",
  },
];

interface PaletteEntry {
  id: string;
  group: "Modules" | "Quick Actions" | "Sample Presets" | "20 Static CI Rules";
  title: string;
  subtitle: string;
  code?: string;
  shortcut?: string;
  severity?: "CRITICAL" | "HIGH";
  keywords: string;
  onSelect: () => void;
}

interface QuickJumpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resolvedTheme: ResolvedTheme;
  motionMode: MotionMode;
  onSelectTab: (tab: WorkbenchTabId) => void;
  onRunStorm: () => void;
  onLoadSqlPreset: (mode: SampleSqlPresetMode) => void;
  onLoadZombieDiff: () => void;
  onOpenLicense: () => void;
  onToggleTheme: () => void;
  onToggleCalmMotion: () => void;
}

export function QuickJumpDialog({
  open,
  onOpenChange,
  resolvedTheme,
  motionMode,
  onSelectTab,
  onRunStorm,
  onLoadSqlPreset,
  onLoadZombieDiff,
  onOpenLicense,
  onToggleTheme,
  onToggleCalmMotion,
}: QuickJumpDialogProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      onOpenChange(false);
      fn();
    };

    const moduleEntries: PaletteEntry[] = WORKBENCH_NAV_ITEMS.map((item) => ({
      id: `tab-${item.id}`,
      group: "Modules",
      title: `${item.code} · ${item.title}`,
      subtitle:
        item.id === "storm"
          ? "Replay 50 concurrent Stripe webhook retries and inspect circuit breaker isolation"
          : item.id === "auditor"
            ? "Run offline SQL, Drizzle, Prisma, RLS, and Next.js AI route checks"
            : item.id === "reconciler"
              ? "Diff Stripe vs Postgres exports offline to detect zombie subscriptions"
              : "MIT GitHub Action @v2.4.3 quickstart and Self-Hosted Pro licensing",
      shortcut: item.shortcut,
      keywords: `${item.id} ${item.code} ${item.title} ${item.shortTitle} tab module`,
      onSelect: closeAnd(() => onSelectTab(item.id)),
    }));

    const actionEntries: PaletteEntry[] = [
      {
        id: "action-storm",
        group: "Quick Actions",
        title: "Run 50-Event Webhook Storm",
        subtitle: "Switch to Flight Recorder and replay burst, out-of-order, and stream hold scenarios",
        shortcut: "R",
        keywords: "run replay storm chaos simulation burst webhook",
        onSelect: closeAnd(onRunStorm),
      },
      {
        id: "action-license",
        group: "Quick Actions",
        title: "Open Pro License & Ed25519 Key Drawer",
        subtitle: "Verify an offline BWV2E license key or view $149 / $299 one-time tiers",
        shortcut: "L",
        keywords: "license key unlock pro ed25519 polar checkout 149 299",
        onSelect: closeAnd(onOpenLicense),
      },
      {
        id: "action-zombie-diff",
        group: "Quick Actions",
        title: "Load Sample Zombie Subscription Diff",
        subtitle: "Open Drift Reconciler and compute monthly zombie bleed offline",
        keywords: "zombie subscription diff csv stripe postgres reconciler bleed",
        onSelect: closeAnd(onLoadZombieDiff),
      },
      {
        id: "action-theme",
        group: "Quick Actions",
        title:
          resolvedTheme === "dark"
            ? "Switch to Light Mode (Sage-Mist)"
            : "Switch to Dark Mode (Pine-Obsidian)",
        subtitle: "Toggle Option 06 color surface polarity",
        keywords: "theme dark light mode appearance sage obsidian",
        onSelect: closeAnd(onToggleTheme),
      },
      {
        id: "action-calm",
        group: "Quick Actions",
        title:
          motionMode === "calm"
            ? "Disable Calm Motion Mode"
            : "Enable Calm Motion Mode",
        subtitle: "Pause CSS transitions, live dots, and shared-element pill glides",
        keywords: "motion calm reduced animation accessibility",
        onSelect: closeAnd(onToggleCalmMotion),
      },
    ];

    const presetEntries: PaletteEntry[] = SAMPLE_PRESET_ITEMS.map((sample) => ({
      id: `preset-${sample.mode}`,
      group: "Sample Presets",
      title: sample.label,
      subtitle: sample.subtitle,
      code: sample.mode,
      keywords: `sample preset migration ${sample.mode} ${sample.label} ${sample.subtitle}`,
      onSelect: closeAnd(() => onLoadSqlPreset(sample.mode)),
    }));

    const ruleEntries: PaletteEntry[] = STATIC_CI_RULES.map((rule) => ({
      id: `rule-${rule.code}`,
      group: "20 Static CI Rules",
      title: rule.title,
      subtitle: `Opens Schema & Route Auditor with matching sample preset (${rule.preset})`,
      code: rule.code,
      severity: rule.severity,
      keywords: `rule sarif ci gate ${rule.code} ${rule.title} ${rule.preset} ${rule.severity}`,
      onSelect: closeAnd(() => onLoadSqlPreset(rule.preset)),
    }));

    return [...moduleEntries, ...actionEntries, ...presetEntries, ...ruleEntries];
  }, [
    motionMode,
    onLoadSqlPreset,
    onLoadZombieDiff,
    onOpenChange,
    onOpenLicense,
    onRunStorm,
    onSelectTab,
    onToggleCalmMotion,
    onToggleTheme,
    resolvedTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    const tokens = q.split(/\s+/).filter(Boolean);
    return entries.filter((entry) => {
      const hay = `${entry.title} ${entry.subtitle} ${entry.code ?? ""} ${entry.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [entries, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<PaletteEntry["group"], Array<{ entry: PaletteEntry; flatIdx: number }>>();
    filtered.forEach((entry, flatIdx) => {
      const list = map.get(entry.group) ?? [];
      list.push({ entry, flatIdx });
      map.set(entry.group, list);
    });
    return [...map.entries()];
  }, [filtered]);

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[selectedIndex]?.onSelect();
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-describedby="quick-jump-desc"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="fixed left-1/2 top-[10vh] z-50 flex max-h-[78vh] w-[calc(100vw-24px)] max-w-[640px] -translate-x-1/2 flex-col overflow-hidden rounded-[24px] bg-[var(--card)] text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-lg)]"
        >
          <DialogPrimitive.Title className="sr-only">
            Quick Jump Command Palette
          </DialogPrimitive.Title>
          <DialogPrimitive.Description id="quick-jump-desc" className="sr-only">
            Search workbench tabs, 20 Billing Watchdog static CI rules, sample migration presets, and keyboard shortcuts.
          </DialogPrimitive.Description>

          {/* Search Input Header (Preserves visible focus-visible ring — Option 06 FIX-02) */}
          <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
            <Search className="h-[18px] w-[18px] shrink-0 text-[var(--muted)]" strokeWidth={1.85} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Jump to module, 20 SARIF rules, SQL/Drizzle/Prisma preset..."
              aria-label="Search modules, rules, and presets"
              className="h-9 flex-1 rounded-[10px] bg-transparent px-2 text-[14.5px] font-medium text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
            <DialogPrimitive.Close
              aria-label="Close quick jump dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--card-2)] text-[var(--ink-2)] hover:bg-[var(--solid-2)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </DialogPrimitive.Close>
          </div>

          {/* Filterable Results List */}
          <div className="flex-1 overflow-y-auto sheet-scroll p-2.5 space-y-3">
            {grouped.length === 0 ? (
              <div className="rounded-[16px] bg-[var(--card-2)] px-4 py-8 text-center">
                <div className="text-[14px] font-semibold text-[var(--ink)]">
                  No matching modules, presets, or CI rules
                </div>
                <p className="mt-1 text-[13px] text-[var(--muted)]">
                  Try searching for RLS, Drizzle, Prisma, streamText, zombie, or press Esc.
                </p>
              </div>
            ) : (
              grouped.map(([groupName, items]) => (
                <div key={groupName}>
                  <div className="px-3 pb-1.5 pt-1 text-[12px] font-semibold text-[var(--muted)]">
                    {groupName}
                  </div>
                  <div className="space-y-1">
                    {items.map(({ entry, flatIdx }) => {
                      const isSelected = flatIdx === selectedIndex;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(flatIdx)}
                          onClick={entry.onSelect}
                          className={cn(
                            "flex w-full items-start justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-[150ms] cursor-pointer",
                            isSelected
                              ? "bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)]"
                              : "text-[var(--ink)] hover:bg-[var(--card-2)]/65"
                          )}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--card)] text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)]">
                              {entry.group === "20 Static CI Rules" ? (
                                <ShieldAlert className="h-3.5 w-3.5 text-[var(--bad)]" strokeWidth={1.9} />
                              ) : entry.group === "Sample Presets" ? (
                                <FileCode2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "action-storm" ? (
                                <Play className="h-3.5 w-3.5" strokeWidth={1.9} />
                              ) : entry.id === "action-license" ? (
                                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "action-zombie-diff" ? (
                                <GitCompareArrows className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "action-theme" ? (
                                resolvedTheme === "dark" ? (
                                  <Sun className="h-3.5 w-3.5" strokeWidth={1.85} />
                                ) : (
                                  <Moon className="h-3.5 w-3.5" strokeWidth={1.85} />
                                )
                              ) : entry.id === "action-calm" ? (
                                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "tab-auditor" ? (
                                <FileCode2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "tab-reconciler" ? (
                                <GitCompareArrows className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : entry.id === "tab-licensing" ? (
                                <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.85} />
                              ) : (
                                <Activity className="h-3.5 w-3.5" strokeWidth={1.85} />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13.5px] font-semibold leading-snug text-[var(--ink)]">
                                  {entry.title}
                                </span>
                                {entry.severity && (
                                  <Badge variant={entry.severity === "CRITICAL" ? "leak" : "warn"}>
                                    {entry.severity}
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-[var(--muted)]">
                                {entry.subtitle}
                              </p>
                              {entry.code && (
                                <span className="mt-1 inline-block rounded-[6px] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)]">
                                  {entry.code}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                            {entry.shortcut && (
                              <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] bg-[var(--card)] px-1.5 font-mono text-[11px] font-semibold text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line-2)]">
                                {entry.shortcut}
                              </kbd>
                            )}
                            {isSelected && (
                              <CornerDownLeft className="h-3.5 w-3.5 text-[var(--muted)]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Dialog Footer Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--card-2)]/65 px-4 py-2.5 text-[12px] text-[var(--muted)]">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="font-mono font-semibold text-[var(--ink-2)]">1–4</kbd> tabs
              </span>
              <span>
                <kbd className="font-mono font-semibold text-[var(--ink-2)]">R</kbd> replay storm
              </span>
              <span>
                <kbd className="font-mono font-semibold text-[var(--ink-2)]">L</kbd> license key
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
