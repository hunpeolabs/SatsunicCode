import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  symlink,
  cp,
  rm,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { GoogleAuth } from "google-auth-library";
import {
  assert,
  canonical,
  sha256,
  verifyCandidate,
  saveJson,
  safeCode,
  runStages,
} from "./core.mjs";
import {
  precheck,
  APP_REVISION,
  PAYLOAD,
  ARTIFACT_ID,
  ARTIFACT_DIGEST,
  candidateSources,
  createTransport,
  validateComponents,
  DATABASE,
  IDENTITY,
} from "./component-preflight.mjs";
import { verifyClosedBootstrapRuntime } from "./bootstrap.mjs";
import {
  reconcileCompletedBackend,
  JOURNAL_RUN,
  JOURNAL_ARTIFACT,
  JOURNAL_DIGEST,
} from "./remaining-backend.mjs";
import {
  request,
  verifyFunctions,
  verifyIndexes,
  firebaseDeploy,
  verifyRule,
  verifyHosting,
  currentHosting,
} from "./provider.mjs";
import { loadPolicy, policyDigest } from "./policy.mjs";
import { createKmsEnvelope, verifyKmsEnvelope } from "./kms.mjs";
import { managedSignature } from "./sign.mjs";
export const PREFLIGHT_RUN = 38780238224,
  PREFLIGHT_ARTIFACT = 11996225461,
  PREFLIGHT_DIGEST =
    "5c78d598641f138ee3338d41040768702befc389c556265743ab68291917db5a",
  PREFLIGHT_REVISION = "0ca378e6b5807822aa3ef7f99f54cafb5ac970c2";
export const COMPONENTS = [
  "firestore-rules",
  "storage-rules",
  "database-rules",
  "hosting",
];
export const AUTHORITY =
  "Existing human production deployment, public feedcode.me, E2E deferral and failed-release repair; root reviewed four-component continuation";
const handles = new WeakSet(),
  execute = promisify(execFile);
