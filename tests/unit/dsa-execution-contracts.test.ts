import { describe, expect, it } from "vitest";
import {
  executionInputSchema, executionBindingSchema, executionJobQuerySchema, executionCancelSchema,
  dsaExecutionInputSchema, dsaSourceSchema, dsaCapabilitiesInputSchema, dsaCapabilitiesResultSchema,
  dsaExecutionJobSnapshotSchema, dsaExecutionJobResultSchema, dsaExecutionCancelResultSchema,
  assertDsaPublicExampleOrdinal, DSA_EXECUTION_PROTOCOL, type DsaExecutionInput,
} from "../../packages/contracts/src";

// Source fixtures are inert strings. No learner/runtime/provider execution occurs in this suite.
const request = {
  schemaVersion: DSA_EXECUTION_PROTOCOL, problemRevision: "dsa-001-v1", hashFormat: "dsa-public-artifact-v1" as const,
  publicArtifactHash: "a".repeat(64), interface: "json-solve-v1" as const, language: "python" as const,
  source: "inert source", requestId: "550e8400-e29b-41d4-a716-446655440000", mode: "run" as const, publicExampleOrdinal: 0,
};
const capabilities = {
  schemaVersion: request.schemaVersion, problemRevision: request.problemRevision, hashFormat: request.hashFormat,
  publicArtifactHash: request.publicArtifactHash, interface: request.interface, language: request.language, publicExampleOrdinal: 0,
};
const snapshot = {
  problemRevision: request.problemRevision, hashFormat: request.hashFormat, publicArtifactHash: request.publicArtifactHash,
  interface: request.interface, language: request.language, requestId: request.requestId, sourceHash: "b".repeat(64),
  mode: "run" as const, publicExampleOrdinal: 0, state: "PREPARED" as const, revision: 0, createdAtMs: 1, changedAtMs: 1,
};
const capResult = {
  ...capabilities, schemaVersion: "dsa-execution-capabilities-v1" as const,
  run: { available: false as const, reason: "RUNNER_NOT_QUALIFIED" as const },
  submit: { available: false as const, reason: "RUNNER_NOT_QUALIFIED" as const }, checkedAtMs: 1, expiresAtMs: 30_001,
};

