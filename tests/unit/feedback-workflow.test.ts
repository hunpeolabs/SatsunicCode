import { describe, it, expect } from "vitest";
import {
  submitFeedbackInput,
  transitionAllowed,
  feedbackChangeInput,
} from "../../packages/contracts/src/feedback";
describe("feedback workflow", () => {
  it("enforces all status transitions with and without a reason", () => {
    const states = [
      "new",
      "reviewing",
      "planned",
      "resolved",
      "declined",
    ] as const;
    const allowed = new Set([
      "new:reviewing",
      "reviewing:planned",
      "reviewing:resolved",
      "reviewing:declined",
      "planned:reviewing",
      "planned:resolved",
      "planned:declined",
      "resolved:reviewing",
      "declined:reviewing",
    ]);
    const reasonRequired = new Set([
      "reviewing:resolved",
      "reviewing:declined",
      "planned:reviewing",
      "planned:resolved",
      "planned:declined",
      "resolved:reviewing",
      "declined:reviewing",
    ]);
    for (const from of states)
      for (const to of states) {
        const key = `${from}:${to}`,
          valid = from === to || allowed.has(key);
        expect(
          transitionAllowed(from, to, "Fixed the reported issue"),
          key,
        ).toBe(valid);
        expect(transitionAllowed(from, to, "   "), key).toBe(
          valid && !reasonRequired.has(key),
        );
      }
  });
  it("requires useful bounded plain text and rejects private context", () => {
    const q = {
      requestId: crypto.randomUUID(),
      input: {
        category: "idea",
        feature: "dsa",
        body: "Please improve the hints",
      },
    };
    expect(submitFeedbackInput.safeParse(q).success).toBe(true);
    expect(
      submitFeedbackInput.safeParse({
        ...q,
        input: { ...q.input, body: "short" },
      }).success,
    ).toBe(false);
    expect(
      submitFeedbackInput.safeParse({
        ...q,
        input: { ...q.input, safeRoute: "/users/private?token=secret" },
      }).success,
    ).toBe(false);
    expect(
      submitFeedbackInput.safeParse({
        ...q,
        input: { ...q.input, body: "x".repeat(2001) },
      }).success,
    ).toBe(false);
  });
  it("requires reason for resolution and reopening", () => {
    expect(transitionAllowed("reviewing", "resolved", "")).toBe(false);
    expect(
      transitionAllowed("reviewing", "resolved", "Fixed the keyboard action"),
    ).toBe(true);
    expect(transitionAllowed("resolved", "reviewing", "")).toBe(false);
    expect(transitionAllowed("resolved", "reviewing", "Still reproduces")).toBe(
      true,
    );
  });
  it("rejects stale negative revision and unbounded notes", () => {
    expect(
      feedbackChangeInput.safeParse({
        requestId: crypto.randomUUID(),
        caseRef: "a".repeat(64),
        expectedRevision: -1,
        status: "new",
        note: "",
        assignee: null,
      }).success,
    ).toBe(false);
  });
});
