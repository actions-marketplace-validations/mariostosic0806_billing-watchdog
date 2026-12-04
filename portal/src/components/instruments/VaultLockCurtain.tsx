import { Lock, KeyRound } from "lucide-react";

interface VaultLockCurtainProps {
  diagnosticSummary: string;
  onUnlockClick: () => void;
}

export function VaultLockCurtain({ diagnosticSummary, onUnlockClick }: VaultLockCurtainProps) {
  return (
    <div className="dv-dark-surface flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#1e221b] px-4 py-3 text-[var(--on-rail)]">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--warn-soft)] text-[#f0b35a] shrink-0">
          <Lock className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <div className="text-[12.5px] font-semibold leading-snug text-[var(--on-rail)]">
            {diagnosticSummary}
          </div>
          <div className="mt-0.5 font-mono text-[11px] leading-snug text-[#c8cec1]">
            Executable SQL — REDACTED IN FREE DIAGNOSTIC MODE
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onUnlockClick}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--lime)] px-3.5 text-[12.5px] font-semibold text-[var(--on-lime)] transition-colors duration-[150ms] hover:bg-[var(--lime-2)] cursor-pointer whitespace-nowrap"
      >
        <KeyRound className="h-3.5 w-3.5" strokeWidth={2} />
        <span>Enter BWV2E Key</span>
      </button>
    </div>
  );
}