describe("additive DSA execution wire contracts (not execution qualification)", () => {
  it("exports the exact shared browser/journal parser and preserves source bytes", () => {
    const input: DsaExecutionInput = dsaExecutionInputSchema.parse({ ...request, source: " \r\né\u{1f600}\n" });
    expect(input.source).toBe(" \r\né\u{1f600}\n");
    expect(dsaExecutionInputSchema.parse(request)).toEqual(request);
    const { publicExampleOrdinal: omitted, ...submit } = request;
    expect(omitted).toBe(0);
    expect(dsaExecutionInputSchema.parse({ ...submit, mode: "submit" }).mode).toBe("submit");
  });
  it("rejects trusted fields and malformed exact identities", () => {
    for (const patch of [
      { schemaVersion: "v2" }, { problemRevision: "" }, { problemRevision: "x".repeat(81) },
      { hashFormat: "sha256" }, { publicArtifactHash: "A".repeat(64) }, { interface: "array-callback" },
      { language: "ruby" }, { requestId: "not-a-uuid" }, { mode: "execute" },
      { publicExampleOrdinal: -1 }, { publicExampleOrdinal: 0.5 }, { publicExampleOrdinal: 10 },
      { publicExampleOrdinal: undefined }, { source: "" }, { source: 1 }, { customInput: "{}" },
      { ownerUid: "other" }, { verdict: "ACCEPTED" }, { testRevision: "chosen" }, { expected: false },
      { imageId: "chosen" }, { qualificationId: "chosen" }, { runtimeRevision: "chosen" }, { worstCostMicroUsd: 1 },
    ]) expect(dsaExecutionInputSchema.safeParse({ ...request, ...patch }).success).toBe(false);
    expect(dsaExecutionInputSchema.safeParse({ ...request, mode: "submit" }).success).toBe(false);
  });
  it("supports four JSON languages and only two authored native languages", () => {
    for (const language of ["python", "javascript", "typescript", "java"])
      expect(dsaExecutionInputSchema.safeParse({ ...request, language }).success).toBe(true);
    for (const language of ["javascript", "typescript"])
      expect(dsaExecutionInputSchema.safeParse({ ...request, interface: "js-semantics-v1", language }).success).toBe(true);
    for (const language of ["python", "java"])
      expect(dsaExecutionInputSchema.safeParse({ ...request, interface: "js-semantics-v1", language }).success).toBe(false);
  });
  it("enforces exact well-formed UTF8 source caps without normalization", () => {
    for (const source of ["x".repeat(100_000), "é".repeat(50_000), "\u{1f600}".repeat(25_000)])
      expect(dsaSourceSchema.safeParse(source).success).toBe(true);
    for (const source of ["x".repeat(100_001), "é".repeat(50_001), "\u{1f600}".repeat(25_001), "\ud800", "\udfff", "x\ud800y"])
      expect(dsaSourceSchema.safeParse(source).success).toBe(false);
    expect(dsaSourceSchema.parse(" ")).toBe(" ");
  });
  it("requires selected-example capabilities and registered bounds", () => {
    expect(dsaCapabilitiesInputSchema.parse(capabilities)).toEqual(capabilities);
    for (const patch of [{ publicExampleOrdinal: undefined }, { publicExampleOrdinal: 0.5 }, { source: "x" }, { requestId: request.requestId }])
      expect(dsaCapabilitiesInputSchema.safeParse({ ...capabilities, ...patch }).success).toBe(false);
    expect(() => assertDsaPublicExampleOrdinal({ interface: "json-solve-v1", publicExampleOrdinal: 9 }, 10)).not.toThrow();
    expect(() => assertDsaPublicExampleOrdinal({ interface: "js-semantics-v1", publicExampleOrdinal: 2 }, 3)).not.toThrow();
    for (const [ordinal, count] of [[3, 3], [0, 2], [0, 11], [-1, 3], [0.5, 3], [0, 3.5]])
      expect(() => assertDsaPublicExampleOrdinal({ interface: "json-solve-v1", publicExampleOrdinal: ordinal! }, count!)).toThrow();
    expect(() => assertDsaPublicExampleOrdinal({ interface: "js-semantics-v1", publicExampleOrdinal: 3 }, 3)).toThrow();
  });
  it("requires separate real policy revisions only for each available mode", () => {
    expect(dsaCapabilitiesResultSchema.parse(capResult)).toEqual(capResult);
    expect(dsaCapabilitiesResultSchema.parse({ ...capResult,
      run: { available: true, policyRevision: "c".repeat(64) }, submit: { available: true, policyRevision: "d".repeat(64) },
    }).run.available).toBe(true);
    for (const patch of [{ policyRevision: "c".repeat(64) }, { policyRevision: null },
      { run: { available: true } }, { run: { available: false, reason: "ADMISSION_CLOSED", policyRevision: "c".repeat(64) } },
      { submit: { available: true, policyRevision: null } }, { expiresAtMs: 1 }, { expiresAtMs: 30_002 },
      { checkedAtMs: 0 }, { publicExampleOrdinal: 10 }, { providerId: "private" }])
      expect(dsaCapabilitiesResultSchema.safeParse({ ...capResult, ...patch }).success).toBe(false);
  });
  it("rejects private output fields and verdicts outside authenticated evaluated state", () => {
    expect(dsaExecutionJobResultSchema.parse({ schemaVersion: "dsa-execution-job-v1", kind: "FOUND", job: snapshot }).kind).toBe("FOUND");
    for (const patch of [{ source: "private" }, { ownerUid: "private" }, { payloadHash: "a".repeat(64) },
      { providerId: "private" }, { money: {} }, { expected: false }, { sourceHash: "bad" },
      { revision: 1 }, { changedAtMs: 0 }, { state: "EVALUATED", revision: 1 },
      { result: { kind: "TRUSTED_EVALUATION", verdict: "ACCEPTED" } }])
      expect(dsaExecutionJobSnapshotSchema.safeParse({ ...snapshot, ...patch }).success).toBe(false);
    const evaluated = { ...snapshot, state: "EVALUATED", revision: 1,
      result: { kind: "TRUSTED_EVALUATION", verdict: "ACCEPTED" } };
    expect(dsaExecutionJobSnapshotSchema.safeParse(evaluated).success).toBe(true);
    for (const state of ["UNKNOWN", "FAILED_INFRA", "CANCELLED"])
      expect(dsaExecutionJobSnapshotSchema.safeParse({ ...evaluated, state }).success).toBe(false);
    expect(dsaExecutionJobResultSchema.safeParse({ schemaVersion: "dsa-execution-job-v1", kind: "NOT_FOUND", requestId: request.requestId }).success).toBe(true);
  });
  it("accepts cancellation only with a matching committed state", () => {
    const cancelled = { schemaVersion: "dsa-execution-cancel-v1", kind: "CANCELLED", job: { ...snapshot, state: "CANCELLED", revision: 1 } };
    expect(dsaExecutionCancelResultSchema.safeParse(cancelled).success).toBe(true);
    expect(dsaExecutionCancelResultSchema.safeParse({ ...cancelled, job: snapshot }).success).toBe(false);
    expect(dsaExecutionCancelResultSchema.safeParse({ ...cancelled, kind: "NOT_CANCELLABLE" }).success).toBe(false);
    expect(dsaExecutionCancelResultSchema.safeParse({ ...cancelled, kind: "NOT_CANCELLABLE", job: { ...snapshot, state: "UNKNOWN", revision: 1 } }).success).toBe(true);
  });
  it("keeps the legacy parser, binding and UUID query exact", () => {
    const legacy = { problemRevision: "duplicate-check-v1", language: "python", source: "inert", requestId: request.requestId, mode: "run", customInput: "" };
    expect(executionInputSchema.parse(legacy)).toEqual(legacy);
    expect(executionInputSchema.safeParse(request).success).toBe(false);
    expect(executionInputSchema.safeParse({ ...legacy, schemaVersion: DSA_EXECUTION_PROTOCOL }).success).toBe(false);
    expect(executionInputSchema.safeParse({ ...legacy, mode: "submit" }).success).toBe(false);
    expect(executionBindingSchema.parse({ sourceHash: "a".repeat(64), problemRevision: "duplicate-check-v1", testRevision: "tests-v1", runtimeRevision: "python-v1" })).not.toHaveProperty("publicArtifactHash");
    expect(executionJobQuerySchema.parse({ requestId: request.requestId })).toEqual({ requestId: request.requestId });
    expect(executionCancelSchema).toBe(executionJobQuerySchema);
    expect(executionJobQuerySchema.safeParse({ requestId: request.requestId, ownerUid: "other" }).success).toBe(false);
  });
});
