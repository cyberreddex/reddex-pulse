import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookmarks, categories, stories } from "@/lib/db/schema";
import { getCurrentAuth } from "@/lib/auth/session";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { BookmarkToggleSchema } from "@/lib/validation/schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonError(401, "UNAUTHORIZED", "Sign in to view your bookmarks.");
  }

  const rows = await db
    .select({
      bookmarkId: bookmarks.id,
      createdAt: bookmarks.createdAt,
      story: {
        id: stories.id,
        slug: stories.slug,
        editorialHeadline: stories.editorialHeadline,
        shortSummary: stories.shortSummary,
        publishedAt: stories.publishedAt,
        importanceScore: stories.importanceScore,
      },
      categoryName: categories.name,
    })
    .from(bookmarks)
    .innerJoin(stories, eq(bookmarks.storyId, stories.id))
    .leftJoin(categories, eq(stories.categoryId, categories.id))
    .where(
      and(eq(bookmarks.userId, auth.userId), eq(stories.editorialStatus, "PUBLISHED"))
    )
    .orderBy(desc(bookmarks.createdAt));

  return jsonOk({ data: rows });
}

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonError(401, "UNAUTHORIZED", "Sign in to bookmark stories.");
  }

  const parsed = await parseJsonBody(request, BookmarkToggleSchema);
  if (!parsed.ok) return parsed.response;

  const published = await db.query.stories.findFirst({
    where: and(
      eq(stories.id, parsed.data.storyId),
      eq(stories.editorialStatus, "PUBLISHED")
    ),
    columns: { id: true },
  });
  if (!published) {
    return jsonError(404, "STORY_NOT_FOUND", "Published story not found.");
  }

  await db
    .insert(bookmarks)
    .values({ userId: auth.userId, storyId: parsed.data.storyId })
    .onConflictDoNothing();

  return jsonOk({ bookmarked: true, storyId: parsed.data.storyId }, 201);
}

export async function DELETE(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonError(401, "UNAUTHORIZED", "Sign in to manage bookmarks.");
  }

  const storyId = request.nextUrl.searchParams.get("storyId");
  if (!storyId) {
    return jsonError(400, "MISSING_STORY_ID", "storyId query parameter is required.");
  }
  const validated = BookmarkToggleSchema.safeParse({ storyId });
  if (!validated.success) {
    return jsonError(400, "INVALID_STORY_ID", "storyId must be a valid UUID.");
  }

  await db
    .delete(bookmarks)
    .where(and(eq(bookmarks.userId, auth.userId), eq(bookmarks.storyId, validated.data.storyId)));

  return jsonOk({ bookmarked: false, storyId });
}
