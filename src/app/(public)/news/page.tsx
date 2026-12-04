import type { Metadata } from "next";
import Link from "next/link";
import { listCategoriesWithCounts, listPublishedStories } from "@/lib/data/public-queries";
import { StoryCard } from "@/components/news/story-card";
import { EmptyState } from "@/components/ui/empty-state";
import { triggerBackgroundSyncIfStale } from "@/lib/workflow/auto-scheduler";

export const metadata: Metadata = {
  title: "All Cybersecurity News",
  description:
    "Browse all source-validated cybersecurity news, vulnerability disclosures, and threat reports with primary source attribution.",
  alternates: { canonical: "/news" },
};

export const dynamic = "force-dynamic";

export default async function AllNewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>;
}) {
  triggerBackgroundSyncIfStale();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const sort = sp.sort === "importance" ? "importance" : "latest";
  const categorySlug = sp.category || undefined;

  const [{ items, totalItems }, categories] = await Promise.all([
    listPublishedStories({ page, pageSize: 15, categorySlug, sort }),
    listCategoriesWithCounts(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / 15));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
          Verified News Wire
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          All Cybersecurity News
        </h1>
        <p className="max-w-2xl text-sm text-[#A6AFBA]">
          Every report is normalized from trusted cybersecurity publishers,
          enriched with simple and technical explanations, and validated through
          automated source-reliability and anti-hallucination gates.
        </p>

        {/* Category & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
          <div className="flex flex-wrap gap-1.5">
            <Link
              href={`/news?sort=${sort}`}
              className={`rounded-[2px] border px-3 py-1 font-mono text-xs transition-colors ${
                !categorySlug
                  ? "border-[#B6FF56] bg-[#B6FF56]/15 text-[#B6FF56]"
                  : "border-[#1D2833] bg-[#0E1318] text-[#A6AFBA] hover:text-[#F4F7F8]"
              }`}
            >
              All Desks
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/news?category=${cat.slug}&sort=${sort}`}
                className={`rounded-[2px] border px-3 py-1 font-mono text-xs transition-colors ${
                  categorySlug === cat.slug
                    ? "border-[#36D9E8] bg-[#36D9E8]/15 text-[#36D9E8]"
                    : "border-[#1D2833] bg-[#0E1318] text-[#A6AFBA] hover:text-[#F4F7F8]"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-[#6E7B8A]">Sort:</span>
            <Link
              href={`/news?${categorySlug ? `category=${categorySlug}&` : ""}sort=latest`}
              className={sort === "latest" ? "text-[#B6FF56] underline" : "text-[#A6AFBA] hover:text-[#F4F7F8]"}
            >
              Latest
            </Link>
            <span className="text-[#2A3948]">/</span>
            <Link
              href={`/news?${categorySlug ? `category=${categorySlug}&` : ""}sort=importance`}
              className={sort === "importance" ? "text-[#B6FF56] underline" : "text-[#A6AFBA] hover:text-[#F4F7F8]"}
            >
              Importance
            </Link>
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title="No published stories match this view"
          description="No verified stories match the selected desk filter yet. The autonomous pipeline continuously fetches and publishes new reports from trusted cybersecurity feeds."
          actionLabel="View All Desks"
          actionHref="/news"
          secondaryLabel="Open Rapid Pulse Deck"
          secondaryHref="/pulse"
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((story, idx) => (
              <StoryCard key={story.id} story={story} index={idx} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-[#1D2833] pt-6 font-mono text-xs"
            >
              <span className="text-[#6E7B8A]">
                Page {page} of {totalPages} ({totalItems} reports)
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/news?${categorySlug ? `category=${categorySlug}&` : ""}sort=${sort}&page=${page - 1}`}
                    className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8] hover:border-[#B6FF56]"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/news?${categorySlug ? `category=${categorySlug}&` : ""}sort=${sort}&page=${page + 1}`}
                    className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8] hover:border-[#B6FF56]"
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
