import test from "node:test";
import strict from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  canonical,
  payloadDigest,
  sha256,
  REQUIRED_CHECKS,
  inventory,
  runStages,
  saveJson,
  validateManifest,
  validateReadiness,
  verifyCandidate,
  safeCode,
} from "../../scripts/release/core.mjs";
import {
  indexKey,
  waitFor,
  request,
  runnerBinding,
} from "../../scripts/release/provider.mjs";

const now = Date.parse("2026-10-14T12:00:00Z");
test("unqualified Vercel adapter cannot activate or access credentials", async () => {
  await strict.rejects(
    runnerBinding({ runner: {} }),
    /QUALIFIED_RUNNER_REQUIRED/,
  );
});
function manifest() {
  const names = [
    "firebase.json",
    "firestore.rules",
    "firestore.indexes.json",
    "database.rules.json",
    "storage.rules",
    "hosting/index.html",
    "functions/package.json",
    "functions/package-lock.json",
    "functions/lib/functions/src/index.js",
    "runner/supervisor.py",
  ].sort();
  const files = names.map((name) => ({ path: name, sha256: sha256(name) }));
  return {
    schemaVersion: 1,
    project: "satsuniccode",
    revision: "a".repeat(40),
    files,
    functions: [{ id: "getLearnerDashboard", region: "us-central1" }],
    payloadHash: payloadDigest({
      files,
      functions: [{ id: "getLearnerDashboard", region: "us-central1" }],
    }),
    runnerSourceHash: sha256(
      canonical(files.filter((row) => row.path.startsWith("runner/"))),
    ),
  };
}
function readiness(m = manifest()) {
  return {
    schemaVersion: 1,
    project: m.project,
    payloadHash: m.payloadHash,
    approvedBy: "synthetic-test-reviewer",
    issuedAt: "2026-10-14T11:00:00Z",
    expiresAt: "2026-10-15T11:00:00Z",
    checks: Object.fromEntries(
      REQUIRED_CHECKS.map((name) => [
        name,
        { status: "PASSED", evidence: `https://example.invalid/${name}` },
      ]),
    ),
    runner: {
      sourceHash: m.runnerSourceHash,
      provider: "vercel-sandbox",
      sdkVersion: "3.8.0",
      teamId: "team_synthetic",
      projectId: "prj_synthetic",
      imageDigest: "a".repeat(64),
      qualifiedUntil: "2026-10-16T11:00:00Z",
    },
    requiredServices: ["cloudfunctions.googleapis.com"],
    requiredSecrets: ["SYNTHETIC_RUNTIME_SECRET"],
    databaseUrl:
      "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app",
    storageBucket: "satsuniccode.firebasestorage.app",
  };
}

test("complete manifest and candidate-bound readiness accepted", () => {
  const m = manifest();
  validateManifest(m);
  strict.equal(validateReadiness(readiness(m), m, now).project, m.project);
});
test("retired provider runner tuple cannot qualify Vercel", () => {
  const m = manifest(),
    r = readiness(m);
  r.runner = {
    sourceHash: m.runnerSourceHash,
    appName: "retired",
    appId: "ap-retired",
    imageId: "im-retired",
    qualifiedUntil: r.expiresAt,
  };
  strict.throws(
    () => validateReadiness(r, m, now),
    /QUALIFIED_RUNNER_REQUIRED/,
  );
});
for (const field of [
  "provider",
  "sdkVersion",
  "teamId",
  "projectId",
  "imageDigest",
])
  test(`Vercel qualification requires ${field}`, () => {
    const m = manifest(),
      r = readiness(m);
    delete r.runner[field];
    strict.throws(
      () => validateReadiness(r, m, now),
      /QUALIFIED_RUNNER_REQUIRED/,
    );
  });
for (const name of REQUIRED_CHECKS)
  test(`missing ${name} blocks readiness`, () => {
    const r = readiness();
    delete r.checks[name];
    strict.throws(() => validateReadiness(r, manifest(), now), /REQUIRED/);
  });
