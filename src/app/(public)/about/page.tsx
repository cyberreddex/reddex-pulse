import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Layers, Cpu, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "About REDDEx Pulse",
  description:
    "Learn about REDDEx Pulse's mission to deliver verifiable, dual-depth cybersecurity news and structured threat intelligence.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
          About the Publication
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          REDDEx Pulse — The Pulse of the Cyber World
        </h1>
        <p className="text-base leading-relaxed text-[#A6AFBA]">
          REDDEx Pulse is a cybersecurity media and intelligence platform engineered
          around one principle: make cybersecurity developments accessible to
          beginners without sacrificing technical accuracy for practitioners.
        </p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 space-y-2">
          <ShieldCheck className="h-5 w-5 text-[#B6FF56]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#F4F7F8]">
            Automated Source-Validated Publishing
          </h2>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">
            Every ingested report passes an 8-point automated validation gate—active
            OFFICIAL/HIGH source status, HTTPS attribution, confidence thresholds,
            duplicate suppression, and CVE anti-hallucination verification—before
            going live.
          </p>
        </div>

        <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 space-y-2">
          <Layers className="h-5 w-5 text-[#36D9E8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#F4F7F8]">
            Verifiable Primary Attribution
          </h2>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">
            Every published report preserves direct links to its original publisher,
            vendor advisory, CISA alert, or NVD record so readers can independently
            verify every claim.
          </p>
        </div>

        <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 space-y-2">
          <Cpu className="h-5 w-5 text-[#36D9E8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#F4F7F8]">
            Dual Reading Modes
          </h2>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">
            Switch effortlessly between Simple Explanation for students and
            decision-makers and Technical Breakdown for SOC analysts, incident
            responders, and security researchers.
          </p>
        </div>

        <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 space-y-2">
          <Users className="h-5 w-5 text-[#B6FF56]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#F4F7F8]">
            Open Read Access
          </h2>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">
            Critical security reporting should never be locked behind friction. All
            news, briefings, and vulnerability records are readable without an
            account; optional reader accounts enable bookmarks and history.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-[#1D2833] pt-6">
        <Link
          href="/editorial-policy"
          className="inline-flex h-10 items-center rounded-[3px] bg-[#B6FF56] px-5 text-xs font-semibold text-[#080B0D]"
        >
          Read Our Editorial Policy
        </Link>
        <Link
          href="/news"
          className="inline-flex h-10 items-center rounded-[3px] border border-[#2A3948] px-5 text-xs font-medium text-[#F4F7F8] hover:bg-[#111820]"
        >
          Explore Latest News
        </Link>
      </div>
    </div>
  );
}
