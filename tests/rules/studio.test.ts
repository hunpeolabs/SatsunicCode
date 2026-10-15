import { beforeAll, afterAll, describe, it } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  limit,
  where,
} from "firebase/firestore";
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-satsuniccode",
    firestore: {
      host: "127.0.0.1",
      port: Number(process.env.FIRESTORE_TEST_PORT ?? 8080),
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(
      doc(ctx.firestore(), "publicStudioContent/lesson--rules-check--vi"),
      { kind: "lesson", locale: "vi", input: { title: "Safe public content" } },
    );
    await setDoc(doc(ctx.firestore(), "publicStudioVersions/rules-check--1"), {
      input: { title: "Immutable content" },
    });
  });
});
afterAll(async () => {
  await env?.cleanup();
});
describe("Studio privacy rules", () => {
  it("denies private SDK reads and writes even for staff claims", async () => {
    for (const db of [
      env.unauthenticatedContext().firestore(),
      env
        .authenticatedContext("staff", { studio: true, admin: true })
        .firestore(),
    ])
      for (const path of [
        "studioManagementAccess/staff",
        "studioAccessRequests/private",
        "studioAccessLinks/private",
        "studioPageCursors/private",
        "studioProjectAttempts/private",
        "studioProjectAttempts/private/reviews/private",
        "users/staff/projectWork/private",
        "users/staff/projectEvidence/private",
        "users/staff/projectEvidenceCurrent/private",
        "users/staff/studioEnrollments/private",
        "organizations/private/interviewMaterials/private",
        "organizations/private/interviewVersions/private",
        "studioSupportCases/private",
        "studioSupportCases/private/notes/private",
        "studioSupportCases/private/assignments/private",
        "studioAssets/private",
        "studioImports/private",
        "studioManagementAudit/private",
        "studioSiteConfig/current",
        "studioAccess/staff",
        "studioContent/private",
        "studioContent/private/publications/1",
        "studioAudit/private",
        "studioReceipts/private",
        "studioRate/staff",
        "studioDaily/private",
        "studioCatalog/private",
        "studioLive/private",
      ]) {
        await assertFails(getDoc(doc(db, path)));
        await assertFails(setDoc(doc(db, path), { active: true }));
      }
  });
  it("serves public snapshots but rejects writes and unbounded lists", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(
      getDoc(doc(db, "publicStudioContent/lesson--rules-check--vi")),
    );
    await assertSucceeds(
      getDoc(doc(db, "publicStudioVersions/rules-check--1")),
    );
    await assertSucceeds(
      getDocs(
        query(
          collection(db, "publicStudioContent"),
          where("kind", "==", "lesson"),
          where("locale", "==", "vi"),
          limit(21),
        ),
      ),
    );
    await assertFails(getDocs(collection(db, "publicStudioContent")));
    await assertFails(
      getDocs(query(collection(db, "publicStudioContent"), limit(51))),
    );
    await assertFails(
      getDocs(query(collection(db, "publicStudioVersions"), limit(1))),
    );
    for (const path of [
      "publicStudioContent/lesson--rules-check--vi",
      "publicStudioVersions/rules-check--1",
    ])
      await assertFails(setDoc(doc(db, path), { input: { body: "forged" } }));
  });
});