for (const [label, mutate, code] of [
  [
    "wrong project",
    (r) => {
      r.project = "other";
    },
    /BINDING/,
  ],
  [
    "different payload",
    (r) => {
      r.payloadHash = "f".repeat(64);
    },
    /BINDING/,
  ],
  [
    "expired evidence",
    (r) => {
      r.expiresAt = "2026-10-14T10:00:00Z";
    },
    /EXPIRED/,
  ],
  [
    "future evidence",
    (r) => {
      r.issuedAt = "2026-10-15T11:00:00Z";
    },
    /EXPIRED/,
  ],
  [
    "unbounded validity",
    (r) => {
      r.expiresAt = "2026-11-14T11:00:00Z";
    },
    /EXPIRED/,
  ],
  [
    "unqualified source",
    (r) => {
      r.runner.sourceHash = "f".repeat(64);
    },
    /QUALIFIED/,
  ],
  [
    "expired runner",
    (r) => {
      r.runner.qualifiedUntil = "2026-10-14T11:00:00Z";
    },
    /QUALIFIED/,
  ],
  [
    "unapproved readiness",
    (r) => {
      r.approvedBy = "";
    },
    /APPROVAL/,
  ],
  [
    "non-HTTPS evidence",
    (r) => {
      r.checks.acceptance.evidence = "file:///tmp/example";
    },
    /REQUIRED/,
  ],
  [
    "unverified status",
    (r) => {
      r.checks.acceptance.status = "NOT_RUN";
    },
    /REQUIRED/,
  ],
  [
    "unsafe database target",
    (r) => {
      r.databaseUrl = "https://example.invalid";
    },
    /DATABASE/,
  ],
  [
    "secret name injection",
    (r) => {
      r.requiredSecrets = ["a?access=1"];
    },
    /SECRET/,
  ],
])
  test(`${label} fails closed`, () => {
    const r = readiness();
    mutate(r);
    strict.throws(() => validateReadiness(r, manifest(), now), code);
  });

for (const [label, mutate, code] of [
  [
    "path traversal",
    (m) => {
      m.files[0].path = "functions/../../outside";
    },
    /PATH/,
  ],
  [
    "absolute path",
    (m) => {
      m.files[0].path = "/functions/outside";
    },
    /PATH/,
  ],
  [
    "duplicate entries",
    (m) => {
      m.files.push(m.files[0]);
    },
    /HASH/,
  ],
  [
    "missing component",
    (m) => {
      m.files = m.files.filter((row) => row.path !== "storage.rules");
    },
    /INCOMPLETE/,
  ],
  [
    "invalid function region",
    (m) => {
      m.functions[0].region = "other";
    },
    /FUNCTION/,
  ],
])
  test(`manifest rejects ${label}`, () => {
    const m = manifest();
    mutate(m);
    strict.throws(() => validateManifest(m), code);
  });

