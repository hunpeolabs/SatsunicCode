/** Real callable/rules tests, exclusively on the owned synthetic emulator. */
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { resolve } = require("node:path");
const { writeFileSync } = require("node:fs");
if (
  process.env.STUDIO_V2_DEMO !== "1" ||
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:18080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:19099"
)
  throw Error("OWNED_ISOLATED_DEMO_REQUIRED");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
initializeApp({ projectId: "demo-studio-v2" });
const db = getFirestore();
const { bundledCurriculum } = require(
  resolve(".codex_tmp/studio-clean-v2/runtime/curriculum-seed.cjs"),
);
const tokens = {},
  results = [],
  timings = [];
const root = db.doc("studioCurricula/ai-builder");
const clone = () => structuredClone(bundledCurriculum);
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
  timings.push({
    name,
    action: data.action,
    ms: Math.round(performance.now() - start),
    status: r.status,
  });
  return { data: body.result ?? body.data, error: body.error?.status };
}
const read = () => call("author", "getStudioCurriculum", {});
const command = (action, revision, extra = {}) => ({
  requestId: randomUUID(),
  expectedRevision: revision,
  action,
  ...extra,
});
const mutate = (role, c) => call(role, "changeStudioCurriculum", c);
async function change(role, c) {
  const r = await mutate(role, c);
  assert.equal(r.error, undefined);
  return r.data;
}
async function check(name, fn) {
  await fn();
  results.push({ scenario: name, status: "PASSED" });
  console.log("PASS", name);
}
const rest = (path, method = "GET", role) =>
  fetch(
    `http://127.0.0.1:18080/v1/projects/demo-studio-v2/databases/(default)/documents/${path}`,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}),
      },
      ...(method === "PATCH"
        ? {
            body: JSON.stringify({
              fields: { revision: { integerValue: "999" } },
            }),
          }
        : {}),
    },
  );
