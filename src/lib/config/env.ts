import { z } from "zod";

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

export function resolveSiteUrl(rawUrl?: string): string {
  const candidates = [
    rawUrl,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    "http://localhost:3000",
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(normalized);
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
    } catch {
      continue;
    }
  }

  return "http://localhost:3000";
}

const EnvSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(["development", "test", "production"]).default("development")
  ),
  DATABASE_URL: z.preprocess(
    (v) =>
      emptyToUndefined(v) ??
      emptyToUndefined(process.env.POSTGRES_URL) ??
      emptyToUndefined(process.env.POSTGRES_PRISMA_URL),
    z
      .string()
      .min(1, "DATABASE_URL is required")
      .default("postgresql://localhost:5432/reddex_pulse")
  ),
  SESSION_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(32, "SESSION_SECRET must be at least 32 characters")
      .default("dev-only-session-secret-change-in-production-32chars")
  ),
  NEXT_PUBLIC_SITE_URL: z.preprocess(
    (v) => {
      const cleaned = emptyToUndefined(v);
      return cleaned === undefined ? resolveSiteUrl() : cleaned;
    },
    z
      .string()
      .url("NEXT_PUBLIC_SITE_URL must be a valid URL")
      .transform((u) => u.replace(/\/+$/, ""))
  ),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.preprocess(
    emptyToUndefined,
    z.string().default("gemini-3.5-flash-lite")
  ),
  NVD_API_KEY: z.string().optional().default(""),
  AUTO_PUBLISH_ENABLED: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .default("true")
      .transform((v) => v.toLowerCase() !== "false" && v !== "0")
  ),
  AUTO_PUBLISH_MIN_CONFIDENCE: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(50).max(100).default(70)
  ),
  CRON_SECRET: z.string().optional().default(""),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  if (
    !isBuildPhase &&
    parsed.data.NODE_ENV === "production" &&
    parsed.data.SESSION_SECRET.startsWith("dev-only-")
  ) {
    throw new Error(
      "SESSION_SECRET must be configured with a real secret in production."
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function isGeminiConfigured(): boolean {
  const key = getEnv().GEMINI_API_KEY.trim();
  return key.length > 0;
}
