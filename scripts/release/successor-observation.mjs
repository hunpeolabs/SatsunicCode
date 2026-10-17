// Manual operator-witness provenance, never autonomous CI or full readiness.
// Actual browser/provider artifacts must be acquired by the authorized operator.
import fs from "node:fs/promises";
import path from "node:path";
import { constants } from "node:fs";
import { randomBytes } from "node:crypto";
import { assert, canonical, sha256, validateManifest } from "./core.mjs";
import {
  validateSuccessorReference,
  publicDiscoveryPartition,
} from "./successor-contract.mjs";
import { verifySignedSuccessorIntent } from "./successor-lifecycle.mjs";
import { createKmsEnvelope, verifyKmsEnvelope } from "./kms.mjs";
const ORIGIN = "https://feedcode.me",
  SCOPE = "web-publicDiscovery-authenticated-read";
const UI = [
  "routes-en",
  "routes-vi",
  "removed-ui",
  "account",
  "profile",
  "progress",
];
const CORE = [...UI, "assets", "catalog", "anonymous-denial"];
const OPTIONAL = ["appCheck", "ownerIsolation"];
const digest = (v) => sha256(canonical(v)),
  hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const same = (a, b) => canonical(a) === canonical(b);
const operation = (v) =>
  typeof v === "string" && /^[A-Za-z0-9_./:-]{1,300}$/.test(v);
const iso = (v) =>
  typeof v === "string" &&
  Number.isFinite(Date.parse(v)) &&
  new Date(Date.parse(v)).toISOString() === v;
function exact(value, names, code) {
  assert(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      same(Object.keys(value).sort(), [...names].sort()),
    code,
  );
}
function sanitize(value) {
  if (typeof value === "string")
    assert(
      !/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(value),
      "OBSERVATION_ACCOUNT_IDENTIFIER_DENIED",
    );
  if (Array.isArray(value)) {
    for (const v of value) sanitize(v);
    return;
  }
  if (value && typeof value === "object")
    for (const [key, v] of Object.entries(value)) {
      assert(
        !/^(passed|success|approved|token|accessToken|idToken|refreshToken|cookie|authorization|uid|email|storageState)$/i.test(
          key,
        ),
        "OBSERVATION_FLAGS_OR_CREDENTIALS_DENIED",
      );
      sanitize(v);
    }
}
function route(value) {
  assert(
    typeof value === "string" &&
      value.startsWith("/") &&
      !value.startsWith("//") &&
      value.length <= 500,
    "OBSERVATION_ROUTE_INVALID",
  );
  const u = new URL(value, ORIGIN);
  assert(
    u.origin === ORIGIN &&
      !u.hash &&
      [...u.searchParams.keys()].every((k) => ["lang", "topic"].includes(k)),
    "OBSERVATION_ROUTE_INVALID",
  );
  return value;
}
function assets(value) {
  assert(
    Array.isArray(value) &&
      value.length > 0 &&
      value.length <= 10000 &&
      new Set(value.map((v) => v.path)).size === value.length &&
      value.every(
        (v) =>
          typeof v.path === "string" &&
          /^hosting\/[A-Za-z0-9_./-]+$/.test(v.path) &&
          !v.path.split("/").some((p) => !p || p === "." || p === "..") &&
          hash(v.sha256),
      ),
    "OBSERVATION_ASSETS_INVALID",
  );
  for (const row of value)
    exact(row, ["path", "sha256"], "OBSERVATION_ASSETS_INVALID");
  return [...value].sort((a, b) => (a.path < b.path ? -1 : 1));
}

