export const EDITORIAL_STATUSES = [
  "DISCOVERED",
  "FETCHED",
  "NORMALIZED",
  "PROCESSING",
  "AI_READY",
  "PENDING_REVIEW",
  "NEEDS_REVISION",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
  "REJECTED",
] as const;

export type EditorialStatus = (typeof EDITORIAL_STATUSES)[number];

export const EDITORIAL_ACTIONS = [
  "APPROVE",
  "EDIT_APPROVE",
  "REJECT",
  "REQUEST_REVISION",
  "REPROCESS",
  "SCHEDULE",
  "PUBLISH",
  "UNPUBLISH",
  "ARCHIVE",
] as const;

export type EditorialAction = (typeof EDITORIAL_ACTIONS)[number];

/**
 * Automated pipeline transitions.
 * When AUTO_PUBLISH_ENABLED is active and a story passes EVERY automated
 * source-reliability, confidence, completeness, and anti-hallucination gate,
 * AI_READY may advance through APPROVED -> PUBLISHED autonomously.
 * Stories that fail any automated gate stop safely at PENDING_REVIEW.
 */
export const AUTOMATED_ALLOWED_TRANSITIONS: Record<EditorialStatus, readonly EditorialStatus[]> = {
  DISCOVERED: ["FETCHED", "REJECTED"],
  FETCHED: ["NORMALIZED", "REJECTED"],
  NORMALIZED: ["PROCESSING", "REJECTED"],
  PROCESSING: ["AI_READY", "PENDING_REVIEW", "NORMALIZED"],
  AI_READY: ["PENDING_REVIEW", "APPROVED", "PUBLISHED"],
  PENDING_REVIEW: [],
  NEEDS_REVISION: [],
  APPROVED: ["PUBLISHED"],
  SCHEDULED: ["PUBLISHED"],
  PUBLISHED: [],
  ARCHIVED: [],
  REJECTED: [],
};

/**
 * Human editorial transitions (EDITOR / ADMIN / SUPER_ADMIN only).
 */
export const HUMAN_ALLOWED_TRANSITIONS: Record<EditorialStatus, readonly EditorialStatus[]> = {
  DISCOVERED: ["REJECTED"],
  FETCHED: ["NORMALIZED", "REJECTED"],
  NORMALIZED: ["PROCESSING", "PENDING_REVIEW", "REJECTED"],
  PROCESSING: ["PENDING_REVIEW", "REJECTED"],
  AI_READY: ["PENDING_REVIEW", "REJECTED"],
  PENDING_REVIEW: ["APPROVED", "NEEDS_REVISION", "SCHEDULED", "PUBLISHED", "REJECTED", "PROCESSING"],
  NEEDS_REVISION: ["PENDING_REVIEW", "APPROVED", "PUBLISHED", "REJECTED", "PROCESSING"],
  APPROVED: ["SCHEDULED", "PUBLISHED", "NEEDS_REVISION", "ARCHIVED", "REJECTED"],
  SCHEDULED: ["PUBLISHED", "APPROVED", "NEEDS_REVISION", "ARCHIVED"],
  PUBLISHED: ["ARCHIVED", "NEEDS_REVISION"],
  ARCHIVED: ["PENDING_REVIEW", "PUBLISHED"],
  REJECTED: ["PENDING_REVIEW", "PROCESSING"],
};

export function canAutomateTransition(from: EditorialStatus, to: EditorialStatus): boolean {
  return AUTOMATED_ALLOWED_TRANSITIONS[from].includes(to);
}

export function canHumanTransition(from: EditorialStatus, to: EditorialStatus): boolean {
  return HUMAN_ALLOWED_TRANSITIONS[from].includes(to);
}

export function resolveActionTargetStatus(action: EditorialAction): EditorialStatus {
  switch (action) {
    case "APPROVE":
    case "EDIT_APPROVE":
      return "APPROVED";
    case "REJECT":
      return "REJECTED";
    case "REQUEST_REVISION":
      return "NEEDS_REVISION";
    case "REPROCESS":
      return "PROCESSING";
    case "SCHEDULE":
      return "SCHEDULED";
    case "PUBLISH":
      return "PUBLISHED";
    case "UNPUBLISH":
      return "NEEDS_REVISION";
    case "ARCHIVE":
      return "ARCHIVED";
  }
}

export function assertValidHumanAction(
  from: EditorialStatus,
  action: EditorialAction
): EditorialStatus {
  const target = resolveActionTargetStatus(action);
  if (!canHumanTransition(from, target)) {
    throw new Error(
      `Invalid editorial transition: cannot perform ${action} (${from} -> ${target})`
    );
  }
  return target;
}

export function isPubliclyVisibleStatus(status: EditorialStatus): boolean {
  return status === "PUBLISHED";
}
