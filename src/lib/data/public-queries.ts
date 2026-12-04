import { and, count, desc, eq, gte, ilike, inArray, isNull, lte, max, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  briefings,
  campaigns,
  categories,
  indicators,
  malwareFamilies,
  sources,
  stories,
  storyEntities,
  storySources,
  storyTags,
  tags,
  techniques,
  threatActors,
  vulnerabilities,
} from "@/lib/db/schema";

export interface PublicStoryListItem {
  id: string;
  slug: string;
  editorialHeadline: string;
  originalHeadline: string;
  shortSummary: string;
  whyItMatters: string;
  importanceScore: number;
  isBreaking: boolean;
  isFeatured: boolean;
  authorAttribution: string | null;
  canonicalSourceUrl: string;
  publishedAt: Date | null;
  updatedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
    accentColor: string;
  } | null;
  cves: string[];
  sourceCount: number;
}

export async function listPublishedStories(options: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  tagSlug?: string;
  breakingOnly?: boolean;
  featuredOnly?: boolean;
  minImportance?: number;
  fromDate?: Date;
  toDate?: Date;
  query?: string;
  sort?: "latest" | "importance";
} = {}): Promise<{ items: PublicStoryListItem[]; totalItems: number }> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? 18));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(stories.editorialStatus, "PUBLISHED")];

  if (options.breakingOnly) {
    conditions.push(eq(stories.isBreaking, true));
  }
  if (options.featuredOnly) {
    conditions.push(eq(stories.isFeatured, true));
  }
  if (typeof options.minImportance === "number" && options.minImportance > 0) {
    conditions.push(gte(stories.importanceScore, options.minImportance));
  }
  if (options.fromDate) {
    conditions.push(gte(stories.publishedAt, options.fromDate));
  }
  if (options.toDate) {
    conditions.push(lte(stories.publishedAt, options.toDate));
  }
  if (options.categorySlug) {
    const cat = await db.query.categories.findFirst({
      where: eq(categories.slug, options.categorySlug),
      columns: { id: true },
    });
    if (!cat) return { items: [], totalItems: 0 };
    conditions.push(eq(stories.categoryId, cat.id));
  }
  if (options.tagSlug) {
    const matchingTag = await db.query.tags.findFirst({
      where: eq(tags.slug, options.tagSlug),
      columns: { id: true },
    });
    if (!matchingTag) return { items: [], totalItems: 0 };
    const taggedIds = await db
      .select({ storyId: storyTags.storyId })
      .from(storyTags)
      .where(eq(storyTags.tagId, matchingTag.id));
    if (taggedIds.length === 0) return { items: [], totalItems: 0 };
    conditions.push(
      inArray(
        stories.id,
        taggedIds.map((t) => t.storyId)
      )
    );
  }
  if (options.query && options.query.trim()) {
    const pattern = `%${options.query.trim()}%`;
    conditions.push(
      or(
        ilike(stories.editorialHeadline, pattern),
        ilike(stories.shortSummary, pattern),
        ilike(stories.technicalBreakdown, pattern),
        ilike(stories.simpleExplanation, pattern)
      )!
    );
  }

  const whereClause = and(...conditions);

  const [countRow] = await db
    .select({ value: count() })
    .from(stories)
    .where(whereClause);
  const totalItems = Number(countRow?.value ?? 0);

  if (totalItems === 0) return { items: [], totalItems: 0 };

  const orderBy =
    options.sort === "importance"
      ? [desc(stories.importanceScore), desc(stories.publishedAt)]
      : [desc(stories.publishedAt), desc(stories.importanceScore)];

  const rows = await db
    .select({
      story: stories,
      category: categories,
    })
    .from(stories)
    .leftJoin(categories, eq(stories.categoryId, categories.id))
    .where(whereClause)
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset(offset);

  const storyIds = rows.map((r) => r.story.id);

  // Batch fetch CVEs & source counts (avoids N+1 queries)
  const [entityRows, sourceCountRows] = await Promise.all([
    db
      .select({
        storyId: storyEntities.storyId,
        entityValue: storyEntities.entityValue,
      })
      .from(storyEntities)
      .where(
        and(
          inArray(storyEntities.storyId, storyIds),
          eq(storyEntities.entityType, "CVE")
        )
      ),
    db
      .select({
        storyId: storySources.storyId,
        cnt: count(),
      })
      .from(storySources)
      .where(inArray(storySources.storyId, storyIds))
      .groupBy(storySources.storyId),
  ]);

  const cveMap = new Map<string, string[]>();
  for (const row of entityRows) {
    const list = cveMap.get(row.storyId) ?? [];
    list.push(row.entityValue);
    cveMap.set(row.storyId, list);
  }

  const sourceCountMap = new Map<string, number>();
  for (const row of sourceCountRows) {
    sourceCountMap.set(row.storyId, Number(row.cnt));
  }

  const items: PublicStoryListItem[] = rows.map(({ story, category }) => ({
    id: story.id,
    slug: story.slug,
    editorialHeadline: story.editorialHeadline,
    originalHeadline: story.originalHeadline,
    shortSummary: story.shortSummary,
    whyItMatters: story.whyItMatters,
    importanceScore: story.importanceScore,
    isBreaking: story.isBreaking,
    isFeatured: story.isFeatured,
    authorAttribution: story.authorAttribution,
    canonicalSourceUrl: story.canonicalSourceUrl,
    publishedAt: story.publishedAt,
    updatedAt: story.updatedAt,
    category: category
      ? {
          id: category.id,
          name: category.name,
          slug: category.slug,
          accentColor: category.accentColor,
        }
      : null,
    cves: cveMap.get(story.id) ?? [],
    sourceCount: Math.max(1, sourceCountMap.get(story.id) ?? 1),
  }));

  return { items, totalItems };
}

