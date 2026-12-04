"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Clock, LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatRelativeDate } from "@/lib/utils";

interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  role: string;
}

interface BookmarkRow {
  bookmarkId: string;
  createdAt: string;
  categoryName: string | null;
  story: {
    id: string;
    slug: string;
    editorialHeadline: string;
    shortSummary: string;
    publishedAt: string | null;
    importanceScore: number;
  };
}

interface HistoryRow {
  id: string;
  readMode: string;
  lastReadAt: string;
  story: {
    id: string;
    slug: string;
    editorialHeadline: string;
    publishedAt: string | null;
  };
}

export function AccountClient({
  initialUser,
  initialBookmarks,
  initialHistory,
}: {
  initialUser: UserInfo | null;
  initialBookmarks: BookmarkRow[];
  initialHistory: HistoryRow[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [user, setUser] = React.useState<UserInfo | null>(initialUser);
  const [bookmarksList, setBookmarksList] = React.useState(initialBookmarks);
  const [historyList] = React.useState(initialHistory);
  const [authTab, setAuthTab] = React.useState<"login" | "register">("login");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const endpoint =
        authTab === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authTab === "login"
          ? { email, password }
          : { email, password, displayName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        user?: UserInfo;
        error?: { message: string };
      };
      if (!res.ok || !json.user) {
        setError(json.error?.message ?? "Authentication failed.");
        return;
      }

      setUser(json.user);
      pushToast({
        title: authTab === "login" ? "Signed in" : "Account created",
        variant: "success",
      });
      router.refresh();
    } catch {
      setError("Network error while authenticating.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setBookmarksList([]);
      pushToast({ title: "Signed out", variant: "info" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveBookmark = async (storyId: string) => {
    const res = await fetch(
      `/api/bookmarks?storyId=${encodeURIComponent(storyId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setBookmarksList((prev) => prev.filter((b) => b.story.id !== storyId));
      pushToast({ title: "Bookmark removed", variant: "info" });
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-6">
        <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 sm:p-8 space-y-5">
          <div className="flex gap-2 border-b border-[#1D2833] pb-4">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setError(null);
              }}
              className={`flex-1 rounded-[2px] py-2 text-xs font-semibold cursor-pointer ${
                authTab === "login"
                  ? "bg-[#B6FF56] text-[#080B0D]"
                  : "bg-[#0E1318] text-[#A6AFBA]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setError(null);
              }}
              className={`flex-1 rounded-[2px] py-2 text-xs font-semibold cursor-pointer ${
                authTab === "register"
                  ? "bg-[#B6FF56] text-[#080B0D]"
                  : "bg-[#0E1318] text-[#A6AFBA]"
              }`}
            >
              Create Reader Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authTab === "register" && (
              <div className="space-y-1.5">
                <label htmlFor="acc-name" className="text-xs text-[#A6AFBA]">
                  Display Name
                </label>
                <Input
                  id="acc-name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Chen"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="acc-email" className="text-xs text-[#A6AFBA]">
                Email Address
              </label>
              <Input
                id="acc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reader@domain.com"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="acc-pass" className="text-xs text-[#A6AFBA]">
                Password {authTab === "register" && "(min. 10 characters)"}
              </label>
              <Input
                id="acc-pass"
                type="password"
                required
                minLength={authTab === "register" ? 10 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#FF555D]">
                {error}
              </p>
            )}

            <Button type="submit" loading={busy} className="w-full">
              {authTab === "login" ? "Sign In" : "Create Free Reader Account"}
            </Button>
          </form>

          <p className="text-center font-mono text-[11px] text-[#6E7B8A]">
            Reading news is always free—accounts only sync bookmarks & history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Profile Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[3px] border border-[#1D2833] bg-[#111820] p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
              {user.displayName}
            </h2>
            <Badge tone="cyan">{user.role}</Badge>
          </div>
          <p className="font-mono text-xs text-[#A6AFBA]">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" loading={busy} onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      {/* Bookmarks */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
          <Bookmark className="h-4 w-4 text-[#B6FF56]" aria-hidden="true" />
          <h3 className="font-display text-xl font-bold text-[#F4F7F8]">
            Saved Bookmarks ({bookmarksList.length})
          </h3>
        </div>
        {bookmarksList.length === 0 ? (
          <p className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 text-sm text-[#A6AFBA]">
            No bookmarked stories yet. Click &ldquo;Bookmark&rdquo; on any published
            article to save it here.
          </p>
        ) : (
          <div className="space-y-3">
            {bookmarksList.map((b) => (
              <div
                key={b.bookmarkId}
                className="flex items-start justify-between gap-4 rounded-[3px] border border-[#1D2833] bg-[#111820] p-4"
              >
                <div className="space-y-1">
                  <Link
                    href={`/news/${b.story.slug}`}
                    className="font-display text-base font-semibold text-[#F4F7F8] hover:text-[#B6FF56]"
                  >
                    {b.story.editorialHeadline}
                  </Link>
                  <p className="text-xs text-[#A6AFBA] line-clamp-2">
                    {b.story.shortSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveBookmark(b.story.id)}
                  aria-label="Remove bookmark"
                  className="rounded-[2px] p-1.5 text-[#6E7B8A] hover:bg-[#17212A] hover:text-[#FF555D] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reading History */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
          <Clock className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
          <h3 className="font-display text-xl font-bold text-[#F4F7F8]">
            Recent Reading History ({historyList.length})
          </h3>
        </div>
        {historyList.length === 0 ? (
          <p className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 text-sm text-[#A6AFBA]">
            Stories you read while signed in appear here along with your preferred reading depth.
          </p>
        ) : (
          <ul className="divide-y divide-[#1D2833] rounded-[3px] border border-[#1D2833] bg-[#111820]">
            {historyList.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <Link
                  href={`/news/${h.story.slug}`}
                  className="font-medium text-[#F4F7F8] hover:text-[#B6FF56]"
                >
                  {h.story.editorialHeadline}
                </Link>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[#6E7B8A]">
                  <Badge tone="muted">{h.readMode.toUpperCase()}</Badge>
                  <span suppressHydrationWarning>
                    {formatRelativeDate(h.lastReadAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
