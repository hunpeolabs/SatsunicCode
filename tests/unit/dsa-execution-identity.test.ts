import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { executionInputSchema, type ExecutionInput, type DsaExecutionInput } from "../../packages/contracts/src";
import { coordinatorInput, executionClientFingerprint } from "../../functions/src/execution/coordinator";
import { executionIdentity } from "../../functions/src/execution/ledger";
import { reservationFingerprint } from "../../functions/src/execution/budget";
import {
  qualifiedPolicySchema, qualifiedPolicyHash, qualifiedDsaPolicySchema, qualifiedDsaPolicyHash,
  type QualifiedDispatchPolicy,
} from "../../functions/src/execution/proofs";
import {
  dsaExecutionContext, dsaExecutionClientFingerprint, dsaExecutionIdentity,
  createDsaPrivatePayload, checkedDsaPayload, dsaPrivatePayloadSchema,
} from "../../functions/src/execution/dsa-identity";

// All source/policies here are inert synthetic records, never production qualification or learner evaluation.
const sha = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const owner = "learner-a", now = Date.UTC(2026, 9, 13, 12), requestId = "550e8400-e29b-41d4-a716-446655440000";
const input: DsaExecutionInput = {
  schemaVersion: "dsa-execution-v1", problemRevision: "dsa-001-v1", hashFormat: "dsa-public-artifact-v1",
  publicArtifactHash: "a".repeat(64), interface: "json-solve-v1", mode: "run", publicExampleOrdinal: 0,
  language: "python", source: "inert source\r\né", requestId,
};
function resolved(rawInput: DsaExecutionInput = input) {
  return { selection: dsaExecutionContext(rawInput), registrationDigest: "b".repeat(64),
    publicationEvidenceDigest: "c".repeat(64), testRevision: "sha256-" + "d".repeat(64), runtimeRevision: "python-v1" };
}
function legacyPolicy(): QualifiedDispatchPolicy {
  return {
    format: "v1", ownerUid: owner, requestId, payloadHash: "a".repeat(64), clientFingerprint: "b".repeat(64),
    binding: { sourceHash: "c".repeat(64), problemRevision: "duplicate-check-v1", testRevision: "tests-v1", runtimeRevision: "python-v1" },
    language: "python", interface: "json-solve-v1", suiteDigest: "d".repeat(64), comparison: "exact-json-v1",
    comparisonRevision: "comparison-v1", graderRevision: "json-grader-v1", imageId: "synthetic-image",
    entrypointHash: "e".repeat(64), harnessHash: "f".repeat(64), protocolHash: "1".repeat(64), resourceProfileHash: "2".repeat(64),
    preIoProfileHash: "3".repeat(64), target: { workspace: "hunpeo97", environment: "main", app: "synthetic-unit", productionProject: "satsuniccode" },
    qualificationId: "synthetic-q", qualificationRevision: 1, policyRevision: "4".repeat(64),
    verifiedAtMs: now - 1000, expiresAtMs: now + 1000, worstCostMicroUsd: 1000,
  };
}
function dsaPolicy() {
  const p = resolved(), job = dsaExecutionIdentity(owner, input, p, now);
  return { ...legacyPolicy(), format: "v2" as const, binding: job.binding, payloadHash: job.payloadHash,
    clientFingerprint: dsaExecutionClientFingerprint(owner, input),
    dsa: { selection: p.selection, registrationDigest: p.registrationDigest, publicationEvidenceDigest: p.publicationEvidenceDigest } };
}