export function validateObservationRequest(r, now) {
  exact(
    r,
    [
      "schemaVersion",
      "kind",
      "scope",
      "origin",
      "nonce",
      "actorRef",
      "producer",
      "sourceHash",
      "deploymentJournalHash",
      "hostingVersion",
      "functionPartitionHash",
      "assets",
      "ui",
      "requiredChecks",
      "deployedAt",
      "issuedAt",
      "expiresAt",
    ],
    "OBSERVATION_REQUEST_FIELDS_INVALID",
  );
  sanitize(r);
  assert(
    r.schemaVersion === 1 &&
      r.kind === "feedcode-successor-observation-request-v1" &&
      r.scope === SCOPE &&
      r.origin === ORIGIN &&
      hash(r.nonce) &&
      operation(r.actorRef) &&
      hash(r.sourceHash) &&
      hash(r.deploymentJournalHash) &&
      hash(r.functionPartitionHash) &&
      /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(r.hostingVersion),
    "OBSERVATION_REQUEST_BINDING_INVALID",
  );
  validateSuccessorReference(r.producer);
  assets(r.assets);
  assert(
    Number.isSafeInteger(now) &&
      [r.deployedAt, r.issuedAt, r.expiresAt].every(iso) &&
      Date.parse(r.deployedAt) <= Date.parse(r.issuedAt) &&
      Date.parse(r.issuedAt) <= now &&
      Date.parse(r.expiresAt) > now &&
      Date.parse(r.expiresAt) - Date.parse(r.issuedAt) <= 3600000,
    "OBSERVATION_REQUEST_EXPIRED",
  );
  assert(
    Array.isArray(r.requiredChecks) &&
      new Set(r.requiredChecks).size === r.requiredChecks.length &&
      CORE.every((c) => r.requiredChecks.includes(c)) &&
      r.requiredChecks.every((c) => [...CORE, ...OPTIONAL].includes(c)),
    "OBSERVATION_REQUIRED_CHECKS_INVALID",
  );
  exact(r.ui, UI, "OBSERVATION_UI_CHECK_SET_INVALID");
  for (const name of UI) {
    const item = r.ui[name];
    exact(
      item,
      ["route", "locale", "assertions"],
      "OBSERVATION_UI_REQUEST_INVALID",
    );
    route(item.route);
    assert(
      ["en", "vi"].includes(item.locale) &&
        (!name.startsWith("routes-") || name === `routes-${item.locale}`) &&
        Array.isArray(item.assertions) &&
        item.assertions.length > 0 &&
        item.assertions.length <= 30 &&
        new Set(item.assertions.map((a) => a.id)).size ===
          item.assertions.length,
      "OBSERVATION_UI_REQUEST_INVALID",
    );
    for (const a of item.assertions) {
      exact(a, ["id", "kind", "text"], "OBSERVATION_ASSERTION_INVALID");
      assert(
        typeof a.id === "string" &&
          /^[a-z][a-z0-9-]{1,80}$/.test(a.id) &&
          ["visible", "absent", "text"].includes(a.kind) &&
          (a.kind === "text"
            ? typeof a.text === "string" &&
              a.text.length > 0 &&
              a.text.length <= 200
            : a.text === null),
        "OBSERVATION_ASSERTION_INVALID",
      );
    }
    if (name === "removed-ui")
      assert(
        item.assertions.every((a) => a.kind === "absent"),
        "OBSERVATION_REMOVAL_ASSERTIONS_REQUIRED",
      );
  }
  return r;
}

export function createObservationRequest(input, now) {
  const r = {
    ...input,
    schemaVersion: 1,
    kind: "feedcode-successor-observation-request-v1",
    scope: SCOPE,
    origin: ORIGIN,
    nonce: randomBytes(32).toString("hex"),
    issuedAt: new Date(now).toISOString(),
  };
  return validateObservationRequest(r, now);
}