export async function getPublishedStoryBySlug(slug: string) {
  const rows = await db
    .select({
      story: stories,
      category: categories,
    })
    .from(stories)
    .leftJoin(categories, eq(stories.categoryId, categories.id))
    .where(and(eq(stories.slug, slug), eq(stories.editorialStatus, "PUBLISHED")))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const [sourceRefs, entities, storyTagRows] = await Promise.all([
    db
      .select({
        id: storySources.id,
        sourceUrl: storySources.sourceUrl,
        sourceTitle: storySources.sourceTitle,
        sourcePublishedAt: storySources.sourcePublishedAt,
        isPrimary: storySources.isPrimary,
        sourceName: sources.name,
        reliabilityTier: sources.reliabilityTier,
      })
      .from(storySources)
      .innerJoin(sources, eq(storySources.sourceId, sources.id))
      .where(eq(storySources.storyId, row.story.id)),
    db
      .select()
      .from(storyEntities)
      .where(eq(storyEntities.storyId, row.story.id)),
    db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(storyTags)
      .innerJoin(tags, eq(storyTags.tagId, tags.id))
      .where(eq(storyTags.storyId, row.story.id)),
  ]);

  // Related published stories in same category
  const related = row.story.categoryId
    ? await db
        .select({
          id: stories.id,
          slug: stories.slug,
          editorialHeadline: stories.editorialHeadline,
          shortSummary: stories.shortSummary,
          publishedAt: stories.publishedAt,
          importanceScore: stories.importanceScore,
        })
        .from(stories)
        .where(
          and(
            eq(stories.editorialStatus, "PUBLISHED"),
            eq(stories.categoryId, row.story.categoryId),
            sql`${stories.id} <> ${row.story.id}`
          )
        )
        .orderBy(desc(stories.publishedAt))
        .limit(4)
    : [];

  return {
    ...row.story,
    category: row.category,
    sources: sourceRefs,
    entities,
    tags: storyTagRows,
    related,
  };
}

