// Local auth/transport doubles; no token or provider calls.
import test from "node:test";
import strict from "node:assert/strict";
import { GoogleAuth } from "google-auth-library";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { parse } from "yaml";
import {
  request,
  managedSigningRequest,
  qualificationReadIdentity,
} from "../../scripts/release/provider.mjs";
import { managedSignature, crc32c } from "../../scripts/release/sign.mjs";
import {
  validateBootstrapApproval,
  precheckBootstrapQualification,
  validateQualificationReader,
} from "../../scripts/release/issue-bootstrap.mjs";
import { loadPolicy, policyDigest } from "../../scripts/release/policy.mjs";
const key =
  "projects/satsuniccode/locations/asia-southeast1/keyRings/production-release/cryptoKeys/readiness/cryptoKeyVersions/1";
function setup(
  t,
  identity = "release-deployer@satsuniccode.iam.gserviceaccount.com",
) {
  const old = {
    RELEASE_STAGE: process.env.RELEASE_STAGE,
    RELEASE_QUALIFICATION_READER: process.env.RELEASE_QUALIFICATION_READER,
  };
  Object.assign(process.env, {
    RELEASE_STAGE: "qualify-bootstrap",
    RELEASE_QUALIFICATION_READER:
      "release-deployer@satsuniccode.iam.gserviceaccount.com",
  });
  t.after(() => {
    for (const [k, v] of Object.entries(old))
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
  });
  const counts = { clients: 0, tokens: 0, requests: 0 };
  t.mock.method(GoogleAuth.prototype, "getClient", async () => {
    counts.clients++;
    return { getServiceAccountEmail: () => identity };
  });
  t.mock.method(GoogleAuth.prototype, "getAccessToken", async () => {
    counts.tokens++;
    return "synthetic-not-a-token";
  });
  t.mock.method(globalThis, "fetch", async () => {
    counts.requests++;
    return new Response('{"rules":{".read":false,".write":false}}', {
      status: 200,
    });
  });
  return counts;
}
for (const options of [
  { method: "POST" },
  { method: "PUT" },
  { method: "PATCH" },
  { method: "DELETE" },
  { method: "HEAD" },
  { method: "GET", body: null },
  { method: "GET", body: {} },
])
  test(
    "qualification transport denies before auth or network " +
      JSON.stringify(options),
    async (t) => {
      const c = setup(t);
      await strict.rejects(
        request("https://firestore.googleapis.com/v1/fixed", options),
        /NON_GET_FORBIDDEN/,
      );
      strict.deepEqual(c, { clients: 0, tokens: 0, requests: 0 });
    },
  );
