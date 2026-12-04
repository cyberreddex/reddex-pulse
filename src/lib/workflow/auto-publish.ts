import { getEnv } from "@/lib/config/env";
import type { AiArticleOutput } from "@/lib/validation/schemas";

export interface AutoPublishInput {
  sourceName: string;
  sourceReliability: string;
  sourceActive: boolean;
  canonicalSourceUrl: string;
  aiProvider: string;
  aiModel: string;
  output: AiArticleOutput;
  warnings: string[];
  hasStrongDuplicate: boolean;
}

export interface AutoPublishDecision {
  approved: boolean;
  reasons: string[];
  promoteBreaking: boolean;
  promoteFeatured: boolean;
  checks: {
    autoPublishEnabled: boolean;
    trustedSource: boolean;
    validHttpsUrl: boolean;
    liveAiProvider: boolean;
    meetsConfidenceThreshold: boolean;
    noBlockingWarnings: boolean;
    noStrongDuplicate: boolean;
    contentComplete: boolean;
  };
}

const TRUSTED_TIERS = new Set(["OFFICIAL", "HIGH"]);

/**
 * Deterministic automated source-and-quality validation gate.
 * Allows zero-touch autonomous publishing ONLY when every factual,
 * source-reliability, completeness, and anti-hallucination check passes.
 */
export function evaluateAutoPublishGate(
  input: AutoPublishInput,
  options?: { enabledOverride?: boolean; minConfidenceOverride?: number }
): AutoPublishDecision {
  const env = getEnv();
  const autoPublishEnabled =
    options?.enabledOverride ?? env.AUTO_PUBLISH_ENABLED;
  const minConfidence =
    options?.minConfidenceOverride ?? env.AUTO_PUBLISH_MIN_CONFIDENCE;

  const trustedSource =
    input.sourceActive && TRUSTED_TIERS.has(input.sourceReliability.toUpperCase());

  let validHttpsUrl = false;
  try {
    const parsed = new URL(input.canonicalSourceUrl);
    validHttpsUrl = parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    validHttpsUrl = false;
  }

  const liveAiProvider =
    input.aiProvider !== "extractive-fallback" && input.aiProvider.trim().length > 0;

  const meetsConfidenceThreshold = input.output.confidenceScore >= minConfidence;

  const blockingWarnings = input.warnings.filter(
    (w) =>
      w.toLowerCase().includes("anti-hallucination") ||
      w.toLowerCase().includes("extractive fallback") ||
      w.toLowerCase().includes("primary ai provider failed")
  );
  const noBlockingWarnings = blockingWarnings.length === 0;
  const noStrongDuplicate = !input.hasStrongDuplicate;

  const contentComplete =
    input.output.editorialHeadline.trim().length >= 8 &&
    input.output.shortSummary.trim().length >= 20 &&
    input.output.simpleExplanation.trim().length >= 20 &&
    input.output.technicalBreakdown.trim().length >= 20;

  const checks = {
    autoPublishEnabled,
    trustedSource,
    validHttpsUrl,
    liveAiProvider,
    meetsConfidenceThreshold,
    noBlockingWarnings,
    noStrongDuplicate,
    contentComplete,
  };

  const reasons: string[] = [];
  if (!autoPublishEnabled) reasons.push("AUTO_PUBLISH_ENABLED is disabled.");
  if (!trustedSource)
    reasons.push(
      `Source "${input.sourceName}" (${input.sourceReliability}) does not meet OFFICIAL/HIGH active trust tier.`
    );
  if (!validHttpsUrl) reasons.push("Canonical source URL is not a valid HTTPS URL.");
  if (!liveAiProvider)
    reasons.push(`AI provider "${input.aiProvider}" is not eligible for autonomous publishing.`);
  if (!meetsConfidenceThreshold)
    reasons.push(
      `AI confidence ${input.output.confidenceScore}% is below threshold (${minConfidence}%).`
    );
  if (!noBlockingWarnings)
    reasons.push(`Blocked by validation warning(s): ${blockingWarnings.join(" | ")}`);
  if (!noStrongDuplicate)
    reasons.push("Strong duplicate overlap detected; held to prevent duplicate publication.");
  if (!contentComplete)
    reasons.push("Required editorial summary or dual-mode fields are incomplete.");

  const approved = reasons.length === 0;

  return {
    approved,
    reasons,
    promoteBreaking: approved && input.output.importanceScore >= 85,
    promoteFeatured: approved && input.output.importanceScore >= 78,
    checks,
  };
}
