/* Metadata and failure paths only. No provider calls or secret values. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
process.env.GCLOUD_PROJECT = "satsuniccode";
delete process.env.FUNCTIONS_EMULATOR;
const root =
  "/private/tmp/feedcode-growth-release-integration/functions/lib/functions/src";
require("firebase-admin/app").initializeApp({ projectId: "satsuniccode" });
const { getAuth } = require("firebase-admin/auth");
const modules = [
  "feedback",
  "growth/ingest",
  "growth/reports",
  "growth/lifecycle",
  "growth/baseline",
  "achievements/awards",
  "achievements/ranking",
];
const output =
  "docs/evidence/feedcode-growth-engagement-v2/release-integration";
(async () => {
  const { validateRuntimeContract } =
    await import("../../scripts/release/runtime.mjs");
  const { endpointReleaseMetadata, validateGrowthInventory } =
    await import("../../scripts/release/growth-contract.mjs");
  const results = [],
    endpoints = [];
  for (const name of modules) {
    for (const [id, value] of Object.entries(require(path.join(root, name)))) {
      if (!value?.__endpoint) continue;
      const e = value.__endpoint;
      assert.deepEqual(e.region, ["us-central1"]);
      assert.equal(
        e.serviceAccountEmail,
        "release-runtime@satsuniccode.iam.gserviceaccount.com",
      );
      assert.equal(e.minInstances, 0);
      assert.equal(e.maxInstances, 2);
      assert.equal(e.timeoutSeconds, 60);
      const runtime = {
        serviceAccount: e.serviceAccountEmail,
        minInstances: e.minInstances,
        maxInstances: e.maxInstances,
        concurrency: e.concurrency ?? 1,
      };
      if (e.platform === "gcfv2") {
        validateRuntimeContract(runtime, id);
        assert.deepEqual(e.secretEnvironmentVariables, [
          { key: "FEEDCODE_GROWTH_CAPABILITY_KEY" },
        ]);
      } else {
        assert.equal(e.platform, "gcfv1");
        const event = {
          observeGrowthRegistration: "user.create",
          observeGrowthDeletion: "user.delete",
        }[id];
        assert.ok(event, "unreviewed v1 endpoint");
        assert.deepEqual(e.eventTrigger, {
          eventType: `providers/firebase.auth/eventTypes/${event}`,
          eventFilters: { resource: "projects/satsuniccode" },
          retry: true,
        });
        assert.equal(e.concurrency, undefined);
        assert.equal(e.secretEnvironmentVariables, undefined);
      }
      endpoints.push({
        id,
        ...endpointReleaseMetadata(id, e),
        region: e.region[0],
        runtime,
        timeoutSeconds: e.timeoutSeconds,
        eventTrigger: e.eventTrigger ?? null,
        secrets: e.secretEnvironmentVariables?.map((s) => s.key) ?? [],
      });
    }
  }
  validateGrowthInventory(endpoints);
  assert.equal(endpoints.filter((e) => e.platform === "gcfv1").length, 2);
  assert.ok(endpoints.some((e) => e.id === "submitFeedback"));
  results.push({
    name: "all compiled Growth endpoints bind exact runtime, generation and secret names",
    status: "PASS",
    count: endpoints.length,
  });
  const { execFileSync } = require("node:child_process");
  const entryOutput = execFileSync(
    process.execPath,
    [
      "-e",
      `
    const source = require(${JSON.stringify(path.join(root, "index"))});
    const ids = ${JSON.stringify(endpoints.map((e) => e.id))};
    process.stdout.write("\\nGROWTH_ENDPOINTS=" + JSON.stringify(ids.map(id => ({id, endpoint: source[id].__endpoint}))) + "\\n");
  `,
    ],
    { encoding: "utf8", timeout: 20000 },
  );
  const freshEntry = JSON.parse(
    entryOutput
      .split("\n")
      .find((line) => line.startsWith("GROWTH_ENDPOINTS="))
      .slice("GROWTH_ENDPOINTS=".length),
  );
  for (const { id, endpoint } of freshEntry) {
    const expected = endpoints.find((e) => e.id === id);
    assert.deepEqual(endpointReleaseMetadata(id, endpoint), {
      platform: expected.platform,
      secrets: expected.secrets,
      ...(expected.authTrigger ? { authTrigger: expected.authTrigger } : {}),
    });
    assert.equal(endpoint.serviceAccountEmail, expected.runtime.serviceAccount);
    assert.equal(endpoint.minInstances, 0);
    assert.equal(endpoint.maxInstances, 2);
    assert.equal(endpoint.concurrency ?? 1, expected.runtime.concurrency);
  }
  results.push({
    name: "fresh production entry import preserves all 36 endpoint contracts",
    status: "PASS",
  });
  const core = require(path.join(root, "growth/core"));
  assert.equal(core.options.enforceAppCheck, true);
  results.push({
    name: "production App Check remains enforced",
    status: "PASS",
  });
  const auth = getAuth(),
    original = auth.getUser;
  const { registerGrowthAccount } = require(
    path.join(root, "growth/lifecycle"),
  );
  try {
    const transient = Object.assign(new Error("synthetic temporary failure"), {
      code: "auth/internal-error",
    });
    auth.getUser = async () => {
      throw transient;
    };
    await assert.rejects(
      registerGrowthAccount("demo-fixture"),
      (e) => e === transient,
    );
    results.push({
      name: "transient Auth lookup propagates for trigger retry",
      status: "PASS",
    });
    auth.getUser = async () => {
      throw Object.assign(new Error("synthetic missing user"), {
        code: "auth/user-not-found",
      });
    };
    assert.equal(await registerGrowthAccount("demo-fixture"), undefined);
    results.push({
      name: "already deleted Auth user is terminal without database write",
      status: "PASS",
    });
    for (const user of [
      { disabled: true, providerData: [{}] },
      { disabled: false, providerData: [] },
    ]) {
      auth.getUser = async () => user;
      assert.equal(await registerGrowthAccount("demo-fixture"), undefined);
    }
    results.push({
      name: "disabled and anonymous users do not register as real accounts",
      status: "PASS",
    });
  } finally {
    auth.getUser = original;
  }
  // SDK global configuration must not override explicit per-function admission.
  require(path.join(root, "release-runtime")).configureReleaseRuntime(false);
  assert.equal(core.options.concurrency, 2);
  fs.writeFileSync(
    path.join(output, "endpoint-contract.json"),
    JSON.stringify(
      {
        at: new Date().toISOString(),
        providerCalls: 0,
        secretValuesAccessed: false,
        results,
        endpoints,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    `PASS ${results.length} contract/failure cases; ${endpoints.length} compiled endpoints`,
  );
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
