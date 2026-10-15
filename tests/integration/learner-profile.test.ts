import { beforeAll, describe, expect, it } from "vitest";
import { initializeApp as initAdmin, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInAnonymously,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import {
  getFirestore as getClientFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw new Error("Explicit demo emulator hosts required");
const projectId = "demo-satsuniccode",
  prefix = `pp-${Date.now()}`;
const admin =
    getApps().find((a) => a.name === "learner-profile-test") ??
    initAdmin({ projectId }, "learner-profile-test"),
  db = getFirestore(admin);
async function client(
  name: string,
  kind: "user" | "anonymous" | "guest" = "user",
) {
  const app = initializeApp(
      { projectId, apiKey: "demo-not-a-secret" },
      `${prefix}-${name}`,
    ),
    auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  if (kind === "user")
    await createUserWithEmailAndPassword(
      auth,
      `${prefix}-${name}@example.test`,
      "synthetic-emulator-only-123",
    );
  if (kind === "anonymous") await signInAnonymously(auth);
  const f = getFunctions(app, "us-central1");
  connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const firestore = getClientFirestore(app);
  connectFirestoreEmulator(firestore, "127.0.0.1", 8080);
  return {
    uid: auth.currentUser?.uid,
    firestore,
    call: async <T = Record<string, any>>(
      name: string,
      data: Record<string, unknown> = {},
    ) => (await httpsCallable<Record<string, unknown>, T>(f, name)(data)).data,
  };
}
let a: Awaited<ReturnType<typeof client>>,
  b: Awaited<ReturnType<typeof client>>;
const profile = {
  displayName: "Synthetic learner",
  bio: "<script>alert(1)</script>",
  targetRole: "Backend engineer",
  weeklyDayGoal: 3,
  timezone: "America/Chicago",
};
const change = (input: Record<string, unknown>) => ({
  requestId: crypto.randomUUID(),
  ...input,
});

it("checks loaded shared-app Rules on only its own synthetic fixtures without reloading them", async () => {
  const c = await client("loaded-rules"),
    other = await client("loaded-rules-other"),
    guest = await client("loaded-rules-guest", "guest");
  await c.call(
    "changeLearnerProfile",
    change({ input: profile, expectedRevision: 0 }),
  );
  const path = `users/${c.uid}/learnerProfile/current`;
  expect((await getDoc(doc(c.firestore, path))).data()!.displayName).toBe(
    profile.displayName,
  );
  await expect(getDoc(doc(other.firestore, path))).rejects.toThrow();
  await expect(getDoc(doc(guest.firestore, path))).rejects.toThrow();
  await expect(
    setDoc(doc(c.firestore, path), { displayName: "forged" }),
  ).rejects.toThrow();
  await c.call("getLearnerProfile");
  await expect(
    getDoc(doc(c.firestore, `users/${c.uid}/learnerReadRate/current`)),
  ).rejects.toThrow();
  await expect(
    setDoc(doc(c.firestore, `users/${c.uid}/learnerReadRate/current`), {
      count: 0,
      minute: 0,
    }),
  ).rejects.toThrow();
  expect((await db.doc(path).get()).data()!.displayName).toBe(
    profile.displayName,
  );
});
beforeAll(async () => {
  a = await client("owner");
  b = await client("other");
}, 30000);
describe("private profile and progress real callable lifecycle", () => {
  it("creates, reloads, replays original receipt after newer edits, rejects conflicts and forged identity", async () => {
    const request = change({ input: profile, expectedRevision: 0 }),
      first = await a.call("changeLearnerProfile", request);
    expect(first.revision).toBe(1);
    expect((await a.call("getLearnerProfile")).bio).toBe(profile.bio);
    const races = await Promise.allSettled([
      a.call(
        "changeLearnerProfile",
        change({
          input: { ...profile, displayName: "one" },
          expectedRevision: 1,
        }),
      ),
      a.call(
        "changeLearnerProfile",
        change({
          input: { ...profile, displayName: "two" },
          expectedRevision: 1,
        }),
      ),
    ]);
    expect(races.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await a.call("changeLearnerProfile", request)).toEqual(first);
    await expect(
      a.call("changeLearnerProfile", {
        ...request,
        input: { ...profile, displayName: "changed" },
      }),
    ).rejects.toThrow();
    await expect(
      a.call(
        "changeLearnerProfile",
        change({ input: profile, expectedRevision: 1 }),
      ),
    ).rejects.toThrow();
    await expect(
      a.call(
        "changeLearnerProfile",
        change({ input: profile, expectedRevision: 2, uid: b.uid }),
      ),
    ).rejects.toThrow();
    await expect(a.call("getLearnerProfile", { uid: b.uid })).rejects.toThrow();
    expect((await b.call("getLearnerProfile")).revision).toBe(0);
    expect((await a.call("getLearnerDashboard")).historyStartMs).toBe(null);
  });
  it("atomic status/event/day/summary, replay and repeated toggles cannot inflate history", async () => {
    const command = change({
      action: "practice",
      catalogVersion: "dsa-v1",
      slug: "contains-duplicate",
      status: "LEARNING",
      expectedRevision: 0,
    });
    const result = await a.call("changeLearningProgress", command);
    expect(result).toMatchObject({ saved: true, revision: 1, changed: true });
    expect(await a.call("changeLearningProgress", command)).toEqual(result);
    const practice = change({
      ...command,
      requestId: crypto.randomUUID(),
      expectedRevision: 1,
      status: "PRACTICED",
    });
    await a.call("changeLearningProgress", practice);
    await a.call(
      "changeLearningProgress",
      change({
        ...practice,
        requestId: crypto.randomUUID(),
        expectedRevision: 2,
        status: "LEARNING",
      }),
    );
    await a.call(
      "changeLearningProgress",
      change({
        ...practice,
        requestId: crypto.randomUUID(),
        expectedRevision: 3,
      }),
    );
    const noop = await a.call(
      "changeLearningProgress",
      change({
        ...practice,
        requestId: crypto.randomUUID(),
        expectedRevision: 4,
      }),
    );
    expect(noop).toMatchObject({ revision: 4, changed: false });
    const dashboard = await a.call("getLearnerDashboard");
    expect(dashboard.statuses["contains-duplicate"]).toEqual({
      status: "PRACTICED",
      revision: 4,
    });
    expect(dashboard.days).toHaveLength(1);
    expect(dashboard.days[0].count).toBe(1);
    expect(dashboard.events).toHaveLength(2);
    expect(dashboard.currentStreak).toBe(1);
    expect(dashboard.bestStreak).toBe(1);
    expect((await a.call("changeLearningProgress", command)).revision).toBe(1);
    await expect(
      a.call("changeLearningProgress", { ...command, status: "PRACTICED" }),
    ).rejects.toThrow();
    const concurrent = await Promise.allSettled([
      a.call(
        "changeLearningProgress",
        change({
          ...practice,
          requestId: crypto.randomUUID(),
          expectedRevision: 4,
          status: "NEEDS_REVIEW",
        }),
      ),
      a.call(
        "changeLearningProgress",
        change({
          ...practice,
          requestId: crypto.randomUUID(),
          expectedRevision: 4,
          status: "NOT_STARTED",
        }),
      ),
    ]);
    expect(concurrent.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await b.call("getLearnerDashboard")).statuses).toEqual({});
    const eventsBefore = (await a.call("getLearnerDashboard")).events.length;
    await a.call(
      "changeLearningProgress",
      change({ action: "activity", path: "/learn/request-window" }),
    );
    expect((await a.call("getLearnerDashboard")).events).toHaveLength(
      eventsBefore,
    );
    expect((await a.call("getLearningProgress")).resume).toBe(
      "/learn/request-window",
    );
  });
  it("retains earlier timezone events and starts a separate calendar period", async () => {
    const old = await a.call("getLearnerProfile");
    await a.call(
      "changeLearnerProfile",
      change({
        input: { ...profile, timezone: "UTC" },
        expectedRevision: old.revision,
      }),
    );
    const period = await a.call("getLearnerDashboard");
    expect(period.days).toEqual([]);
    expect(period.bestStreak).toBe(0);
    expect(period.events.length).toBeGreaterThan(0);
    await a.call(
      "changeLearningProgress",
      change({
        action: "practice",
        catalogVersion: "dsa-v1",
        slug: "two-sum",
        status: "PRACTICED",
        expectedRevision: 0,
      }),
    );
    const now = await a.call("getLearnerDashboard");
    expect(now.days[0].count).toBe(1);
    expect(now.events.some((e: any) => e.timezone === "America/Chicago")).toBe(
      true,
    );
    const back = await a.call("getLearnerProfile");
    await a.call(
      "changeLearnerProfile",
      change({ input: profile, expectedRevision: back.revision }),
    );
    expect((await a.call("getLearnerDashboard")).days).toEqual([]);
    expect(
      (await db.collection(`users/${a.uid}/learningDays`).get()).size,
    ).toBe(2);
  });
  it("paginates immutable history and rejects malformed cursor, anonymous, guest and quota abuse", async () => {
    const root = db.doc(`users/${a.uid}`),
      batch = db.batch();
    for (let i = 0; i < 25; i++)
      batch.set(
        root
          .collection("learningEvents")
          .doc(`${String(1700000000000 + i)}_${crypto.randomUUID()}`),
        {
          resource: "practice:two-sum",
          status: "LEARNING",
          atMs: 1700000000000 + i,
          day: "2023-11-14",
          timezone: "UTC",
        },
      );
    await batch.commit();
    const first = await a.call("getLearnerDashboard"),
      second = await a.call("getLearnerDashboard", {
        eventCursor: first.nextEventCursor,
      });
    expect(first.events).toHaveLength(20);
    expect(second.events.length).toBeGreaterThan(0);
    expect(
      new Set([...first.events, ...second.events].map((e) => e.id)).size,
    ).toBe(first.events.length + second.events.length);
    await expect(
      a.call("getLearnerDashboard", { eventCursor: "../other" }),
    ).rejects.toThrow();
    for (const kind of ["guest", "anonymous"] as const) {
      const c = await client(kind, kind);
      await expect(c.call("getLearnerDashboard")).rejects.toThrow();
      await expect(
        c.call(
          "changeLearnerProfile",
          change({ input: profile, expectedRevision: 0 }),
        ),
      ).rejects.toThrow();
    }
    for (const extra of [
      { slug: "unknown" },
      { status: "VERIFIED" },
      { uid: b.uid },
      { catalogVersion: "dsa-v2" },
    ])
      await expect(
        a.call(
          "changeLearningProgress",
          change({
            action: "practice",
            catalogVersion: "dsa-v1",
            slug: "two-sum",
            status: "LEARNING",
            expectedRevision: 1,
            ...extra,
          }),
        ),
      ).rejects.toThrow();
    await db
      .doc(`users/${b.uid}/learningRate/current`)
      .set({ minute: Math.floor(Date.now() / 60000), count: 60 });
    await expect(
      b.call(
        "changeLearningProgress",
        change({ action: "activity", path: "/learn/request-window" }),
      ),
    ).rejects.toThrow();
    expect(
      (await db.collection(`users/${b.uid}/learningRequests`).get()).empty,
    ).toBe(true);
  });
});

it("profile and meaningful progress serialize together without losing days or quota", async () => {
  const c = await client("profile-progress-race");
  await Promise.all([
    c.call(
      "changeLearnerProfile",
      change({ input: profile, expectedRevision: 0 }),
    ),
    c.call(
      "changeLearningProgress",
      change({
        action: "practice",
        catalogVersion: "dsa-v1",
        slug: "contains-duplicate",
        status: "PRACTICED",
        expectedRevision: 0,
      }),
    ),
  ]);
  const dashboard = await c.call("getLearnerDashboard");
  expect(dashboard.profile.revision).toBe(1);
  expect(dashboard.statuses["contains-duplicate"].status).toBe("PRACTICED");
  expect(
    (await db.doc(`users/${c.uid}/learningRate/current`).get()).data()!.count,
  ).toBe(2);
  const events = await db.collection(`users/${c.uid}/learningEvents`).get();
  expect(events.size).toBe(1);
  const summary = (
    await db.doc(`users/${c.uid}/learningSummary/current`).get()
  ).data()!;
  expect(summary.lastActiveDay).toBe(events.docs[0]!.data().day);
  expect(summary.streak).toBe(1);
});

it("measures bounded durable write footprints and zero-write receipt replay", async () => {
  const c = await client("write-budget"),
    groups = [
      "learnerProfile",
      "learningRate",
      "learnerRequests",
      "practiceStatuses",
      "learningSummary",
      "learningDays",
      "learningEvents",
      "learningRequests",
    ];
  async function versions() {
    const result = new Map<string, string>();
    for (const group of groups) {
      const docs = await db.collection(`users/${c.uid}/${group}`).get();
      for (const d of docs.docs)
        result.set(`${group}/${d.id}`, d.updateTime.toDate().toISOString());
    }
    return result;
  }
  function writes(before: Map<string, string>, after: Map<string, string>) {
    return [...after].filter(([key, value]) => before.get(key) !== value)
      .length;
  }
  const empty = await versions();
  await c.call(
    "changeLearnerProfile",
    change({ input: profile, expectedRevision: 0 }),
  );
  const profileVersions = await versions();
  expect(writes(empty, profileVersions)).toBe(3);
  const command = change({
    action: "practice",
    catalogVersion: "dsa-v1",
    slug: "contains-duplicate",
    status: "PRACTICED",
    expectedRevision: 0,
  });
  await c.call("changeLearningProgress", command);
  const progressVersions = await versions();
  expect(writes(profileVersions, progressVersions)).toBe(6);
  await c.call("changeLearningProgress", command);
  expect(writes(progressVersions, await versions())).toBe(0);
});

it("admits a burst of twelve concurrent reads without lock timeouts or lost increments", async () => {
  const c = await client("read-burst"),
    startedMinute = Math.floor(Date.now() / 60000),
    names = ["getLearnerProfile", "getLearnerDashboard", "getLearningProgress"];
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, (_, i) => c.call(names[i % names.length]!)),
  );
  expect(results.every((result) => result.status === "fulfilled")).toBe(true);
  const counter = (
    await db.doc(`users/${c.uid}/learnerReadRate/current`).get()
  ).data()!;
  if (counter.minute === startedMinute) expect(counter.count).toBe(12);
  else {
    expect(counter.minute).toBe(Math.floor(Date.now() / 60000));
    expect(counter.count).toBeGreaterThan(0);
    expect(counter.count).toBeLessThanOrEqual(12);
  }
  expect(
    (await db.collection(`users/${c.uid}/learningEvents`).get()).empty,
  ).toBe(true);
});

