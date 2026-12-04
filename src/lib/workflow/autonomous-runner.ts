import { and, desc, eq, gte, inArray, lt, lte, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  auditLogs,
  bookmarks,
  briefings,
  indicators,
  rawArticles,
  sessions,
  sourceFetchLogs,
  sources,
  stories,
  storySources,
} from "@/lib/db/schema";
import { evaluateAutoPublishGate } from "./auto-publish";
import { recordAuditLog } from "@/lib/security/audit";
import { ingestAllActiveSources } from "@/lib/ingestion/service";
import { processPendingRawArticles } from "@/lib/ai/processor";
import { syncOfficialThreatIntelligence } from "@/lib/intelligence/service";
import { generateBriefingDraft } from "@/lib/briefings/service";
import { getEnv, isGeminiConfigured } from "@/lib/config/env";

export async function publishDueScheduledStories(): Promise<number> {
  const now = new Date();
  const due = await db
    .select({ id: stories.id })
    .from(stories)
    .where(
      and(
        eq(stories.editorialStatus, "SCHEDULED"),
        lte(stories.scheduledFor, now)
      )
    );

  for (const row of due) {
    await db
      .update(stories)
      .set({
        editorialStatus: "PUBLISHED",
        publishedAt: now,
        scheduledFor: null,
        updatedAt: now,
      })
      .where(eq(stories.id, row.id));

    await recordAuditLog({
      actorEmail: "autonomous-validator@reddex.system",
      action: "STORY_SCHEDULED_PUBLISHED",
      resourceType: "story",
      resourceId: row.id,
    });
  }

  return due.length;
}

/**
 * When Gemini is configured, automatically upgrades old extractive-fallback
 * PENDING_REVIEW drafts by deleting the fallback stub and re-queuing the
 * underlying raw article as NORMALIZED so Gemini enriches and auto-publishes it.
 */
export async function requeueFallbackDraftsForGemini(limit = 6): Promise<number> {
  if (!isGeminiConfigured()) return 0;

  const fallbackStories = await db
    .select({ id: stories.id })
    .from(stories)
    .where(
      and(
        eq(stories.editorialStatus, "PENDING_REVIEW"),
        eq(stories.aiProvider, "extractive-fallback")
      )
    )
    .orderBy(desc(stories.createdAt))
    .limit(limit);

  if (fallbackStories.length === 0) return 0;

  const storyIds = fallbackStories.map((s) => s.id);
  const linked = await db
    .select({ rawArticleId: storySources.rawArticleId })
    .from(storySources)
    .where(inArray(storySources.storyId, storyIds));

  const rawIds = linked.map((l) => l.rawArticleId);

  await db.transaction(async (tx) => {
    await tx.delete(stories).where(inArray(stories.id, storyIds));
    if (rawIds.length > 0) {
      await tx
        .update(rawArticles)
        .set({
          processingStatus: "NORMALIZED",
          processingError: null,
          retryCount: 0,
        })
        .where(inArray(rawArticles.id, rawIds));
    }
  });

  return rawIds.length;
}

