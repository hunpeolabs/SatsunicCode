// Retained GitHub artifact WAL, not WORM storage or a distributed lock.
// Upload is an ordinary pinned workflow action between CLI/process phases.
// Never extracts Actions runtime tokens or calls upload-action internals.
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { constants } from "node:fs";
import { assert, canonical, sha256, inventory } from "./core.mjs";
import { verifySignedSuccessorIntent } from "./successor-lifecycle.mjs";
import { extractSuccessorArchive } from "./successor-bundle.mjs";
import {
  validateUploadGroup,
  executeUploadGroup,
} from "./successor-upload-group.mjs";
import { successorWorkflowContext } from "./successor-rollout.mjs";
const digest = (v) => sha256(canonical(v)),
  same = (a, b) => canonical(a) === canonical(b),
  hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const handles = new WeakMap(),
  MAX = 32,
  MAX_ARCHIVE = 2 * 1024 * 1024,
  MAX_FILES = 1536 * 1024;
const files = ["checkpoint.json", "intent.json", "intent.signature.json"];
const exact = (v, keys, code) =>
  assert(
    v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      same(Object.keys(v).sort(), [...keys].sort()),
    code,
  );
const ref = (v) =>
  v === null ||
  (typeof v === "string" &&
    /^(?:sites\/satsuniccode\/|projects\/satsuniccode\/|hosting-files\/|function-source\/)[A-Za-z0-9_./:-]{1,450}$/.test(
      v,
    ) &&
    !v.includes("://"));
