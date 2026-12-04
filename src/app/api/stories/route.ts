import { NextRequest } from "next/server";
import { listPublishedStories } from "@/lib/data/public-queries";
import { jsonOk, parsePagination } from "@/lib/http/responses";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const { page, pageSize } = parsePagination(sp, 18);

  const categorySlug = sp.get("category") ?? undefined;
  const tagSlug = sp.get("tag") ?? undefined;
  const breakingOnly = sp.get("breaking") === "true";
  const featuredOnly = sp.get("featured") === "true";
  const minImportanceRaw = sp.get("minImportance");
  const minImportance = minImportanceRaw ? Number(minImportanceRaw) : undefined;
  const sort = sp.get("sort") === "importance" ? "importance" : "latest";
  const query = sp.get("q") ?? undefined;

  const fromDateRaw = sp.get("fromDate");
  const toDateRaw = sp.get("toDate");
  const fromDate = fromDateRaw && !Number.isNaN(Date.parse(fromDateRaw)) ? new Date(fromDateRaw) : undefined;
  const toDate = toDateRaw && !Number.isNaN(Date.parse(toDateRaw)) ? new Date(toDateRaw) : undefined;

  const { items, totalItems } = await listPublishedStories({
    page,
    pageSize,
    categorySlug,
    tagSlug,
    breakingOnly,
    featuredOnly,
    minImportance: Number.isFinite(minImportance) ? minImportance : undefined,
    fromDate,
    toDate,
    query,
    sort,
  });

  return jsonOk({
    data: items,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  });
}
