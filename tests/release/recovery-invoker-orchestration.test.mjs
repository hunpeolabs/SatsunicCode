// Local cryptographic admission and provider doubles; no cloud qualification.
import test from "node:test";
import strict from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  readdir,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { loadPolicy, policyDigest } from "../../scripts/release/policy.mjs";
import {
  createKmsEnvelope,
  keyFingerprint,
} from "../../scripts/release/kms.mjs";
import {
  issueBootstrap,
  CLOSED_SERVICES,
} from "../../scripts/release/issue-bootstrap.mjs";
import { admitCandidate } from "../../scripts/release/admission.mjs";
import {
  completeRecoveryInvokers,
  verifyRecoveryInvokers,
} from "../../scripts/release/recovery-invokers.mjs";
import { sha256, canonical } from "../../scripts/release/core.mjs";
import { discoverInvokerMapping } from "../../scripts/release/recovery-invoker-map.mjs";
import { runtimeContractFor } from "../../scripts/release/runtime.mjs";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/failed-bootstrap-control-plane.json", import.meta.url),
  ),
);
const record = JSON.parse(
  await readFile(
    new URL("../../config/bootstrap-recovery.json", import.meta.url),
  ),
);
const fixed = Date.parse("2026-10-15T15:00:00Z");
const keys = generateKeyPairSync("rsa", { modulusLength: 3072 });
async function setup(t, active = false) {
  const fixed = Date.parse(
    active ? "2026-10-15T17:00:00Z" : "2026-10-15T15:00:00Z",
  );
  t.mock.timers.enable({ apis: ["Date"], now: fixed });
  const root = await mkdtemp(path.join(os.tmpdir(), "recovery-orchestration-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "config"));
  await mkdir(path.join(root, "runtime"));
  await mkdir(path.join(root, "functions/lib/functions/src"), {
    recursive: true,
  });
  const policy = await loadPolicy();
  // This archived closed-bootstrap fixture retains its original configuration.
  delete policy.scopedActivation;
  policy.configDigest = fixture.manifest.productionConfigHash;
  policy.provenance.publicKeyPem = keys.publicKey.export({
    type: "spki",
    format: "pem",
  });
  policy.provenance.keyFingerprint = keyFingerprint(
    policy.provenance.publicKeyPem,
  );
  await writeFile(
    path.join(root, "config/release-policy.json"),
    JSON.stringify(policy),
  );
  const manifest = structuredClone(fixture.manifest);
  manifest.releasePolicyHash = policyDigest(policy);
  await writeFile(
    path.join(root, "runtime/backend.env"),
    Object.entries(fixture.environment)
      .map(([k, v]) => k + "=" + v)
      .join("\n"),
  );
  await writeFile(
    path.join(root, "functions/lib/functions/src/index.js"),
    "module.exports=" +
      JSON.stringify(
        Object.fromEntries(
          Object.entries(record.declarations).map(([id, __endpoint]) => [
            id,
            { __endpoint },
          ]),
        ),
      ),
  );
  const context = {
    isGithubActions: true,
    repository: policy.repository,
    workflow: policy.workflow,
    ref: policy.ref,
    event: "workflow_dispatch",
    revision: manifest.revision,
    runId: 1,
    runAttempt: 1,
    actorAdmin: true,
    actor: "synthetic-local-test",
  };
  let proof = await issueBootstrap(
    manifest,
    policy,
    context,
    {
      stage: "qualify-bootstrap",
      approveClosedBootstrap: "true",
      approvedRevision: manifest.revision,
      approvedPayloadHash: manifest.payloadHash,
    },
    {
      project: "satsuniccode",
      billingEnabled: true,
      googleEnabled: true,
      dataProtectionVerified: true,
      requiredServices: CLOSED_SERVICES,
      functionCount: 0,
      secretValuesRead: 0,
      providerMutations: 0,
      paidCalls: 0,
      databaseUrl: record.databaseUrl,
      storageBucket: record.storageBucket,
    },
    { conclusion: "success", head_sha: manifest.revision, run_attempt: 1 },
    manifest.productionSourceHash,
    true,
    fixed,
  );
  // A local test key signs this fixture. It is never usable under production trust.
  proof.bindings.bootstrapContinuation = {
    schemaVersion: 1,
    kind: "reconciled-failed-create",
    recordHash:
      "51d41f1d9b0f732c1d4fadd0c33825cad66cdc6beec1a367295ef80760db28d0",
    snapshotDigest: record.snapshotDigest,
    priorRunId: record.priorRunId,
    priorRevision: record.priorRevision,
    payloadHash: manifest.payloadHash,
    failedFunctionCount: 76,
    invokerMappingHash: record.invokerMappingHash,
    recordExpiresAt: record.expiresAt,
  };
  if (active) {
    const { activePorts } = await import("./active-ports.mjs");
    const { reconcileActiveRecovery, requireActiveRecovery } =
      await import("../../scripts/release/active-recovery.mjs");
    const { ports } = activePorts();
    const handle = await reconcileActiveRecovery(
      manifest,
      process.cwd(),
      root,
      ports,
      undefined,
      fixed,
    );
    requireActiveRecovery(handle);
    const snapshot = {
      project: "satsuniccode",
      billingEnabled: true,
      googleEnabled: true,
      dataProtectionVerified: true,
      requiredServices: CLOSED_SERVICES,
      functionCount: 76,
      bootstrapActiveContinuation: handle,
      secretValuesRead: 0,
      providerMutations: 0,
      paidCalls: 0,
      databaseUrl: record.databaseUrl,
      storageBucket: record.storageBucket,
      readIdentity: "release-deployer@satsuniccode.iam.gserviceaccount.com",
    };
    const inputs = {
      stage: "qualify-bootstrap",
      approveClosedBootstrap: "true",
      approvedRevision: manifest.revision,
      approvedPayloadHash: manifest.payloadHash,
    };
    await strict.rejects(
      issueBootstrap(
        manifest,
        policy,
        context,
        inputs,
        { ...snapshot, bootstrapActiveContinuation: { ...handle } },
        { conclusion: "success", head_sha: manifest.revision, run_attempt: 1 },
        manifest.productionSourceHash,
        true,
        fixed,
      ),
      /HANDLE/,
    );
    proof = await issueBootstrap(
      manifest,
      policy,
      context,
      inputs,
      snapshot,
      { conclusion: "success", head_sha: manifest.revision, run_attempt: 1 },
      manifest.productionSourceHash,
      true,
      fixed,
    );
  }
  proof.assessment.runtimeBindingsDigest =
    proof.admission.scope.runtimeBindingsDigest = sha256(
      canonical(proof.bindings),
    );
  const env = {
    RELEASE_DIR: root,
    RELEASE_ADMISSION_REVISION: manifest.revision,
  };
  for (const [key, value, file] of [
    ["RELEASE_ADMISSION_FILE", proof.admission, "admission.json"],
    ["RELEASE_ASSESSMENT_FILE", proof.assessment, "assessment.json"],
    ["RELEASE_RUNTIME_BINDINGS_FILE", proof.bindings, "runtime-bindings.json"],
  ]) {
    const bytes = Buffer.from(JSON.stringify(value));
    const name = path.join(root, file);
    await writeFile(name, bytes);
    env[key] = name;
    if (key !== "RELEASE_RUNTIME_BINDINGS_FILE") {
      const envelope = await createKmsEnvelope(
        bytes,
        file,
        policy,
        context,
        async (msg) =>
          sign("sha256", msg, {
            key: keys.privateKey,
            padding: constants.RSA_PKCS1_PADDING,
          }).toString("base64"),
      );
      await writeFile(name + ".signature.json", JSON.stringify(envelope));
    }
  }
  const admission = await admitCandidate(manifest, root, env);
  return { root, manifest, admission };
}
function provider(options = {}) {
  const policies = new Map();
  let writes = 0,
    verified = 0;
  const requests = [];
  const ports = {
    verifyFunctions: async () => {
      verified++;
    },
    request: async (url, args = {}) => {
      requests.push({ url, method: args.method ?? "GET" });
      const id = url.match(/\/functions\/([^?]+)/)?.[1];
      if (id) {
        const service =
          "projects/satsuniccode/locations/us-central1/services/" +
          id.toLowerCase();
        const sa = runtimeContractFor(id).serviceAccount;
        return {
          name: `projects/satsuniccode/locations/us-central1/functions/${id}`,
          state: "ACTIVE",
          serviceConfig: {
            service,
            serviceAccountEmail: sa,
            uri: "https://" + id.toLowerCase() + ".example.invalid",
          },
          ...(id === "dispatchDsaExecutionV1"
            ? {
                eventTrigger: {
                  serviceAccountEmail: sa,
                  trigger:
                    "projects/satsuniccode/locations/asia-southeast1/triggers/dispatch",
                },
              }
            : {}),
        };
      }
      if (url.includes("eventarc.googleapis.com"))
        return {
          name: "projects/satsuniccode/locations/asia-southeast1/triggers/dispatch",
          serviceAccount: options.eventForeign
            ? "foreign"
            : runtimeContractFor("dispatchDsaExecutionV1").serviceAccount,
          destination: {
            cloudRun: {
              service: "dispatchdsaexecutionv1",
              region: "us-central1",
            },
          },
        };
      if (url.includes("cloudscheduler.googleapis.com"))
        return {
          httpTarget: {
            uri: "https://recoverdsaexecutionsv1.example.invalid",
            oidcToken: {
              serviceAccountEmail: options.schedulerForeign
                ? "foreign"
                : runtimeContractFor("recoverDsaExecutionsV1").serviceAccount,
            },
          },
        };
      const service = url.match(/\/services\/([^?:]+)/)?.[1];
      strict.ok(service, "unexpected provider URL");
      if (url.includes(":setIamPolicy")) {
        writes++;
        policies.set(service, structuredClone(args.body.policy));
        if (options.writeTimeout) throw Error("TIMEOUT");
        return args.body.policy;
      }
      if (url.includes(":getIamPolicy")) {
        if (options.ackReadFailure && writes) throw Error("READ_FAILED");
        let p = policies.get(service);
        if (!p) {
          const worker = [
            "dispatchdsaexecutionv1",
            "recoverdsaexecutionsv1",
          ].includes(service);
          p = {
            etag: "cas",
            bindings: options.noop
              ? [
                  {
                    role: "roles/run.invoker",
                    members: [
                      worker
                        ? "serviceAccount:" +
                          runtimeContractFor(
                            service === "dispatchdsaexecutionv1"
                              ? "dispatchDsaExecutionV1"
                              : "recoverDsaExecutionsV1",
                          ).serviceAccount
                        : "allUsers",
                    ],
                  },
                ]
              : [],
          };
          policies.set(service, p);
        }
        return structuredClone(p);
      }
      return {
        uid: options.uidDrift && writes ? "changed" : "uid-" + service,
        template: {
          serviceAccount: runtimeContractFor(
            service === "dispatchdsaexecutionv1"
              ? "dispatchDsaExecutionV1"
              : service === "recoverdsaexecutionsv1"
                ? "recoverDsaExecutionsV1"
                : "ordinary",
          ).serviceAccount,
        },
        invokerIamDisabled: false,
      };
    },
  };
  return {
    ports,
    policies,
    requests,
    get writes() {
      return writes;
    },
    get verified() {
      return verified;
    },
  };
}
test("untrusted object is denied before provider calls", async () => {
  const p = provider();
  await strict.rejects(
    completeRecoveryInvokers({ bindings: {} }, {}, "", p.ports, ""),
    /CRYPTOGRAPHIC/,
  );
  strict.equal(p.requests.length, 0);
});
test("actual crypto admission completes all source mappings and final read-only closure", async (t) => {
  const s = await setup(t),
    p = provider();
  const receipt = await completeRecoveryInvokers(
    s.admission,
    s.manifest,
    s.root,
    p.ports,
    path.join(s.root, "evidence"),
  );
  strict.equal(p.writes, 76);
  strict.equal(receipt.services.length, 76);
  const writes = p.writes;
  await verifyRecoveryInvokers(
    s.admission,
    s.manifest,
    s.root,
    p.ports,
    receipt,
  );
  strict.equal(p.writes, writes);
  p.policies.get("dispatchdsaexecutionv1").bindings[0].members.push("allUsers");
  await strict.rejects(
    verifyRecoveryInvokers(s.admission, s.manifest, s.root, p.ports, receipt),
    /PUBLIC_WORKER/,
  );
  strict.equal(p.writes, writes);
});
test("no-op closure performs no IAM writes and still reads every UID", async (t) => {
  const s = await setup(t),
    p = provider({ noop: true });
  const r = await completeRecoveryInvokers(
    s.admission,
    s.manifest,
    s.root,
    p.ports,
    path.join(s.root, "evidence"),
  );
  strict.equal(p.writes, 0);
  strict.equal(r.services.length, 76);
});
for (const [name, options, code] of [
  ["ACK then readback failure", { ackReadFailure: true }, /WRITE_UNKNOWN/],
  ["write timeout", { writeTimeout: true }, /WRITE_UNKNOWN/],
  ["UID drift after write", { uidDrift: true }, /WRITE_UNKNOWN/],
])
  test(name + " durably stops after one mutation", async (t) => {
    const s = await setup(t),
      p = provider(options);
    const evidence = path.join(s.root, "evidence");
    await strict.rejects(
      completeRecoveryInvokers(
        s.admission,
        s.manifest,
        s.root,
        p.ports,
        evidence,
      ),
      code,
    );
    strict.equal(p.writes, 1);
    const files = await readdir(evidence);
    const unknown = JSON.parse(
      await readFile(
        path.join(
          evidence,
          files.find((x) => x.endsWith(".unknown.json")),
        ),
        "utf8",
      ),
    );
    strict.equal(unknown.status, "UNKNOWN_STOP_NO_RETRY");
    strict.equal(unknown.furtherWrites, false);
    strict.ok(!Object.hasOwn(unknown.readback, "bindings"));
    strict.deepEqual(
      Object.keys(unknown.readback).sort(),
      options.ackReadFailure ? ["status"] : ["policySha256", "status"],
    );
    strict.equal(files.filter((x) => x.endsWith(".intent.json")).length, 1);
  });
for (const options of [{ eventForeign: true }, { schedulerForeign: true }])
  test(
    "wrong worker integration identity halts closure " +
      JSON.stringify(options),
    async (t) => {
      const s = await setup(t),
        p = provider(options);
      await strict.rejects(
        completeRecoveryInvokers(
          s.admission,
          s.manifest,
          s.root,
          p.ports,
          path.join(s.root, "evidence"),
        ),
        /IDENTITY|TARGET/,
      );
      strict.ok(p.writes < 76);
    },
  );
test("source map drift stops before any provider read or write", async (t) => {
  const s = await setup(t),
    p = provider();
  await writeFile(
    path.join(s.root, "functions/lib/functions/src/index.js"),
    "module.exports={}",
  );
  await strict.rejects(
    completeRecoveryInvokers(
      s.admission,
      s.manifest,
      s.root,
      p.ports,
      path.join(s.root, "evidence"),
    ),
    /INVENTORY/,
  );
  strict.equal(p.requests.length, 0);
});

test("relative workflow candidate directory resolves for endpoint discovery", async (t) => {
  const s = await setup(t);
  strict.equal(
    discoverInvokerMapping(path.relative(process.cwd(), s.root), s.manifest)
      .length,
    76,
  );
});

test("signed ACTIVE functions stage performs verification and invoker closure with zero Functions deploy/build calls", async (t) => {
  const s = await setup(t, true),
    p = provider({ noop: true });
  let deploys = 0;
  const { deployFunctionsStage } =
    await import("../../scripts/release/functions-stage.mjs");
  const result = await deployFunctionsStage(
    s.admission,
    s.manifest,
    s.root,
    {
      ...p.ports,
      firebaseDeploy: async () => {
        deploys++;
        throw Error("FUNCTIONS_DEPLOY_FORBIDDEN");
      },
    },
    path.join(s.root, "active-evidence"),
  );
  strict.equal(result.functionDeploySkipped, true);
  strict.equal(result.recoveryInvokers.services.length, 76);
  strict.equal(deploys, 0);
  strict.equal(p.writes, 0);
});
test("actual ACTIVE reconciliation -> issuer -> signed admission -> fresh preflight; drift denies before writes", async (t) => {
  const s = await setup(t, true),
    { activePorts } = await import("./active-ports.mjs"),
    a = activePorts(),
    { preflight } = await import("../../scripts/release/run.mjs");
  let mutations = 0;
  const raw = a.ports.request;
  a.ports.request = async (url, args = {}) => {
    if (args.method || args.body) {
      mutations++;
      throw Error("MUTATION_FORBIDDEN");
    }
    const u = new URL(url);
    if (u.hostname === "firebase.googleapis.com")
      return {
        projectId: "satsuniccode",
        projectNumber: "295420145391",
        state: "ACTIVE",
      };
    if (u.hostname === "cloudbilling.googleapis.com")
      return { billingEnabled: true };
    if (u.hostname === "identitytoolkit.googleapis.com")
      return { enabled: true };
    if (u.hostname === "storage.googleapis.com")
      return { projectNumber: "295420145391" };
    if (u.hostname === "firebasestorage.googleapis.com")
      return {
        name: "projects/satsuniccode/defaultBucket",
        bucket: {
          name: "projects/satsuniccode/buckets/" + record.storageBucket,
        },
      };
    return raw(url, args);
  };
  a.ports.listAll = async (url, field) =>
    field === "services"
      ? [...new Set([...CLOSED_SERVICES, "secretmanager.googleapis.com"])].map(
          (name) => ({ state: "ENABLED", config: { name } }),
        )
      : field === "instances"
        ? [{ state: "ACTIVE", databaseUrl: record.databaseUrl }]
        : field === "functions"
          ? a.s.functions
          : [];
  const env = {
    GITHUB_ACTIONS: "true",
    GITHUB_REF: "refs/heads/main",
    GITHUB_EVENT_NAME: "workflow_dispatch",
    RELEASE_STAGE: "deploy-bootstrap",
    RELEASE_DIR: s.root,
  };
  const before = Object.fromEntries(
    Object.keys(env).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, env);
  t.after(() => {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  const result = await preflight(
    s.admission.bindings,
    s.manifest,
    a.ports,
    s.admission,
  );
  strict.equal(result.previousFunctions.length, 76);
  strict.equal(a.sourceChecks, 1);
  strict.equal(a.journalChecks, 1);
  a.s.services[0].policy.etag = "drift";
  await strict.rejects(
    preflight(s.admission.bindings, s.manifest, a.ports, s.admission),
    /ACTIVE_PROVIDER_SNAPSHOT_DRIFT/,
  );
  strict.equal(mutations, 0);
  strict.equal(a.sourceChecks, 1);
});
