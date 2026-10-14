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
      port: 8080,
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
