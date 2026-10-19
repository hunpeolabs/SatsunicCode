import fs from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { assert, canonical, sha256 } from "./core.mjs";
import { createKmsEnvelope, verifyKmsEnvelope } from "./kms.mjs";
import {
  publicDiscoveryPartition,
  verifyPublicDiscoveryPartition,
} from "./successor-contract.mjs";

const hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const digest = (v) => sha256(canonical(v));
// Vite also emits the existing public Builder source URL as a hashed asset.
// Keep this exception narrow; stable paths and arbitrary source files stay denied.
const immutable =
  /^hosting\/assets\/(?:[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(?:js|css)|AiBuilderRoadmap-[A-Za-z0-9_-]{8}\.tsx)$/;
function files(rows) {
  assert(
    Array.isArray(rows) && rows.length > 0 && rows.length <= 10000,
    "SUCCESSOR_ASSET_INVENTORY_REQUIRED",
  );
  const seen = new Set();
  for (const row of rows) {
    assert(
      row &&
        canonical(Object.keys(row).sort()) === canonical(["path", "sha256"]) &&
        /^hosting\/[A-Za-z0-9_./-]+$/.test(row.path) &&
        !row.path.split("/").some((p) => !p || p.startsWith(".")) &&
        row.path !== "hosting/discovery-shell.json" &&
        hash(row.sha256) &&
        !seen.has(row.path),
      "SUCCESSOR_ASSET_INVALID",
    );
    seen.add(row.path);
  }
  return structuredClone(rows).sort((a, b) => (a.path < b.path ? -1 : 1));
}

export function successorAssetUnion(previous, candidate) {
  const old = files(previous),
    next = files(candidate),
    union = new Map(old.map((f) => [f.path, f]));
  for (const f of next) {
    const existing = union.get(f.path);
    assert(
      existing ? existing.sha256 === f.sha256 : immutable.test(f.path),
      "SUCCESSOR_UNSAFE_ASSET_CHANGE",
    );
    union.set(f.path, f);
  }
  // Old stable paths must remain present; keep old immutable chunks for old HTML.
  assert(
    old.every(
      (f) => immutable.test(f.path) || next.some((n) => n.path === f.path),
    ),
    "SUCCESSOR_STABLE_ASSET_REMOVAL",
  );
  const result = files([...union.values()]);
  return {
    previous: old,
    candidate: next,
    files: result,
    previousDigest: digest(old),
    candidateDigest: digest(next),
    unionDigest: digest(result),
  };
}

// Eventarc filters are conjunctions; provider response order is not configuration.
// Preserve complete objects and multiplicity so real or newly introduced fields
// still participate in every comparison. Never mutate the provider response.
export function normalizeSuccessorFunctionRecord(record) {
  const normalized = structuredClone(record);
  if (
    normalized?.environment === "GEN_2" &&
    normalized.eventTrigger?.eventFilters !== undefined
  ) {
    assert(
      Array.isArray(normalized.eventTrigger.eventFilters),
      "SUCCESSOR_EVENT_FILTERS_INVALID",
    );
    normalized.eventTrigger.eventFilters.sort((a, b) => {
      const left = canonical(a),
        right = canonical(b);
      return left < right ? -1 : left > right ? 1 : 0;
    });
  }
  return normalized;
}

// Project only authenticated, fully collected records; do not treat these hashes
// as proof of acquisition. Preserve all nonvolatile config fields, including
// newly introduced fields. Source members are independently verified byte hashes.
export function projectSuccessorFunction(record, members, iam) {
  const gen1 =
    record?.status === "ACTIVE" &&
    record.environment !== "GEN_2" &&
    /^[1-9]\d*$/.test(String(record.versionId ?? ""));
  assert(
    record &&
      /^projects\/satsuniccode\/locations\/us-central1\/functions\/[A-Za-z][A-Za-z0-9_]{0,62}$/.test(
        record.name,
      ) &&
      (gen1 ||
        (record.state === "ACTIVE" &&
          record.environment === "GEN_2" &&
          record.buildConfig?.sourceProvenance?.resolvedStorageSource &&
          record.serviceConfig?.revision)) &&
      iam &&
      Array.isArray(iam.bindings),
    "SUCCESSOR_FUNCTION_SNAPSHOT_INVALID",
  );
  assert(
    Array.isArray(members) &&
      members.length > 0 &&
      members.length <= 100000 &&
      new Set(members.map((f) => f.path)).size === members.length &&
      members.every(
        (f) =>
          typeof f.path === "string" &&
          !f.path.startsWith("/") &&
          !/[\\\x00-\x1f]/.test(f.path) &&
          !f.path.split("/").some((p) => !p || p === "." || p === "..") &&
          hash(f.sha256),
      ),
    "SUCCESSOR_SOURCE_MEMBERS_INVALID",
  );
  const config = normalizeSuccessorFunctionRecord(record);
  // Only provider-assigned operation/build/source-location fields are excluded.
  delete config.updateTime;
  delete config.createTime;
  delete config.state;
  delete config.stateMessages;
  if (gen1) {
    delete config.status;
    delete config.versionId;
    delete config.buildId;
    delete config.buildName;
    delete config.sourceArchiveUrl;
    delete config.sourceUploadUrl;
  } else {
    delete config.buildConfig.build;
    delete config.buildConfig.source;
    delete config.buildConfig.sourceProvenance;
    delete config.serviceConfig.revision;
  }
  const permission = structuredClone(iam);
  delete permission.etag;
  return {
    id: record.name.split("/").at(-1),
    region: "us-central1",
    sourceHash: digest([...members].sort((a, b) => (a.path < b.path ? -1 : 1))),
    configHash: digest({ config, iam: permission }),
  };
}

export function validateSuccessorIntent(intent, expected, now) {
  assert(
    intent &&
      canonical(Object.keys(intent).sort()) ===
        canonical(
          [
            "schemaVersion",
            "project",
            "kind",
            "scope",
            "targets",
            "admissionHash",
            "baselineHash",
            "partitionHash",
            "retentionHash",
            "authorityHash",
            "payloadHash",
            "revision",
            "executionRunId",
            "executionRunAttempt",
            "previousHosting",
            "issuedAt",
            "expiresAt",
          ].sort(),
        ),
    "SUCCESSOR_INTENT_FIELDS_INVALID",
  );
  assert(
    intent?.schemaVersion === 1 &&
      intent.project === "satsuniccode" &&
      intent.kind === "reviewed-successor-intent-v1" &&
      intent.scope === "hosting-publicDiscovery-only" &&
      canonical(intent.targets) ===
        canonical(["hosting", "functions:publicDiscovery"]),
    "SUCCESSOR_INTENT_SCOPE_INVALID",
  );
  assert(
    Number.isSafeInteger(now) && canonical(intent) === canonical(expected),
    "SUCCESSOR_INTENT_BINDING_MISMATCH",
  );
  const issued = Date.parse(intent.issuedAt),
    expiry = Date.parse(intent.expiresAt);
  assert(
    issued <= now &&
      expiry > now &&
      expiry > issued &&
      expiry - issued <= 3600000 &&
      new Date(issued).toISOString() === intent.issuedAt &&
      new Date(expiry).toISOString() === intent.expiresAt,
    "SUCCESSOR_INTENT_EXPIRED",
  );
  for (const key of [
    "admissionHash",
    "baselineHash",
    "partitionHash",
    "retentionHash",
    "authorityHash",
    "payloadHash",
  ])
    assert(hash(intent[key]), "SUCCESSOR_INTENT_HASH_REQUIRED");
  assert(
    /^[a-f0-9]{40}$/.test(intent.revision) &&
      Number.isSafeInteger(intent.executionRunId) &&
      intent.executionRunId > 0 &&
      Number.isSafeInteger(intent.executionRunAttempt) &&
      intent.executionRunAttempt > 0 &&
      /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(intent.previousHosting),
    "SUCCESSOR_INTENT_CONTEXT_INVALID",
  );
  return intent;
}

export async function signSuccessorIntent(
  intent,
  expected,
  policy,
  context,
  signPort,
  now,
) {
  validateSuccessorIntent(intent, expected, now);
  assert(
    context.revision === intent.revision &&
      context.runId === intent.executionRunId &&
      context.runAttempt === intent.executionRunAttempt,
    "SUCCESSOR_EXECUTION_CONTEXT_MISMATCH",
  );
  return createKmsEnvelope(
    Buffer.from(canonical(intent)),
    "successor-intent.json",
    policy,
    context,
    signPort,
  );
}
export function verifySignedSuccessorIntent(
  intent,
  expected,
  envelope,
  policy,
  now,
) {
  validateSuccessorIntent(intent, expected, now);
  const verified = verifyKmsEnvelope(
    Buffer.from(canonical(intent)),
    envelope,
    policy,
    intent.revision,
  );
  assert(
    verified.subjectName === "successor-intent.json" &&
      verified.runId === intent.executionRunId &&
      verified.runAttempt === intent.executionRunAttempt,
    "SUCCESSOR_SIGNED_EXECUTION_MISMATCH",
  );
  return digest(intent);
}

async function syncDirectory(directory) {
  const handle = await fs.open(directory, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}
export async function createSuccessorJournal(directory, intentHash) {
  assert(hash(intentHash), "SUCCESSOR_JOURNAL_INTENT_REQUIRED");
  await fs.mkdir(directory, { mode: 0o700 });
  await syncDirectory(path.dirname(directory));
  await appendSuccessorJournal(directory, { state: "PREPARED", intentHash });
}
export async function readSuccessorJournal(directory) {
  const stat = await fs.lstat(directory);
  assert(
    stat.isDirectory() && !stat.isSymbolicLink(),
    "SUCCESSOR_JOURNAL_DIRECTORY_INVALID",
  );
  const names = (await fs.readdir(directory))
    .filter((n) => n !== ".lock")
    .sort();
  const records = [];
  let prior = null;
  for (let i = 0; i < names.length; i++) {
    assert(
      names[i] === `${String(i).padStart(6, "0")}.json`,
      "SUCCESSOR_JOURNAL_SEQUENCE_INVALID",
    );
    const handle = await fs.open(
      path.join(directory, names[i]),
      constants.O_RDONLY | constants.O_NOFOLLOW,
    );
    let record;
    try {
      assert(
        (await handle.stat()).size <= 65536,
        "SUCCESSOR_JOURNAL_RECORD_TOO_LARGE",
      );
      record = JSON.parse(await handle.readFile("utf8"));
    } finally {
      await handle.close();
    }
    assert(
      record.sequence === i &&
        record.previousHash === prior &&
        hash(record.intentHash) &&
        (!i || record.intentHash === records[0].intentHash),
      "SUCCESSOR_JOURNAL_CHAIN_INVALID",
    );
    records.push(record);
    prior = digest(record);
  }
  return records;
}
export async function appendSuccessorJournal(directory, event) {
  const rows = await readSuccessorJournal(directory),
    previous = rows.at(-1);
  const record = {
    ...event,
    sequence: rows.length,
    previousHash: previous ? digest(previous) : null,
    recordedAt: new Date().toISOString(),
  };
  const file = path.join(
    directory,
    `${String(rows.length).padStart(6, "0")}.json`,
  );
  const handle = await fs.open(
    file,
    constants.O_WRONLY |
      constants.O_CREAT |
      constants.O_EXCL |
      constants.O_NOFOLLOW,
    0o600,
  );
  try {
    await handle.writeFile(canonical(record) + "\n");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await syncDirectory(directory);
  return record;
}

// Ports must perform exact scoped operations. This executor is not wired to a
// provider until acquisition, rollback material and acceptance adapters qualify.
// Any thrown mutation/readback outcome remains UNKNOWN; no automatic retry.
export async function executeSuccessor({
  intent,
  expected,
  envelope,
  policy,
  baseline,
  candidate,
  retention,
  directory,
  ports,
  now = Date.now,
}) {
  const intentHash = verifySignedSuccessorIntent(
    intent,
    expected,
    envelope,
    policy,
    now(),
  );
  const partition = publicDiscoveryPartition(baseline, candidate, [
    "publicDiscovery",
  ]);
  assert(
    intent.baselineHash === digest(baseline) &&
      intent.partitionHash === digest(partition) &&
      intent.retentionHash === digest(retention),
    "SUCCESSOR_EXECUTOR_INPUT_DRIFT",
  );
  assert(
    canonical(retention) ===
      canonical(successorAssetUnion(retention.previous, retention.candidate)),
    "SUCCESSOR_RETENTION_DRIFT",
  );
  const lock = path.join(directory, ".lock");
  await fs.mkdir(lock);
  const append = (event) =>
    appendSuccessorJournal(directory, { ...event, intentHash });
  try {
    const journal = await readSuccessorJournal(directory);
    assert(
      journal.length === 1 &&
        journal[0].state === "PREPARED" &&
        journal[0].intentHash === intentHash,
      "SUCCESSOR_ALREADY_STARTED_RECONCILE_REQUIRED",
    );
    await ports.verifyBaseline({
      baseline,
      previousHosting: intent.previousHosting,
      retention,
    });
    async function mutate(target, operation, verify) {
      verifySignedSuccessorIntent(intent, expected, envelope, policy, now());
      await append({ state: "DEPLOYING", target, phase: "forward" });
      try {
        const result = await operation();
        assert(
          typeof result?.operationId === "string" &&
            /^[A-Za-z0-9_./:-]{1,500}$/.test(result.operationId),
          "SUCCESSOR_OPERATION_ID_REQUIRED",
        );
        await append({
          state: "DEPLOYING",
          phase: "forward",
          target,
          operationId: result.operationId,
        });
        await verify(result);
        await append({
          state: "STEP_VERIFIED",
          phase: "forward",
          target,
          operationId: result.operationId,
        });
      } catch {
        await append({ state: "UNKNOWN", target, phase: "forward" });
        throw Error("SUCCESSOR_UNKNOWN_RECONCILE_REQUIRED");
      }
    }
    await mutate(
      "hosting",
      () => ports.deployHostingUnion(retention),
      async (op) => {
        await ports.verifyHostingUnion(retention, op);
        await ports.verifyBaseline({
          baseline,
          previousHosting: null,
          retention,
        });
      },
    );
    await mutate(
      "functions:publicDiscovery",
      () => ports.deployPublicDiscovery(),
      async (op) => {
        const actual = await ports.readFunctions(op);
        verifyPublicDiscoveryPartition(
          baseline,
          candidate,
          ["publicDiscovery"],
          actual,
        );
        await ports.verifyHostingUnion(retention);
      },
    );
    await append({ state: "DEPLOYED_PENDING_ACCEPTANCE" });
    return { state: "DEPLOYED_PENDING_ACCEPTANCE", intentHash };
  } finally {
    await fs.rmdir(lock);
    await syncDirectory(directory);
  }
}

// Reconciliation only observes an existing operation. It never resumes writes.
export async function reconcileSuccessor(directory, intentHash, observe) {
  const journal = await readSuccessorJournal(directory),
    last = journal.at(-1);
  assert(
    last?.intentHash === intentHash &&
      ["UNKNOWN", "DEPLOYING", "ROLLBACK_INTENT"].includes(last.state) &&
      ["forward", "rollback-discovery", "rollback-hosting"].includes(
        last.phase,
      ),
    "SUCCESSOR_RECONCILIATION_NOT_REQUIRED",
  );
  const operation = [...journal]
    .reverse()
    .find(
      (r) =>
        r.target === last.target && r.phase === last.phase && r.operationId,
    );
  assert(
    operation,
    "SUCCESSOR_OPERATION_ID_UNKNOWN_MANUAL_RECONCILIATION_REQUIRED",
  );
  const result = await observe(operation.operationId);
  assert(
    result?.operationId === operation.operationId &&
      ["SUCCEEDED", "FAILED", "PENDING"].includes(result.state),
    "SUCCESSOR_RECONCILIATION_INVALID",
  );
  return {
    state: result.state,
    operationId: operation.operationId,
    mutation: "NOT_RUN",
    acceptance: "NOT_VERIFIED",
  };
}

export async function rollbackSuccessor({
  directory,
  intent,
  expected,
  envelope,
  policy,
  ports,
  now = Date.now,
}) {
  const intentHash = verifySignedSuccessorIntent(
    intent,
    expected,
    envelope,
    policy,
    now(),
  );
  const lock = path.join(directory, ".lock");
  await fs.mkdir(lock);
  try {
    const journal = await readSuccessorJournal(directory);
    assert(
      ["DEPLOYED_PENDING_ACCEPTANCE", "STEP_VERIFIED"].includes(
        journal.at(-1)?.state,
      ) &&
        journal[0]?.intentHash === intentHash &&
        !journal.some(
          (r) =>
            ["UNKNOWN", "DEPLOYING"].includes(r.state) &&
            !journal.some(
              (later) =>
                later.sequence > r.sequence &&
                later.target === r.target &&
                later.state === "STEP_VERIFIED",
            ),
        ),
      "SUCCESSOR_ROLLBACK_RECONCILE_FIRST",
    );
    // Explicit caller authorization/verified prior material remains mandatory.
    await ports.verifyRollbackAuthority();
    const append = (event) =>
      appendSuccessorJournal(directory, { ...event, intentHash });
    let active = {
      target: "functions:publicDiscovery",
      phase: "rollback-discovery",
    };
    await append({ state: "ROLLBACK_INTENT", ...active });
    try {
      verifySignedSuccessorIntent(intent, expected, envelope, policy, now());
      const restored = await ports.restorePriorDiscovery({
        baselineHash: intent.baselineHash,
      });
      assert(
        typeof restored?.operationId === "string" &&
          /^[A-Za-z0-9_./:-]{1,500}$/.test(restored.operationId),
        "SUCCESSOR_ROLLBACK_OPERATION_REQUIRED",
      );
      active = { ...active, operationId: restored.operationId };
      await append({ state: "ROLLBACK_INTENT", ...active });
      await ports.verifyPriorServerAndShell();
      await ports.verifyOldAssets();
      await append({ state: "ROLLBACK_SERVER_VERIFIED" });
      verifySignedSuccessorIntent(intent, expected, envelope, policy, now());
      active = { target: "hosting", phase: "rollback-hosting" };
      await append({ state: "ROLLBACK_INTENT", ...active });
      const hosting = await ports.restorePriorHosting(intent.previousHosting);
      assert(
        typeof hosting?.operationId === "string" &&
          /^[A-Za-z0-9_./:-]{1,500}$/.test(hosting.operationId),
        "SUCCESSOR_ROLLBACK_OPERATION_REQUIRED",
      );
      active = { ...active, operationId: hosting.operationId };
      await append({ state: "ROLLBACK_INTENT", ...active });
      await ports.verifyPriorHosting();
      await append({ state: "ROLLED_BACK" });
    } catch {
      await append({ state: "UNKNOWN", ...active });
      throw Error("SUCCESSOR_ROLLBACK_UNKNOWN");
    }
  } finally {
    await fs.rmdir(lock);
    await syncDirectory(directory);
  }
}
