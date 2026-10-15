import test from "node:test";
import strict from "node:assert/strict";
import { mkdtemp, writeFile, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  hostingRetention,
  copyRetainedAssets,
  executeAssetCompatibleRollout,
  validateRetentionContract,
  validateRetentionHostingConfig,
} from "../../scripts/release/hosting-retention.mjs";
import {
  APP_REVISION,
  PAYLOAD,
} from "../../scripts/release/component-preflight.mjs";
import { sha256 } from "../../scripts/release/core.mjs";
function fixture() {
  const a = { path: "hosting/assets/old-Abcd1234.js", sha256: sha256("old") },
    b = { path: "hosting/assets/new-Efgh5678.js", sha256: sha256("new") },
    shared = { path: "hosting/robots.txt", sha256: sha256("same") };
  return {
    prior: {
      revision: APP_REVISION,
      payloadHash: PAYLOAD,
      files: [
        a,
        shared,
        { path: "hosting/discovery-shell.json", sha256: sha256("privateold") },
      ],
    },
    current: {
      payloadHash: "a".repeat(64),
      files: [
        b,
        { ...shared },
        { path: "hosting/discovery-shell.json", sha256: sha256("privatenew") },
      ],
    },
  };
}
test("exact union binds one verified prior payload and excludes private shell", () => {
  const { prior, current } = fixture(),
    r = hostingRetention(prior, current);
  strict.equal(r.files.length, 3);
  strict.equal(r.retained.length, 1);
  strict.equal(r.contract.applicationAssets, 3);
  strict.equal(r.contract.retainedAssets, 1);
  strict.ok(r.files.every((f) => !f.path.endsWith("discovery-shell.json")));
  strict.equal(r.contract.priorPayloadHash, PAYLOAD);
});
for (const [label, mutate] of [
  ["wrong prior", (p) => (p.payloadHash = "b".repeat(64))],
  ["duplicate", (p) => p.files.push(p.files[0])],
  ["nonimmutable", (p) => (p.files[0].path = "hosting/old.js")],
  [
    "unknown directory",
    (p) => (p.files[0].path = "hosting/private/old-Abcd1234.js"),
  ],
  ["traversal", (p) => (p.files[0].path = "hosting/assets/../old-Abcd1234.js")],
])
  test("retention rejects " + label, () => {
    const { prior, current } = fixture();
    mutate(prior);
    strict.throws(() => hostingRetention(prior, current));
  });
test("same-path changed public bytes fail closed; no mutable-path override", () => {
  const { prior, current } = fixture();
  current.files[1].sha256 = sha256("different");
  strict.throws(() => hostingRetention(prior, current), /CONFLICT/);
});
test("copy verifies source bytes, uses exclusive destination and keeps sealed candidate untouched", async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), "retention-test-"));
  t.after(() => rm(base, { recursive: true, force: true }));
  const priorRoot = path.join(base, "prior"),
    workspace = path.join(base, "workspace");
  await mkdir(path.join(priorRoot, "hosting/assets"), { recursive: true });
  await mkdir(workspace);
  const { prior, current } = fixture(),
    r = hostingRetention(prior, current),
    source = path.join(priorRoot, r.retained[0].path);
  await writeFile(source, "old");
  await copyRetainedAssets(priorRoot, workspace, r);
  strict.equal(
    await readFile(path.join(workspace, r.retained[0].path), "utf8"),
    "old",
  );
  strict.equal(await readFile(source, "utf8"), "old");
  await strict.rejects(copyRetainedAssets(priorRoot, workspace, r));
  await writeFile(source, "drift");
  await strict.rejects(
    copyRetainedAssets(priorRoot, path.join(base, "other"), r),
    /SOURCE_BYTES/,
  );
});
function ports(failure) {
  const calls = [],
    p = {
      current: "old",
      deploy: async (scope) => {
        calls.push("deploy:" + scope);
        if (failure === scope) throw Error("INJECTED_WRITE_UNKNOWN");
        if (scope === "hosting") p.current = "union";
      },
      currentHosting: async () => p.current,
      verifyHosting: async () => {
        calls.push("verify:hosting");
        if (failure === "hosting-readback") throw Error("READBACK_FAILED");
        return { version: p.current, assets: 156 };
      },
      verifyBackendUnchanged: async () => {
        calls.push("verify:prior-backend");
        if (failure === "prior-backend") throw Error("BACKEND_DRIFT");
      },
      verifyFunctions: async () => {
        calls.push("verify:functions");
        if (failure === "functions-readback") throw Error("READBACK_FAILED");
        return { functions: 76 };
      },
      verifyRules: async () => {
        calls.push("verify:rules");
        return {};
      },
    };
  return { p, calls };
}
const intent = () => ({
  previousHosting: "old",
  expiresAt: new Date(Date.now() + 60000).toISOString(),
});
test("publishes and verifies union first, then Functions; final Hosting is read-only and same version", async () => {
  const { p, calls } = ports(),
    state = { steps: [] };
  await executeAssetCompatibleRollout(intent(), p, state, async () => {});
  strict.deepEqual(calls, [
    "deploy:hosting",
    "verify:hosting",
    "verify:prior-backend",
    "deploy:functions",
    "verify:functions",
    "verify:rules",
    "verify:hosting",
  ]);
  strict.ok(state.steps.every((s) => s.status === "VERIFIED"));
  strict.equal(calls.filter((s) => s === "deploy:hosting").length, 1);
});
for (const failure of [
  "hosting",
  "hosting-readback",
  "prior-backend",
  "functions",
  "functions-readback",
])
  test(
    "unknown or partial " +
      failure +
      " stops without retry/cleanup/next mutation",
    async () => {
      const { p, calls } = ports(failure),
        state = { steps: [] };
      await strict.rejects(
        executeAssetCompatibleRollout(intent(), p, state, async () => {}),
      );
      strict.equal(state.status, "FAILED");
      strict.equal(state.steps.at(-1).status, "UNKNOWN_OR_FAILED");
      strict.equal(calls.filter((c) => c === "deploy:hosting").length, 1);
      if (["hosting", "hosting-readback", "prior-backend"].includes(failure))
        strict.ok(!calls.includes("deploy:functions"));
      else strict.equal(p.current, "union");
    },
  );
