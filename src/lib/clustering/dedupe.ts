import crypto from "node:crypto";

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "source",
]);

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "in",
  "on",
  "of",
  "to",
  "for",
  "with",
  "and",
  "or",
  "by",
  "from",
  "at",
  "as",
  "is",
  "are",
  "was",
  "were",
  "be",
  "new",
  "now",
  "after",
  "over",
  "into",
  "its",
  "that",
  "this",
]);

export function canonicalizeUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  parsed.hash = "";
  parsed.hostname = parsed.hostname.toLowerCase();

  for (const key of Array.from(parsed.searchParams.keys())) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) {
      parsed.searchParams.delete(key);
    }
  }
  parsed.searchParams.sort();

  // Remove trailing slash except root
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  return parsed.toString();
}

export function normalizeHeadline(headline: string): string {
  return headline
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSignificantTokens(text: string): Set<string> {
  const normalized = normalizeHeadline(text);
  const tokens = normalized
    .split(" ")
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
  return new Set(tokens);
}

export function computeHeadlineSimilarity(a: string, b: string): number {
  const setA = extractSignificantTokens(a);
  const setB = extractSignificantTokens(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function computeContentHash(headline: string, excerpt: string): string {
  const payload = `${normalizeHeadline(headline)}::${excerpt.trim().slice(0, 600)}`;
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export interface DuplicateCandidate {
  storyId: string;
  editorialHeadline: string;
  similarity: number;
  reason: "EXACT_URL" | "EXACT_NORMALIZED_HEADLINE" | "HIGH_TITLE_SIMILARITY";
  autoMergeRecommended: boolean;
}

/**
 * Evaluates existing stories against a candidate article.
 * IMPORTANT INVARIANT: Never recommends auto-merging unrelated incidents solely
 * because they share a single CVE or organization name — requires high overall
 * headline/event overlap (>= 0.72) or identical URL/normalized headline.
 */
export function findDuplicateCandidates(
  candidate: {
    canonicalUrl: string;
    headline: string;
  },
  existingStories: Array<{
    id: string;
    editorialHeadline: string;
    originalHeadline: string;
    canonicalSourceUrl: string;
  }>
): DuplicateCandidate[] {
  const normCandidate = normalizeHeadline(candidate.headline);
  const results: DuplicateCandidate[] = [];

  for (const story of existingStories) {
    if (story.canonicalSourceUrl === candidate.canonicalUrl) {
      results.push({
        storyId: story.id,
        editorialHeadline: story.editorialHeadline,
        similarity: 1,
        reason: "EXACT_URL",
        autoMergeRecommended: true,
      });
      continue;
    }

    const normExistingOrig = normalizeHeadline(story.originalHeadline);
    const normExistingEd = normalizeHeadline(story.editorialHeadline);
    if (normCandidate === normExistingOrig || normCandidate === normExistingEd) {
      results.push({
        storyId: story.id,
        editorialHeadline: story.editorialHeadline,
        similarity: 1,
        reason: "EXACT_NORMALIZED_HEADLINE",
        autoMergeRecommended: true,
      });
      continue;
    }

    const simOrig = computeHeadlineSimilarity(candidate.headline, story.originalHeadline);
    const simEd = computeHeadlineSimilarity(candidate.headline, story.editorialHeadline);
    const best = Math.max(simOrig, simEd);

    // Threshold 0.45 surfaces candidate to human editor in inbox;
    // only >= 0.78 qualifies as strong duplicate candidate (still editor-reviewable)
    if (best >= 0.45) {
      results.push({
        storyId: story.id,
        editorialHeadline: story.editorialHeadline,
        similarity: Number(best.toFixed(2)),
        reason: "HIGH_TITLE_SIMILARITY",
        autoMergeRecommended: best >= 0.78,
      });
    }
  }

  return results.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}