export function bindObservationRequest(
  request,
  {
    intent,
    expected,
    envelope,
    policy,
    manifest,
    journal,
    baseline,
    candidate,
    retention,
    authority,
    admission,
  },
  now,
) {
  validateObservationRequest(request, now);
  validateManifest(manifest);
  exact(
    authority,
    ["actorRef", "approvalRef", "approvalArtifactHash"],
    "OBSERVATION_AUTHORITY_REQUIRED",
  );
  assert(
    authority.actorRef === request.actorRef &&
      operation(authority.approvalRef) &&
      hash(authority.approvalArtifactHash) &&
      digest(authority) === intent.authorityHash,
    "OBSERVATION_AUTHORITY_MISMATCH",
  );
  assert(
    digest(admission) === intent.admissionHash &&
      same(admission.reference, request.producer) &&
      admission.candidateManifestHash === digest(manifest),
    "OBSERVATION_PRODUCER_MISMATCH",
  );
  const intentHash = verifySignedSuccessorIntent(
      intent,
      expected,
      envelope,
      policy,
      now,
    ),
    last = journal.at(-1),
    hosting = [...journal]
      .reverse()
      .find(
        (r) =>
          r.state === "STEP_VERIFIED" &&
          r.target === "hosting" &&
          r.phase === "forward",
      );
  assert(
    Array.isArray(journal) && journal.length === 8,
    "OBSERVATION_JOURNAL_INCOMPLETE",
  );
  const states = [
    "PREPARED",
    "DEPLOYING",
    "DEPLOYING",
    "STEP_VERIFIED",
    "DEPLOYING",
    "DEPLOYING",
    "STEP_VERIFIED",
    "DEPLOYED_PENDING_ACCEPTANCE",
  ];
  for (const [i, row] of journal.entries()) {
    assert(
      row.sequence === i &&
        row.previousHash === (i ? digest(journal[i - 1]) : null) &&
        row.state === states[i] &&
        iso(row.recordedAt) &&
        Date.parse(row.recordedAt) >=
          Date.parse(i ? journal[i - 1].recordedAt : intent.issuedAt) &&
        Date.parse(row.recordedAt) <= now,
      "OBSERVATION_JOURNAL_INVALID",
    );
    if (i > 0 && i < 7)
      assert(
        row.phase === "forward" &&
          row.target === (i < 4 ? "hosting" : "functions:publicDiscovery"),
        "OBSERVATION_JOURNAL_INVALID",
      );
    if ([2, 3, 5, 6].includes(i))
      assert(
        operation(row.operationId) &&
          (row.state !== "STEP_VERIFIED" ||
            row.operationId === journal[i - 1].operationId),
        "OBSERVATION_JOURNAL_INVALID",
      );
  }
  const partition = publicDiscoveryPartition(baseline, candidate, [
    "publicDiscovery",
  ]);
  assert(
    last?.state === "DEPLOYED_PENDING_ACCEPTANCE" &&
      journal.every((r) => r.intentHash === intentHash) &&
      request.deploymentJournalHash === digest(journal) &&
      request.deployedAt === last.recordedAt &&
      hosting?.operationId === request.hostingVersion &&
      request.functionPartitionHash === digest(partition.expected) &&
      intent.baselineHash === digest(baseline) &&
      intent.partitionHash === digest(partition) &&
      intent.retentionHash === digest(retention) &&
      same(assets(request.assets), assets(retention.files)),
    "OBSERVATION_DEPLOYMENT_BINDING_INVALID",
  );
  assert(
    request.producer.revision === intent.revision &&
      request.producer.payloadHash === intent.payloadHash &&
      manifest.revision === intent.revision &&
      manifest.payloadHash === intent.payloadHash &&
      request.sourceHash === manifest.productionSourceHash,
    "OBSERVATION_CANDIDATE_BINDING_INVALID",
  );
  return digest(request);
}

