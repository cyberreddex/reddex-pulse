import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { vulnerabilities } from "@/lib/db/schema";
import { safeExternalFetch } from "@/lib/security/ssrf";
import { getEnv } from "@/lib/config/env";
import {
  syncMitreAttackStix,
  type MitreStixSyncResult,
} from "./mitre-stix";
import { syncOfficialPublicIocs, type IocSyncResult } from "./iocs";

const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

const CisaKevItemSchema = z.object({
  cveID: z.string().regex(/^CVE-\d{4}-\d{4,}$/i),
  vendorProject: z.string().default("Unknown"),
  product: z.string().default("Unknown"),
  vulnerabilityName: z.string().default("Known Exploited Vulnerability"),
  dateAdded: z.string().optional(),
  shortDescription: z.string().default(""),
  requiredAction: z.string().optional(),
  dueDate: z.string().optional(),
  knownRansomwareCampaignUse: z.string().optional(),
  cwes: z.array(z.string()).optional(),
});

const CisaKevCatalogSchema = z.object({
  catalogVersion: z.string().optional(),
  vulnerabilities: z.array(CisaKevItemSchema),
});

export interface IntelSyncSummary {
  cisaKev: {
    synced: number;
    catalogVersion?: string;
    error?: string;
  };
  nvd: {
    synced: number;
    error?: string;
  };
  kevCvssEnriched: number;
  mitreAttack: MitreStixSyncResult;
  iocs: IocSyncResult;
}

function parseDateSafe(input?: string): Date | null {
  if (!input) return null;
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

function mapCvssToSeverity(
  score: number | null,
  fallback?: string
): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN" {
  if (score !== null) {
    if (score >= 9.0) return "CRITICAL";
    if (score >= 7.0) return "HIGH";
    if (score >= 4.0) return "MEDIUM";
    if (score > 0) return "LOW";
  }
  const upper = (fallback ?? "").toUpperCase();
  if (
    upper === "CRITICAL" ||
    upper === "HIGH" ||
    upper === "MEDIUM" ||
    upper === "LOW"
  ) {
    return upper;
  }
  return "UNKNOWN";
}

export async function syncCisaKev(limit = 40): Promise<{
  synced: number;
  catalogVersion?: string;
  error?: string;
}> {
  try {
    const res = await safeExternalFetch(CISA_KEV_URL, {
      timeoutMs: 18_000,
      maxBytes: 12 * 1024 * 1024,
    });
    if (res.status !== 200) {
      throw new Error(`CISA KEV returned HTTP ${res.status}`);
    }

    const parsed = CisaKevCatalogSchema.parse(JSON.parse(res.body));
    // Sort newest KEV additions first
    const recent = [...parsed.vulnerabilities]
      .sort((a, b) => (b.dateAdded ?? "").localeCompare(a.dateAdded ?? ""))
      .slice(0, limit);

    const now = new Date();
    let synced = 0;

    for (const item of recent) {
      const cveId = item.cveID.toUpperCase();
      const sourceUrl = `https://nvd.nist.gov/vuln/detail/${cveId}`;
      const kevDateAdded = parseDateSafe(item.dateAdded);
      const kevDueDate = parseDateSafe(item.dueDate);

      await db
        .insert(vulnerabilities)
        .values({
          cveId,
          title: item.vulnerabilityName,
          description: item.shortDescription || item.vulnerabilityName,
          severity: "HIGH", // Updated to exact CVSS severity when NVD syncs
          isKev: true,
          kevDateAdded,
          kevDueDate,
          kevRansomwareUse: item.knownRansomwareCampaignUse ?? "Unknown",
          kevRequiredAction: item.requiredAction ?? null,
          affectedVendors: [item.vendorProject],
          affectedProducts: [item.product],
          cweIds: item.cwes ?? [],
          references: [
            {
              name: "CISA Known Exploited Vulnerabilities Catalog",
              url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
              retrievedAt: now.toISOString(),
            },
            {
              name: `NVD Record (${cveId})`,
              url: sourceUrl,
              retrievedAt: now.toISOString(),
            },
          ],
          sourceName: "CISA KEV",
          sourceUrl,
          publishedAt: kevDateAdded ?? now,
          lastModifiedAt: now,
          syncedAt: now,
        })
        .onConflictDoUpdate({
          target: vulnerabilities.cveId,
          set: {
            isKev: true,
            kevDateAdded,
            kevDueDate,
            kevRansomwareUse: item.knownRansomwareCampaignUse ?? "Unknown",
            kevRequiredAction: item.requiredAction ?? null,
            syncedAt: now,
          },
        });
      synced++;
    }

    return { synced, catalogVersion: parsed.catalogVersion };
  } catch (err) {
    return {
      synced: 0,
      error: err instanceof Error ? err.message : "Failed to sync CISA KEV",
    };
  }
}

