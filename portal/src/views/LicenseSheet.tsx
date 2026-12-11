import { KeyRound, ShieldAlert, ShieldCheck, ExternalLink } from "lucide-react";
import { getKernel, type WatchdogKernelState } from "@/lib/kernel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface LicenseSheetProps {
  state: WatchdogKernelState;
}

export function LicenseSheet({ state }: LicenseSheetProps) {
  const kernel = getKernel();
  const {
    licenseDrawerOpen,
    licenseKeyDraft,
    isProLicenseUnlocked,
    licenseStatusKind,
    licenseStatusText,
    polarNotice,
  } = state;

  return (
    <Sheet open={licenseDrawerOpen} onOpenChange={(open) => kernel.setLicenseDrawerOpen(open)}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--on-lime)]">
              <KeyRound className="h-4 w-4" strokeWidth={2} />
            </span>
            <SheetTitle>Self-Hosted Pro License &amp; Export Unlock</SheetTitle>
          </div>
          <SheetDescription>
            Offline cryptographic verification via browser WebCrypto Ed25519. Zero license telemetry leaves your browser.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 p-6 overflow-y-auto sheet-scroll">
          {/* Status Indicator (Unified with Polar.sh Fail-Closed Guidance when triggered) */}
          <div
            id="license-status-msg"
            role="status"
            aria-live="polite"
            className={
              licenseStatusKind === "ok"
                ? "rounded-[16px] bg-[var(--good-soft)] p-4 text-[var(--good)]"
                : licenseStatusKind === "error"
                  ? "rounded-[16px] bg-[var(--bad-soft)] p-4 text-[var(--bad)]"
                  : "rounded-[16px] bg-[var(--warn-soft)] p-4 text-[var(--warn)]"
            }
          >
            <div className="flex items-start gap-2.5">
              {isProLicenseUnlocked || licenseStatusKind === "ok" ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              )}
              <div className="min-w-0 flex-1 text-[13px] leading-snug space-y-1.5">
                {polarNotice ? (
                  <div className="polar-notice space-y-1.5">
                    <div className="font-semibold">
                      Polar.sh Merchant-of-Record Checkout ({polarNotice.itemName} —{" "}
                      {polarNotice.amountCents} integer cents)
                    </div>
                    <p className="text-[var(--ink-2)] leading-relaxed">
                      Live self-serve <code className="font-mono text-[11.5px]">buy.polar.sh</code> link is not yet published in this static build (fail-closed — zero unverified external payment redirects).
                    </p>
                    <a
                      href={polarNotice.mailtoHref}
                      className="inline-flex items-start gap-1.5 font-semibold text-[var(--info)] hover:underline break-words"
                    >
                      <span>
                        Request instant Polar.sh MoR checkout link / VAT invoice via{" "}
                        <span className="whitespace-nowrap">mariostosic@prime-tech.rs</span>
                      </span>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                    </a>
                  </div>
                ) : (
                  <>
                    <div className="font-semibold">
                      {isProLicenseUnlocked
                        ? "Commercial License Verified"
                        : licenseStatusKind === "ok"
                          ? "Polar.sh Checkout Completed"
                          : "Free Diagnostic Mode Active"}
                    </div>
                    <div className="break-words font-mono text-[11.5px] text-[var(--ink-2)]">
                      {licenseStatusText}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* License Key Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              kernel.unlockProPortal(licenseKeyDraft);
            }}
            className="space-y-3"
          >
            <div>
              <label
                htmlFor="license-key-input"
                className="mb-1.5 block text-[13px] font-semibold text-[var(--ink)]"
              >
                Signed Ed25519 License Key
              </label>
              <Input
                id="license-key-input"
                value={licenseKeyDraft}
                onChange={(e) => kernel.setLicenseKeyDraft(e.target.value)}
                placeholder="BWV2E-LIFETIME_TEAM-... or BWV2E-AGENCY_TEAM-..."
                className="font-mono break-all"
              />
            </div>

            <Button type="submit" size="pill" className="w-full">
              Unlock Pro Export
            </Button>
          </form>

          {/* Direct Purchase Actions (Integer Cents Only: 14900, 29900) */}
          <div className="border-t border-[var(--line)] pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--ink)]">
                Need a Commercial License?
              </span>
              <Badge variant="neutral">Polar.sh MoR</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {/* Featured Inverted Tile: Lifetime Team ($149) */}
              <div className="dv-dark-surface flex items-center justify-between gap-3 rounded-[18px] bg-[var(--night)] p-4 text-[var(--on-night)]">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[var(--on-night)]">
                    Lifetime Team License v2
                  </div>
                  <div className="mt-0.5 font-mono text-[11.5px] text-[#c8cec1] tabular-nums">
                    $149 one-time (14,900c)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    kernel.startPolarCheckout("Lifetime Team License v2 ($149 One-Time)", 14900)
                  }
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[var(--lime)] px-4 text-[13px] font-semibold text-[var(--on-lime)] transition-colors duration-[150ms] hover:bg-[var(--lime-2)] cursor-pointer"
                >
                  Buy $149
                </button>
              </div>

              {/* Secondary Recessed Tile: Agency ($299) */}
              <div className="dv-card-recessed flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                    Agency &amp; Client-Handover v2
                  </div>
                  <div className="mt-0.5 font-mono text-[11.5px] text-[var(--muted)] tabular-nums">
                    $299 one-time (29,900c) · Unlimited client repos
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-10 rounded-full px-4 shrink-0"
                  onClick={() =>
                    kernel.startPolarCheckout(
                      "Agency & Client-Handover License v2 ($299 One-Time)",
                      29900
                    )
                  }
                >
                  Buy $299
                </Button>
              </div>
            </div>

            <p className="text-[12px] text-[var(--muted)] leading-relaxed">
              30-day refund guarantee via Polar Software, Inc. See{" "}
              <a href="terms.html" className="text-[var(--info)] hover:underline">
                Terms (§3.2 Agency)
              </a>
              ,{" "}
              <a href="privacy.html" className="text-[var(--info)] hover:underline">
                Privacy
              </a>
              , and{" "}
              <a href="refund-policy.html" className="text-[var(--info)] hover:underline">
                Refund Policy
              </a>
              .
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