export async function validateAndAutoPublishPendingStories(): Promise<{
  evaluated: number;
  published: number;
  held: number;
}> {
  if (!getEnv().AUTO_PUBLISH_ENABLED) {
    return { evaluated: 0, published: 0, held: 0 };
  }

  const pending = await db
    .select()
    .from(stories)
    .where(eq(stories.editorialStatus, "PENDING_REVIEW"))
    .orderBy(desc(stories.createdAt))
    .limit(50);

  let published = 0;
  let held = 0;
  const now = new Date();

  for (const story of pending) {
    const srcRows = await db
      .select({
        sourceName: sources.name,
        reliabilityTier: sources.reliabilityTier,
        isActive: sources.isActive,
        sourcePublishedAt: storySources.sourcePublishedAt,
      })
      .from(storySources)
      .innerJoin(sources, eq(storySources.sourceId, sources.id))
      .where(eq(storySources.storyId, story.id))
      .limit(1);

    const primarySrc = srcRows[0];
    if (!primarySrc) {
      held++;
      continue;
    }

    const decision = evaluateAutoPublishGate({
      sourceName: primarySrc.sourceName,
      sourceReliability: primarySrc.reliabilityTier,
      sourceActive: primarySrc.isActive,
      canonicalSourceUrl: story.canonicalSourceUrl,
      aiProvider: story.aiProvider ?? "",
      aiModel: story.aiModel ?? "",
      output: {
        editorialHeadline: story.editorialHeadline,
        shortSummary: story.shortSummary,
        fullExplanation: story.fullExplanation,
        simpleExplanation: story.simpleExplanation,
        technicalBreakdown: story.technicalBreakdown,
        whyItMatters: story.whyItMatters || "Verified cybersecurity development.",
        whoIsAffected: story.whoIsAffected || "See source advisory.",
        categorySlug: "research-defense",
        tags: [],
        cves: [],
        threatActors: [],
        malwareFamilies: [],
        vendors: [],
        products: [],
        defensiveRecommendations: story.defensiveRecommendations,
        confirmedFacts: story.factClassification.confirmedFacts,
        reportedClaims: story.factClassification.reportedClaims,
        aiAnalysis: story.factClassification.aiAnalysis,
        importanceScore: story.importanceScore,
        confidenceScore: story.aiConfidence,
      },
      warnings: story.validationWarnings,
      hasStrongDuplicate: story.validationWarnings.some(
        (w) =>
          w.includes("Potential duplicate (8") ||
          w.includes("Potential duplicate (9") ||
          w.includes("Potential duplicate (100")
      ),
    });

    if (decision.approved) {
      await db
        .update(stories)
        .set({
          editorialStatus: "PUBLISHED",
          isBreaking: decision.promoteBreaking,
          isFeatured: decision.promoteFeatured,
          approvedAt: now,
          publishedAt: primarySrc.sourcePublishedAt ?? story.createdAt ?? now,
          updatedAt: now,
        })
        .where(eq(stories.id, story.id));

      await recordAuditLog({
        actorEmail: "autonomous-validator@reddex.system",
        action: "STORY_AUTO_PUBLISHED",
        resourceType: "story",
        resourceId: story.id,
        metadata: {
          sourceName: primarySrc.sourceName,
          sourceReliability: primarySrc.reliabilityTier,
          aiProvider: story.aiProvider,
          aiConfidence: story.aiConfidence,
          checks: decision.checks,
        },
      });
      published++;
    } else {
      held++;
    }
  }

  return { evaluated: pending.length, published, held };
}

export async function runFullAutonomousCycle(options?: {
  maxItemsPerSource?: number;
  aiBatchLimit?: number;
  syncIntel?: boolean;
}) {
  const ingest = await ingestAllActiveSources(options?.maxItemsPerSource ?? 8);
  const requeuedFallbacks = await requeueFallbackDraftsForGemini(4);
  const ai = await processPendingRawArticles(options?.aiBatchLimit ?? 12);
  const scheduledPublished = await publishDueScheduledStories();
  const pendingReconciled = await validateAndAutoPublishPendingStories();
  const intel =
    options?.syncIntel === false ? null : await syncOfficialThreatIntelligence();

  // Auto-publish Daily Briefing if none was published in the last 20 hours
  const twentyHoursAgo = new Date(Date.now() - 20 * 3600 * 1000);
  const recentDaily = await db
    .select({ id: briefings.id })
    .from(briefings)
    .where(
      and(
        eq(briefings.briefingType, "DAILY"),
        eq(briefings.status, "PUBLISHED"),
        gte(briefings.publishedAt, twentyHoursAgo)
      )
    )
    .limit(1);

  const dailyBriefing =
    recentDaily.length === 0 ? await generateBriefingDraft("DAILY") : null;

  // Auto-publish Weekly Briefing if none was published in the last 6 days
  const sixDaysAgo = new Date(Date.now() - 6 * 24 * 3600 * 1000);
  const recentWeekly = await db
    .select({ id: briefings.id })
    .from(briefings)
    .where(
      and(
        eq(briefings.briefingType, "WEEKLY"),
        eq(briefings.status, "PUBLISHED"),
        gte(briefings.publishedAt, sixDaysAgo)
      )
    )
    .limit(1);

  const weeklyBriefing =
    recentWeekly.length === 0 ? await generateBriefingDraft("WEEKLY") : null;

  const pruned = await pruneExpiredRecords(30, 14);

  return {
    ingest,
    requeuedFallbacks,
    ai,
    scheduledPublished,
    pendingReconciled,
    intel,
    dailyBriefing,
    weeklyBriefing,
    pruned,
  };
}

