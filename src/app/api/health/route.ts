import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { getEnv, isGeminiConfigured } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    const env = getEnv();
    await db.execute(sql`SELECT 1`);
    return jsonOk({
      status: "ok",
      database: "connected",
      aiConfigured: isGeminiConfigured(),
      siteUrl: env.NEXT_PUBLIC_SITE_URL,
      latencyMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[HEALTH_CHECK_ERROR]", err);
    const hasDatabaseUrl = Boolean(
      process.env.DATABASE_URL?.trim() ||
        process.env.POSTGRES_URL?.trim() ||
        process.env.POSTGRES_PRISMA_URL?.trim()
    );
    const hasSessionSecret = Boolean(
      process.env.SESSION_SECRET?.trim() &&
        process.env.SESSION_SECRET.trim().length >= 32 &&
        !process.env.SESSION_SECRET.trim().startsWith("dev-only-")
    );
    return jsonError(
      503,
      "SERVICE_UNAVAILABLE",
      "Service health check failed.",
      {
        databaseUrlConfigured: hasDatabaseUrl,
        sessionSecretConfigured: hasSessionSecret,
      }
    );
  }
}
