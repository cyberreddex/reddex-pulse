import type { Metadata } from "next";
import { Radio } from "lucide-react";
import { listPublishedStories } from "@/lib/data/public-queries";
import { StoryCard } from "@/components/news/story-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Breaking Cyber News",
  description:
    "High-priority, source-validated breaking cybersecurity advisories, active zero-day exploitation alerts, and critical incidents.",
  alternates: { canonical: "/breaking" },
};

export const dynamic = "force-dynamic";

export default async function BreakingNewsPage() {
  const { items } = await listPublishedStories({
    breakingOnly: true,
    pageSize: 20,
    sort: "latest",
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#FF555D]">
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Priority Alert Wire</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Breaking Cybersecurity News
        </h1>
        <p className="max-w-2xl text-sm text-[#A6AFBA]">
          High-severity stories automatically promoted to the Breaking Wire
          (importance score 85+) due to active exploitation, emergency directives,
          or widespread enterprise impact.
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title="No active breaking alerts at this moment"
          description="Only stories explicitly marked Breaking by an authorized editor appear here. Browse the full verified news wire or inspect the Vulnerability Radar for newly added CISA KEV items."
          actionLabel="Explore All News"
          actionHref="/news"
          secondaryLabel="Vulnerability Radar"
          secondaryHref="/vulnerabilities"
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((story, idx) => (
            <StoryCard key={story.id} story={story} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
