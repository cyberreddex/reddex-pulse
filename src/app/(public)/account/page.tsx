import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookmarks, categories, readingHistory, stories } from "@/lib/db/schema";
import { getCurrentAuth } from "@/lib/auth/session";
import { AccountClient } from "@/components/auth/account-client";

export const metadata: Metadata = {
  title: "Reader Account",
  description:
    "Manage your optional REDDEx Pulse reader account, saved bookmarks, and reading history.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const auth = await getCurrentAuth();

  if (!auth) {
    return (
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <header className="text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
            Optional Reader Personalization
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F4F7F8]">
            Reader Account
          </h1>
          <p className="text-sm text-[#A6AFBA]">
            Reading news never requires registration. Sign in or create a free account
            to sync bookmarks and reading history.
          </p>
        </header>
        <AccountClient initialUser={null} initialBookmarks={[]} initialHistory={[]} />
      </div>
    );
  }

  const [bookmarkRows, historyRows] = await Promise.all([
    db
      .select({
        bookmarkId: bookmarks.id,
        createdAt: bookmarks.createdAt,
        categoryName: categories.name,
        story: {
          id: stories.id,
          slug: stories.slug,
          editorialHeadline: stories.editorialHeadline,
          shortSummary: stories.shortSummary,
          publishedAt: stories.publishedAt,
          importanceScore: stories.importanceScore,
        },
      })
      .from(bookmarks)
      .innerJoin(stories, eq(bookmarks.storyId, stories.id))
      .leftJoin(categories, eq(stories.categoryId, categories.id))
      .where(
        and(eq(bookmarks.userId, auth.userId), eq(stories.editorialStatus, "PUBLISHED"))
      )
      .orderBy(desc(bookmarks.createdAt)),
    db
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
      .limit(25),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-[#1D2833] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
          Reader Workspace
        </p>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8]">
          Your Account
        </h1>
      </header>
      <AccountClient
        initialUser={{
          id: auth.userId,
          email: auth.email,
          displayName: auth.displayName,
          role: auth.role,
        }}
        initialBookmarks={bookmarkRows.map((b) => ({
          ...b,
          createdAt: b.createdAt.toISOString(),
          story: {
            ...b.story,
            publishedAt: b.story.publishedAt?.toISOString() ?? null,
          },
        }))}
        initialHistory={historyRows.map((h) => ({
          ...h,
          lastReadAt: h.lastReadAt.toISOString(),
          story: {
            ...h.story,
            publishedAt: h.story.publishedAt?.toISOString() ?? null,
          },
        }))}
      />
    </div>
  );
}
