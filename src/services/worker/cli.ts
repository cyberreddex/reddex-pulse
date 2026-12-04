import "@/lib/config/load-env";
import { getPool } from "@/lib/db";
import { ingestAllActiveSources } from "@/lib/ingestion/service";
import { processPendingRawArticles } from "@/lib/ai/processor";
import { syncOfficialThreatIntelligence } from "@/lib/intelligence/service";
import { generateBriefingDraft } from "@/lib/briefings/service";
import {
  publishDueScheduledStories,
  runFullAutonomousCycle,
  validateAndAutoPublishPendingStories,
} from "@/lib/workflow/autonomous-runner";

async function main() {
  const command = (process.argv[2] ?? "auto").toLowerCase();
  const subArg = (process.argv[3] ?? "daily").toUpperCase();

  console.log(`[worker] Starting command: ${command}`);

  switch (command) {
    case "auto":
    case "all": {
      const result = await runFullAutonomousCycle({
        maxItemsPerSource: 8,
        aiBatchLimit: 15,
        syncIntel: true,
      });
      console.log(JSON.stringify({ job: "auto", result }, null, 2));
      break;
    }
    case "ingest": {
      const result = await ingestAllActiveSources(8);
      console.log(JSON.stringify({ job: "ingest", result }, null, 2));
      break;
    }
    case "process-ai": {
      const result = await processPendingRawArticles(15);
      console.log(JSON.stringify({ job: "process-ai", result }, null, 2));
      break;
    }
    case "reconcile": {
      const scheduledPublished = await publishDueScheduledStories();
      const pendingReconciled = await validateAndAutoPublishPendingStories();
      console.log(
        JSON.stringify(
          { job: "reconcile", scheduledPublished, pendingReconciled },
          null,
          2
        )
      );
      break;
    }
    case "sync-intel": {
      const result = await syncOfficialThreatIntelligence();
      console.log(JSON.stringify({ job: "sync-intel", result }, null, 2));
      break;
    }
    case "generate-briefing": {
      const type = subArg === "WEEKLY" ? "WEEKLY" : "DAILY";
      const result = await generateBriefingDraft(type);
      console.log(
        JSON.stringify({ job: "generate-briefing", type, result }, null, 2)
      );
      break;
    }
    default:
      console.error(
        `Unknown worker command "${command}". Use: auto | ingest | process-ai | reconcile | sync-intel | generate-briefing [daily|weekly]`
      );
      process.exitCode = 1;
  }

  await getPool().end();
}

main().catch(async (err) => {
  console.error("[worker] Fatal error:", err);
  await getPool().end();
  process.exit(1);
});
