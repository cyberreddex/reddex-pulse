import { NextRequest } from "next/server";
import { getPublishedStoryBySlug } from "@/lib/data/public-queries";
import { getAIProvider, ExtractiveFallbackAIProvider } from "@/lib/ai/provider";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { AskAiSchema } from "@/lib/validation/schemas";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const ip = extractClientIp(request);
  const limit = checkRateLimit(`ask-ai:${ip}`, { windowMs: 60_000, maxRequests: 12 });
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many AI requests. Please wait before asking again.",
      undefined,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  const parsed = await parseJsonBody(request, AskAiSchema);
  if (!parsed.ok) return parsed.response;

  const { slug } = await context.params;
  const story = await getPublishedStoryBySlug(slug);
  if (!story) {
    return jsonError(404, "STORY_NOT_FOUND", "Published story not found.");
  }

  const cves = story.entities
    .filter((e) => e.entityType === "CVE")
    .map((e) => e.entityValue);

  const questionPayload = {
    headline: story.editorialHeadline,
    shortSummary: story.shortSummary,
    fullExplanation: story.fullExplanation,
    simpleExplanation: story.simpleExplanation,
    technicalBreakdown: story.technicalBreakdown,
    whyItMatters: story.whyItMatters,
    whoIsAffected: story.whoIsAffected,
    defensiveRecommendations: story.defensiveRecommendations,
    sourceUrl: story.canonicalSourceUrl,
    cves,
    question: parsed.data.question,
  };

  const provider = getAIProvider();
  try {
    const result = await provider.answerStoryQuestion(questionPayload);
    return jsonOk({ data: result });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "transient upstream error";
    console.error("[ASK_AI_FALLBACK]", reason);
    const fallback = new ExtractiveFallbackAIProvider();
    const result = await fallback.answerStoryQuestion({
      ...questionPayload,
      fallbackReason: reason,
    });
    return jsonOk({ data: result });
  }
}
