import { GoogleAuth } from "google-auth-library";
// Read-only completion of an already applied deployment. No deploy, IAM, index, rollback or data mutation calls.
import { readFile, writeFile, mkdir, symlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  precheck,
  APP_REVISION,
  PAYLOAD,
  ARTIFACT_ID,
  ARTIFACT_DIGEST,
  DATABASE,
  IDENTITY,
} from "./component-preflight.mjs";
import {
  downloadInput,
  readInputs,
  verifyRemainingEnvelope,
} from "./component-rollout.mjs";
import {
  JOURNAL_RUN,
  JOURNAL_ARTIFACT,
  JOURNAL_DIGEST,
  reconcileCompletedBackend,
} from "./remaining-backend.mjs";
import { loadPolicy } from "./policy.mjs";
import {
  assert,
  canonical,
  sha256,
  saveJson,
  verifyCandidate,
  safeCode,
} from "./core.mjs";
import {
  request,
  verifyFunctions,
  verifyIndexes,
  verifyRule,
  verifyHosting,
  currentHosting,
} from "./provider.mjs";
import { verifyClosedBootstrapRuntime } from "./bootstrap.mjs";
export const DEPLOYMENT_OPERATOR = "7d56ffbd63341090421ff598326c0da07a80c03d",
  DEPLOYMENT_RUN = 38783374465,
  DEPLOYMENT_ARTIFACT = 11996619397,
  DEPLOYMENT_DIGEST =
    "8c2da60e327c24c91eab1ddfb5d696ef76c894675165070c77c795415b80d605",
  HOSTING_VERSION = "sites/satsuniccode/versions/0e8c0794535f39b0";
