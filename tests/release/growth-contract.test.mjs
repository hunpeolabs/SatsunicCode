import test from "node:test";
import assert from "node:assert/strict";
import {
  GROWTH_SECRET,
  GROWTH_AUTH_EVENTS,
  GROWTH_FUNCTION_IDS,
  growthAuthRuntime,
  endpointReleaseMetadata,
  validateFunctionMetadata,
  validateGrowthInventory,
  requiredFunctionSecrets,
  validateSecretReadiness,
  validateSecretVersionMetadata,
  validateSecretAccessor,
  validateSecretReadback,
  validateAuthReadback,
} from "../../scripts/release/growth-contract.mjs";
const account = "release-runtime@satsuniccode.iam.gserviceaccount.com";
const runtime = {
  serviceAccount: account,
  minInstances: 0,
  maxInstances: 2,
  concurrency: 2,
};
const endpoint = (id) =>
  GROWTH_AUTH_EVENTS[id]
    ? {
        platform: "gcfv1",
        timeoutSeconds: 60,
        eventTrigger: {
          eventType: GROWTH_AUTH_EVENTS[id],
          eventFilters: { resource: "projects/satsuniccode" },
          retry: true,
        },
      }
    : {
        platform: "gcfv2",
        secretEnvironmentVariables: [{ key: GROWTH_SECRET }],
      };
const inventory = () =>
  GROWTH_FUNCTION_IDS.map((id) => ({
    id,
    region: "us-central1",
    runtime: growthAuthRuntime(id) ?? runtime,
    ...endpointReleaseMetadata(id, endpoint(id)),
  }));
const row = () => inventory().find((f) => f.id === "observeGrowthDeletion");
const readiness = () => ({
  requiredSecrets: [GROWTH_SECRET],
  secretVersions: { [GROWTH_SECRET]: "7" },
});
const version = () => ({
  name: `projects/satsuniccode/secrets/${GROWTH_SECRET}/versions/7`,
  state: "ENABLED",
});
const binding = () => ({
  key: GROWTH_SECRET,
  secret: GROWTH_SECRET,
  projectId: "satsuniccode",
  version: "7",
});
const deployed = () => ({
  name: "projects/satsuniccode/locations/us-central1/functions/observeGrowthDeletion",
  entryPoint: "observeGrowthDeletion",
  status: "ACTIVE",
  runtime: "nodejs22",
  versionId: "3",
  serviceAccountEmail: account,
  minInstances: 0,
  maxInstances: 2,
  timeout: "60s",
  eventTrigger: {
    eventType: GROWTH_AUTH_EVENTS.observeGrowthDeletion,
    resource: "projects/satsuniccode",
    service: "firebaseauth.googleapis.com",
    failurePolicy: { retry: {} },
  },
});
test("all 36 compiled contract rows preserve exactly both stable Auth triggers", () => {
  validateGrowthInventory(inventory());
  assert.equal(inventory().length, 36);
  assert.deepEqual(requiredFunctionSecrets(inventory()), [GROWTH_SECRET]);
});
test("legacy unrelated manifests retain compatibility; partial Growth cannot drop deletion", () => {
  validateGrowthInventory([{ id: "legacy" }]);
  assert.throws(
    () =>
      validateGrowthInventory(
        inventory().filter((f) => f.id !== "observeGrowthDeletion"),
      ),
    /INCOMPLETE/,
  );
  assert.throws(
    () => validateGrowthInventory([...inventory(), row()]),
    /INCOMPLETE/,
  );
  assert.throws(
    () => validateFunctionMetadata({ id: "submitFeedback" }),
    /GENERATION/,
  );
});
for (const [name, change] of [
  ["unknown v1", (e) => ["other", e]],
  [
    "Auth switched to preview v2",
    (e) => ["observeGrowthDeletion", { ...e, platform: "gcfv2" }],
  ],
  [
    "wrong event",
    (e) => [
      "observeGrowthDeletion",
      {
        ...e,
        eventTrigger: {
          ...e.eventTrigger,
          eventType: GROWTH_AUTH_EVENTS.observeGrowthRegistration,
        },
      },
    ],
  ],
  [
    "wrong project",
    (e) => [
      "observeGrowthDeletion",
      {
        ...e,
        eventTrigger: {
          ...e.eventTrigger,
          eventFilters: { resource: "projects/other" },
        },
      },
    ],
  ],
  [
    "retry missing",
    (e) => [
      "observeGrowthDeletion",
      { ...e, eventTrigger: { ...e.eventTrigger, retry: false } },
    ],
  ],
  [
    "v1 concurrency override",
    (e) => ["observeGrowthDeletion", { ...e, concurrency: 2 }],
  ],
  [
    "HTTP instead of Auth",
    (e) => ["observeGrowthDeletion", { ...e, httpsTrigger: {} }],
  ],
])
  test(`reject ${name}`, () =>
    assert.throws(() =>
      endpointReleaseMetadata(...change(endpoint("observeGrowthDeletion"))),
    ));
