import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { stories } from "@/lib/db/schema";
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
  const cutoff = new Date(Date.now() - 48 * 3600 * 1000);

  const recent = await db
    .select({
      slug: stories.slug,
      editorialHeadline: stories.editorialHeadline,
      publishedAt: stories.publishedAt,
    })
    .from(stories)
    .where(
      and(
        eq(stories.editorialStatus, "PUBLISHED"),
        gte(stories.publishedAt, cutoff)
      )
    )
    .orderBy(desc(stories.publishedAt))
    .limit(200);

  const entries = recent
    .map((s) => {
      const pubDate = (s.publishedAt ?? new Date()).toISOString();
      return `  <url>
    <loc>${escapeXml(`${siteUrl}/news/${s.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>REDDEx Pulse</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(s.editorialHeadline)}</news:title>
    </news:news>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${entries}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
