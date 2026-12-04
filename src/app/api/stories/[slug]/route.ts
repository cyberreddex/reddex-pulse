import { NextRequest } from "next/server";
import { getPublishedStoryBySlug } from "@/lib/data/public-queries";
import { jsonError, jsonOk } from "@/lib/http/responses";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const story = await getPublishedStoryBySlug(slug);
  if (!story) {
    return jsonError(404, "STORY_NOT_FOUND", "Published story not found.");
  }
  return jsonOk({ data: story });
}