test("secret declarations reject aliases, another project, duplicate or missing names", () => {
  for (const bindings of [
    [],
    [{ key: GROWTH_SECRET }, { key: GROWTH_SECRET }],
    [{ key: GROWTH_SECRET, secret: "OTHER" }],
    [{ key: GROWTH_SECRET, projectId: "other" }],
    [{ key: GROWTH_SECRET, version: "latest" }],
  ])
    assert.throws(() =>
      endpointReleaseMetadata("submitFeedback", {
        platform: "gcfv2",
        secretEnvironmentVariables: bindings,
      }),
    );
});
test("manifest Auth runtime cannot widen budget or remove binding", () => {
  for (const patch of [
    { maxInstances: 3 },
    { serviceAccount: "default" },
    { concurrency: 2 },
    { minInstances: 1 },
  ])
    assert.throws(
      () =>
        validateFunctionMetadata({
          ...row(),
          runtime: { ...row().runtime, ...patch },
        }),
      /AUTH_RUNTIME/,
    );
  assert.throws(
    () => validateFunctionMetadata({ ...row(), authTrigger: undefined }),
    /AUTH_TRIGGER/,
  );
});
test("readiness binds exact inventory and immutable numeric versions", () => {
  assert.deepEqual(validateSecretReadiness(readiness(), inventory()), {
    [GROWTH_SECRET]: "7",
  });
  for (const r of [
    { ...readiness(), requiredSecrets: [] },
    { ...readiness(), requiredSecrets: [GROWTH_SECRET, GROWTH_SECRET] },
    { ...readiness(), secretVersions: {} },
    { ...readiness(), secretVersions: { [GROWTH_SECRET]: "latest" } },
    { ...readiness(), secretVersions: { [GROWTH_SECRET]: "07" } },
    { ...readiness(), secretVersions: { [GROWTH_SECRET]: "7", EXTRA: "1" } },
  ])
    assert.throws(() => validateSecretReadiness(r, inventory()));
  assert.deepEqual(
    validateSecretReadiness({ requiredSecrets: [] }, [{ id: "legacy" }]),
    {},
  );
});
test("only exact enabled secret version metadata passes; no payload access", () => {
  validateSecretVersionMetadata(GROWTH_SECRET, "7", version());
  validateSecretVersionMetadata(GROWTH_SECRET, "7", {
    ...version(),
    name: version().name.replace("satsuniccode", "295420145391"),
  });
  for (const x of [
    { ...version(), state: "DISABLED" },
    { ...version(), name: version().name.replace("/7", "/8") },
    { ...version(), name: version().name.replace("satsuniccode", "other") },
  ])
    assert.throws(() => validateSecretVersionMetadata(GROWTH_SECRET, "7", x));
});
test("runtime secret accessor requires exact unconditioned service account grant", () => {
  const b = {
    role: "roles/secretmanager.secretAccessor",
    members: [`serviceAccount:${account}`],
  };
  validateSecretAccessor({ bindings: [b] }, account);
  for (const bindings of [
    [],
    [{ ...b, members: ["allUsers"] }],
    [{ ...b, role: "roles/owner" }],
    [{ ...b, condition: { expression: "true" } }],
  ])
    assert.throws(() => validateSecretAccessor({ bindings }, account));
});
test("readback rejects rotated, omitted, aliased, extra or cross-project secrets", () => {
  const f = inventory().find((f) => f.id === "submitFeedback"),
    versions = readiness().secretVersions;
  validateSecretReadback([binding()], f, versions);
  for (const actual of [
    [],
    [binding(), binding()],
    [{ ...binding(), version: "8" }],
    [{ ...binding(), projectId: "other" }],
    [{ ...binding(), key: "OTHER" }],
  ])
    assert.throws(() => validateSecretReadback(actual, f, versions));
});
test("Auth provider readback requires stable generation semantics and retry", () => {
  validateAuthReadback(deployed(), row());
  for (const patch of [
    { status: "DEPLOY_IN_PROGRESS" },
    { runtime: "nodejs20" },
    { versionId: "" },
    { maxInstances: 20 },
    { serviceAccountEmail: "default" },
    { timeout: "120s" },
    { httpsTrigger: {} },
    { eventTrigger: { ...deployed().eventTrigger, failurePolicy: undefined } },
    {
      eventTrigger: { ...deployed().eventTrigger, resource: "projects/other" },
    },
  ])
    assert.throws(() =>
      validateAuthReadback({ ...deployed(), ...patch }, row()),
    );
});

