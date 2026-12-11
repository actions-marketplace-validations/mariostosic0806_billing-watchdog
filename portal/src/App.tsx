import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, FileCode2, PackageCheck, ShieldCheck } from "lucide-react";
import { getKernel, type SampleSqlPresetMode, useKernelState } from "@/lib/kernel";
import {
  isCalmMotion,
  toggleCalmMotion,
  toggleThemeWithReveal,
  useThemeState,
} from "@/lib/theme";
import {
  ObsidianRail,
  type WorkbenchTabId,
} from "@/components/shell/ObsidianRail";
import { TopPillChrome } from "@/components/shell/TopPillChrome";
import { QuickJumpDialog } from "@/components/shell/QuickJumpDialog";
import { StormRecorderView } from "@/views/StormRecorderView";
import { SchemaAuditorView } from "@/views/SchemaAuditorView";
import { DriftReconcilerView } from "@/views/DriftReconcilerView";
import { LicensingCiView } from "@/views/LicensingCiView";
import { LicenseSheet } from "@/views/LicenseSheet";

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT")
  );
}

export default function App() {
  const kernel = getKernel();
  const state = useKernelState();
  const theme = useThemeState();

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>("storm");
  const [railExpanded, setRailExpanded] = useState<boolean>(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState<boolean>(false);
  const [speedMode, setSpeedMode] = useState<"1x" | "instant">("1x");
  const [playheadIndex, setPlayheadIndex] = useState<number>(49);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const stopSweep = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const triggerReplay = useCallback(() => {
    stopSweep();
    kernel.runChaosSimulation(state.chaos.filter);
    setActiveTab("storm");

    if (isCalmMotion() || speedMode === "instant") {
      setPlayheadIndex(49);
      return;
    }

    setPlayheadIndex(0);
    setIsPlaying(true);
    let current = 0;
    timerRef.current = window.setInterval(() => {
      current += 1;
      if (current >= 49) {
        setPlayheadIndex(49);
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsPlaying(false);
      } else {
        setPlayheadIndex(current);
      }
    }, 32);
  }, [kernel, speedMode, state.chaos.filter, stopSweep]);

  const handleLoadSqlPreset = useCallback(
    (mode: SampleSqlPresetMode) => {
      kernel.loadSampleSql(mode);
      setActiveTab("auditor");
    },
    [kernel]
  );

  const handleLoadZombieDiff = useCallback(() => {
    kernel.loadSampleZombieDiff();
    setActiveTab("reconciler");
  }, [kernel]);

  const handleOpenLicense = useCallback(() => {
    kernel.setLicenseDrawerOpen(true);
  }, [kernel]);

  const handleTopPrimaryAction = useCallback(() => {
    if (activeTab === "licensing" && !state.isProLicenseUnlocked) {
      kernel.setLicenseDrawerOpen(true);
    } else {
      triggerReplay();
    }
  }, [activeTab, kernel, state.isProLicenseUnlocked, triggerReplay]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  // Global physical shortcuts: Cmd/Ctrl+K (Quick Jump), 1–4 (Tabs), R (Replay Storm), L (License Drawer)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (quickJumpOpen || state.licenseDrawerOpen || document.querySelector('[role="dialog"]')) {
        return;
      }
      if (isTypingTarget(e.target)) return;

      const lower = e.key.toLowerCase();
      if (lower === "1") setActiveTab("storm");
      else if (lower === "2") setActiveTab("auditor");
      else if (lower === "3") setActiveTab("reconciler");
      else if (lower === "4") setActiveTab("licensing");
      else if (lower === "l") {
        e.preventDefault();
        kernel.setLicenseDrawerOpen(true);
      } else if (lower === "r") {
        e.preventDefault();
        triggerReplay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [kernel, quickJumpOpen, state.licenseDrawerOpen, triggerReplay]);

  const criticalAuditorCount = state.linter.findings.filter((f) => f.sev === "CRITICAL").length;
  const badgeCounts: Partial<Record<WorkbenchTabId, number>> = {
    auditor: criticalAuditorCount || state.linter.findings.length,
    reconciler: state.reconciler.diff.zombieCount,
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">
      {/* Floating Obsidian Pill Rail (Desktop) + Floating Pill Dock (Mobile <= 760px) */}
      <ObsidianRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        expanded={railExpanded}
        onToggleExpanded={() => setRailExpanded((prev) => !prev)}
        calmMotion={theme.calmMotion}
        isProUnlocked={state.isProLicenseUnlocked}
        onOpenLicense={handleOpenLicense}
        onOpenQuickJump={() => setQuickJumpOpen(true)}
        badgeCounts={badgeCounts}
      />

      {/* Edge-to-Edge Option 06 Sage-Mist / Pine-Obsidian Workspace Canvas */}
      <div
        data-rail-expanded={railExpanded ? "true" : "false"}
        className="dv-workspace flex flex-col"
      >
        {/* Floating Top Pill Chrome */}
        <TopPillChrome
          activeTab={activeTab}
          resolvedTheme={theme.resolved}
          motionMode={theme.motionMode}
          calmMotion={theme.calmMotion}
          isProUnlocked={state.isProLicenseUnlocked}
          onOpenQuickJump={() => setQuickJumpOpen(true)}
          onOpenLicense={handleOpenLicense}
          onPrimaryAction={handleTopPrimaryAction}
          onBrandClick={() => setActiveTab("storm")}
        />

        <main className="flex-1 space-y-4">
          {/* Editorial Inline-Pill Hero Header */}
          <section
            aria-label="Workspace overview"
            className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pt-1 pb-1"
          >
            <div className="min-w-0 max-w-[780px]">
              <p className="text-[13px] font-medium text-[var(--muted)]">
                Billing Watchdog v2.4.3 — Zero-egress telemetry &amp; static schema firewall
              </p>
              <h1 className="mt-1.5 text-[length:var(--fs-h1)] font-semibold tracking-[-0.025em] leading-[1.16] text-[var(--ink)]">
                Deterministic{" "}
                <span className="dv-hero-chip" aria-hidden="true">
                  <ShieldCheck className="h-[0.66em] w-[0.66em]" strokeWidth={2.2} />
                </span>{" "}
                firewall for Stripe &amp; Postgres credit ledgers
              </h1>
              <p className="mt-2 max-w-[66ch] text-[14px] font-medium leading-[1.5] text-[var(--muted)]">
                Replay 50 concurrent webhooks, audit SQL, Drizzle, Prisma, and RLS offline, and
                reconcile zombie subscriptions with integer cents and zero network requests.
              </p>
            </div>

            {/* Hero Right Quick-Navigation Pills (Calm Secondary + Beacon Highlight) */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("auditor")}
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-[var(--card)] px-4 text-[13.5px] font-semibold text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--card-2)] cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="h-4 w-4 text-[var(--ink-2)]" strokeWidth={1.85} />
                <span>Audit Your SQL</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("licensing")}
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-[var(--lime)] px-4 text-[13.5px] font-semibold text-[var(--on-lime)] transition-colors duration-[150ms] hover:bg-[var(--lime-2)] cursor-pointer whitespace-nowrap"
              >
                <PackageCheck className="h-4 w-4" strokeWidth={2} />
                <span>MIT Action @v2.4.3</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </section>

          {/* Active Workbench Bento View (directly on Option 06 --bg canvas) */}
          <div
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`rail-tab-${activeTab}`}
          >
            {activeTab === "storm" && (
              <StormRecorderView
                state={state}
                playheadIndex={playheadIndex}
                isPlaying={isPlaying}
                speedMode={speedMode}
                onReplay={triggerReplay}
                onToggleSpeed={setSpeedMode}
                onOpenAuditor={() => setActiveTab("auditor")}
                onOpenLicensing={() => setActiveTab("licensing")}
              />
            )}
            {activeTab === "auditor" && <SchemaAuditorView state={state} />}
            {activeTab === "reconciler" && <DriftReconcilerView state={state} />}
            {activeTab === "licensing" && (
              <LicensingCiView onOpenAuditor={() => setActiveTab("auditor")} />
            )}
          </div>
        </main>

        {/* Option 06 Legal & Polar.sh MoR Individual Developer AUP Footer */}
        <footer className="mt-6 rounded-[var(--radius-card)] bg-[var(--card)] px-5 py-4 shadow-[var(--ring-card),var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>© 2026 Mario Stosic — Individual Software Developer (Serbia)</span>
              <span
                className="hidden sm:inline-block h-3 w-[1px] bg-[var(--line-2)]"
                aria-hidden="true"
              />
              <a
                href="mailto:mariostosic@prime-tech.rs"
                className="text-[var(--info)] hover:underline"
              >
                mariostosic@prime-tech.rs
              </a>
            </div>

            <nav aria-label="Legal and repository links" className="flex flex-wrap items-center gap-4">
              <a href="terms.html" className="text-[var(--info)] hover:underline">
                Terms of Service
              </a>
              <a href="privacy.html" className="text-[var(--info)] hover:underline">
                Privacy Policy
              </a>
              <a href="refund-policy.html" className="text-[var(--info)] hover:underline">
                Refund Policy (30 Days)
              </a>
              <a
                href="https://github.com/mariostosic0806/billing-watchdog"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--ink)] hover:underline"
              >
                GitHub Repository
              </a>
            </nav>
          </div>
        </footer>
      </div>

      {/* Command Palette Quick-Jump Dialog (⌘K / Ctrl+K) */}
      <QuickJumpDialog
        open={quickJumpOpen}
        onOpenChange={setQuickJumpOpen}
        resolvedTheme={theme.resolved}
        motionMode={theme.motionMode}
        onSelectTab={setActiveTab}
        onRunStorm={triggerReplay}
        onLoadSqlPreset={handleLoadSqlPreset}
        onLoadZombieDiff={handleLoadZombieDiff}
        onOpenLicense={handleOpenLicense}
        onToggleTheme={() => toggleThemeWithReveal()}
        onToggleCalmMotion={() => toggleCalmMotion()}
      />

      {/* Slide-Over License & Polar Fulfillment Sheet */}
      <LicenseSheet state={state} />
    </div>
  );
}
