import { describe, expect, it } from "vitest";
import {
  commandOutcomeUncertain,
  refreshConfirmed,
  selectCommand,
} from "../../apps/web/src/studio/components/command-state";

describe("Studio command recovery", () => {
  it.each([
    "studio/offline",
    "studio/not-configured",
    "functions/permission-denied",
    "functions/unauthenticated",
    "functions/aborted",
    "functions/resource-exhausted",
  ])(
    "retains the original unconfirmed command after a rejected retry: %s",
    (code) => {
      const original = {
        name: "changeStudioContent",
        data: {
          requestId: "original",
          expectedRevision: 1,
          title: "Before response loss",
        },
      };
      const unconfirmed = commandOutcomeUncertain({
        code: "functions/unavailable",
      });
      expect(unconfirmed).toBe(true);
      const stillUnconfirmed = commandOutcomeUncertain({ code }, unconfirmed);
      expect(stillUnconfirmed).toBe(true);
      expect(
        selectCommand(original, stillUnconfirmed, {
          name: "changeStudioContent",
          data: { requestId: "replacement", title: "Changed after error" },
        }),
      ).toBe(original);
    },
  );
  it.each([
    "studio/offline",
    "functions/invalid-argument",
    "functions/permission-denied",
    "functions/failed-precondition",
  ])("allows correcting a definitively rejected first attempt: %s", (code) => {
    expect(commandOutcomeUncertain({ code })).toBe(false);
  });
  it.each([
    "functions/deadline-exceeded",
    "functions/unavailable",
    "functions/internal",
    "",
  ])(
    "does not infer failed delivery from ambiguous transport errors: %s",
    (code) => {
      expect(commandOutcomeUncertain({ code })).toBe(true);
    },
  );
  it("refreshes a confirmed result without resending the mutation or losing its callback", async () => {
    let attempts = 0;
    const receipt = { revision: 2 };
    const original = {
      name: "changeStudioContent",
      data: { requestId: "original" },
      success: async (result: unknown) => {
        expect(result).toBe(receipt);
        if (++attempts === 1) throw new Error("Readback unavailable");
      },
    };
    expect(await refreshConfirmed(original, receipt)).toBe(false);
    expect(await refreshConfirmed(original, receipt)).toBe(true);
    expect(attempts).toBe(2);
  });
});
