import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookmarks } from "@/lib/db/schema";
import { getCurrentAuth } from "@/lib/auth/session";
import { getPublishedStoryBySlug } from "@/lib/data/public-queries";
import { ArticleReader } from "@/components/news/article-reader";
import { getEnv } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = await getPublishedStoryBySlug(slug);
  if (!story) return { title: "Story Not Found" };

  const canonical = `${getEnv().NEXT_PUBLIC_SITE_URL}/news/${story.slug}`;
  return {
    title: story.editorialHeadline,
    description: story.shortSummary,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title: story.editorialHeadline,
      description: story.shortSummary,
      publishedTime: story.publishedAt?.toISOString(),
      modifiedTime: story.updatedAt.toISOString(),
    },
    twitter: {
      card: "summary_large_image",
      title: story.editorialHeadline,
      description: story.shortSummary,
    },
  };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await getPublishedStoryBySlug(slug);
  if (!story) notFound();

  const auth = await getCurrentAuth();
  let initialBookmarked = false;
  if (auth) {
    const existing = await db.query.bookmarks.findFirst({
      where: and(eq(bookmarks.userId, auth.userId), eq(bookmarks.storyId, story.id)),
      columns: { id: true },
    });
    initialBookmarked = Boolean(existing);
  }

  const canonical = `${getEnv().NEXT_PUBLIC_SITE_URL}/news/${story.slug}`;

  // Authentic JSON-LD structured data (no fabricated authors or dates)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: story.editorialHeadline,
    description: story.shortSummary,
    mainEntityOfPage: canonical,
    datePublished: story.publishedAt?.toISOString(),
    dateModified: story.updatedAt.toISOString(),
    publisher: {
      "@type": "Organization",
      name: "REDDEx Pulse",
    },
    ...(story.authorAttribution
      ? {
          author: {
            "@type": "Organization",
            name: story.authorAttribution,
          },
        }
      : {}),
    isBasedOn: story.canonicalSourceUrl,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ArticleReader
        initialBookmarked={initialBookmarked}
        story={{
          id: story.id,
          slug: story.slug,
          editorialHeadline: story.editorialHeadline,
          originalHeadline: story.originalHeadline,
          shortSummary: story.shortSummary,
          fullExplanation: story.fullExplanation,
          simpleExplanation: story.simpleExplanation,
          technicalBreakdown: story.technicalBreakdown,
          whyItMatters: story.whyItMatters,
          whoIsAffected: story.whoIsAffected,
          defensiveRecommendations: story.defensiveRecommendations,
          factClassification: story.factClassification,
          importanceScore: story.importanceScore,
          isBreaking: story.isBreaking,
          authorAttribution: story.authorAttribution,
          canonicalSourceUrl: story.canonicalSourceUrl,
          publishedAt: story.publishedAt?.toISOString() ?? null,
          updatedAt: story.updatedAt.toISOString(),
          category: story.category
            ? { name: story.category.name, slug: story.category.slug }
            : null,
          sources: story.sources.map((s) => ({
            ...s,
            sourcePublishedAt: s.sourcePublishedAt?.toISOString() ?? null,
          })),
          entities: story.entities.map((e) => ({
            id: e.id,
            entityType: e.entityType,
            entityValue: e.entityValue,
            verifiedInSource: e.verifiedInSource,
          })),
          tags: story.tags,
          related: story.related.map((r) => ({
            ...r,
            publishedAt: r.publishedAt?.toISOString() ?? null,
          })),
        }}
      />
    </>
  );
}
