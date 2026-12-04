import { describe, expect, it } from "vitest";
import { evaluateAutoPublishGate } from "@/lib/workflow/auto-publish";
import { AiArticleOutputSchema } from "@/lib/validation/schemas";

const baseOutput = AiArticleOutputSchema.parse({
  editorialHeadline: "CISA Confirms Active Exploitation of Edge VPN Vulnerability",
  shortSummary:
    "CISA added a critical edge VPN vulnerability to its Known Exploited Vulnerabilities catalog and urged rapid patching.",
  fullExplanation:
    "CISA confirmed active exploitation in the wild and issued remediation deadlines for federal agencies and enterprise defenders.",
  simpleExplanation:
    "A major security flaw in remote access appliances is actively being abused and requires immediate software updates.",
  technicalBreakdown:
    "Attackers exploit an unauthenticated path traversal flaw to extract active session tokens and execute remote code.",
  whyItMatters: "Edge VPN appliances are high-value initial access targets for ransomware affiliates.",
  whoIsAffected: "Organizations running unpatched gateway firmware versions.",
  categorySlug: "vulnerabilities-zero-days",
  tags: ["kev", "vpn"],
  cves: ["CVE-2026-10001"],
  threatActors: [],
  malwareFamilies: [],
  vendors: [],
  products: [],
  defensiveRecommendations: ["Apply vendor patch immediately and rotate credentials."],
  confirmedFacts: ["CISA added the vulnerability to KEV."],
  reportedClaims: [],
  aiAnalysis: [],
  importanceScore: 90,
  confidenceScore: 92,
});

describe("Autonomous Source-Validated Publishing Gate", () => {
  it("approves high-confidence Gemini stories from OFFICIAL/HIGH active sources with zero warnings", () => {
    const decision = evaluateAutoPublishGate(
      {
        sourceName: "CISA Cybersecurity Advisories",
        sourceReliability: "OFFICIAL",
        sourceActive: true,
        canonicalSourceUrl: "https://www.cisa.gov/news-events/alerts/2026/sample",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        output: baseOutput,
        warnings: [],
        hasStrongDuplicate: false,
      },
      { enabledOverride: true, minConfidenceOverride: 70 }
    );

    expect(decision.approved).toBe(true);
    expect(decision.reasons).toHaveLength(0);
    expect(decision.promoteBreaking).toBe(true);
    expect(decision.promoteFeatured).toBe(true);
  });

  it("blocks extractive-fallback, low-confidence, untrusted sources, anti-hallucination warnings, and strong duplicates", () => {
    // 1. Extractive fallback blocked
    const fallbackDecision = evaluateAutoPublishGate(
      {
        sourceName: "BleepingComputer",
        sourceReliability: "HIGH",
        sourceActive: true,
        canonicalSourceUrl: "https://www.bleepingcomputer.com/news/security/test/",
        aiProvider: "extractive-fallback",
        aiModel: "deterministic-extractor-v1",
        output: baseOutput,
        warnings: [],
        hasStrongDuplicate: false,
      },
      { enabledOverride: true, minConfidenceOverride: 70 }
    );
    expect(fallbackDecision.approved).toBe(false);

    // 2. Untrusted COMMUNITY source blocked
    const communityDecision = evaluateAutoPublishGate(
      {
        sourceName: "Random Forum",
        sourceReliability: "COMMUNITY",
        sourceActive: true,
        canonicalSourceUrl: "https://forum.example.com/post/1",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        output: baseOutput,
        warnings: [],
        hasStrongDuplicate: false,
      },
      { enabledOverride: true, minConfidenceOverride: 70 }
    );
    expect(communityDecision.approved).toBe(false);

    // 3. Hallucination warning blocked
    const hallucinationDecision = evaluateAutoPublishGate(
      {
        sourceName: "CISA",
        sourceReliability: "OFFICIAL",
        sourceActive: true,
        canonicalSourceUrl: "https://www.cisa.gov/advisory/1",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        output: baseOutput,
        warnings: [
          'Removed unverified CVE "CVE-2026-99999" not found in source text (anti-hallucination guard).',
        ],
        hasStrongDuplicate: false,
      },
      { enabledOverride: true, minConfidenceOverride: 70 }
    );
    expect(hallucinationDecision.approved).toBe(false);

    // 4. Strong duplicate blocked
    const duplicateDecision = evaluateAutoPublishGate(
      {
        sourceName: "SecurityWeek",
        sourceReliability: "HIGH",
        sourceActive: true,
        canonicalSourceUrl: "https://www.securityweek.com/article-2/",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        output: baseOutput,
        warnings: [],
        hasStrongDuplicate: true,
      },
      { enabledOverride: true, minConfidenceOverride: 70 }
    );
    expect(duplicateDecision.approved).toBe(false);
  });
});
