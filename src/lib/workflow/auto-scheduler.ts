import { max } from "drizzle-orm";
import { db } from "@/lib/db";
import { sources, vulnerabilities } from "@/lib/db/schema";
import { runFullAutonomousCycle } from "./autonomous-runner";

const FEED_STALE_MS = 25 * 60 * 1000; // 25 minutes
const INTEL_STALE_MS = 6 * 60 * 60 * 1000; // 6 hours
const INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

declare global {
  var __reddexSyncInFlight: Promise<unknown> | null | undefined;
  var __reddexSchedulerStarted: boolean | undefined;
}

export async function runSyncIfStale(force = false): Promise<{
  ran: boolean;
  reason: string;
}> {
  if (globalThis.__reddexSyncInFlight) {
    return { ran: false, reason: "sync_already_in_progress" };
  }

  const now = Date.now();
  let feedsStale = force;
  let intelStale = force;

  if (!force) {
    try {
      const [srcRow, vulnRow] = await Promise.all([
        db.select({ latest: max(sources.lastFetchedAt) }).from(sources),
        db.select({ latest: max(vulnerabilities.syncedAt) }).from(vulnerabilities),
      ]);

      const lastFeed = srcRow[0]?.latest?.getTime() ?? 0;
      const lastIntel = vulnRow[0]?.latest?.getTime() ?? 0;

      feedsStale = now - lastFeed >= FEED_STALE_MS;
      intelStale = now - lastIntel >= INTEL_STALE_MS;
    } catch (err) {
      console.error("[auto-scheduler] Failed to inspect freshness:", err);
      return { ran: false, reason: "db_check_failed" };
    }
  }

  if (!feedsStale && !intelStale) {
    return { ran: false, reason: "data_is_fresh" };
  }

  const task = runFullAutonomousCycle({
    maxItemsPerSource: 6,
    aiBatchLimit: 10,
    syncIntel: intelStale,
  })
    .then((res) => {
      console.log(
        `[auto-scheduler] Autonomous sync finished: published=${res.ai.autoPublished} reconciled=${res.pendingReconciled.published} intel=${intelStale ? "synced" : "fresh"}`
      );
      return res;
    })
    .catch((err) => {
      console.error("[auto-scheduler] Autonomous sync error:", err);
    })
    .finally(() => {
      globalThis.__reddexSyncInFlight = null;
    });

  globalThis.__reddexSyncInFlight = task;
  await task;
  return { ran: true, reason: force ? "forced" : "stale_refresh" };
}

/**
 * Non-blocking fire-and-forget trigger for SSR pages so visitors never wait on feeds.
 */
export function triggerBackgroundSyncIfStale(): void {
  if (process.env.NODE_ENV === "test" || process.env.VERCEL) return;
  if (globalThis.__reddexSyncInFlight) return;
  void runSyncIfStale(false).catch(() => {});
}

/**
 * Starts the built-in Node background scheduler once per server process
 * (works automatically in `pnpm dev`, `pnpm start`, Docker, or VPS).
 */
export function startInProcessScheduler(): void {
  if (process.env.NODE_ENV === "test" || process.env.VERCEL) return;
  if (globalThis.__reddexSchedulerStarted) return;
  globalThis.__reddexSchedulerStarted = true;

  // Initial freshness check shortly after server boot
  const bootTimer = setTimeout(() => {
    void runSyncIfStale(false).catch(() => {});
  }, 5_000);
  if (typeof bootTimer.unref === "function") bootTimer.unref();

  // Recurring autonomous cycle every 30 minutes
  const interval = setInterval(() => {
    void runSyncIfStale(false).catch(() => {});
  }, INTERVAL_MS);
  if (typeof interval.unref === "function") interval.unref();

  console.log("[auto-scheduler] Zero-touch autonomous ingestion & publishing scheduler active (30m interval).");
}
