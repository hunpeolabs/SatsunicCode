import test from "node:test";
import strict from "node:assert/strict";
import {
  createRunnerReadback,
  createFullRunnerReadback,
  runnerProfileSchema,
} from "../../scripts/release/runner-readback.mjs";
import { vercelReadOnlyRequest } from "../../scripts/release/provider.mjs";
import { canonical, sha256 } from "../../scripts/release/core.mjs";

const now = Date.parse("2026-10-14T20:00:00Z");
function fixture(version = 1) {
  const h = "a".repeat(64),
    target = {
      provider: "vercel-sandbox",
      firebaseProject: "satsuniccode",
      teamId: "team_test",
      projectId: "prj_test",
    };
  const profile = {
    format: "vercel-runner-profile-v1",
    target,
    sdkVersion: "3.8.0",
    imageReference: "registry/runner@sha256:" + h,
    imageDigest: h,
    entrypointHash: h,
    harnessHash: h,
    protocolHash: h,
    resourceProfileHash: h,
    startProtocolHash: h,
    region: "sin1",
    vcpus: 1,
    persistent: false,
    networkPolicy: "deny-all",
    ports: [],
    mounts: [],
    sessionTimeoutMs: 60000,
    learnerMemoryBytes: 536870912,
    memoryEnforcementRevision: h,
  };
  if (version === 2) {
    delete profile.learnerMemoryBytes;
    Object.assign(profile, {
      format: "vercel-runner-profile-v2",
      resourceModel: "whole-vm-v1",
      vcpus: 2,
      providerMemoryMb: 4096,
      learnerDedicatedMemoryBytes: null,
      memoryVerdictAvailable: false,
    });
  }
  const profileHash = sha256(
      "feedcode-" + profile.format + "\n" + JSON.stringify(profile),
    ),
    providerScopeHash = sha256(
      "feedcode-vercel-scope-v1\n" + JSON.stringify(target),
    );
  const q = {
    format: "v1",
    revision: 1,
    status: "QUALIFIED",
    policyHash: h,
    suiteDigest: h,
    comparisonRevision: "compare-v1",
    graderRevision: "grader-v1",
    runtimeRevision: "runtime-v1",
    imageId: h,
    harnessHash: h,
    protocolHash: h,
    vercel: {
      sdkVersion: "3.8.0",
      providerScopeHash,
      profileHash,
      startProtocolHash: h,
      memoryEnforcementRevision: h,
      imageReference: profile.imageReference,
    },
    dispatchFromMs: now - 1000,
    dispatchUntilMs: now + 7200000,
  };
  const readiness = {
    expiresAt: new Date(now + 3600000).toISOString(),
    runner: {
      provider: "vercel-sandbox",
      sdkVersion: "3.8.0",
      teamId: target.teamId,
      projectId: target.projectId,
      imageDigest: h,
      qualifiedUntil: new Date(now + 7200000).toISOString(),
      readback: {
        format: "vercel-runner-readback-v1",
        profile,
        profileHash,
        providerScopeHash,
        sandboxName: "qualification-witness",
        sessionId: "session_witness",
        qualifications: [
          { id: "q1", revision: 1, sha256: sha256(canonical(q)) },
        ],
      },
    },
  };
  const observed = {
    sandbox: {
      name: "qualification-witness",
      image: profile.imageReference,
      persistent: false,
      status: "stopped",
      currentSessionId: "session_witness",
      mounts: {},
    },
    session: {
      id: "session_witness",
      status: "stopped",
      vcpus: profile.vcpus,
      memory: profile.vcpus * 2048,
      region: "sin1",
      timeout: 60000,
      networkPolicy: { mode: "deny-all" },
    },
    routes: [],
    resumed: false,
  };
  return {
    readiness,
    q,
    observed,
    project: {
      id: "prj_test",
      accountId: "team_test",
      sandbox: { region: "sin1" },
    },
  };
}
function field(v) {
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "number") return { integerValue: String(v) };
  return {
    mapValue: {
      fields: Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, field(x)]),
      ),
    },
  };
}
function ports(f) {
  const calls = [];
  const options = {
    clock: () => now,
    vercelRequest: async (url) => {
      calls.push(url);
      return url.startsWith("/v9/") ? f.project : f.observed;
    },
    cloudRequest: async (url) => {
      calls.push(url);
      return {
        name: url.slice("https://firestore.googleapis.com/v1/".length),
        updateTime: "2026-10-14T19:00:00Z",
        fields: Object.fromEntries(
          Object.entries(f.q).map(([k, v]) => [k, field(v)]),
        ),
      };
    },
  };
  return { calls, options, read: createRunnerReadback(options) };
}
test("exact stopped witness and live qualification readback, with no resume/mutation", async () => {
  const f = fixture(),
    p = ports(f),
    out = await p.read(f.readiness);
  strict.equal(out.qualificationCount, 1);
  strict.equal(
    out.source,
    "LIVE_READ_ONLY_PROVIDER_AND_QUALIFICATION_READBACK",
  );
  strict.equal(p.calls.length, 3);
  strict.match(p.calls[1], /resume=false$/);
});
for (const [name, mutate] of [
  ["missing witness", (f) => delete f.readiness.runner.readback],
  [
    "profile drift",
    (f) =>
      (f.readiness.runner.readback.profile.entrypointHash = "b".repeat(64)),
  ],
  ["exposed port", (f) => (f.readiness.runner.readback.profile.ports = [80])],
  ["different image", (f) => (f.observed.sandbox.image = "other")],
  ["wrong provider project", (f) => (f.project.id = "prj_other")],
  ["wrong provider team", (f) => (f.project.accountId = "team_other")],
  ["resumed witness", (f) => (f.observed.resumed = true)],
  ["running witness", (f) => (f.observed.session.status = "running")],
  ["sandbox status mismatch", (f) => (f.observed.sandbox.status = "running")],
  [
    "snapshot-derived witness",
    (f) => (f.observed.session.sourceSnapshotId = "snap_other"),
  ],
  [
    "network exception",
    (f) => (f.observed.session.networkPolicy.allowedDomains = ["example.com"]),
  ],
  [
    "network enabled",
    (f) => (f.observed.session.networkPolicy.mode = "allow-all"),
  ],
  ["resource mismatch", (f) => (f.observed.session.vcpus = 2)],
  ["mounted drive", (f) => (f.observed.sandbox.mounts = { data: {} })],
  ["route exposed", (f) => (f.observed.routes = [{ port: 80 }])],
  ["revoked qualification", (f) => (f.q.status = "REVOKED")],
  ["expired qualification", (f) => (f.q.dispatchUntilMs = now - 1)],
  ["revision drift", (f) => (f.q.revision = 2)],
  [
    "duplicate qualification",
    (f) =>
      f.readiness.runner.readback.qualifications.push(
        f.readiness.runner.readback.qualifications[0],
      ),
  ],
])
  test(`deny ${name}`, async () => {
    const f = fixture();
    mutate(f);
    await strict.rejects(ports(f).read(f.readiness));
  });

