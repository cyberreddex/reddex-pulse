import { NextRequest } from "next/server";
import { destroyCurrentSession, getCurrentAuth } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { recordAuditLog } from "@/lib/security/audit";
import { extractClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const auth = await getCurrentAuth();
  await destroyCurrentSession();

  if (auth) {
    await recordAuditLog({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "LOGOUT",
      resourceType: "auth",
      ipAddress: extractClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });
  }

  return jsonOk({ loggedOut: true });
}
