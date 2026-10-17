// Process-split execution core. Uploads are external pinned workflow steps.
// Only exact confirmation of the latest snapshot permits the next transition.
import { assert, canonical, sha256 } from "./core.mjs";
import { verifySignedSuccessorIntent } from "./successor-lifecycle.mjs";
import {
  checkpointRequestHash,
  nextCheckpoint,
  confirmCheckpoint,
  dispatchCheckpoint,
  dispatchCheckpointUploadGroup,
} from "./successor-checkpoint.mjs";
const digest = (v) => sha256(canonical(v)),
  same = (a, b) => canonical(a) === canonical(b);
export function initialSuccessorEngine(bindings, plan) {
  assert(
    plan?.status === "WITHIN_CAP" &&
      plan.checkpoints <= 32 &&
      plan.rollbackRequests === 2 &&
      plan.failureReserve >= 3,
    "SUCCESSOR_ENGINE_CAPACITY_REQUIRED",
  );
  return {
    schemaVersion: 1,
    intentHash: digest(bindings.intent),
    plan: structuredClone(plan),
    index: 0,
    mode: "forward",
    phase: "IDLE",
    snapshot: null,
    references: [],
    operation: null,
    response: null,
    locals: {},
    complete: false,
  };
}
function validateState(state, bindings) {
  assert(
    state?.schemaVersion === 1 &&
      state.intentHash === digest(bindings.intent) &&
      ["forward", "rollback"].includes(state.mode) &&
      ["IDLE", "ARMED", "RETURNED", "VERIFIED"].includes(state.phase) &&
      Number.isSafeInteger(state.index) &&
      state.index >= 0 &&
      state.index <= 8 &&
      Array.isArray(state.references) &&
      state.references.length <= 32 &&
      state.plan?.status === "WITHIN_CAP" &&
      state.plan.checkpoints <= 32,
    "SUCCESSOR_ENGINE_STATE_INVALID",
  );
  if (state.snapshot)
    assert(
      state.snapshot.intentHash === state.intentHash &&
        state.snapshot.records.length <= state.plan.checkpoints,
      "SUCCESSOR_ENGINE_CHECKPOINT_LIMIT",
    );
}
async function confirm(state, reference, bindings, ports) {
  assert(
    reference &&
      Number.isSafeInteger(reference.artifactId) &&
      !state.references.some((r) => r.artifactId === reference.artifactId),
    "SUCCESSOR_ENGINE_ARTIFACT_REUSED",
  );
  const handle = await confirmCheckpoint({
    snapshot: state.snapshot,
    bindings,
    ...reference,
    reader: ports.reader,
    now: ports.clock(),
  });
  return handle;
}
async function prior(state, bindings, ports) {
  if (!state.snapshot) return;
  const reference = state.references.at(-1);
  assert(
    reference && reference.checkpointHash === digest(state.snapshot),
    "SUCCESSOR_ENGINE_PREDECESSOR_UNCONFIRMED",
  );
  await confirmCheckpoint({
    snapshot: state.snapshot,
    bindings,
    artifactId: reference.artifactId,
    archiveDigest: reference.archiveDigest,
    reader: ports.reader,
    now: ports.clock(),
  });
}
function remember(state, reference) {
  state.references.push({
    ...reference,
    checkpointHash: digest(state.snapshot),
    ordinal: state.snapshot.records.length - 1,
  });
}
function event(state, logicalJournal, clock, kind, details = {}) {
  const op = state.operation;
  return {
    phase: op.phase,
    target: op.target,
    state: kind,
    requestHash: op.requestHash,
    selector: op.selector ?? null,
    operationId: null,
    resourceId: null,
    responseHash: null,
    group: op.group ?? null,
    logicalJournalHash: digest(logicalJournal),
    recordedAt: new Date(clock()).toISOString(),
    ...details,
  };
}
export async function armSuccessorStep(state, bindings, ports) {
  validateState(state, bindings);
  assert(
    state.phase === "IDLE" && !state.complete,
    "SUCCESSOR_ENGINE_NOT_IDLE",
  );
  verifySignedSuccessorIntent(
    bindings.intent,
    bindings.expected,
    bindings.envelope,
    bindings.policy,
    ports.clock(),
  );
  await prior(state, bindings, ports);
  // Source-derived preparation must enforce actual capacity and retained rollback
  // proof before the first provider write, not merely at the end of the job.
  await ports.verifyPrepared(state);
  const operation = await ports.nextOperation(state);
  if (operation === null) {
    state.complete = true;
    return { state, upload: false, complete: true };
  }
  if (operation.skip) {
    assert(
      state.mode === "forward" &&
        state.index === 2 &&
        operation.skip === "EMPTY_HOSTING_UPLOAD_SET",
      "SUCCESSOR_ENGINE_SKIP_DENIED",
    );
    state.index++;
    return { state, upload: false, complete: false };
  }
  assert(
    operation &&
      operation.phase ===
        (state.mode === "forward"
          ? "forward"
          : state.index === 0
            ? "rollback-discovery"
            : "rollback-hosting") &&
      ["hosting", "functions:publicDiscovery"].includes(operation.target),
    "SUCCESSOR_ENGINE_OPERATION_INVALID",
  );
  state.operation = structuredClone(operation);
  state.operation.requestHash = operation.group
    ? digest(operation.group)
    : checkpointRequestHash(await ports.materializeRequest(state));
  await ports.beforeArm(state);
  const logical = await ports.logicalJournal();
  state.snapshot = nextCheckpoint(
    state.snapshot,
    bindings.intent,
    event(
      state,
      logical,
      ports.clock,
      operation.group ? "GROUP_ARMED" : "ARMED",
    ),
    logical,
  );
  state.phase = "ARMED";
  validateState(state, bindings);
  return { state, upload: true, snapshot: state.snapshot };
}
export async function dispatchSuccessorStep(state, reference, bindings, ports) {
  validateState(state, bindings);
  assert(state.phase === "ARMED", "SUCCESSOR_ENGINE_ARMED_REQUIRED");
  const handle = await confirm(state, reference, bindings, ports);
  remember(state, reference);
  const common = {
    handle,
    bindings,
    http: ports.http,
    verifyBaseline: () => ports.verifyBeforeDispatch(state),
    claimDirectory: ports.claimDirectory,
    env: ports.env,
    clock: ports.clock,
  };
  let response;
  if (state.operation.group)
    response = await dispatchCheckpointUploadGroup({
      ...common,
      objects: await ports.groupObjects(state),
    });
  else
    response = await dispatchCheckpoint({
      ...common,
      request: await ports.materializeRequest(state),
    });
  // Provider responses with signed URLs stay in private local state only. The
  // remote checkpoint stores their digest and typed resource/operation selectors.
  await ports.recordResponse(state, response);
  state.response = response;
  const logical = await ports.logicalJournal(),
    ids = await ports.responseReferences(state, response);
  assert(
    ids && same(Object.keys(ids).sort(), ["operationId", "resourceId"]),
    "SUCCESSOR_ENGINE_RESPONSE_REFERENCE_INVALID",
  );
  state.snapshot = nextCheckpoint(
    state.snapshot,
    bindings.intent,
    event(
      state,
      logical,
      ports.clock,
      state.operation.group ? "GROUP_VERIFIED" : "RETURNED",
      { ...ids, responseHash: digest(response) },
    ),
    logical,
  );
  state.phase = state.operation.group ? "VERIFIED" : "RETURNED";
  validateState(state, bindings);
  return {
    state,
    upload: true,
    snapshot: state.snapshot,
    group: !!state.operation.group,
  };
}
export async function verifySuccessorStep(state, reference, bindings, ports) {
  validateState(state, bindings);
  assert(state.phase === "RETURNED", "SUCCESSOR_ENGINE_RETURNED_REQUIRED");
  await confirm(state, reference, bindings, ports);
  remember(state, reference);
  assert(
    digest(state.response) === state.snapshot.records.at(-1).responseHash,
    "SUCCESSOR_ENGINE_PRIVATE_RESPONSE_DRIFT",
  );
  const evidence = await ports.verifyReturned(state);
  const logical = await ports.logicalJournal(),
    priorRecord = state.snapshot.records.at(-1);
  state.snapshot = nextCheckpoint(
    state.snapshot,
    bindings.intent,
    event(state, logical, ports.clock, "VERIFIED", {
      operationId: priorRecord.operationId,
      resourceId: priorRecord.resourceId,
      responseHash: digest(evidence),
    }),
    logical,
  );
  state.phase = "VERIFIED";
  validateState(state, bindings);
  return { state, upload: true, snapshot: state.snapshot };
}
export async function sealSuccessorStep(state, reference, bindings, ports) {
  validateState(state, bindings);
  assert(state.phase === "VERIFIED", "SUCCESSOR_ENGINE_VERIFIED_REQUIRED");
  await confirm(state, reference, bindings, ports);
  remember(state, reference);
  await ports.afterSeal(state);
  state.index++;
  state.phase = "IDLE";
  state.operation = null;
  state.response = null;
  validateState(state, bindings);
  return state;
}
export async function startSuccessorRollback(state, bindings, ports) {
  validateState(state, bindings);
  assert(
    state.mode === "forward" &&
      state.complete &&
      state.phase === "IDLE" &&
      state.index === 8,
    "SUCCESSOR_ENGINE_ROLLBACK_FORWARD_UNRESOLVED",
  );
  verifySignedSuccessorIntent(
    bindings.intent,
    bindings.expected,
    bindings.envelope,
    bindings.policy,
    ports.clock(),
  );
  await prior(state, bindings, ports);
  await ports.verifyRollbackReady(state);
  state.mode = "rollback";
  state.index = 0;
  state.complete = false;
  return state;
}
