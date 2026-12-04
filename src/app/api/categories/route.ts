import { listCategoriesWithCounts } from "@/lib/data/public-queries";
import { jsonOk } from "@/lib/http/responses";

export async function GET() {
  const data = await listCategoriesWithCounts();
  return jsonOk({ data });
}
