import { z } from "zod/v3";
import { assert, canonical, sha256 } from "./core.mjs";

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const targetSchema = z
  .object({
    provider: z.literal("vercel-sandbox"),
    firebaseProject: z.literal("satsuniccode"),
    teamId: z.string().regex(/^team_[a-zA-Z0-9_-]{1,100}$/),
    projectId: z.string().regex(/^prj_[a-zA-Z0-9_-]{1,100}$/),
  })
  .strict();
// Field order is the backend vercelRunnerProfileSchema order, including its
// identity hash. Neither this schema nor a matching hash issues qualification.
const legacyRunnerProfileSchema = z
  .object({
    format: z.literal("vercel-runner-profile-v1"),
    target: targetSchema,
    sdkVersion: z.literal("3.8.0"),
    imageReference: z
      .string()
      .max(512)
      .regex(/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/),
    imageDigest: hash,
    entrypointHash: hash,
    harnessHash: hash,
    protocolHash: hash,
    resourceProfileHash: hash,
    startProtocolHash: hash,
    region: z.literal("sin1"),
    vcpus: z.literal(1),
    persistent: z.literal(false),
    networkPolicy: z.literal("deny-all"),
    ports: z.array(z.never()).max(0),
    mounts: z.array(z.never()).max(0),
    sessionTimeoutMs: z.literal(60000),
    learnerMemoryBytes: z.literal(536870912),
    memoryEnforcementRevision: hash,
  })
  .strict();
const wholeVmRunnerProfileSchema = legacyRunnerProfileSchema
  .omit({ learnerMemoryBytes: true })
  .extend({
    format: z.literal("vercel-runner-profile-v2"),
    resourceModel: z.literal("whole-vm-v1"),
    vcpus: z.literal(2),
    providerMemoryMb: z.literal(4096),
    learnerDedicatedMemoryBytes: z.null(),
    memoryVerdictAvailable: z.literal(false),
  })
  .strict();
// v3 is deliberately excluded: the selected release allocation is 2/4096.
// Preserve backend schema ordering because profile hashes bind JSON field order.
export const runnerProfileSchema = z.discriminatedUnion("format", [
  legacyRunnerProfileSchema,
  wholeVmRunnerProfileSchema,
]);
function matchesPinnedImage(expected, observed) {
  if (observed === expected) return true;
  return (
    typeof observed === "string" &&
    /^vcr\.vercel\.com\/hunpeolabs\/feedcode-dsa\/(?:feedcode-json|feedcode-native)@sha256:[a-f0-9]{64}$/.test(
      expected,
    ) &&
    observed === expected.slice("vcr.vercel.com/".length)
  );
}
const token = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const instant = z.number().int().min(1).max(8640000000000000);
const qualificationSchema = z
  .object({
    format: z.literal("v1"),
    revision: z.number().int().min(0).max(1000000000),
    status: z.enum(["QUALIFIED", "REVOKED"]),
    policyHash: hash,
    suiteDigest: hash,
    comparisonRevision: token,
    graderRevision: token,
    runtimeRevision: token,
    imageId: token,
    harnessHash: hash,
    protocolHash: hash,
    native: z
      .object({ observerHash: hash, clockHash: hash, schemaHash: hash })
      .strict()
      .optional(),
    vercel: z
      .object({
        sdkVersion: z.literal("3.8.0"),
        providerScopeHash: hash,
        profileHash: hash,
        startProtocolHash: hash,
        memoryEnforcementRevision: hash,
        imageReference: z
          .string()
          .max(512)
          .regex(/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/),
      })
      .strict()
      .optional(),
    dispatchFromMs: instant,
    dispatchUntilMs: instant,
  })
  .strict();
const qualificationPointer = z
  .object({
    id: token,
    revision: z.number().int().min(0).max(1000000000),
    sha256: hash,
  })
  .strict();
const witnessSchema = z
  .object({
    format: z.literal("vercel-runner-readback-v1"),
    profile: runnerProfileSchema,
    profileHash: hash,
    providerScopeHash: hash,
    sandboxName: token,
    sessionId: token,
    qualifications: z.array(qualificationPointer).min(1).max(36000),
  })
  .strict();

