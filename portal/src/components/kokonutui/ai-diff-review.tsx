import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface DiffLine {
  type: "add" | "remove" | "context";
  text: string;
}

export interface DiffHunk {
  start: number;
  lines: DiffLine[];
}

export interface FileChange {
  path: string;
  hunks: DiffHunk[];
}

interface AiDiffReviewProps {
  files: FileChange[];
  className?: string;
}

export function AiDiffReview({ files, className }: AiDiffReviewProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  return (
    <div
      className={cn(
        "dv-dark-surface rounded-[var(--radius-tile)] bg-[var(--rail)] text-[var(--on-rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] overflow-hidden font-mono text-[11.5px]",
        className
      )}
    >
      {files.map((file, idx) => {
        const isClosed = Boolean(collapsed[file.path]);
        return (
          <div key={file.path} className={cn(idx > 0 && "border-t border-white/10")}>
            <button
              type="button"
              onClick={() =>
                setCollapsed((prev) => ({ ...prev, [file.path]: !prev[file.path] }))
              }
              aria-expanded={!isClosed}
              className="flex min-h-[38px] w-full items-center justify-between gap-2 bg-white/[0.06] px-3.5 py-2 text-left text-[11.5px] font-semibold text-[var(--on-rail)] transition-colors duration-[150ms] hover:bg-white/[0.1] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ChevronRight
                  className={cn(
                    "h-3.5 w-3.5 text-[var(--lime)] transition-transform duration-[150ms] shrink-0",
                    !isClosed && "rotate-90"
                  )}
                  strokeWidth={2}
                />
                <span className="truncate">{file.path}</span>
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#c8cec1] shrink-0">
                Diff preview
              </span>
            </button>

            {!isClosed && (
              <div className="divide-y divide-white/[0.07] overflow-x-auto bay-scroll">
                {file.hunks.map((hunk, hIdx) => (
                  <div key={hIdx} className="py-1.5">
                    {hunk.lines.map((line, lIdx) => {
                      const cleanText = line.text.replace(/^[+-]\s?/, "");
                      const prefix = line.type === "remove" ? "-" : line.type === "add" ? "+" : " ";
                      return (
                        <div
                          key={lIdx}
                          className={cn(
                            "flex items-start gap-2.5 px-3.5 py-0.5 leading-[1.5] whitespace-pre-wrap break-all sm:break-normal",
                            line.type === "remove" && "bg-[#3b1815] text-[#ffb09f]",
                            line.type === "add" && "bg-[#152f1c] text-[#8fe29b]",
                            line.type === "context" && "text-[#cdd3c6]"
                          )}
                        >
                          <span className="w-6 shrink-0 select-none text-right text-[11px] text-[#9aa293] tabular-nums">
                            {hunk.start}
                          </span>
                          <span className="w-3 shrink-0 select-none font-bold">{prefix}</span>
                          <span className="min-w-0 flex-1">{cleanText}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