function requestTarget(request) {
  const u = new URL(request.url),
    p = u.pathname,
    m = request.method,
    b = request.body;
  const host = "sites/satsuniccode",
    fn =
      "projects/satsuniccode/locations/us-central1/functions/publicDiscovery";
  if (
    u.hostname === "firebasehosting.googleapis.com" &&
    request.authenticated
  ) {
    if (m === "POST" && p === `/v1beta1/${host}/versions` && !u.search) {
      exact(b, ["config"], "SUCCESSOR_CHECKPOINT_TARGET_DENIED");
      return "hosting";
    }
    if (
      m === "POST" &&
      /^\/v1beta1\/sites\/satsuniccode\/versions\/[a-z0-9]+:populateFiles$/.test(
        p,
      ) &&
      !u.search
    ) {
      exact(b, ["files"], "SUCCESSOR_CHECKPOINT_TARGET_DENIED");
      return "hosting";
    }
    if (
      m === "PATCH" &&
      /^\/v1beta1\/sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(p) &&
      u.search === "?updateMask=status" &&
      same(b, { status: "FINALIZED" })
    )
      return "hosting";
    if (
      m === "POST" &&
      p === `/v1beta1/${host}/releases` &&
      [...u.searchParams.keys()].length === 1 &&
      /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(
        u.searchParams.get("versionName") ?? "",
      ) &&
      same(b, {})
    )
      return "hosting";
  }
  if (
    u.hostname === "upload-firebasehosting.googleapis.com" &&
    request.authenticated &&
    m === "POST" &&
    !u.search &&
    /^\/upload\/sites\/satsuniccode\/versions\/[a-z0-9]+\/files\/[a-f0-9]{64}$/.test(
      p,
    ) &&
    Buffer.isBuffer(b) &&
    sha256(b) === p.split("/").at(-1)
  )
    return "hosting";
  if (u.hostname === "cloudfunctions.googleapis.com" && request.authenticated) {
    if (
      m === "POST" &&
      p ===
        "/v2/projects/satsuniccode/locations/us-central1/functions:generateUploadUrl" &&
      !u.search &&
      same(b, {})
    )
      return "functions:publicDiscovery";
    if (
      m === "PATCH" &&
      p === `/v2/${fn}` &&
      u.search === "?updateMask=buildConfig.source"
    ) {
      exact(b, ["name", "buildConfig"], "SUCCESSOR_CHECKPOINT_TARGET_DENIED");
      exact(b.buildConfig, ["source"], "SUCCESSOR_CHECKPOINT_TARGET_DENIED");
      exact(
        b.buildConfig.source,
        ["storageSource"],
        "SUCCESSOR_CHECKPOINT_TARGET_DENIED",
      );
      const src = b.buildConfig.source.storageSource;
      exact(
        src,
        ["bucket", "object", "generation"],
        "SUCCESSOR_CHECKPOINT_TARGET_DENIED",
      );
      assert(
        b.name === fn &&
          typeof src.bucket === "string" &&
          typeof src.object === "string" &&
          /^[1-9]\d*$/.test(src.generation),
        "SUCCESSOR_CHECKPOINT_TARGET_DENIED",
      );
      return "functions:publicDiscovery";
    }
  }
  if (
    u.hostname === "storage.googleapis.com" &&
    !request.authenticated &&
    m === "PUT" &&
    Buffer.isBuffer(b) &&
    request.contentType === "application/zip"
  )
    return "functions:publicDiscovery";
  throw Error("SUCCESSOR_CHECKPOINT_TARGET_DENIED");
}
export function checkpointRequestHash(request) {
  exact(
    request,
    ["url", "method", "body", "authenticated", "contentType"],
    "SUCCESSOR_CHECKPOINT_REQUEST_FIELDS",
  );
  const u = new URL(request.url);
  assert(
    u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      !u.hash &&
      ["POST", "PATCH", "PUT"].includes(request.method) &&
      typeof request.authenticated === "boolean" &&
      [
        "application/json",
        "application/zip",
        "application/octet-stream",
      ].includes(request.contentType),
    "SUCCESSOR_CHECKPOINT_REQUEST_INVALID",
  );
  requestTarget(request);
  return digest({
    urlHash: sha256(request.url),
    method: request.method,
    bodyHash: Buffer.isBuffer(request.body)
      ? sha256(request.body)
      : digest(request.body),
    authenticated: request.authenticated,
    contentType: request.contentType,
  });
}
function logicalPrefixes(records, intent) {
  assert(
    Array.isArray(records) &&
      records.length > 0 &&
      records.length <= 64 &&
      records[0].state === "PREPARED",
    "SUCCESSOR_CHECKPOINT_LOGICAL_JOURNAL_REQUIRED",
  );
  const prefixes = new Map();
  for (const [i, r] of records.entries()) {
    assert(
      r &&
        Object.keys(r).every((k) =>
          [
            "state",
            "intentHash",
            "sequence",
            "previousHash",
            "recordedAt",
            "target",
            "phase",
            "operationId",
          ].includes(k),
        ) &&
        r.sequence === i &&
        r.previousHash === (i ? digest(records[i - 1]) : null) &&
        r.intentHash === digest(intent) &&
        [
          "PREPARED",
          "DEPLOYING",
          "STEP_VERIFIED",
          "DEPLOYED_PENDING_ACCEPTANCE",
          "ROLLBACK_INTENT",
          "ROLLBACK_SERVER_VERIFIED",
          "ROLLED_BACK",
          "UNKNOWN",
        ].includes(r.state) &&
        typeof r.recordedAt === "string" &&
        Number.isFinite(Date.parse(r.recordedAt)) &&
        new Date(r.recordedAt).toISOString() === r.recordedAt &&
        Date.parse(r.recordedAt) >=
          Date.parse(i ? records[i - 1].recordedAt : intent.issuedAt) &&
        (!r.target ||
          ["hosting", "functions:publicDiscovery"].includes(r.target)) &&
        (!r.phase ||
          ["forward", "rollback-discovery", "rollback-hosting"].includes(
            r.phase,
          )) &&
        (!r.operationId || ref(r.operationId)),
      "SUCCESSOR_CHECKPOINT_LOGICAL_JOURNAL_INVALID",
    );
    prefixes.set(digest(records.slice(0, i + 1)), Date.parse(r.recordedAt));
  }
  return prefixes;
}
export function validateCheckpoint(snapshot, intent) {
  exact(
    snapshot,
    [
      "schemaVersion",
      "kind",
      "intentHash",
      "revision",
      "payloadHash",
      "runId",
      "runAttempt",
      "records",
      "logicalJournal",
    ],
    "SUCCESSOR_CHECKPOINT_FIELDS_INVALID",
  );
  assert(
    snapshot.schemaVersion === 1 &&
      snapshot.kind === "feedcode-successor-checkpoint-v1" &&
      snapshot.intentHash === digest(intent) &&
      snapshot.revision === intent.revision &&
      snapshot.payloadHash === intent.payloadHash &&
      snapshot.runId === intent.executionRunId &&
      snapshot.runAttempt === intent.executionRunAttempt &&
      Array.isArray(snapshot.records) &&
      snapshot.records.length > 0 &&
      snapshot.records.length <= MAX,
    "SUCCESSOR_CHECKPOINT_BINDING_INVALID",
  );
  const logical = logicalPrefixes(snapshot.logicalJournal, intent);
  for (const [i, r] of snapshot.records.entries()) {
    exact(
      r,
      [
        "ordinal",
        "previousHash",
        "phase",
        "target",
        "state",
        "requestHash",
        "selector",
        "operationId",
        "resourceId",
        "responseHash",
        "logicalJournalHash",
        "recordedAt",
        "group",
      ],
      "SUCCESSOR_CHECKPOINT_RECORD_FIELDS",
    );
    const previous = snapshot.records[i - 1],
      state = r.state;
    const expectedStates =
      !previous || ["VERIFIED", "GROUP_VERIFIED"].includes(previous.state)
        ? ["ARMED", "GROUP_ARMED"]
        : previous.state === "ARMED"
          ? ["RETURNED"]
          : previous.state === "RETURNED"
            ? ["VERIFIED"]
            : previous.state === "GROUP_ARMED"
              ? ["GROUP_VERIFIED"]
              : [];
    assert(
      expectedStates.includes(state),
      "SUCCESSOR_CHECKPOINT_TRANSITION_INVALID",
    );
    assert(
      r.ordinal === i &&
        r.previousHash === (previous ? digest(previous) : null) &&
        ["forward", "rollback-discovery", "rollback-hosting"].includes(
          r.phase,
        ) &&
        ["hosting", "functions:publicDiscovery"].includes(r.target) &&
        hash(r.requestHash) &&
        logical.has(r.logicalJournalHash) &&
        logical.get(r.logicalJournalHash) <= Date.parse(r.recordedAt) &&
        ref(r.selector) &&
        ref(r.resourceId) &&
        (r.operationId === null ||
          (r.target === "functions:publicDiscovery" &&
            /^projects\/satsuniccode\/locations\/us-central1\/operations\/[A-Za-z0-9_-]+$/.test(
              r.operationId,
            ))) &&
        typeof r.recordedAt === "string" &&
        Number.isFinite(Date.parse(r.recordedAt)) &&
        new Date(r.recordedAt).toISOString() === r.recordedAt &&
        Date.parse(r.recordedAt) >=
          Date.parse(previous?.recordedAt ?? intent.issuedAt) &&
        Date.parse(r.recordedAt) <
          Date.parse(intent.issuedAt) + 30 * 86400000 &&
        (!["ARMED", "GROUP_ARMED"].includes(state) ||
          Date.parse(r.recordedAt) < Date.parse(intent.expiresAt)),
      "SUCCESSOR_CHECKPOINT_CHAIN_INVALID",
    );
    if (r.phase !== "forward")
      assert(
        r.target ===
          (r.phase === "rollback-discovery"
            ? "functions:publicDiscovery"
            : "hosting"),
        "SUCCESSOR_CHECKPOINT_PHASE_TARGET_INVALID",
      );
    if (state.startsWith("GROUP_")) {
      validateUploadGroup(r.group, intent);
      assert(
        r.phase === "forward" &&
          r.target === "hosting" &&
          r.selector === r.group.version &&
          r.operationId === null &&
          r.resourceId === null &&
          r.requestHash === digest(r.group),
        "SUCCESSOR_CHECKPOINT_GROUP_BINDING_INVALID",
      );
    } else assert(r.group === null, "SUCCESSOR_CHECKPOINT_UNEXPECTED_GROUP");
    if (["ARMED", "GROUP_ARMED"].includes(state)) {
      assert(
        r.operationId === null &&
          r.resourceId === null &&
          r.responseHash === null,
        "SUCCESSOR_CHECKPOINT_ARM_INVALID",
      );
      if (previous) {
        const phaseOrder = {
          forward: 0,
          "rollback-discovery": 1,
          "rollback-hosting": 2,
        };
        assert(
          phaseOrder[r.phase] >= phaseOrder[previous.phase] &&
            !(
              r.phase === previous.phase &&
              r.phase === "forward" &&
              previous.target === "functions:publicDiscovery" &&
              r.target === "hosting"
            ),
          "SUCCESSOR_CHECKPOINT_TARGET_ORDER_INVALID",
        );
      }
    } else {
      assert(
        previous &&
          r.phase === previous.phase &&
          r.target === previous.target &&
          r.requestHash === previous.requestHash &&
          r.selector === previous.selector &&
          hash(r.responseHash) &&
          (r.operationId !== null ||
            r.resourceId !== null ||
            r.selector !== null),
        "SUCCESSOR_CHECKPOINT_RESPONSE_BINDING_INVALID",
      );
      if (["VERIFIED", "GROUP_VERIFIED"].includes(state))
        assert(
          r.operationId === previous.operationId &&
            r.resourceId === previous.resourceId,
          "SUCCESSOR_CHECKPOINT_OPERATION_CHANGED",
        );
    }
  }
  return snapshot;
}
export function nextCheckpoint(
  previous,
  intent,
  event,
  logicalJournal = previous?.logicalJournal,
) {
  const records = previous
    ? (validateCheckpoint(previous, intent), structuredClone(previous.records))
    : [];
  records.push({
    group: null,
    resourceId: null,
    ...event,
    ordinal: records.length,
    previousHash: records.length ? digest(records.at(-1)) : null,
  });
  return validateCheckpoint(
    {
      schemaVersion: 1,
      kind: "feedcode-successor-checkpoint-v1",
      intentHash: digest(intent),
      revision: intent.revision,
      payloadHash: intent.payloadHash,
      runId: intent.executionRunId,
      runAttempt: intent.executionRunAttempt,
      records,
      logicalJournal: structuredClone(logicalJournal),
    },
    intent,
  );
}
export function checkpointName(snapshot) {
  return `successor-wal-${snapshot.runId}-${snapshot.runAttempt}-${snapshot.intentHash.slice(0, 12)}-${snapshot.records.length - 1}-${digest(snapshot).slice(0, 12)}`;
}
export function checkpointCapacity(providerRequests) {
  assert(
    Number.isSafeInteger(providerRequests) &&
      providerRequests > 0 &&
      providerRequests * 3 <= MAX,
    "SUCCESSOR_CHECKPOINT_CAPACITY_EXCEEDED",
  );
  return {
    checkpoints: providerRequests * 3,
    maxCheckpoints: MAX,
    maxArchiveBytes: MAX_ARCHIVE,
    retentionDays: 30,
  };
}
export async function stageCheckpoint(
  directory,
  snapshot,
  { intent, envelope, expected, policy },
  now,
) {
  validateCheckpoint(snapshot, intent);
  const armed = ["ARMED", "GROUP_ARMED"].includes(
    snapshot.records.at(-1).state,
  );
  verifySignedSuccessorIntent(
    intent,
    expected,
    envelope,
    policy,
    armed ? now : Date.parse(intent.issuedAt),
  );
  assert(
    snapshot.records.every((r) => Date.parse(r.recordedAt) <= now),
    "SUCCESSOR_CHECKPOINT_FUTURE_RECORD",
  );
  const values = [snapshot, intent, envelope],
    bytes = values.map((v) => Buffer.from(canonical(v) + "\n"));
  assert(
    bytes.reduce((n, b) => n + b.length, 0) <= MAX_FILES,
    "SUCCESSOR_CHECKPOINT_FILE_SIZE_LIMIT",
  );
  await fs.mkdir(directory, { mode: 0o700 });
  try {
    for (let i = 0; i < files.length; i++)
      await fs.writeFile(path.join(directory, files[i]), bytes[i], {
        flag: "wx",
        mode: 0o600,
      });
    return {
      name: checkpointName(snapshot),
      checkpointHash: digest(snapshot),
      files: Object.fromEntries(files.map((f, i) => [f, sha256(bytes[i])])),
      maxArchiveBytes: MAX_ARCHIVE,
      retentionDays: 30,
      overwrite: false,
    };
  } catch (error) {
    await fs.rm(directory, { recursive: true, force: true });
    throw error;
  }
}
function trustedRun(run, snapshot, current) {
  assert(
    run.id === snapshot.runId &&
      run.run_attempt === snapshot.runAttempt &&
      run.head_sha === snapshot.revision &&
      run.head_branch === "main" &&
      run.event === "workflow_dispatch" &&
      run.path === ".github/workflows/release.yml" &&
      run.repository?.id === 1403508327 &&
      run.repository?.private === true &&
      run.repository?.full_name === "phamhungptithcm/SatsunicCode" &&
      (current
        ? run.status === "in_progress"
        : ["in_progress", "completed"].includes(run.status)),
    "SUCCESSOR_CHECKPOINT_PRODUCER_INVALID",
  );
}
export async function confirmCheckpoint({
  snapshot,
  bindings,
  artifactId,
  archiveDigest,
  reader,
  now,
  current = true,
}) {
  const { intent, expected, envelope, policy } = bindings;
  // Recovery validates the original signature inside its original time window;
  // it never converts old authority into permission for current writes.
  verifySignedSuccessorIntent(
    intent,
    expected,
    envelope,
    policy,
    current && ["ARMED", "GROUP_ARMED"].includes(snapshot.records.at(-1)?.state)
      ? now
      : Date.parse(intent.issuedAt),
  );
  validateCheckpoint(snapshot, intent);
  assert(
    Number.isSafeInteger(artifactId) &&
      artifactId > 0 &&
      typeof archiveDigest === "string" &&
      /^sha256:[a-f0-9]{64}$/.test(archiveDigest),
    "SUCCESSOR_CHECKPOINT_ARTIFACT_REFERENCE_INVALID",
  );
  const endpoint = `/actions/runs/${snapshot.runId}/attempts/${snapshot.runAttempt}`;
  const run = await reader.json(endpoint);
  trustedRun(run, snapshot, current);
  if (current)
    trustedRun(
      await reader.json(`/actions/runs/${snapshot.runId}`),
      snapshot,
      true,
    );
  const metadata = await reader.json(`/actions/artifacts/${artifactId}`);
  assert(
    metadata.id === artifactId &&
      metadata.name === checkpointName(snapshot) &&
      metadata.digest === archiveDigest &&
      metadata.expired === false &&
      Number.isSafeInteger(metadata.size_in_bytes) &&
      metadata.size_in_bytes > 0 &&
      metadata.size_in_bytes <= MAX_ARCHIVE &&
      metadata.workflow_run?.id === snapshot.runId &&
      metadata.workflow_run?.head_sha === snapshot.revision &&
      metadata.workflow_run?.head_branch === "main" &&
      metadata.workflow_run?.repository_id === 1403508327 &&
      Date.parse(metadata.created_at) >=
        Math.floor(Date.parse(snapshot.records.at(-1).recordedAt) / 1000) *
          1000 &&
      Date.parse(metadata.created_at) <= now &&
      Date.parse(metadata.expires_at) > now &&
      Date.parse(metadata.expires_at) - Date.parse(metadata.created_at) <=
        30 * 86400000 + 60000,
    "SUCCESSOR_CHECKPOINT_ARTIFACT_METADATA_INVALID",
  );
  const zip = await reader.archive(artifactId, MAX_ARCHIVE);
  assert(
    Buffer.isBuffer(zip) &&
      zip.length <= MAX_ARCHIVE &&
      `sha256:${sha256(zip)}` === archiveDigest,
    "SUCCESSOR_CHECKPOINT_ARCHIVE_DRIFT",
  );
  const temp = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-checkpoint-"),
  );
  try {
    const dir = path.join(temp, "checkpoint");
    await extractSuccessorArchive(zip, sha256(zip), dir, "checkpoint");
    const rows = await inventory(dir);
    assert(
      same(
        rows.map((r) => r.path),
        files,
      ) && rows.length === 3,
      "SUCCESSOR_CHECKPOINT_ARCHIVE_MEMBERS_INVALID",
    );
    const values = [snapshot, intent, envelope];
    let total = 0;
    for (let i = 0; i < files.length; i++) {
      const file = path.join(dir, files[i]),
        handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
      let b;
      try {
        const stat = await handle.stat();
        assert(
          stat.isFile() && stat.size <= MAX_FILES,
          "SUCCESSOR_CHECKPOINT_FILE_SIZE_LIMIT",
        );
        b = await handle.readFile();
      } finally {
        await handle.close();
      }
      total += b.length;
      assert(
        total <= MAX_FILES &&
          b.equals(Buffer.from(canonical(values[i]) + "\n")),
        "SUCCESSOR_CHECKPOINT_CONTENT_DRIFT",
      );
      await fs.chmod(file, 0o600);
    }
    // Metadata may expire/delete/change while bytes are being downloaded.
    assert(
      same(await reader.json(`/actions/artifacts/${artifactId}`), metadata),
      "SUCCESSOR_CHECKPOINT_METADATA_CHANGED",
    );
    if (current)
      trustedRun(
        await reader.json(`/actions/runs/${snapshot.runId}`),
        snapshot,
        true,
      );
    const handle = Object.freeze({});
    handles.set(handle, {
      snapshot: structuredClone(snapshot),
      artifactId,
      archiveDigest,
      confirmedAt: now,
      current,
    });
    return handle;
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}
export async function dispatchCheckpoint({
  handle,
  bindings,
  request,
  http,
  verifyBaseline,
  claimDirectory,
  env = process.env,
  clock = Date.now,
}) {
  const now = clock();
  request = {
    ...request,
    body: Buffer.isBuffer(request.body)
      ? Buffer.from(request.body)
      : structuredClone(request.body),
  };
  const confirmed = handles.get(handle);
  assert(confirmed?.current, "SUCCESSOR_CONFIRMED_CHECKPOINT_REQUIRED");
  const { intent, expected, envelope, policy } = bindings;
  verifySignedSuccessorIntent(intent, expected, envelope, policy, now);
  const execution = successorWorkflowContext(env),
    snapshot = confirmed.snapshot,
    last = snapshot.records.at(-1);
  assert(
    Number(execution.runId) === snapshot.runId &&
      Number(execution.runAttempt) === snapshot.runAttempt &&
      execution.revision === snapshot.revision &&
      snapshot.intentHash === digest(intent) &&
      last.state === "ARMED" &&
      now >= confirmed.confirmedAt &&
      now - confirmed.confirmedAt <= 60000 &&
      last.requestHash === checkpointRequestHash(request) &&
      last.target === requestTarget(request),
    "SUCCESSOR_CHECKPOINT_DISPATCH_MISMATCH",
  );
  const stat = await fs.lstat(claimDirectory);
  assert(
    stat.isDirectory() && !stat.isSymbolicLink() && (stat.mode & 0o077) === 0,
    "SUCCESSOR_CHECKPOINT_PRIVATE_CLAIM_REQUIRED",
  );
  // A consumed handle and create-only local claim prevent accidental double
  // invocation. Cross-run serialization still belongs to reviewed workflow config.
  const claim = path.join(claimDirectory, `${digest(snapshot)}.claimed`);
  await fs.writeFile(
    claim,
    canonical({
      artifactId: confirmed.artifactId,
      checkpointHash: digest(snapshot),
    }) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  handles.delete(handle);
  await verifyBaseline();
  verifySignedSuccessorIntent(intent, expected, envelope, policy, clock());
  assert(
    last.requestHash === checkpointRequestHash(request),
    "SUCCESSOR_CHECKPOINT_REQUEST_CHANGED",
  );
  // Exactly one invocation. An exception is MAY_HAVE_EXECUTED; never retry here.
  try {
    return await http(request.url, {
      method: request.method,
      body: request.body,
      authenticated: request.authenticated,
      contentType: request.contentType,
    });
  } catch {
    throw Error("SUCCESSOR_CHECKPOINT_MAY_HAVE_EXECUTED");
  }
}
export async function dispatchCheckpointUploadGroup({
  handle,
  bindings,
  objects,
  http,
  verifyBaseline,
  claimDirectory,
  env = process.env,
  clock = Date.now,
}) {
  const confirmed = handles.get(handle);
  assert(confirmed?.current, "SUCCESSOR_CONFIRMED_CHECKPOINT_REQUIRED");
  const { intent, expected, envelope, policy } = bindings,
    snapshot = confirmed.snapshot,
    last = snapshot.records.at(-1),
    now = clock(),
    execution = successorWorkflowContext(env);
  const guard = () =>
    verifySignedSuccessorIntent(intent, expected, envelope, policy, clock());
  guard();
  assert(
    Number(execution.runId) === snapshot.runId &&
      Number(execution.runAttempt) === snapshot.runAttempt &&
      execution.revision === snapshot.revision &&
      snapshot.intentHash === digest(intent) &&
      last.state === "GROUP_ARMED" &&
      now >= confirmed.confirmedAt &&
      now - confirmed.confirmedAt <= 60000,
    "SUCCESSOR_CHECKPOINT_DISPATCH_MISMATCH",
  );
  validateUploadGroup(last.group, intent);
  const stat = await fs.lstat(claimDirectory);
  assert(
    stat.isDirectory() && !stat.isSymbolicLink() && (stat.mode & 0o077) === 0,
    "SUCCESSOR_CHECKPOINT_PRIVATE_CLAIM_REQUIRED",
  );
  await fs.writeFile(
    path.join(claimDirectory, `${digest(snapshot)}.claimed`),
    canonical({
      artifactId: confirmed.artifactId,
      checkpointHash: digest(snapshot),
    }) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  handles.delete(handle);
  await verifyBaseline();
  guard();
  return executeUploadGroup(last.group, intent, objects, http, guard);
}
export async function recoverCheckpoints({ snapshots, bindings, reader, now }) {
  assert(
    Array.isArray(snapshots) && snapshots.length > 0 && snapshots.length <= MAX,
    "SUCCESSOR_CHECKPOINT_RECOVERY_INPUT_INVALID",
  );
  const expected = [...snapshots].sort(
      (a, b) => a.snapshot.records.length - b.snapshot.records.length,
    ),
    intent = bindings.intent;
  const prefix = `successor-wal-${intent.executionRunId}-${intent.executionRunAttempt}-${digest(intent).slice(0, 12)}-`,
    listed = [];
  let complete = false;
  for (let page = 1; page <= 10; page++) {
    const r = await reader.json(
      `/actions/runs/${intent.executionRunId}/artifacts?per_page=100&page=${page}`,
    );
    assert(
      Array.isArray(r.artifacts) &&
        Number.isSafeInteger(r.total_count) &&
        r.total_count <= 1000,
      "SUCCESSOR_CHECKPOINT_RECOVERY_INVENTORY_INVALID",
    );
    listed.push(...r.artifacts);
    if (listed.length >= r.total_count) {
      assert(
        listed.length === r.total_count,
        "SUCCESSOR_CHECKPOINT_RECOVERY_INVENTORY_INVALID",
      );
      complete = true;
      break;
    }
  }
  assert(
    complete && new Set(listed.map((a) => a.id)).size === listed.length,
    "SUCCESSOR_CHECKPOINT_RECOVERY_INCOMPLETE",
  );
  const matches = listed.filter((a) => a.name?.startsWith(prefix));
  assert(
    matches.length === expected.length &&
      new Set(matches.map((a) => a.name)).size === matches.length,
    "SUCCESSOR_CHECKPOINT_RECOVERY_GAP_OR_FORK",
  );
  let previous = [],
    previousLogical = [];
  for (const [i, item] of expected.entries()) {
    const s = validateCheckpoint(item.snapshot, intent);
    assert(
      s.records.length === i + 1 &&
        same(s.records.slice(0, -1), previous) &&
        same(
          s.logicalJournal.slice(0, previousLogical.length),
          previousLogical,
        ),
      "SUCCESSOR_CHECKPOINT_RECOVERY_CHAIN_INVALID",
    );
    const match = matches.find(
      (a) =>
        a.id === item.artifactId &&
        a.name === checkpointName(s) &&
        a.digest === item.archiveDigest,
    );
    assert(match, "SUCCESSOR_CHECKPOINT_RECOVERY_ARTIFACT_MISSING");
    await confirmCheckpoint({
      ...item,
      snapshot: s,
      bindings,
      reader,
      now,
      current: false,
    });
    previous = s.records;
    previousLogical = s.logicalJournal;
  }
  const last = previous.at(-1);
  return {
    state: ["ARMED", "GROUP_ARMED"].includes(last.state)
      ? "MAY_HAVE_EXECUTED"
      : last.state === "RETURNED"
        ? "READONLY_OBSERVATION_REQUIRED"
        : "VERIFIED_CHECKPOINT_NO_WRITE_AUTHORITY",
    operationId: last.operationId,
    resourceId: last.resourceId,
    selector: last.selector,
    phase: last.phase,
    target: last.target,
    mutation: "NOT_RUN",
    acceptance: "NOT_VERIFIED",
    records: previous,
    logicalJournal: previousLogical,
  };
}
