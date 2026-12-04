import { XMLParser } from "fast-xml-parser";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { rawArticles, sourceFetchLogs, sources } from "@/lib/db/schema";
import { safeExternalFetch } from "@/lib/security/ssrf";
import {
  canonicalizeUrl,
  computeContentHash,
  normalizeHeadline,
} from "@/lib/clustering/dedupe";
import { stripHtml } from "@/lib/utils";

export interface ParsedFeedItem {
  externalId: string | null;
  canonicalUrl: string;
  originalHeadline: string;
  rawExcerpt: string;
  authorName: string | null;
  publishedAt: Date | null;
  rawMetadata: Record<string, unknown>;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  processEntities: false, // Prevents XXE / entity expansion attacks
  trimValues: true,
});

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function extractTextValue(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object" && "#text" in val) {
    return String((val as { "#text": unknown })["#text"] ?? "");
  }
  return "";
}

function extractAtomLink(linkField: unknown): string {
  const candidates = asArray(
    linkField as Record<string, unknown> | string | Array<Record<string, unknown> | string>
  );
  for (const item of candidates) {
    if (typeof item === "string") return item;
    if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const rel = String(obj["@_rel"] ?? "alternate");
      const href = String(obj["@_href"] ?? "");
      if (href && (rel === "alternate" || rel === "")) return href;
    }
  }
  for (const item of candidates) {
    if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      if (obj["@_href"]) return String(obj["@_href"]);
    }
  }
  return "";
}

