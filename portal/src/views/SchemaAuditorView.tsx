import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Play,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getKernel, type SampleSqlPresetMode, type WatchdogKernelState } from "@/lib/kernel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AiDiffReview, type DiffLine, type FileChange } from "@/components/kokonutui/ai-diff-review";
import { LineNumberedCodeEditor } from "@/components/instruments/LineNumberedCodeEditor";
import { VaultLockCurtain } from "@/components/instruments/VaultLockCurtain";

interface SchemaAuditorViewProps {
  state: WatchdogKernelState;
}

const SAMPLE_FILES: Array<{
  mode: SampleSqlPresetMode;
  filename: string;
}> = [
  { mode: "vulnerable", filename: "Vulnerable SQL" },
  { mode: "rls_idor", filename: "Broken Org/RLS" },
  { mode: "nextjs", filename: "Next.js streamText" },
  { mode: "orm", filename: "Drizzle pgTable" },
  { mode: "prisma", filename: "Prisma Schema" },
  { mode: "hardened", filename: "Hardened SQL" },
];

function splitDiffLines(rawRemove: string, rawAdd: string): DiffLine[] {
  const out: DiffLine[] = [];
  for (const rLine of rawRemove.split("\n")) {
    if (rLine.trim()) out.push({ type: "remove", text: rLine });
  }
  for (const aLine of rawAdd.split("\n")) {
    if (aLine.trim()) out.push({ type: "add", text: aLine });
  }
  return out;
}

