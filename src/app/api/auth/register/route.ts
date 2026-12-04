import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roles, users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/crypto";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { RegisterSchema } from "@/lib/validation/schemas";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const ip = extractClientIp(request);
  const rate = checkRateLimit(`register:${ip}`, { windowMs: 900_000, maxRequests: 10 });
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many registration attempts.", undefined, {
      "Retry-After": String(rate.retryAfterSeconds),
    });
  }

  const parsed = await parseJsonBody(request, RegisterSchema);
  if (!parsed.ok) return parsed.response;

  const email = parsed.data.email.toLowerCase();
  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true },
  });
  if (existing) {
    return jsonError(409, "EMAIL_EXISTS", "An account with this email already exists.");
  }

  // Registration strictly grants READER role only — never admin roles
  const readerRole = await db.query.roles.findFirst({
    where: eq(roles.name, "READER"),
  });
  if (!readerRole) {
    return jsonError(500, "ROLE_MISSING", "Reader role is not configured.");
  }

  const [created] = await db
    .insert(users)
    .values({
      email,
      displayName: parsed.data.displayName,
      passwordHash: hashPassword(parsed.data.password),
      roleId: readerRole.id,
      isActive: true,
    })
    .returning({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
    });

  if (!created) {
    return jsonError(500, "USER_CREATE_FAILED", "Failed to create account.");
  }

  const { token, expiresAt } = await createSession({
    userId: created.id,
    mfaVerified: true,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
  });
  await setSessionCookie(token, expiresAt);

  await recordAuditLog({
    actorId: created.id,
    actorEmail: created.email,
    action: "USER_REGISTERED",
    resourceType: "user",
    resourceId: created.id,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
  });

  return jsonOk(
    {
      user: {
        id: created.id,
        email: created.email,
        displayName: created.displayName,
        role: "READER",
      },
    },
    201
  );
}
