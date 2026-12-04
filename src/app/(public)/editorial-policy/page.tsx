import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editorial & AI Transparency Policy",
  description:
    "How REDDEx Pulse verifies sources, governs AI-assisted drafting, prevents fabricated intelligence, and handles reader corrections.",
  alternates: { canonical: "/editorial-policy" },
};

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#36D9E8]">
          Standards & Accountability
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Editorial & AI Transparency Policy
        </h1>
      </header>

      <div className="space-y-6 text-sm leading-7 text-[#A6AFBA]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            1. Source Attribution & Copyright Respect
          </h2>
          <p>
            REDDEx Pulse collects metadata and public feed summaries only from
            verifiable cybersecurity publications, vendor security teams, and
            government agencies (such as CISA and NIST NVD). We never republish
            full copyrighted articles and always link prominently to the primary
            reporting organization.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            2. Automated Source-Validation & Publishing Gate
          </h2>
          <p>
            Every ingested item must pass an automated multi-check validation gate
            before publication: active OFFICIAL or HIGH-reliability source status,
            verifiable HTTPS canonical attribution, live structured AI confidence
            threshold, completeness checks, duplicate suppression, and automated
            CVE anti-hallucination verification. Any item that triggers a warning
            or fails a check is automatically quarantined for review rather than
            published, and every publication event is recorded in an immutable
            audit log.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            3. Anti-Hallucination & Evidence Verification
          </h2>
          <p>
            Our AI pipeline is strictly prohibited from fabricating CVE identifiers,
            CVSS scores, affected software versions, malware families, threat actor
            attribution, or Indicators of Compromise. Automated guards verify
            extracted CVE identifiers against source text and automatically block
            any story with anti-hallucination warnings from publishing.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            4. Corrections & Accountability
          </h2>
          <p>
            Every published article includes a &ldquo;Report Correction&rdquo; action.
            Submitted correction reports are logged with full timestamps alongside
            primary source links and immutable publication audit records.
          </p>
        </section>
      </div>
    </div>
  );
}