const freeze = (value) => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const PREVIOUS = "sites/satsuniccode/versions/34248b5bc8bc5415";
export function validateRecordedPreflight(files) {
  const p = files["preauth.json"],
    r = files["component-validation.json"];
  assert(
    Object.keys(files).length === 2 &&
      p?.operatorRevision === PREFLIGHT_REVISION &&
      p.applicationRevision === APP_REVISION &&
      p.artifactId === ARTIFACT_ID &&
      p.artifactDigest === ARTIFACT_DIGEST &&
      p.adminVerified === true &&
      r?.status === "PASS" &&
      r.operatorRevision === PREFLIGHT_REVISION &&
      r.applicationRevision === APP_REVISION &&
      r.payloadHash === PAYLOAD &&
      r.resourceMutations === 0 &&
      r.identity === IDENTITY,
    "REMAINING_COMPONENT_PROOF_INVALID",
  );
  assert(
    canonical(r.components?.map((x) => x.component)) ===
      canonical([
        "permissions",
        "firestore.rules",
        "storage.rules",
        "database-rules",
        "hosting",
      ]) &&
      r.components.every((x) => x.status === "PASS") &&
      r.components[0].count === 21 &&
      r.components[3].beforeSha256 === r.components[3].afterSha256 &&
      r.components[4].previousVersion === PREVIOUS &&
      r.components[4].assetCount === 124,
    "REMAINING_COMPONENT_PROOF_INCOMPLETE",
  );
  return r;
}
export function validateIntent(i, context, now = Date.now()) {
  assert(
    i?.schemaVersion === 1 &&
      i.kind === "four-component-production-intent" &&
      i.project === "satsuniccode" &&
      i.revision === context.revision &&
      i.operatorRevision === context.revision &&
      i.runId === context.runId &&
      i.runAttempt === context.runAttempt &&
      i.applicationRevision === APP_REVISION &&
      i.payloadHash === PAYLOAD &&
      i.artifactId === ARTIFACT_ID &&
      i.artifactDigest === ARTIFACT_DIGEST &&
      i.latestJournalArtifact === JOURNAL_ARTIFACT &&
      i.latestJournalDigest === JOURNAL_DIGEST &&
      i.componentPreflightArtifact === PREFLIGHT_ARTIFACT &&
      i.componentPreflightDigest === PREFLIGHT_DIGEST,
    "REMAINING_INTENT_PROVENANCE_INVALID",
  );
  assert(
    canonical(i.components) === canonical(COMPONENTS) &&
      i.authority === AUTHORITY &&
      i.noFunctionDeploy === true &&
      i.noInvokerWrites === true &&
      i.noIndexWrites === true &&
      i.allowCompatibleHostingRollback === true &&
      i.publicOrigin === "https://feedcode.me" &&
      i.previousHosting === PREVIOUS &&
      i.supersedesOnly === "four-component-execution-window" &&
      i.priorExecutionWindowExpiresAt === "2026-10-15T18:00:00Z",
    "REMAINING_INTENT_SCOPE_INVALID",
  );
  const issued = Date.parse(i.issuedAt),
    expires = Date.parse(i.expiresAt);
  assert(
    Number.isFinite(issued) &&
      Number.isFinite(expires) &&
      issued <= now &&
      expires > now &&
      expires - issued > 0 &&
      expires - issued <= 2 * 60 * 60 * 1000,
    "REMAINING_INTENT_DEADLINE_INVALID",
  );
  assert(
    /^[a-f0-9]{64}$/.test(i.snapshotDigest) &&
      /^[a-f0-9]{64}$/.test(i.componentValidationHash) &&
      /^[a-f0-9]{64}$/.test(i.backendReceiptHash) &&
      /^[a-f0-9]{64}$/.test(i.policyHash),
    "REMAINING_INTENT_HASH_INVALID",
  );
  return i;
}
export function verifyRemainingEnvelope(
  bytes,
  envelope,
  policy,
  context,
  now = Date.now(),
) {
  const intent = validateIntent(JSON.parse(bytes), context, now);
  assert(intent.policyHash === policyDigest(policy), "REMAINING_POLICY_DRIFT");
  verifyKmsEnvelope(bytes, envelope, policy, context.revision);
  assert(
    envelope.message.subjectName === "component-intent.json" &&
      envelope.message.runId === context.runId &&
      envelope.message.runAttempt === context.runAttempt,
    "REMAINING_SIGNATURE_CONTEXT_INVALID",
  );

  return intent;
}
export async function admitRemainingIntent(
  bytes,
  envelope,
  policy,
  context,
  refresh,
  now = Date.now(),
) {
  const intent = verifyRemainingEnvelope(bytes, envelope, policy, context, now);
  const fresh = await refresh();
  assert(
    fresh.backend.snapshotDigest === intent.snapshotDigest &&
      sha256(canonical(fresh.components)) === intent.componentValidationHash &&
      sha256(canonical(fresh.backend)) === intent.backendReceiptHash,
    "REMAINING_FRESH_READBACK_DRIFT",
  );
  const value = freeze({
    intent: structuredClone(intent),
    backend: structuredClone(fresh.backend),
  });
  handles.add(value);
  return value;
}
export async function prepareDeployWorkspace(root) {
  const workspace = await mkdtemp(path.join(os.tmpdir(), "remaining-deploy-"));
  try {
    await cp(root, workspace, { recursive: true });
    return workspace;
  } catch (error) {
    await rm(workspace, { recursive: true, force: true });
    throw error;
  }
}
export async function executeRemainingComponents(
  handle,
  root,
  ports,
  state,
  persist,
  now = () => Date.now(),
) {
  assert(handles.has(handle), "REMAINING_CRYPTOGRAPHIC_ADMISSION_REQUIRED");
  const { intent } = handle;
  const stages = COMPONENTS.map((component) => [
    component,
    async () => {
      assert(
        now() < Date.parse(intent.expiresAt),
        "REMAINING_EXECUTION_DEADLINE_EXPIRED",
      );
      const scope = {
        "firestore-rules": "firestore:rules",
        "storage-rules": "storage",
        "database-rules": "database",
        hosting: "hosting",
      }[component];
      const result = await ports.deploy(scope, root, {
        deadline: Date.parse(intent.expiresAt),
      });
      return ports.verify(component, root, result);
    },
  ]);
  await runStages(stages, state, persist);
}
export async function recoverPreviousHosting(
  state,
  intent,
  ports,
  persist,
  now = () => Date.now(),
) {
  const step = state.steps?.find((s) => s.component === "hosting");
  if (!step || step.status !== "VERIFIED")
    return { status: "NO_WRITE_ON_UNCERTAIN_HOSTING" };
  assert(
    intent.allowCompatibleHostingRollback === true &&
      now() < Date.parse(intent.expiresAt),
    "REMAINING_RECOVERY_NOT_AUTHORIZED",
  );
  assert(!state.recovery, "REMAINING_RECOVERY_NO_RETRY");
  const observed = await ports.currentHosting();
  if (observed === intent.previousHosting) {
    state.recovery = {
      status: "VERIFIED",
      reconciledWithoutMutation: true,
      version: observed,
    };
    await persist();
    return state.recovery;
  }
  assert(
    observed === step.result?.version && observed !== intent.previousHosting,
    "REMAINING_RECOVERY_VERSION_DRIFT",
  );
  state.recovery = { status: "INTENT", version: intent.previousHosting };
  await persist();
  let attempted = false;
  try {
    assert(
      now() < Date.parse(intent.expiresAt),
      "REMAINING_RECOVERY_DEADLINE_EXPIRED",
    );
    attempted = true;
    await ports.rollback();
    assert(
      (await ports.currentHosting()) === intent.previousHosting,
      "REMAINING_RECOVERY_READBACK_MISMATCH",
    );
    state.recovery.status = "VERIFIED";
    await persist();
    return state.recovery;
  } catch {
    state.recovery.status = attempted
      ? "UNKNOWN_STOP_NO_RETRY"
      : "NOT_RUN_DEADLINE_EXPIRED";
    await persist();
    throw Error(
      attempted
        ? "REMAINING_RECOVERY_UNKNOWN_STOP_NO_RETRY"
        : "REMAINING_RECOVERY_DEADLINE_EXPIRED",
    );
  }
}
function context() {
  assert(
    process.env.GITHUB_REPOSITORY === "phamhungptithcm/SatsunicCode" &&
      process.env.GITHUB_WORKFLOW_REF ===
        "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main" &&
      process.env.RELEASE_STAGE === "finish-components" &&
      process.env.GITHUB_ACTIONS === "true" &&
      process.env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      process.env.GITHUB_REF === "refs/heads/main" &&
      process.env.APPROVED_OPERATOR_REVISION === process.env.GITHUB_SHA,
    "REMAINING_EXECUTION_CONTEXT_INVALID",
  );
  return {
    isGithubActions: true,
    repository: process.env.GITHUB_REPOSITORY,
    workflow: ".github/workflows/release.yml",
    ref: process.env.GITHUB_REF,
    revision: process.env.GITHUB_SHA,
    runId: Number(process.env.GITHUB_RUN_ID),
    runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT),
  };
}
export async function downloadInput(
  runId,
  artifactId,
  digest,
  revision,
  name,
  conclusion,
) {
  const gh = async (endpoint) =>
    JSON.parse(
      (
        await execute("gh", ["api", endpoint], {
          encoding: "utf8",
          maxBuffer: 1048576,
          timeout: 30000,
        })
      ).stdout,
    );
  const [run, a] = await Promise.all([
    gh(`repos/phamhungptithcm/SatsunicCode/actions/runs/${runId}`),
    gh(`repos/phamhungptithcm/SatsunicCode/actions/artifacts/${artifactId}`),
  ]);
  assert(
    run.id === runId &&
      run.head_sha === revision &&
      run.run_attempt === 1 &&
      run.status === "completed" &&
      run.conclusion === conclusion &&
      run.event === "workflow_dispatch" &&
      run.head_branch === "main" &&
      run.path === ".github/workflows/release.yml" &&
      run.repository?.id === 1403508327,
    "REMAINING_INPUT_RUN_INVALID",
  );
  assert(
    a.id === artifactId &&
      a.name === name &&
      a.workflow_run?.id === runId &&
      a.workflow_run.head_sha === revision &&
      a.digest === "sha256:" + digest &&
      !a.expired &&
      Number.isSafeInteger(a.size_in_bytes) &&
      a.size_in_bytes > 0 &&
      a.size_in_bytes < 4 * 1024 * 1024,
    "REMAINING_INPUT_ARTIFACT_INVALID",
  );
  const { stdout: raw } = await execute(
    "gh",
    [
      "api",
      `repos/phamhungptithcm/SatsunicCode/actions/artifacts/${artifactId}/zip`,
    ],
    { encoding: "buffer", maxBuffer: 4 * 1024 * 1024, timeout: 30000 },
  );
  assert(sha256(raw) === digest, "REMAINING_INPUT_ZIP_DRIFT");
  const dir = await mkdtemp(path.join(os.tmpdir(), "remaining-input-")),
    zip = path.join(dir, "input.zip");
  await writeFile(zip, raw, { mode: 0o600 });
  const { stdout: list } = await execute("unzip", ["-Z1", zip], {
    encoding: "utf8",
    maxBuffer: 32768,
    timeout: 10000,
  });
  const names = list.trim().split("\n");
  assert(
    names.length < 200 &&
      new Set(names).size === names.length &&
      names.every((n) => /^[A-Za-z0-9.-]+$/.test(n)),
    "REMAINING_INPUT_NAMES_INVALID",
  );
  const files = {};
  for (const n of names) {
    const { stdout } = await execute("unzip", ["-p", zip, n], {
      encoding: "utf8",
      maxBuffer: 1024 * 1024,
      timeout: 10000,
    });
    files[n] = JSON.parse(stdout);
    await writeFile(path.join(dir, n), stdout, { mode: 0o600 });
  }
  await writeFile(
    path.join(dir, "file-digests"),
    canonical(
      Object.fromEntries(names.map((n) => [n, sha256(canonical(files[n]))])),
    ),
  );
  return { dir, files };
}
export async function readInputs(dir) {
  const hashes = JSON.parse(await readFile(path.join(dir, "file-digests")));
  const files = {};
  for (const [n, hash] of Object.entries(hashes)) {
    const value = JSON.parse(await readFile(path.join(dir, n)));
    assert(sha256(canonical(value)) === hash, "REMAINING_LOCAL_INPUT_DRIFT");
    files[n] = value;
  }
  return files;
}
async function freshState() {
  const root = process.env.COMPONENT_CANDIDATE_DIR,
    m = await verifyCandidate(root, APP_REVISION);
  assert(m.payloadHash === PAYLOAD, "REMAINING_PAYLOAD_DRIFT");
  await verifyClosedBootstrapRuntime(root);
  validateRecordedPreflight(
    await readInputs(process.env.COMPONENT_PREFLIGHT_DIR),
  );
  const sources = await candidateSources(root, m),
    auth = new GoogleAuth({
      scopes: [
        "https://www.googleapis.com/auth/cloud-platform",
        "https://www.googleapis.com/auth/firebase.database",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
    });
  const transport = createTransport(sources, () => auth.getClient());
  const components = await validateComponents(root, m, transport);
  const backend = await reconcileCompletedBackend(
    process.cwd(),
    root,
    m,
    await readInputs(process.env.COMPONENT_PRIOR_JOURNAL_DIR),
    {
      request: async (url, options = {}) => {
        assert(
          (options.method ?? "GET") === "GET" && options.body === undefined,
          "REMAINING_BACKEND_NON_GET_DENIED",
        );
        return request(url, options);
      },
      verifyFunctions,
      verifyIndexes,
    },
  );
  return { components, backend };
}
async function verifyPublished(component, root, manifest) {
  if (component === "firestore-rules")
    return verifyRule("cloud.firestore", path.join(root, "firestore.rules"));
  if (component === "storage-rules")
    return verifyRule(
      "firebase.storage/satsuniccode.firebasestorage.app",
      path.join(root, "storage.rules"),
    );
  if (component === "database-rules") {
    const desired = JSON.parse(
        await readFile(path.join(root, "database.rules.json")),
      ),
      actual = await request(DATABASE + "/.settings/rules.json");
    assert(
      canonical(actual) === canonical(desired),
      "REMAINING_DATABASE_READBACK_MISMATCH",
    );
    return { matched: true };
  }
  const m = manifest ?? (await verifyCandidate(root, APP_REVISION));
  return verifyHosting(m);
}
async function main() {
  const dir = process.env.RELEASE_EVIDENCE_DIR;
  await mkdir(dir, { recursive: true });
  const mode = process.argv[2],
    ctx = context(),
    policy = await loadPolicy();
  if (mode === "precheck") {
    const app = await precheck("finish-components");
    const [journal, pref] = await Promise.all([
      downloadInput(
        JOURNAL_RUN,
        JOURNAL_ARTIFACT,
        JOURNAL_DIGEST,
        APP_REVISION,
        `deployment-${APP_REVISION}-1`,
        "failure",
      ),
      downloadInput(
        PREFLIGHT_RUN,
        PREFLIGHT_ARTIFACT,
        PREFLIGHT_DIGEST,
        PREFLIGHT_REVISION,
        `remaining-component-preflight-${PREFLIGHT_REVISION}-1`,
        "success",
      ),
    ]);
    validateRecordedPreflight(pref.files);
    await symlink(
      path.resolve("node_modules"),
      path.join(path.dirname(app.candidate), "node_modules"),
      "dir",
    );
    await writeFile(
      process.env.GITHUB_ENV,
      `COMPONENT_CANDIDATE_DIR=${app.candidate}\nRELEASE_DIR=${app.candidate}\nCOMPONENT_PRIOR_JOURNAL_DIR=${journal.dir}\nCOMPONENT_PREFLIGHT_DIR=${pref.dir}\n`,
      { flag: "a" },
    );
    await saveJson(path.join(dir, "input-provenance.json"), {
      operatorRevision: ctx.revision,
      applicationRevision: APP_REVISION,
      artifactId: ARTIFACT_ID,
      artifactDigest: ARTIFACT_DIGEST,
      payloadHash: PAYLOAD,
      latestJournalArtifact: JOURNAL_ARTIFACT,
      latestJournalDigest: JOURNAL_DIGEST,
      componentPreflightArtifact: PREFLIGHT_ARTIFACT,
      componentPreflightDigest: PREFLIGHT_DIGEST,
    });
    return;
  }
  const file = path.join(dir, "component-intent.json");
  if (mode === "prepare") {
    const fresh = await freshState(),
      issued = Date.now(),
      intent = {
        schemaVersion: 1,
        kind: "four-component-production-intent",
        project: "satsuniccode",
        revision: ctx.revision,
        operatorRevision: ctx.revision,
        runId: ctx.runId,
        runAttempt: ctx.runAttempt,
        applicationRevision: APP_REVISION,
        payloadHash: PAYLOAD,
        artifactId: ARTIFACT_ID,
        artifactDigest: ARTIFACT_DIGEST,
        latestJournalArtifact: JOURNAL_ARTIFACT,
        latestJournalDigest: JOURNAL_DIGEST,
        componentPreflightArtifact: PREFLIGHT_ARTIFACT,
        componentPreflightDigest: PREFLIGHT_DIGEST,
        authority: AUTHORITY,
        components: COMPONENTS,
        noFunctionDeploy: true,
        noInvokerWrites: true,
        noIndexWrites: true,
        allowCompatibleHostingRollback: true,
        publicOrigin: "https://feedcode.me",
        previousHosting: PREVIOUS,
        supersedesOnly: "four-component-execution-window",
        priorExecutionWindowExpiresAt: "2026-10-15T18:00:00Z",
        issuedAt: new Date(issued).toISOString(),
        expiresAt: new Date(issued + 2 * 60 * 60 * 1000).toISOString(),
        snapshotDigest: fresh.backend.snapshotDigest,
        componentValidationHash: sha256(canonical(fresh.components)),
        backendReceiptHash: sha256(canonical(fresh.backend)),
        policyHash: policyDigest(policy),
      };
    validateIntent(intent, ctx);
    await writeFile(file, JSON.stringify(intent, null, 2) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
    await saveJson(path.join(dir, "prepared-backend.json"), fresh.backend);
    await saveJson(
      path.join(dir, "prepared-components.json"),
      fresh.components,
    );
    return;
  }
  const bytes = await readFile(file),
    intent = validateIntent(JSON.parse(bytes), ctx);
  if (mode === "sign") {
    assert(
      sha256(
        canonical(
          JSON.parse(await readFile(path.join(dir, "prepared-backend.json"))),
        ),
      ) === intent.backendReceiptHash &&
        sha256(
          canonical(
            JSON.parse(
              await readFile(path.join(dir, "prepared-components.json")),
            ),
          ),
        ) === intent.componentValidationHash,
      "REMAINING_PREPARED_EVIDENCE_DRIFT",
    );
    assert(
      intent.policyHash === policyDigest(policy),
      "REMAINING_POLICY_DRIFT",
    );
    await verifyClosedBootstrapRuntime(process.env.COMPONENT_CANDIDATE_DIR);
    const envelope = await createKmsEnvelope(
      bytes,
      "component-intent.json",
      policy,
      ctx,
      managedSignature,
    );
    await writeFile(
      file + ".signature.json",
      JSON.stringify(envelope, null, 2) + "\n",
      { flag: "wx", mode: 0o600 },
    );
    return;
  }
  if (mode === "recover") {
    verifyRemainingEnvelope(
      bytes,
      JSON.parse(await readFile(file + ".signature.json")),
      policy,
      ctx,
    );
    const state = JSON.parse(await readFile(path.join(dir, "journal.json")));
    assert(
      state.revision === ctx.revision &&
        state.applicationRevision === APP_REVISION,
      "REMAINING_RECOVERY_CONTEXT_INVALID",
    );
    await recoverPreviousHosting(
      state,
      intent,
      {
        currentHosting,
        rollback: () =>
          request(
            "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/releases?versionName=" +
              encodeURIComponent(PREVIOUS),
            { method: "POST", body: {} },
          ),
      },
      () => saveJson(path.join(dir, "journal.json"), state),
    );
    return;
  }
  assert(mode === "execute", "REMAINING_MODE_INVALID");
  const envelope = JSON.parse(await readFile(file + ".signature.json"));
  const head = JSON.parse(
    (
      await execute(
        "gh",
        ["api", "repos/phamhungptithcm/SatsunicCode/git/ref/heads/main"],
        { encoding: "utf8", timeout: 30000 },
      )
    ).stdout,
  );
  assert(head.object.sha === ctx.revision, "REMAINING_MAIN_ADVANCED");
  const admission = await admitRemainingIntent(
    bytes,
    envelope,
    policy,
    ctx,
    freshState,
  );
  const backend = admission.backend,
    state = {
      schemaVersion: 1,
      project: "satsuniccode",
      revision: ctx.revision,
      applicationRevision: APP_REVISION,
      candidate: PAYLOAD,
      mode: "targeted-public-production",
      phase: "four-component-continuation",
      status: "DEPLOYING",
      preflight: {
        previousHosting: PREVIOUS,
        previousRules: {
          firestore:
            "projects/satsuniccode/rulesets/972f7b6b-4dad-4348-9e25-1d236b5087ef",
          storage:
            "projects/satsuniccode/rulesets/f7768bec-30bb-453b-adac-754008d049bd",
        },
      },
      intentDigest: sha256(bytes),
      steps: [
        { component: "indexes", status: "VERIFIED", result: backend.indexes },
        {
          component: "functions",
          status: "VERIFIED",
          result: {
            ...backend.functions,
            functionDeploySkipped: true,
            invokerWritesSkipped: true,
            reason: "ACTIVE_SOURCE_VERIFIED",
            recoveryInvokers: backend.recoveryInvokers,
          },
        },
      ],
    };
  const persist = () => saveJson(path.join(dir, "journal.json"), state);
  await persist();
  const sealedRoot = process.env.COMPONENT_CANDIDATE_DIR;
  const sealedManifest = await verifyCandidate(sealedRoot, APP_REVISION);
  const workspace = await prepareDeployWorkspace(sealedRoot);
  try {
    await executeRemainingComponents(
      admission,
      workspace,
      {
        deploy: firebaseDeploy,
        verify: (component) =>
          verifyPublished(component, sealedRoot, sealedManifest),
      },
      state,
      persist,
    );
    await runStages(
      [
        [
          "final-readback",
          async () => {
            const m = await verifyCandidate(
              process.env.COMPONENT_CANDIDATE_DIR,
              APP_REVISION,
            );
            await reconcileCompletedBackend(
              process.cwd(),
              process.env.COMPONENT_CANDIDATE_DIR,
              m,
              await readInputs(process.env.COMPONENT_PRIOR_JOURNAL_DIR),
              { request, verifyFunctions, verifyIndexes },
            );
            for (const component of COMPONENTS)
              await verifyPublished(
                component,
                process.env.COMPONENT_CANDIDATE_DIR,
              );
            await verifyHosting(m, "https://feedcode.me");
            return {
              hostingVersion: await currentHosting(),
              backendWrites: 0,
              invokerWrites: 0,
              indexWrites: 0,
            };
          },
        ],
      ],
      state,
      persist,
    );
    state.status = "BOOTSTRAP_DEPLOYED_PENDING_ACCEPTANCE";
  } catch (error) {
    state.status = "PARTIAL_OR_FAILED";
    state.code = safeCode(error);
    await recoverPreviousHosting(
      state,
      intent,
      {
        currentHosting,
        rollback: () =>
          request(
            "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/releases?versionName=" +
              encodeURIComponent(PREVIOUS),
            { method: "POST", body: {} },
          ),
      },
      persist,
    ).catch((e) => {
      state.recovery = { status: "UNKNOWN_STOP_NO_RETRY", code: safeCode(e) };
    });
    throw error;
  } finally {
    await persist();
    await rm(workspace, { recursive: true, force: true });
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error("TARGETED_COMPONENT_ROLLOUT_BLOCKED_" + safeCode(error));
    process.exitCode = 1;
  }
}
