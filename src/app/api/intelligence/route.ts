import { NextRequest } from "next/server";
import { getIntelligenceOverview } from "@/lib/data/public-queries";
import { jsonOk } from "@/lib/http/responses";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? undefined;
  const data = await getIntelligenceOverview(q);
  return jsonOk({ data });
}
