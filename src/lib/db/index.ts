import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { getEnv } from "@/lib/config/env";

declare global {
  var __reddexPgPool: Pool | undefined;
}

function createPool(): Pool {
  const { DATABASE_URL } = getEnv();
  const isServerless = Boolean(process.env.VERCEL);
  const useSsl =
    DATABASE_URL.includes("supabase.co") ||
    DATABASE_URL.includes("neon.tech") ||
    DATABASE_URL.includes("sslmode=require");

  return new Pool({
    connectionString: DATABASE_URL,
    max: isServerless ? 5 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });
}

export function getPool(): Pool {
  if (!globalThis.__reddexPgPool) {
    globalThis.__reddexPgPool = createPool();
  }
  return globalThis.__reddexPgPool;
}

export const db = drizzle(getPool(), { schema });
export { schema };
