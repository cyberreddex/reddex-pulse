import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { readingHistory, stories } from "@/lib/db/schema";
import { getCurrentAuth } from "@/lib/auth/session";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { ReadingHistorySchema } from "@/lib/validation/schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export async function GET() {
  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonError(401, "UNAUTHORIZED", "Sign in to view reading history.");
  }

  const rows = await db
    .select({
      id: readingHistory.id,
      readMode: readingHistory.readMode,
      lastReadAt: readingHistory.lastReadAt,
      story: {
        id: stories.id,
        slug: stories.slug,
        editorialHeadline: stories.editorialHeadline,
        publishedAt: stories.publishedAt,
      },
    })
    .from(readingHistory)
    .innerJoin(stories, eq(readingHistory.storyId, stories.id))
    .where(
      and(
        eq(readingHistory.userId, auth.userId),
        eq(stories.editorialStatus, "PUBLISHED")
      )
    )
    .orderBy(desc(readingHistory.lastReadAt))
    .limit(30);

  return jsonOk({ data: rows });
}

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const auth = await getCurrentAuth();
  if (!auth) {
    return jsonOk({ recorded: false });
  }

  const parsed = await parseJsonBody(request, ReadingHistorySchema);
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

  const now = new Date();
  await db
    .insert(readingHistory)
    .values({
      userId: auth.userId,
      storyId: parsed.data.storyId,
      readMode: parsed.data.readMode,
      lastReadAt: now,
    })
    .onConflictDoUpdate({
      target: [readingHistory.userId, readingHistory.storyId],
      set: { readMode: parsed.data.readMode, lastReadAt: now },
    });

  return jsonOk({ recorded: true });
}
