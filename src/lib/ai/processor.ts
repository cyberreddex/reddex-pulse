import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  articleSummaries,
  categories,
  rawArticles,
  sources,
  stories,
  storyEntities,
  storySources,
  storyTags,
  tags,
} from "@/lib/db/schema";
import { getAIProvider, ExtractiveFallbackAIProvider } from "./provider";
import { findDuplicateCandidates } from "@/lib/clustering/dedupe";
import { evaluateAutoPublishGate } from "@/lib/workflow/auto-publish";
import { recordAuditLog } from "@/lib/security/audit";
import { slugify } from "@/lib/utils";

export interface ProcessingBatchSummary {
  attempted: number;
  createdStories: number;
  autoPublished: number;
  heldForReview: number;
  attachedToExisting: number;
  failed: number;
  errors: Array<{ rawArticleId: string; message: string }>;
}

async function generateUniqueStorySlug(headline: string): Promise<string> {
  const base = slugify(headline, 110);
  const existing = await db.query.stories.findFirst({
    where: eq(stories.slug, base),
    columns: { id: true },
  });
  if (!existing) return base;
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base.slice(0, 100)}-${suffix}`;
}

export async function processPendingRawArticles(
  limit = 10
): Promise<ProcessingBatchSummary> {
  const pending = await db
    .select({
      raw: rawArticles,
      source: sources,
    })
    .from(rawArticles)
    .innerJoin(sources, eq(rawArticles.sourceId, sources.id))
    .where(eq(rawArticles.processingStatus, "NORMALIZED"))
    .orderBy(desc(rawArticles.fetchedAt))
    .limit(limit);

  const summary: ProcessingBatchSummary = {
    attempted: pending.length,
    createdStories: 0,
    autoPublished: 0,
    heldForReview: 0,
    attachedToExisting: 0,
    failed: 0,
    errors: [],
  };

  if (pending.length === 0) return summary;

  const allCategories = await db.select().from(categories);
  const categoryBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));

  // Recent stories for duplicate candidate analysis
  const recentStories = await db
    .select({
      id: stories.id,
      editorialHeadline: stories.editorialHeadline,
      originalHeadline: stories.originalHeadline,
      canonicalSourceUrl: stories.canonicalSourceUrl,
    })
    .from(stories)
    .orderBy(desc(stories.createdAt))
    .limit(200);

  const primaryProvider = getAIProvider();
  const fallbackProvider = new ExtractiveFallbackAIProvider();

  for (const { raw, source } of pending) {
    try {
      await db
        .update(rawArticles)
        .set({ processingStatus: "PROCESSING", processingError: null })
        .where(eq(rawArticles.id, raw.id));

      // Check for exact URL or exact normalized headline match first
      const duplicateCandidates = findDuplicateCandidates(
        { canonicalUrl: raw.canonicalUrl, headline: raw.originalHeadline },
        recentStories
      );

      const exactDuplicate = duplicateCandidates.find(
        (d) => d.reason === "EXACT_URL" || d.reason === "EXACT_NORMALIZED_HEADLINE"
      );

      if (exactDuplicate) {
        await db
          .insert(storySources)
          .values({
            storyId: exactDuplicate.storyId,
            rawArticleId: raw.id,
            sourceId: source.id,
            sourceUrl: raw.canonicalUrl,
            sourceTitle: raw.originalHeadline,
            sourcePublishedAt: raw.publishedAt,
            isPrimary: false,
          })
          .onConflictDoNothing();

        await db
          .update(rawArticles)
          .set({ processingStatus: "PENDING_REVIEW" })
          .where(eq(rawArticles.id, raw.id));

        summary.attachedToExisting++;
        continue;
      }

      // Run AI processing (retry transient 429/503 on next cycle when live AI is configured)
      let aiResult;
      try {
        aiResult = await primaryProvider.processArticle({
          sourceName: source.name,
          sourceReliability: source.reliabilityTier,
          canonicalUrl: raw.canonicalUrl,
          originalHeadline: raw.originalHeadline,
          rawExcerpt: raw.rawExcerpt,
          categoryHint: source.categoryHint,
          publishedAt: raw.publishedAt,
        });
      } catch (aiErr) {
        const reason = aiErr instanceof Error ? aiErr.message : "Primary AI provider error";
        const isTransient = /429|503|abort|timeout/i.test(reason);
        if (isTransient && primaryProvider.providerName === "gemini" && raw.retryCount < 3) {
          await db
            .update(rawArticles)
            .set({
              processingStatus: "NORMALIZED",
              processingError: reason.slice(0, 500),
              retryCount: raw.retryCount + 1,
            })
            .where(eq(rawArticles.id, raw.id));
          summary.failed++;
          summary.errors.push({ rawArticleId: raw.id, message: `Re-queued for retry: ${reason}` });
          continue;
        }
        aiResult = await fallbackProvider.processArticle({
          sourceName: source.name,
          sourceReliability: source.reliabilityTier,
          canonicalUrl: raw.canonicalUrl,
          originalHeadline: raw.originalHeadline,
          rawExcerpt: raw.rawExcerpt,
          categoryHint: source.categoryHint,
          publishedAt: raw.publishedAt,
        });
        aiResult.warnings.push(`Primary AI provider failed (${reason}); used extractive fallback.`);
      }

      const warnings = [...aiResult.warnings];
      for (const candidate of duplicateCandidates) {
        warnings.push(
          `Potential duplicate (${Math.round(candidate.similarity * 100)}% overlap) with story "${candidate.editorialHeadline}" [${candidate.storyId}]`
        );
      }

      const hasStrongDuplicate = duplicateCandidates.some(
        (d) => d.autoMergeRecommended
      );

      const autoDecision = evaluateAutoPublishGate({
        sourceName: source.name,
        sourceReliability: source.reliabilityTier,
        sourceActive: source.isActive,
        canonicalSourceUrl: raw.canonicalUrl,
        aiProvider: aiResult.provider,
        aiModel: aiResult.model,
        output: aiResult.output,
        warnings,
        hasStrongDuplicate,
      });

      const finalStatus = autoDecision.approved ? "PUBLISHED" : "PENDING_REVIEW";
      const now = new Date();
      if (!autoDecision.approved) {
        for (const reason of autoDecision.reasons) {
          if (!warnings.includes(reason)) warnings.push(`Auto-publish gate held: ${reason}`);
        }
      }

      const slug = await generateUniqueStorySlug(aiResult.output.editorialHeadline);
      const categoryId = categoryBySlug.get(aiResult.output.categorySlug) ?? null;

      let createdStoryId = "";

      await db.transaction(async (tx) => {
        const [created] = await tx
          .insert(stories)
          .values({
            slug,
            editorialHeadline: aiResult.output.editorialHeadline,
            originalHeadline: raw.originalHeadline,
            shortSummary: aiResult.output.shortSummary,
            fullExplanation: aiResult.output.fullExplanation,
            simpleExplanation: aiResult.output.simpleExplanation,
            technicalBreakdown: aiResult.output.technicalBreakdown,
            whyItMatters: aiResult.output.whyItMatters,
            whoIsAffected: aiResult.output.whoIsAffected,
            defensiveRecommendations: aiResult.output.defensiveRecommendations,
            factClassification: {
              confirmedFacts: aiResult.output.confirmedFacts,
              reportedClaims: aiResult.output.reportedClaims,
              aiAnalysis: aiResult.output.aiAnalysis,
            },
            categoryId,
            importanceScore: aiResult.output.importanceScore,
            isBreaking: autoDecision.promoteBreaking,
            isFeatured: autoDecision.promoteFeatured,
            editorialStatus: finalStatus,
            aiConfidence: aiResult.output.confidenceScore,
            aiProvider: aiResult.provider,
            aiModel: aiResult.model,
            validationWarnings: warnings,
            authorAttribution: raw.authorName
              ? `${raw.authorName} (${source.name})`
              : source.name,
            canonicalSourceUrl: raw.canonicalUrl,
            approvedAt: autoDecision.approved ? now : null,
            publishedAt: autoDecision.approved ? (raw.publishedAt ?? now) : null,
          })
          .returning({ id: stories.id, editorialHeadline: stories.editorialHeadline });

        if (!created) throw new Error("Failed to insert story");
        createdStoryId = created.id;

        await tx.insert(storySources).values({
          storyId: created.id,
          rawArticleId: raw.id,
          sourceId: source.id,
          sourceUrl: raw.canonicalUrl,
          sourceTitle: raw.originalHeadline,
          sourcePublishedAt: raw.publishedAt,
          isPrimary: true,
        });

        await tx.insert(articleSummaries).values([
          {
            storyId: created.id,
            mode: "SIMPLE",
            content: aiResult.output.simpleExplanation,
            provider: aiResult.provider,
            model: aiResult.model,
            confidence: aiResult.output.confidenceScore,
          },
          {
            storyId: created.id,
            mode: "TECHNICAL",
            content: aiResult.output.technicalBreakdown,
            provider: aiResult.provider,
            model: aiResult.model,
            confidence: aiResult.output.confidenceScore,
          },
        ]);

        // Entities (CVEs verified against source text)
        const entityRows: Array<{
          storyId: string;
          entityType:
            | "CVE"
            | "THREAT_ACTOR"
            | "MALWARE"
            | "VENDOR"
            | "PRODUCT";
          entityValue: string;
          normalizedValue: string;
          verifiedInSource: boolean;
          confidence: number;
        }> = [];

        const sourceLower = `${raw.originalHeadline} ${raw.rawExcerpt}`.toLowerCase();

        for (const cve of aiResult.output.cves) {
          entityRows.push({
            storyId: created.id,
            entityType: "CVE",
            entityValue: cve.toUpperCase(),
            normalizedValue: cve.toUpperCase(),
            verifiedInSource: sourceLower.includes(cve.toLowerCase()),
            confidence: 95,
          });
        }
        for (const actor of aiResult.output.threatActors) {
          entityRows.push({
            storyId: created.id,
            entityType: "THREAT_ACTOR",
            entityValue: actor,
            normalizedValue: actor.toLowerCase(),
            verifiedInSource: sourceLower.includes(actor.toLowerCase()),
            confidence: aiResult.output.confidenceScore,
          });
        }
        for (const malware of aiResult.output.malwareFamilies) {
          entityRows.push({
            storyId: created.id,
            entityType: "MALWARE",
            entityValue: malware,
            normalizedValue: malware.toLowerCase(),
            verifiedInSource: sourceLower.includes(malware.toLowerCase()),
            confidence: aiResult.output.confidenceScore,
          });
        }
        for (const vendor of aiResult.output.vendors) {
          entityRows.push({
            storyId: created.id,
            entityType: "VENDOR",
            entityValue: vendor,
            normalizedValue: vendor.toLowerCase(),
            verifiedInSource: sourceLower.includes(vendor.toLowerCase()),
            confidence: aiResult.output.confidenceScore,
          });
        }

        if (entityRows.length > 0) {
          await tx.insert(storyEntities).values(entityRows);
        }

        // Upsert tags & link
        for (const rawTag of aiResult.output.tags) {
          const tagSlug = slugify(rawTag, 64);
          if (!tagSlug) continue;
          await tx
            .insert(tags)
            .values({ name: rawTag, slug: tagSlug })
            .onConflictDoNothing({ target: tags.slug });
          const tagRow = await tx.query.tags.findFirst({
            where: eq(tags.slug, tagSlug),
          });
          if (tagRow) {
            await tx
              .insert(storyTags)
              .values({ storyId: created.id, tagId: tagRow.id })
              .onConflictDoNothing();
          }
        }

        await tx
          .update(rawArticles)
          .set({ processingStatus: finalStatus, processingError: null })
          .where(eq(rawArticles.id, raw.id));

        recentStories.unshift({
          id: created.id,
          editorialHeadline: created.editorialHeadline,
          originalHeadline: raw.originalHeadline,
          canonicalSourceUrl: raw.canonicalUrl,
        });
      });

      if (autoDecision.approved) {
        summary.autoPublished++;
        await recordAuditLog({
          actorEmail: "autonomous-validator@reddex.system",
          action: "STORY_AUTO_PUBLISHED",
          resourceType: "story",
          resourceId: createdStoryId,
          metadata: {
            sourceName: source.name,
            sourceReliability: source.reliabilityTier,
            aiProvider: aiResult.provider,
            aiModel: aiResult.model,
            aiConfidence: aiResult.output.confidenceScore,
            importanceScore: aiResult.output.importanceScore,
            checks: autoDecision.checks,
          },
        });
      } else {
        summary.heldForReview++;
      }

      summary.createdStories++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Processing failed";
      await db
        .update(rawArticles)
        .set({
          processingStatus: "NORMALIZED",
          processingError: msg.slice(0, 1000),
          retryCount: raw.retryCount + 1,
        })
        .where(eq(rawArticles.id, raw.id));

      summary.failed++;
      summary.errors.push({ rawArticleId: raw.id, message: msg });
    }
  }

  return summary;
}
