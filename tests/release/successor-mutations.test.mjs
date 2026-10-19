// Offline protocol tests. No requests, real credentials, provider or deploy.
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { execFileSync } from "node:child_process";
import { gunzipSync } from "node:zlib";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import { keyFingerprint } from "../../scripts/release/kms.mjs";
import { publicDiscoveryPartition } from "../../scripts/release/successor-contract.mjs";
import { signSuccessorIntent } from "../../scripts/release/successor-lifecycle.mjs";
import {
  composeSuccessorHosting,
  readSuccessorHosting,
  successorMutationAdapter,
  successorHttp,
  verifySuccessorSourceArchive,
  planSuccessorMutationCheckpoints,
} from "../../scripts/release/successor-mutations.mjs";
const digest = (v) => sha256(canonical(v)),
  H = "a".repeat(64),
  revision = "b".repeat(40),
  now = Date.parse("2026-10-17T12:00:00Z");
const key = generateKeyPairSync("rsa", { modulusLength: 3072 }),
  pem = key.publicKey.export({ type: "spki", format: "pem" });
const policy = {
  mode: "bootstrap",
  project: "satsuniccode",
  repository: "phamhungptithcm/SatsunicCode",
  workflow: ".github/workflows/release.yml",
  ref: "refs/heads/main",
  provenance: {
    adapter: "kms",
    configured: true,
    algorithm: "RSA_SIGN_PKCS1_3072_SHA256",
    keyVersion:
      "projects/satsuniccode/locations/asia-southeast1/keyRings/production-release/cryptoKeys/readiness/cryptoKeyVersions/1",
    publicKeyPem: pem,
    keyFingerprint: keyFingerprint(pem),
  },
};
const context = {
  isGithubActions: true,
  repository: policy.repository,
  workflow: policy.workflow,
  ref: policy.ref,
  revision,
  runId: 20,
  runAttempt: 1,
};
const signer = async (b) =>
  sign("sha256", b, {
    key: key.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
const zip = execFileSync("python3", [
  "-c",
  "import io,zipfile,sys; b=io.BytesIO(); z=zipfile.ZipFile(b,'w'); z.writestr('index.js',b'fixture'); z.close(); sys.stdout.buffer.write(b.getvalue())",
]);
const sourceHash = digest([{ path: "index.js", sha256: sha256("fixture") }]);
const env = {
  GITHUB_ACTIONS: "true",
  GITHUB_REPOSITORY: policy.repository,
  GITHUB_REPOSITORY_ID: "1403508327",
  GITHUB_REF: policy.ref,
  GITHUB_WORKFLOW_REF: `${policy.repository}/${policy.workflow}@refs/heads/main`,
  GITHUB_EVENT_NAME: "workflow_dispatch",
  RELEASE_STAGE: "release-reviewed-successor",
  GITHUB_SHA: revision,
  GITHUB_RUN_ID: "20",
  GITHUB_RUN_ATTEMPT: "1",
};
async function fixture(change = () => {}) {
  const snapshot = {
    name: "sites/satsuniccode/versions/old123",
    config: {
      rewrites: [
        {
          source: "**",
          function: { functionId: "publicDiscovery", region: "us-central1" },
        },
      ],
    },
    files: { "/robots.txt": H },
  };
  const composition = composeSuccessorHosting(
    snapshot,
    { "/robots.txt": Buffer.from("old") },
    {
      "/robots.txt": Buffer.from("old"),
      "/assets/new-abcdefgh.js": Buffer.from("new"),
    },
  );
  const baseline = [
    "publicDiscovery",
    "getPublishedDsaV1",
    "getDsaExecutionCapabilitiesV1",
    "createDsaRunV1",
    "createDsaSubmissionV1",
    "getDsaExecutionJobV1",
    "cancelDsaExecutionV1",
    "dispatchDsaExecutionV1",
    "recoverDsaExecutionsV1",
  ].map((id) => ({
    id,
    region: "us-central1",
    sourceHash: sha256(id),
    configHash: H,
  }));
  const candidate = structuredClone(baseline);
  candidate[0].sourceHash = sourceHash;
  const admission = { candidateManifestHash: H, fixture: "synthetic-only" };
  const intent = {
    schemaVersion: 1,
    project: "satsuniccode",
    kind: "reviewed-successor-intent-v1",
    scope: "hosting-publicDiscovery-only",
    targets: ["hosting", "functions:publicDiscovery"],
    admissionHash: digest(admission),
    baselineHash: digest(baseline),
    partitionHash: digest(
      publicDiscoveryPartition(baseline, candidate, ["publicDiscovery"]),
    ),
    retentionHash: digest(composition.retention),
    authorityHash: H,
    payloadHash: H,
    revision,
    executionRunId: 20,
    executionRunAttempt: 1,
    previousHosting: snapshot.name,
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 60000).toISOString(),
  };
  const envelope = await signSuccessorIntent(
    intent,
    intent,
    policy,
    context,
    signer,
    now,
  );
  const events = [],
    calls = [],
    versions = new Map([[snapshot.name, { ...snapshot, status: "FINALIZED" }]]);
  const state = {
    live: snapshot.name,
    newName: "sites/satsuniccode/versions/new123",
    clock: now,
    operationDone: true,
    phase: "baseline",
  };
  const http = async (url, options = {}) => {
    const method = options.method ?? "GET";
    calls.push({ url, options });
    if (method !== "GET") {
      const fence = events.at(-1);
      assert.equal(fence.state, "INTENT");
      assert.equal(fence.urlHash, sha256(url));
      assert.equal(fence.method, method);
    }
    const u = new URL(url),
      p = u.pathname;
    if (u.hostname === "feedcode.me") return Buffer.from(composition.raw[p]);
    if (p.endsWith("/releases") && method === "GET")
      return { releases: [{ version: { name: state.live } }] };
    if (p.endsWith("/versions") && method === "POST") {
      versions.set(state.newName, {
        name: state.newName,
        config: options.body.config,
        files: {},
        status: "CREATED",
      });
      return { name: state.newName };
    }
    if (p.endsWith(":populateFiles")) {
      const v = versions.get(state.newName);
      Object.assign(v.files, options.body.files);
      return {
        uploadRequiredHashes: Object.keys(composition.objects),
        uploadUrl: `https://upload-firebasehosting.googleapis.com/upload/${state.newName}/files`,
      };
    }
    if (u.hostname === "upload-firebasehosting.googleapis.com") return {};
    if (p.endsWith("/releases") && method === "POST") {
      state.live = u.searchParams.get("versionName");
      return { name: "sites/satsuniccode/releases/fixture" };
    }
    if (u.hostname === "firebasehosting.googleapis.com") {
      const name = p.slice("/v1beta1/".length).replace(/\/files$/, "");
      const v = versions.get(name);
      assert.ok(v, url);
      if (p.endsWith("/files"))
        return {
          files:
            u.searchParams.get("status") === "EXPECTED"
              ? []
              : Object.entries(v.files).map(([path, hash]) => ({
                  path,
                  hash,
                  status: "ACTIVE",
                })),
        };
      if (method === "PATCH") v.status = options.body.status;
      return structuredClone(v);
    }
    if (p.endsWith(":generateUploadUrl"))
      return {
        uploadUrl:
          "https://storage.googleapis.com/fixture-bucket/source.zip?X-Goog-Signature=synthetic",
        storageSource: { bucket: "fixture-bucket", object: "source.zip" },
      };
    if (u.hostname === "storage.googleapis.com") {
      if (method === "PUT") {
        assert.equal(options.authenticated, false);
        assert.deepEqual(options.body, zip);
        return {};
      }
      return u.searchParams.get("alt") === "media"
        ? Buffer.from(zip)
        : { generation: "123" };
    }
    if (p.endsWith("/functions/publicDiscovery") && method === "PATCH") {
      state.phase = "candidate";
      return {
        name: "projects/satsuniccode/locations/us-central1/operations/fixture",
      };
    }
    if (p.includes("/operations/"))
      return { name: p.slice(4), done: state.operationDone };
    assert.fail(`unhandled synthetic request ${method} ${u.origin}${p}`);
  };
  const journal = {
    append: async (event) => {
      events.push(structuredClone(event));
      return { entryHash: digest(event), generation: String(events.length) };
    },
  };
  const input = {
    intent,
    expected: structuredClone(intent),
    envelope,
    policy,
    admission,
    composition,
    baseline,
    candidate,
    sourceZip: zip,
    sourceHash,
    http,
    journal,
    clock: () => state.clock,
    verifyFunctions: async (phase) => assert.equal(state.phase, phase),
  };
  const f = { input, state, calls, events, versions, composition };
  change(f);
  f.adapter = successorMutationAdapter(input);
  return f;
}
test("exact REST sequence retains old files, journals every mutation and patches only publicDiscovery source", async () => {
  const f = await fixture();
  const hosting = await f.adapter.deployHostingUnion();
  assert.equal(hosting.operationId, f.state.newName);
  const fn = await f.adapter.deployPublicDiscovery();
  assert.equal(
    (await f.adapter.observeOperation(fn.operationId)).state,
    "SUCCEEDED",
  );
  const patch = f.calls.filter(
    (c) => c.options.method === "PATCH" && c.url.includes("cloudfunctions"),
  );
  assert.equal(patch.length, 1);
  assert.equal(
    new URL(patch[0].url).searchParams.get("updateMask"),
    "buildConfig.source",
  );
  assert.deepEqual(Object.keys(patch[0].options.body).sort(), [
    "buildConfig",
    "name",
  ]);
  assert.equal(
    patch[0].options.body.buildConfig.source.storageSource.generation,
    "123",
  );
  assert.equal(f.versions.get(f.state.newName).files["/robots.txt"], H);
  assert.equal(
    f.events.filter((e) => e.state === "INTENT").length,
    f.calls.filter((c) => c.options.method && c.options.method !== "GET")
      .length,
  );
  assert.ok(!JSON.stringify(f.events).includes("X-Goog-Signature"));
  const count = f.calls.length;
  await assert.rejects(f.adapter.deployPublicDiscovery());
  assert.equal(f.calls.length, count);
});
test("missing or failed durable acknowledgement prevents any provider mutation", async () => {
  for (const behavior of [
    async () => {
      throw Error("checkpoint unavailable");
    },
    async () => ({ entryHash: H, generation: "1" }),
  ]) {
    const f = await fixture((f) => (f.input.journal = { append: behavior }));
    await assert.rejects(f.adapter.deployHostingUnion());
    assert.equal(
      f.calls.filter((c) => c.options.method && c.options.method !== "GET")
        .length,
      0,
    );
  }
});
test("lost provider response and lost journal ACK stop writes without retry", async () => {
  for (const kind of ["response", "checkpoint"]) {
    const f = await fixture((f) => {
      if (kind === "response") {
        const original = f.input.http;
        f.input.http = async (u, o) => {
          const value = await original(u, o);
          if (o?.method === "POST") throw Error("lost response");
          return value;
        };
      } else {
        const append = f.input.journal.append;
        f.input.journal.append = async (e) => {
          if (e.state === "OBSERVED") throw Error("lost ACK");
          return append(e);
        };
      }
    });
    await assert.rejects(f.adapter.deployHostingUnion());
    const mutations = f.calls.filter(
      (c) => c.options.method && c.options.method !== "GET",
    ).length;
    assert.equal(mutations, 1);
    await assert.rejects(f.adapter.deployHostingUnion());
    await assert.rejects(f.adapter.deployPublicDiscovery());
    assert.equal(
      f.calls.filter((c) => c.options.method && c.options.method !== "GET")
        .length,
      mutations,
    );
  }
});
for (const [name, mutate] of Object.entries({
  foreignUpload: (r) => (r.uploadUrl = "https://attacker.invalid/upload"),
  unknownUpload: (r) => (r.uploadRequiredHashes = [H]),
  duplicateUpload: (r) =>
    (r.uploadRequiredHashes = [
      r.uploadRequiredHashes[0],
      r.uploadRequiredHashes[0],
    ]),
}))
  test(`reject hosting ${name}`, async () => {
    const f = await fixture((f) => {
      const old = f.input.http;
      f.input.http = async (u, o) => {
        const r = await old(u, o);
        if (u.includes(":populateFiles")) mutate(r);
        return r;
      };
    });
    await assert.rejects(f.adapter.deployHostingUnion(), /UPLOAD/);
    assert.equal(
      f.calls.filter((c) => c.url.includes("upload-firebasehosting")).length,
      0,
    );
    await assert.rejects(f.adapter.deployPublicDiscovery());
  });
test("changed Hosting baseline and changed Functions block promotion", async () => {
  const f = await fixture((f) => {
    let checks = 0;
    f.input.verifyFunctions = async () => {
      if (++checks === 2) throw Error("function drift");
    };
  });
  await assert.rejects(f.adapter.deployHostingUnion(), /drift/);
  assert.equal(f.state.live, f.composition.snapshot.name);
  await assert.rejects(f.adapter.deployPublicDiscovery());
});
test("expiry after upload stops finalization and further mutation", async () => {
  const f = await fixture((f) => {
    const old = f.input.http;
    f.input.http = async (u, o) => {
      const r = await old(u, o);
      if (u.includes("upload-firebasehosting")) f.state.clock += 70000;
      return r;
    };
  });
  await assert.rejects(f.adapter.deployHostingUnion(), /EXPIRED/);
  assert.equal(f.calls.filter((c) => c.options.method === "PATCH").length, 0);
});
for (const [name, mutate] of Object.entries({
  foreignHost: (r) => (r.uploadUrl = "https://attacker.invalid/source.zip"),
  pathMismatch: (r) => (r.storageSource.object = "different.zip"),
  badGeneration: (r) => (r.generation = "0"),
  changedBytes: () => Buffer.from("wrong"),
}))
  test(`reject function ${name} before update`, async () => {
    const f = await fixture((f) => {
      const old = f.input.http;
      f.input.http = async (u, o) => {
        let r = await old(u, o);
        if (
          (name === "foreignHost" || name === "pathMismatch") &&
          u.includes(":generateUploadUrl")
        )
          mutate(r);
        if (
          name === "badGeneration" &&
          u.includes("/storage/v1/") &&
          !u.includes("alt=media")
        )
          mutate(r);
        if (name === "changedBytes" && u.includes("alt=media")) r = mutate();
        return r;
      };
    });
    await f.adapter.deployHostingUnion();
    await assert.rejects(f.adapter.deployPublicDiscovery());
    assert.equal(
      f.calls.filter(
        (c) => c.url.includes("cloudfunctions") && c.options.method === "PATCH",
      ).length,
      0,
    );
  });
test("pending Function observation remains read-only and cannot repeat mutation", async () => {
  const f = await fixture();
  await f.adapter.deployHostingUnion();
  const fn = await f.adapter.deployPublicDiscovery();
  f.state.operationDone = false;
  const n = f.calls.filter((c) => c.options.method).length;
  assert.equal(
    (await f.adapter.observeOperation(fn.operationId)).state,
    "PENDING",
  );
  assert.equal(f.calls.filter((c) => c.options.method).length, n);
  await assert.rejects(f.adapter.deployPublicDiscovery());
});
test("composed map/raw drift, wrong source and missing journal are rejected before network", async () => {
  for (const mutate of [
    (f) => (f.input.composition.files["/extra.txt"] = H),
    (f) => (f.input.composition.raw["/robots.txt"] = Buffer.from("changed")),
    (f) => (f.input.sourceHash = H),
    (f) => delete f.input.journal,
  ])
    await assert.rejects(fixture(mutate));
  await verifySuccessorSourceArchive(zip, sourceHash);
  await assert.rejects(verifySuccessorSourceArchive(zip, H), /MEMBERS_DRIFT/);
});
test("Hosting inventory rejects duplicates and release changes during reading", async () => {
  for (const kind of ["duplicate", "changed"]) {
    let reads = 0;
    const http = async (u) => {
      if (u.includes("/releases"))
        return {
          releases: [
            {
              version: {
                name:
                  kind === "changed" && ++reads === 2
                    ? "sites/satsuniccode/versions/changed"
                    : "sites/satsuniccode/versions/old123",
              },
            },
          ],
        };
      if (
        u.includes("/files") &&
        new URL(u).searchParams.get("status") === "EXPECTED"
      )
        return { files: [] };
      if (u.includes("/files"))
        return {
          files:
            kind === "duplicate"
              ? [
                  { path: "/a", hash: H, status: "ACTIVE" },
                  { path: "/a", hash: H, status: "ACTIVE" },
                ]
              : [{ path: "/a", hash: H, status: "ACTIVE" }],
        };
      return {
        name: "sites/satsuniccode/versions/old123",
        status: "FINALIZED",
        config: {},
      };
    };
    await assert.rejects(
      readSuccessorHosting(http),
      kind === "changed" ? /CHANGED_DURING_READ/ : /FILE_INVALID/,
    );
  }
});
test("HTTP credentials stay on allowed authenticated calls and are not forwarded to signed upload", async () => {
  let credentials = 0;
  const captured = [];
  const http = successorHttp({
    env,
    clientPort: async () => {
      credentials++;
      return {
        getServiceAccountEmail: () =>
          "release-deployer@satsuniccode.iam.gserviceaccount.com",
        getAccessToken: async () => ({ token: "synthetic-credential" }),
      };
    },
    fetchPort: async (u, o) => {
      captured.push({ u, o });
      return new Response("{}", { status: 200 });
    },
  });
  await http(
    "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/releases",
  );
  await http(
    "https://storage.googleapis.com/fixture/object?signature=synthetic",
    {
      authenticated: false,
      method: "PUT",
      body: Buffer.from("zip"),
      contentType: "application/zip",
    },
  );
  assert.equal(credentials, 1);
  assert.ok(captured[0].o.headers.Authorization);
  assert.equal(captured[1].o.headers.Authorization, undefined);
  assert.equal(captured[0].o.redirect, "error");
  await assert.rejects(http("https://attacker.invalid/"), /HOST_DENIED/);
  assert.equal(credentials, 1);
  await assert.rejects(
    successorHttp({
      env: { ...env, GITHUB_REF: "refs/heads/test" },
      clientPort: () => assert.fail("no credentials"),
    })("https://storage.googleapis.com/"),
    /TRUSTED_WORKFLOW/,
  );
  await assert.rejects(
    successorHttp({
      env,
      clientPort: async () => ({ getServiceAccountEmail: () => "wrong" }),
    })("https://storage.googleapis.com/"),
    /IDENTITY/,
  );
});
test("HTTP body bound and provider failure expose only safe categories", async () => {
  for (const response of [
    () => new Response("sensitive body", { status: 500 }),
    () => new Response("oversized"),
  ]) {
    const http = successorHttp({ env, fetchPort: async () => response() });
    await assert.rejects(
      http("https://feedcode.me/robots.txt", {
        authenticated: false,
        maxBytes: 2,
      }),
      (e) => e.message === "SUCCESSOR_HTTP_OUTCOME_UNKNOWN",
    );
  }
});
test("rollback reuses authenticated exact generation only after byte and member verification", async () => {
  const { verifySuccessorRollbackSource } =
    await import("../../scripts/release/successor-mutations.mjs");
  const reference = {
    source: {
      bucket: "fixture-bucket",
      object: "prior/source.zip",
      generation: "12",
    },
    archiveHash: sha256(zip),
    sourceHash,
  };
  const reads = [];
  const http = async (url, options) => {
    reads.push({ url, options });
    return Buffer.from(zip);
  };
  assert.deepEqual(
    (await verifySuccessorRollbackSource(reference, sourceHash, http)).source,
    reference.source,
  );
  assert.equal(reads.length, 1);
  assert.match(reads[0].url, /generation=12$/);
  assert.equal(reads[0].options.method, undefined);
  for (const delta of [
    { source: { ...reference.source, generation: "" } },
    { archiveHash: H },
    { sourceHash: H },
  ])
    await assert.rejects(
      verifySuccessorRollbackSource(
        { ...reference, ...delta },
        sourceHash,
        http,
      ),
    );
  await assert.rejects(
    verifySuccessorRollbackSource(reference, sourceHash, async () =>
      Buffer.from("changed"),
    ),
    /ARCHIVE_DRIFT/,
  );
  await assert.rejects(
    verifySuccessorRollbackSource(reference, sourceHash, async () => {
      throw Error("source deleted");
    }),
  );
});
test("two-request rollback preparation binds original source generation and finalized Hosting without mutation", async () => {
  const { prepareSuccessorRollbackRequests } =
    await import("../../scripts/release/successor-mutations.mjs");
  const f = await fixture(),
    input = f.input;
  input.baseline[0].sourceHash = sourceHash;
  input.admission.rollbackSource = {
    source: {
      bucket: "fixture-bucket",
      object: "source.zip",
      generation: "12",
    },
    archiveHash: sha256(zip),
    sourceHash,
  };
  input.admission.hostingBaselineHash = digest(f.composition.snapshot);
  input.intent.baselineHash = digest(input.baseline);
  input.intent.admissionHash = digest(input.admission);
  input.expected = structuredClone(input.intent);
  input.envelope = await signSuccessorIntent(
    input.intent,
    input.expected,
    policy,
    context,
    signer,
    now,
  );
  const args = { ...input, hostingSnapshot: f.composition.snapshot, now };
  const result = await prepareSuccessorRollbackRequests(args);
  assert.equal(result.requests.length, 2);
  assert.equal(result.mutation, "NOT_RUN");
  assert.equal(
    result.requests[0].request.body.buildConfig.source.storageSource.generation,
    "12",
  );
  assert.equal(result.requests[1].request.method, "POST");
  assert.equal(
    new URL(result.requests[1].request.url).searchParams.get("versionName"),
    input.intent.previousHosting,
  );
  assert.ok(f.calls.every((c) => !c.options.method));
  const calls = f.calls.length;
  await assert.rejects(
    prepareSuccessorRollbackRequests({ ...args, now: now + 70000 }),
    /EXPIRED/,
  );
  assert.equal(f.calls.length, calls);
  f.versions.get(input.intent.previousHosting).status = "DELETED";
  await assert.rejects(prepareSuccessorRollbackRequests(args), /VERSION_DRIFT/);
});

test("Hosting composition preserves prior Builder TSX and uploads exact new immutable bytes", () => {
  const priorPath = "/assets/AiBuilderRoadmap-ZFKNf2oC.tsx";
  const nextPath = "/assets/AiBuilderRoadmap-Dnzn301Z.tsx";
  const oldBytes = {
    "/robots.txt": Buffer.from("stable"),
    [priorPath]: Buffer.from("old public client source"),
  };
  const candidateBytes = {
    "/robots.txt": oldBytes["/robots.txt"],
    [nextPath]: Buffer.from("new public client source"),
  };
  const snapshot = {
    name: "sites/satsuniccode/versions/old123",
    config: {},
    files: { "/robots.txt": H, [priorPath]: "d".repeat(64) },
  };
  const composition = composeSuccessorHosting(
    snapshot,
    oldBytes,
    candidateBytes,
  );
  assert.equal(composition.files[priorPath], snapshot.files[priorPath]);
  assert.deepEqual(composition.raw[priorPath], oldBytes[priorPath]);
  assert.deepEqual(
    gunzipSync(composition.objects[composition.files[nextPath]]),
    candidateBytes[nextPath],
  );
  assert.equal(Object.keys(composition.objects).length, 1);
  assert.throws(
    () =>
      composeSuccessorHosting(snapshot, oldBytes, {
        ...candidateBytes,
        [priorPath]: Buffer.from("changed old bytes"),
      }),
    /SUCCESSOR_UNSAFE_ASSET_CHANGE/,
  );
});
