import "@/lib/config/load-env";
import { db, getPool } from "./index";
import { roles, categories, sources, techniques } from "./schema";

const DEFAULT_ROLES = [
  {
    name: "SUPER_ADMIN" as const,
    description: "Full platform control including user management, sources, and publishing.",
    permissions: [
      "admin:read",
      "stories:review",
      "stories:publish",
      "sources:manage",
      "jobs:trigger",
      "users:manage",
      "audit:read",
    ],
  },
  {
    name: "ADMIN" as const,
    description: "Editorial and operational administrator.",
    permissions: [
      "admin:read",
      "stories:review",
      "stories:publish",
      "sources:manage",
      "jobs:trigger",
      "audit:read",
    ],
  },
  {
    name: "EDITOR" as const,
    description: "Can review, edit, merge, approve, schedule, and publish stories.",
    permissions: ["admin:read", "stories:review", "stories:publish"],
  },
  {
    name: "ANALYST" as const,
    description: "Read-only admin & intelligence analyst workspace access.",
    permissions: ["admin:read"],
  },
  {
    name: "READER" as const,
    description: "Registered public reader with bookmarks, history, and preferences.",
    permissions: ["reader:bookmarks", "reader:history"],
  },
];

const DEFAULT_CATEGORIES = [
  {
    name: "Vulnerabilities & Zero-Days",
    slug: "vulnerabilities-zero-days",
    description: "Critical CVEs, actively exploited flaws, vendor patches, and zero-day advisories.",
    accentColor: "#FF555D",
    displayOrder: 1,
  },
  {
    name: "Ransomware & Extortion",
    slug: "ransomware-extortion",
    description: "Ransomware operations, extortion groups, double-extortion trends, and recovery guidance.",
    accentColor: "#B6FF56",
    displayOrder: 2,
  },
  {
    name: "Nation-State & APT",
    slug: "nation-state-apt",
    description: "Advanced persistent threats, cyber espionage, and state-nexus intrusion campaigns.",
    accentColor: "#36D9E8",
    displayOrder: 3,
  },
  {
    name: "Malware & Threats",
    slug: "malware-threats",
    description: "Infostealers, loaders, botnets, supply-chain compromises, and technical malware analysis.",
    accentColor: "#B6FF56",
    displayOrder: 4,
  },
  {
    name: "Data Breaches",
    slug: "data-breaches",
    description: "Verified security incidents, exposed records, and enterprise breach disclosures.",
    accentColor: "#FF555D",
    displayOrder: 5,
  },
  {
    name: "Cloud & Identity",
    slug: "cloud-identity",
    description: "Cloud infrastructure security, IAM abuse, SaaS misconfigurations, and authentication threats.",
    accentColor: "#36D9E8",
    displayOrder: 6,
  },
  {
    name: "Research & Defense",
    slug: "research-defense",
    description: "Detection engineering, blue-team guidance, cryptographic advances, and security research.",
    accentColor: "#36D9E8",
    displayOrder: 7,
  },
  {
    name: "Policy & Regulation",
    slug: "policy-regulation",
    description: "Global cybersecurity directives, disclosure mandates, and regulatory enforcement.",
    accentColor: "#A6AFBA",
    displayOrder: 8,
  },
];

/**
 * Verified public cybersecurity RSS/Atom feeds (metadata & outbound attribution links only).
 */