export function validateAppliedJournal(j) {
  assert(
    j?.project === "satsuniccode" &&
      j.revision === DEPLOYMENT_OPERATOR &&
      j.applicationRevision === APP_REVISION &&
      j.candidate === PAYLOAD &&
      j.mode === "targeted-public-production" &&
      j.status === "PARTIAL_OR_FAILED" &&
      j.code === "HOSTING_FILE_COUNT_MISMATCH",
    "READBACK_PRIOR_DEPLOYMENT_INVALID",
  );
  assert(
    canonical(j.steps.map((s) => s.component)) ===
      canonical([
        "indexes",
        "functions",
        "firestore-rules",
        "storage-rules",
        "database-rules",
        "hosting",
      ]) &&
      j.steps.slice(0, 5).every((s) => s.status === "VERIFIED") &&
      j.steps[5].status === "UNKNOWN_OR_FAILED" &&
      j.steps[5].code === "HOSTING_FILE_COUNT_MISMATCH" &&
      j.steps[1].result.functionDeploySkipped === true &&
      j.steps[1].result.invokerWritesSkipped === true &&
      j.steps[1].result.functions.length === 76 &&
      j.steps[1].result.recoveryInvokers.services.length === 76 &&
      !j.recovery,
    "READBACK_PRIOR_STAGE_INVALID",
  );
  return true;
}
async function inputs() {
  const files = await readInputs(process.env.READBACK_DEPLOYMENT_DIR);
  validateAppliedJournal(files["journal.json"]);
  const policy = await loadPolicy(); // Signature binds exact original bytes; use the original file rather than reserialization.
  const original = await readFile(
    path.join(process.env.READBACK_DEPLOYMENT_DIR, "component-intent.json"),
  );
  verifyRemainingEnvelope(
    original,
    files["component-intent.json.signature.json"],
    policy,
    { revision: DEPLOYMENT_OPERATOR, runId: DEPLOYMENT_RUN, runAttempt: 1 },
  );
  assert(
    sha256(original) === files["journal.json"].intentDigest,
    "READBACK_INTENT_DIGEST_MISMATCH",
  );
  return { files, intent: JSON.parse(original), original };
}
async function main() {
  const env = process.env,
    dir = env.RELEASE_EVIDENCE_DIR;
  assert(
    env.RELEASE_STAGE === "verify-public-release" &&
      env.GITHUB_ACTIONS === "true" &&
      env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      env.GITHUB_REF === "refs/heads/main" &&
      env.APPROVED_OPERATOR_REVISION === env.GITHUB_SHA,
    "READBACK_CONTEXT_INVALID",
  );
  await mkdir(dir, { recursive: true });
  if (process.argv[2] === "precheck") {
    const app = await precheck("verify-public-release");
    const [applied, prior] = await Promise.all([
      downloadInput(
        DEPLOYMENT_RUN,
        DEPLOYMENT_ARTIFACT,
        DEPLOYMENT_DIGEST,
        DEPLOYMENT_OPERATOR,
        `targeted-production-${DEPLOYMENT_OPERATOR}-1`,
        "failure",
      ),
      downloadInput(
        JOURNAL_RUN,
        JOURNAL_ARTIFACT,
        JOURNAL_DIGEST,
        APP_REVISION,
        `deployment-${APP_REVISION}-1`,
        "failure",
      ),
    ]);
    validateAppliedJournal(applied.files["journal.json"]);
    await symlink(
      path.resolve("node_modules"),
      path.join(path.dirname(app.candidate), "node_modules"),
      "dir",
    );
    await writeFile(
      env.GITHUB_ENV,
      `COMPONENT_CANDIDATE_DIR=${app.candidate}\nRELEASE_DIR=${app.candidate}\nREADBACK_DEPLOYMENT_DIR=${applied.dir}\nREADBACK_PRIOR_JOURNAL_DIR=${prior.dir}\n`,
      { flag: "a" },
    );
    await saveJson(path.join(dir, "input-provenance.json"), {
      operatorRevision: env.GITHUB_SHA,
      applicationRevision: APP_REVISION,
      applicationArtifact: ARTIFACT_ID,
      applicationArtifactDigest: ARTIFACT_DIGEST,
      deploymentOperatorRevision: DEPLOYMENT_OPERATOR,
      deploymentRun: DEPLOYMENT_RUN,
      deploymentArtifact: DEPLOYMENT_ARTIFACT,
      deploymentDigest: DEPLOYMENT_DIGEST,
      resourceMutations: 0,
    });
    return;
  }
  assert(process.argv[2] === "verify", "READBACK_MODE_INVALID");
  const { files, intent, original } = await inputs(),
    root = env.COMPONENT_CANDIDATE_DIR,
    m = await verifyCandidate(root, APP_REVISION);
  assert(m.payloadHash === PAYLOAD, "READBACK_PAYLOAD_MISMATCH");
  await verifyClosedBootstrapRuntime(root);
  const client = await new GoogleAuth({
    scopes: [
      "https://www.googleapis.com/auth/cloud-platform",
      "https://www.googleapis.com/auth/firebase.database",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
  }).getClient();
  assert(
    client.getServiceAccountEmail?.() === IDENTITY,
    "READBACK_ACTUAL_IDENTITY_MISMATCH",
  );
  const before = await currentHosting();
  assert(before === HOSTING_VERSION, "READBACK_HOSTING_VERSION_DRIFT");
  const backend = await reconcileCompletedBackend(
    process.cwd(),
    root,
    m,
    await readInputs(env.READBACK_PRIOR_JOURNAL_DIR),
    {
      request: async (url, options = {}) => {
        assert(
          (options.method ?? "GET") === "GET" && options.body === undefined,
          "READBACK_NON_GET_DENIED",
        );
        return request(url, options);
      },
      verifyFunctions,
      verifyIndexes,
    },
  );
  const firestore = await verifyRule(
      "cloud.firestore",
      path.join(root, "firestore.rules"),
    ),
    storage = await verifyRule(
      "firebase.storage/satsuniccode.firebasestorage.app",
      path.join(root, "storage.rules"),
    );
  const desired = JSON.parse(
      await readFile(path.join(root, "database.rules.json")),
    ),
    actual = await request(DATABASE + "/.settings/rules.json");
  assert(
    canonical(actual) === canonical(desired),
    "READBACK_DATABASE_MISMATCH",
  );
  const [host, publicHost] = await Promise.all([
    verifyHosting(m),
    verifyHosting(m, "https://feedcode.me"),
  ]);
  assert(
    host.version === HOSTING_VERSION &&
      publicHost.version === HOSTING_VERSION &&
      (await currentHosting()) === HOSTING_VERSION,
    "READBACK_HOSTING_VERSION_DRIFT",
  );
  const state = {
    schemaVersion: 1,
    project: "satsuniccode",
    revision: env.GITHUB_SHA,
    applicationRevision: APP_REVISION,
    deploymentOperatorRevision: DEPLOYMENT_OPERATOR,
    deploymentRun: DEPLOYMENT_RUN,
    candidate: PAYLOAD,
    mode: "targeted-public-production",
    phase: "four-component-continuation",
    status: "BOOTSTRAP_DEPLOYED_PENDING_ACCEPTANCE",
    resourceMutations: 0,
    intentDigest: sha256(original),
    observedAt: new Date().toISOString(),
    preflight: files["journal.json"].preflight,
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
      { component: "firestore-rules", status: "VERIFIED", result: firestore },
      { component: "storage-rules", status: "VERIFIED", result: storage },
      {
        component: "database-rules",
        status: "VERIFIED",
        result: { matched: true },
      },
      { component: "hosting", status: "VERIFIED", result: host },
      {
        component: "final-readback",
        status: "VERIFIED",
        result: {
          hostingVersion: HOSTING_VERSION,
          publicOrigin: "https://feedcode.me",
          publicAssets: publicHost.assets,
          providerManagedAssets: publicHost.managedAssets,
          backendWrites: 0,
          invokerWrites: 0,
          indexWrites: 0,
        },
      },
    ],
  };
  await saveJson(path.join(dir, "journal.json"), state);
  await saveJson(path.join(dir, "verified-deployment-intent.json"), intent);
  await saveJson(
    path.join(dir, "verified-deployment-intent.signature.json"),
    files["component-intent.json.signature.json"],
  );
  console.log("PUBLIC_PRODUCTION_READBACK_VERIFIED_ZERO_RESOURCE_WRITES");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error("PUBLIC_READBACK_BLOCKED_" + safeCode(error));
    process.exitCode = 1;
  }
}
