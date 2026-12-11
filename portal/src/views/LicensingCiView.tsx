import { useState } from "react";
import {
  Check,
  Copy,
  FileText,
  KeyRound,
  Map,
  PackageCheck,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { getKernel } from "@/lib/kernel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface LicensingCiViewProps {
  onOpenAuditor: () => void;
}

const GITHUB_ACTION_YAML = [
  "# .github/workflows/billing-watchdog.yml",
  "- uses: mariostosic0806/billing-watchdog@v2.4.3",
  "  with:",
  "    command: verify-ci",
  "    sql-path: supabase/migrations/001_billing.sql",
  "    sarif-file: billing-watchdog.sarif",
  "    agent-fix-file: billing-agent-fix.md",
].join("\n");

export function LicensingCiView({ onOpenAuditor }: LicensingCiViewProps) {
  const kernel = getKernel();
  const [copiedYaml, setCopiedYaml] = useState(false);

  const handleCopyYaml = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(GITHUB_ACTION_YAML);
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 1800);
    }
  };

  return (
    <div className="space-y-4">
      {/* 10-Second GitHub Action Quickstart Card */}
      <section aria-label="Self-hosted CI enforcement quickstart" className="dv-card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]">
              <PackageCheck className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
                  Self-Hosted CI Enforcement &amp; Commercial Source Licensing
                </h2>
                <Badge variant="ok" className="font-mono">
                  MIT GitHub Action @v2.4.3
                </Badge>
              </div>
              <p className="mt-1 text-[13px] leading-[1.45] text-[var(--muted)]">
                Your production <code className="font-mono text-[12px] text-[var(--ink)]">DATABASE_URL</code> and{" "}
                <code className="font-mono text-[12px] text-[var(--ink)]">STRIPE_RESTRICTED_KEY</code> stay inside your own runner.
              </p>
            </div>
          </div>

          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            <a
              href="billing-watchdog-cto-brief.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="dv-link-action inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-[var(--card-2)] px-3.5 text-[12.5px] font-semibold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors duration-[150ms] hover:bg-[var(--solid-2)] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-[var(--good)] shrink-0" strokeWidth={2} />
              <span>1-Page CTO Brief (PDF)</span>
            </a>

            <a
              href="billing-watchdog-failure-map.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="dv-link-action inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-[var(--card-2)] px-3.5 text-[12.5px] font-semibold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors duration-[150ms] hover:bg-[var(--solid-2)] whitespace-nowrap"
            >
              <Map className="h-3.5 w-3.5 text-[var(--info)] shrink-0" strokeWidth={2} />
              <span>1-Page Failure Map (PDF)</span>
            </a>
          </div>
        </div>

        {/* Obsidian Terminal Quickstart Bay */}
        <div className="dv-dark-surface overflow-hidden rounded-[18px] bg-[var(--rail)] text-[var(--on-rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
            <span className="inline-flex items-center gap-2 font-mono text-[12px] font-semibold text-[var(--on-rail)]">
              <TerminalSquare className="h-4 w-4 text-[var(--lime)] shrink-0" strokeWidth={1.9} />
              <span>10-second zero-credential PR gate (.github/workflows/billing-watchdog.yml)</span>
            </span>
            <Button variant="bay" size="sm" onClick={handleCopyYaml} className="h-8 px-3">
              {copiedYaml ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--lime)]" strokeWidth={2} />
                  <span>Copied YAML</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Copy YAML</span>
                </>
              )}
            </Button>
          </div>
          <pre className="m-0 overflow-x-auto bay-scroll p-4 font-mono text-[12.5px] leading-[1.65] text-[#eef1e8]">
            {GITHUB_ACTION_YAML}
          </pre>
        </div>
      </section>

      {/* 3 Option 06 Licensing Cards (Only Lifetime Team Featured with --night / --lime Focus) */}
      <section aria-label="License tiers" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: $0 MIT Action */}
        <article className="dv-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                Free PR Gate &amp; Diagnostic
              </h3>
              <Badge variant="neutral">MIT Open Source</Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-[32px] font-semibold leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
                $0
              </span>
              <span className="text-[13px] font-medium text-[var(--muted)]">/ MIT action</span>
            </div>
            <p className="mt-1.5 text-[13px] text-[var(--muted)]">
              Zero-credential static audit &amp; offline browser leak simulator
            </p>

            <ul className="mt-4 space-y-2.5 border-t border-[var(--line)] pt-4 text-[13px] text-[var(--ink-2)]">
              <li>
                GitHub Action <code className="font-mono text-[12px] text-[var(--ink)]">@v2.4.3</code> PR annotations
              </li>
              <li>OASIS SARIF 2.1.0 security tab export</li>
              <li>
                Prompt-injection-safe <code className="font-mono text-[12px] text-[var(--ink)]">--agent-fix-out</code>
              </li>
              <li>Drizzle, Prisma, SQL &amp; Next.js route checks</li>
              <li>
                Fail-closed <code className="font-mono text-[12px] text-[var(--ink)]">.mcp.json</code> lockfile verification
              </li>
            </ul>
          </div>

          <Button variant="outline" size="pill" className="mt-6 w-full" onClick={onOpenAuditor}>
            Open SQL &amp; ORM Auditor
          </Button>
        </article>

        {/* Card 2: $149 Lifetime Team (Single Featured Inverted Forecast-Style Card) */}
        <article className="dv-forecast-card dv-dark-surface flex flex-col justify-between p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[var(--on-night)]">
                Lifetime Team License
              </h3>
              <Badge variant="lime">Recommended</Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-[32px] font-semibold leading-none tracking-[-0.025em] text-[var(--lime)] tabular-nums">
                $149
              </span>
              <span className="text-[13px] font-medium text-[#c8cec1]">one-time (14,900c)</span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#c8cec1]">
              Perpetual self-hosted source + CI pack for your internal engineering team
            </p>

            <ul className="mt-4 space-y-2.5 border-t border-white/12 pt-4 text-[13px] text-[#eef1e8]">
              <li>
                Perpetual Ed25519 key (<code className="font-mono text-[11.5px] text-[var(--lime)]">BWV2E-LIFETIME_TEAM</code>)
              </li>
              <li>
                Full source: <code className="font-mono text-[12px]">state-machine.ts</code>,{" "}
                <code className="font-mono text-[12px]">webhook-firewall.ts</code>
              </li>
              <li>
                Multi-seat &amp; non-wallet <code className="font-mono text-[12px]">REPEATABLE READ</code> reconciler
              </li>
              <li>
                Live shadow-DB Cross-JWT RLS probe (<code className="font-mono text-[12px]">--probe-rls-url</code>)
              </li>
              <li>EU B2B VAT reverse-charge invoice via Polar.sh</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => kernel.startPolarCheckout("Lifetime Team License v2 ($149 One-Time)", 14900)}
            className="relative z-10 mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--lime)] px-5 text-[13.5px] font-semibold text-[var(--on-lime)] transition-colors duration-[150ms] hover:bg-[var(--lime-2)] cursor-pointer"
          >
            Buy Lifetime via Polar.sh ($149)
          </button>
        </article>

        {/* Card 3: $299 Agency & Client-Handover */}
        <article className="dv-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                Agency &amp; Client-Handover
              </h3>
              <Badge variant="warn">Unlimited MSAs</Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-[32px] font-semibold leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
                $299
              </span>
              <span className="text-[13px] font-medium text-[var(--muted)]">one-time (29,900c)</span>
            </div>
            <p className="mt-1.5 text-[13px] text-[var(--muted)]">
              Perpetual client-repo handover rights (<code className="font-mono text-[11.5px] text-[var(--ink)]">BWV2E-AGENCY_TEAM</code>)
            </p>

            <ul className="mt-4 space-y-2.5 border-t border-[var(--line)] pt-4 text-[13px] text-[var(--ink-2)]">
              <li>Everything in Lifetime Team (100% digital software)</li>
              <li>Embed SQL migrations, PL/pgSQL RPCs &amp; guards in unlimited client repos</li>
              <li>Royalty-free transfer of delivered repos to paid clients (Terms §3.2)</li>
              <li>Zero per-client license seats or recurring royalties</li>
              <li>Prohibits only standalone resale as a competing dev tool</li>
            </ul>
          </div>

          <Button
            variant="outline"
            size="pill"
            className="mt-6 w-full"
            onClick={() =>
              kernel.startPolarCheckout("Agency & Client-Handover License v2 ($299 One-Time)", 29900)
            }
          >
            Buy Agency License ($299)
          </Button>
        </article>
      </section>

      {/* MoR Guarantee & Instant Key Unlock Strip */}
      <section aria-label="Merchant of record guarantees" className="dv-card p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-[13px]">
          <div className="dv-card-recessed flex items-center gap-2.5 px-3.5 py-2.5 font-semibold text-[var(--ink)]">
            <ShieldCheck className="h-4 w-4 text-[var(--good)] shrink-0" strokeWidth={2} />
            <span>30-day money-back guarantee</span>
          </div>
          <div className="dv-card-recessed flex items-center px-3.5 py-2.5 font-medium text-[var(--ink-2)]">
            Polar.sh Merchant-of-Record (EU VAT &amp; US tax)
          </div>
          <div className="dv-card-recessed flex items-center px-3.5 py-2.5 font-medium text-[var(--ink-2)]">
            <span>
              Instant digital <code className="font-mono text-[12px] text-[var(--ink)]">BWV2E-...</code> key delivery
            </span>
          </div>
          <div className="dv-card-recessed flex items-center justify-between gap-2 px-3.5 py-2.5">
            <span className="font-medium text-[var(--muted)]">Already have a key?</span>
            <button
              type="button"
              onClick={() => kernel.setLicenseDrawerOpen(true)}
              className="dv-link-action inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] px-3 py-1 text-[12.5px] font-semibold text-[var(--info)] shadow-[inset_0_0_0_1px_var(--line-2)] hover:bg-[var(--solid-2)] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Unlock</span>
            </button>
          </div>
        </div>
      </section>

      {/* Audited Package Manifest Bento Card */}
      <section aria-label="Self-hosted package manifest" className="dv-card space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[length:var(--fs-lg)] font-semibold text-[var(--ink)]">
            Inside <code className="font-mono text-[14px]">billing-watchdog-pro-v2.zip</code>
          </h2>
          <Badge variant="ok">Self-Hosted TypeScript &amp; PL/pgSQL · Zero Cloud Lock-In</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-[13px]">
          <div className="dv-card-recessed divide-y divide-[var(--line)] overflow-hidden">
            <div className="p-3.5">
              <code className="font-mono font-semibold text-[var(--ink)]">
                src/state-machine.ts &amp; webhook-firewall.ts
              </code>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Native <code className="font-mono text-[12px] text-[var(--ink-2)]">Stripe.Event</code> parser, PL/pgSQL two-phase stream hold RPCs (<code className="font-mono text-[12px] text-[var(--ink-2)]">reserve_stream_credits</code>) &amp; multi-bucket conservation.
              </p>
            </div>
            <div className="p-3.5">
              <code className="font-mono font-semibold text-[var(--ink)]">
                src/watchdog.ts &amp; adapters.ts
              </code>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Read-only PostgreSQL snapshot adapter, B2B multi-seat/proration invoice math, optional non-wallet subscription mode &amp; bi-directional drift sync.
              </p>
            </div>
            <div className="p-3.5">
              <code className="font-mono font-semibold text-[var(--ink)]">src/circuit-breaker.ts</code>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Real <code className="font-mono text-[12px] text-[var(--ink-2)]">unit_amount</code> exposure math, negative overdraft quarantine &amp; direct <code className="font-mono text-[12px] text-[var(--ink-2)]">subscriptions.status = 'canceled'</code> cut-off.
              </p>
            </div>
          </div>

          <div className="dv-card-recessed divide-y divide-[var(--line)] overflow-hidden">
            <div className="p-3.5">
              <code className="font-mono font-semibold text-[var(--ink)]">
                src/code-scanner.ts, prooftwin-ci-gate.ts &amp; sarif.ts
              </code>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Drizzle/Prisma/FastAPI/Next.js scanner, live Cross-JWT RLS prober, fail-closed <code className="font-mono text-[12px] text-[var(--ink-2)]">.mcp.json</code> lockfile gate &amp; SARIF 2.1.0 output.
              </p>
            </div>
            <div className="p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <code className="font-mono font-semibold text-[var(--ink)]">test/*.test.ts</code>
                <span className="font-mono text-[11px] font-semibold text-[var(--good)]">
                  Deterministic Node test suite
                </span>
              </div>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Local CI webhook idempotency &amp; concurrency suite, 20x parallel burst, 50x AI stream race &amp; multi-tenant RLS verification.
              </p>
            </div>
            <div className="p-3.5">
              <code className="font-mono font-semibold text-[var(--ink)]">action.yml &amp; examples/</code>
              <p className="mt-1 leading-[1.45] text-[var(--muted)]">
                Ready-to-merge GitHub Actions CI/CD workflow &amp; Supabase Studio-safe PostgreSQL migration templates.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3 text-[12px] font-medium text-[var(--muted)]">
          <span>Mario Stosic · Individual Software Developer</span>
          <div className="flex flex-wrap items-center gap-3.5">
            <a href="terms.html" className="text-[var(--info)] hover:underline">
              terms.html
            </a>
            <a href="privacy.html" className="text-[var(--info)] hover:underline">
              privacy.html
            </a>
            <a href="refund-policy.html" className="text-[var(--info)] hover:underline">
              refund-policy.html
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
