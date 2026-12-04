import type { MetadataRoute } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, stories, vulnerabilities } from "@/lib/db/schema";
import { getEnv } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/news",
    "/pulse",
    "/breaking",
    "/intelligence",
    "/vulnerabilities",
    "/briefings/daily",
    "/briefings/weekly",
    "/research",
    "/search",
    "/about",
    "/editorial-policy",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/news" ? "hourly" : "daily",
    priority: route === "" ? 1.0 : 0.7,
  }));

  try {
    const [catRows, storyRows, vulnRows] = await Promise.all([
      db.select({ slug: categories.slug }).from(categories),
      db
        .select({ slug: stories.slug, updatedAt: stories.updatedAt })
        .from(stories)
        .where(eq(stories.editorialStatus, "PUBLISHED"))
        .orderBy(desc(stories.publishedAt))
        .limit(500),
      db
        .select({ cveId: vulnerabilities.cveId, syncedAt: vulnerabilities.syncedAt })
        .from(vulnerabilities)
        .orderBy(desc(vulnerabilities.isKev), desc(vulnerabilities.publishedAt))
        .limit(200),
    ]);

    const categoryUrls: MetadataRoute.Sitemap = catRows.map((c) => ({
      url: `${siteUrl}/category/${c.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.75,
    }));

    const storyUrls: MetadataRoute.Sitemap = storyRows.map((s) => ({
      url: `${siteUrl}/news/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

    const vulnUrls: MetadataRoute.Sitemap = vulnRows.map((v) => ({
      url: `${siteUrl}/vulnerabilities/${v.cveId}`,
      lastModified: v.syncedAt,
      changeFrequency: "daily",
      priority: 0.8,
    }));

    return [...staticRoutes, ...categoryUrls, ...storyUrls, ...vulnUrls];
  } catch {
    return staticRoutes;
  }
}
