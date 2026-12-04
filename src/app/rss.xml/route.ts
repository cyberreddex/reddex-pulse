import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, stories } from "@/lib/db/schema";
import { getEnv } from "@/lib/config/env";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL;
  const rows = await db
    .select({
      story: stories,
      categoryName: categories.name,
    })
    .from(stories)
    .leftJoin(categories, eq(stories.categoryId, categories.id))
    .where(eq(stories.editorialStatus, "PUBLISHED"))
    .orderBy(desc(stories.publishedAt))
    .limit(30);

  const itemsXml = rows
    .map(({ story, categoryName }) => {
      const link = `${siteUrl}/news/${story.slug}`;
      const pubDate = (story.publishedAt ?? story.createdAt).toUTCString();
      return `    <item>
      <title>${escapeXml(story.editorialHeadline)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      ${categoryName ? `<category>${escapeXml(categoryName)}</category>` : ""}
      <description>${escapeXml(`${story.shortSummary} — Primary source: ${story.canonicalSourceUrl}`)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>REDDEx Pulse — The Pulse of the Cyber World</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Verified cybersecurity news, vulnerability monitoring, and dual-mode threat intelligence.</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