const DEFAULT_SOURCES = [
  {
    name: "BleepingComputer",
    slug: "bleepingcomputer",
    websiteUrl: "https://www.bleepingcomputer.com",
    feedUrl: "https://www.bleepingcomputer.com/feed/",
    sourceType: "RSS" as const,
    categoryHint: "malware-threats",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 30,
  },
  {
    name: "The Hacker News",
    slug: "the-hacker-news",
    websiteUrl: "https://thehackernews.com",
    feedUrl: "https://feeds.feedburner.com/TheHackersNews",
    sourceType: "RSS" as const,
    categoryHint: "vulnerabilities-zero-days",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 30,
  },
  {
    name: "SecurityWeek",
    slug: "securityweek",
    websiteUrl: "https://www.securityweek.com",
    feedUrl: "https://www.securityweek.com/feed/",
    sourceType: "RSS" as const,
    categoryHint: "data-breaches",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 30,
  },
  {
    name: "Dark Reading",
    slug: "dark-reading",
    websiteUrl: "https://www.darkreading.com",
    feedUrl: "https://www.darkreading.com/rss.xml",
    sourceType: "RSS" as const,
    categoryHint: "research-defense",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 45,
  },
  {
    name: "CISA Cybersecurity Advisories",
    slug: "cisa-advisories",
    websiteUrl: "https://www.cisa.gov/news-events/cybersecurity-advisories",
    feedUrl: "https://www.cisa.gov/cybersecurity-advisories/all.xml",
    sourceType: "ADVISORY" as const,
    categoryHint: "vulnerabilities-zero-days",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 30,
  },
  {
    name: "Microsoft Security Blog",
    slug: "microsoft-security-blog",
    websiteUrl: "https://www.microsoft.com/en-us/security/blog/",
    feedUrl: "https://www.microsoft.com/en-us/security/blog/feed/",
    sourceType: "VENDOR_BLOG" as const,
    categoryHint: "cloud-identity",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: "Palo Alto Unit 42",
    slug: "unit-42",
    websiteUrl: "https://unit42.paloaltonetworks.com",
    feedUrl: "https://unit42.paloaltonetworks.com/feed/",
    sourceType: "VENDOR_BLOG" as const,
    categoryHint: "nation-state-apt",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: "Google Threat Intelligence",
    slug: "google-threat-intelligence",
    websiteUrl: "https://cloud.google.com/blog/topics/threat-intelligence",
    feedUrl: "https://cloudblog.withgoogle.com/topics/threat-intelligence/rss/",
    sourceType: "VENDOR_BLOG" as const,
    categoryHint: "nation-state-apt",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: "Krebs on Security",
    slug: "krebs-on-security",
    websiteUrl: "https://krebsonsecurity.com",
    feedUrl: "https://krebsonsecurity.com/feed/",
    sourceType: "RSS" as const,
    categoryHint: "data-breaches",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 45,
  },
  {
    name: "The Record (Recorded Future)",
    slug: "the-record",
    websiteUrl: "https://therecord.media",
    feedUrl: "https://therecord.media/feed",
    sourceType: "RSS" as const,
    categoryHint: "policy-regulation",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 30,
  },
  {
    name: "Cisco Talos Intelligence",
    slug: "cisco-talos",
    websiteUrl: "https://blog.talosintelligence.com",
    feedUrl: "https://blog.talosintelligence.com/rss/",
    sourceType: "VENDOR_BLOG" as const,
    categoryHint: "malware-threats",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: "Cloudflare Security Blog",
    slug: "cloudflare-security",
    websiteUrl: "https://blog.cloudflare.com/tag/security/",
    feedUrl: "https://blog.cloudflare.com/tag/security/rss/",
    sourceType: "VENDOR_BLOG" as const,
    categoryHint: "cloud-identity",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: "SANS Internet Storm Center",
    slug: "sans-isc",
    websiteUrl: "https://isc.sans.edu",
    feedUrl: "https://isc.sans.edu/rssfeed.xml",
    sourceType: "ADVISORY" as const,
    categoryHint: "research-defense",
    reliabilityTier: "OFFICIAL" as const,
    fetchIntervalMinutes: 45,
  },
  {
    name: "Schneier on Security",
    slug: "schneier-on-security",
    websiteUrl: "https://www.schneier.com",
    feedUrl: "https://www.schneier.com/feed/atom/",
    sourceType: "ATOM" as const,
    categoryHint: "policy-regulation",
    reliabilityTier: "HIGH" as const,
    fetchIntervalMinutes: 60,
  },
];

/**
 * Official MITRE ATT&CK Enterprise reference entries (verifiable at attack.mitre.org).
 */
