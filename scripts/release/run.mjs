import { deployFunctionsStage } from "./functions-stage.mjs";
import { reconcileActiveRecovery } from "./active-recovery.mjs";
import { readPriorActiveJournal } from "./active-journal.mjs";
import { reconcileBootstrapRecovery } from "./bootstrap-recovery.mjs";
import { readPriorJournal } from "./recovery-journal.mjs";
import {
  completeRecoveryInvokers,
  verifyRecoveryInvokers,
} from "./recovery-invokers.mjs";
import {
  cp,
  readFile,
  mkdtemp,
  symlink,
  rm,
  appendFile,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import {
  PROJECT,
  assert,
  candidateDir,
  evidenceDir,
  saveJson,
  safeCode,
  runStages,
  verifyCandidate,
  canonical,
} from "./core.mjs";
import {
  currentHosting,
  deployIndexes,
  firebaseDeploy,
  listAll,
  runnerBinding,
  request,
  ruleRelease,
  verifyFunctions,
  verifyHosting,
  verifyIndexes,
  verifyRule,
} from "./provider.mjs";

import { admitCandidate, requireVerifiedAdmission } from "./admission.mjs";
import {
  validateSecretReadiness,
  validateSecretVersionMetadata,
  validateSecretAccessor,
} from "./growth-contract.mjs";

export async function verifyRuntimeSecretBindings(r, m, read = request) {
  const request = read;
  assert(
    Array.isArray(r.requiredSecrets) &&
      r.requiredSecrets.every((s) => /^[A-Z][A-Z0-9_]{0,99}$/.test(s)),
    "INVALID_SECRET_INVENTORY",
  );
  const secretVersions =
    m.functionContractVersion === 1
      ? validateSecretReadiness(r, m.functions)
      : null;
  for (const secret of r.requiredSecrets) {
    const version = await request(
      `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${secret}/versions/${secretVersions?.[secret] ?? "latest"}`,
    );
    assert(version.state === "ENABLED", "RUNTIME_SECRET_NOT_ENABLED"); // Metadata only; never :access.
    if (secretVersions) {
      validateSecretVersionMetadata(secret, secretVersions[secret], version);
      const policy = await request(
        `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${secret}:getIamPolicy?options.requestedPolicyVersion=3`,
      );
      for (const account of new Set(
        m.functions
          .filter((f) => f.secrets.includes(secret))
          .map((f) => f.runtime.serviceAccount),
      ))
        validateSecretAccessor(policy, account);
    }
  }
  return { checked: r.requiredSecrets.length, secretValuesRead: 0 };
}

export async function preflight(
  r,
  m,
  ports = {
    request,
    listAll,
    currentHosting,
    ruleRelease,
    runnerBinding,
    verifyIndexes,
    readPriorJournal,
    readPriorActiveJournal,
    verifyFunctions,
  },
  admission = null,
) {
  requireVerifiedAdmission(admission);
  assert(
    r === admission.bindings && canonical(m) === canonical(admission.manifest),
    "PREFLIGHT_ADMISSION_BINDING_MISMATCH",
  );
  m = admission.manifest;
  const { request, listAll, currentHosting, ruleRelease, runnerBinding } =
    ports;
  assert(
    admission?.allowed === true &&
      ["bootstrap", "automatic"].includes(admission.policy.mode),
    "CRYPTOGRAPHIC_ADMISSION_REQUIRED",
  );
  assert(
    process.env.GITHUB_ACTIONS === "true" &&
      process.env.GITHUB_REF === "refs/heads/main" &&
      ((admission.policy.mode === "automatic" &&
        process.env.GITHUB_EVENT_NAME === "push") ||
        (admission.policy.mode === "bootstrap" &&
          process.env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
          process.env.RELEASE_STAGE === "deploy-bootstrap")),
    "PROTECTED_MAIN_PUSH_REQUIRED",
  );
  const firebase = await request(
    `https://firebase.googleapis.com/v1beta1/projects/${PROJECT}`,
  );
  assert(
    firebase.projectId === PROJECT && firebase.state === "ACTIVE",
    "PROJECT_NOT_ACTIVE",
  );
  const billing = await request(
    `https://cloudbilling.googleapis.com/v1/projects/${PROJECT}/billingInfo`,
  );
  assert(billing.billingEnabled === true, "BILLING_REQUIRED");
  const services = await listAll(
    `https://serviceusage.googleapis.com/v1/projects/${firebase.projectNumber}/services?filter=state:ENABLED&pageSize=200`,
    "services",
  );
  const mandatory = [
    "cloudfunctions",
    "cloudbuild",
    "artifactregistry",
    "run",
    "eventarc",
    "firebaserules",
    "firestore",
    "firebasehosting",
    "identitytoolkit",
    "secretmanager",
  ].map((name) => `${name}.googleapis.com`);
  assert(
    [...mandatory, ...r.requiredServices].every((service) =>
      services.some(
        (row) => row.config?.name === service && row.state === "ENABLED",
      ),
    ),
    "REQUIRED_API_NOT_ENABLED",
  );
  const provider = await request(
    `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJECT}/defaultSupportedIdpConfigs/google.com?fields=name,enabled,clientId`,
  );
  assert(provider.enabled === true, "GOOGLE_AUTH_NOT_ENABLED");
  const bucket = await request(
    `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(r.storageBucket)}`,
  );
  assert(
    String(bucket.projectNumber) === String(firebase.projectNumber),
    "STORAGE_PROJECT_MISMATCH",
  );
  const defaultBucket = await request(
    `https://firebasestorage.googleapis.com/v1alpha/projects/${PROJECT}/defaultBucket`,
  );
  assert(
    defaultBucket.name === `projects/${PROJECT}/defaultBucket` &&
      defaultBucket.bucket?.name ===
        `projects/${PROJECT}/buckets/${r.storageBucket}`,
    "DEFAULT_STORAGE_BUCKET_MISMATCH",
  );
  const databases = await listAll(
    `https://firebasedatabase.googleapis.com/v1beta/projects/${PROJECT}/locations/-/instances`,
    "instances",
  );
  assert(
    databases.filter((row) => row.state === "ACTIVE").length === 1 &&
      databases.some(
        (row) =>
          row.state === "ACTIVE" &&
          row.databaseUrl?.replace(/\/$/, "") === r.databaseUrl,
      ),
    "DATABASE_PROJECT_MISMATCH",
  );
  await verifyRuntimeSecretBindings(r, m, request);
  const previousHosting = await currentHosting();
  assert(
    /^sites\/satsuniccode\/versions\/[A-Za-z0-9]+$/.test(previousHosting),
    "INVALID_PREVIOUS_HOSTING",
  );
  const firestore = await ruleRelease("cloud.firestore");
  const storage = await ruleRelease(`firebase.storage/${r.storageBucket}`);
  const functions = await listAll(
    `https://cloudfunctions.googleapis.com/v2/projects/${PROJECT}/locations/us-central1/functions?pageSize=100`,
    "functions",
  );
  const authFunctions =
    m.functionContractVersion === 1
      ? await listAll(
          `https://cloudfunctions.googleapis.com/v1/projects/${PROJECT}/locations/us-central1/functions?pageSize=100`,
          "functions",
        )
      : [];
  for (const f of m.functions) {
    const name = `projects/${PROJECT}/locations/${f.region}/functions/${f.id}`;
    const gen1 = authFunctions.find((v) => v.name === name);
    const gen2 = functions.find(
      (v) => v.name === name && v.environment !== "GEN_1",
    );
    assert(
      f.platform === "gcfv1" ? !gen2 : !gen1,
      "FUNCTION_GENERATION_CHANGE_REQUIRES_SEPARATE_MIGRATION",
    );
  }
  if (admission.policy.mode === "bootstrap") {
    if (r.bootstrapActiveContinuation) {
      const observed = await reconcileActiveRecovery(
        m,
        process.cwd(),
        candidateDir(),
        ports,
      );
      assert(
        canonical(observed) === canonical(r.bootstrapActiveContinuation),
        "ACTIVE_SIGNED_SNAPSHOT_MISMATCH",
      );
    } else if (r.bootstrapContinuation) {
      const observed = await reconcileBootstrapRecovery(
        m,
        process.cwd(),
        candidateDir(),
        ports,
      );
      assert(
        canonical(observed) === canonical(r.bootstrapContinuation),
        "RECOVERY_SIGNED_SNAPSHOT_MISMATCH",
      );
    } else
      assert(
        functions.length === 0 && authFunctions.length === 0,
        "BOOTSTRAP_ALREADY_STARTED_RECONCILE_FIRST",
      );
  }
  if (admission.policy.mode === "automatic") await runnerBinding(r);
  return {
    previousHosting,
    previousRules: {
      firestore: firestore.rulesetName,
      storage: storage.rulesetName,
    },
    previousFunctions: functions
      .filter((f) => f.environment !== "GEN_1")
      .map((f) => ({
        name: f.name,
        platform: "gcfv2",
        revision: f.serviceConfig?.revision ?? null,
        secretBindings: f.serviceConfig?.secretEnvironmentVariables ?? [],
      }))
      .concat(
        authFunctions.map((f) => ({
          name: f.name,
          platform: "gcfv1",
          revision: f.versionId ?? null,
          secretBindings: f.secretEnvironmentVariables ?? [],
        })),
      ),
    candidate: m.payloadHash,
    billingEnabled: true,
    projectVerified: true,
    secretValuesRead: 0,
  };
}

async function verifyDatabase(r, root) {
  const desired = JSON.parse(
    await readFile(path.join(root, "database.rules.json"), "utf8"),
  );
  const current = await request(`${r.databaseUrl}/.settings/rules.json`);
  assert(canonical(current) === canonical(desired), "DATABASE_RULES_MISMATCH");
  return { matched: true };
}
async function snapshotSummary(state) {
  await saveJson(path.join(evidenceDir(), "journal.json"), state);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = state.steps
      .map((row) => `| ${row.component} | ${row.status} |`)
      .join("\n");
    // Only fixed component names/statuses; no raw provider output, evidence URLs or credentials.
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      `\nRelease ${state.revision}: **${state.status}**\n\n| Component | Status |\n|---|---|\n${rows}\n`,
    );
  }
}
async function recoverHosting(state, r) {
  const mutated = state.steps.some(
    (step) => step.component === "hosting" && step.status !== "NOT_RUN",
  );
  if (!mutated || !state.preflight?.previousHosting) return;
  assert(
    r.rollbackHostingCompatible === true,
    "HOSTING_ROLLBACK_COMPATIBILITY_REQUIRED",
  );
  if ((await currentHosting()) === state.preflight.previousHosting) {
    state.recovery = {
      ...state.recovery,
      component: "hosting",
      status: "VERIFIED",
      version: state.preflight.previousHosting,
      reconciledWithoutMutation: true,
    };
    await snapshotSummary(state);
    return;
  }
  assert(
    !["INTENT", "UNKNOWN_OR_FAILED", "VERIFIED"].includes(
      state.recovery?.status,
    ),
    "RECOVERY_OUTCOME_UNRESOLVED_NO_RETRY",
  );
  state.recovery = {
    component: "hosting",
    status: "INTENT",
    version: state.preflight.previousHosting,
  };
  await snapshotSummary(state);
  await request(
    `https://firebasehosting.googleapis.com/v1beta1/sites/${PROJECT}/releases?versionName=${encodeURIComponent(state.preflight.previousHosting)}`,
    { method: "POST", body: {} },
  );
  assert(
    (await currentHosting()) === state.preflight.previousHosting,
    "HOSTING_ROLLBACK_READBACK_FAILED",
  );
  state.recovery.status = "VERIFIED";
}