function safeParseDate(input: unknown): Date | null {
  const str = extractTextValue(input).trim();
  if (!str) return null;
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parseFeedXml(xmlText: string): ParsedFeedItem[] {
  const parsed = xmlParser.parse(xmlText) as Record<string, unknown>;
  const results: ParsedFeedItem[] = [];

  // RSS 2.0
  const rssChannel = (parsed.rss as Record<string, unknown> | undefined)?.channel as
    | Record<string, unknown>
    | undefined;
  if (rssChannel) {
    const items = asArray(rssChannel.item as Record<string, unknown>[]);
    for (const item of items) {
      const rawUrl = extractTextValue(item.link).trim();
      const title = stripHtml(extractTextValue(item.title)).trim();
      if (!rawUrl || !title) continue;

      let canonicalUrl: string;
      try {
        canonicalUrl = canonicalizeUrl(rawUrl);
        if (!canonicalUrl.startsWith("https://") && !canonicalUrl.startsWith("http://")) {
          continue;
        }
      } catch {
        continue;
      }

      const rawDesc =
        extractTextValue(item.description) ||
        extractTextValue(item["content:encoded"]) ||
        "";
      const excerpt = stripHtml(rawDesc).slice(0, 1800);
      const author =
        extractTextValue(item["dc:creator"]) ||
        extractTextValue(item.author) ||
        null;
      const guid = extractTextValue(item.guid) || null;
      const publishedAt = safeParseDate(item.pubDate ?? item["dc:date"]);

      results.push({
        externalId: guid ? guid.slice(0, 500) : null,
        canonicalUrl,
        originalHeadline: title.slice(0, 400),
        rawExcerpt: excerpt,
        authorName: author ? stripHtml(author).slice(0, 180) : null,
        publishedAt,
        rawMetadata: { format: "rss" },
      });
    }
    return results;
  }

  // Atom 1.0
  const atomFeed = parsed.feed as Record<string, unknown> | undefined;
  if (atomFeed) {
    const entries = asArray(atomFeed.entry as Record<string, unknown>[]);
    for (const entry of entries) {
      const rawUrl = extractAtomLink(entry.link).trim();
      const title = stripHtml(extractTextValue(entry.title)).trim();
      if (!rawUrl || !title) continue;

      let canonicalUrl: string;
      try {
        canonicalUrl = canonicalizeUrl(rawUrl);
      } catch {
        continue;
      }

      const rawSummary =
        extractTextValue(entry.summary) || extractTextValue(entry.content) || "";
      const excerpt = stripHtml(rawSummary).slice(0, 1800);
      const authorObj = entry.author as Record<string, unknown> | undefined;
      const author = authorObj ? extractTextValue(authorObj.name) : null;
      const id = extractTextValue(entry.id) || null;
      const publishedAt = safeParseDate(entry.published ?? entry.updated);

      results.push({
        externalId: id ? id.slice(0, 500) : null,
        canonicalUrl,
        originalHeadline: title.slice(0, 400),
        rawExcerpt: excerpt,
        authorName: author ? stripHtml(author).slice(0, 180) : null,
        publishedAt,
        rawMetadata: { format: "atom" },
      });
    }
  }

  return results;
}

export interface SourceIngestSummary {
  sourceId: string;
  sourceName: string;
  status: "SUCCESS" | "PARTIAL" | "FAILED";
  discovered: number;
  inserted: number;
  deduplicated: number;
  error?: string;
}

export async function ingestSourceById(
  sourceId: string,
  maxItemsPerSource = 12
): Promise<SourceIngestSummary> {
  const source = await db.query.sources.findFirst({
    where: eq(sources.id, sourceId),
  });
  if (!source) {
    throw new Error(`Source not found: ${sourceId}`);
  }

  const startedAt = new Date();
  let httpStatus: number | null = null;

  try {
    const fetched = await safeExternalFetch(source.feedUrl, {
      timeoutMs: 12_000,
      maxBytes: 2 * 1024 * 1024,
      maxRedirects: 3,
    });
    httpStatus = fetched.status;

    if (fetched.status < 200 || fetched.status >= 300) {
      throw new Error(`Upstream feed returned HTTP ${fetched.status}`);
    }

    const items = parseFeedXml(fetched.body).slice(0, maxItemsPerSource);
    const maxAgeCutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    let inserted = 0;
    let deduplicated = 0;

    for (const item of items) {
      if (item.publishedAt && item.publishedAt < maxAgeCutoff) {
        deduplicated++;
        continue;
      }
      const normHeadline = normalizeHeadline(item.originalHeadline);
      const contentHash = computeContentHash(item.originalHeadline, item.rawExcerpt);

      const insertedRows = await db
        .insert(rawArticles)
        .values({
          sourceId: source.id,
          externalId: item.externalId,
          canonicalUrl: item.canonicalUrl,
          originalHeadline: item.originalHeadline,
          normalizedHeadline: normHeadline,
          rawExcerpt: item.rawExcerpt,
          authorName: item.authorName,
          publishedAt: item.publishedAt,
          contentHash,
          processingStatus: "NORMALIZED",
          rawMetadata: item.rawMetadata,
        })
        .onConflictDoNothing({ target: rawArticles.canonicalUrl })
        .returning({ id: rawArticles.id });

      if (insertedRows.length > 0) {
        inserted++;
      } else {
        deduplicated++;
      }
    }

    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();

    await db.insert(sourceFetchLogs).values({
      sourceId: source.id,
      status: "SUCCESS",
      itemsDiscovered: items.length,
      itemsInserted: inserted,
      itemsDeduplicated: deduplicated,
      httpStatus,
      durationMs,
      startedAt,
      completedAt,
    });

    await db
      .update(sources)
      .set({
        lastFetchedAt: completedAt,
        lastSuccessAt: completedAt,
        lastError: null,
        updatedAt: completedAt,
      })
      .where(eq(sources.id, source.id));

    return {
      sourceId: source.id,
      sourceName: source.name,
      status: "SUCCESS",
      discovered: items.length,
      inserted,
      deduplicated,
    };
  } catch (err) {
    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();
    const message = err instanceof Error ? err.message : "Unknown ingestion error";

    await db.insert(sourceFetchLogs).values({
      sourceId: source.id,
      status: "FAILED",
      itemsDiscovered: 0,
      itemsInserted: 0,
      itemsDeduplicated: 0,
      httpStatus,
      durationMs,
      errorMessage: message.slice(0, 1000),
      startedAt,
      completedAt,
    });

    await db
      .update(sources)
      .set({
        lastFetchedAt: completedAt,
        lastError: message.slice(0, 1000),
        updatedAt: completedAt,
      })
      .where(eq(sources.id, source.id));

    return {
      sourceId: source.id,
      sourceName: source.name,
      status: "FAILED",
      discovered: 0,
      inserted: 0,
      deduplicated: 0,
      error: message,
    };
  }
}

export async function ingestAllActiveSources(
  maxItemsPerSource = 10
): Promise<SourceIngestSummary[]> {
  const activeSources = await db
    .select()
    .from(sources)
    .where(eq(sources.isActive, true));

  const summaries: SourceIngestSummary[] = [];
  for (const src of activeSources) {
    const result = await ingestSourceById(src.id, maxItemsPerSource);
    summaries.push(result);
  }
  return summaries;
}
