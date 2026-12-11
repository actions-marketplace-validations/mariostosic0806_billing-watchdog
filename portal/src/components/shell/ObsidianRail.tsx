import { type KeyboardEvent, useRef } from "react";
import { m } from "motion/react";
import {
  Activity,
  FileCode2,
  GitCompareArrows,
  Github,
  KeyRound,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type WorkbenchTabId = "storm" | "auditor" | "reconciler" | "licensing";

export interface RailNavItem {
  id: WorkbenchTabId;
  code: string;
  shortcut: string;
  title: string;
  shortTitle: string;
  icon: LucideIcon;
}

export const WORKBENCH_NAV_ITEMS: RailNavItem[] = [
  {
    id: "storm",
    code: "01",
    shortcut: "1",
    title: "Storm Flight Recorder",
    shortTitle: "Storm",
    icon: Activity,
  },
  {
    id: "auditor",
    code: "02",
    shortcut: "2",
    title: "Schema & Route Auditor",
    shortTitle: "Auditor",
    icon: FileCode2,
  },
  {
    id: "reconciler",
    code: "03",
    shortcut: "3",
    title: "Drift Reconciler",
    shortTitle: "Reconciler",
    icon: GitCompareArrows,
  },
  {
    id: "licensing",
    code: "04",
    shortcut: "4",
    title: "Self-Hosted & Licensing",
    shortTitle: "Licensing",
    icon: PackageCheck,
  },
];

interface ObsidianRailProps {
  activeTab: WorkbenchTabId;
  onSelectTab: (tab: WorkbenchTabId) => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  calmMotion: boolean;
  isProUnlocked: boolean;
  onOpenLicense: () => void;
  onOpenQuickJump: () => void;
  badgeCounts: Partial<Record<WorkbenchTabId, number>>;
}

export function BrandGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-6", className)}
    >
      <path
        d="M4 12.5h3.5l2.2-5.5 2.8 10 2.3-4.5H20"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ObsidianRail({
  activeTab,
  onSelectTab,
  expanded,
  onToggleExpanded,
  calmMotion,
  isProUnlocked,
  onOpenLicense,
  onOpenQuickJump,
  badgeCounts,
}: ObsidianRailProps) {
  const desktopBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleTablistKeyDown = (
    e: KeyboardEvent<HTMLDivElement>,
    orientation: "vertical" | "horizontal"
  ) => {
    const idx = WORKBENCH_NAV_ITEMS.findIndex((item) => item.id === activeTab);
    if (idx === -1) return;

    const prevKey = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";
    const nextKey = orientation === "vertical" ? "ArrowDown" : "ArrowRight";

    let nextIdx = -1;
    if (e.key === nextKey) nextIdx = (idx + 1) % WORKBENCH_NAV_ITEMS.length;
    else if (e.key === prevKey)
      nextIdx = (idx - 1 + WORKBENCH_NAV_ITEMS.length) % WORKBENCH_NAV_ITEMS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = WORKBENCH_NAV_ITEMS.length - 1;

    if (nextIdx !== -1) {
      e.preventDefault();
      const target = WORKBENCH_NAV_ITEMS[nextIdx];
      onSelectTab(target.id);
      const refMap = orientation === "vertical" ? desktopBtnRefs.current : mobileBtnRefs.current;
      refMap[target.id]?.focus();
    }
  };

  const pillTransition = calmMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <>
      {/* Desktop Floating Obsidian Pill Rail */}
      <aside
        aria-label="Primary workspace navigation"
        data-expanded={expanded ? "true" : "false"}
        className="dv-rail dv-dark-surface select-none"
      >
        {/* Top Volt-Lime Brand Emblem */}
        <div
          className={cn(
            "flex items-center gap-3 pb-4",
            expanded ? "px-1" : "justify-center"
          )}
        >
          <button
            type="button"
            onClick={() => onSelectTab("storm")}
            aria-label="Billing Watchdog — Return to Storm Flight Recorder"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--lime)] text-[var(--on-lime)] transition-transform duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] cursor-pointer"
          >
            <BrandGlyph className="h-6 w-6" />
          </button>

          {expanded && (
            <div className="min-w-0 overflow-hidden">
              <div className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[var(--on-rail)]">
                Billing Watchdog
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#a7afa0] tabular-nums">
                <span>v2.4.3</span>
                <span aria-hidden="true">·</span>
                <span>0-Egress</span>
              </div>
            </div>
          )}
        </div>

        {/* 4 Primary Modules */}
        <div
          role="tablist"
          aria-label="Billing Watchdog modules"
          aria-orientation="vertical"
          onKeyDown={(e) => handleTablistKeyDown(e, "vertical")}
          className="flex flex-1 flex-col gap-1.5"
        >
          {WORKBENCH_NAV_ITEMS.map((item) => {
            const active = item.id === activeTab;
            const Icon = item.icon;
            const count = badgeCounts[item.id] ?? 0;

            const navButton = (
              <button
                key={item.id}
                ref={(el) => {
                  desktopBtnRefs.current[item.id] = el;
                }}
                id={`rail-tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${item.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  "group relative flex h-[50px] items-center rounded-[16px] text-[13.5px] font-semibold transition-colors duration-[150ms] cursor-pointer",
                  expanded ? "w-full justify-start gap-3 px-3" : "mx-auto w-[56px] justify-center",
                  active
                    ? "text-[var(--on-lime)]"
                    : "text-[#c8cec1] hover:bg-white/[0.07] hover:text-[var(--on-rail)]"
                )}
              >
                {active && (
                  <m.span
                    layoutId="active-rail-pill"
                    aria-hidden="true"
                    transition={pillTransition}
                    className="absolute inset-0 rounded-[16px] bg-[var(--lime)]"
                  />
                )}

                <span className="relative z-10 flex shrink-0 items-center justify-center">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>

                {expanded && (
                  <span className="relative z-10 flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span className="truncate">{item.shortTitle}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {count > 0 && (
                        <span
                          className={cn(
                            "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none tabular-nums",
                            active
                              ? "bg-[var(--rail)] text-[var(--lime)]"
                              : "bg-[var(--lime)] text-[var(--on-lime)]"
                          )}
                        >
                          {count}
                        </span>
                      )}
                      <span
                        className={cn(
                          "font-mono text-[11px] tabular-nums",
                          active ? "text-[var(--on-lime)]/75" : "text-[#9ca495]"
                        )}
                      >
                        {item.code}
                      </span>
                    </span>
                  </span>
                )}

                {!expanded && count > 0 && (
                  <span
                    aria-label={`${count} active findings`}
                    className={cn(
                      "absolute right-1.5 top-1.5 z-10 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full px-1 font-mono text-[11px] font-bold leading-none tabular-nums",
                      active
                        ? "bg-[var(--rail)] text-[var(--lime)] ring-1 ring-[var(--on-lime)]/25"
                        : "bg-[var(--lime)] text-[var(--on-lime)]"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );

            if (expanded) {
              return navButton;
            }

            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={12}
                  className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-rail)] shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--lime)]">{item.code}</span>
                    <span>{item.title}</span>
                    <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#c8cec1]">
                      {item.shortcut}
                    </kbd>
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* Bottom Utility Stack: GitHub, Expand Toggle (>= 44x44px), License Badge */}
        <div className="mt-auto flex flex-col gap-2 pt-3 border-t border-white/[0.1]">
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href="https://github.com/mariostosic0806/billing-watchdog"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Billing Watchdog GitHub repository"
                className={cn(
                  "flex h-11 items-center rounded-[14px] text-[13px] font-semibold text-[#c8cec1] transition-colors duration-[150ms] hover:bg-white/[0.08] hover:text-[var(--on-rail)]",
                  expanded ? "w-full justify-start gap-3 px-3" : "mx-auto w-11 justify-center"
                )}
              >
                <Github className="h-[19px] w-[19px] shrink-0" strokeWidth={1.75} />
                {expanded && <span className="truncate">GitHub Action</span>}
              </a>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent
                side="right"
                sideOffset={12}
                className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-rail)]"
              >
                GitHub Repository (MIT Action)
              </TooltipContent>
            )}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleExpanded}
                aria-expanded={expanded}
                aria-label={expanded ? "Collapse navigation rail" : "Expand navigation rail"}
                className={cn(
                  "flex h-11 items-center rounded-[14px] text-[13px] font-semibold text-[#c8cec1] transition-colors duration-[150ms] hover:bg-white/[0.08] hover:text-[var(--on-rail)] cursor-pointer",
                  expanded ? "w-full justify-start gap-3 px-3" : "mx-auto w-11 justify-center"
                )}
              >
                {expanded ? (
                  <PanelLeftClose className="h-[19px] w-[19px] shrink-0" strokeWidth={1.75} />
                ) : (
                  <PanelLeftOpen className="h-[19px] w-[19px] shrink-0" strokeWidth={1.75} />
                )}
                {expanded && <span className="truncate">Collapse rail</span>}
              </button>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent
                side="right"
                sideOffset={12}
                className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-rail)]"
              >
                Expand sidebar labels
              </TooltipContent>
            )}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onOpenLicense}
                aria-label={
                  isProUnlocked
                    ? "Self-Hosted Pro Ed25519 license verified"
                    : "Open Pro license key unlock drawer"
                }
                className={cn(
                  "flex h-11 items-center rounded-full transition-colors duration-[150ms] cursor-pointer",
                  expanded ? "w-full justify-start gap-2.5 px-2.5" : "mx-auto w-11 justify-center",
                  isProUnlocked
                    ? "bg-[var(--lime)] text-[var(--on-lime)] hover:bg-[var(--lime-2)]"
                    : "bg-white/[0.1] text-[var(--on-rail)] hover:bg-white/[0.16]"
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/15 font-mono text-[11px] font-bold">
                  {isProUnlocked ? "PRO" : <KeyRound className="h-3.5 w-3.5" strokeWidth={1.9} />}
                </span>
                {expanded && (
                  <span className="truncate text-[12.5px] font-semibold">
                    {isProUnlocked ? "Pro Verified" : "Unlock Pro Key"}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent
                side="right"
                sideOffset={12}
                className="rounded-[10px] border border-white/15 bg-[var(--rail)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-rail)]"
              >
                {isProUnlocked ? "Pro License Verified (L)" : "Unlock Ed25519 Pro Key (L)"}
              </TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>

      {/* Mobile Floating Obsidian Pill Dock (<= 760px) */}
      <nav aria-label="Mobile workspace dock" className="dv-mobile-dock dv-dark-surface select-none">
        <div
          role="tablist"
          aria-label="Billing Watchdog mobile tabs"
          aria-orientation="horizontal"
          onKeyDown={(e) => handleTablistKeyDown(e, "horizontal")}
          className="flex items-center gap-1"
        >
          {WORKBENCH_NAV_ITEMS.map((item) => {
            const active = item.id === activeTab;
            const Icon = item.icon;
            const count = badgeCounts[item.id] ?? 0;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  mobileBtnRefs.current[item.id] = el;
                }}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${item.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  "relative flex min-w-[64px] h-[52px] flex-col items-center justify-center gap-0.5 rounded-full px-2.5 transition-colors duration-[150ms] cursor-pointer",
                  active ? "text-[var(--on-lime)]" : "text-[#c8cec1] hover:text-[var(--on-rail)]"
                )}
              >
                {active && (
                  <m.span
                    layoutId="active-mobile-dock-pill"
                    aria-hidden="true"
                    transition={pillTransition}
                    className="absolute inset-0 rounded-full bg-[var(--lime)]"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                  {!active && count > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-1 h-2 w-2 rounded-full bg-[var(--lime)]"
                    />
                  )}
                </span>
                <span className="relative z-10 text-[11px] font-semibold leading-none">
                  {item.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenQuickJump}
          aria-label="Open quick jump command palette"
          className="flex min-w-[56px] h-[52px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[#c8cec1] transition-colors duration-[150ms] hover:bg-white/[0.08] hover:text-[var(--on-rail)] cursor-pointer"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={1.85} />
          <span className="text-[11px] font-semibold leading-none">Jump</span>
        </button>
      </nav>
    </>
  );
}