async function main() {
  const state = {
    schemaVersion: 1,
    project: PROJECT,
    revision: process.env.GITHUB_SHA ?? "UNVERIFIED",
    status: "BLOCKED",
    steps: [],
  };
  let workspace, r;
  try {
    const root = candidateDir(),
      m = await verifyCandidate(root);
    const admission = await admitCandidate(m);
    assert(admission.allowed, "PREPARE_MODE_CANNOT_DEPLOY");
    r = admission.bindings;
    state.candidate = m.payloadHash;
    assert(
      r.rollbackHostingCompatible === true,
      "HOSTING_ROLLBACK_COMPATIBILITY_REQUIRED",
    );
    // GitHub serializes deployment jobs. Superseded candidates never deploy later over main.
    const head = execFileSync(
      "gh",
      [
        "api",
        `repos/${process.env.GITHUB_REPOSITORY}/git/ref/heads/main`,
        "--jq",
        ".object.sha",
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 15000 },
    ).trim();
    assert(head === m.revision, "SUPERSEDED_MAIN_REVISION");
    state.mode = admission.policy.mode;
    state.phase =
      admission.policy.mode === "bootstrap"
        ? "closed-bootstrap"
        : "automatic-rollout";
    state.preflight = await preflight(r, m, undefined, admission);
    await snapshotSummary(state);
    workspace = await mkdtemp(path.join(os.tmpdir(), "release-deploy-"));
    await cp(root, workspace, { recursive: true });
    await cp(
      path.join(root, "runtime/backend.env"),
      path.join(workspace, "functions/.env.satsuniccode"),
    );
    // Install-free dependency lookup for trigger discovery; excluded from uploaded Functions source.
    await symlink(
      path.resolve("node_modules"),
      path.join(workspace, "functions/node_modules"),
      "dir",
    );
    state.status = "DEPLOYING";
    const tag = `feedcode-runner:sha-${m.revision}`;
    let recoveryInvokerReceipt;
    await runStages(
      [
        [
          "indexes",
          () =>
            r.bootstrapActiveContinuation
              ? verifyIndexes(workspace)
              : deployIndexes(workspace),
        ],
        ...(admission.policy.mode === "automatic"
          ? [["runner", () => runnerBinding(r, tag, true)]]
          : []),
        [
          "functions",
          async () => {
            const result = await deployFunctionsStage(
              admission,
              m,
              workspace,
              { request, verifyFunctions: (manifest, root) => verifyFunctions(manifest, root, r), firebaseDeploy: (scope, root, options = {}) => firebaseDeploy(scope, root, { ...options, secretVersions: r.secretVersions ?? {} }) },
              evidenceDir(),
            );
            recoveryInvokerReceipt = result.recoveryInvokers;
            return result;
          },
        ],
        [
          "firestore-rules",
          async () => {
            await firebaseDeploy("firestore:rules", workspace);
            return verifyRule(
              "cloud.firestore",
              path.join(workspace, "firestore.rules"),
            );
          },
        ],
        [
          "storage-rules",
          async () => {
            await firebaseDeploy("storage", workspace);
            return verifyRule(
              `firebase.storage/${r.storageBucket}`,
              path.join(workspace, "storage.rules"),
            );
          },
        ],
        [
          "database-rules",
          async () => {
            await firebaseDeploy("database", workspace);
            return verifyDatabase(r, workspace);
          },
        ],
        [
          "hosting",
          async () => {
            await firebaseDeploy("hosting", workspace);
            return verifyHosting(m);
          },
        ],
        [
          "final-readback",
          async () => {
            await verifyCandidate(root);
            await verifyIndexes(workspace);
            await verifyFunctions(m, workspace, r);
            await verifyRecoveryInvokers(
              admission,
              m,
              workspace,
              { request },
              recoveryInvokerReceipt,
            );
            await verifyRule(
              "cloud.firestore",
              path.join(workspace, "firestore.rules"),
            );
            await verifyRule(
              `firebase.storage/${r.storageBucket}`,
              path.join(workspace, "storage.rules"),
            );
            await verifyDatabase(r, workspace);
            if (admission.policy.mode === "automatic")
              await runnerBinding(r, tag);
            return verifyHosting(m);
          },
        ],
      ],
      state,
      snapshotSummary,
    );
    state.deployedAt = new Date().toISOString();
    state.status =
      admission.policy.mode === "bootstrap"
        ? "BOOTSTRAP_DEPLOYED_PENDING_ACCEPTANCE"
        : "DEPLOYED_PENDING_BROWSER";
  } catch (error) {
    state.status = state.steps.length ? "PARTIAL_OR_FAILED" : "BLOCKED";
    state.code = safeCode(error);
    if (r) {
      try {
        await recoverHosting(state, r);
      } catch (recovery) {
        state.recovery = {
          ...state.recovery,
          status: "UNKNOWN_OR_FAILED",
          code: safeCode(recovery),
        };
      }
    }
    process.exitCode = 1;
  } finally {
    await snapshotSummary(state);
    if (workspace) await rm(workspace, { recursive: true, force: true });
    console.log(`RELEASE_${state.status}`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
