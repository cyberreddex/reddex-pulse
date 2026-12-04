import net from "node:net";
import { db } from "@/lib/db";
import { indicators } from "@/lib/db/schema";
import { safeExternalFetch } from "@/lib/security/ssrf";

const FEODO_TRACKER_URL =
  "https://feodotracker.abuse.ch/downloads/ipblocklist.json";
const EMERGING_THREATS_URL =
  "https://rules.emergingthreats.net/blockrules/compromised-ips.txt";

interface FeodoEntry {
  ip_address?: string;
  port?: number;
  status?: string;
  first_seen?: string;
  last_online?: string;
  malware?: string;
}

function parseDateSafe(str?: string): Date {
  if (!str) return new Date();
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export interface IocSyncResult {
  feodoSynced: number;
  emergingThreatsSynced: number;
  error?: string;
}

/**
 * Syncs verified, publicly attributed network IOCs from official abuse.ch
 * Feodo Tracker (botnet C2 IPs) and Proofpoint Emerging Threats compromised IPs.
 */
export async function syncOfficialPublicIocs(): Promise<IocSyncResult> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 24 * 3600 * 1000);
  let feodoSynced = 0;
  let emergingThreatsSynced = 0;

  try {
    const feodoRes = await safeExternalFetch(FEODO_TRACKER_URL, {
      timeoutMs: 12_000,
      maxBytes: 2 * 1024 * 1024,
    });
    if (feodoRes.status === 200) {
      const parsed: unknown = JSON.parse(feodoRes.body);
      if (Array.isArray(parsed)) {
        for (const item of (parsed as FeodoEntry[]).slice(0, 20)) {
          const ip = item.ip_address?.trim();
          if (!ip || !net.isIP(ip)) continue;
          const firstSeen = parseDateSafe(item.first_seen);
          const lastSeen = parseDateSafe(item.last_online ?? item.first_seen);
          const sourceLabel = item.malware
            ? `abuse.ch Feodo Tracker (${item.malware})`
            : "abuse.ch Feodo Tracker";

          await db
            .insert(indicators)
            .values({
              iocType: "IP",
              value: ip,
              validationStatus: item.status === "online" ? "VERIFIED" : "REPORTED",
              confidence: "HIGH",
              sourceName: sourceLabel,
              sourceUrl: "https://feodotracker.abuse.ch/blocklist/",
              firstObservedAt: firstSeen,
              lastObservedAt: lastSeen,
              expiresAt,
            })
            .onConflictDoUpdate({
              target: [indicators.iocType, indicators.value],
              set: {
                validationStatus: item.status === "online" ? "VERIFIED" : "REPORTED",
                sourceName: sourceLabel,
                lastObservedAt: lastSeen,
                expiresAt,
              },
            });
          feodoSynced++;
        }
      }
    }
  } catch (err) {
    console.error("[IOC_SYNC_FEODO_ERROR]", err);
  }

  try {
    const etRes = await safeExternalFetch(EMERGING_THREATS_URL, {
      timeoutMs: 12_000,
      maxBytes: 2 * 1024 * 1024,
    });
    if (etRes.status === 200) {
      const lines = etRes.body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("#") && net.isIP(l))
        .slice(0, 15);

      for (const ip of lines) {
        await db
          .insert(indicators)
          .values({
            iocType: "IP",
            value: ip,
            validationStatus: "VERIFIED",
            confidence: "MEDIUM",
            sourceName: "Emerging Threats Compromised IPs",
            sourceUrl: "https://rules.emergingthreats.net/blockrules/compromised-ips.txt",
            firstObservedAt: now,
            lastObservedAt: now,
            expiresAt,
          })
          .onConflictDoUpdate({
            target: [indicators.iocType, indicators.value],
            set: {
              lastObservedAt: now,
              expiresAt,
            },
          });
        emergingThreatsSynced++;
      }
    }
  } catch (err) {
    return {
      feodoSynced,
      emergingThreatsSynced,
      error: err instanceof Error ? err.message : "Emerging Threats IOC sync error",
    };
  }

  return { feodoSynced, emergingThreatsSynced };
}
