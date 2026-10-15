import { describe, expect, it, vi } from "vitest";
import {
  createDsaCallablePort,
  DsaSessionRequired,
} from "../../apps/web/src/features/workspace/dsa-callable-port";
const context = {
  schemaVersion: "dsa-execution-v1" as const,
  problemRevision: "dsa-001-v1",
  hashFormat: "dsa-public-artifact-v1" as const,
  publicArtifactHash: "a".repeat(64),
  interface: "json-solve-v1" as const,
  language: "python" as const,
  publicExampleOrdinal: 0,
};
const requestId = "12345678-1234-4234-8234-123456789abc";
const missing = {
  schemaVersion: "dsa-execution-job-v1",
  kind: "NOT_FOUND",
  requestId,
};
describe("versioned callable port: no real Firebase/provider calls", () => {
  it("maps Run and Submit only to their exact versioned names, omitting Submit ordinal", async () => {
    const transport = vi.fn(async (_name: string, _input: unknown) => missing),
      p = createDsaCallablePort(
        "owner",
        () => ({ uid: "owner", isAnonymous: false }),
        transport,
      );
    await p.create({ ...context, mode: "run", requestId, source: "INERT" });
    const { publicExampleOrdinal: _, ...base } = context;
    await p.create({ ...base, mode: "submit", requestId, source: "INERT" });
    expect(transport.mock.calls.map((c) => c[0])).toEqual([
      "createDsaRunV1",
      "createDsaSubmissionV1",
    ]);
    expect(transport.mock.calls[1]![1]).not.toHaveProperty(
      "publicExampleOrdinal",
    );
  });
  it.each([
    null,
    { uid: "other", isAnonymous: false },
    { uid: "owner", isAnonymous: true },
  ])(
    "denies unauthenticated/foreign owners before transport %j",
    async (user) => {
      const transport = vi.fn(async () => missing),
        p = createDsaCallablePort("owner", () => user, transport);
      await expect(p.read({ requestId })).rejects.toBeInstanceOf(
        DsaSessionRequired,
      );
      expect(transport).not.toHaveBeenCalled();
    },
  );
  it("rejects a late response after account switch", async () => {
    let user = { uid: "owner", isAnonymous: false };
    const transport = vi.fn(async () => {
      user = { uid: "other", isAnonymous: false };
      return missing;
    });
    const p = createDsaCallablePort("owner", () => user, transport);
    await expect(p.read({ requestId })).rejects.toBeInstanceOf(
      DsaSessionRequired,
    );
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("maps only Firebase unauthenticated to sign-in hint without retry", async () => {
    const transport = vi.fn(async () => {
      throw Object.assign(Error("owned test"), {
        code: "functions/unauthenticated",
      });
    });
    const p = createDsaCallablePort(
      "owner",
      () => ({ uid: "owner", isAnonymous: false }),
      transport,
    );
    await expect(p.read({ requestId })).rejects.toBeInstanceOf(
      DsaSessionRequired,
    );
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid requests before any API call and malformed responses before display", async () => {
    const transport = vi.fn(async () => ({
        schemaVersion: "legacy",
        kind: "FOUND",
      })),
      p = createDsaCallablePort(
        "owner",
        () => ({ uid: "owner", isAnonymous: false }),
        transport,
      );
    await expect(p.read({ requestId: "invalid" })).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
    await expect(p.read({ requestId })).rejects.toThrow();
    expect(transport).toHaveBeenCalledWith("getDsaExecutionJobV1", {
      requestId,
    });
  });
});
