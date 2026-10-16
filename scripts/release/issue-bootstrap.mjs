import {
  requiredFunctionSecrets,
  validateSecretReadiness,
  validateSecretVersionMetadata,
  validateSecretAccessor,
} from "./growth-contract.mjs";
import {
  loadActiveRecord,
  validateActiveRecord,
  reconcileActiveRecovery,
  requireActiveRecovery,
  validateActiveBinding,
} from "./active-recovery.mjs";
import { readPriorActiveJournal } from "./active-journal.mjs";
import {
  reconcileBootstrapRecovery,
  loadRecoveryRecord,
  validateRecoveryRecord,
  recoveryReadPhase,
  validateRecoveryBinding,
  requireReconciledRecovery,
} from "./bootstrap-recovery.mjs";
import { appendFile } from "node:fs/promises";
import { readPriorJournal } from "./recovery-journal.mjs";
import { githubRead } from "./github-read.mjs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  request,
  listAll,
  currentHosting,
  ruleRelease,
  verifyIndexes,
  verifyFunctions,
  qualificationReadIdentity,
} from "./provider.mjs";
import { loadPolicy, validatePolicy, policyDigest } from "./policy.mjs";
import { preparedAssessment } from "./evidence.mjs";
import {
  verifyClosedBootstrapRuntime,
  validateBootstrapBindings,
  BOOTSTRAP_CHECKS,
} from "./bootstrap.mjs";
import {
  productionOptions,
  validateSource,
  digest,
} from "../production-config.mjs";
import {
  PROJECT,
  assert,
  canonical,
  sha256,
  verifyCandidate,
  saveJson,
  evidenceDir,
  safeCode,
} from "./core.mjs";
const gh = async (endpoint, phase) =>
  JSON.parse((await githubRead(endpoint, phase)).stdout);
