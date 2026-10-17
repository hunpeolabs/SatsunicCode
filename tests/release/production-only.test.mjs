import test from "node:test";
import strict from "node:assert/strict";
import {
  readFile,
  mkdtemp,
  writeFile,
  mkdir,
  rm,
  readdir,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { parse } from "yaml";
import {
  loadPolicy,
  validatePolicy,
  assertWorkflowSupport,
  policyDigest,
} from "../../scripts/release/policy.mjs";
import {
  prepareProof,
  refreshCandidateAssessment,
} from "../../scripts/release/produce.mjs";
import { qualificationReport } from "../../scripts/release/qualify.mjs";
import { checkAssessment } from "../../scripts/release/evidence.mjs";
import {
  CLOSED_FLAGS,
  BOOTSTRAP_CHECKS,
  validateBootstrapBindings,
  verifyClosedBootstrapRuntime,
} from "../../scripts/release/bootstrap.mjs";
import { validateProofMetadata } from "../../scripts/release/proof-reference.mjs";
import { acquireEvidence } from "../../scripts/release/acquire.mjs";
import { validatePostdeployAssessment } from "../../scripts/release/finalize.mjs";
import { crc32c, managedSignature } from "../../scripts/release/sign.mjs";
import {
  canonical,
  sha256,
  REQUIRED_CHECKS,
  saveJson,
} from "../../scripts/release/core.mjs";
const policy = await loadPolicy();
const manifest = {
  schemaVersion: 1,
  project: policy.project,
  revision: "a".repeat(40),
  payloadHash: "b".repeat(64),
  productionConfigHash: policy.configDigest,
  productionSourceHash: "c".repeat(64),
  runnerSourceHash: "d".repeat(64),
  releasePolicyHash: policyDigest(policy),
};
function bootstrapAssessment() {
  const report = prepareProof(manifest, { ...policy, mode: "bootstrap" });
  for (const [name, level] of Object.entries(BOOTSTRAP_CHECKS))
    report.predeployChecks[name] = {
      status: "PASSED",
      level,
      evidenceDigest: "e".repeat(64),
    };
  return report;
}
function bindings() {
  return {
    schemaVersion: 2,
    phase: "bootstrap-predeploy",
    project: policy.project,
    payloadHash: manifest.payloadHash,
    issuedAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 100000).toISOString(),
    runner: null,
    maxPaidCalls: 0,
    credentialAccessApproved: false,
    activation: "closed",
    requiredSecrets: [],
    requiredServices: ["firestore.googleapis.com"],
    databaseUrl: "https://satsuniccode-default-rtdb.firebaseio.com",
    storageBucket: "satsuniccode.firebasestorage.app",
    rollbackHostingCompatible: true,
    recovery: {
      strategy: "safe-off-roll-forward",
      approvedBy: "synthetic-test-only",
      evidence: "https://example.invalid/plan",
      previousBackend: null,
    },
  };
}
test("production only and explicit Gemini deferral are authoritative", async () => {
  strict.equal(policy.qualification.project, policy.project);
  strict.equal(policy.qualification.environment, "production-only");
  strict.deepEqual(policy.deferredCapabilities, ["gemini"]);
  strict.ok(!REQUIRED_CHECKS.includes("gemini"));
  const report = await qualificationReport(manifest, policy);
  strict.ok(!report.blockers.includes("GEMINI_MODEL_POLICY_REQUIRED"));
  strict.deepEqual(report.deferredCapabilities, ["gemini"]);
  const changed = structuredClone(policy);
  changed.qualification.project = "staging";
  strict.throws(() => validatePolicy(changed), /PRODUCTION_ONLY/);
  changed.qualification.project = policy.project;
  changed.deferredCapabilities.push("privacy");
  strict.throws(() => validatePolicy(changed), /CURRENT_PHASE_SCOPE/);
});
test("closed bootstrap permits only predeploy proof, never invents full acceptance", () => {
  const report = bootstrapAssessment();
  strict.equal(checkAssessment(report, manifest, report.policyHash), report);
  const falseFull = structuredClone(report);
  falseFull.checks.authentication = { status: "PASSED", level: "production" };
  strict.throws(
    () => checkAssessment(falseFull, manifest, falseFull.policyHash),
    /BOOTSTRAP_CANNOT_CLAIM_FULL/,
  );
  const missing = structuredClone(report);
  delete missing.checks.privacy;
  strict.throws(
    () => checkAssessment(missing, manifest, missing.policyHash),
    /BOOTSTRAP_CANNOT_CLAIM_FULL/,
  );
  const wrongLevel = structuredClone(report);
  wrongLevel.predeployChecks.providerPrerequisites.level = "source";
  strict.throws(
    () => checkAssessment(wrongLevel, manifest, wrongLevel.policyHash),
    /BOOTSTRAP_PROVIDERPREREQUISITES/,
  );
});
test("closed bootstrap rejects credentials, paid calls, wrong resources and invented backend rollback", () => {
  strict.equal(
    validateBootstrapBindings(bindings(), manifest).activation,
    "closed",
  );
  for (const mutate of [
    (x) => (x.maxPaidCalls = 1),
    (x) => (x.credentialAccessApproved = true),
    (x) => (x.runner = {}),
    (x) => (x.requiredSecrets = ["SECRET"]),
    (x) => (x.storageBucket = "other.appspot.com"),
    (x) => (x.databaseUrl = "https://other.firebaseio.com"),
    (x) => (x.recovery.previousBackend = "fake"),
  ]) {
    const value = bindings();
    mutate(value);
    strict.throws(() => validateBootstrapBindings(value, manifest));
  }
});
test("candidate closed flags must be observed from immutable runtime bytes", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "closed-config-"));
  try {
    await mkdir(path.join(root, "runtime"));
    const lines = CLOSED_FLAGS.map((key) => `${key}=false`)
      .concat("RECAPTCHA_MODE=off", "LEARNER_PROGRESS_ACCESS_MODE=closed")
      .join("\n");
    await writeFile(path.join(root, "runtime/backend.env"), lines);
    await verifyClosedBootstrapRuntime(root);
    await writeFile(
      path.join(root, "runtime/backend.env"),
      lines.replace(
        "LEARNER_PROGRESS_ENABLED=false",
        "LEARNER_PROGRESS_ENABLED=true",
      ),
    );
    await strict.rejects(
      verifyClosedBootstrapRuntime(root),
      /BOOTSTRAP_ACTIVATION_FORBIDDEN/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
const reference = {
  kind: "github-attestation",
  artifactName: "bootstrap-approved",
  runId: 10,
  artifactId: 20,
  revision: manifest.revision,
};
const goodRun = {
  id: 10,
  status: "completed",
  conclusion: "success",
  event: "workflow_dispatch",
  head_branch: "main",
  head_sha: manifest.revision,
  head_repository: { full_name: policy.repository },
  path: policy.workflow,
};
const goodArtifact = {
  id: 20,
  name: "bootstrap-approved",
  expired: false,
  expires_at: new Date(Date.now() + 86400000).toISOString(),
  workflow_run: { id: 10, head_sha: manifest.revision },
  size_in_bytes: 1024,
};
test("proof metadata rejects wrong ID, source, repository, ref, expiry and failed run", () => {
  validateProofMetadata(reference, policy, goodRun, goodArtifact);
  for (const mutate of [
    (x) => (x.event = "pull_request"),
    (x) => (x.head_branch = "other"),
    (x) => (x.head_sha = "f".repeat(40)),
    (x) => (x.head_repository = { full_name: "other/repo" }),
    (x) => (x.conclusion = "failure"),
  ]) {
    const run = structuredClone(goodRun);
    mutate(run);
    strict.throws(
      () => validateProofMetadata(reference, policy, run, goodArtifact),
      /UNTRUSTED_PROOF_RUN/,
    );
  }
  for (const mutate of [
    (x) => (x.id = 21),
    (x) => (x.expired = true),
    (x) => (x.name = "different"),
    (x) => (x.workflow_run = { id: 10, head_sha: "f".repeat(40) }),
  ]) {
    const artifact = structuredClone(goodArtifact);
    mutate(artifact);
    strict.throws(
      () => validateProofMetadata(reference, policy, goodRun, artifact),
      /PROOF_ARTIFACT/,
    );
  }
});
for (const extra of [false, true])
  test(`exact numeric artifact download and bounded ZIP inventory: extra=${extra}`, async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "proof-archive-"));
    const execute = promisify(execFile);
    let endpoint;
    try {
      const source = path.join(root, "source");
      await mkdir(source);
      for (const file of [
        "admission.json",
        "assessment.json",
        "runtime-bindings.json",
      ])
        await saveJson(path.join(source, file), { project: policy.project });
      if (extra) await writeFile(path.join(source, "unexpected.json"), "{}");
      const archive = path.join(root, "fixture.zip");
      execFileSync("zip", ["-q", archive, ...(await readdir(source))], {
        cwd: source,
      });
      const bytes = await readFile(archive);
      const port = async (command, args, options) => {
        if (command === "unzip") return execute(command, args, options);
        strict.equal(command, "gh");
        strict.equal(args[0], "api");
        if (args[1].endsWith("/runs/10"))
          return { stdout: JSON.stringify(goodRun) };
        if (args[1].endsWith("/artifacts/20"))
          return {
            stdout: JSON.stringify({
              ...goodArtifact,
              size_in_bytes: bytes.length,
            }),
          };
        strict.equal(
          args[1],
          `repos/${policy.repository}/actions/artifacts/20/zip`,
        );
        endpoint = args[1];
        return { stdout: bytes };
      };
      const p = {
          ...policy,
          mode: "bootstrap",
          bootstrap: {
            kind: "github-attestation",
            artifactName: reference.artifactName,
          },
          provenance: { ...policy.provenance, adapter: "github" },
        },
        selector = {
          RELEASE_PROOF_RUN_ID: "10",
          RELEASE_PROOF_ARTIFACT_ID: "20",
          RELEASE_PROOF_REVISION: manifest.revision,
        };
      if (extra)
        await strict.rejects(
          acquireEvidence(p, path.join(root, "fetched"), port, selector),
          /UNEXPECTED_PROOF_BUNDLE_CONTENT/,
        );
      else {
        const files = await acquireEvidence(
          p,
          path.join(root, "fetched"),
          port,
          selector,
        );
        strict.equal(
          JSON.parse(await readFile(files.RELEASE_ADMISSION_FILE, "utf8"))
            .project,
          policy.project,
        );
        strict.equal(files.RELEASE_ADMISSION_REVISION, manifest.revision);
      }
      strict.ok(endpoint.endsWith("/20/zip"));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
test("postdeploy full acceptance must bind the actual journal and observation time", () => {
  const journal = {
    project: manifest.project,
    revision: manifest.revision,
    candidate: manifest.payloadHash,
    status: "SMOKE_PASSED_PENDING_ACCEPTANCE",
    deployedAt: new Date(Date.now() - 10000).toISOString(),
    steps: [],
  };
  const report = {
    ...prepareProof(manifest, policy),
    phase: "production-acceptance",
    deploymentJournalDigest: sha256(canonical(journal)),
    checks: Object.fromEntries(
      REQUIRED_CHECKS.map((name) => [
        name,
        {
          status: "PASSED",
          level: "production",
          evidenceDigest: "e".repeat(64),
        },
      ]),
    ),
  };
  validatePostdeployAssessment(report, manifest, policyDigest(policy), journal);
  const changed = structuredClone(journal);
  changed.steps.push({ component: "changed" });
  strict.throws(
    () =>
      validatePostdeployAssessment(
        report,
        manifest,
        policyDigest(policy),
        changed,
      ),
    /POSTDEPLOY_EVIDENCE_BINDING/,
  );
  const stale = structuredClone(report);
  stale.issuedAt = new Date(Date.now() - 20000).toISOString();
  strict.throws(
    () =>
      validatePostdeployAssessment(
        stale,
        manifest,
        policyDigest(policy),
        journal,
      ),
    /POSTDEPLOY_EVIDENCE_BINDING/,
  );
  const unqualified = prepareProof(manifest, policy);
  strict.throws(
    () =>
      validatePostdeployAssessment(
        unqualified,
        manifest,
        policyDigest(policy),
        journal,
      ),
    /POSTDEPLOY_ACCEPTANCE/,
  );
});
test("proof repackaging does not reset stale observations", () => {
  const report = bootstrapAssessment(),
    p = { ...policy, mode: "bootstrap" };
  report.expiresAt = "2020-01-01T00:00:00.000Z";
  strict.throws(
    () => refreshCandidateAssessment(report, manifest, p),
    /ASSESSMENT_NOT_FRESH/,
  );
});
test("KMS signing validates response integrity before accepting any signature", async () => {
  strict.equal(crc32c(Buffer.from("123456789")), 0xe3069283);
  const key =
      "projects/satsuniccode/locations/asia-southeast1/keyRings/production-release/cryptoKeys/readiness/cryptoKeyVersions/1",
    signature = Buffer.alloc(384, 1).toString("base64");
  const port = async (url, options) => {
    strict.ok(url.endsWith(":asymmetricSign"));
    strict.equal(options.method, "POST");
    strict.ok(options.body.digestCrc32c);
    return {
      name: key,
      verifiedDigestCrc32c: true,
      signature,
      signatureCrc32c: String(crc32c(Buffer.from(signature, "base64"))),
    };
  };
  strict.equal(
    await managedSignature(Buffer.from("synthetic"), key, port),
    signature,
  );
  await strict.rejects(
    managedSignature(Buffer.from("synthetic"), key, async () => ({
      name: key,
      verifiedDigestCrc32c: false,
      signature,
    })),
    /KMS_SIGN_RESPONSE/,
  );
});

test("workflow has a nondeploying issuer and an explicit same-source bootstrap dispatch", async () => {
  const flow = parse(
    await readFile(
      new URL("../../.github/workflows/release.yml", import.meta.url),
      "utf8",
    ),
  );
  const eligible = (condition, event, mode, stage, ref = "refs/heads/main") => {
    const replaced = condition
      .replaceAll("always()", "true")
      .replaceAll("cancelled()", "false")
      .replaceAll("needs.verify.result", JSON.stringify("success"))
      .replaceAll("needs.candidate.result", JSON.stringify("success"))
      .replaceAll("needs.policy.result", JSON.stringify("success"))
      .replaceAll("github.event_name", JSON.stringify(event))
      .replaceAll("github.ref", JSON.stringify(ref))
      .replaceAll("needs.policy.outputs.mode", JSON.stringify(mode))
      .replaceAll("inputs.stage", JSON.stringify(stage));
    strict.ok(/^[a-z0-9_\/ ."'()&|=!-]+$/.test(replaced));
    return Function(`return (${replaced});`)();
  };
  strict.ok(flow.on.workflow_dispatch);
  const issuer = flow.jobs["bootstrap-qualification"];
  strict.equal(
    eligible(issuer.if, "workflow_dispatch", "bootstrap", "qualify-bootstrap"),
    true,
  );
  strict.equal(
    eligible(
      flow.jobs.production.if,
      "workflow_dispatch",
      "bootstrap",
      "qualify-bootstrap",
    ),
    false,
  );
  strict.equal(
    eligible(
      flow.jobs.production.if,
      "workflow_dispatch",
      "bootstrap",
      "deploy-bootstrap",
    ),
    true,
  );
  strict.equal(
    eligible(flow.jobs.production.if, "push", "bootstrap", "prepare"),
    false,
  );
  strict.equal(
    eligible(flow.jobs.production.if, "push", "automatic", "prepare"),
    true,
  );
  strict.equal(
    eligible(
      flow.jobs.production.if,
      "push",
      "automatic",
      "prepare",
      "refs/heads/other",
    ),
    false,
  );
  strict.equal(
    eligible(flow.jobs.production.if, "pull_request", "automatic", "prepare"),
    false,
  );
  strict.equal(
    eligible(flow.jobs.publish.if, "push", "bootstrap", "prepare"),
    false,
  );
  strict.ok(
    !issuer.steps.some((step) =>
      /release\/(run|recover|publish)\.mjs/.test(step.run ?? ""),
    ),
  );
});


test("workflow rejects unsupported automatic activation before emitting deploy outputs", async () => {
  strict.doesNotThrow(() => assertWorkflowSupport({ mode: "prepare" }));
  strict.doesNotThrow(() => assertWorkflowSupport({ mode: "bootstrap" }));
  const automatic = structuredClone(policy);
  automatic.mode = "automatic";
  automatic.baseline = automatic.bootstrap;
  automatic.bootstrap = null;
  automatic.qualification.credentialAccessApproved = true;
  strict.doesNotThrow(() => validatePolicy(automatic));
  const root = await mkdtemp(path.join(os.tmpdir(), "unsupported-automatic-"));
  try {
    await mkdir(path.join(root, "config"));
    await saveJson(path.join(root, "config/release-policy.json"), automatic);
    const output = path.join(root, "github-output");
    await writeFile(output, "");
    await strict.rejects(promisify(execFile)(process.execPath,
      [new URL("../../scripts/release/policy.mjs", import.meta.url).pathname],
      { cwd: root, env: { ...process.env, GITHUB_OUTPUT: output } }),
      (error) => error.code === 1 && error.stderr.trim() === "POSTDEPLOY_ACQUISITION_NOT_CONFIGURED");
    strict.equal(await readFile(output, "utf8"), "");
  } finally { await rm(root, { recursive: true, force: true }); }
});
