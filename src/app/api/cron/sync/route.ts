import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { getEnv } from "@/lib/config/env";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { runSyncIfStale } from "@/lib/workflow/auto-scheduler";

export const maxDuration = 60;

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = getEnv().CRON_SECRET.trim();
  if (!secret) {
    // Allow local/dev triggers when CRON_SECRET is unset; require secret in production
    return getEnv().NODE_ENV !== "production";
  }
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handleSync(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return jsonError(401, "UNAUTHORIZED", "Valid CRON_SECRET Bearer token required.");
  }

  const force = request.nextUrl.searchParams.get("force") === "true";
  const result = await runSyncIfStale(force);
  return jsonOk({
    ok: true,
    ...result,
    timestamp: new Date().toISOString(),
  });
}

export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}