it("shares an atomic 60-read budget across endpoints without charging invalid selectors or mutations", async () => {
  const c = await client("read-budget"),
    other = await client("read-budget-other");
  const ref = db.doc(`users/${c.uid}/learnerReadRate/current`);
  for (const name of [
    "getLearnerProfile",
    "getLearnerDashboard",
    "getLearningProgress",
  ])
    await c.call(name);
  expect((await ref.get()).data()!.count).toBe(3);
  for (const name of [
    "getLearnerProfile",
    "getLearnerDashboard",
    "getLearningProgress",
  ])
    await expect(c.call(name, { uid: other.uid })).rejects.toThrow();
  expect((await ref.get()).data()!.count).toBe(3);
  // Keep the real-server concurrency assertion away from the minute boundary.
  const remaining = 60000 - (Date.now() % 60000);
  if (remaining < 8000)
    await new Promise((resolve) => setTimeout(resolve, remaining + 50));
  await ref.set({ minute: Math.floor(Date.now() / 60000), count: 58 });
  const raced = await Promise.allSettled(
    ["getLearnerProfile", "getLearnerDashboard", "getLearningProgress"].map(
      (name) => c.call(name),
    ),
  );
  expect(raced.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  const denied = raced.filter(
    (r) => r.status === "rejected",
  ) as PromiseRejectedResult[];
  expect(denied).toHaveLength(1);
  expect(denied[0]!.reason.code).toBe("functions/resource-exhausted");
  expect((await ref.get()).data()!.count).toBe(60);
  await expect(c.call("getLearnerDashboard")).rejects.toMatchObject({
    code: "functions/resource-exhausted",
  });
  expect((await other.call("getLearningProgress")).activePlan).toBe(null);
  await c.call(
    "changeLearnerProfile",
    change({ input: profile, expectedRevision: 0 }),
  );
  expect(
    (await db.doc(`users/${c.uid}/learningRate/current`).get()).data()!.count,
  ).toBe(1);
  expect((await ref.get()).data()!.count).toBe(60);
  expect(
    (await db.collection(`users/${c.uid}/learningEvents`).get()).empty,
  ).toBe(true);
  await ref.set({ minute: Math.floor(Date.now() / 60000) - 1, count: 60 });
  expect((await c.call("getLearnerProfile")).revision).toBe(1);
  expect((await ref.get()).data()!.count).toBe(1);
});
