import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { isGeminiConfigured } from "@/lib/config/env";

export async function GET() {
  const started = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    return jsonOk({
      status: "ok",
      database: "connected",
      aiConfigured: isGeminiConfigured(),
      latencyMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[HEALTH_CHECK_ERROR]", err);
    return jsonError(503, "SERVICE_UNAVAILABLE", "Database connectivity check failed.");
  }
}
