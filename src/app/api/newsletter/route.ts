import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { newsletterSubscriptions } from "@/lib/db/schema";
import { generateOpaqueToken } from "@/lib/auth/crypto";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/http/responses";
import { NewsletterSubscribeSchema } from "@/lib/validation/schemas";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_BLOCKED", "Request origin is not permitted.");
  }

  const ip = extractClientIp(request);
  const rate = checkRateLimit(`newsletter:${ip}`, { windowMs: 300_000, maxRequests: 8 });
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many subscription requests.", undefined, {
      "Retry-After": String(rate.retryAfterSeconds),
    });
  }

  const parsed = await parseJsonBody(request, NewsletterSubscribeSchema);
  if (!parsed.ok) return parsed.response;

  const email = parsed.data.email.toLowerCase();
  const now = new Date();

  await db
    .insert(newsletterSubscriptions)
    .values({
      email,
      cadence: parsed.data.cadence,
      status: "ACTIVE",
      unsubscribeToken: generateOpaqueToken(24),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: newsletterSubscriptions.email,
      set: {
        cadence: parsed.data.cadence,
        status: "ACTIVE",
        updatedAt: now,
      },
    });

  return jsonOk(
    {
      subscribed: true,
      email,
      cadence: parsed.data.cadence,
      message: `Subscribed to REDDEx Pulse (${parsed.data.cadence.toLowerCase()} briefings).`,
    },
    201
  );
}