export async function syncRecentNvdCves(limit = 25): Promise<{
  synced: number;
  error?: string;
}> {
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 1000 * 60 * 60 * 24 * 7); // Last 7 days
    const url = new URL("https://services.nvd.nist.gov/rest/json/cves/2.0");
    url.searchParams.set("pubStartDate", start.toISOString());
    url.searchParams.set("pubEndDate", end.toISOString());
    url.searchParams.set("resultsPerPage", String(Math.min(50, limit)));

    const nvdApiKey = getEnv().NVD_API_KEY.trim();
    const headers: Record<string, string> = {};
    if (nvdApiKey) {
      headers.apiKey = nvdApiKey;
    }

    const res = await safeExternalFetch(url.toString(), {
      timeoutMs: 20_000,
      maxBytes: 10 * 1024 * 1024,
      headers,
    });
    if (res.status !== 200) {
      throw new Error(`NVD CVE API returned HTTP ${res.status}`);
    }

    const json = JSON.parse(res.body) as {
      vulnerabilities?: Array<{
        cve?: {
          id?: string;
          published?: string;
          lastModified?: string;
          descriptions?: Array<{ lang?: string; value?: string }>;
          metrics?: {
            cvssMetricV31?: Array<{
              cvssData?: {
                baseScore?: number;
                vectorString?: string;
                baseSeverity?: string;
              };
            }>;
          };
          weaknesses?: Array<{
            description?: Array<{ value?: string }>;
          }>;
          references?: Array<{ url?: string; source?: string }>;
        };
      }>;
    };

    const list = json.vulnerabilities ?? [];
    const now = new Date();
    let synced = 0;

    for (const entry of list) {
      const cve = entry.cve;
      if (!cve?.id || !/^CVE-\d{4}-\d{4,}$/i.test(cve.id)) continue;

      const cveId = cve.id.toUpperCase();
      const engDesc =
        cve.descriptions?.find((d) => d.lang === "en")?.value ??
        cve.descriptions?.[0]?.value ??
        "No NVD description provided yet.";

      const cvss = cve.metrics?.cvssMetricV31?.[0]?.cvssData;
      const score = typeof cvss?.baseScore === "number" ? cvss.baseScore : null;
      const severity = mapCvssToSeverity(score, cvss?.baseSeverity);
      const cweIds = (cve.weaknesses ?? [])
        .flatMap((w) => (w.description ?? []).map((d) => d.value ?? ""))
        .filter((v) => v.startsWith("CWE-"));
      const refs = (cve.references ?? [])
        .filter((r) => Boolean(r.url))
        .slice(0, 5)
        .map((r) => ({
          name: r.source ?? "Reference",
          url: r.url!,
          retrievedAt: now.toISOString(),
        }));

      const sourceUrl = `https://nvd.nist.gov/vuln/detail/${cveId}`;

      await db
        .insert(vulnerabilities)
        .values({
          cveId,
          title: `${cveId}: ${engDesc.slice(0, 120)}${engDesc.length > 120 ? "…" : ""}`,
          description: engDesc,
          cvssV3Score: score,
          cvssV3Vector: cvss?.vectorString ?? null,
          severity,
          isKev: false,
          cweIds: Array.from(new Set(cweIds)),
          references: [
            { name: "NIST NVD", url: sourceUrl, retrievedAt: now.toISOString() },
            ...refs,
          ],
          sourceName: "NIST NVD",
          sourceUrl,
          publishedAt: parseDateSafe(cve.published) ?? now,
          lastModifiedAt: parseDateSafe(cve.lastModified) ?? now,
          syncedAt: now,
        })
        .onConflictDoUpdate({
          target: vulnerabilities.cveId,
          set: {
            description: engDesc,
            cvssV3Score: score,
            cvssV3Vector: cvss?.vectorString ?? null,
            severity,
            lastModifiedAt: parseDateSafe(cve.lastModified) ?? now,
            syncedAt: now,
          },
        });
      synced++;
    }

    return { synced };
  } catch (err) {
    return {
      synced: 0,
      error: err instanceof Error ? err.message : "Failed to sync NVD CVEs",
    };
  }
}

