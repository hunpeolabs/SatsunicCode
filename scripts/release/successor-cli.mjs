// Split-phase operator. Provider mutation is reachable only through dispatch;
// no retry/resume command exists. Recovery is read-only, including reruns.
import fs from "node:fs/promises";
import path from "node:path";
import { constants } from "node:fs";
import { pathToFileURL } from "node:url";
import { assert, canonical, sha256, inventory } from "./core.mjs";
import { loadPolicy } from "./policy.mjs";
import { managedSignature } from "./sign.mjs";
import {
  admitSuccessor,
  successorWorkflowContext,
} from "./successor-rollout.mjs";
import {
  githubSuccessorReader,
  extractSuccessorArchive,
} from "./successor-bundle.mjs";
import {
  readSuccessorAuthority,
  prepareSuccessorExecution,
} from "./successor-preparation.mjs";
import { successorHttp } from "./successor-mutations.mjs";
import {
  signSuccessorIntent,
  verifySignedSuccessorIntent,
  createSuccessorJournal,
  readSuccessorJournal,
} from "./successor-lifecycle.mjs";
import {
  stageCheckpoint,
  recoverCheckpoints,
} from "./successor-checkpoint.mjs";
import {
  initialSuccessorEngine,
  armSuccessorStep,
  dispatchSuccessorStep,
  verifySuccessorStep,
  sealSuccessorStep,
  startSuccessorRollback,
} from "./successor-engine.mjs";
import { successorPublicSmoke } from "./successor-smoke.mjs";
import { successorExecutionPorts } from "./successor-execution-ports.mjs";
const digest = (v) => sha256(canonical(v));
export async function readSuccessorJson(file, max = 1536 * 1024) {
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = await handle.stat();
    assert(
      stat.isFile() && stat.size > 0 && stat.size <= max,
      "SUCCESSOR_LOCAL_FILE_INVALID",
    );
    return JSON.parse(await handle.readFile("utf8"));
  } finally {
    await handle.close();
  }
}
async function save(file, value, { create = false } = {}) {
  const name = create ? file : `${file}.next`,
    handle = await fs.open(
      name,
      constants.O_WRONLY |
        constants.O_CREAT |
        constants.O_EXCL |
        constants.O_NOFOLLOW,
      0o600,
    );
  try {
    await handle.writeFile(canonical(value) + "\n");
    await handle.sync();
  } finally {
    await handle.close();
  }
  if (!create) await fs.rename(name, file);
  const parent = await fs.open(path.dirname(file), constants.O_RDONLY);
  try {
    await parent.sync();
  } finally {
    await parent.close();
  }
}
export function successorDirectory(env) {
  const context = successorWorkflowContext({
    ...env,
    RELEASE_STAGE: "release-reviewed-successor",
  });
  assert(
    typeof env.RUNNER_TEMP === "string" &&
      path.isAbsolute(env.RUNNER_TEMP) &&
      !/[\r\n]/.test(env.RUNNER_TEMP),
    "SUCCESSOR_RUNNER_TEMP_REQUIRED",
  );
  return path.join(
    env.RUNNER_TEMP,
    `feedcode-successor-${context.runId}-${context.runAttempt}`,
  );
}
async function output(env, values) {
  if (!env.GITHUB_OUTPUT) return;
  for (const [key, value] of Object.entries(values)) {
    assert(
      /^[a-z][a-z0-9-]*$/.test(key) &&
        typeof value === "string" &&
        !/[\r\n]/.test(value),
      "SUCCESSOR_OUTPUT_INVALID",
    );
    await fs.appendFile(env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}
export async function recoverSuccessorRun(
  reference,
  reader,
  policy,
  directory,
  now = Date.now(),
) {
  assert(
    reference &&
      Object.keys(reference).sort().join(",") ===
        "intentHash,runAttempt,runId" &&
      Number.isSafeInteger(reference.runId) &&
      reference.runId > 0 &&
      Number.isSafeInteger(reference.runAttempt) &&
      reference.runAttempt > 0 &&
      /^[a-f0-9]{64}$/.test(reference.intentHash),
    "SUCCESSOR_RECOVERY_REFERENCE_INVALID",
  );
  const prefix = `successor-wal-${reference.runId}-${reference.runAttempt}-${reference.intentHash.slice(0, 12)}-`,
    listed = [];
  let done = false;
  for (let page = 1; page <= 10; page++) {
    const r = await reader.json(
      `/actions/runs/${reference.runId}/artifacts?per_page=100&page=${page}`,
    );
    assert(
      Array.isArray(r.artifacts) &&
        Number.isSafeInteger(r.total_count) &&
        r.total_count <= 1000,
      "SUCCESSOR_RECOVERY_INVENTORY_INVALID",
    );
    listed.push(...r.artifacts);
    if (listed.length === r.total_count) {
      done = true;
      break;
    }
    assert(
      listed.length < r.total_count,
      "SUCCESSOR_RECOVERY_INVENTORY_INVALID",
    );
  }
  const matches = listed.filter((a) => a.name?.startsWith(prefix));
  assert(
    done &&
      matches.length > 0 &&
      matches.length <= 32 &&
      new Set(listed.map((a) => a.id)).size === listed.length,
    "SUCCESSOR_RECOVERY_INCOMPLETE",
  );
  await fs.mkdir(directory, { mode: 0o700 });
  const snapshots = [];
  let bindings;
  for (const meta of matches) {
    assert(
      meta.expired === false &&
        meta.size_in_bytes <= 2 * 1024 * 1024 &&
        /^sha256:[a-f0-9]{64}$/.test(meta.digest ?? ""),
      "SUCCESSOR_RECOVERY_ARTIFACT_INVALID",
    );
    const zip = await reader.archive(meta.id, 2 * 1024 * 1024);
    assert(
      `sha256:${sha256(zip)}` === meta.digest,
      "SUCCESSOR_RECOVERY_ARCHIVE_DRIFT",
    );
    const dir = path.join(directory, String(meta.id));
    await extractSuccessorArchive(zip, sha256(zip), dir, "checkpoint");
    assert(
      canonical((await inventory(dir)).map((r) => r.path)) ===
        canonical(["checkpoint.json", "intent.json", "intent.signature.json"]),
      "SUCCESSOR_RECOVERY_MEMBERS_INVALID",
    );
    const intent = await readSuccessorJson(path.join(dir, "intent.json")),
      envelope = await readSuccessorJson(
        path.join(dir, "intent.signature.json"),
      ),
      snapshot = await readSuccessorJson(path.join(dir, "checkpoint.json"));
    assert(
      digest(intent) === reference.intentHash &&
        intent.executionRunId === reference.runId &&
        intent.executionRunAttempt === reference.runAttempt,
      "SUCCESSOR_RECOVERY_INTENT_MISMATCH",
    );
    if (bindings)
      assert(
        canonical(bindings.intent) === canonical(intent) &&
          canonical(bindings.envelope) === canonical(envelope),
        "SUCCESSOR_RECOVERY_SIGNATURE_DRIFT",
      );
    else bindings = { intent, expected: intent, envelope, policy };
    snapshots.push({
      snapshot,
      artifactId: meta.id,
      archiveDigest: meta.digest,
    });
  }
  const result = await recoverCheckpoints({ snapshots, bindings, reader, now });
  await save(path.join(directory, "recovery.json"), result, { create: true });
  return result;
}
export function verifySuccessorAdmissionHandoff(env, receipt, authority) {
  const admissionHash = receipt.admissionHash,
    authorityHash = digest(authority);
  assert(
    /^[a-f0-9]{64}$/.test(admissionHash ?? ""),
    "SUCCESSOR_ADMISSION_HASH_REQUIRED",
  );
  if (env.GITHUB_JOB === "successor-admission") {
    assert(
      !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN && !env.ACTIONS_ID_TOKEN_REQUEST_URL,
      "SUCCESSOR_ADMISSION_MUST_NOT_HAVE_OIDC",
    );
  } else {
    assert(
      env.GITHUB_JOB === "reviewed-successor" &&
        env.SUCCESSOR_ADMISSION_RESULT === "success" &&
        env.SUCCESSOR_ADMISSION_HASH === admissionHash &&
        env.SUCCESSOR_AUTHORITY_HASH === authorityHash,
      "SUCCESSOR_ADMISSION_JOB_HANDOFF_REQUIRED",
    );
  }
  return { "admission-hash": admissionHash, "authority-hash": authorityHash };
}
export async function successorPhase(phase, env = process.env) {
  assert(
    ["release-reviewed-successor", "recover-reviewed-successor"].includes(
      env.RELEASE_STAGE,
    ),
    "SUCCESSOR_STAGE_REQUIRED",
  );
  const directory = successorDirectory(env),
    reader = githubSuccessorReader(env.GITHUB_TOKEN),
    policy = await loadPolicy();
  if (phase === "recover") {
    assert(
      env.RELEASE_STAGE === "recover-reviewed-successor",
      "SUCCESSOR_RECOVERY_STAGE_REQUIRED",
    );
    assert(
      (env.SUCCESSOR_REFERENCE_JSON ?? "").length <= 16384,
      "SUCCESSOR_REFERENCE_TOO_LARGE",
    );
    const reference = JSON.parse(env.SUCCESSOR_REFERENCE_JSON ?? "");
    const result = await recoverSuccessorRun(
      reference,
      reader,
      policy,
      directory,
    );
    return {
      state: result.state,
      mutation: "NOT_RUN",
      acceptance: "NOT_VERIFIED",
    };
  }
  const context = successorWorkflowContext(env);
  assert(
    context.runAttempt === "1",
    "SUCCESSOR_RERUN_READONLY_RECOVERY_REQUIRED",
  );
  if (phase === "admit") {
    assert(
      (env.SUCCESSOR_REFERENCE_JSON ?? "").length <= 16384,
      "SUCCESSOR_REFERENCE_TOO_LARGE",
    );
    const reference = JSON.parse(env.SUCCESSOR_REFERENCE_JSON);
    await fs.mkdir(directory, { mode: 0o700 });
    const receipt = await admitSuccessor(
      reference,
      path.join(directory, "admission"),
      env,
    );
    const authority = await readSuccessorAuthority(reference, reader, env);
    const handoff = verifySuccessorAdmissionHandoff(env, receipt, authority);
    await output(env, handoff);
    await save(path.join(directory, "authority.json"), authority, {
      create: true,
    });
    return { state: "ADMITTED_NO_CLOUD_CREDENTIALS" };
  }
  const dirStat = await fs.lstat(directory);
  assert(
    dirStat.isDirectory() &&
      !dirStat.isSymbolicLink() &&
      (dirStat.mode & 0o077) === 0,
    "SUCCESSOR_PRIVATE_DIRECTORY_REQUIRED",
  );
  if (phase === "prepare") {
    const admission = await readSuccessorJson(
        path.join(directory, "admission/admission.json"),
      ),
      authority = await readSuccessorAuthority(
        admission.reference,
        reader,
        env,
      );
    assert(
      canonical(authority) ===
        canonical(
          await readSuccessorJson(path.join(directory, "authority.json")),
        ),
      "SUCCESSOR_AUTHORITY_DRIFT",
    );
    const p = await prepareSuccessorExecution(directory, authority, env);
    return { state: "PREPARED_READONLY", checkpoints: p.plan.checkpoints };
  }
  const prepared = await readSuccessorJson(
      path.join(directory, "prepared.json"),
    ),
    intent = prepared.intent;
  assert(
    intent.revision === context.revision &&
      intent.executionRunId === Number(context.runId) &&
      intent.executionRunAttempt === 1,
    "SUCCESSOR_PREPARED_CONTEXT_INVALID",
  );
  const signingContext = {
    isGithubActions: true,
    repository: policy.repository,
    workflow: policy.workflow,
    ref: policy.ref,
    revision: context.revision,
    runId: Number(context.runId),
    runAttempt: 1,
  };
  if (phase === "sign") {
    const authority = await readSuccessorAuthority(
      prepared.admission.reference,
      reader,
      env,
    );
    assert(
      digest(authority) === intent.authorityHash &&
        digest(prepared.admission) === intent.admissionHash,
      "SUCCESSOR_SIGNING_AUTHORITY_DRIFT",
    );
    const envelope = await signSuccessorIntent(
      intent,
      intent,
      policy,
      signingContext,
      managedSignature,
      Date.now(),
    );
    await save(path.join(directory, "intent.signature.json"), envelope, {
      create: true,
    });
    return { state: "INTENT_SIGNED_NOT_DEPLOYED" };
  }
  const envelope = await readSuccessorJson(
      path.join(directory, "intent.signature.json"),
    ),
    bindings = { intent, expected: intent, envelope, policy };
  verifySignedSuccessorIntent(
    intent,
    intent,
    envelope,
    policy,
    ["dispatch", "arm", "init", "rollback-init"].includes(phase)
      ? Date.now()
      : Date.parse(intent.issuedAt),
  );
  const stateFile = path.join(directory, "state.json");
  if (phase === "init") {
    await createSuccessorJournal(
      path.join(directory, "private/journal"),
      digest(intent),
    );
    await fs.mkdir(path.join(directory, "private/claims"), { mode: 0o700 });
    await fs.mkdir(path.join(directory, "checkpoints"), { mode: 0o700 });
    await save(stateFile, initialSuccessorEngine(bindings, prepared.plan), {
      create: true,
    });
    return { state: "READY_FOR_CONFIRMED_WAL" };
  }
  if (phase === "smoke") {
    const state = await readSuccessorJson(stateFile, 8 * 1024 * 1024),
      ports = await successorExecutionPorts({
        directory,
        prepared,
        bindings,
        reader,
        http: successorHttp({ env }),
        env,
      });
    try {
      const result = await successorPublicSmoke({
        prepared,
        state,
        verifyProvider: () => ports.verifyRollbackReady(state),
        browserPort: async () => {
          const { chromium } = await import("@playwright/test");
          return chromium.launch();
        },
      });
      await save(path.join(directory, "smoke.json"), result, { create: true });
      return { state: result.state };
    } catch (error) {
      await save(
        path.join(directory, "smoke.json"),
        { state: "FAILED", acceptance: "NOT_VERIFIED" },
        { create: true },
      );
      throw error;
    }
  }
  assert(
    ["arm", "dispatch", "verify", "seal", "finish", "rollback-init"].includes(
      phase,
    ),
    "SUCCESSOR_PHASE_INVALID",
  );
  const lock = path.join(directory, "phase.lock"),
    lockHandle = await fs.open(
      lock,
      constants.O_WRONLY |
        constants.O_CREAT |
        constants.O_EXCL |
        constants.O_NOFOLLOW,
      0o600,
    );
  await lockHandle.close();
  let state;
  try {
    state = await readSuccessorJson(stateFile, 8 * 1024 * 1024);
    assert(!state.blocked, "SUCCESSOR_BLOCKED_READONLY_RECOVERY_REQUIRED");
    const ports = await successorExecutionPorts({
      directory,
      prepared,
      bindings,
      reader,
      http: successorHttp({ env }),
      env,
    });
    if (["arm", "dispatch", "verify", "seal"].includes(phase))
      assert(
        String(state.index) === env.SUCCESSOR_STEP &&
          state.mode === env.SUCCESSOR_MODE,
        "SUCCESSOR_WORKFLOW_STEP_MISMATCH",
      );
    const reference = () => {
      const artifactId = Number(env.SUCCESSOR_ARTIFACT_ID),
        digest = env.SUCCESSOR_ARTIFACT_DIGEST;
      assert(
        Number.isSafeInteger(artifactId) &&
          artifactId > 0 &&
          /^(?:sha256:)?[a-f0-9]{64}$/.test(digest ?? ""),
        "SUCCESSOR_UPLOAD_OUTPUT_REQUIRED",
      );
      return {
        artifactId,
        archiveDigest: digest.startsWith("sha256:")
          ? digest
          : `sha256:${digest}`,
      };
    };
    let result;
    if (phase === "arm")
      result = await armSuccessorStep(state, bindings, ports);
    if (phase === "dispatch")
      result = await dispatchSuccessorStep(state, reference(), bindings, ports);
    if (phase === "verify")
      result = await verifySuccessorStep(state, reference(), bindings, ports);
    if (phase === "seal")
      await sealSuccessorStep(state, reference(), bindings, ports);
    if (phase === "rollback-init")
      await startSuccessorRollback(state, bindings, ports);
    if (phase === "finish") {
      assert(
        state.index === (state.mode === "forward" ? 8 : 2) &&
          state.phase === "IDLE",
        "SUCCESSOR_INCOMPLETE_EXECUTION",
      );
      await armSuccessorStep(state, bindings, ports);
      const journal = await readSuccessorJournal(
          path.join(directory, "private/journal"),
        ),
        last = journal.at(-1);
      assert(
        last.state ===
          (state.mode === "forward"
            ? "DEPLOYED_PENDING_ACCEPTANCE"
            : "ROLLED_BACK"),
        "SUCCESSOR_LOGICAL_COMPLETION_INVALID",
      );
      await save(
        path.join(directory, `${state.mode}-result.json`),
        {
          state: last.state,
          intentHash: digest(intent),
          journalHash: digest(journal),
          acceptance: "NOT_VERIFIED",
          fullRelease: "NOT_VERIFIED",
        },
        { create: true },
      );
    }
    if (result?.upload) {
      const checkpointDirectory = path.join(
        directory,
        "checkpoints",
        String(state.snapshot.records.length).padStart(3, "0"),
      );
      const staged = await stageCheckpoint(
        checkpointDirectory,
        state.snapshot,
        bindings,
        Date.now(),
      );
      await output(env, {
        ready: "true",
        group: String(!!state.operation.group),
        name: staged.name,
        directory: checkpointDirectory,
      });
    } else if (phase === "arm")
      await output(env, { ready: "false", group: "false" });
    await save(stateFile, state);
    return {
      state: state.complete
        ? state.mode === "forward"
          ? "DEPLOYED_PENDING_ACCEPTANCE"
          : "ROLLED_BACK"
        : state.phase,
      index: state.index,
      mode: state.mode,
    };
  } catch (error) {
    if (state) {
      state.blocked = true;
      await save(stateFile, state).catch(() => {});
    }
    throw error;
  } finally {
    await fs.unlink(lock);
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    assert(process.argv.length === 3, "SUCCESSOR_PHASE_ARGUMENT_REQUIRED");
    console.log(JSON.stringify(await successorPhase(process.argv[2])));
  } catch (error) {
    console.error(
      /^SUCCESSOR_[A-Z0-9_]+$/.test(error?.message ?? "")
        ? error.message
        : "SUCCESSOR_PHASE_REJECTED",
    );
    process.exitCode = 1;
  }
}
