import { beforeAll, afterAll, describe, it } from "vitest";
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, limit, writeBatch } from "firebase/firestore";
const allocated = process.env.DSA_PUBLICATION_EMULATOR_HOST;
const match = allocated?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/), port = Number(match?.[1]);
const projectId = process.env.DSA_PUBLICATION_DEMO_PROJECT;
if (!match || port > 65535 || [8080, 9099, 5001].includes(port) || process.env.FIRESTORE_EMULATOR_HOST !== allocated ||
    !projectId || !/^demo-dsa-publication-[a-z0-9-]{1,30}$/.test(projectId)) throw Error("Explicit isolated demo rules lane required");
let env: RulesTestEnvironment;
const paths = ["publicDsaBindings/rules-owned", "publicDsaBindings/rules-owned--dsa-001-v1", "studioDsaPairs/rules-owned--dsa-001-v1",
  "studioAudit/rules-owned", "studioReceipts/rules-owned", "executionOwners/rules-owned", "verifiedProgress/rules-owned",
  "publicStudioContent/lesson--rules-owned--en", "publicStudioVersions/rules-owned--1"];
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { host: "127.0.0.1", port, rules: readFileSync("firestore.rules", "utf8") } });
  await env.withSecurityRulesDisabled(async ctx => {
    const batch = writeBatch(ctx.firestore()); for (const path of paths) batch.set(doc(ctx.firestore(), path), { ownedRulesFixture: true }); await batch.commit();
  });
});
afterAll(async () => {
  if (env) {
    await env.withSecurityRulesDisabled(async ctx => {
      const batch = writeBatch(ctx.firestore()); for (const path of paths) batch.delete(doc(ctx.firestore(), path)); await batch.commit();
    });
    await env.cleanup();
  }
});
describe("paired publication public reads and private denials", () => {
  it("serves exact pointer/pair and retained Studio versions to anonymous and signed-in readers", async () => {
    for (const db of [env.unauthenticatedContext().firestore(), env.authenticatedContext("reader").firestore()])
      for (const path of paths.filter(p => p.startsWith("public"))) await assertSucceeds(getDoc(doc(db, path)));
  });
  it("denies every mapping list/write/delete even with staff claims", async () => {
    for (const db of [env.unauthenticatedContext().firestore(), env.authenticatedContext("staff", { admin: true, studio: true }).firestore()]) {
      await assertFails(getDocs(query(collection(db, "publicDsaBindings"), limit(1))));
      await assertFails(getDocs(collection(db, "publicDsaBindings")));
      for (const path of paths.slice(0, 2)) { await assertFails(setDoc(doc(db, path), { forged: true })); await assertFails(deleteDoc(doc(db, path))); }
    }
  });
  it("keeps private pair/provenance/audit/receipt/execution/progress denied for readers and staff", async () => {
    for (const db of [env.unauthenticatedContext().firestore(), env.authenticatedContext("staff", { admin: true, studio: true }).firestore()])
      for (const path of paths.filter(p => !p.startsWith("public"))) {
        await assertFails(getDoc(doc(db, path))); await assertFails(setDoc(doc(db, path), { forged: true }));
      }
  });
  it("preserves generic bounded alias listing and denies immutable version listing/writes", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDocs(query(collection(db, "publicStudioContent"), limit(1))));
    await assertFails(getDocs(collection(db, "publicStudioContent")));
    await assertFails(getDocs(query(collection(db, "publicStudioVersions"), limit(1))));
    await assertFails(setDoc(doc(db, "publicStudioVersions/rules-owned--1"), { forged: true }));
  });
});
