import "@/lib/config/load-env";
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, getPool } from "./index";

async function runMigrations() {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  console.log(`[db:migrate] Running PostgreSQL migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.log("[db:migrate] Migrations applied successfully.");
  await getPool().end();
}

runMigrations().catch((err) => {
  console.error("[db:migrate] Failed:", err);
  process.exit(1);
});
