import { NextRequest } from "next/server";
import { getVulnerabilityDetailByCveId } from "@/lib/data/public-queries";
import { jsonError, jsonOk } from "@/lib/http/responses";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ cveId: string }> }
) {
  const { cveId } = await context.params;
  const normalized = cveId.trim().toUpperCase();
  if (!/^CVE-\d{4}-\d{4,7}$/.test(normalized)) {
    return jsonError(400, "INVALID_CVE_ID", "Provide a valid CVE identifier (e.g., CVE-2026-12345).");
  }
  const detail = await getVulnerabilityDetailByCveId(normalized);
  if (!detail) {
    return jsonError(404, "VULNERABILITY_NOT_FOUND", `No tracked record or story references found for ${normalized}.`);
  }
  return jsonOk({ data: detail });
}