export function decodeFirestoreDocument(row) {
  function value(v) {
    if ("stringValue" in v) return v.stringValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("integerValue" in v) {
      const n = Number(v.integerValue);
      assert(Number.isSafeInteger(n), "RUNNER_INVALID_INTEGER");
      return n;
    }
    if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(value);
    if ("mapValue" in v)
      return Object.fromEntries(
        Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, value(x)]),
      );
    throw Error("RUNNER_UNSUPPORTED_FIELD");
  }
  assert(
    row && row.fields && typeof row.updateTime === "string",
    "RUNNER_DOCUMENT_REQUIRED",
  );
  return Object.fromEntries(
    Object.entries(row.fields).map(([k, v]) => [k, value(v)]),
  );
}

/** Only read-only ports. No SDK.get (which can resume), create, start, input,
 * secret payload, financial mutation or qualification writer exists here. */
export function createRunnerReadback({
  cloudRequest,
  vercelRequest,
  clock = Date.now,
}) {
  return async function runnerReadback(readiness) {
    const runner = readiness?.runner;
    assert(
      runner?.provider === "vercel-sandbox" && runner.sdkVersion === "3.8.0",
      "QUALIFIED_RUNNER_REQUIRED",
    );
    let w;
    try {
      w = witnessSchema.parse(runner.readback);
    } catch {
      throw Error("VERCEL_RUNNER_READBACK_REQUIRED");
    }
    const p = w.profile,
      t = p.target,
      now = clock(),
      expiry = Date.parse(readiness.expiresAt);
    assert(
      Number.isSafeInteger(now) &&
        Number.isFinite(expiry) &&
        expiry > now &&
        Date.parse(runner.qualifiedUntil) >= expiry,
      "RUNNER_QUALIFICATION_EXPIRED",
    );
    assert(
      t.teamId === runner.teamId &&
        t.projectId === runner.projectId &&
        p.imageDigest === runner.imageDigest &&
        p.imageReference.endsWith("@sha256:" + p.imageDigest),
      "RUNNER_TARGET_OR_IMAGE_MISMATCH",
    );
    assert(
      w.profileHash ===
        sha256("feedcode-" + p.format + "\n" + JSON.stringify(p)) &&
        w.providerScopeHash ===
          sha256("feedcode-vercel-scope-v1\n" + JSON.stringify(t)),
      "RUNNER_PROFILE_HASH_MISMATCH",
    );
    assert(
      new Set(w.qualifications.map((q) => q.id)).size ===
        w.qualifications.length,
      "RUNNER_DUPLICATE_QUALIFICATION",
    );
    const project = await vercelRequest(
      `/v9/projects/${t.projectId}?teamId=${t.teamId}`,
    );
    assert(
      project.id === t.projectId &&
        project.accountId === t.teamId &&
        project.sandbox?.region === p.region,
      "RUNNER_PROVIDER_TARGET_MISMATCH",
    );
    const observed = await vercelRequest(
      `/v2/sandboxes/${encodeURIComponent(w.sandboxName)}?teamId=${t.teamId}&projectId=${t.projectId}&resume=false`,
    );
    const b = observed.sandbox,
      s = observed.session;
    assert(
      observed.resumed !== true &&
        b?.name === w.sandboxName &&
        b.currentSessionId === w.sessionId &&
        matchesPinnedImage(p.imageReference, b.image) &&
        b.persistent === false &&
        b.status === "stopped" &&
        !b.currentSnapshotId &&
        s?.id === w.sessionId &&
        s.status === "stopped" &&
        s.vcpus === p.vcpus &&
        s.memory === p.vcpus * 2048 &&
        s.region === p.region &&
        s.timeout === p.sessionTimeoutMs &&
        canonical(s.networkPolicy) === canonical({ mode: p.networkPolicy }) &&
        !s.sourceSnapshotId &&
        Array.isArray(observed.routes) &&
        observed.routes.length === 0 &&
        (!b.mounts || Object.keys(b.mounts).length === 0),
      "RUNNER_PROVIDER_RESOURCE_MISMATCH",
    );
    const updateTimes = [];
    for (const expected of w.qualifications) {
      const name = `projects/satsuniccode/databases/(default)/documents/executionQualifications/${expected.id}`;
      const row = await cloudRequest(
        `https://firestore.googleapis.com/v1/${name}`,
      );
      assert(row.name === name, "RUNNER_QUALIFICATION_DOCUMENT_MISMATCH");
      let q;
      try {
        q = qualificationSchema.parse(decodeFirestoreDocument(row));
      } catch {
        throw Error("RUNNER_QUALIFICATION_SCHEMA_MISMATCH");
      }
      assert(
        sha256(canonical(q)) === expected.sha256 &&
          q.format === "v1" &&
          q.status === "QUALIFIED" &&
          q.revision === expected.revision &&
          Number.isSafeInteger(q.dispatchFromMs) &&
          Number.isSafeInteger(q.dispatchUntilMs) &&
          q.dispatchFromMs <= now &&
          q.dispatchUntilMs >= expiry &&
          q.imageId === p.imageDigest &&
          q.harnessHash === p.harnessHash &&
          q.protocolHash === p.protocolHash &&
          q.vercel?.sdkVersion === p.sdkVersion &&
          q.vercel?.providerScopeHash === w.providerScopeHash &&
          q.vercel?.profileHash === w.profileHash &&
          q.vercel?.startProtocolHash === p.startProtocolHash &&
          q.vercel?.memoryEnforcementRevision === p.memoryEnforcementRevision &&
          q.vercel?.imageReference === p.imageReference,
        "RUNNER_QUALIFICATION_READBACK_MISMATCH",
      );
      if (runner.interface === "js-semantics-v1")
        assert(q.native !== undefined, "RUNNER_NATIVE_QUALIFICATION_REQUIRED");
      if (runner.interface === "json-solve-v1")
        assert(q.native === undefined, "RUNNER_JSON_QUALIFICATION_REQUIRED");
      updateTimes.push(row.updateTime);
    }
    return {
      provider: "vercel-sandbox",
      teamId: t.teamId,
      projectId: t.projectId,
      profileHash: w.profileHash,
      imageDigest: p.imageDigest,
      qualificationCount: w.qualifications.length,
      qualificationUpdateTimes: updateTimes,
      observedAt: new Date(now).toISOString(),
      source: "LIVE_READ_ONLY_PROVIDER_AND_QUALIFICATION_READBACK",
      memoryEnforcementEvidence:
        "BOUND_TO_QUALIFICATION_RECORD_NOT_MEASURED_BY_METADATA",
    };
  };
}