test("full release denies a single qualified profile before provider requests", async () => {
  const f = fixture(),
    p = ports(f);
  await strict.rejects(
    createFullRunnerReadback(p.options)(f.readiness),
    /FULL_RUNNER_READBACK_REQUIRED/,
  );
  strict.equal(p.calls.length, 0);
});
function fullFixture(version = 1) {
  const f = fixture(version),
    native = structuredClone(f.q);
  native.native = {
    observerHash: "a".repeat(64),
    clockHash: "b".repeat(64),
    schemaHash: "c".repeat(64),
  };
  const extra = {
    interface: "js-semantics-v1",
    imageDigest: f.readiness.runner.imageDigest,
    qualifiedUntil: f.readiness.runner.qualifiedUntil,
    readback: structuredClone(f.readiness.runner.readback),
  };
  extra.imageDigest = "b".repeat(64);
  extra.readback.profile.imageDigest = extra.imageDigest;
  extra.readback.profile.imageReference =
    "registry/native@sha256:" + extra.imageDigest;
  extra.readback.profile.harnessHash = "c".repeat(64);
  extra.readback.profileHash = sha256(
    "feedcode-" +
      extra.readback.profile.format +
      "\n" +
      JSON.stringify(extra.readback.profile),
  );
  extra.readback.sandboxName = "native-witness";
  extra.readback.sessionId = "session_native";
  native.imageId = extra.imageDigest;
  native.harnessHash = extra.readback.profile.harnessHash;
  native.vercel.imageReference = extra.readback.profile.imageReference;
  native.vercel.profileHash = extra.readback.profileHash;
  extra.readback.qualifications = [
    { id: "native-q", revision: 1, sha256: sha256(canonical(native)) },
  ];
  f.readiness.runner.additionalProfiles = [extra];
  const p = ports(f);
  const nativeObserved = structuredClone(f.observed);
  nativeObserved.sandbox.name = extra.readback.sandboxName;
  nativeObserved.sandbox.image = extra.readback.profile.imageReference;
  nativeObserved.sandbox.currentSessionId = extra.readback.sessionId;
  nativeObserved.session.id = extra.readback.sessionId;
  p.options.vercelRequest = async (url) => {
    p.calls.push(url);
    return url.startsWith("/v9/")
      ? f.project
      : url.includes("/native-witness?")
        ? nativeObserved
        : f.observed;
  };
  p.options.cloudRequest = async (url) => ({
    name: url.slice("https://firestore.googleapis.com/v1/".length),
    updateTime: "2026-10-14T19:00:00Z",
    fields: Object.fromEntries(
      Object.entries(url.endsWith("/native-q") ? native : f.q).map(([k, v]) => [
        k,
        field(v),
      ]),
    ),
  });
  return { f, native, p };
}
test("full release requires live JSON and native qualifications in same scope", async () => {
  const { f, p } = fullFixture();
  const result = await createFullRunnerReadback(p.options)(f.readiness);
  strict.deepEqual(
    result.profiles.map((p) => p.interface),
    ["json-solve-v1", "js-semantics-v1"],
  );
});
test("full release rejects cross-project companion before provider requests", async () => {
  const { f, p } = fullFixture();
  f.readiness.runner.additionalProfiles[0].readback.profile.target.projectId =
    "prj_other";
  await strict.rejects(
    createFullRunnerReadback(p.options)(f.readiness),
    /RUNNER_COMPANION_SCOPE_MISMATCH/,
  );
  strict.equal(p.calls.length, 0);
});
test("native profile cannot reuse a JSON-only qualification even with matching digest", async () => {
  const { f, native, p } = fullFixture();
  delete native.native;
  f.readiness.runner.additionalProfiles[0].readback.qualifications[0].sha256 =
    sha256(canonical(native));
  await strict.rejects(
    createFullRunnerReadback(p.options)(f.readiness),
    /RUNNER_NATIVE_QUALIFICATION_REQUIRED/,
  );
});
test("readback rejects unsafe or mutating URL before credential access", async () => {
  await strict.rejects(
    vercelReadOnlyRequest("/v3/sandboxes"),
    /UNSAFE_VERCEL_READBACK_URL/,
  );
  await strict.rejects(
    vercelReadOnlyRequest(
      "/v2/sandboxes/x?teamId=team_a&projectId=prj_a&resume=true",
    ),
    /UNSAFE_VERCEL_READBACK_URL/,
  );
});
for (const [name, mutate] of [
  ["missing policy hash", (q) => delete q.policyHash],
  ["invalid suite digest", (q) => (q.suiteDigest = "invalid")],
  ["missing runtime revision", (q) => delete q.runtimeRevision],
  ["unexpected qualification field", (q) => (q.unreviewed = "yes")],
])
  test(`schema rejects ${name} even with matching signed digest`, async () => {
    const f = fixture();
    mutate(f.q);
    f.readiness.runner.readback.qualifications[0].sha256 = sha256(
      canonical(f.q),
    );
    await strict.rejects(
      ports(f).read(f.readiness),
      /RUNNER_QUALIFICATION_SCHEMA_MISMATCH/,
    );
  });

