/* Real emulator Auth events, not direct calls to lifecycle handlers. Demo-only. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { randomUUID, createHash } = require("node:crypto");
process.env.GCLOUD_PROJECT = "demo-feedcode-growth";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:19437";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18437";
require("firebase-admin/app").initializeApp({
  projectId: "demo-feedcode-growth",
});
const auth = require("firebase-admin/auth").getAuth();
const db = require("firebase-admin/firestore").getFirestore();
const results = [];
async function until(ref, predicate) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const snapshot = await ref.get();
    if (predicate(snapshot)) return snapshot;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("AUTH_EVENT_DELIVERY_TIMEOUT: " + ref.path);
}
(async () => {
  await db
    .doc("growthConfig/current")
    .set({ growthEnabled: true, collectionStartedAtMs: Date.now() - 60000 });
  const user = await auth.createUser({
    email: `auth-delivery-${randomUUID()}@example.test`,
    password: "Demo-only-12345!",
    displayName: "Demo learner",
  });
  const account = createHash("sha256")
    .update(JSON.stringify({ uid: user.uid }))
    .digest("hex");
  const registration = db.doc(`growthAccountRegistrations/${account}`);
  const created = await until(registration, (s) => s.exists);
  assert.equal(created.data().classification, "new");
  assert.equal(
    (await db.doc(`growthLearners/${account}`).get()).data().privateUserRef,
    user.uid,
  );
  results.push({
    name: "Auth create emits registration and learner projection",
    status: "PASS",
  });
  const feedback = db.doc(`feedbackCases/auth-delivery-${user.uid}`);
  const summary = db.doc(`users/${user.uid}/achievementSummary/current`);
  await feedback.set({
    ownerUid: user.uid,
    body: "Synthetic feedback",
    rating: 4,
    safeRoute: "/practice",
  });
  await summary.set({ xp: 10 });
  await auth.deleteUser(user.uid);
  const job = await until(
    db.doc(`growthDeletionJobs/${account}`),
    (s) => s.data()?.state === "complete",
  );
  assert.equal(job.data().uid, undefined);
  assert.equal((await registration.get()).exists, false);
  assert.equal((await db.doc(`growthLearners/${account}`).get()).exists, false);
  assert.equal((await summary.get()).exists, false);
  assert.equal(
    (await db.doc(`growthSubjects/${account}`).get()).data().deletionState,
    "deleted",
  );
  const redacted = (await feedback.get()).data();
  assert.equal(redacted.ownerUid, null);
  assert.equal(redacted.body, "");
  assert.equal(redacted.rating, null);
  assert.equal(redacted.safeRoute, undefined);
  assert.equal(redacted.redacted, true);
  results.push({
    name: "Auth delete emits fence then Firestore cleanup; feedback redacted and achievements removed",
    status: "PASS",
  });
  console.log("PASS real Auth create/delete → Functions → Firestore; 2 flows");
})()
  .catch((e) => {
    results.push({ status: "FAIL", reason: e.message });
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() =>
    fs.writeFileSync(
      "docs/evidence/feedcode-growth-engagement-v2/release-integration/auth-delivery.json",
      JSON.stringify(
        {
          at: new Date().toISOString(),
          environment:
            "isolated demo emulators, synthetic accounts, real Auth events",
          results,
        },
        null,
        2,
      ) + "\n",
    ),
  );
