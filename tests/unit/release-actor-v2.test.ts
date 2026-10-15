import { afterEach, describe, expect, it, vi } from "vitest";
import { dsaExecutionActor } from "../../functions/src/execution/actor";
const request = (provider = "google.com", app = true) =>
  ({
    auth: {
      uid: "unit-owner",
      token: { firebase: { sign_in_provider: provider } },
    },
    app: app ? { appId: "synthetic" } : undefined,
    data: {},
  }) as Parameters<typeof dsaExecutionActor>[0];
afterEach(() => vi.unstubAllEnvs());
describe("production runner actor contract", () => {
  it("requires verified Google and App Check; request data cannot override actor", () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "false");
    expect(dsaExecutionActor(request())).toBe("unit-owner");
    for (const provider of [
      "anonymous",
      "password",
      "custom",
      "github.com",
      "",
    ])
      expect(() => dsaExecutionActor(request(provider))).toThrow(
        "EXECUTION_ACCESS_DENIED",
      );
    expect(() => dsaExecutionActor(request("google.com", false))).toThrow(
      "APP_CHECK_REQUIRED",
    );
    const r = request();
    r.data = { uid: "other", FUNCTIONS_EMULATOR: true };
    expect(dsaExecutionActor(r)).toBe("unit-owner");
  });
  it("retains emulator behavior while denying anonymous accounts", () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "true");
    expect(dsaExecutionActor(request("password", false))).toBe("unit-owner");
    expect(() => dsaExecutionActor(request("anonymous", false))).toThrow();
  });
});
