import test from "node:test";
import strict from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import {
  loadPolicy,
  validatePolicy,
  policyDigest,
  authorizePolicy,
} from "../../scripts/release/policy.mjs";
import {
  sha256,
  payloadDigest,
  saveJson,
} from "../../scripts/release/core.mjs";
import { environmentKeys } from "../../scripts/release/source-contract.mjs";
import { sourceContract } from "../../scripts/production-config.mjs";
import {
  verifySignedRecord,
  admissionFromHandle,
  preparedAssessment,
  checkAssessment,
  PREDICATE,
} from "../../scripts/release/evidence.mjs";
import { syntheticCandidate } from "./fixtures.mjs";
const shippedPolicy = await loadPolicy();
// Keep preparation denial tests independent of the currently shipped lifecycle.
const prepare = {
  ...structuredClone(shippedPolicy), mode: "prepare", bootstrap: null, baseline: null,
  qualification: { ...shippedPolicy.qualification, maxPaidCalls: 0,
    budgetApproved: false, providerMutationApproved: false, credentialAccessApproved: false },
};
delete prepare.scopedActivation;
validatePolicy(prepare);
const manifest = {
  project: prepare.project,
  revision: "a".repeat(40),
  payloadHash: "b".repeat(64),
  productionConfigHash: prepare.configDigest,
  productionSourceHash: "c".repeat(64),
  runnerSourceHash: "d".repeat(64),
};
const bootstrap = () => ({
  ...structuredClone(prepare),
  mode: "bootstrap",
  bootstrap: {
    kind: "github-attestation",
    artifactName: "bootstrap-approved",
  },
  provenance: {
    ...prepare.provenance,
    adapter: "github",
    entitlementVerified: true,
  },
  qualification: {
    ...prepare.qualification,
    budgetApproved: true,
    providerMutationApproved: true,
    credentialAccessApproved: false,
  },
});
const receipt = (policy) => ({
  kind: "bootstrap",
  project: manifest.project,
  revision: manifest.revision,
  payloadHash: manifest.payloadHash,
  policyHash: policyDigest(policy),
  issuedAt: new Date(Date.now() - 1000).toISOString(),
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  scope: {
    project: manifest.project,
    productionConfigHash: manifest.productionConfigHash,
    productionSourceHash: manifest.productionSourceHash,
    runnerSourceHash: manifest.runnerSourceHash,
    runtimeBindingsDigest: "e".repeat(64),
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
});
async function withSigned(record, policy, fn, mutate = (x) => x) {
  const root = await mkdtemp(path.join(os.tmpdir(), "v2-proof-"));
  try {
    const file = path.join(root, "receipt.json"),
      bytes = JSON.stringify(record);
    await writeFile(file, bytes);
    const run = async (command, args) => {
      strict.equal(command, "gh");
      strict.ok(args.includes("--deny-self-hosted-runners"));
      strict.ok(args.includes("--source-digest"));
      return {
        stdout: JSON.stringify(
          mutate([
            {
              verificationResult: {
                statement: {
                  predicateType: PREDICATE,
                  subject: [{ digest: { sha256: sha256(bytes) } }],
                },
              },
            },
          ]),
        ),
      };
    };
    const handle = await verifySignedRecord(
      file,
      policy,
      manifest.revision,
      run,
    );
    return await fn(handle);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
test("prepare never grants effects; forged handles never grant bootstrap", () => {
  strict.equal(authorizePolicy(prepare, manifest).allowed, false);
  for (const field of [
    "providerMutationApproved",
    "credentialAccessApproved",
    "budgetApproved",
  ]) {
    const p = structuredClone(prepare);
    p.qualification[field] = true;
    strict.throws(() => validatePolicy(p), /PREPARE_CANNOT/);
  }
  strict.throws(
    () => authorizePolicy(bootstrap(), manifest, { verified: true }),
    /CRYPTOGRAPHIC/,
  );
});
test("signed bootstrap is bound to candidate, scope and fresh authority", async () => {
  const p = bootstrap(),
    r = receipt(p);
  await withSigned(r, p, (h) =>
    strict.equal(authorizePolicy(p, manifest, h).allowed, true),
  );
  for (const [change, code] of [
    [(x) => (x.expiresAt = "2020-01-01T00:00:00Z"), "ADMISSION_NOT_FRESH"],
    [(x) => (x.payloadHash = "f".repeat(64)), "BOOTSTRAP_CANDIDATE"],
    [(x) => (x.scope.project = "wrong"), "ADMISSION_SCOPE"],
    [(x) => (x.scope.components = ["hosting"]), "ADMISSION_COMPONENT"],
    [(x) => (x.scope.budgetApproved = false), "ADMISSION_AUTHORITY"],
    [(x) => (x.scope.runtimeBindingsDigest = null), "ADMISSION_SCOPE"],
  ]) {
    const bad = structuredClone(r);
    change(bad);
    await withSigned(bad, p, (h) =>
      strict.throws(() => authorizePolicy(p, manifest, h), new RegExp(code)),
    );
  }
});
test("verifier rejects another subject and receipt source", async () => {
  const p = bootstrap();
  await strict.rejects(
    withSigned(
      receipt(p),
      p,
      () => {},
      (x) => {
        x[0].verificationResult.statement.subject[0].digest.sha256 = "0".repeat(
          64,
        );
        return x;
      },
    ),
    /ATTESTATION_SUBJECT/,
  );
  const r = receipt(p);
  r.revision = "b".repeat(40);
  await strict.rejects(
    withSigned(r, p, () => {}),
    /SIGNED_RECORD_BINDING/,
  );
  strict.throws(() => admissionFromHandle({}), /CRYPTOGRAPHIC/);
});
test("prepared report cannot pass qualification", () => {
  const report = preparedAssessment(manifest, policyDigest(prepare));
  strict.throws(
    () => checkAssessment(report, manifest, policyDigest(prepare)),
    /PRODUCTION_ACCEPTANCE_PHASE_REQUIRED/,
  );
  strict.ok(Object.values(report.checks).every((x) => x.status === "NOT_RUN"));
});
test("AST finds comments/computed env and rejects alias/dynamic access", () => {
  strict.deepEqual(
    environmentKeys(
      'const a = process /* comment */ .env["FOO"]; const b=import.meta["env"].BAR;',
      "x.ts",
    ),
    ["BAR", "FOO"],
  );
  strict.deepEqual(
    environmentKeys("const a=globalThis.process.env.FOO;", "x.ts"),
    ["FOO"],
  );
  for (const source of [
    "const e=process.env;",
    "const p=process; p.env.FOO;",
    "const x=process.env[key];",
    "const x=import.meta;",
    'import p from "node:process"; p.env.FOO;',
  ])
    strict.throws(() => environmentKeys(source, "x.ts"));
});
test("source discovery parses new env consumers without regex prefilter", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "v2-consumer-"));
  try {
    for (const folder of ["apps/web/src", "functions/src"])
      await saveJson(path.join(root, folder, "placeholder.json"), {});
    await writeFile(
      path.join(root, "apps/web/src/new.ts"),
      'const a=import.meta["env"].VITE_NEW;',
    );
    strict.ok((await sourceContract(root))["apps/web/src/new.ts"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("real prepare deploy and recovery CLI stop before any provider requests", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "v2-prepare-"));
  try {
    await saveJson(path.join(root, "config/release-policy.json"), prepare);
    const candidate = path.join(root, "candidate");
    const m = await syntheticCandidate(candidate);
    Object.assign(m, {
      releasePolicyHash: policyDigest(prepare),
      productionConfigHash: prepare.configDigest,
    });
    m.payloadHash = payloadDigest(m);
    await saveJson(path.join(candidate, "manifest.json"), m);
    const evidence = path.join(root, "evidence");
    const log = path.join(root, "requests.log");
    for (const file of ["run", "recover"]) {
      await saveJson(path.join(evidence, "journal.json"), {
        project: m.project,
        revision: m.revision,
        status: "BROWSER_FAILED",
        steps: [{ component: "hosting" }],
      });

      const result = spawnSync(
        process.execPath,
        [
          "--import",
          path.resolve("./tests/release/mock-hosting.mjs"),
          path.resolve(`scripts/release/${file}.mjs`),
        ],
        {
          encoding: "utf8",
          cwd: root,
          env: {
            ...process.env,
            RELEASE_DIR: candidate,
            RELEASE_EVIDENCE_DIR: evidence,
            GITHUB_SHA: m.revision,
            MOCK_REQUEST_LOG: log,
          },
        },
      );
      strict.equal(result.status, 1);
      const final = JSON.parse(
        await readFile(path.join(evidence, "journal.json"), "utf8"),
      );
      strict.equal(
        file === "run" ? final.code : final.recovery.code,
        file === "run"
          ? "PREPARE_MODE_CANNOT_DEPLOY"
          : "PREPARE_MODE_CANNOT_RECOVER",
      );
      await strict.rejects(readFile(log), /ENOENT/);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("forged admission cannot cross exported provider preflight boundary", async () => {
  const { preflight } = await import("../../scripts/release/run.mjs");
  let calls = 0;
  await strict.rejects(
    preflight(
      {},
      manifest,
      {
        request: async () => {
          calls++;
        },
      },
      { allowed: true, policy: { mode: "bootstrap" } },
    ),
    /CRYPTOGRAPHIC_ADMISSION_REQUIRED/,
  );
  strict.equal(calls, 0);
});
