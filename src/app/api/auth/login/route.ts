import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roles, users } from "@/lib/db/schema";
import { verifyPassword } from "@/lib/auth/crypto";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { LoginSchema } from "@/lib/validation/schemas";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const ip = extractClientIp(request);
  const rate = checkRateLimit(`login:${ip}`, { windowMs: 900_000, maxRequests: 12 });
  if (!rate.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many login attempts. Try again later.",
      undefined,
      { "Retry-After": String(rate.retryAfterSeconds) }
    );
  }

  const parsed = await parseJsonBody(request, LoginSchema);
  if (!parsed.ok) return parsed.response;

  const email = parsed.data.email.toLowerCase();
  const rows = await db
    .select({
      user: users,
      role: roles,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.email, email))
    .limit(1);

  const record = rows[0];
  if (
    !record ||
    !record.user.isActive ||
    !verifyPassword(parsed.data.password, record.user.passwordHash)
  ) {
    await recordAuditLog({
      actorEmail: email,
      action: "LOGIN_FAILED",
      resourceType: "auth",
      ipAddress: ip,
      userAgent: request.headers.get("user-agent"),
    });
    return jsonError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const requiresMfa = record.user.mfaEnabled;

  const { token, expiresAt } = await createSession({
    userId: record.user.id,
    mfaVerified: !requiresMfa,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
  });
  await setSessionCookie(token, expiresAt);

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, record.user.id));

  await recordAuditLog({
    actorId: record.user.id,
    actorEmail: record.user.email,
    action: "LOGIN_SUCCESS",
    resourceType: "auth",
    resourceId: record.user.id,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
    metadata: { mfaRequired: requiresMfa, role: record.role.name },
  });

  return jsonOk({
    mfaRequired: requiresMfa,
    user: {
      id: record.user.id,
      email: record.user.email,
      displayName: record.user.displayName,
      role: record.role.name,
      mfaEnabled: record.user.mfaEnabled,
    },
  });
}
