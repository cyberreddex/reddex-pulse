import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { listPublishedStories } from "@/lib/data/public-queries";
import { StoryCard } from "@/components/news/story-card";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await db.query.categories.findFirst({
    where: eq(categories.slug, slug),
  });
  if (!cat) {
    return {
      title: "Category Not Found",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${cat.name} — Cybersecurity News`,
    description: cat.description,
    alternates: { canonical: `/category/${cat.slug}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = await db.query.categories.findFirst({
    where: eq(categories.slug, slug),
  });
  if (!cat) notFound();

  const { items } = await listPublishedStories({
    categorySlug: cat.slug,
    pageSize: 24,
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#36D9E8]">
          Intelligence Desk
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          {cat.name}
        </h1>
        <p className="max-w-2xl text-sm text-[#A6AFBA]">{cat.description}</p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title={`No published stories in ${cat.name} yet`}
          description="Verified dispatches assigned to this desk appear automatically as matching reports arrive from our monitored sources."
          actionLabel="Browse All News"
          actionHref="/news"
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
