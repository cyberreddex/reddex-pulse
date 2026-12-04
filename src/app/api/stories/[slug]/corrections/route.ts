import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { correctionReports } from "@/lib/db/schema";
import { getPublishedStoryBySlug } from "@/lib/data/public-queries";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { CorrectionReportSchema } from "@/lib/validation/schemas";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const ip = extractClientIp(request);
  const limit = checkRateLimit(`correction:${ip}`, { windowMs: 300_000, maxRequests: 6 });
  if (!limit.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many correction reports submitted recently.", undefined, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const parsed = await parseJsonBody(request, CorrectionReportSchema);
  if (!parsed.ok) return parsed.response;

  const { slug } = await context.params;
  const story = await getPublishedStoryBySlug(slug);
  if (!story) {
    return jsonError(404, "STORY_NOT_FOUND", "Published story not found.");
  }

  const [created] = await db
    .insert(correctionReports)
    .values({
      storyId: story.id,
      reporterEmail: parsed.data.reporterEmail || null,
      issueType: parsed.data.issueType,
      description: parsed.data.description,
      status: "OPEN",
    })
    .returning({ id: correctionReports.id, createdAt: correctionReports.createdAt });

  return jsonOk(
    {
      data: created,
      message: "Correction report logged for source verification.",
    },
    201
  );
}