async function artifact(directory, ref, kind) {
  exact(ref, ["file", "sha256"], "OBSERVATION_ARTIFACT_REFERENCE_INVALID");
  assert(
    typeof ref.file === "string" &&
      /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,120}$/.test(ref.file) &&
      hash(ref.sha256),
    "OBSERVATION_ARTIFACT_REFERENCE_INVALID",
  );
  const handle = await fs.open(
    path.join(directory, ref.file),
    constants.O_RDONLY | constants.O_NOFOLLOW,
  );
  let bytes;
  try {
    const stat = await handle.stat();
    assert(
      stat.isFile() &&
        (stat.mode & 0o077) === 0 &&
        stat.size > 0 &&
        stat.size <= (kind === "image" ? 8 : 1) * 1024 * 1024,
      "OBSERVATION_ARTIFACT_SIZE_INVALID",
    );
    bytes = await handle.readFile();
  } finally {
    await handle.close();
  }
  assert(sha256(bytes) === ref.sha256, "OBSERVATION_ARTIFACT_HASH_MISMATCH");
  if (kind === "image") {
    assert(
      bytes.length > 24 &&
        bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
      "OBSERVATION_SCREENSHOT_REQUIRED",
    );
    return bytes;
  }
  const value = JSON.parse(bytes.toString("utf8"));
  sanitize(value);
  return value;
}
function observed(value, request, now) {
  assert(
    value.requestHash === digest(request) &&
      value.nonce === request.nonce &&
      value.origin === ORIGIN &&
      iso(value.observedAt) &&
      Date.parse(value.observedAt) >= Date.parse(request.issuedAt) &&
      Date.parse(value.observedAt) <= now &&
      Date.parse(value.observedAt) < Date.parse(request.expiresAt),
    "OBSERVATION_STALE_OR_MISMATCHED",
  );
}
function provider(value, request, now) {
  exact(
    value,
    [
      "schemaVersion",
      "kind",
      "requestHash",
      "nonce",
      "origin",
      "observedAt",
      "operationRefs",
      "hostingVersion",
      "functionPartitionHash",
      "assets",
      "catalog",
      "anonymousDenial",
    ],
    "OBSERVATION_PROVIDER_FIELDS_INVALID",
  );
  observed(value, request, now);
  assert(
    value.schemaVersion === 1 &&
      value.kind === "feedcode-successor-provider-observation-v1" &&
      Array.isArray(value.operationRefs) &&
      value.operationRefs.length > 0 &&
      value.operationRefs.every(operation) &&
      new Set(value.operationRefs).size === value.operationRefs.length &&
      value.hostingVersion === request.hostingVersion &&
      value.functionPartitionHash === request.functionPartitionHash &&
      same(assets(value.assets), assets(request.assets)),
    "OBSERVATION_PROVIDER_BINDING_INVALID",
  );
  assert(
    Array.isArray(value.catalog) &&
      value.catalog.length === 900 &&
      new Set(value.catalog.map((r) => `${r.slug}/${r.locale}`)).size === 900 &&
      new Set(value.catalog.map((r) => r.slug)).size === 450 &&
      value.catalog.every(
        (r) =>
          typeof r.slug === "string" &&
          /^[a-z0-9-]{1,150}$/.test(r.slug) &&
          ["en", "vi"].includes(r.locale) &&
          typeof r.aliasTarget === "string" &&
          /^[a-zA-Z0-9_-]{1,150}$/.test(r.aliasTarget) &&
          r.aliasTarget === r.publishedVersion,
      ),
    "OBSERVATION_CATALOG_POINTERS_INVALID",
  );
  for (const row of value.catalog)
    exact(
      row,
      ["slug", "locale", "aliasTarget", "publishedVersion"],
      "OBSERVATION_CATALOG_POINTERS_INVALID",
    );
  const denial = value.anonymousDenial;
  exact(
    denial,
    ["endpoint", "httpStatus", "errorCategory", "requestRef"],
    "OBSERVATION_ANONYMOUS_DENIAL_INVALID",
  );
  assert(
    denial.endpoint === "getLearnerProfile" &&
      denial.httpStatus === 401 &&
      denial.errorCategory === "unauthenticated" &&
      operation(denial.requestRef),
    "OBSERVATION_ANONYMOUS_DENIAL_INVALID",
  );
}