export function SchemaAuditorView({ state }: SchemaAuditorViewProps) {
  const kernel = getKernel();
  const { linter, isProLicenseUnlocked } = state;
  const [mobilePane, setMobilePane] = useState<"code" | "findings">("code");
  const [patchViewStep, setPatchViewStep] = useState<"all" | "step1" | "step2">("all");
  const [copiedKey, setCopiedKey] = useState<"all" | "step1" | "step2" | null>(null);

  const hasSplitConcurrentStep = Boolean(isProLicenseUnlocked && linter.patchStep2Concurrent);

  useEffect(() => {
    if (!hasSplitConcurrentStep && patchViewStep !== "all") {
      setPatchViewStep("all");
    }
  }, [hasSplitConcurrentStep, patchViewStep]);

  const criticalCount = linter.findings.filter((f) => f.sev === "CRITICAL").length;
  const highCount = linter.findings.filter((f) => f.sev === "HIGH").length;

  const diffFilePath =
    linter.sourceKind === "prisma"
      ? "prisma/schema.prisma"
      : linter.sourceKind === "drizzle"
        ? "src/db/schema.ts"
        : linter.isCodeMode
          ? "app/api/webhooks/stripe/route.ts"
          : "migrations/billing_schema.sql";

  const diffFiles: FileChange[] =
    linter.findings.length > 0
      ? [
          {
            path: `${diffFilePath} · Primary defect L${linter.findings[0].line} (${linter.findings.length} hunk${linter.findings.length === 1 ? "" : "s"})`,
            hunks: linter.findings.map((f) => ({
              start: f.line,
              lines: splitDiffLines(f.diffRemove, f.diffAdd),
            })),
          },
        ]
      : [];

  const handleCopy = (target: "all" | "step1" | "step2") => {
    const stepArg = target === "step1" ? 1 : target === "step2" ? 2 : undefined;
    const ok = kernel.copyPatch(stepArg);
    if (ok) {
      setCopiedKey(target);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const displayedPatchText =
    !isProLicenseUnlocked || patchViewStep === "all"
      ? linter.patchOutput
      : patchViewStep === "step1"
        ? linter.patchStep1Transactional || "-- No Step 1 transactional DDL needed for this input."
        : linter.patchStep2Concurrent || "-- No Step 2 CONCURRENTLY index needed for this input.";

  return (
    <div className="space-y-4">
      {/* Mobile Pane Switcher (< 1280px) */}
      <div className="dv-card flex flex-wrap items-center justify-between gap-2 p-3 xl:hidden">
        <div
          role="group"
          aria-label="Auditor pane view"
          className="inline-flex rounded-full bg-[var(--card-2)] p-1 shadow-[inset_0_0_0_1px_var(--line)]"
        >
          <button
            type="button"
            onClick={() => setMobilePane("code")}
            aria-pressed={mobilePane === "code"}
            className={cn(
              "rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap",
              mobilePane === "code"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--ink-2)]"
            )}
          >
            Source editor
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("findings")}
            aria-pressed={mobilePane === "findings"}
            className={cn(
              "rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap",
              mobilePane === "findings"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--ink-2)]"
            )}
          >
            Findings ({linter.findings.length})
          </button>
        </div>

        <span className="font-mono text-[11.5px] font-semibold text-[var(--good)] tabular-nums">
          &lt;{linter.lintMs}ms · offline
        </span>
      </div>

      {/* Asymmetric Option 06 Bento Split: Code Editor Left + Findings & Patch Bay Right */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        {/* Left Main Bento Card: Preset Pills + Obsidian Editor Bay */}
        <section
          aria-label="Source migration and route editor"
          className={cn(
            "dv-card flex flex-col gap-3.5 min-w-0",
            mobilePane === "findings" && "hidden xl:flex"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]">
                <FileCode2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
                  Offline Schema &amp; Route Auditor
                </h2>
                <p className="text-[13px] font-medium text-[var(--muted)]">
                  Paste SQL, Drizzle, Prisma, or Next.js routes — checked in local browser memory
                </p>
              </div>
            </div>

            <Badge variant="ok" className="hidden sm:inline-flex font-mono">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Offline · &lt;{linter.lintMs}ms</span>
            </Badge>
          </div>

          {/* Preset Selector Pills (44px coarse target via .dv-chip) */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sample migration presets">
            {SAMPLE_FILES.map((sample) => {
              const active = linter.activePreset === sample.mode;
              return (
                <button
                  key={sample.mode}
                  type="button"
                  onClick={() => kernel.loadSampleSql(sample.mode)}
                  aria-pressed={active}
                  className={cn(
                    "dv-chip inline-flex items-center rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors duration-[150ms] cursor-pointer whitespace-nowrap",
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--card-2)] text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)] hover:bg-[var(--solid-2)] hover:text-[var(--ink)]"
                  )}
                >
                  {sample.filename}
                </button>
              );
            })}
          </div>

          {/* Obsidian Line-Numbered Code Bay */}
          <LineNumberedCodeEditor
            id="sql-input"
            label="Input SQL Migration, Drizzle/Prisma Schema, or TypeScript Route"
            value={linter.sqlInput}
            onChange={(val) => kernel.setSqlInput(val)}
            findings={linter.findings}
          />

          {/* Single Leading Primary CTA + Secondary Utilities */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <Button size="pill" onClick={() => kernel.runSqlLinter()}>
              <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.8} />
              <span>Run Offline Audit</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" className="h-10 rounded-full px-4" onClick={() => handleCopy("all")}>
                {copiedKey === "all" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--good)]" strokeWidth={2} />
                    <span>Copied Patch</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Copy SQL Patch</span>
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" className="h-10 rounded-full px-4" onClick={() => kernel.downloadPatch()}>
                <Download className="h-3.5 w-3.5" strokeWidth={1.9} />
                <span>Download .sql</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Right Column: Hairline Findings Feed + Obsidian Patch Bay */}
        <div
          className={cn(
            "flex flex-col gap-4 min-w-0",
            mobilePane === "code" && "hidden xl:flex"
          )}
        >
          {/* Top Card: Findings Feed + Instant Hunk Diff */}
          <section aria-label="Static audit findings" className="dv-card flex flex-col gap-3.5 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
                  {linter.sourceKind === "prisma"
                    ? "Prisma Schema Billing Audit"
                    : linter.sourceKind === "drizzle"
                      ? "Drizzle ORM pgTable Billing Audit"
                      : linter.isCodeMode
                        ? "TypeScript & AI Stream Route Audit"
                        : "PostgreSQL, Org-RLS & RPC Audit"}
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                  {linter.findings.length === 0
                    ? "All checked schema, ORM, and tenant isolation invariants passed."
                    : "Flagged structural billing holes before webhooks or LLM traffic hit production."}
                </p>
              </div>

              {linter.findings.length === 0 ? (
                <Badge variant="ok">Pass · 0 defects</Badge>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  {criticalCount > 0 && <Badge variant="leak">{criticalCount} Critical</Badge>}
                  {highCount > 0 && <Badge variant="warn">{highCount} High</Badge>}
                </div>
              )}
            </div>

            {linter.findings.length === 0 ? (
              <div className="flex items-start gap-3 rounded-[16px] bg-[var(--good-soft)] p-4 text-[var(--good)]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
                <div>
                  <h3 className="text-[14px] font-semibold">
                    All checked schema and tenant RLS invariants passed
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.45] text-[var(--ink-2)]">
                    Integer money storage, non-negative wallet checks, unconditional webhook
                    uniqueness, and tenant Row-Level Security verified.
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-h-[290px] overflow-y-auto sheet-scroll divide-y divide-[var(--line)] pr-1">
                {linter.findings.map((f, idx) => (
                  <article key={`${f.code}-${f.line}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Badge variant={f.sev === "HIGH" ? "warn" : "leak"}>{f.sev}</Badge>
                        <h3 className="text-[13.5px] font-semibold leading-snug text-[var(--ink)]">
                          {f.title}
                        </h3>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[var(--muted)] tabular-nums shrink-0">
                        Line {f.line}
                      </span>
                    </div>

                    {/* Allow 2-line wrapping on actionable alert subtitles (FIX-06) */}
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.45] text-[var(--muted)]">
                      {f.msg}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-[7px] bg-[var(--card-2)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-2)] shadow-[inset_0_0_0_1px_var(--line)]">
                        {f.code}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--muted)] truncate">
                        {f.table}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {diffFiles.length > 0 && <AiDiffReview files={diffFiles} />}
          </section>

          {/* Bottom Card: Obsidian Supabase Studio-Safe Split Patch Bay */}
          <section
            aria-label="Generated remediation SQL patch"
            className="dv-dark-surface flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-[var(--rail)] text-[var(--on-rail)] shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <label
                htmlFor="patch-output"
                className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--on-rail)] min-w-0"
              >
                <TerminalSquare className="h-4 w-4 text-[var(--lime)] shrink-0" strokeWidth={1.9} />
                <span className="truncate">Supabase Studio-Safe Split Patch</span>
              </label>
              <Badge variant={isProLicenseUnlocked ? "lime" : "warn"}>
                {isProLicenseUnlocked ? "Pro unlocked" : "Pro key required"}
              </Badge>
            </div>

            {hasSplitConcurrentStep && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/20 px-4 py-2">
                <div className="inline-flex flex-wrap rounded-full bg-white/[0.08] p-1 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPatchViewStep("all")}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-semibold cursor-pointer",
                      patchViewStep === "all"
                        ? "bg-[var(--lime)] text-[var(--on-lime)]"
                        : "text-[#c8cec1]"
                    )}
                  >
                    Combined
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatchViewStep("step1")}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-semibold cursor-pointer",
                      patchViewStep === "step1"
                        ? "bg-[var(--lime)] text-[var(--on-lime)]"
                        : "text-[#c8cec1]"
                    )}
                  >
                    Step 1 · Transactional
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatchViewStep("step2")}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-semibold cursor-pointer",
                      patchViewStep === "step2"
                        ? "bg-[var(--lime)] text-[var(--on-lime)]"
                        : "text-[#c8cec1]"
                    )}
                  >
                    Step 2 · CONCURRENTLY
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button variant="bay" size="sm" onClick={() => handleCopy("step1")} className="h-7 px-2.5 text-[11px]">
                    {copiedKey === "step1" ? "Copied Step 1" : "Copy Step 1"}
                  </Button>
                  <Button variant="bay" size="sm" onClick={() => handleCopy("step2")} className="h-7 px-2.5 text-[11px]">
                    {copiedKey === "step2" ? "Copied Step 2" : "Copy Step 2"}
                  </Button>
                </div>
              </div>
            )}

            <textarea
              id="patch-output"
              readOnly
              value={displayedPatchText}
              rows={8}
              className="w-full resize-none border-0 bg-transparent p-4 font-mono text-[12px] leading-[1.6] text-[#dde2d6] bay-scroll whitespace-pre-wrap break-words"
            />

            {!isProLicenseUnlocked && linter.findings.length > 0 && (
              <VaultLockCurtain
                diagnosticSummary={`${linter.findings.length} remediation hunk(s) ready`}
                onUnlockClick={() => kernel.setLicenseDrawerOpen(true)}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