export const CLOSED_SERVICES = [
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
  "firebasedatabase",
  "storage",
].map((name) => `${name}.googleapis.com`);
export async function readBootstrapPrerequisites(
  ports = {
    request,
    listAll,
    currentHosting,
    ruleRelease,
    verifyIndexes,
    readPriorJournal,
    readPriorActiveJournal,
    verifyFunctions,
    qualificationReadIdentity,
  },
  manifest = null,
  sourceRoot = process.cwd(),
  secretVersions = {},
) {
  const read = (phase, ...args) =>
    recoveryReadPhase(phase, () => ports.request(...args));
  const list = (phase, ...args) =>
    recoveryReadPhase(phase, () => ports.listAll(...args));
  const project = await read(
    "ISSUER_PROJECT",
    `https://firebase.googleapis.com/v1beta1/projects/${PROJECT}?fields=projectId,projectNumber,state,resources(storageBucket)`,
  );
  assert(
    project.projectId === PROJECT && project.state === "ACTIVE",
    "PROJECT_NOT_ACTIVE",
  );
  const billing = await read(
    "ISSUER_BILLING",
    `https://cloudbilling.googleapis.com/v1/projects/${PROJECT}/billingInfo`,
  );
  assert(billing.billingEnabled === true, "BILLING_REQUIRED");
  const services = await list(
    "ISSUER_SERVICES",
    `https://serviceusage.googleapis.com/v1/projects/${project.projectNumber}/services?filter=state:ENABLED&pageSize=200&fields=services(config(name),state),nextPageToken`,
    "services",
  );
  assert(
    CLOSED_SERVICES.every((name) =>
      services.some(
        (row) => row.config?.name === name && row.state === "ENABLED",
      ),
    ),
    "BOOTSTRAP_REQUIRED_API_NOT_ENABLED",
  );
  const functions = await list(
    "ISSUER_FUNCTIONS",
    `https://cloudfunctions.googleapis.com/v2/projects/${PROJECT}/locations/-/functions?pageSize=100&fields=functions(name,state),nextPageToken`,
    "functions",
  );
  let bootstrapContinuation = null,
    bootstrapActiveContinuation = null;
  if (manifest) {
    const active = await loadActiveRecord(sourceRoot);
    const candidate =
      process.env.RELEASE_DIR ??
      path.join(
        sourceRoot,
        ".ai-agent-kit/runtime/cicd-full-release-v1/candidate",
      );
    if (active)
      bootstrapActiveContinuation = await reconcileActiveRecovery(
        manifest,
        sourceRoot,
        candidate,
        ports,
        active,
      );
    else
      bootstrapContinuation = await reconcileBootstrapRecovery(
        manifest,
        sourceRoot,
        candidate,
        ports,
      );
  } else
    assert(functions.length === 0, "BOOTSTRAP_ALREADY_STARTED_RECONCILE_FIRST");
  const provider = await read(
    "ISSUER_AUTH",
    `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJECT}/defaultSupportedIdpConfigs/google.com?fields=name,enabled,clientId`,
  );
  assert(provider.enabled === true, "GOOGLE_AUTH_NOT_ENABLED");
  const defaultBucket = await read(
    "ISSUER_DEFAULT_BUCKET",
    `https://firebasestorage.googleapis.com/v1alpha/projects/${PROJECT}/defaultBucket`,
  );
  const prefix = `projects/${PROJECT}/buckets/`;
  assert(
    defaultBucket.name === `projects/${PROJECT}/defaultBucket` &&
      defaultBucket.bucket?.name?.startsWith(prefix),
    "BOOTSTRAP_STORAGE_TARGET_MISMATCH",
  );
  const bucket = defaultBucket.bucket.name.slice(prefix.length);
  assert(
    [`${PROJECT}.appspot.com`, `${PROJECT}.firebasestorage.app`].includes(
      bucket,
    ),
    "BOOTSTRAP_STORAGE_TARGET_MISMATCH",
  );
  const storage = await read(
    "ISSUER_STORAGE",
    `https://storage.googleapis.com/storage/v1/b/${bucket}?fields=name,projectNumber`,
  );
  assert(
    String(storage.projectNumber) === String(project.projectNumber),
    "STORAGE_PROJECT_MISMATCH",
  );
  const databases = await list(
    "ISSUER_DATABASES",
    `https://firebasedatabase.googleapis.com/v1beta/projects/${PROJECT}/locations/-/instances?fields=instances(name,state,databaseUrl),nextPageToken`,
    "instances",
  );
  assert(
    databases.length === 1 && databases[0].state === "ACTIVE",
    "DATABASE_PROJECT_MISMATCH",
  );
  const firestore = await read(
    "ISSUER_FIRESTORE",
    `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)?fields=name,deleteProtectionState,pointInTimeRecoveryEnablement`,
  );
  assert(
    firestore.deleteProtectionState === "DELETE_PROTECTION_ENABLED" &&
      firestore.pointInTimeRecoveryEnablement ===
        "POINT_IN_TIME_RECOVERY_ENABLED",
    "BOOTSTRAP_DATA_PROTECTION_REQUIRED",
  );
  const hosting = await recoveryReadPhase("ISSUER_HOSTING", () =>
    ports.currentHosting(),
  );
  assert(
    /^sites\/satsuniccode\/versions\/[A-Za-z0-9]+$/.test(hosting),
    "INVALID_PREVIOUS_HOSTING",
  );
  const rules = {
    firestore: await recoveryReadPhase("ISSUER_RULES", () =>
      ports.ruleRelease("cloud.firestore"),
    ),
    storage: await recoveryReadPhase("ISSUER_RULES", () =>
      ports.ruleRelease(`firebase.storage/${bucket}`),
    ),
  };
  const secretReadiness = await readBootstrapSecretMetadata(
    manifest,
    secretVersions,
    (url) => read("ISSUER_SECRET_METADATA", url),
  );
  return {
    ...secretReadiness,
    project: PROJECT,
    storageBucket: bucket,
    databaseUrl: databases[0].databaseUrl.replace(/\/$/, ""),
    previousHosting: hosting,
    previousRules: {
      firestore: rules.firestore.rulesetName,
      storage: rules.storage.rulesetName,
    },
    billingEnabled: true,
    functionCount: functions.length,
    bootstrapContinuation,
    bootstrapActiveContinuation,
    ...(ports.qualificationReadIdentity
      ? { readIdentity: await ports.qualificationReadIdentity() }
      : {}),
    dataProtectionVerified: true,
    googleEnabled: true,
    requiredServices: CLOSED_SERVICES,
    secretValuesRead: 0,
    providerMutations: 0,
    paidCalls: 0,
  };
}
export async function readBootstrapSecretMetadata(
  manifest,
  secretVersions,
  read = request,
) {
  const requiredSecrets =
    manifest?.functionContractVersion === 1
      ? requiredFunctionSecrets(manifest.functions)
      : [];
  const bindings = { requiredSecrets, secretVersions };
  if (manifest?.functionContractVersion === 1)
    validateSecretReadiness(bindings, manifest.functions);
  else
    assert(
      Object.keys(secretVersions).length === 0,
      "BOOTSTRAP_SECRET_ACCESS_FORBIDDEN",
    );
  for (const name of requiredSecrets) {
    const metadata = await read(
      `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${name}/versions/${secretVersions[name]}`,
    );
    validateSecretVersionMetadata(name, secretVersions[name], metadata);
    const iam = await read(
      `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${name}:getIamPolicy?options.requestedPolicyVersion=3`,
    );
    for (const account of new Set(
      manifest.functions
        .filter((f) => f.secrets.includes(name))
        .map((f) => f.runtime.serviceAccount),
    ))
      validateSecretAccessor(iam, account);
  }
  return bindings;
}
export function validateBootstrapApproval(
  manifest,
  policy,
  context,
  inputs,
  qualityJob,
) {
  validatePolicy(policy);
  assert(
    policy.mode === "bootstrap" &&
      context.repository === policy.repository &&
      context.ref === policy.ref &&
      context.event === "workflow_dispatch" &&
      inputs.stage === "qualify-bootstrap",
    "BOOTSTRAP_ISSUANCE_CONTEXT_REQUIRED",
  );
  assert(
    manifest.releasePolicyHash === policyDigest(policy) &&
      manifest.productionConfigHash === policy.configDigest,
    "BOOTSTRAP_CANDIDATE_POLICY_MISMATCH",
  );
  assert(
    context.actorAdmin === true &&
      inputs.approveClosedBootstrap === "true" &&
      inputs.approvedRevision === manifest.revision &&
      inputs.approvedPayloadHash === manifest.payloadHash &&
      context.revision === manifest.revision,
    "EXACT_HUMAN_BOOTSTRAP_APPROVAL_REQUIRED",
  );
  assert(
    qualityJob?.conclusion === "success" &&
      qualityJob.head_sha === manifest.revision &&
      qualityJob.run_attempt === context.runAttempt,
    "CURRENT_QUALITY_JOB_REQUIRED",
  );
  return true;
}
export async function precheckBootstrapQualification({
  manifest,
  policy,
  context,
  inputs,
  quality,
  sourceHash,
  closedRuntime,
  root = process.cwd(),
}) {
  validateBootstrapApproval(manifest, policy, context, inputs, quality);
  assert(
    sourceHash === manifest.productionSourceHash && closedRuntime,
    "BOOTSTRAP_SOURCE_RUNTIME_PRECHECK_REQUIRED",
  );
  const active = await loadActiveRecord(root);
  if (active) validateActiveRecord(active, manifest);
  const recovery = active ?? (await loadRecoveryRecord(root));
  if (recovery && !active) validateRecoveryRecord(recovery, manifest);
  return {
    recovery: !!recovery,
    reader: recovery
      ? "release-deployer@satsuniccode.iam.gserviceaccount.com"
      : "release-qualifier@satsuniccode.iam.gserviceaccount.com",
  };
}
export function validateQualificationReader(precheck, env = process.env) {
  assert(
    env.RELEASE_QUALIFICATION_READER === precheck.reader,
    "BOOTSTRAP_READER_SELECTION_MISMATCH",
  );
}
export async function issueBootstrap(
  manifest,
  policy,
  context,
  inputs,
  providerSnapshot,
  qualityJob,
  sourceHash,
  closedRuntime,
  now = Date.now(),
) {
  validateBootstrapApproval(manifest, policy, context, inputs, qualityJob);
  assert(
    sourceHash === manifest.productionSourceHash &&
      closedRuntime &&
      providerSnapshot.project === PROJECT &&
      providerSnapshot.billingEnabled === true &&
      providerSnapshot.googleEnabled === true &&
      providerSnapshot.dataProtectionVerified === true &&
      CLOSED_SERVICES.every((service) =>
        providerSnapshot.requiredServices?.includes(service),
      ) &&
      ((providerSnapshot.functionCount === 0 &&
        !providerSnapshot.bootstrapContinuation &&
        !providerSnapshot.bootstrapActiveContinuation) ||
        (providerSnapshot.functionCount === 76 &&
          !providerSnapshot.bootstrapActiveContinuation &&
          requireReconciledRecovery(providerSnapshot.bootstrapContinuation) &&
          validateRecoveryBinding(
            providerSnapshot.bootstrapContinuation,
            manifest,
            now,
          )) ||
        (providerSnapshot.functionCount === 76 &&
          !providerSnapshot.bootstrapContinuation &&
          requireActiveRecovery(providerSnapshot.bootstrapActiveContinuation) &&
          validateActiveBinding(
            providerSnapshot.bootstrapActiveContinuation,
            manifest,
            now,
          ))) &&
      providerSnapshot.secretValuesRead === 0 &&
      providerSnapshot.providerMutations === 0 &&
      providerSnapshot.paidCalls === 0,
    "BOOTSTRAP_PROOF_INPUT_REQUIRED",
  );
  if (manifest.functionContractVersion === 1) {
    validateSecretReadiness(providerSnapshot, manifest.functions);
    assert(
      canonical(providerSnapshot.secretVersions ?? {}) ===
        canonical(policy.bootstrap?.secretVersions ?? {}),
      "BOOTSTRAP_SECRET_POLICY_MISMATCH",
    );
  }
  const recovery = policy.bootstrap?.recovery;
  assert(
    recovery?.strategy === "safe-off-roll-forward" &&
      recovery.previousBackend === null &&
      recovery.approvedBy &&
      /^https:\/\//.test(recovery.evidence ?? "") &&
      Number.isSafeInteger(recovery.rtoSeconds) &&
      recovery.rtoSeconds > 0 &&
      Number.isSafeInteger(recovery.rpoSeconds) &&
      recovery.rpoSeconds >= 0,
    "REVIEWED_BOOTSTRAP_RECOVERY_TARGETS_REQUIRED",
  );
  const assessment = preparedAssessment(manifest, policyDigest(policy), now);
  assessment.phase = "bootstrap-predeploy";
  assessment.activation = "closed";
  const bindings = {
    schemaVersion: 2,
    phase: "bootstrap-predeploy",
    project: PROJECT,
    payloadHash: manifest.payloadHash,
    issuedAt: assessment.issuedAt,
    expiresAt: assessment.expiresAt,
    runner: null,
    ...(providerSnapshot.readIdentity
      ? {
          readIdentity: providerSnapshot.readIdentity,
          readOperation: "GET_ONLY",
        }
      : {}),
    maxPaidCalls: 0,
    credentialAccessApproved: false,
    activation: "closed",
    requiredSecrets: providerSnapshot.requiredSecrets ?? [],
    ...(manifest.functionContractVersion === 1
      ? { secretVersions: providerSnapshot.secretVersions ?? {} }
      : {}),
    requiredServices: providerSnapshot.requiredServices,
    databaseUrl: providerSnapshot.databaseUrl,
    storageBucket: providerSnapshot.storageBucket,
    rollbackHostingCompatible: true,
    recovery,
    ...(providerSnapshot.bootstrapActiveContinuation
      ? {
          bootstrapActiveContinuation: structuredClone(
            providerSnapshot.bootstrapActiveContinuation,
          ),
        }
      : {}),
    ...(providerSnapshot.bootstrapContinuation
      ? {
          bootstrapContinuation: structuredClone(
            providerSnapshot.bootstrapContinuation,
          ),
        }
      : {}),
  };
  validateBootstrapBindings(bindings, manifest, now);
  assessment.runtimeBindingsDigest = sha256(canonical(bindings));
  const observations = {
    quality: qualityJob,
    artifactIntegrity: {
      payloadHash: manifest.payloadHash,
      files: manifest.files,
    },
    sourceContract: { sourceHash, closedRuntime },
    providerPrerequisites: providerSnapshot,
    recoveryPlan: recovery,
  };
  assessment.predeployChecks = Object.fromEntries(
    Object.entries(BOOTSTRAP_CHECKS).map(([name, level]) => [
      name,
      {
        status: "PASSED",
        level,
        evidenceDigest: sha256(canonical(observations[name])),
      },
    ]),
  );
  const admission = {
    schemaVersion: 2,
    kind: "bootstrap",
    project: PROJECT,
    revision: manifest.revision,
    payloadHash: manifest.payloadHash,
    policyHash: policyDigest(policy),
    issuedAt: assessment.issuedAt,
    expiresAt: assessment.expiresAt,
    approval: {
      event: context.event,
      runId: context.runId,
      runAttempt: context.runAttempt,
      actorDigest: sha256(context.actor),
      manualCandidateApproval: true,
    },
    scope: {
      project: PROJECT,
      productionConfigHash: manifest.productionConfigHash,
      productionSourceHash: manifest.productionSourceHash,
      runnerSourceHash: manifest.runnerSourceHash,
      runtimeBindingsDigest: assessment.runtimeBindingsDigest,
      components: [
        "indexes",
        "firestore-rules",
        "storage-rules",
        "database-rules",
        "functions",
        "hosting",
      ],
      providerMutationApproved: true,
      credentialAccessApproved: false,
      budgetApproved: true,
      maxPaidCalls: 0,
    },
  };
  return { admission, assessment, bindings };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy();
    assert(policy.mode === "bootstrap", "BOOTSTRAP_MODE_REQUIRED");
    assert(
      process.env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
        process.env.GITHUB_REF === policy.ref &&
        process.env.GITHUB_REPOSITORY === policy.repository &&
        process.env.RELEASE_STAGE === "qualify-bootstrap",
      "BOOTSTRAP_ISSUANCE_CONTEXT_REQUIRED",
    );
    const manifest = await verifyCandidate(),
      actor = process.env.GITHUB_ACTOR;
    const permission = await gh(
      `repos/${policy.repository}/collaborators/${encodeURIComponent(actor)}/permission`,
      "ACTOR_PERMISSION",
    );
    const context = {
      repository: process.env.GITHUB_REPOSITORY,
      ref: process.env.GITHUB_REF,
      event: process.env.GITHUB_EVENT_NAME,
      revision: process.env.GITHUB_SHA,
      runId: Number(process.env.GITHUB_RUN_ID),
      runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT),
      actor,
      actorAdmin: permission.permission === "admin",
    };
    const jobs = await gh(
      `repos/${policy.repository}/actions/runs/${context.runId}/attempts/${context.runAttempt}/jobs?per_page=100`,
      "QUALITY_JOBS",
    );
    assert(
      !jobs.total_count || jobs.total_count <= 100,
      "QUALITY_JOB_PAGINATION_REQUIRED",
    );
    const quality = jobs.jobs?.find(
      (job) => job.name === "Required quality checks",
    );
    const sourceHash = digest(
        await validateSource(
          process.cwd(),
          process.env,
          await productionOptions(process.cwd()),
        ),
      ),
      closedRuntime = await verifyClosedBootstrapRuntime(
        process.env.RELEASE_DIR,
      );
    const inputs = {
      stage: process.env.RELEASE_STAGE,
      approveClosedBootstrap: process.env.RELEASE_APPROVE_CLOSED_BOOTSTRAP,
      approvedRevision: process.env.RELEASE_APPROVED_REVISION,
      approvedPayloadHash: process.env.RELEASE_APPROVED_PAYLOAD,
    };
    const precheck = await precheckBootstrapQualification({
      manifest,
      policy,
      context,
      inputs,
      quality,
      sourceHash,
      closedRuntime,
    });
    assert(
      process.argv[2] === undefined || process.argv[2] === "precheck",
      "BOOTSTRAP_COMMAND_INVALID",
    );
    if (process.argv[2] === "precheck") {
      assert(process.env.GITHUB_OUTPUT, "BOOTSTRAP_PRECHECK_OUTPUT_REQUIRED");
      await appendFile(
        process.env.GITHUB_OUTPUT,
        `reader=${precheck.reader}\nrecovery=${precheck.recovery ? "true" : "false"}\n`,
      );
      console.log("BOOTSTRAP_NO_CLOUD_PREAUTH_CHECK_PASSED");
    } else {
      validateQualificationReader(precheck);
      const snapshot = await readBootstrapPrerequisites(
        undefined,
        manifest,
        process.cwd(),
        policy.bootstrap.secretVersions ?? {},
      );
      const result = await issueBootstrap(
        manifest,
        policy,
        context,
        inputs,
        snapshot,
        quality,
        sourceHash,
        closedRuntime,
      );
      const dir = path.join(evidenceDir(), "bootstrap-proof");
      await saveJson(path.join(dir, "admission.json"), result.admission);
      await saveJson(path.join(dir, "assessment.json"), result.assessment);
      await saveJson(path.join(dir, "runtime-bindings.json"), result.bindings);
      console.log(
        "CLOSED_BOOTSTRAP_PREDEPLOY_PROOF_PRODUCED_FULL_ACCEPTANCE_NOT_RUN",
      );
    }
  } catch (error) {
    console.error(safeCode(error));
    process.exitCode = 1;
  }
}
