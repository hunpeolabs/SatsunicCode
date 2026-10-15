// Local metadata/HTTP contract checks only. Actual public verification is a separate CI job.
import test from "node:test";
import strict from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import {
  validateHostingInventory,
  validateManagedHosting,
  MANAGED_HOSTING_PATHS,
} from "../../scripts/release/hosting-inventory.mjs";
import {
  validateAppliedJournal,
  DEPLOYMENT_OPERATOR,
} from "../../scripts/release/public-readback.mjs";
import {
  APP_REVISION,
  PAYLOAD,
} from "../../scripts/release/component-preflight.mjs";
const expected = [
    { path: "hosting/index.html" },
    { path: "hosting/assets/app.js" },
  ],
  files = [
    { path: "/index.html" },
    { path: "/assets/app.js" },
    ...MANAGED_HOSTING_PATHS.map((path) => ({ path })),
  ];
test("exact two documented provider reserved paths coexist with every required public asset", () => {
  strict.deepEqual(validateHostingInventory(files, expected), {
    applicationFiles: 2,
    managedFiles: 2,
  });
});
for (const [name, change] of [
  ["missing app", (f) => f.shift()],
  ["extra arbitrary", (f) => f.push({ path: "extra.js" })],
  ["extra reserved namespace", (f) => f.push({ path: "__/foreign.js" })],
  ["private shell", (f) => f.push({ path: "discovery-shell.json" })],
  ["duplicate", (f) => f.push(f[0])],
  ["missing provider", (f) => f.pop()],
])
  test("Hosting inventory denies " + name, () => {
    const f = structuredClone(files);
    change(f);
    strict.throws(() => validateHostingInventory(f, expected));
  });
function config() {
  return {
    apiKey: "AIza" + "a".repeat(35),
    appId: "1:295420145391:web:abcdef",
    authDomain: "satsuniccode.firebaseapp.com",
    databaseURL:
      "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app",
    measurementId: "G-LOCAL",
    messagingSenderId: "295420145391",
    projectId: "satsuniccode",
    storageBucket: "satsuniccode.firebasestorage.app",
  };
}
function managedScript(c, newline = "") {
  return Buffer.from(
    "if (typeof firebase === 'undefined') throw new Error('hosting/init-error: Firebase SDK not detected. You must include it before /__/firebase/init.js');\nfirebase.initializeApp(" +
      JSON.stringify(c, null, 2) +
      ");" +
      newline,
  );
}
test("managed config validates fixed provider wrapper and semantic JSON with zero or one newline", () => {
  for (const newline of ["", "\n"]) {
    const c = config(),
      r = validateManagedHosting(
        Buffer.from(JSON.stringify(c)),
        managedScript(c, newline),
      );
    strict.equal(r.project, "satsuniccode");
    strict.equal(r.jsonSha256.length, 64);
  }
});
test("managed script rejects extra JavaScript, mismatched config and extra trailing newline", () => {
  const c = config();
  for (const script of [
    Buffer.concat([managedScript(c), Buffer.from("alert(1);")]),
    managedScript({ ...c, apiKey: "AIza" + "b".repeat(35) }),
    managedScript(c, "\n\n"),
  ])
    strict.throws(() =>
      validateManagedHosting(Buffer.from(JSON.stringify(c)), script),
    );
});
for (const field of [
  "projectId",
  "appId",
  "messagingSenderId",
  "authDomain",
  "databaseURL",
  "storageBucket",
])
  test("managed config denies foreign " + field, () => {
    const c = config();
    c[field] = "foreign";
    strict.throws(() =>
      validateManagedHosting(
        Buffer.from(JSON.stringify(c)),
        Buffer.from("script"),
      ),
    );
  });
function applied() {
  return {
    project: "satsuniccode",
    revision: DEPLOYMENT_OPERATOR,
    applicationRevision: APP_REVISION,
    candidate: PAYLOAD,
    mode: "targeted-public-production",
    status: "PARTIAL_OR_FAILED",
    code: "HOSTING_FILE_COUNT_MISMATCH",
    steps: [
      "indexes",
      "functions",
      "firestore-rules",
      "storage-rules",
      "database-rules",
      "hosting",
    ].map((component, i) => ({
      component,
      status: i === 5 ? "UNKNOWN_OR_FAILED" : "VERIFIED",
      ...(i === 5 ? { code: "HOSTING_FILE_COUNT_MISMATCH" } : {}),
      ...(i === 1
        ? {
            result: {
              functionDeploySkipped: true,
              invokerWritesSkipped: true,
              functions: Array(76).fill({}),
              recoveryInvokers: { services: Array(76).fill({}) },
            },
          }
        : {}),
    })),
  };
}
test("readback is restricted to the exact applied deployment failure and completed prior stages", () => {
  validateAppliedJournal(applied());
  for (const change of [
    (j) => (j.code = "OTHER"),
    (j) => (j.revision = "foreign"),
    (j) => (j.steps[3].status = "UNKNOWN_OR_FAILED"),
    (j) => (j.recovery = { status: "INTENT" }),
  ]) {
    const j = applied();
    change(j);
    strict.throws(() => validateAppliedJournal(j));
  }
});
test("readback workflow keeps existing WIF and contains no deploy, signer, rollback or resource mutation command", async () => {
  const w = parse(
      await readFile(
        new URL("../../.github/workflows/release.yml", import.meta.url),
        "utf8",
      ),
    ),
    j = w.jobs["public-readback"];
  strict.match(j.if, /verify-public-release/);
  strict.equal(j.environment, "production");
  const runs = j.steps.map((s) => s.run ?? "").join("\n");
  strict.ok(
    !/firebase.*deploy|component-rollout\.mjs|recover|gcloud.*enable/.test(
      runs,
    ),
  );
  strict.ok(
    !j.steps.some(
      (s) =>
        s.with?.service_account ===
        "${{ vars.GCP_RELEASE_SIGNER_SERVICE_ACCOUNT }}",
    ),
  );
  strict.equal(
    j.steps.find((s) => s.uses?.startsWith("google-github-actions/auth@")).with
      .service_account,
    "${{ vars.GCP_DEPLOY_SERVICE_ACCOUNT }}",
  );
  const smoke = await readFile(
    new URL("../../scripts/release/smoke.mjs", import.meta.url),
    "utf8",
  );
  strict.ok(smoke.includes('"/projects"'));
  strict.ok(!smoke.includes('"/ai-builder"'));
  strict.ok(smoke.includes("BROWSER_NOT_FOUND_ROUTE"));
});
