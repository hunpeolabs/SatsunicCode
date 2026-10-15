import { beforeAll, afterAll, expect, it } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: `demo-pp-rules-${Date.now()}`,
    firestore: {
      host: "127.0.0.1",
      port: Number(process.env.FIRESTORE_TEST_PORT ?? 8080),
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
});
afterAll(async () => {
  await env?.cleanup();
});
it("new learner data is owner-only; writes and receipt reads always denied", async () => {
  const uid = `pp-rules-${Date.now()}`,
    a = env.authenticatedContext(uid).firestore(),
    b = env.authenticatedContext(`${uid}-other`).firestore(),
    guest = env.unauthenticatedContext().firestore();
  const groups = [
    "learnerProfile",
    "practiceStatuses",
    "learningSummary",
    "learningDays",
    "learningEvents",
    "learnerRequests",
    "learningRequests",
    "learnerReadRate",
  ];
  await env.withSecurityRulesDisabled(async (c) => {
    for (const group of groups)
      await setDoc(doc(c.firestore(), `users/${uid}/${group}/current`), {
        value: "synthetic",
      });
  });
  for (const group of groups) {
    const path = `users/${uid}/${group}/current`;
    if (group.endsWith("Requests") || group === "learnerReadRate") {
      await assertFails(getDoc(doc(a, path)));
      await assertFails(getDocs(collection(a, `users/${uid}/${group}`)));
    } else {
      await assertSucceeds(getDoc(doc(a, path)));
      await assertSucceeds(getDocs(collection(a, `users/${uid}/${group}`)));
    }
    await assertFails(getDoc(doc(b, path)));
    await assertFails(getDocs(collection(b, `users/${uid}/${group}`)));
    await assertFails(getDoc(doc(guest, path)));
    await assertFails(setDoc(doc(a, path), { status: "VERIFIED" }));
    await assertFails(updateDoc(doc(a, path), { revision: 999 }));
    await assertFails(deleteDoc(doc(a, path)));
  }
  expect(groups.length).toBe(8);
});

it("Google identities cannot select another learner or forge private writes", async () => {
  const uid = `pp-google-owner-${Date.now()}`,
    owner = env.authenticatedContext(uid, {
      firebase: { sign_in_provider: "google.com" },
    }).firestore(),
    other = env.authenticatedContext(`${uid}-other`, {
      firebase: { sign_in_provider: "google.com" },
      ownerUid: uid,
      accessScope: "profile-progress",
    }).firestore(),
    path = `users/${uid}/learnerProfile/current`,
    receipt = `users/${uid}/learnerRequests/receipt`;
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), {
      displayName: "Synthetic private learner",
      revision: 1,
    });
    await setDoc(doc(context.firestore(), receipt), { saved: true });
  });
  await assertSucceeds(getDoc(doc(owner, path)));
  await assertFails(getDoc(doc(other, path)));
  await assertFails(getDocs(collection(other, `users/${uid}/learnerProfile`)));
  for (const client of [owner, other]) {
    await assertFails(setDoc(doc(client, path), { revision: 999 }));
    await assertFails(updateDoc(doc(client, path), { revision: 999 }));
    await assertFails(deleteDoc(doc(client, path)));
    await assertFails(getDoc(doc(client, receipt)));
  }
});

it.each(["google.com", "password", "anonymous"] as const)(
  "preserves direct owner-read policy for %s without granting callable admission",
  async (provider) => {
    const uid = `pp-provider-${provider}-${Date.now()}`,
      owner = env.authenticatedContext(uid, {
        firebase: { sign_in_provider: provider },
      }).firestore(),
      other = env.authenticatedContext(`${uid}-other`, {
        firebase: { sign_in_provider: provider },
      }).firestore(),
      path = `users/${uid}/learningSummary/current`,
      counter = `users/${uid}/learnerReadRate/current`;
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), path), { value: "synthetic" });
      await setDoc(doc(context.firestore(), counter), { count: 1, minute: 1 });
    });
    // Rules owner() checks UID. Google/App Check/mode admission is callable-only.
    await assertSucceeds(getDoc(doc(owner, path)));
    await assertFails(getDoc(doc(other, path)));
    await assertFails(setDoc(doc(owner, path), { value: "forged" }));
    await assertFails(getDoc(doc(owner, counter)));
    await assertFails(setDoc(doc(owner, counter), { count: 0, minute: 0 }));
  },
);
