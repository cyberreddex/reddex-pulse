import { describe, expect, it } from "vitest";
import {
  EDITORIAL_STATUSES,
  assertValidHumanAction,
  canAutomateTransition,
  canHumanTransition,
  isPubliclyVisibleStatus,
} from "@/lib/workflow/state-machine";

describe("Editorial Publishing State Machine", () => {
  it("prevents unvalidated raw states from jumping directly to PUBLISHED", () => {
    expect(canAutomateTransition("DISCOVERED", "PUBLISHED")).toBe(false);
    expect(canAutomateTransition("FETCHED", "PUBLISHED")).toBe(false);
    expect(canAutomateTransition("NORMALIZED", "PUBLISHED")).toBe(false);
    expect(canAutomateTransition("PROCESSING", "PUBLISHED")).toBe(false);
    expect(canAutomateTransition("REJECTED", "PUBLISHED")).toBe(false);
  });

  it("allows automated ingestion progression and gated AI_READY/SCHEDULED publication", () => {
    expect(canAutomateTransition("DISCOVERED", "FETCHED")).toBe(true);
    expect(canAutomateTransition("FETCHED", "NORMALIZED")).toBe(true);
    expect(canAutomateTransition("NORMALIZED", "PROCESSING")).toBe(true);
    expect(canAutomateTransition("PROCESSING", "AI_READY")).toBe(true);
    expect(canAutomateTransition("AI_READY", "PENDING_REVIEW")).toBe(true);
    expect(canAutomateTransition("AI_READY", "PUBLISHED")).toBe(true);
    expect(canAutomateTransition("SCHEDULED", "PUBLISHED")).toBe(true);
  });

  it("permits authorized human editorial approval, scheduling, publishing, rejection, and archiving", () => {
    expect(assertValidHumanAction("PENDING_REVIEW", "APPROVE")).toBe("APPROVED");
    expect(assertValidHumanAction("PENDING_REVIEW", "EDIT_APPROVE")).toBe("APPROVED");
    expect(assertValidHumanAction("PENDING_REVIEW", "PUBLISH")).toBe("PUBLISHED");
    expect(assertValidHumanAction("PENDING_REVIEW", "REJECT")).toBe("REJECTED");
    expect(assertValidHumanAction("APPROVED", "SCHEDULE")).toBe("SCHEDULED");
    expect(assertValidHumanAction("SCHEDULED", "PUBLISH")).toBe("PUBLISHED");
    expect(assertValidHumanAction("PUBLISHED", "ARCHIVE")).toBe("ARCHIVED");
    expect(assertValidHumanAction("PUBLISHED", "UNPUBLISH")).toBe("NEEDS_REVISION");
  });

  it("blocks invalid human state transitions", () => {
    expect(canHumanTransition("DISCOVERED", "PUBLISHED")).toBe(false);
    expect(() => assertValidHumanAction("DISCOVERED", "PUBLISH")).toThrow(
      /Invalid editorial transition/
    );
    expect(() => assertValidHumanAction("REJECTED", "PUBLISH")).toThrow(
      /Invalid editorial transition/
    );
  });

  it("only treats PUBLISHED as publicly visible", () => {
    for (const status of EDITORIAL_STATUSES) {
      expect(isPubliclyVisibleStatus(status)).toBe(status === "PUBLISHED");
    }
  });
});