test("artifact verifies bytes; tampering and extra files fail", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "release-test-"));
  try {
    const m = manifest();
    for (const row of m.files) {
      await mkdir(path.dirname(path.join(root, row.path)), { recursive: true });
      await writeFile(path.join(root, row.path), row.path);
    }
    m.files = await inventory(root);
    m.payloadHash = payloadDigest(m);
    m.runnerSourceHash = sha256(
      canonical(m.files.filter((row) => row.path.startsWith("runner/"))),
    );
    await saveJson(path.join(root, "manifest.json"), m);
    await verifyCandidate(root, m.revision);
    await strict.rejects(verifyCandidate(root, "b".repeat(40)), /REVISION/);
    await writeFile(path.join(root, "hosting/index.html"), "altered");
    await strict.rejects(verifyCandidate(root, m.revision), /INTEGRITY/);
    await writeFile(
      path.join(root, "hosting/index.html"),
      "hosting/index.html",
    );
    await writeFile(path.join(root, "hosting/unreviewed.js"), "extra");
    await strict.rejects(verifyCandidate(root, m.revision), /INTEGRITY/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("artifact rejects symlinks", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "release-link-"));
  try {
    await symlink("/outside", path.join(root, "link"));
    await strict.rejects(inventory(root), /SYMLINK/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("deployment intent is durable before each mutation and verification follows", async () => {
  const state = { steps: [] },
    snapshots = [],
    events = [];
  await runStages(
    [
      [
        "indexes",
        async () => {
          strict.equal(snapshots.at(-1).steps.at(-1).status, "INTENT");
          events.push("indexes");
          return { ready: true };
        },
      ],
      [
        "hosting",
        async () => {
          strict.equal(snapshots.at(-1).steps.at(-1).status, "INTENT");
          events.push("hosting");
          return { matched: true };
        },
      ],
    ],
    state,
    async (row) => snapshots.push(structuredClone(row)),
  );
  strict.deepEqual(events, ["indexes", "hosting"]);
  strict.deepEqual(
    state.steps.map((row) => row.status),
    ["VERIFIED", "VERIFIED"],
  );
});
test("partial failure stops downstream steps; no mutation retries", async () => {
  let calls = 0,
    downstream = 0;
  const state = { steps: [] },
    snapshots = [];
  await strict.rejects(
    runStages(
      [
        [
          "runner",
          async () => {
            calls++;
            throw new Error("PROVIDER_TIMEOUT");
          },
        ],
        [
          "functions",
          async () => {
            downstream++;
          },
        ],
      ],
      state,
      async (row) => snapshots.push(structuredClone(row)),
    ),
    /TIMEOUT/,
  );
  strict.equal(calls, 1);
  strict.equal(downstream, 0);
  strict.equal(state.steps[0].status, "UNKNOWN_OR_FAILED");
  strict.equal(state.status, "FAILED");
});
test("failed journal write prevents mutation", async () => {
  let calls = 0;
  await strict.rejects(
    runStages(
      [
        [
          "hosting",
          async () => {
            calls++;
          },
        ],
      ],
      { steps: [] },
      async () => {
        throw Error("DISK_FAILED");
      },
    ),
  );
  strict.equal(calls, 0);
});
test("opaque errors cannot leak secret content into journal", () => {
  strict.equal(
    safeCode(Error("token=synthetic-value\nprovider-body")),
    "RELEASE_OPERATION_FAILED",
  );
  strict.equal(safeCode(Error("PROVIDER_TIMEOUT")), "PROVIDER_TIMEOUT");
});
test("index comparison handles provider collection path and implicit document ID", () => {
  const desired = {
    collectionGroup: "drafts",
    queryScope: "COLLECTION",
    fields: [{ fieldPath: "ownerUid", order: "ASCENDING" }],
  };
  const observed = {
    name: "projects/satsuniccode/databases/(default)/collectionGroups/drafts/indexes/example",
    queryScope: "COLLECTION",
    fields: [...desired.fields, { fieldPath: "__name__", order: "ASCENDING" }],
  };
  strict.equal(indexKey(desired), indexKey(observed));
  observed.fields[0] = { fieldPath: "ownerUid", order: "DESCENDING" };
  strict.notEqual(indexKey(desired), indexKey(observed));
});
test("bounded read polling waits for readiness and times out", async () => {
  let reads = 0;
  strict.equal(
    await waitFor(
      async () => ++reads,
      (row) => row === 3,
      3,
      async () => {},
    ),
    3,
  );
  await strict.rejects(
    waitFor(
      async () => 0,
      (row) => row === 1,
      2,
      async () => {},
    ),
    /TIMEOUT/,
  );
});
test("credential-bearing provider requests reject arbitrary destinations before authentication", async () => {
  await strict.rejects(request("https://attacker.invalid"), /UNSAFE/);
  await strict.rejects(request("http://firestore.googleapis.com"), /UNSAFE/);
});