describe("inert DSA identity and explicit legacy compatibility", () => {
  it("pins the DSA client preimage and separates policy/time from intent", () => {
    const expected = JSON.stringify(["dsa-execution-v1", owner, requestId, "dsa-001-v1", "dsa-public-artifact-v1",
      "a".repeat(64), "json-solve-v1", "run", "python", sha("inert source\r\né"), 0]);
    expect(dsaExecutionClientFingerprint(owner, input)).toBe(sha(expected));
    const first = dsaExecutionIdentity(owner, input, resolved(), now);
    const later = dsaExecutionIdentity(owner, input, resolved(), now + 1);
    expect(later.payloadHash).toBe(first.payloadHash);
    expect(later.createdAtMs).not.toBe(first.createdAtMs);
    for (const patch of [{ runtimeRevision: "python-v2" }, { testRevision: "other-suite" },
      { registrationDigest: "e".repeat(64) }, { publicationEvidenceDigest: "f".repeat(64) }])
      expect(dsaExecutionIdentity(owner, input, { ...resolved(), ...patch }, now).payloadHash).not.toBe(first.payloadHash);
    expect(dsaExecutionClientFingerprint(owner, input)).toBe(sha(expected));
  });
  it("binds every immutable caller field and rejects mismatched server context", () => {
    const first = dsaExecutionClientFingerprint(owner, input);
    for (const patch of [{ publicArtifactHash: "e".repeat(64) }, { problemRevision: "dsa-001-v2" },
      { publicExampleOrdinal: 1 }, { language: "java" }, { interface: "js-semantics-v1", language: "javascript" }]) {
      expect(dsaExecutionClientFingerprint(owner, { ...input, ...patch })).not.toBe(first);
      expect(() => dsaExecutionIdentity(owner, { ...input, ...patch }, resolved(), now)).toThrow();
    }
    // Source and UUID are not part of the fixed server selection, but they still change payloadHash.
    for (const patch of [{ source: "changed" }, { requestId: "650e8400-e29b-41d4-a716-446655440000" }]) {
      expect(dsaExecutionClientFingerprint(owner, { ...input, ...patch })).not.toBe(first);
      expect(dsaExecutionIdentity(owner, { ...input, ...patch }, resolved(), now).payloadHash)
        .not.toBe(dsaExecutionIdentity(owner, input, resolved(), now).payloadHash);
    }
    expect(dsaExecutionClientFingerprint("learner-b", input)).not.toBe(first);
    expect(() => dsaExecutionIdentity("a/b", input, resolved(), now)).toThrow();
    expect(() => dsaExecutionIdentity(owner, input, resolved(), 0)).toThrow();
    expect(() => dsaExecutionIdentity(owner, input, resolved(), Number.MAX_SAFE_INTEGER)).toThrow();
    expect(() => dsaExecutionIdentity(owner, input, resolved(), Date.UTC(10_000, 0, 1))).toThrow("INVALID_DSA_IDENTITY_TIME");
    expect(() => dsaExecutionIdentity(owner, input, { ...resolved(), currentPointer: "mutable" }, now)).toThrow();
  });
  it("snapshots/freeze-clones exact private payloads and verifies job coupling", () => {
    const raw = { ...input }, policy = resolved();
    const payload = createDsaPrivatePayload(owner, raw, policy, now, "e".repeat(64));
    const job = dsaExecutionIdentity(owner, input, resolved(), now);
    raw.source = "later editor"; policy.registrationDigest = "f".repeat(64);
    expect(payload.request.source).toBe(input.source);
    expect(payload.resolved.registrationDigest).toBe("b".repeat(64));
    for (const value of [payload, payload.request, payload.resolved, payload.resolved.selection, payload.finalization])
      expect(Object.isFrozen(value)).toBe(true);
    expect(checkedDsaPayload(payload, job)).toEqual(payload);
    for (const patch of [{ ownerUid: "learner-b" }, { requestId: "650e8400-e29b-41d4-a716-446655440000" },
      { payloadHash: "f".repeat(64) }, { language: "java" }, { mode: "submit" as const },
      { createdAtMs: now + 1 }, { quotaDay: "2026-10-14" }, { binding: { ...job.binding, runtimeRevision: "python-v2" } }])
      expect(() => checkedDsaPayload(payload, { ...job, ...patch })).toThrow("DSA_PAYLOAD_JOB_MISMATCH");
    expect(() => checkedDsaPayload({ ...payload, resolved: { ...payload.resolved, publicationEvidenceDigest: "f".repeat(64) } }, job)).toThrow();
  });
  it("returns safeParse failures for dirty nested payloads instead of throwing", () => {
    const payload = createDsaPrivatePayload(owner, input, resolved(), now, "e".repeat(64));
    for (const patch of [{ schemaVersion: 1 }, { ownerUid: "a/b" }, { clientFingerprint: "f".repeat(64) },
      { request: { ...payload.request, source: "\ud800" } },
      { request: { ...payload.request, interface: "js-semantics-v1", language: "python" } },
      { resolved: { ...payload.resolved, selection: { ...payload.resolved.selection, interface: "js-semantics-v1", language: "python" } } },
      { finalization: undefined }, { currentPointer: "mutable" }])
      expect(dsaPrivatePayloadSchema.safeParse({ ...payload, ...patch }).success).toBe(false);
  });
  it("pins legacy client/payload preimages for both revisions, modes and all languages", () => {
    const source = "// inert\r\né\u{1f600}", sourceHash = sha(source);
    for (const problemRevision of ["duplicate-check-v1", "peak-requests-v1"] as const)
      for (const language of ["javascript", "typescript", "python", "java"] as const)
        for (const mode of ["run", "submit"] as const)
          for (const customInput of mode === "run" ? [undefined, "", "[1,2]"] : [undefined]) {
            const legacy: ExecutionInput = { problemRevision, language, mode, source, requestId,
              ...(customInput === undefined ? {} : { customInput }) };
            const checked = coordinatorInput(legacy);
            expect(executionInputSchema.parse(legacy)).toEqual(legacy);
            const clientPreimage = JSON.stringify([owner, requestId, problemRevision, mode, language, sourceHash,
              customInput === undefined ? null : sha(customInput)]);
            expect(executionClientFingerprint(owner, checked)).toBe(sha(clientPreimage));
            const job = executionIdentity(owner, checked, { problemRevision, language, testRevision: "tests-v1", runtimeRevision: "runtime-v1" }, now);
            const payloadPreimage = JSON.stringify([owner, mode, language, sourceHash, problemRevision, "tests-v1", "runtime-v1", customInput ?? null]);
            expect(job.payloadHash).toBe(sha(payloadPreimage));
            const money = { payloadHash: job.payloadHash, binding: job.binding, month: "2026-10", createdAtMs: now, amountMicroUsd: 1000 };
            expect(reservationFingerprint(money)).toBe(sha(JSON.stringify([job.payloadHash, job.binding, "2026-10", now, 1000])));
          }
    expect(() => coordinatorInput(input)).toThrow();
    expect(() => executionIdentity(owner, input, { problemRevision: "duplicate-check-v1", language: "python", testRevision: "tests-v1", runtimeRevision: "python-v1" }, now)).toThrow();
  });
  it("pins the complete legacy fixed-policy canonical preimage", () => {
    const p = legacyPolicy();
    const fixedPreimage = JSON.stringify({
      comparison: "exact-json-v1", comparisonRevision: "comparison-v1", entrypointHash: "e".repeat(64),
      graderRevision: "json-grader-v1", harnessHash: "f".repeat(64), imageId: "synthetic-image", interface: "json-solve-v1", language: "python",
      policyRevision: "4".repeat(64), preIoProfileHash: "3".repeat(64), problemRevision: "duplicate-check-v1",
      protocolHash: "1".repeat(64), resourceProfileHash: "2".repeat(64), runtimeRevision: "python-v1", suiteDigest: "d".repeat(64),
      target: { app: "synthetic-unit", environment: "main", productionProject: "satsuniccode", workspace: "hunpeo97" },
      testRevision: "tests-v1", worstCostMicroUsd: 1000,
    });
    expect(qualifiedPolicyHash(p)).toBe(sha(fixedPreimage));
    expect(qualifiedPolicyHash({ ...p, ownerUid: "learner-b", requestId: "650e8400-e29b-41d4-a716-446655440000", payloadHash: "f".repeat(64) })).toBe(sha(fixedPreimage));
  });
  it("has a separate inert v2 fixed-policy hash and exact mode/ordinal context", () => {
    const p = dsaPolicy(), first = qualifiedDsaPolicyHash(p);
    expect(qualifiedDsaPolicySchema.parse(p).format).toBe("v2");
    expect(qualifiedPolicySchema.safeParse(p).success).toBe(false);
    for (const dsa of [{ ...p.dsa, registrationDigest: "e".repeat(64) },
      { ...p.dsa, publicationEvidenceDigest: "f".repeat(64) },
      { ...p.dsa, selection: { ...p.dsa.selection, publicExampleOrdinal: 1 } }])
      expect(qualifiedDsaPolicyHash({ ...p, dsa })).not.toBe(first);
    const submitSelection = { problemRevision: input.problemRevision, hashFormat: input.hashFormat,
      publicArtifactHash: input.publicArtifactHash, interface: input.interface, language: input.language, mode: "submit" };
    expect(qualifiedDsaPolicyHash({ ...p, dsa: { ...p.dsa, selection: submitSelection } })).not.toBe(first);
    for (const patch of [{ language: "java" }, { interface: "js-semantics-v1" }, { expiresAtMs: p.verifiedAtMs },
      { binding: { ...p.binding, testRevision: "unbound-tests" } },
      { native: { observerHash: "a".repeat(64), clockHash: "b".repeat(64), schemaHash: "c".repeat(64) } },
      { dsa: { ...p.dsa, currentPointer: "mutable" } }])
      expect(qualifiedDsaPolicySchema.safeParse({ ...p, ...patch }).success).toBe(false);
    expect(qualifiedDsaPolicyHash({ ...p, ownerUid: "learner-b", payloadHash: "f".repeat(64),
      clientFingerprint: "e".repeat(64), binding: { ...p.binding, sourceHash: "e".repeat(64) } })).toBe(first);
  });
});