export async function listCategoriesWithCounts() {
  const allCategories = await db
    .select()
    .from(categories)
    .orderBy(categories.displayOrder);

  const countRows = await db
    .select({
      categoryId: stories.categoryId,
      cnt: count(),
    })
    .from(stories)
    .where(eq(stories.editorialStatus, "PUBLISHED"))
    .groupBy(stories.categoryId);

  const countsMap = new Map(
    countRows.map((r) => [r.categoryId, Number(r.cnt)])
  );

  return allCategories.map((c) => ({
    ...c,
    storyCount: countsMap.get(c.id) ?? 0,
  }));
}

export async function listTrendingTags(limit = 12) {
  const rows = await db
    .select({
      id: tags.id,
      name: tags.name,
      slug: tags.slug,
      storyCount: count(storyTags.storyId),
    })
    .from(tags)
    .innerJoin(storyTags, eq(tags.id, storyTags.tagId))
    .innerJoin(stories, eq(storyTags.storyId, stories.id))
    .where(eq(stories.editorialStatus, "PUBLISHED"))
    .groupBy(tags.id, tags.name, tags.slug)
    .orderBy(desc(count(storyTags.storyId)))
    .limit(limit);

  return rows.map((r) => ({ ...r, storyCount: Number(r.storyCount) }));
}

export async function listVulnerabilities(options: {
  page?: number;
  pageSize?: number;
  kevOnly?: boolean;
  severity?: string;
  query?: string;
} = {}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (options.kevOnly) {
    conditions.push(eq(vulnerabilities.isKev, true));
  }
  if (
    options.severity &&
    ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"].includes(
      options.severity.toUpperCase()
    )
  ) {
    conditions.push(
      eq(
        vulnerabilities.severity,
        options.severity.toUpperCase() as
          | "CRITICAL"
          | "HIGH"
          | "MEDIUM"
          | "LOW"
          | "UNKNOWN"
      )
    );
  }
  if (options.query?.trim()) {
    const p = `%${options.query.trim()}%`;
    conditions.push(
      or(
        ilike(vulnerabilities.cveId, p),
        ilike(vulnerabilities.title, p),
        ilike(vulnerabilities.description, p)
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [countRow] = await db
    .select({ value: count() })
    .from(vulnerabilities)
    .where(whereClause);
  const totalItems = Number(countRow?.value ?? 0);

  const items = await db
    .select()
    .from(vulnerabilities)
    .where(whereClause)
    .orderBy(desc(vulnerabilities.isKev), desc(vulnerabilities.publishedAt))
    .limit(pageSize)
    .offset(offset);

  return { items, totalItems };
}

export async function getVulnerabilitySeverityBreakdown() {
  const [severityRows, kevRow] = await Promise.all([
    db
      .select({
        severity: vulnerabilities.severity,
        cnt: count(),
      })
      .from(vulnerabilities)
      .groupBy(vulnerabilities.severity),
    db
      .select({ value: count() })
      .from(vulnerabilities)
      .where(eq(vulnerabilities.isKev, true)),
  ]);

  const counts = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    UNKNOWN: 0,
    KEV: Number(kevRow[0]?.value ?? 0),
    TOTAL: 0,
  };

  for (const r of severityRows) {
    const n = Number(r.cnt);
    counts[r.severity] = n;
    counts.TOTAL += n;
  }

  return counts;
}

export async function getIntelligenceOverview(query?: string) {
  const q = query?.trim();
  const pattern = q ? `%${q}%` : null;

  const [actors, malware, campaignRows, techRows, iocRows] = await Promise.all([
    db
      .select()
      .from(threatActors)
      .where(
        pattern
          ? or(
              ilike(threatActors.name, pattern),
              ilike(threatActors.description, pattern)
            )
          : undefined
      )
      .orderBy(desc(threatActors.updatedAt))
      .limit(20),
    db
      .select()
      .from(malwareFamilies)
      .where(
        pattern
          ? or(
              ilike(malwareFamilies.name, pattern),
              ilike(malwareFamilies.description, pattern)
            )
          : undefined
      )
      .orderBy(desc(malwareFamilies.updatedAt))
      .limit(20),
    db
      .select()
      .from(campaigns)
      .where(
        pattern
          ? or(
              ilike(campaigns.name, pattern),
              ilike(campaigns.description, pattern)
            )
          : undefined
      )
      .orderBy(desc(campaigns.updatedAt))
      .limit(20),
    db
      .select()
      .from(techniques)
      .where(
        pattern
          ? or(
              ilike(techniques.mitreId, pattern),
              ilike(techniques.name, pattern),
              ilike(techniques.tactic, pattern),
              ilike(techniques.description, pattern)
            )
          : undefined
      )
      .orderBy(techniques.mitreId)
      .limit(30),
    db
      .select()
      .from(indicators)
      .where(
        pattern
          ? or(
              ilike(indicators.value, pattern),
              ilike(indicators.sourceName, pattern)
            )
          : undefined
      )
      .orderBy(desc(indicators.lastObservedAt))
      .limit(25),
  ]);

  return {
    threatActors: actors,
    malwareFamilies: malware,
    campaigns: campaignRows,
    techniques: techRows,
    indicators: iocRows,
  };
}

export async function listPublishedBriefings(type?: "DAILY" | "WEEKLY", limit = 10) {
  const conditions = [eq(briefings.status, "PUBLISHED")];
  if (type) conditions.push(eq(briefings.briefingType, type));

  return db
    .select()
    .from(briefings)
    .where(and(...conditions))
    .orderBy(desc(briefings.publishedAt))
    .limit(limit);
}

export async function getGenuinePlatformStats() {
  const [publishedStoriesRow, activeSourcesRow, vulnsRow, kevRow, techniquesRow] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(stories)
        .where(eq(stories.editorialStatus, "PUBLISHED")),
      db
        .select({ value: count() })
        .from(sources)
        .where(eq(sources.isActive, true)),
      db.select({ value: count() }).from(vulnerabilities),
      db
        .select({ value: count() })
        .from(vulnerabilities)
        .where(eq(vulnerabilities.isKev, true)),
      db.select({ value: count() }).from(techniques),
    ]);

  return {
    publishedStories: Number(publishedStoriesRow[0]?.value ?? 0),
    activeSources: Number(activeSourcesRow[0]?.value ?? 0),
    trackedVulnerabilities: Number(vulnsRow[0]?.value ?? 0),
    knownExploitedCount: Number(kevRow[0]?.value ?? 0),
    mitreTechniquesCount: Number(techniquesRow[0]?.value ?? 0),
  };
}

