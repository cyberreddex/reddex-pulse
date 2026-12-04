import { NextRequest } from "next/server";
import {
  getIntelligenceOverview,
  listPublishedStories,
  listVulnerabilities,
} from "@/lib/data/public-queries";
import { jsonError, jsonOk, parsePagination } from "@/lib/http/responses";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

export async function GET(request: NextRequest) {
  const ip = extractClientIp(request);
  const rate = checkRateLimit(`search:${ip}`, { windowMs: 60_000, maxRequests: 45 });
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Search rate limit exceeded.", undefined, {
      "Retry-After": String(rate.retryAfterSeconds),
    });
  }

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const categorySlug = sp.get("category") ?? undefined;
  const minImportanceRaw = sp.get("minImportance");
  const minImportance = minImportanceRaw ? Number(minImportanceRaw) : undefined;
  const fromDateRaw = sp.get("fromDate");
  const fromDate =
    fromDateRaw && !Number.isNaN(Date.parse(fromDateRaw))
      ? new Date(fromDateRaw)
      : undefined;

  const { page, pageSize } = parsePagination(sp, 15);

  const [storiesRes, vulnsRes, intelRes] = await Promise.all([
    listPublishedStories({
      page,
      pageSize,
      categorySlug,
      minImportance: Number.isFinite(minImportance) ? minImportance : undefined,
      fromDate,
      query: q || undefined,
    }),
    listVulnerabilities({ page: 1, pageSize: 10, query: q || undefined }),
    getIntelligenceOverview(q || undefined),
  ]);

  return jsonOk({
    query: q,
    stories: {
      data: storiesRes.items,
      pagination: {
        page,
        pageSize,
        totalItems: storiesRes.totalItems,
        totalPages: Math.ceil(storiesRes.totalItems / pageSize),
      },
    },
    vulnerabilities: vulnsRes.items,
    intelligence: intelRes,
  });
}
