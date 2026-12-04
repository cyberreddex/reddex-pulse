import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing use of the REDDEx Pulse cybersecurity news and intelligence platform.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#A6AFBA]">
          Legal Terms
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Terms of Service
        </h1>
      </header>

      <div className="space-y-6 text-sm leading-7 text-[#A6AFBA]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            1. Informational Purpose
          </h2>
          <p>
            REDDEx Pulse provides cybersecurity news summaries, vulnerability
            references, and defensive guidance for educational and informational
            purposes. Always consult official vendor advisories and your internal
            security engineering teams before applying production remediations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            2. Responsible & Lawful Use
          </h2>
          <p>
            Users agree not to abuse rate limits, attempt unauthorized access to
            platform APIs or infrastructure, or misuse vulnerability data
            for unauthorized intrusion.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            3. Third-Party Attribution
          </h2>
          <p>
            External source links lead to independent publishers and official
            government agencies. Trademarks, advisories, and original reporting
            belong to their respective owners.
          </p>
        </section>
      </div>
    </div>
  );
}