test("missing or foreign reader fails before token and request", async (t) => {
  const c = setup(t, "foreign@example.invalid");
  await strict.rejects(
    request("https://firestore.googleapis.com/v1/fixed"),
    /IDENTITY_MISMATCH/,
  );
  strict.equal(c.tokens, 0);
  strict.equal(c.requests, 0);
  delete process.env.RELEASE_QUALIFICATION_READER;
  await strict.rejects(
    request("https://firestore.googleapis.com/v1/fixed"),
    /READER_REQUIRED/,
  );
  strict.equal(c.clients, 1);
});
test("scoped reader retains exact raw baseline GET", async (t) => {
  const c = setup(t);
  const result = await request(
    "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app/.settings/rules.json",
    { binary: true },
  );
  strict.equal(result.toString(), '{"rules":{".read":false,".write":false}}');
  strict.equal(c.tokens, 1);
  strict.equal(c.requests, 1);
});
test("write-capable reader cannot use separate managed signing route", async (t) => {
  const c = setup(t);
  await strict.rejects(
    managedSignature(Buffer.from("subject"), key),
    /MANAGED_SIGNER_IDENTITY_REQUIRED/,
  );
  strict.equal(c.tokens, 0);
  strict.equal(c.requests, 0);
});
test("separate actual managedSignature path works under signer despite qualification stage", async (t) => {
  const c = setup(t, "release-signer@satsuniccode.iam.gserviceaccount.com");
  delete process.env.RELEASE_QUALIFICATION_READER;
  const signature = Buffer.alloc(384, 1);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    c.requests++;
    strict.equal(
      url,
      "https://cloudkms.googleapis.com/v1/" + key + ":asymmetricSign",
    );
    strict.equal(options.method, "POST");
    return new Response(
      JSON.stringify({
        name: key,
        verifiedDigestCrc32c: true,
        signature: signature.toString("base64"),
        signatureCrc32c: String(crc32c(signature)),
      }),
    );
  });
  strict.equal(
    await managedSignature(Buffer.from("subject"), key),
    signature.toString("base64"),
  );
  strict.equal(c.tokens, 1);
  strict.equal(c.requests, 1);
});
test("signing transport rejects other APIs and body shape before credentials", async (t) => {
  const c = setup(t, "release-signer@satsuniccode.iam.gserviceaccount.com");
  await strict.rejects(
    managedSigningRequest("https://firestore.googleapis.com/v1/fixed", {
      method: "POST",
      body: {},
    }),
    /SIGNING_REQUEST_INVALID/,
  );
  await strict.rejects(
    managedSigningRequest(
      "https://cloudkms.googleapis.com/v1/" + key + ":asymmetricSign",
      { method: "POST", body: { raw: "secret" } },
    ),
    /SIGNING_REQUEST_INVALID/,
  );
  strict.deepEqual(c, { clients: 0, tokens: 0, requests: 0 });
});
test("pre-auth approval rejects nonadmin, stale quality, missing approval and wrong source binding", async () => {
  const p = await loadPolicy();
  delete p.scopedActivation;
  const m = {
    project: p.project,
    revision: "a".repeat(40),
    payloadHash: "b".repeat(64),
    releasePolicyHash: policyDigest(p),
    productionConfigHash: p.configDigest,
  };
  const context = {
    repository: p.repository,
    ref: p.ref,
    event: "workflow_dispatch",
    revision: m.revision,
    actorAdmin: true,
    runAttempt: 1,
  };
  const inputs = {
    stage: "qualify-bootstrap",
    approveClosedBootstrap: "true",
    approvedRevision: m.revision,
    approvedPayloadHash: m.payloadHash,
  };
  const quality = {
    conclusion: "success",
    head_sha: m.revision,
    run_attempt: 1,
  };
  validateBootstrapApproval(m, p, context, inputs, quality);
  strict.throws(() =>
    validateBootstrapApproval(
      m,
      p,
      { ...context, actorAdmin: false },
      inputs,
      quality,
    ),
  );
  strict.throws(() =>
    validateBootstrapApproval(
      m,
      p,
      context,
      { ...inputs, approveClosedBootstrap: "false" },
      quality,
    ),
  );
  strict.throws(() =>
    validateBootstrapApproval(
      m,
      p,
      context,
      { ...inputs, approvedRevision: "c".repeat(40) },
      quality,
    ),
  );
  strict.throws(() =>
    validateBootstrapApproval(m, p, context, inputs, {
      ...quality,
      head_sha: "d".repeat(40),
    }),
  );
  strict.throws(() =>
    validateBootstrapApproval(
      { ...m, productionConfigHash: "e".repeat(64) },
      p,
      context,
      inputs,
      quality,
    ),
  );
});
test("workflow validates before credentials, selects only reviewed recovery identity and keeps signer separate", async () => {
  const w = parse(
    await readFile(
      new URL("../../.github/workflows/release.yml", import.meta.url),
      "utf8",
    ),
  );
  const steps = w.jobs["bootstrap-qualification"].steps;
  const pre = steps.findIndex(
    (s) => s.run === "node scripts/release/issue-bootstrap.mjs precheck",
  );
  const auth = steps.findIndex(
    (s) => s.name === "Scoped prerequisite reads with approved identity",
  );
  const read = steps.findIndex(
    (s) => s.run === "node scripts/release/issue-bootstrap.mjs",
  );
  strict.ok(pre >= 0 && pre < auth && auth < read);
  strict.equal(
    steps[auth].with.service_account,
    "${{ steps.qualification-inputs.outputs.recovery == 'true' && vars.GCP_DEPLOY_SERVICE_ACCOUNT || vars.GCP_QUALIFICATION_SERVICE_ACCOUNT }}",
  );
  strict.equal(
    steps[read].env.RELEASE_QUALIFICATION_READER,
    "${{ steps.qualification-inputs.outputs.reader }}",
  );
  strict.equal(
    steps.find((s) => s.name === "Managed signing identity").with
      .service_account,
    "${{ vars.GCP_RELEASE_SIGNER_SERVICE_ACCOUNT }}",
  );
});