test("initial version drift, post-warm drift and expiration deny Functions writes", async () => {
  for (const kind of ["initial", "warm", "deadline"]) {
    const { p, calls } = ports(),
      state = { steps: [] };
    if (kind === "initial") p.current = "foreign";
    if (kind === "warm")
      p.verifyBackendUnchanged = async () => {
        p.current = "foreign";
      };
    const i = intent();
    if (kind === "deadline")
      i.expiresAt = new Date(Date.now() - 1).toISOString();
    await strict.rejects(
      executeAssetCompatibleRollout(i, p, state, async () => {}),
    );
    strict.ok(!calls.includes("deploy:functions"));
  }
});

test("Hosting config is identical and keeps one dynamic rewrite with private shell excluded", () => {
  const cfg = {
    hosting: {
      public: "hosting",
      ignore: ["discovery-shell.json"],
      rewrites: [
        {
          source: "**",
          function: { functionId: "publicDiscovery", region: "us-central1" },
        },
      ],
    },
  };
  strict.equal(validateRetentionHostingConfig(cfg, structuredClone(cfg)), true);
  for (const mutate of [
    (c) => (c.hosting.ignore = []),
    (c) => (c.hosting.public = "private"),
    (c) => (c.hosting.rewrites[0].function.pinTag = true),
  ]) {
    const next = structuredClone(cfg);
    mutate(next);
    strict.throws(() => validateRetentionHostingConfig(cfg, next));
  }
});
test("retention contract rejects missing, malformed, unbound or extra data", () => {
  const { prior, current } = fixture(),
    r = hostingRetention(prior, current);
  strict.equal(
    validateRetentionContract(r.contract, current.payloadHash),
    r.contract,
  );
  for (const patch of [
    { priorPayloadHash: "f".repeat(64) },
    { currentPayloadHash: "0".repeat(64) },
    { unionSha256: "bad" },
    { retainedAssets: 9999 },
    { unknown: true },
  ])
    strict.throws(() =>
      validateRetentionContract(
        { ...r.contract, ...patch },
        current.payloadHash,
      ),
    );
  strict.throws(() =>
    validateRetentionContract(undefined, current.payloadHash),
  );
});

import {
  validateHostingInventory,
  MANAGED_HOSTING_PATHS,
} from "../../scripts/release/hosting-inventory.mjs";
test("provider exact inventory includes every retained path plus exactly two managed entries", () => {
  const { prior, current } = fixture(),
    r = hostingRetention(prior, current),
    files = [
      ...r.files.map((f) => ({ path: f.path.slice("hosting/".length) })),
      ...MANAGED_HOSTING_PATHS.map((path) => ({ path })),
    ];
  strict.equal(validateHostingInventory(files, r.files).applicationFiles, 3);
  for (const mutate of [
    (x) => x.shift(),
    (x) => x.push({ path: "assets/unknown.js" }),
    (x) => x.push({ path: "discovery-shell.json" }),
    (x) => x.push(x[0]),
  ]) {
    const changed = structuredClone(files);
    mutate(changed);
    strict.throws(() => validateHostingInventory(changed, r.files));
  }
});

test("drift during final asset fetch is detected by a final provider version read", async () => {
  const { p, calls } = ports(),
    state = { steps: [] };
  let reads = 0;
  const original = p.verifyHosting;
  p.verifyHosting = async () => {
    const result = await original();
    if (++reads === 2) p.current = "foreign";
    return result;
  };
  await strict.rejects(
    executeAssetCompatibleRollout(intent(), p, state, async () => {}),
    /FINAL_VERSION_DRIFT/,
  );
  strict.equal(state.steps.at(-1).status, "UNKNOWN_OR_FAILED");
  strict.equal(calls.filter((c) => c === "deploy:hosting").length, 1);
});
test("deadline expiring during version read denies the imminent write", async () => {
  const { p, calls } = ports(),
    state = { steps: [] };
  let clock = Date.now();
  const i = { ...intent(), expiresAt: new Date(clock + 5000).toISOString() };
  p.currentHosting = async () => {
    clock += 10000;
    return "old";
  };
  await strict.rejects(
    executeAssetCompatibleRollout(
      i,
      p,
      state,
      async () => {},
      () => clock,
    ),
    /EXPIRED/,
  );
  strict.ok(!calls.some((c) => c.startsWith("deploy:")));
});
