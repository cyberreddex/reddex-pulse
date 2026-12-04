import { count, max } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  campaigns,
  malwareFamilies,
  techniques,
  threatActors,
  type SourceRef,
} from "@/lib/db/schema";
import { safeExternalFetch } from "@/lib/security/ssrf";
import { slugify, truncateText } from "@/lib/utils";

const MITRE_ENTERPRISE_STIX_URL =
  "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json";

interface StixExternalRef {
  source_name?: string;
  external_id?: string;
  url?: string;
}

interface StixObject {
  type?: string;
  id?: string;
  name?: string;
  description?: string;
  aliases?: string[];
  x_mitre_aliases?: string[];
  x_mitre_platforms?: string[];
  x_mitre_detection?: string;
  x_mitre_is_subtechnique?: boolean;
  x_mitre_deprecated?: boolean;
  revoked?: boolean;
  created?: string;
  modified?: string;
  first_seen?: string;
  last_seen?: string;
  kill_chain_phases?: Array<{ kill_chain_name?: string; phase_name?: string }>;
  external_references?: StixExternalRef[];
}

function cleanMitreMarkdown(input: string): string {
  return input
    .replace(/\(Citation:[^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTacticName(phase: string): string {
  return phase
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function extractMitreRef(obj: StixObject): {
  externalId: string | null;
  url: string | null;
  refs: SourceRef[];
} {
  const refs = obj.external_references ?? [];
  const mitre = refs.find((r) => r.source_name === "mitre-attack");
  const nowIso = new Date().toISOString();
  const formattedRefs: SourceRef[] = [];

  if (mitre?.url) {
    formattedRefs.push({
      name: `MITRE ATT&CK (${mitre.external_id ?? obj.name ?? "Reference"})`,
      url: mitre.url,
      retrievedAt: nowIso,
    });
  }
  for (const r of refs) {
    if (r.source_name !== "mitre-attack" && r.url?.startsWith("https://")) {
      formattedRefs.push({
        name: r.source_name ?? "Primary Reference",
        url: r.url,
        retrievedAt: nowIso,
      });
      if (formattedRefs.length >= 4) break;
    }
  }

  return {
    externalId: mitre?.external_id ?? null,
    url: mitre?.url ?? null,
    refs: formattedRefs,
  };
}

function parseIsoDate(input?: string): Date | null {
  if (!input) return null;
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface MitreStixSyncResult {
  skipped?: boolean;
  threatActorsSynced: number;
  malwareSynced: number;
  campaignsSynced: number;
  techniquesSynced: number;
  error?: string;
}

/**
 * Syncs official MITRE ATT&CK Enterprise STIX 2.1 dossiers (Threat Actors,
 * Malware Families, Campaigns, and Enterprise Techniques across all tactics).
 * Only re-downloads when DB is empty or older than 24h unless forced.
 */
export async function syncMitreAttackStix(
  force = false
): Promise<MitreStixSyncResult> {
  if (!force) {
    const [actorCountRow, latestRow] = await Promise.all([
      db.select({ c: count() }).from(threatActors),
      db.select({ latest: max(threatActors.updatedAt) }).from(threatActors),
    ]);
    const existingActors = Number(actorCountRow[0]?.c ?? 0);
    const lastUpdated = latestRow[0]?.latest?.getTime() ?? 0;
    const isFresh =
      existingActors >= 12 && Date.now() - lastUpdated < 24 * 60 * 60 * 1000;
    if (isFresh) {
      return {
        skipped: true,
        threatActorsSynced: 0,
        malwareSynced: 0,
        campaignsSynced: 0,
        techniquesSynced: 0,
      };
    }
  }

  try {
    const res = await safeExternalFetch(MITRE_ENTERPRISE_STIX_URL, {
      timeoutMs: 40_000,
      maxBytes: 75 * 1024 * 1024, // Official MITRE STIX bundle (~55 MB)
    });
    if (res.status !== 200) {
      throw new Error(`MITRE STIX returned HTTP ${res.status}`);
    }

    const bundle = JSON.parse(res.body) as { objects?: StixObject[] };
    const objects = (bundle.objects ?? []).filter(
      (o) => !o.revoked && !o.x_mitre_deprecated && Boolean(o.name)
    );

    const byModifiedDesc = (a: StixObject, b: StixObject) =>
      (b.modified ?? "").localeCompare(a.modified ?? "");

    const now = new Date();
    let threatActorsSynced = 0;
    let malwareSynced = 0;
    let campaignsSynced = 0;
    let techniquesSynced = 0;

    // 1. Threat Actors (intrusion-set)
    const actorObjs = objects
      .filter((o) => o.type === "intrusion-set" && Boolean(o.description))
      .sort(byModifiedDesc)
      .slice(0, 24);

    for (const obj of actorObjs) {
      const name = obj.name!.trim();
      const { externalId, refs } = extractMitreRef(obj);
      const slug = slugify(`${name}-${externalId ?? ""}`, 110);
      const desc = truncateText(cleanMitreMarkdown(obj.description!), 900);
      const aliases = (obj.aliases ?? [])
        .filter((a) => a.toLowerCase() !== name.toLowerCase())
        .slice(0, 8);

      await db
        .insert(threatActors)
        .values({
          slug,
          name,
          aliases,
          originRegion: null,
          motivation: "Espionage / Financial / Cyber Operations (see MITRE ATT&CK)",
          targetSectors: [],
          description: desc,
          attributionConfidence: "HIGH",
          evidenceSummary: `Verified MITRE ATT&CK Enterprise Group ${externalId ?? ""} (${refs.length} public citations).`,
          sourceReferences: refs,
          firstSeen: parseIsoDate(obj.created),
          lastSeen: parseIsoDate(obj.modified),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: threatActors.slug,
          set: {
            aliases,
            description: desc,
            sourceReferences: refs,
            lastSeen: parseIsoDate(obj.modified),
            updatedAt: now,
          },
        });
      threatActorsSynced++;
    }

    // 2. Malware Families (malware)
    const malwareObjs = objects
      .filter((o) => o.type === "malware" && Boolean(o.description))
      .sort(byModifiedDesc)
      .slice(0, 24);

    for (const obj of malwareObjs) {
      const name = obj.name!.trim();
      const { externalId, refs } = extractMitreRef(obj);
      const slug = slugify(`${name}-${externalId ?? ""}`, 110);
      const desc = truncateText(cleanMitreMarkdown(obj.description!), 900);
      const aliases = (obj.x_mitre_aliases ?? [])
        .filter((a) => a.toLowerCase() !== name.toLowerCase())
        .slice(0, 6);
      const platforms = (obj.x_mitre_platforms ?? []).slice(0, 6);

      await db
        .insert(malwareFamilies)
        .values({
          slug,
          name,
          aliases,
          malwareType: "MITRE ATT&CK Software",
          platforms,
          description: desc,
          capabilities: [],
          confidence: "HIGH",
          sourceReferences: refs,
          firstSeen: parseIsoDate(obj.created),
          lastSeen: parseIsoDate(obj.modified),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: malwareFamilies.slug,
          set: {
            aliases,
            platforms,
            description: desc,
            sourceReferences: refs,
            lastSeen: parseIsoDate(obj.modified),
            updatedAt: now,
          },
        });
      malwareSynced++;
    }

    // 3. Campaigns (campaign)
    const campaignObjs = objects
      .filter((o) => o.type === "campaign" && Boolean(o.description))
      .sort(byModifiedDesc)
      .slice(0, 15);

    for (const obj of campaignObjs) {
      const name = obj.name!.trim();
      const { externalId, refs } = extractMitreRef(obj);
      const slug = slugify(`${name}-${externalId ?? ""}`, 110);
      const desc = truncateText(cleanMitreMarkdown(obj.description!), 900);

      await db
        .insert(campaigns)
        .values({
          slug,
          name,
          description: desc,
          status: "MONITORING",
          targetSectors: [],
          confidence: "HIGH",
          evidenceSummary: `Verified MITRE ATT&CK Enterprise Campaign ${externalId ?? ""} (${refs.length} public citations).`,
          sourceReferences: refs,
          firstObservedAt: parseIsoDate(obj.first_seen ?? obj.created),
          lastObservedAt: parseIsoDate(obj.last_seen ?? obj.modified),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: campaigns.slug,
          set: {
            description: desc,
            sourceReferences: refs,
            lastObservedAt: parseIsoDate(obj.last_seen ?? obj.modified),
            updatedAt: now,
          },
        });
      campaignsSynced++;
    }

    // 4. Parent Enterprise Techniques balanced across key kill-chain tactics
    const targetTactics = [
      "initial-access",
      "execution",
      "persistence",
      "privilege-escalation",
      "defense-evasion",
      "credential-access",
      "lateral-movement",
      "impact",
    ];
    const parentTechniques = objects
      .filter(
        (o) =>
          o.type === "attack-pattern" &&
          !o.x_mitre_is_subtechnique &&
          Boolean(o.description)
      )
      .sort(byModifiedDesc);

    const seenMitreIds = new Set<string>();
    for (const phase of targetTactics) {
      let picked = 0;
      for (const obj of parentTechniques) {
        if (picked >= 3) break;
        const matchesPhase = (obj.kill_chain_phases ?? []).some(
          (k) => k.phase_name === phase
        );
        if (!matchesPhase) continue;
        const { externalId, url } = extractMitreRef(obj);
        if (!externalId || !url || seenMitreIds.has(externalId)) continue;
        seenMitreIds.add(externalId);

        const desc = truncateText(cleanMitreMarkdown(obj.description!), 700);
        const detection = obj.x_mitre_detection
          ? truncateText(cleanMitreMarkdown(obj.x_mitre_detection), 480)
          : "Monitor relevant host, identity, and network telemetry per MITRE ATT&CK data sources.";
        const platforms = (obj.x_mitre_platforms ?? []).slice(0, 6);

        await db
          .insert(techniques)
          .values({
            mitreId: externalId,
            name: obj.name!.trim(),
            tactic: formatTacticName(phase),
            description: desc,
            platforms,
            detectionGuidance: detection,
            mitreUrl: url,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: techniques.mitreId,
            set: {
              name: obj.name!.trim(),
              tactic: formatTacticName(phase),
              description: desc,
              platforms,
              detectionGuidance: detection,
              mitreUrl: url,
              updatedAt: now,
            },
          });
        techniquesSynced++;
        picked++;
      }
    }

    return {
      threatActorsSynced,
      malwareSynced,
      campaignsSynced,
      techniquesSynced,
    };
  } catch (err) {
    return {
      threatActorsSynced: 0,
      malwareSynced: 0,
      campaignsSynced: 0,
      techniquesSynced: 0,
      error:
        err instanceof Error ? err.message : "Failed to sync MITRE ATT&CK STIX",
    };
  }
}
