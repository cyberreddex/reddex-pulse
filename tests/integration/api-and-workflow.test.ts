import "@/lib/config/load-env";
import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, getPool } from "@/lib/db";
import {
  auditLogs,
  categories,
  rawArticles,
  roles,
  sources,
  stories,
  storySources,
  users,
} from "@/lib/db/schema";
import { listPublishedStories } from "@/lib/data/public-queries";
import { hashPassword } from "@/lib/auth/crypto";
import { createSession, getSessionFromToken } from "@/lib/auth/session";
import { assertValidHumanAction } from "@/lib/workflow/state-machine";

describe("Database & Editorial Workflow Integration", () => {
  const testIds: {
    userId?: string;
    rawId?: string;
    storyId?: string;
  } = {};

  afterAll(async () => {
    if (testIds.storyId) {
      await db.delete(stories).where(eq(stories.id, testIds.storyId));
    }
    if (testIds.rawId) {
      await db.delete(rawArticles).where(eq(rawArticles.id, testIds.rawId));
    }
    if (testIds.userId) {
      await db.delete(auditLogs).where(eq(auditLogs.actorId, testIds.userId));
      await db.delete(users).where(eq(users.id, testIds.userId));
    }
    await getPool().end();
  });

  it("verifies bootstrap roles, categories, and trusted sources exist in PostgreSQL", async () => {
    const [allRoles, allCategories, allSources] = await Promise.all([
      db.select().from(roles),
      db.select().from(categories),
      db.select().from(sources),
    ]);

    expect(allRoles.map((r) => r.name)).toEqual(
      expect.arrayContaining(["SUPER_ADMIN", "ADMIN", "EDITOR", "ANALYST", "READER"])
    );
    expect(allCategories.length).toBeGreaterThanOrEqual(8);
    expect(allSources.length).toBeGreaterThanOrEqual(8);
  });

  it("enforces raw-to-editorial isolation: PENDING_REVIEW stories are invisible publicly until human PUBLISH", async () => {
    const [source] = await db.select().from(sources).limit(1);
    const [category] = await db.select().from(categories).limit(1);
    const editorRole = await db.query.roles.findFirst({
      where: eq(roles.name, "EDITOR"),
    });

    expect(source).toBeDefined();
    expect(category).toBeDefined();
    expect(editorRole).toBeDefined();

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [editor] = await db
      .insert(users)
      .values({
        email: `test-editor-${uniqueSuffix}@reddex.local`,
        displayName: "Integration Test Editor",
        passwordHash: hashPassword("TestEditorPass!2026"),
        roleId: editorRole!.id,
      })
      .returning();
    testIds.userId = editor!.id;

    // Session creation & token validation
    const { token } = await createSession({
      userId: editor!.id,
      mfaVerified: true,
    });
    const resolvedAuth = await getSessionFromToken(token);
    expect(resolvedAuth?.role).toBe("EDITOR");
    expect(resolvedAuth?.email).toBe(editor!.email);

    // Insert raw article + PENDING_REVIEW story
    const canonicalUrl = `https://www.cisa.gov/test-integration-${uniqueSuffix}`;
    const [raw] = await db
      .insert(rawArticles)
      .values({
        sourceId: source!.id,
        canonicalUrl,
        originalHeadline: `Integration Test Advisory ${uniqueSuffix}`,
        normalizedHeadline: `integration test advisory ${uniqueSuffix}`,
        rawExcerpt: "Verified integration test advisory excerpt.",
        contentHash: `hash-${uniqueSuffix}`,
        processingStatus: "PENDING_REVIEW",
      })
      .returning();
    testIds.rawId = raw!.id;

    const [story] = await db
      .insert(stories)
      .values({
        slug: `integration-story-${uniqueSuffix}`,
        editorialHeadline: `Integration Test Advisory ${uniqueSuffix}`,
        originalHeadline: `Integration Test Advisory ${uniqueSuffix}`,
        shortSummary: "Summary pending editorial approval.",
        fullExplanation: "Full explanation pending approval.",
        simpleExplanation: "Simple explanation pending approval.",
        technicalBreakdown: "Technical breakdown pending approval.",
        categoryId: category!.id,
        importanceScore: 75,
        editorialStatus: "PENDING_REVIEW",
        canonicalSourceUrl: canonicalUrl,
      })
      .returning();
    testIds.storyId = story!.id;

    await db.insert(storySources).values({
      storyId: story!.id,
      rawArticleId: raw!.id,
      sourceId: source!.id,
      sourceUrl: canonicalUrl,
      sourceTitle: raw!.originalHeadline,
      isPrimary: true,
    });

    // Public query MUST NOT return PENDING_REVIEW story
    const beforePublish = await listPublishedStories({ query: uniqueSuffix });
    expect(beforePublish.items).toHaveLength(0);

    // Human editor transitions PENDING_REVIEW -> PUBLISHED
    const nextStatus = assertValidHumanAction("PENDING_REVIEW", "PUBLISH");
    expect(nextStatus).toBe("PUBLISHED");

    await db
      .update(stories)
      .set({
        editorialStatus: nextStatus,
        approvedBy: editor!.id,
        approvedAt: new Date(),
        publishedAt: new Date(),
      })
      .where(eq(stories.id, story!.id));

    // Public query NOW returns the published story
    const afterPublish = await listPublishedStories({ query: uniqueSuffix });
    expect(afterPublish.items).toHaveLength(1);
    expect(afterPublish.items[0]?.slug).toBe(story!.slug);
  });
});
