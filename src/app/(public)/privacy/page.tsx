import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "REDDEx Pulse's data minimization practices for public readers, newsletter subscribers, and optional accounts.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#A6AFBA]">
          Privacy & Data Minimization
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Privacy Policy
        </h1>
      </header>

      <div className="space-y-6 text-sm leading-7 text-[#A6AFBA]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            1. Public Reading Without Tracking
          </h2>
          <p>
            You can browse all published REDDEx Pulse news, vulnerability records,
            threat intelligence references, and briefings without creating an
            account. We do not sell reader data or embed invasive third-party ad
            trackers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            2. Optional Reader Accounts & Newsletter
          </h2>
          <p>
            If you register an optional reader account or subscribe to briefings, we
            store only the minimum data needed to operate that feature: your email
            address, display name, scrypt-hashed password, bookmarks, reading mode
            preferences, and briefing cadence.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            3. Security & Retention
          </h2>
          <p>
            Session cookies are HttpOnly and SameSite-protected. Passwords are
            salted and hashed with scrypt and are never stored in plaintext.
            Autonomous ingestion and authentication events are recorded in
            security audit logs to protect platform integrity.
          </p>
        </section>
      </div>
    </div>
  );
}
