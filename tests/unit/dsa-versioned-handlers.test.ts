import type { Firestore } from "firebase-admin/firestore";
import { describe, expect, it, vi } from "vitest";
import { createDsaExecutionApi } from "../../functions/src/execution/api";
import { createDsaVersionedHandlers } from "../../functions/src/execution/versioned-handlers";
import type { DsaCallableInput } from "../../functions/src/execution/actor";

describe("versioned callable composition preserves execution identity boundary", () => {
  it("denies all5execution methods before database/provider access for invalid actors", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "false");
    try {
      const access = vi.fn(() => { throw Error("UNEXPECTED_DB_IO"); });
      const api = createDsaExecutionApi({ db: { doc: access, runTransaction: access } as unknown as Firestore,
        executions: { lookup: access }, publications: { get: access }, limits: { daily: 20, concurrent: 1 } });
      const handlers = createDsaVersionedHandlers({ api,
        reader: async () => ({ schemaVersion: "dsa-published-reader-v1", state: "ABSENT" }) });
      const names = ["getDsaExecutionCapabilitiesV1", "createDsaRunV1", "createDsaSubmissionV1",
        "getDsaExecutionJobV1", "cancelDsaExecutionV1"] as const;
      const google = { uid: "owned-test", token: { firebase: { sign_in_provider: "google.com" } } };
      const contexts = [
        { data: { auth: google, app: { appId: "forged" } } },
        { auth: { ...google, token: { firebase: { sign_in_provider: "anonymous" } } }, data: {} },
        { auth: google, data: {} },
        { auth: { ...google, uid: "../other" }, app: { appId: "test" }, data: {} },
      ];
      for (const name of names) for (const context of contexts)
        await expect(handlers[name](context as DsaCallableInput)).rejects.toThrow();
      expect(access).not.toHaveBeenCalled();
      expect(Object.isFrozen(handlers)).toBe(true);
    } finally { vi.unstubAllEnvs(); }
  });
  it("public reader forwards only request data and does not invoke execution authority", async () => {
    const fail = vi.fn(() => { throw Error("UNEXPECTED_EXECUTION"); });
    const reader = vi.fn(async () => ({ schemaVersion: "dsa-published-reader-v1" as const, state: "ABSENT" as const }));
    const handlers = createDsaVersionedHandlers({ reader, api: {
      createRun: fail, createSubmission: fail, capabilities: fail, status: fail, cancel: fail,
    } });
    const data = { slug: "contains-duplicate" };
    expect(await handlers.getPublishedDsaV1({ data })).toEqual({ schemaVersion: "dsa-published-reader-v1", state: "ABSENT" });
    expect(reader).toHaveBeenCalledWith(data);
    expect(fail).not.toHaveBeenCalled();
  });
});
