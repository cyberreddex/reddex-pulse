import { NextRequest } from "next/server";
import { listVulnerabilities } from "@/lib/data/public-queries";
import { jsonOk, parsePagination } from "@/lib/http/responses";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const { page, pageSize } = parsePagination(sp, 20);
  const kevOnly = sp.get("kevOnly") === "true";
  const severity = sp.get("severity") ?? undefined;
  const query = sp.get("q") ?? undefined;

  const { items, totalItems } = await listVulnerabilities({
    page,
    pageSize,
    kevOnly,
    severity,
    query,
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
