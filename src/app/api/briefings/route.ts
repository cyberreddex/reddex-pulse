import { NextRequest } from "next/server";
import { listPublishedBriefings } from "@/lib/data/public-queries";
import { jsonOk } from "@/lib/http/responses";

export async function GET(request: NextRequest) {
  const rawType = request.nextUrl.searchParams.get("type")?.toUpperCase();
  const type =
    rawType === "DAILY" || rawType === "WEEKLY" ? rawType : undefined;
  const data = await listPublishedBriefings(type, 15);
  return jsonOk({ data });
}
