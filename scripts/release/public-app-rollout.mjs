import {
  hostingRetention,
  copyRetainedAssets,
  executeAssetCompatibleRollout,
  validateRetentionContract,
  validateRetentionHostingConfig,
} from "./hosting-retention.mjs";
import { readFile, writeFile, mkdir, cp, symlink, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleAuth } from "google-auth-library";
import activation from "./function-environment.cjs";
import {
  assert,
  canonical,
  sha256,
  verifyCandidate,
  candidateDir,
  evidenceDir,
  saveJson,
  safeCode,
} from "./core.mjs";
import {
  precheck,
  APP_REVISION,
  PAYLOAD,
  candidateSources,
  createTransport,
  validateComponents,
  DATABASE,
  IDENTITY,
  PUBLISHED_COMPONENT_BASELINE,
} from "./component-preflight.mjs";
import {
  downloadInput,
  readInputs,
  prepareDeployWorkspace,
} from "./component-rollout.mjs";
import {
  reconcileCompletedBackend,
  JOURNAL_RUN,
  JOURNAL_ARTIFACT,
  JOURNAL_DIGEST,
} from "./remaining-backend.mjs";
import {
  readActiveSnapshot,
  activeSnapshotDigest,
} from "./active-recovery.mjs";
import {
  request,
  listAll,
  currentHosting,
  verifyFunctions,
  verifyIndexes,
  verifyRule,
  verifyHostingFiles,
  firebaseDeploy,
} from "./provider.mjs";
import { policyDigest, loadPolicy } from "./policy.mjs";
import { createKmsEnvelope, verifyKmsEnvelope } from "./kms.mjs";
import { managedSignature } from "./sign.mjs";
import { invokerPolicy, policyShape } from "./invoker-policy.mjs";
import { discoverInvokerMapping } from "./recovery-invoker-map.mjs";
import { validateEventDestination } from "./event-destination.mjs";
const PREVIOUS = "sites/satsuniccode/versions/0e8c0794535f39b0";
const SUBJECT = "public-app-intent.json";
export const AUTHORITY =
  "Human full public production release, approved three Studio and five public Profile handlers, two-actor 450 DSA publication and temporary E2E deferral; independently reviewed scoped continuation";
