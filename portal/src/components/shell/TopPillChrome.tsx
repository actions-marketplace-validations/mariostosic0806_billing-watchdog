import { type MouseEvent } from "react";
import { KeyRound, Moon, Play, Search, Sparkles, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  toggleCalmMotion,
  toggleThemeWithReveal,
  type MotionMode,
  type ResolvedTheme,
} from "@/lib/theme";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { BrandGlyph, type WorkbenchTabId, WORKBENCH_NAV_ITEMS } from "@/components/shell/ObsidianRail";

interface TopPillChromeProps {
  activeTab: WorkbenchTabId;
  resolvedTheme: ResolvedTheme;
  motionMode: MotionMode;
  calmMotion: boolean;
  isProUnlocked: boolean;
  onOpenQuickJump: () => void;
  onOpenLicense: () => void;
  onPrimaryAction: () => void;
  onBrandClick: () => void;
}

export function TopPillChrome({
  activeTab,
  resolvedTheme,
  motionMode,
  calmMotion,
  isProUnlocked,
  onOpenQuickJump,
  onOpenLicense,
  onPrimaryAction,
  onBrandClick,
}: TopPillChromeProps) {
  const activeItem =
    WORKBENCH_NAV_ITEMS.find((item) => item.id === activeTab) ?? WORKBENCH_NAV_ITEMS[0];

  const isLicensingWithoutPro = activeTab === "licensing" && !isProUnlocked;

  const handleThemeToggle = (e: MouseEvent<HTMLButtonElement>) => {
    toggleThemeWithReveal(e);
  };

  return (
    <header className="mb-5">
      {/* Desktop & Tablet Floating Pill Chrome (> 760px) */}
      <div className="hidden min-[761px]:flex min-h-[52px] items-center justify-between gap-3">
        {/* Left: Workspace Identity Pill */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex h-[48px] shrink-0 items-center gap-3 rounded-full bg-[var(--card)] pl-1.5 pr-4 text-left shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--card-2)]/75 cursor-pointer"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--rail)] text-[var(--lime)]">
            <BrandGlyph className="h-[18px] w-[18px]" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--ink)] whitespace-nowrap">
              <span>Billing Watchdog</span>
              <span className="rounded-full bg-[var(--card-2)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--muted)] tabular-nums">
                v2.4.3
              </span>
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] whitespace-nowrap">
              <span className="dv-live-dot" aria-hidden="true" />
              <span>0-Egress · Client-Side Cockpit</span>
            </span>
          </span>
        </button>

        {/* Center: Command Palette Quick-Jump Trigger Pill */}
        <button
          type="button"
          onClick={onOpenQuickJump}
          aria-label="Open quick jump search (Command K)"
          className="flex h-[48px] max-w-[460px] flex-1 items-center justify-between gap-3 rounded-full bg-[var(--card)] px-4 text-left shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--card-2)]/70 cursor-pointer min-w-[180px]"
        >
          <span className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-medium text-[var(--muted)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" strokeWidth={1.85} />
            <span className="truncate">Search tabs, 20 rules, SQL presets...</span>
          </span>
          <kbd
            aria-hidden="true"
            className="hidden lg:inline-flex shrink-0 items-center rounded-[8px] bg-[var(--card-2)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)]"
          >
            ⌘K
          </kbd>
        </button>

        {/* Right: Circular 44x44 Utilities + Unlock Pill + Single Leading Primary CTA */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Theme Toggle (44x44px) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={
                  resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                aria-pressed={resolvedTheme === "dark"}
                className="dv-icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--card)] text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--card-2)] cursor-pointer"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-[18px] w-[18px]" strokeWidth={1.85} />
                ) : (
                  <Moon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-rail)]">
              {resolvedTheme === "dark" ? "Light mode (Sage-Mist)" : "Dark mode (Pine-Obsidian)"}
            </TooltipContent>
          </Tooltip>

          {/* Calm-Motion Toggle (44x44px) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => toggleCalmMotion()}
                aria-label={calmMotion ? "Disable calm motion mode" : "Enable calm motion mode"}
                aria-pressed={motionMode === "calm"}
                className={cn(
                  "dv-icon-btn relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] cursor-pointer",
                  motionMode === "calm"
                    ? "bg-[var(--lime)] text-[var(--on-lime)] hover:bg-[var(--lime-2)]"
                    : "bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--card-2)]"
                )}
              >
                <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </button>
            </TooltipTrigger>
            <TooltipContent className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-rail)]">
              {motionMode === "calm"
                ? "Calm motion ON (animations paused)"
                : "Calm motion OFF (click to pause motion)"}
            </TooltipContent>
          </Tooltip>

          {/* Unlock Key / Pro Verified Pill */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onOpenLicense}
                aria-label={
                  isProUnlocked
                    ? "Pro Ed25519 license verified (Press L)"
                    : "Enter BWV2E license key to unlock Pro (Press L)"
                }
                className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--card)] px-3.5 text-[13px] font-semibold text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--card-2)] cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-2 rounded-full shrink-0",
                    isProUnlocked ? "bg-[var(--good)]" : "bg-[var(--warn)]"
                  )}
                />
                <KeyRound className="h-4 w-4 shrink-0 text-[var(--ink-2)]" strokeWidth={1.85} />
                <span className="hidden xl:inline whitespace-nowrap">
                  {isProUnlocked ? "Pro Verified" : "Unlock Key"}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-rail)]">
              {isProUnlocked ? "Pro Ed25519 License Verified (L)" : "Unlock Pro Key (L)"}
            </TooltipContent>
          </Tooltip>

          {/* Single Leading Primary Action Pill */}
          <button
            type="button"
            onClick={onPrimaryAction}
            className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[13.5px] font-semibold text-[var(--accent-ink)] shadow-[var(--shadow-card)] transition-colors duration-[150ms] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
          >
            {isLicensingWithoutPro ? (
              <>
                <KeyRound className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>Unlock Pro</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" strokeWidth={1.8} />
                <span>Run 50-Event Storm</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile Header (<= 760px) */}
      <div className="flex min-[761px]:hidden items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBrandClick}
            aria-label="Billing Watchdog — Storm Flight Recorder"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--lime)] text-[var(--on-lime)] cursor-pointer"
          >
            <BrandGlyph className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-[17px] font-semibold tracking-[-0.015em] text-[var(--ink)] leading-tight">
              {activeItem.shortTitle}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--muted)] tabular-nums">
              <span>v2.4.3</span>
              <span aria-hidden="true">·</span>
              <span>0-Egress</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenQuickJump}
            aria-label="Search modules and rules"
            className="dv-icon-btn flex h-11 w-11 items-center justify-center rounded-full bg-[var(--card)] text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="dv-icon-btn flex h-11 w-11 items-center justify-center rounded-full bg-[var(--card)] text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] cursor-pointer"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.85} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.85} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLicense}
            aria-label={isProUnlocked ? "Pro license verified" : "Unlock Pro key"}
            className="dv-icon-btn relative flex h-11 w-11 items-center justify-center rounded-full bg-[var(--card)] text-[var(--ink)] shadow-[var(--ring-card),var(--shadow-card)] cursor-pointer"
          >
            <KeyRound className="h-[18px] w-[18px]" strokeWidth={1.85} />
            <span
              aria-hidden="true"
              className={cn(
                "absolute right-2.5 top-2.5 h-2 w-2 rounded-full",
                isProUnlocked ? "bg-[var(--good)]" : "bg-[var(--warn)]"
              )}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