test("selected whole-VM v2 preserves backend field order and exact 2/4096 witness", async () => {
  const f = fixture(2),
    p = ports(f),
    profile = f.readiness.runner.readback.profile;
  strict.equal(
    JSON.stringify(runnerProfileSchema.parse(profile)),
    JSON.stringify(profile),
  );
  strict.equal(profile.learnerDedicatedMemoryBytes, null);
  strict.equal(profile.memoryVerdictAvailable, false);
  const result = await p.read(f.readiness);
  strict.equal(result.profileHash, f.readiness.runner.readback.profileHash);
  strict.equal(p.calls.length, 3);
});
test("full selected v2 release independently reads JSON and native witnesses", async () => {
  const { f, p } = fullFixture(2);
  const result = await createFullRunnerReadback(p.options)(f.readiness);
  strict.equal(result.profiles.length, 2);
});
for (const [name, mutate] of [
  [
    "wrong observed CPU",
    (f) => {
      f.observed.session.vcpus = 1;
    },
  ],
  [
    "wrong observed RAM",
    (f) => {
      f.observed.session.memory = 2048;
    },
  ],
  [
    "missing observed RAM",
    (f) => {
      delete f.observed.session.memory;
    },
  ],
  [
    "legacy learner cap injected",
    (f) => {
      f.readiness.runner.readback.profile.learnerMemoryBytes = 536870912;
    },
  ],
  [
    "dedicated learner RAM claimed",
    (f) => {
      f.readiness.runner.readback.profile.learnerDedicatedMemoryBytes = 4294967296;
    },
  ],
  [
    "precise memory verdict claimed",
    (f) => {
      f.readiness.runner.readback.profile.memoryVerdictAvailable = true;
    },
  ],
  [
    "unselected v3",
    (f) => {
      Object.assign(f.readiness.runner.readback.profile, {
        format: "vercel-runner-profile-v3",
        vcpus: 4,
        providerMemoryMb: 8192,
      });
    },
  ],
  [
    "old v1 hash domain",
    (f) => {
      const w = f.readiness.runner.readback;
      w.profileHash = sha256(
        "feedcode-vercel-runner-profile-v1\n" + JSON.stringify(w.profile),
      );
    },
  ],
])
  test(`selected v2 rejects ${name}`, async () => {
    const f = fixture(2);
    mutate(f);
    await strict.rejects(
      ports(f).read(f.readiness),
      /RUNNER_(READBACK_REQUIRED|PROVIDER_RESOURCE_MISMATCH|PROFILE_HASH_MISMATCH)/,
    );
  });