export async function getWireHealthSnapshot() {
  const [activeRow, healthyRow, latestFetchRow] = await Promise.all([
    db
      .select({ value: count() })
      .from(sources)
      .where(eq(sources.isActive, true)),
    db
      .select({ value: count() })
      .from(sources)
      .where(and(eq(sources.isActive, true), isNull(sources.lastError))),
    db.select({ latest: max(sources.lastFetchedAt) }).from(sources),
  ]);

  return {
    activeSources: Number(activeRow[0]?.value ?? 0),
    healthySources: Number(healthyRow[0]?.value ?? 0),
    lastSyncedAt: latestFetchRow[0]?.latest ?? null,
  };
}

export async function getVulnerabilityDetailByCveId(rawCveId: string) {
  const cveId = rawCveId.trim().toUpperCase();
  if (!/^CVE-\d{4}-\d{4,7}$/.test(cveId)) return null;

  const [record, linkedEntityRows] = await Promise.all([
    db.query.vulnerabilities.findFirst({
      where: eq(vulnerabilities.cveId, cveId),
    }),
    db
      .select({ storyId: storyEntities.storyId })
      .from(storyEntities)
      .where(
        and(
          eq(storyEntities.entityType, "CVE"),
          eq(storyEntities.normalizedValue, cveId)
        )
      ),
  ]);

  const linkedIds = Array.from(new Set(linkedEntityRows.map((r) => r.storyId)));
  const relatedStories =
    linkedIds.length > 0
      ? await db
          .select({
            id: stories.id,
            slug: stories.slug,
            editorialHeadline: stories.editorialHeadline,
            shortSummary: stories.shortSummary,
            importanceScore: stories.importanceScore,
            publishedAt: stories.publishedAt,
            canonicalSourceUrl: stories.canonicalSourceUrl,
          })
          .from(stories)
          .where(
            and(
              inArray(stories.id, linkedIds),
              eq(stories.editorialStatus, "PUBLISHED")
            )
          )
          .orderBy(desc(stories.publishedAt))
          .limit(12)
      : [];

  if (!record && relatedStories.length === 0) return null;

  return {
    cveId,
    vulnerability: record ?? null,
    relatedStories,
  };
}