(async () => {
  for (const role of ["author", "reviewer", "publisher", "support", "denied"]) {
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
  // Only reset this test's synthetic curriculum and receipts; no other modules or grants.
  const oldVersions = await root.collection("versions").get();
  for (const v of oldVersions.docs) await v.ref.delete();
  await root.delete();
  await db.doc("publicCurricula/ai-builder").delete();
  await check("Unauthenticated and noneditorial readers denied", async () => {
    for (const role of ["guest", "support", "denied"])
      assert.equal(
        (await call(role, "getStudioCurriculum", {})).error,
        role === "guest" ? "UNAUTHENTICATED" : "PERMISSION_DENIED",
      );
  });
  await check("Empty state has no invented publication", async () => {
    assert.equal((await read()).data.record, null);
    assert.equal((await rest("publicCurricula/ai-builder")).status, 404);
  });
  await check(
    "Oversized authenticated requests are rejected before persistence",
    async () => {
      const input = clone();
      input.stages[0].prompt.en = "x".repeat(720000);
      assert.equal(
        (await mutate("author", command("save", 0, { input }))).error,
        "INVALID_ARGUMENT",
      );
      assert.equal((await read()).data.record, null);
    },
  );
  let revision = 0,
    firstPublication;
  const input = clone();
  input.stages[0].title.en = "C2 published curriculum";
  input.stages[0].pilot.lessons[0].title.en = "C2 lesson from CMS";
  const saved = command("save", 0, { input });
  await check(
    "Save persists bilingual draft without making it public",
    async () => {
      revision = (await change("author", saved)).revision;
      assert.equal(revision, 1);
      assert.equal(
        (await read()).data.record.input.stages[0].title.en,
        input.stages[0].title.en,
      );
      assert.equal((await rest("publicCurricula/ai-builder")).status, 404);
    },
  );
  await check(
    "Lost response retry returns the original receipt exactly once",
    async () => {
      const r = await change("author", saved);
      assert.equal(r.revision, 1);
      assert.equal((await read()).data.record.revision, 1);
    },
  );
  await check("Same request ID with changed payload denied", async () => {
    assert.equal(
      (await mutate("author", { ...saved, input: clone() })).error,
      "ALREADY_EXISTS",
    );
  });
  await check("Concurrent writers cannot overwrite each other", async () => {
    const writes = await Promise.all([
      mutate("author", command("save", revision, { input })),
      mutate("author", command("save", revision, { input })),
    ]);
    assert.equal(writes.filter((r) => !r.error).length, 1);
    assert.equal(writes.filter((r) => r.error === "ABORTED").length, 1);
    revision++;
  });
  await check(
    "Malformed/unsafe curriculum and wrong-role saves rejected",
    async () => {
      const invalid = clone();
      Object.values(invalid.sources)[0].url = "javascript:alert(1)";
      assert.equal(
        (await mutate("author", command("save", revision, { input: invalid })))
          .error,
        "INVALID_ARGUMENT",
      );
      assert.equal(
        (await mutate("reviewer", command("save", revision, { input }))).error,
        "PERMISSION_DENIED",
      );
      assert.equal(
        (await mutate("publisher", command("publish", revision))).error,
        "FAILED_PRECONDITION",
      );
    },
  );
  await check("Submit locks the exact review snapshot", async () => {
    revision = (await change("author", command("submit", revision))).revision;
    assert.equal(
      (await mutate("author", command("save", revision, { input }))).error,
      "FAILED_PRECONDITION",
    );
  });
  await check(
    "Author cannot approve or publish their own work even with all roles",
    async () => {
      const ref = db.doc("studioAccess/studio-v2-author"),
        before = (await ref.get()).data();
      try {
        await ref.update({ roles: ["editor", "reviewer", "publisher"] });
        assert.equal(
          (await mutate("author", command("approve", revision))).error,
          "PERMISSION_DENIED",
        );
        assert.equal(
          (await mutate("author", command("publish", revision))).error,
          "PERMISSION_DENIED",
        );
      } finally {
        await ref.set(before);
      }
    },
  );
  await check(
    "Reviewer return requires a reason and retains feedback",
    async () => {
      assert.equal(
        (await mutate("reviewer", command("return", revision, { reason: " " })))
          .error,
        "INVALID_ARGUMENT",
      );
      revision = (
        await change(
          "reviewer",
          command("return", revision, {
            reason: "Add an observable expected result.",
          }),
        )
      ).revision;
      assert.equal(
        (await read()).data.record.reason,
        "Add an observable expected result.",
      );
    },
  );
  await check(
    "Independent review and publication atomically expose all sections",
    async () => {
      revision = (await change("author", command("submit", revision))).revision;
      revision = (await change("reviewer", command("approve", revision)))
        .revision;
      revision = (await change("publisher", command("publish", revision)))
        .revision;
      firstPublication = revision;
      const p = (await db.doc("publicCurricula/ai-builder").get()).data();
      assert.equal(p.revision, revision);
      assert.equal(p.input.stages.length, 14);
      assert.equal(
        p.input.stages[0].pilot.lessons[0].title.en,
        "C2 lesson from CMS",
      );
      assert.equal(p.authorUid, undefined);
      assert.deepEqual(
        p,
        (await root.collection("versions").doc(String(revision)).get()).data(),
      );
    },
  );
  await check(
    "Public rules permit one publication read but deny draft/history/list/writes",
    async () => {
      assert.equal((await rest("publicCurricula/ai-builder")).status, 200);
      assert.equal(
        (await rest("studioCurricula/ai-builder", "GET", "author")).status,
        403,
      );
      assert.equal(
        (await rest(`studioCurricula/ai-builder/versions/${revision}`)).status,
        403,
      );
      assert.equal((await rest("publicCurricula")).status, 403);
      assert.equal(
        (await rest("publicCurricula/ai-builder", "PATCH", "publisher")).status,
        403,
      );
      assert.equal(
        (await rest("studioCurricula/ai-builder", "PATCH", "author")).status,
        403,
      );
    },
  );
  await check("Repeat publish without a new review is rejected", async () =>
    assert.equal(
      (await mutate("publisher", command("publish", revision))).error,
      "FAILED_PRECONDITION",
    ),
  );
  await check(
    "Restore is a new draft and leaves the published version intact",
    async () => {
      revision = (
        await change(
          "author",
          command("restore", revision, { restoreRevision: firstPublication }),
        )
      ).revision;
      const record = (await read()).data.record;
      assert.equal(record.status, "draft");
      assert.equal(record.approvedHash, undefined);
      assert.equal(
        (await db.doc("publicCurricula/ai-builder").get()).data().revision,
        firstPublication,
      );
      assert.equal(
        (
          await mutate(
            "author",
            command("restore", revision, { restoreRevision: 999999 }),
          )
        ).error,
        "NOT_FOUND",
      );
    },
  );
  await check(
    "Auth/track/expiry are checked before replaying an existing receipt",
    async () => {
      const ref = db.doc("studioAccess/studio-v2-author"),
        before = (await ref.get()).data();
      try {
        for (const update of [
          { active: false },
          { tracks: ["frontend"] },
          { expiresAtMs: 1 },
        ]) {
          await ref.set({ ...before, ...update });
          assert.equal(
            (await mutate("author", saved)).error,
            "PERMISSION_DENIED",
          );
          assert.equal((await read()).error, "PERMISSION_DENIED");
        }
      } finally {
        await ref.set(before);
      }
    },
  );
  await check(
    "A changed approved payload cannot publish under the previous hash",
    async () => {
      revision = (await change("author", command("submit", revision))).revision;
      revision = (await change("reviewer", command("approve", revision)))
        .revision;
      const original = (await root.get()).data();
      await root.update({ "input.stages": clone().stages });
      try {
        assert.equal(
          (await mutate("publisher", command("publish", revision))).error,
          "FAILED_PRECONDITION",
        );
      } finally {
        await root.set(original);
      }
    },
  );
  await check(
    "Version detail is authorized and history is bounded",
    async () => {
      assert.equal(
        (
          await call("denied", "getStudioCurriculum", {
            revision: firstPublication,
          })
        ).error,
        "PERMISSION_DENIED",
      );
      const h = await call("reviewer", "getStudioCurriculum", {
        revision: firstPublication,
      });
      assert.equal(h.data.publication.revision, firstPublication);
      const missing = await call("author", "getStudioCurriculum", {
        revision: 999999,
      });
      assert.equal(missing.error, "NOT_FOUND");
      // Seed only synthetic version metadata to exercise the page boundary; remove it immediately.
      const ids = Array.from({ length: 21 }, (_, i) => 1000 + i);
      try {
        for (const id of ids)
          await root
            .collection("versions")
            .doc(String(id))
            .set({ revision: id, publishedAtMs: 1 });
        const p = (await read()).data;
        assert.equal(p.versions.length, 20);
        assert.equal(p.cursor, 1001);
        const q = (
          await call("author", "getStudioCurriculum", {
            beforeRevision: p.cursor,
          })
        ).data;
        assert.deepEqual(
          q.versions.map((v) => v.revision),
          [1000, firstPublication],
        );
      } finally {
        for (const id of ids)
          await root.collection("versions").doc(String(id)).delete();
      }
    },
  );
  await check("Audit and receipts exist for successful commands", async () => {
    const receipt = await db
      .doc(`studioManagementReceipts/studio-v2-author-${saved.requestId}`)
      .get();
    assert.equal(receipt.exists, true);
    const events = await db
      .collection("studioManagementAudit")
      .where("module", "==", "curriculum")
      .get();
    assert(events.size >= 10);
  });
  // Leave a valid editable draft and a real publication for browser QA.
  revision = (await change("author", command("save", revision, { input })))
    .revision;
  writeFileSync(
    "docs/evidence/studio-curriculum-c2/api-scenarios.json",
    JSON.stringify(
      {
        project: "demo-studio-v2",
        results,
        revision,
        firstPublication,
        timings,
        note: "Local emulator timings only; not provider or production measurements.",
      },
      null,
      2,
    ) + "\n",
  );
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