test("pre-auth recovery/pristine selection and source/closed/record denial do not obtain Google credentials", async (t) => {
  const c = setup(t);
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-10-15T15:00:00Z"),
  });
  const p = await loadPolicy();
  const m = JSON.parse(
    await readFile(
      new URL(
        "./fixtures/failed-bootstrap-control-plane.json",
        import.meta.url,
      ),
    ),
  ).manifest;
  // Preserve the exact archived closed policy; current scoped admission is separate.
  delete p.scopedActivation;
  delete p.bootstrap.secretVersions;
  p.configDigest = m.productionConfigHash;
  const context = {
    repository: p.repository,
    ref: p.ref,
    event: "workflow_dispatch",
    revision: m.revision,
    actorAdmin: true,
    runAttempt: 1,
  };
  const inputs = {
    stage: "qualify-bootstrap",
    approveClosedBootstrap: "true",
    approvedRevision: m.revision,
    approvedPayloadHash: m.payloadHash,
  };
  const quality = {
    conclusion: "success",
    head_sha: m.revision,
    run_attempt: 1,
  };
  const args = {
    manifest: m,
    policy: p,
    context,
    inputs,
    quality,
    sourceHash: m.productionSourceHash,
    closedRuntime: true,
  };
  const failedRoot = await mkdtemp(path.join(os.tmpdir(), "failed-precheck-"));
  t.after(() => rm(failedRoot, { recursive: true, force: true }));
  await mkdir(path.join(failedRoot, "config"));
  await writeFile(
    path.join(failedRoot, "config/bootstrap-recovery.json"),
    await readFile(
      new URL("../../config/bootstrap-recovery.json", import.meta.url),
    ),
  );
  const recovery = await precheckBootstrapQualification({
    ...args,
    root: failedRoot,
  });
  strict.equal(
    recovery.reader,
    "release-deployer@satsuniccode.iam.gserviceaccount.com",
  );
  strict.equal(recovery.recovery, true);
  const root = await mkdtemp(path.join(os.tmpdir(), "pristine-precheck-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  strict.deepEqual(await precheckBootstrapQualification({ ...args, root }), {
    recovery: false,
    reader: "release-qualifier@satsuniccode.iam.gserviceaccount.com",
  });
  await strict.rejects(
    precheckBootstrapQualification({ ...args, sourceHash: "wrong" }),
  );
  await strict.rejects(
    precheckBootstrapQualification({ ...args, closedRuntime: false }),
  );
  await strict.rejects(
    precheckBootstrapQualification({
      ...args,
      context: { ...context, actorAdmin: false },
    }),
  );
  await mkdir(path.join(root, "config"));
  await writeFile(path.join(root, "config/bootstrap-recovery.json"), "{}");
  await strict.rejects(
    precheckBootstrapQualification({ ...args, root }),
    /RECORD_HASH/,
  );
  strict.deepEqual(c, { clients: 0, tokens: 0, requests: 0 });
});
test("normal automatic signing retains dedicated key transport", async (t) => {
  const c = setup(t, "release-signer@satsuniccode.iam.gserviceaccount.com");
  process.env.RELEASE_STAGE = "automatic";
  delete process.env.RELEASE_QUALIFICATION_READER;
  const signature = Buffer.alloc(384, 2);
  t.mock.method(globalThis, "fetch", async () => {
    c.requests++;
    return new Response(
      JSON.stringify({
        name: key,
        verifiedDigestCrc32c: true,
        signature: signature.toString("base64"),
        signatureCrc32c: String(crc32c(signature)),
      }),
    );
  });
  strict.equal(
    await managedSignature(Buffer.from("automatic subject"), key),
    signature.toString("base64"),
  );
  strict.equal(c.requests, 1);
});

test("swapped pristine or recovery reader rejects before Google credential access", async (t) => {
  const c = setup(t);
  for (const [reader, selected] of [
    [
      "release-deployer@satsuniccode.iam.gserviceaccount.com",
      "release-qualifier@satsuniccode.iam.gserviceaccount.com",
    ],
    [
      "release-qualifier@satsuniccode.iam.gserviceaccount.com",
      "release-deployer@satsuniccode.iam.gserviceaccount.com",
    ],
  ])
    strict.throws(
      () =>
        validateQualificationReader(
          { reader },
          { RELEASE_QUALIFICATION_READER: selected },
        ),
      /READER_SELECTION/,
    );
  strict.deepEqual(c, { clients: 0, tokens: 0, requests: 0 });
});
