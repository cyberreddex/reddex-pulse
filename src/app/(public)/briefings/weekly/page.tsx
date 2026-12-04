import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, BookMarked } from "lucide-react";
import { listPublishedBriefings } from "@/lib/data/public-queries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { NewsletterForm } from "@/components/news/newsletter-form";
import { AudioBriefingPlayer } from "@/components/news/audio-briefing-player";
import { formatUtcTimestamp } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Weekly Cyber Briefing",
  description:
    "Weekly cybersecurity synthesis covering major breaches, vulnerability developments, threat campaigns, and industry defense trends.",
  alternates: { canonical: "/briefings/weekly" },
};

export const dynamic = "force-dynamic";

export default async function WeeklyBriefingPage() {
  const briefingsList = await listPublishedBriefings("WEEKLY", 10);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#36D9E8]">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Weekly Strategic Synthesis</span>
          </div>
          <Link
            href="/briefings/daily"
            className="font-mono text-xs text-[#B6FF56] hover:underline"
          >
            ← Switch to Daily Briefing
          </Link>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Weekly Cyber Briefing
        </h1>
        <p className="max-w-2xl text-sm text-[#A6AFBA]">
          Strategic weekly roundup of the highest-impact security stories,
          vulnerabilities, and threat campaigns — deduplicated and source-validated.
        </p>
      </header>

      {briefingsList.length === 0 ? (
        <EmptyState
          title="Next Weekly Briefing is compiling"
          description="Weekly Briefings compile and publish automatically from verified stories published across the past 7 days."
          actionLabel="View Daily Briefing"
          actionHref="/briefings/daily"
          secondaryLabel="Browse Latest News"
          secondaryHref="/news"
        />
      ) : (
        <div className="space-y-8">
          {briefingsList.map((briefing) => (
            <article
              key={briefing.id}
              className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 sm:p-8 space-y-6"
            >
              <div className="space-y-2 border-b border-[#1D2833] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="cyan">WEEKLY BRIEFING</Badge>
                    <span className="font-mono text-xs text-[#6E7B8A]">
                      Published {formatUtcTimestamp(briefing.publishedAt)}
                    </span>
                  </div>
                  <AudioBriefingPlayer
                    title={briefing.title}
                    text={`${briefing.executiveSummary} ${briefing.sections
                      .flatMap((s) =>
                        s.items.map((i) => `${i.headline}. ${i.summary}`)
                      )
                      .join(" ")}`}
                    label="Listen to Weekly Briefing"
                  />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F4F7F8]">
                  {briefing.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#A6AFBA]">
                  {briefing.executiveSummary}
                </p>
              </div>

              <div className="space-y-6">
                {briefing.sections.map((section, idx) => (
                  <section key={idx} className="space-y-3">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B6FF56]">
                      {section.heading}
                    </h3>
                    <ul className="space-y-3">
                      {section.items.map((item) => (
                        <li
                          key={item.storyId}
                          className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-4 space-y-1.5"
                        >
                          <Link
                            href={`/news/${item.slug}`}
                            className="font-display text-base font-semibold text-[#F4F7F8] hover:text-[#B6FF56]"
                          >
                            {item.headline}
                          </Link>
                          <p className="text-xs leading-relaxed text-[#A6AFBA]">
                            {item.summary}
                          </p>
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#36D9E8] hover:underline"
                          >
                            <span>Primary source</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      <NewsletterForm />
    </div>
  );
}
