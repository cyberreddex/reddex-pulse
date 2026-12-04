import type { Metadata } from "next";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, stories, storyEntities } from "@/lib/db/schema";
import { RapidPulseDeck } from "@/components/news/rapid-pulse-deck";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Rapid Pulse Deck — High-Velocity Cyber Briefings",
  description:
    "Inshorts-style rapid-fire cybersecurity news deck with instant Simple vs Technical mode switching, CVE badges, and verifiable primary source links.",
  alternates: { canonical: "/pulse" },
};

export const dynamic = "force-dynamic";

export default async function PulseDeckPage() {
  const rows = await db
    .select({
      story: stories,
      category: categories,
    })
    .from(stories)
    .leftJoin(categories, eq(stories.categoryId, categories.id))
    .where(eq(stories.editorialStatus, "PUBLISHED"))
    .orderBy(desc(stories.publishedAt), desc(stories.importanceScore))
    .limit(20);

  const ids = rows.map((r) => r.story.id);
  const cveRows =
    ids.length > 0
      ? await db
          .select({
            storyId: storyEntities.storyId,
            entityValue: storyEntities.entityValue,
          })
          .from(storyEntities)
          .where(inArray(storyEntities.storyId, ids))
      : [];

  const cveMap = new Map<string, string[]>();
  for (const r of cveRows) {
    if (!r.entityValue.toUpperCase().startsWith("CVE-")) continue;
    const arr = cveMap.get(r.storyId) ?? [];
    arr.push(r.entityValue);
    cveMap.set(r.storyId, arr);
  }

  const deckStories = rows.map(({ story, category }) => ({
    id: story.id,
    slug: story.slug,
    editorialHeadline: story.editorialHeadline,
    shortSummary: story.shortSummary,
    simpleExplanation: story.simpleExplanation,
    technicalBreakdown: story.technicalBreakdown,
    whyItMatters: story.whyItMatters,
    importanceScore: story.importanceScore,
    isBreaking: story.isBreaking,
    canonicalSourceUrl: story.canonicalSourceUrl,
    authorAttribution: story.authorAttribution,
    publishedAt: story.publishedAt?.toISOString() ?? null,
    category: category ? { name: category.name, slug: category.slug } : null,
    cves: cveMap.get(story.id) ?? [],
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <header className="mx-auto max-w-4xl space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
          High-Velocity Briefing Mode
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8]">
          Rapid Pulse Deck
        </h1>
        <p className="text-sm text-[#A6AFBA]">
          Swipe or press arrow keys to scan verified cybersecurity developments in
          seconds. Flip between Simple and Technical depth on any card.
        </p>
      </header>

      {deckStories.length === 0 ? (
        <div className="mx-auto max-w-4xl">
          <EmptyState
            title="No published stories in the Rapid Pulse Deck yet"
            description="Verified cybersecurity briefings populate here automatically as the live wire ingests new advisories."
            actionLabel="Browse Vulnerability Radar"
            actionHref="/vulnerabilities"
          />
        </div>
      ) : (
        <RapidPulseDeck stories={deckStories} />
      )}
    </div>
  );
}