/** Full release covers both backend interfaces. A valid JSON profile alone
 * cannot certify the separately built native runner. Both are read back under
 * the same project/team/candidate readiness validity window. */
export function createFullRunnerReadback(ports) {
  const readOne = createRunnerReadback(ports);
  const companionSchema = z
    .object({
      interface: z.literal("js-semantics-v1"),
      imageDigest: hash,
      qualifiedUntil: z.string().datetime({ offset: true }),
      readback: witnessSchema,
    })
    .strict();
  return async (readiness) => {
    const runner = readiness?.runner;
    assert(
      runner?.provider === "vercel-sandbox" && runner.sdkVersion === "3.8.0",
      "QUALIFIED_RUNNER_REQUIRED",
    );
    assert(
      Array.isArray(runner.additionalProfiles) &&
        runner.additionalProfiles.length === 1,
      "FULL_RUNNER_READBACK_REQUIRED",
    );
    let additional;
    try {
      additional = companionSchema.parse(runner.additionalProfiles[0]);
    } catch {
      throw Error("FULL_RUNNER_READBACK_REQUIRED");
    }
    assert(
      additional.readback.profile.target.teamId === runner.teamId &&
        additional.readback.profile.target.projectId === runner.projectId,
      "RUNNER_COMPANION_SCOPE_MISMATCH",
    );
    const primary = await readOne({
      ...readiness,
      runner: { ...runner, interface: "json-solve-v1" },
    });
    const secondary = await readOne({
      ...readiness,
      runner: { ...runner, ...additional },
    });
    return {
      provider: "vercel-sandbox",
      teamId: runner.teamId,
      projectId: runner.projectId,
      profiles: [
        { interface: "json-solve-v1", ...primary },
        { interface: "js-semantics-v1", ...secondary },
      ],
    };
  };
}