test("legacy readback also rejects unverified memory allocation", async () => {
  const f = fixture();
  delete f.observed.session.memory;
  await strict.rejects(
    ports(f).read(f.readiness),
    /RUNNER_PROVIDER_RESOURCE_MISMATCH/,
  );
});
function vcrFixture(repository = "feedcode-json") {
  const f = fixture(2),
    w = f.readiness.runner.readback;
  w.profile.imageReference = `vcr.vercel.com/hunpeolabs/feedcode-dsa/${repository}@sha256:${w.profile.imageDigest}`;
  w.profileHash = sha256(
    "feedcode-" + w.profile.format + "\n" + JSON.stringify(w.profile),
  );
  f.q.vercel.imageReference = w.profile.imageReference;
  f.q.vercel.profileHash = w.profileHash;
  w.qualifications[0].sha256 = sha256(canonical(f.q));
  f.observed.sandbox.image = w.profile.imageReference.slice(
    "vcr.vercel.com/".length,
  );
  return f;
}
for (const repository of ["feedcode-json", "feedcode-native"])
  test(`canonical hostless ${repository} image retains exact namespace and digest`, async () => {
    const f = vcrFixture(repository);
    strict.equal(
      (await ports(f).read(f.readiness)).imageDigest,
      f.readiness.runner.imageDigest,
    );
  });
for (const [name, mutate] of [
  [
    "different namespace",
    (f) => {
      f.observed.sandbox.image = f.observed.sandbox.image.replace(
        "hunpeolabs/",
        "other/",
      );
    },
  ],
  [
    "different digest",
    (f) => {
      f.observed.sandbox.image = f.observed.sandbox.image.replace(
        /a{64}$/,
        "b".repeat(64),
      );
    },
  ],
  [
    "different host",
    (f) => {
      f.observed.sandbox.image = "other.example/" + f.observed.sandbox.image;
    },
  ],
  [
    "unpinned tag",
    (f) => {
      f.observed.sandbox.image = f.observed.sandbox.image.replace(
        /@sha256:.+$/,
        ":latest",
      );
    },
  ],
])
  test(`hostless readback rejects ${name}`, async () => {
    const f = vcrFixture();
    mutate(f);
    await strict.rejects(
      ports(f).read(f.readiness),
      /RUNNER_PROVIDER_RESOURCE_MISMATCH/,
    );
  });
test("hostless normalization is not enabled for unapproved repositories", async () => {
  const f = vcrFixture("unapproved");
  await strict.rejects(
    ports(f).read(f.readiness),
    /RUNNER_PROVIDER_RESOURCE_MISMATCH/,
  );
});
