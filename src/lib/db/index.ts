import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { getEnv } from "@/lib/config/env";

type AppDatabase = NodePgDatabase<typeof schema>;

declare global {
  var __reddexPgPool: Pool | undefined;
  var __reddexDrizzleDb: AppDatabase | undefined;
}

function createPool(): Pool {
  const { DATABASE_URL } = getEnv();
  const isServerless = Boolean(process.env.VERCEL);
  const sslDisabled = DATABASE_URL.includes("sslmode=disable");
  const useSsl =
    !sslDisabled &&
    (DATABASE_URL.includes("supabase.co") ||
      DATABASE_URL.includes("neon.tech") ||
      DATABASE_URL.includes("sslmode="));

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

export function getDb(): AppDatabase {
  if (!globalThis.__reddexDrizzleDb) {
    globalThis.__reddexDrizzleDb = drizzle(getPool(), { schema });
  }
  return globalThis.__reddexDrizzleDb;
}

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