test("real preflight secret verifier checks pinned metadata and IAM without payload access", async () => {
  const { verifyRuntimeSecretBindings } =
    await import("../../scripts/release/run.mjs");
  const m = { functionContractVersion: 1, functions: inventory() },
    calls = [];
  const read = async (url) => {
    calls.push(url);
    assert.ok(!url.includes(":access") && !url.includes("/latest"));
    if (url.includes(":getIamPolicy"))
      return {
        bindings: [
          {
            role: "roles/secretmanager.secretAccessor",
            members: [`serviceAccount:${account}`],
          },
        ],
      };
    return version();
  };
  assert.deepEqual(await verifyRuntimeSecretBindings(readiness(), m, read), {
    checked: 1,
    secretValuesRead: 0,
  });
  assert.equal(calls.length, 2);
  assert.ok(calls[1].endsWith("options.requestedPolicyVersion=3"));
  await assert.rejects(
    verifyRuntimeSecretBindings(readiness(), m, async (url) =>
      url.includes(":getIamPolicy") ? { bindings: [] } : version(),
    ),
    /ACCESSOR/,
  );
  let attempted = 0;
  await assert.rejects(
    verifyRuntimeSecretBindings({ requiredSecrets: [] }, m, async () => {
      attempted++;
    }),
    /INVENTORY/,
  );
  assert.equal(attempted, 0);
});

test("actual manifest/readiness validators bind generation and secret contracts to payload", async () => {
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const { syntheticCandidate, syntheticReadiness } =
    await import("./fixtures.mjs");
  const { validateManifest, validateReadiness, payloadDigest } =
    await import("../../scripts/release/core.mjs");
  const { BUILD_SERVICE_ACCOUNT } =
    await import("../../scripts/release/runtime.mjs");
  const root = await mkdtemp(path.join(tmpdir(), "growth-manifest-"));
  try {
    const m = await syntheticCandidate(root);
    m.functionContractVersion = 1;
    m.functions = inventory().map((f) => ({
      ...f,
      buildServiceAccount: BUILD_SERVICE_ACCOUNT,
    }));
    m.payloadHash = payloadDigest(m);
    validateManifest(m);
    const r = { ...syntheticReadiness(m), ...readiness() };
    validateReadiness(r, m);
    for (const mutate of [
      (x) => delete x.functionContractVersion,
      (x) => x.functions.pop(),
      (x) => {
        delete x.functions[0].secrets;
      },
    ]) {
      const bad = structuredClone(m);
      mutate(bad);
      bad.payloadHash = payloadDigest(bad);
      assert.throws(() => validateManifest(bad));
    }
    for (const patch of [
      { requiredSecrets: [] },
      { secretVersions: {} },
      { secretVersions: { [GROWTH_SECRET]: "latest" } },
    ])
      assert.throws(() => validateReadiness({ ...r, ...patch }, m));
    const changed = structuredClone(m);
    changed.functionContractVersion = 2;
    assert.notEqual(payloadDigest(changed), m.payloadHash);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