// `bindings` must be rebuilt from the sealed deployment inputs, never a caller's
// success flag. Provider/browser observations remain explicitly manual evidence.
export async function verifyScopedObservations({
  request,
  bundle,
  directory,
  bindings,
  now,
}) {
  const requestHash = bindObservationRequest(request, bindings, now);
  exact(
    bundle,
    [
      "schemaVersion",
      "kind",
      "requestHash",
      "actorRef",
      "browser",
      "provider",
      "freshProvider",
    ],
    "OBSERVATION_BUNDLE_FIELDS_INVALID",
  );
  sanitize(bundle);
  const dirStat = await fs.lstat(directory);
  assert(
    dirStat.isDirectory() &&
      !dirStat.isSymbolicLink() &&
      (dirStat.mode & 0o077) === 0,
    "OBSERVATION_PRIVATE_DIRECTORY_REQUIRED",
  );
  assert(
    bundle.schemaVersion === 1 &&
      bundle.kind === "feedcode-manual-successor-observations-v1" &&
      bundle.requestHash === requestHash &&
      bundle.actorRef === request.actorRef,
    "OBSERVATION_MANUAL_WITNESS_REQUIRED",
  );
  exact(bundle.browser, UI, "OBSERVATION_BROWSER_SET_INVALID");
  const refs = [
    bundle.provider,
    bundle.freshProvider,
    ...UI.map((n) => bundle.browser[n]),
  ];
  assert(
    new Set(refs.map((r) => r.file)).size === refs.length,
    "OBSERVATION_DUPLICATE_ARTIFACT",
  );
  const times = [],
    screenshots = new Set(),
    operations = new Set();
  for (const name of UI) {
    const value = await artifact(directory, bundle.browser[name], "json");
    exact(
      value,
      [
        "schemaVersion",
        "kind",
        "check",
        "requestHash",
        "nonce",
        "origin",
        "observedAt",
        "actorRef",
        "toolOperationRef",
        "route",
        "locale",
        "assertions",
        "screenshot",
        "requestEvidence",
      ],
      "OBSERVATION_BROWSER_FIELDS_INVALID",
    );
    observed(value, request, now);
    assert(
      !operations.has(value.toolOperationRef),
      "OBSERVATION_DUPLICATE_OPERATION",
    );
    operations.add(value.toolOperationRef);
    const wanted = request.ui[name];
    assert(
      value.schemaVersion === 1 &&
        value.kind === "feedcode-native-browser-observation-v1" &&
        value.check === name &&
        value.actorRef === request.actorRef &&
        operation(value.toolOperationRef) &&
        value.route === wanted.route &&
        value.locale === wanted.locale &&
        Array.isArray(value.assertions) &&
        value.assertions.length === wanted.assertions.length &&
        new Set(value.assertions.map((a) => a.id)).size ===
          wanted.assertions.length,
      "OBSERVATION_BROWSER_CONTEXT_INVALID",
    );
    for (const expected of wanted.assertions) {
      const actual = value.assertions.find((a) => a.id === expected.id);
      exact(
        actual,
        ["id", "kind", "count", "text"],
        "OBSERVATION_UI_STATE_UNRESOLVED",
      );
      assert(
        actual.kind === expected.kind &&
          Number.isSafeInteger(actual.count) &&
          actual.count >= 0 &&
          (expected.kind === "absent"
            ? actual.count === 0
            : actual.count > 0) &&
          (expected.kind === "text"
            ? actual.text === expected.text
            : actual.text === null),
        "OBSERVATION_UI_STATE_UNRESOLVED",
      );
    }
    if (["account", "profile", "progress"].includes(name)) {
      const e = value.requestEvidence;
      exact(
        e,
        [
          "endpoint",
          "httpStatus",
          "rpcEnvelope",
          "errorCategory",
          "requestRef",
        ],
        "OBSERVATION_AUTHENTICATED_READ_REQUIRED",
      );
      const endpoints = {
        account: ["getLearnerDashboard", "getLearnerProfile"],
        profile: ["getLearnerProfile"],
        progress: ["getLearnerDashboard", "getLearningProgress"],
      };
      assert(
        endpoints[name].includes(e.endpoint) &&
          e.httpStatus === 200 &&
          e.rpcEnvelope === "result" &&
          e.errorCategory === null &&
          operation(e.requestRef),
        "OBSERVATION_AUTHENTICATED_READ_REQUIRED",
      );
    } else
      assert(
        value.requestEvidence === null,
        "OBSERVATION_UNEXPECTED_REQUEST_EVIDENCE",
      );
    assert(
      !screenshots.has(value.screenshot.file) &&
        !refs.some((r) => r.file === value.screenshot.file),
      "OBSERVATION_DUPLICATE_ARTIFACT",
    );
    screenshots.add(value.screenshot.file);
    await artifact(directory, value.screenshot, "image");
    times.push(Date.parse(value.observedAt));
  }
  const initial = await artifact(directory, bundle.provider, "json"),
    fresh = await artifact(directory, bundle.freshProvider, "json");
  provider(initial, request, now);
  provider(fresh, request, now);
  assert(
    Date.parse(fresh.observedAt) >=
      Math.max(...times, Date.parse(initial.observedAt)) &&
      now - Date.parse(fresh.observedAt) <= 60000 &&
      fresh.operationRefs.every(
        (ref) => !initial.operationRefs.includes(ref),
      ) &&
      same(
        [...initial.catalog].sort((a, b) =>
          `${a.slug}/${a.locale}`.localeCompare(`${b.slug}/${b.locale}`),
        ),
        [...fresh.catalog].sort((a, b) =>
          `${a.slug}/${a.locale}`.localeCompare(`${b.slug}/${b.locale}`),
        ),
      ),
    "OBSERVATION_DEPLOYMENT_CHANGED_OR_READBACK_STALE",
  );
  const missing = request.requiredChecks.filter((c) => OPTIONAL.includes(c));
  return {
    schemaVersion: 1,
    kind: "feedcode-successor-scoped-observation-v1",
    project: "satsuniccode",
    revision: request.producer.revision,
    payloadHash: request.producer.payloadHash,
    scope: SCOPE,
    state: missing.length ? "DEPLOYED_PENDING_ACCEPTANCE" : "ACCEPTED_SCOPED",
    provenance: "MANUAL_OPERATOR_WITNESS_NOT_AUTONOMOUS_CI",
    requestHash,
    bundleHash: digest(bundle),
    deploymentJournalHash: request.deploymentJournalHash,
    hostingVersion: request.hostingVersion,
    functionPartitionHash: request.functionPartitionHash,
    actorRef: request.actorRef,
    executionRunId: bindings.intent.executionRunId,
    executionRunAttempt: bindings.intent.executionRunAttempt,
    observedChecks: CORE,
    unverifiedChecks: [
      ...OPTIONAL,
      "runnerIsolation",
      "RunSubmit",
      "fullProductReadiness",
    ],
    missingRequiredChecks: missing,
    runner: "NOT_VERIFIED_OUTSIDE_SCOPE",
    issuedAt: new Date(now).toISOString(),
    expiresAt: request.expiresAt,
  };
}
export async function signScopedObservations(
  args,
  { policy, context, signPort },
) {
  const record = await verifyScopedObservations(args);
  assert(
    record.state === "ACCEPTED_SCOPED",
    "OBSERVATION_REQUESTED_CHECKS_PENDING",
  );
  assert(
    context.revision === record.revision &&
      context.runId === args.bindings.intent.executionRunId &&
      context.runAttempt === args.bindings.intent.executionRunAttempt,
    "OBSERVATION_SIGNER_CONTEXT_MISMATCH",
  );
  const bytes = Buffer.from(canonical(record));
  return {
    record,
    envelope: await createKmsEnvelope(
      bytes,
      "successor-observation.json",
      policy,
      context,
      signPort,
    ),
  };
}
export function verifyScopedObservationSignature(
  record,
  envelope,
  policy,
  request,
  execution,
  now,
) {
  validateObservationRequest(request, now);
  exact(
    record,
    [
      "schemaVersion",
      "kind",
      "project",
      "revision",
      "payloadHash",
      "scope",
      "state",
      "provenance",
      "requestHash",
      "bundleHash",
      "deploymentJournalHash",
      "hostingVersion",
      "functionPartitionHash",
      "actorRef",
      "executionRunId",
      "executionRunAttempt",
      "observedChecks",
      "unverifiedChecks",
      "missingRequiredChecks",
      "runner",
      "issuedAt",
      "expiresAt",
    ],
    "OBSERVATION_RECORD_FIELDS_INVALID",
  );
  sanitize(record);
  const message = verifyKmsEnvelope(
    Buffer.from(canonical(record)),
    envelope,
    policy,
    request.producer.revision,
  );
  assert(
    message.subjectName === "successor-observation.json" &&
      message.runId === execution.runId &&
      message.runAttempt === execution.runAttempt &&
      record.executionRunId === execution.runId &&
      record.executionRunAttempt === execution.runAttempt &&
      record.kind === "feedcode-successor-scoped-observation-v1" &&
      record.schemaVersion === 1 &&
      record.requestHash === digest(request) &&
      record.project === "satsuniccode" &&
      record.revision === request.producer.revision &&
      record.payloadHash === request.producer.payloadHash &&
      record.deploymentJournalHash === request.deploymentJournalHash &&
      record.hostingVersion === request.hostingVersion &&
      record.functionPartitionHash === request.functionPartitionHash &&
      record.actorRef === request.actorRef &&
      record.provenance === "MANUAL_OPERATOR_WITNESS_NOT_AUTONOMOUS_CI" &&
      hash(record.bundleHash) &&
      iso(record.issuedAt) &&
      Date.parse(record.issuedAt) >= Date.parse(request.issuedAt) &&
      Date.parse(record.issuedAt) <= now &&
      same(record.missingRequiredChecks, []) &&
      !request.requiredChecks.some((c) => OPTIONAL.includes(c)) &&
      same(record.unverifiedChecks, [
        ...OPTIONAL,
        "runnerIsolation",
        "RunSubmit",
        "fullProductReadiness",
      ]) &&
      record.scope === SCOPE &&
      record.state === "ACCEPTED_SCOPED" &&
      record.expiresAt === request.expiresAt &&
      same(record.observedChecks, CORE) &&
      record.runner === "NOT_VERIFIED_OUTSIDE_SCOPE",
    "OBSERVATION_SIGNATURE_BINDING_INVALID",
  );
  return record;
}