export interface CyberPostureSnapshot {
  level: "GUARDED" | "ELEVATED" | "HIGH";
  summary: string;
  recentKevCount: number;
  criticalCveCount: number;
  breakingStoriesCount: number;
  drivingKevs: Array<{
    cveId: string;
    title: string;
    kevDateAdded: string | null;
  }>;
  drivingBreaking: Array<{
    slug: string;
    editorialHeadline: string;
    importanceScore: number;
  }>;
}

export async function getCyberPostureSnapshot(): Promise<CyberPostureSnapshot> {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

  const [
    recentKevCountRow,
    criticalCveCountRow,
    breakingCountRow,
    drivingKevs,
    drivingBreaking,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(vulnerabilities)
      .where(
        and(
          eq(vulnerabilities.isKev, true),
          gte(vulnerabilities.kevDateAdded, fourteenDaysAgo)
        )
      ),
    db
      .select({ value: count() })
      .from(vulnerabilities)
      .where(eq(vulnerabilities.severity, "CRITICAL")),
    db
      .select({ value: count() })
      .from(stories)
      .where(
        and(
          eq(stories.editorialStatus, "PUBLISHED"),
          eq(stories.isBreaking, true),
          gte(stories.publishedAt, sevenDaysAgo)
        )
      ),
    db
      .select({
        cveId: vulnerabilities.cveId,
        title: vulnerabilities.title,
        kevDateAdded: vulnerabilities.kevDateAdded,
      })
      .from(vulnerabilities)
      .where(
        and(
          eq(vulnerabilities.isKev, true),
          gte(vulnerabilities.kevDateAdded, fourteenDaysAgo)
        )
      )
      .orderBy(desc(vulnerabilities.kevDateAdded))
      .limit(4),
    db
      .select({
        slug: stories.slug,
        editorialHeadline: stories.editorialHeadline,
        importanceScore: stories.importanceScore,
      })
      .from(stories)
      .where(
        and(
          eq(stories.editorialStatus, "PUBLISHED"),
          eq(stories.isBreaking, true),
          gte(stories.publishedAt, sevenDaysAgo)
        )
      )
      .orderBy(desc(stories.importanceScore), desc(stories.publishedAt))
      .limit(4),
  ]);

  const recentKevCount = Number(recentKevCountRow[0]?.value ?? 0);
  const criticalCveCount = Number(criticalCveCountRow[0]?.value ?? 0);
  const breakingStoriesCount = Number(breakingCountRow[0]?.value ?? 0);

  let level: "GUARDED" | "ELEVATED" | "HIGH" = "GUARDED";
  let summary =
    "Routine security activity observed across tracked feeds and vulnerability catalogs.";

  if (
    recentKevCount >= 5 ||
    (breakingStoriesCount >= 3 && criticalCveCount >= 3)
  ) {
    level = "HIGH";
    summary =
      "High volume of actively exploited vulnerabilities (CISA KEV) and critical advisories requiring immediate patching.";
  } else if (
    recentKevCount >= 1 ||
    criticalCveCount >= 2 ||
    breakingStoriesCount >= 1
  ) {
    level = "ELEVATED";
    summary =
      "Active exploitation and high-impact advisories detected this week—review CISA KEV deadlines and breaking reports.";
  }

  return {
    level,
    summary,
    recentKevCount,
    criticalCveCount,
    breakingStoriesCount,
    drivingKevs: drivingKevs.map((k) => ({
      cveId: k.cveId,
      title: k.title,
      kevDateAdded: k.kevDateAdded?.toISOString().slice(0, 10) ?? null,
    })),
    drivingBreaking,
  };
}