const OFFICIAL_MITRE_TECHNIQUES = [
  {
    mitreId: "T1190",
    name: "Exploit Public-Facing Application",
    tactic: "Initial Access",
    description:
      "Adversaries attempt to take advantage of a weakness in an Internet-facing computer or program using software, data, or commands to cause unintended or unanticipated behavior.",
    platforms: ["Linux", "Windows", "macOS", "Containers", "Network"],
    detectionGuidance:
      "Monitor web application logs, WAF alerts, unexpected child processes spawned by web servers, and prioritize CISA KEV patching.",
    mitreUrl: "https://attack.mitre.org/techniques/T1190/",
  },
  {
    mitreId: "T1566",
    name: "Phishing",
    tactic: "Initial Access",
    description:
      "Adversaries send phishing messages to gain access to victim systems via malicious attachments, links, or credential harvesting.",
    platforms: ["Linux", "Windows", "macOS", "SaaS", "Office Suite"],
    detectionGuidance:
      "Inspect email gateway telemetry, enforce DMARC/DKIM/SPF, adopt phishing-resistant FIDO2 MFA, and monitor anomalous OAuth/SSO sign-ins.",
    mitreUrl: "https://attack.mitre.org/techniques/T1566/",
  },
  {
    mitreId: "T1078",
    name: "Valid Accounts",
    tactic: "Defense Evasion / Initial Access",
    description:
      "Adversaries obtain and abuse credentials of existing accounts to gain initial access, persistence, privilege escalation, or defense evasion.",
    platforms: ["Identity Provider", "IaaS", "SaaS", "Windows", "Linux"],
    detectionGuidance:
      "Alert on impossible travel, new MFA device registrations, off-hours privileged sign-ins, and token replay anomalies.",
    mitreUrl: "https://attack.mitre.org/techniques/T1078/",
  },
  {
    mitreId: "T1059",
    name: "Command and Scripting Interpreter",
    tactic: "Execution",
    description:
      "Adversaries abuse command and script interpreters (PowerShell, Bash, Python, cmd) to execute commands, scripts, or binaries.",
    platforms: ["Windows", "Linux", "macOS", "Network"],
    detectionGuidance:
      "Enable PowerShell Script Block Logging, audit command-line arguments, and restrict unsigned script execution.",
    mitreUrl: "https://attack.mitre.org/techniques/T1059/",
  },
  {
    mitreId: "T1486",
    name: "Data Encrypted for Impact",
    tactic: "Impact",
    description:
      "Adversaries encrypt data on target systems or on large numbers of systems in a network to interrupt availability to system and network resources.",
    platforms: ["Windows", "Linux", "macOS", "ESXi"],
    detectionGuidance:
      "Monitor high-velocity file rename/write bursts, shadow copy deletion commands, and enforce immutable offline backups.",
    mitreUrl: "https://attack.mitre.org/techniques/T1486/",
  },
  {
    mitreId: "T1195",
    name: "Supply Chain Compromise",
    tactic: "Initial Access",
    description:
      "Adversaries manipulate products or product delivery mechanisms prior to receipt by a final consumer to compromise downstream systems.",
    platforms: ["Windows", "Linux", "macOS", "SaaS"],
    detectionGuidance:
      "Verify software signatures, lock package dependencies, monitor unexpected outbound egress from build pipelines, and maintain SBOM inventories.",
    mitreUrl: "https://attack.mitre.org/techniques/T1195/",
  },
];

async function bootstrap() {
  console.log("[db:bootstrap] Bootstrapping roles, categories, sources, and MITRE ATT&CK references...");

  for (const role of DEFAULT_ROLES) {
    await db
      .insert(roles)
      .values(role)
      .onConflictDoNothing({ target: roles.name });
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values(cat)
      .onConflictDoNothing({ target: categories.slug });
  }

  for (const src of DEFAULT_SOURCES) {
    await db
      .insert(sources)
      .values(src)
      .onConflictDoNothing({ target: sources.slug });
  }

  for (const tech of OFFICIAL_MITRE_TECHNIQUES) {
    await db
      .insert(techniques)
      .values(tech)
      .onConflictDoNothing({ target: techniques.mitreId });
  }

  console.log("[db:bootstrap] Done.");
  await getPool().end();
}

bootstrap().catch((err) => {
  console.error("[db:bootstrap] Failed:", err);
  process.exit(1);
});