/**
 * Keeps a rolling retention window so free-tier databases (e.g. 0.5 GB Neon)
 * stay compact indefinitely while preserving reader bookmarks and core threat intel.
 * Trims high-volume `source_fetch_logs` on a tighter 14-day window and clears expired sessions.
 */
export async function pruneExpiredRecords(
  retentionDays = 30,
  fetchLogRetentionDays = 14
): Promise<{
  storiesDeleted: number;
  rawArticlesDeleted: number;
  briefingsDeleted: number;
  fetchLogsDeleted: number;
  auditLogsDeleted: number;
  indicatorsDeleted: number;
  sessionsDeleted: number;
}> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
  const fetchLogCutoff = new Date(
    now.getTime() - Math.min(retentionDays, fetchLogRetentionDays) * 24 * 60 * 60 * 1000
  );
  const rawCutoff = new Date(
    now.getTime() - Math.max(retentionDays * 2, 60) * 24 * 60 * 60 * 1000
  );

  // 1. Delete stories older than retentionDays (preserving any bookmarked by readers)
  const deletedStories = await db
    .delete(stories)
    .where(
      and(
        lt(stories.createdAt, cutoff),
        sql`NOT EXISTS (SELECT 1 FROM ${bookmarks} WHERE ${bookmarks.storyId} = ${stories.id})`
      )
    )
    .returning({ id: stories.id });

  // 2. Delete old unlinked raw articles (kept 2x retention window to prevent RSS re-ingestion)
  const deletedRaw = await db
    .delete(rawArticles)
    .where(
      and(
        lt(rawArticles.fetchedAt, rawCutoff),
        sql`NOT EXISTS (SELECT 1 FROM ${storySources} WHERE ${storySources.rawArticleId} = ${rawArticles.id})`
      )
    )
    .returning({ id: rawArticles.id });

  // 3. Delete briefings older than retentionDays
  const deletedBriefings = await db
    .delete(briefings)
    .where(lt(briefings.periodEnd, cutoff))
    .returning({ id: briefings.id });

  // 4. Delete source fetch logs older than 14 days & audit logs older than retentionDays
  const deletedFetchLogs = await db
    .delete(sourceFetchLogs)
    .where(lt(sourceFetchLogs.startedAt, fetchLogCutoff))
    .returning({ id: sourceFetchLogs.id });

  const deletedAuditLogs = await db
    .delete(auditLogs)
    .where(lt(auditLogs.createdAt, cutoff))
    .returning({ id: auditLogs.id });

  // 5. Delete expired or stale (>30d since synced) IOCs and expired auth sessions
  const deletedIndicators = await db
    .delete(indicators)
    .where(
      or(lt(indicators.expiresAt, now), lt(indicators.createdAt, cutoff))
    )
    .returning({ id: indicators.id });

  const deletedSessions = await db
    .delete(sessions)
    .where(lt(sessions.expiresAt, now))
    .returning({ id: sessions.id });

  return {
    storiesDeleted: deletedStories.length,
    rawArticlesDeleted: deletedRaw.length,
    briefingsDeleted: deletedBriefings.length,
    fetchLogsDeleted: deletedFetchLogs.length,
    auditLogsDeleted: deletedAuditLogs.length,
    indicatorsDeleted: deletedIndicators.length,
    sessionsDeleted: deletedSessions.length,
  };
}