function context() {
  assert(
    process.env.RELEASE_STAGE === "release-public-app" &&
      process.env.GITHUB_ACTIONS === "true" &&
      process.env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      process.env.GITHUB_REF === "refs/heads/main" &&
      process.env.GITHUB_REPOSITORY === "phamhungptithcm/SatsunicCode" &&
      process.env.GITHUB_WORKFLOW_REF ===
        "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main" &&
      process.env.GITHUB_RUN_ATTEMPT === "1" &&
      process.env.RELEASE_E2E_DEFERRED === "true" &&
      process.env.APPROVED_OPERATOR_REVISION === process.env.GITHUB_SHA,
    "PUBLIC_APP_CONTEXT_REQUIRED",
  );
  return {
    isGithubActions: true,
    repository: process.env.GITHUB_REPOSITORY,
    workflow: ".github/workflows/release.yml",
    ref: "refs/heads/main",
    revision: process.env.GITHUB_SHA,
    runId: Number(process.env.GITHUB_RUN_ID),
    runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT),
  };
}
export function validateCandidateDelta(old, m, policy) {
  activation.validateScopedActivation(policy.scopedActivation);
  assert(
    policy.mode === "bootstrap" &&
      m.releasePolicyHash === policyDigest(policy) &&
      m.productionConfigHash === policy.configDigest &&
      m.runnerSourceHash === old.runnerSourceHash,
    "PUBLIC_APP_POLICY_OR_RUNNER_DRIFT",
  );
  assert(
    old.revision === APP_REVISION &&
      old.payloadHash === PAYLOAD &&
      m.functions.length === 76 &&
      canonical(m.functions.map((f) => f.id)) ===
        canonical(old.functions.map((f) => f.id)),
    "PUBLIC_APP_INVENTORY_DRIFT",
  );
  const unchanged = (x) =>
    x.files.filter(
      (f) =>
        !f.path.startsWith("hosting/") &&
        !f.path.startsWith("runtime/") &&
        f.path !== "functions/discovery-shell.json",
    );
  assert(
    canonical(unchanged(m)) === canonical(unchanged(old)),
    "PUBLIC_APP_UNAPPROVED_BACKEND_BYTES",
  );
  const readEnv = m.functions[0]?.environmentVariables;
  assert(readEnv, "PUBLIC_APP_PER_FUNCTION_CONFIG_REQUIRED");
  for (const f of m.functions) {
    assert(
      canonical(f.runtime) ===
        canonical(old.functions.find((x) => x.id === f.id).runtime) &&
        f.buildServiceAccount ===
          old.functions.find((x) => x.id === f.id).buildServiceAccount,
      "PUBLIC_APP_IDENTITY_DRIFT",
    );
    assert(
      f.environmentVariables &&
        canonical(f.environmentVariables) ===
          canonical(
            activation.functionEnvironment(f.id, {
              ...f.environmentVariables,
              STUDIO_ENABLED: "true",
              LEARNER_PROGRESS_ENABLED: "true",
              LEARNER_PROGRESS_ACCESS_MODE: "public",
            }),
          ),
      "PUBLIC_APP_SCOPE_DRIFT",
    );
    assert(
      f.environmentVariables.COMMUNITY_PROGRESS_ENABLED === "false" &&
        f.environmentVariables.RECAPTCHA_LIVE_ENABLED === "false" &&
        f.environmentVariables.RECAPTCHA_MODE === "off",
      "PUBLIC_APP_UNRELATED_ACTIVATION",
    );
  }
  return true;
}
export function validatePublicIntent(i, ctx, m, policy, now = Date.now()) {
  validateRetentionContract(ctx.retention, m.payloadHash);
  assert(
    i?.schemaVersion === 2 &&
      i.kind === "scoped-public-application-intent" &&
      i.project === "satsuniccode" &&
      i.revision === ctx.revision &&
      i.runId === ctx.runId &&
      i.runAttempt === ctx.runAttempt &&
      i.payloadHash === m.payloadHash &&
      i.policyHash === policyDigest(policy) &&
      i.previousHosting === PREVIOUS &&
      i.authority === AUTHORITY,
    "PUBLIC_APP_INTENT_BINDING_INVALID",
  );
  assert(
    canonical(i.components) === canonical(["hosting-assets", "functions"]) &&
      canonical(i.activation) === canonical(activation.SCOPED_ACTIVATION) &&
      i.noIamWrites === true &&
      i.noRulesWrites === true &&
      i.noIndexWrites === true &&
      i.noRunnerCalls === true &&
      i.e2e === "DEFERRED_NOT_PASSED" &&
      ctx.retention?.schemaVersion === 1 &&
      canonical(i.hostingRetention) === canonical(ctx.retention),
    "PUBLIC_APP_INTENT_SCOPE_INVALID",
  );
  assert(
    /^[a-f0-9]{64}$/.test(i.snapshotDigest ?? "") &&
      /^[a-f0-9]{64}$/.test(i.invariantDigest ?? ""),
    "PUBLIC_APP_INTENT_HASH_INVALID",
  );
  const a = Date.parse(i.issuedAt),
    b = Date.parse(i.expiresAt);
  assert(
    Number.isFinite(a) &&
      Number.isFinite(b) &&
      a <= now &&
      b > now &&
      b - a > 0 &&
      b - a <= 7200000,
    "PUBLIC_APP_INTENT_EXPIRED",
  );
  return i;
}
export function invariants(s, mapping) {
  assert(
    s.functions.length === 76 &&
      s.services.length === 76 &&
      s.triggers.length === 1 &&
      s.schedules.length === 1,
    "PUBLIC_APP_RUNTIME_INVENTORY_DRIFT",
  );
  const rows = s.functions
    .map((f) => {
      const id = f.name.split("/").at(-1),
        sr = s.services.find((x) => x.function === f.name),
        map = mapping.find((x) => x.id === id);
      assert(
        sr &&
          map &&
          sr.service.invokerIamDisabled !== true &&
          policyShape(invokerPolicy(sr.policy, map)) === policyShape(sr.policy),
        "PUBLIC_APP_INVOKER_DRIFT",
      );
      return {
        id,
        service: f.serviceConfig.service,
        uid: sr.service.uid,
        invokerIamDisabled: sr.service.invokerIamDisabled ?? false,
        policy: policyShape(sr.policy),
        ingress: f.serviceConfig.ingressSettings,
        serviceAccount: f.serviceConfig.serviceAccountEmail,
        remainingEnvironment: Object.fromEntries(
          Object.entries(f.serviceConfig.environmentVariables ?? {}).filter(
            ([key]) =>
              ![
                "STUDIO_ENABLED",
                "LEARNER_PROGRESS_ENABLED",
                "LEARNER_PROGRESS_ACCESS_MODE",
              ].includes(key),
          ),
        ),
        memory: f.serviceConfig.availableMemory,
        cpu: f.serviceConfig.availableCpu,
        timeout: f.serviceConfig.timeoutSeconds,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  const f = s.functions.find((f) => f.name.endsWith("/dispatchDsaExecutionV1"));
  validateEventDestination(s.triggers[0], f, f.serviceConfig.service);
  const job = s.schedules[0],
    recover = s.functions.find((f) =>
      f.name.endsWith("/recoverDsaExecutionsV1"),
    );
  assert(
    job.httpTarget?.oidcToken?.serviceAccountEmail ===
      recover.serviceConfig.serviceAccountEmail &&
      job.httpTarget.uri.replace(/\/$/, "") ===
        recover.serviceConfig.uri.replace(/\/$/, "") &&
      job.httpTarget.oidcToken.audience?.replace(/\/$/, "") ===
        recover.serviceConfig.uri.replace(/\/$/, ""),
    "PUBLIC_APP_SCHEDULER_DRIFT",
  );
  return {
    rows,
    event: {
      name: s.triggers[0].name,
      destination: s.triggers[0].destination,
      serviceAccount: s.triggers[0].serviceAccount,
    },
    scheduler: {
      name: job.name,
      schedule: job.schedule,
      timeZone: job.timeZone,
      httpTarget: job.httpTarget,
      retryConfig: job.retryConfig,
      state: job.state,
    },
  };
}
async function oldInputs() {
  const root = process.env.PUBLIC_APP_PRIOR_CANDIDATE;
  return {
    root,
    m: await verifyCandidate(root, APP_REVISION),
    files: await readInputs(process.env.PUBLIC_APP_PRIOR_JOURNAL),
  };
}
async function unchangedRules(root) {
  const [firestore, storage, indexes, db] = await Promise.all([
    verifyRule("cloud.firestore", path.join(root, "firestore.rules")),
    verifyRule(
      "firebase.storage/satsuniccode.firebasestorage.app",
      path.join(root, "storage.rules"),
    ),
    verifyIndexes(root),
    request(DATABASE + "/.settings/rules.json"),
  ]);
  assert(
    canonical(db) ===
      canonical(
        JSON.parse(await readFile(path.join(root, "database.rules.json"))),
      ),
    "PUBLIC_APP_RTDB_RULES_DRIFT",
  );
  return { firestore, storage, indexes, databaseSha256: sha256(canonical(db)) };
}
async function snapshot(root, m) {
  const s = await readActiveSnapshot({}, { request, listAll });
  return {
    snapshotDigest: activeSnapshotDigest(s),
    invariant: invariants(s, discoverInvokerMapping(root, m)),
  };
}
async function freshPrior(root, m) {
  const old = await oldInputs();
  await reconcileCompletedBackend(process.cwd(), old.root, old.m, old.files, {
    request,
    verifyFunctions,
    verifyIndexes,
  });
  assert(
    (await currentHosting()) === PREVIOUS,
    "PUBLIC_APP_HOSTING_BASELINE_DRIFT",
  );
  const rules = await unchangedRules(root);
  const sources = await candidateSources(root, m),
    auth = new GoogleAuth({
      scopes: [
        "https://www.googleapis.com/auth/cloud-platform",
        "https://www.googleapis.com/auth/firebase.database",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
    });
  const components = await validateComponents(
    root,
    m,
    createTransport(sources, () => auth.getClient()),
    PREVIOUS,
    PUBLISHED_COMPONENT_BASELINE,
  );
  return { ...(await snapshot(root, m)), rules, components };
}
async function main() {
  const ctx = context(),
    dir = evidenceDir(),
    root = candidateDir(),
    policy = await loadPolicy();
  await mkdir(dir, { recursive: true });
  const m = await verifyCandidate(root, ctx.revision);
  assert(
    m.payloadHash === process.env.APPROVED_APPLICATION_PAYLOAD,
    "PUBLIC_APP_REVIEWED_PAYLOAD_REQUIRED",
  );
  const mode = process.argv[2],
    file = path.join(dir, SUBJECT);
  if (mode === "precheck") {
    const old = await precheck("release-public-app");
    validateCandidateDelta(old.manifest, m, policy);
    const prior = await downloadInput(
      JOURNAL_RUN,
      JOURNAL_ARTIFACT,
      JOURNAL_DIGEST,
      APP_REVISION,
      `deployment-${APP_REVISION}-1`,
      "failure",
    );
    await symlink(
      path.resolve("node_modules"),
      path.join(path.dirname(old.candidate), "node_modules"),
      "dir",
    );
    await writeFile(
      process.env.GITHUB_ENV,
      `PUBLIC_APP_PRIOR_CANDIDATE=${old.candidate}\nPUBLIC_APP_PRIOR_JOURNAL=${prior.dir}\n`,
      { flag: "a" },
    );
    return;
  }
  const old = await oldInputs();
  validateCandidateDelta(old.m, m, policy);
  validateRetentionHostingConfig(
    JSON.parse(await readFile(path.join(old.root, "firebase.json"))),
    JSON.parse(await readFile(path.join(root, "firebase.json"))),
  );
  const retention = hostingRetention(old.m, m);
  ctx.retention = retention.contract;
  const parseEnv = (text) =>
    Object.fromEntries(
      text
        .trimEnd()
        .split("\n")
        .map((line) => {
          const i = line.indexOf("=");
          return [line.slice(0, i), line.slice(i + 1)];
        }),
    );
  const priorEnv = parseEnv(
    await readFile(path.join(old.root, "runtime/backend.env"), "utf8"),
  );
  const desiredEnv = parseEnv(
    await readFile(path.join(root, "runtime/backend.env"), "utf8"),
  );
  assert(
    canonical(desiredEnv) ===
      canonical({
        ...priorEnv,
        STUDIO_ENABLED: "true",
        LEARNER_PROGRESS_ENABLED: "true",
        LEARNER_PROGRESS_ACCESS_MODE: "public",
      }),
    "PUBLIC_APP_UNAPPROVED_RUNTIME_DELTA",
  );
  if (mode === "prepare") {
    const fresh = await freshPrior(root, m),
      now = Date.now();
    const i = {
      schemaVersion: 2,
      kind: "scoped-public-application-intent",
      project: "satsuniccode",
      revision: ctx.revision,
      runId: ctx.runId,
      runAttempt: ctx.runAttempt,
      payloadHash: m.payloadHash,
      policyHash: policyDigest(policy),
      previousHosting: PREVIOUS,
      authority: AUTHORITY,
      components: ["hosting-assets", "functions"],
      hostingRetention: retention.contract,
      activation: activation.SCOPED_ACTIVATION,
      noIamWrites: true,
      noRulesWrites: true,
      noIndexWrites: true,
      noRunnerCalls: true,
      e2e: "DEFERRED_NOT_PASSED",
      snapshotDigest: fresh.snapshotDigest,
      invariantDigest: sha256(canonical(fresh.invariant)),
      issuedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 7200000).toISOString(),
    };
    validatePublicIntent(i, ctx, m, policy);
    await writeFile(file, JSON.stringify(i, null, 2) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
    await saveJson(path.join(dir, "public-app-preflight.json"), fresh);
    return;
  }
  const bytes = await readFile(file),
    intent = validatePublicIntent(JSON.parse(bytes), ctx, m, policy);
  if (mode === "sign") {
    const fresh = JSON.parse(
      await readFile(path.join(dir, "public-app-preflight.json")),
    );
    assert(
      fresh.snapshotDigest === intent.snapshotDigest &&
        sha256(canonical(fresh.invariant)) === intent.invariantDigest,
      "PUBLIC_APP_PREPARED_DRIFT",
    );
    const envelope = await createKmsEnvelope(
      bytes,
      SUBJECT,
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
  assert(mode === "execute", "PUBLIC_APP_MODE_INVALID");
  const envelope = JSON.parse(await readFile(file + ".signature.json"));
  verifyKmsEnvelope(bytes, envelope, policy, ctx.revision);
  assert(
    envelope.message.subjectName === SUBJECT &&
      envelope.message.runId === ctx.runId &&
      envelope.message.runAttempt === ctx.runAttempt,
    "PUBLIC_APP_SIGNATURE_CONTEXT_INVALID",
  );
  const fresh = await freshPrior(root, m);
  assert(
    fresh.snapshotDigest === intent.snapshotDigest &&
      sha256(canonical(fresh.invariant)) === intent.invariantDigest,
    "PUBLIC_APP_FRESH_SNAPSHOT_DRIFT",
  );
  const state = {
    schemaVersion: 1,
    project: "satsuniccode",
    revision: ctx.revision,
    applicationRevision: m.revision,
    candidate: m.payloadHash,
    mode: "scoped-public-production",
    phase: "public-auth-editorial-profile",
    publicOrigin: "https://feedcode.me",
    intentDigest: sha256(bytes),
    status: "DEPLOYING",
    steps: [],
    previousHosting: PREVIOUS,
  };
  const persist = () => saveJson(path.join(dir, "journal.json"), state);
  await persist();
  const workspace = await prepareDeployWorkspace(root);
  try {
    await cp(
      path.join(root, "runtime/backend.env"),
      path.join(workspace, "functions/.env.satsuniccode"),
    );
    await symlink(
      path.resolve("node_modules"),
      path.join(workspace, "functions/node_modules"),
      "dir",
    );
    const deploy = async (scope) => {
      validatePublicIntent(intent, ctx, m, policy);
      await firebaseDeploy(scope, workspace, {
        deadline: Date.parse(intent.expiresAt),
      });
    };
    await copyRetainedAssets(old.root, workspace, retention);
    await executeAssetCompatibleRollout(
      intent,
      {
        currentHosting,
        deploy,
        verifyHosting: () =>
          verifyHostingFiles(
            retention.files,
            m.revision,
            "https://feedcode.me",
          ),
        verifyBackendUnchanged: async () => {
          const unchanged = await snapshot(root, m);
          assert(
            unchanged.snapshotDigest === intent.snapshotDigest,
            "RETENTION_PRE_FUNCTION_BACKEND_DRIFT",
          );
        },
        verifyFunctions: async () => {
          const f = await verifyFunctions(m, root),
            s = await snapshot(root, m);
          assert(
            sha256(canonical(s.invariant)) === intent.invariantDigest,
            "PUBLIC_APP_POSTDEPLOY_SECURITY_DRIFT",
          );
          return f;
        },
        verifyRules: () => unchangedRules(root),
      },
      state,
      persist,
    );
    await verifyCandidate(root, ctx.revision);
    state.status = "DEPLOYED_PENDING_BROWSER";
    await persist();
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  main().catch((error) => {
    console.error(safeCode(error, "PUBLIC_APP_CONTINUATION_FAILED"));
    process.exitCode = 1;
  });