/**
 * Enriches CISA KEV records that do not yet have official CVSS v3 scores
 * by querying NIST NVD CVE 2.0 in small rate-safe batches.
 */
export async function enrichKevCvssScores(limit = 8): Promise<number> {
  const missing = await db
    .select({ id: vulnerabilities.id, cveId: vulnerabilities.cveId })
    .from(vulnerabilities)
    .where(and(eq(vulnerabilities.isKev, true), isNull(vulnerabilities.cvssV3Score)))
    .limit(limit);

  if (missing.length === 0) return 0;

  const nvdApiKey = getEnv().NVD_API_KEY.trim();
  const headers: Record<string, string> = {};
  if (nvdApiKey) headers.apiKey = nvdApiKey;
  const delayMs = nvdApiKey ? 700 : 1800;

  let enriched = 0;

  for (const row of missing) {
    try {
      const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(
        row.cveId
      )}`;
      const res = await safeExternalFetch(url, {
        timeoutMs: 12_000,
        maxBytes: 2 * 1024 * 1024,
        headers,
      });
      if (res.status !== 200) continue;

      const json = JSON.parse(res.body) as {
        vulnerabilities?: Array<{
          cve?: {
            metrics?: {
              cvssMetricV31?: Array<{
                cvssData?: {
                  baseScore?: number;
                  vectorString?: string;
                  baseSeverity?: string;
                };
              }>;
              cvssMetricV30?: Array<{
                cvssData?: {
                  baseScore?: number;
                  vectorString?: string;
                  baseSeverity?: string;
                };
              }>;
            };
          };
        }>;
      };

      const metrics = json.vulnerabilities?.[0]?.cve?.metrics;
      const cvss =
        metrics?.cvssMetricV31?.[0]?.cvssData ??
        metrics?.cvssMetricV30?.[0]?.cvssData;

      if (cvss && typeof cvss.baseScore === "number") {
        await db
          .update(vulnerabilities)
          .set({
            cvssV3Score: cvss.baseScore,
            cvssV3Vector: cvss.vectorString ?? null,
            severity: mapCvssToSeverity(cvss.baseScore, cvss.baseSeverity),
            syncedAt: new Date(),
          })
          .where(eq(vulnerabilities.id, row.id));
        enriched++;
      }
    } catch {
      // Skip transient single-CVE NVD errors cleanly
    }

    await new Promise((r) => setTimeout(r, delayMs));
  }

  return enriched;
}

export async function syncOfficialThreatIntelligence(
  forceMitre = false
): Promise<IntelSyncSummary> {
  const cisaKev = await syncCisaKev(35);
  const nvd = await syncRecentNvdCves(20);
  const kevCvssEnriched = await enrichKevCvssScores(8);
  const mitreAttack = await syncMitreAttackStix(forceMitre);
  const iocs = await syncOfficialPublicIocs();
  return { cisaKev, nvd, kevCvssEnriched, mitreAttack, iocs };
}
