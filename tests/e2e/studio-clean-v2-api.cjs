/** Isolated emulator contract scenarios. Never targets a deployed project. */
const assert = require("node:assert/strict");
const { readFileSync, writeFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { randomUUID } = require("node:crypto");
if (
  process.env.STUDIO_V2_DEMO !== "1" ||
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099"
)
  throw Error("OWNED_ISOLATED_DEMO_REQUIRED");
const runtime = resolve(".codex_tmp/studio-clean-v2/runtime");
const { blankStudioInput } = require(
  resolve(runtime, "functions/lib/packages/domain/src/studio.js"),
);
const results = [],
  tokens = {};
async function login(role) {
  const r = await fetch(
    "http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-not-a-secret",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `studio-${role}@example.test`,
        password: "studio-v2-local-fixture",
        returnSecureToken: true,
      }),
    },
  );
  assert.equal(r.ok, true);
  tokens[role] = (await r.json()).idToken;
}
async function call(role, name, data) {
  const start = performance.now();
  const r = await fetch(
    `http://127.0.0.1:15001/demo-studio-v2/us-central1/${name}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}),
      },
      body: JSON.stringify({ data }),
    },
  );
  const body = await r.json();
  return {
    data: body.result ?? body.data,
    error: body.error?.status,
    ms: Math.round(performance.now() - start),
  };
}
async function check(name, fn) {
  try {
    await fn();
    results.push({ scenario: name, status: "PASSED" });
  } catch (error) {
    error.message = name + ": " + error.message;
    throw error;
  }
}
(async () => {
  for (const role of ["author", "reviewer", "publisher", "support", "denied"])
    await login(role);
  await check("Unauthenticated access denied", async () =>
    assert.equal(
      (await call("guest", "getStudioCapabilities", {})).error,
      "UNAUTHENTICATED",
    ),
  );
  await check("Unprivileged staff cannot list content", async () =>
    assert.equal(
      (await call("denied", "listStudioContent", {})).error,
      "PERMISSION_DENIED",
    ),
  );
  await check("Support role cannot list editorial content", async () =>
    assert.equal(
      (await call("support", "listStudioContent", {})).error,
      "PERMISSION_DENIED",
    ),
  );
  const lesson = JSON.parse(
    readFileSync("content/original/ai-builder/curriculum.json"),
  ).lessons.foundations[0];
  const id = "studio-v2-" + randomUUID(),
    input = {
      ...blankStudioInput("lesson"),
      title: lesson.title.en,
      slug: id,
      track: "ai-engineer",
      locale: "en",
      outcome: "Distinguish instructions from granted permissions.",
      body: lesson.body.map((x) => x.en).join("\n\n"),
      rights: "Original Feedcode curriculum; isolated QA copy.",
    };
  const saved = {
    id,
    requestId: randomUUID(),
    expectedRevision: 0,
    action: "save",
    input,
  };
  let revision = 1;
  await check("Create draft with real callable", async () => {
    const r = await call("author", "changeStudioContent", saved);
    assert.equal(r.error, undefined);
    assert.equal(r.data.revision, 1);
  });
  await check("Retry identical request returns same revision", async () => {
    const r = await call("author", "changeStudioContent", saved);
    assert.equal(r.error, undefined);
    assert.equal(r.data.revision, 1);
  });
  await check("Reused request with changed payload rejected", async () => {
    const r = await call("author", "changeStudioContent", {
      ...saved,
      input: { ...input, title: "Changed request" },
    });
    assert.ok(r.error);
  });
  await check("Stale revision rejected", async () => {
    const r = await call("author", "changeStudioContent", {
      ...saved,
      requestId: randomUUID(),
      input: { ...input, title: "Conflicting edit" },
    });
    assert.equal(r.error, "ABORTED");
  });
  await check("Author cannot approve own draft", async () => {
    const r = await call("author", "changeStudioContent", {
      id,
      requestId: randomUUID(),
      expectedRevision: revision,
      action: "approve",
    });
    assert.equal(r.error, "PERMISSION_DENIED");
  });
  await check("Read saved draft round trip", async () => {
    const r = await call("author", "getStudioContent", { id });
    assert.equal(r.data.record.input.body, input.body);
  });
  for (const [role, action] of [
    ["author", "submit"],
    ["reviewer", "approve"],
    ["publisher", "publish"],
  ])
    await check(`${role} ${action} through independent workflow`, async () => {
      const r = await call(role, "changeStudioContent", {
        id,
        requestId: randomUUID(),
        expectedRevision: revision,
        action,
        ...(["approve", "publish"].includes(action)
          ? { expectedDependencyKeys: [] }
          : {}),
      });
      assert.equal(r.error, undefined, JSON.stringify(r));
      revision = r.data.revision;
    });
  await check("Published revision readback", async () => {
    const r = await call("publisher", "getStudioContent", { id });
    assert.ok(r.data.publications.length);
    assert.equal(r.data.record.input.title, input.title);
  });
  await check("Invalid input rejected", async () => {
    const r = await call("author", "changeStudioContent", {
      ...saved,
      id: "invalid-" + randomUUID(),
      requestId: randomUUID(),
      input: { ...input, title: "x".repeat(1000) },
    });
    assert.equal(r.error, "INVALID_ARGUMENT");
  });
  const durations = [];
  for (let i = 0; i < 10; i++) {
    const r = await call("author", "getStudioCapabilities", {});
    assert.equal(r.error, undefined);
    durations.push(r.ms);
  }
  const report = {
    environment:
      "demo-studio-v2 isolated emulators; real compiled handlers, synthetic actors and data",
    results,
    contentId: id,
    readLatencyMs: {
      operation: "getStudioCapabilities HTTP round trip",
      samples: durations,
      scope: "local emulator only; not user journey or provider performance",
    },
  };
  writeFileSync(
    "docs/evidence/studio-clean-v2-implementation/api-scenarios.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(`${results.length} isolated backend scenarios passed.`);
})().catch((e) => {
  console.error("Scenario failure:", e.message);
  process.exitCode = 1;
});
