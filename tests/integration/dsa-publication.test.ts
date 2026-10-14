import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore, type DocumentReference } from "firebase-admin/firestore";
import type { CallableRequest } from "firebase-functions/https";
import { blankStudioInput, studioGrant, type StudioInput } from "../../packages/domain/src/studio";
import { dsaPairKey, type StudioDsaInput, type StudioDsaRecord } from "../../packages/domain/src/studio-dsa";
import { planStudioDsaChange, dsaTransactionPort, applyDsaChangePlan, resolveDsaPublication, DsaPublicationError,
  type DsaRegistrationPort } from "../../functions/src/studio-dsa";

const allocated = process.env.DSA_PUBLICATION_EMULATOR_HOST;
const endpoint = allocated?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/), port = Number(endpoint?.[1]);
const projectId = process.env.DSA_PUBLICATION_DEMO_PROJECT;
if (!endpoint || port > 65535 || [8080, 9099, 5001].includes(port) || process.env.FIRESTORE_EMULATOR_HOST !== allocated ||
    !projectId || !/^demo-dsa-publication-[a-z0-9-]{1,30}$/.test(projectId))
  throw Error("Explicit isolated loopback Firestore endpoint/demo project required; shared/default endpoints forbidden");
let app: App, db: Firestore;
let handler: typeof import("../../functions/src/studio")["changeStudioContentHandler"];
let refs: Map<string, DocumentReference>;
const oldLocal = process.env.FUNCTIONS_EMULATOR;
const now = Date.UTC(2026, 9, 13, 12);
const grants = { active: true, roles: ["editor", "reviewer", "publisher"], tracks: ["dsa"], expiresAtMs: Date.now() + 3600000 };
const input = (locale: "en" | "vi", version = 1, native = false): StudioDsaInput => ({
  format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: native ? "create-hello-world-function" : "contains-duplicate", locale,
  binding: { slug: native ? "create-hello-world-function" : "contains-duplicate", revision: `dsa-${native ? "421" : "001"}-v${version}`,
    interface: native ? "js-semantics-v1" : "json-solve-v1", hashFormat: "dsa-public-artifact-v1", publicArtifactHash: "a".repeat(64) },
  title: locale === "en" ? "Original title" : "Tên bài độc lập", difficulty: "Easy", rights: "Independent", outcome: "Concrete learning outcome", relatedIds: [],
});
const registration: DsaRegistrationPort = { get(binding) {
  if (binding.publicArtifactHash !== "a".repeat(64)) throw new DsaPublicationError("UNREGISTERED_DSA_BINDING");
  return { binding, title: { en: "Original title", vi: "Tên bài độc lập" }, difficulty: "Easy",
    languages: binding.interface === "json-solve-v1" ? ["python", "javascript", "typescript", "java"] : ["javascript", "typescript"] };
} };
const request = (uid: string, data: unknown): CallableRequest => ({ data, auth: { uid, token: { firebase: { sign_in_provider: "password" } } } } as unknown as CallableRequest);
function track(path: string) { const ref = db.doc(path); refs.set(path, ref); return ref; }
async function state(id: string) { return (await db.doc(`studioContent/${id}`).get()).data() as StudioDsaRecord | undefined; }
async function own(uid: string, command: unknown) {
  if (process.env.FIRESTORE_EMULATOR_HOST !== allocated) throw Error("Allocated endpoint changed");
  return db.runTransaction(async tx => {
    const access = studioGrant.parse((await tx.get(db.doc(`studioAccess/${uid}`))).data());
    const plan = await planStudioDsaChange(dsaTransactionPort(tx, db), { uid, access, command, now }, registration);
    for (const write of plan.writes) track(write.path);
    applyDsaChangePlan(tx, db, plan); return plan.result;
  });
}
async function change(uid: string, id: string, action: string, extra: Record<string, unknown> = {}) {
  return own(uid, { requestId: crypto.randomUUID(), id, action, expectedRevision: (await state(id))?.revision ?? 0, ...extra });
}
async function approved(id: string, value: StudioDsaInput) {
  await change(`author-${value.locale}`, id, "save", { input: value });
  await change(`author-${value.locale}`, id, "submit");
  await change("reviewer", id, "approve", { expectedDependencyKeys: [] });
}
async function pair(version = 1, base = 0, native = false) {
  await approved(`en-${version}`, input("en", version, native)); await approved(`vi-${version}`, input("vi", version, native));
  await change("publisher", `en-${version}`, "publish", { expectedPromotionRevision: base });
  await change("publisher", `vi-${version}`, "publish", { expectedPromotionRevision: base });
}
async function snapshots(paths: string[]) { return Promise.all(paths.map(async p => (await db.doc(p).get()).data() ?? null)); }
beforeAll(async () => {
  process.env.FUNCTIONS_EMULATOR = "true";
  // Default app is required by the unchanged generic handler; this config selects this file only.
  app = initializeApp({ projectId }); db = getFirestore(app);
  handler = (await import("../../functions/src/studio")).changeStudioContentHandler;
});
beforeEach(async () => {
  refs = new Map();
  const batch = db.batch();
  for (const uid of ["author-en", "author-vi", "reviewer", "publisher", "legacy-author"])
    batch.set(track(`studioAccess/${uid}`), grants);
  await batch.commit();
});
afterEach(async () => {
  // Only exact refs created/read as owned fixtures; never clear/reset/delete a collection/project.
  const batch = db.batch(); for (const ref of refs.values()) batch.delete(ref); await batch.commit();
});
afterAll(async () => {
  if (oldLocal === undefined) delete process.env.FUNCTIONS_EMULATOR; else process.env.FUNCTIONS_EMULATOR = oldLocal;
  await db.terminate(); await deleteApp(app);
});
describe("actual owning transactions on allocated demo Firestore; no provider/learner execution", () => {
  for (const native of [false, true]) it(`first locale remains undiscoverable; matching ${native ? "native" : "algorithm"} pair promotes atomically`, async () => {
    await approved("en-1", input("en", 1, native)); await approved("vi-1", input("vi", 1, native));
    const slug = input("en", 1, native).slug;
    const staged = await change("publisher", "en-1", "publish", { expectedPromotionRevision: 0 });
    expect(staged.publication?.phase).toBe("STAGED");
    expect(await snapshots([`publicDsaBindings/${slug}`, `publicStudioContent/challenge--${slug}--en`, "studioLive/en-1", "studioDaily/dsa--2026-10-13"])).toEqual([null, null, null, null]);
    const promoted = await change("publisher", "vi-1", "publish", { expectedPromotionRevision: 0 });
    expect(promoted.publication).toMatchObject({ phase: "PROMOTED", promotionRevision: 1 });
    const read = { get: async (path: string) => (await db.doc(path).get()).data() };
    expect(await resolveDsaPublication(read, slug, undefined, registration)).toMatchObject({ state: "PUBLISHED", executionAvailable: false });
    expect((await state("en-1"))?.revision).toBe(4);
  });
  it("concurrent opposite locales share one pair and retries create one receipt/version each", async () => {
    await approved("en-1", input("en")); await approved("vi-1", input("vi"));
    const en = { requestId: crypto.randomUUID(), id: "en-1", action: "publish", expectedRevision: 3, expectedPromotionRevision: 0 };
    const vi = { ...en, id: "vi-1", requestId: crypto.randomUUID() };
    const results = await Promise.all([own("publisher", en), own("publisher", vi)]);
    expect(results.map(r => r.publication?.phase).sort()).toEqual(["PROMOTED", "STAGED"]);
    const before = await snapshots(["publicDsaBindings/contains-duplicate", "studioRate/publisher", "studioContent/en-1"]);
    const replay = await Promise.all(Array.from({ length: 6 }, () => own("publisher", en)));
    expect(new Set(replay.map(r => JSON.stringify(r))).size).toBe(1);
    expect(await snapshots(["publicDsaBindings/contains-duplicate", "studioRate/publisher", "studioContent/en-1"])).toEqual(before);
    await expect(own("publisher", { ...en, expectedPromotionRevision: 1 })).rejects.toMatchObject({ code: "REQUEST_CONFLICT" });
  });
  it("a failed opposite approval check commits no partial discovery/receipt/record mutation", async () => {
    await approved("en-1", input("en")); await approved("vi-1", input("vi"));
    await change("publisher", "en-1", "publish", { expectedPromotionRevision: 0 });
    await change("author-en", "en-1", "save", { input: { ...input("en"), outcome: "Changed after stage" } });
    const c = { requestId: crypto.randomUUID(), id: "vi-1", action: "publish", expectedRevision: 3, expectedPromotionRevision: 0 };
    const paths = ["studioContent/vi-1", "studioRate/publisher", "publicDsaBindings/contains-duplicate", `studioReceipts/publisher-${c.requestId}`];
    const before = await snapshots(paths);
    await expect(own("publisher", c)).rejects.toMatchObject({ code: "STAGED_APPROVAL_INVALID" });
    expect(await snapshots(paths)).toEqual(before);
  });
  it("stale v1 base cannot be reset by a new command after v2 promotion", async () => {
    await approved("en-old", input("en")); await change("publisher", "en-old", "publish", { expectedPromotionRevision: 0 });
    await pair(2); await approved("vi-old", input("vi"));
    await expect(change("publisher", "vi-old", "publish", { expectedPromotionRevision: 1 })).rejects.toMatchObject({ code: "STALE_PENDING_BASE" });
    expect((await state("vi-old"))?.revision).toBe(3);
    expect((await db.doc("publicDsaBindings/contains-duplicate").get()).data()?.binding.revision).toBe("dsa-001-v2");
  });
  it("newer staging preserves older paired discovery and immutable metadata replacement is rejected", async () => {
    await pair(); const paths = ["publicDsaBindings/contains-duplicate", "publicStudioContent/challenge--contains-duplicate--en", "publicStudioContent/challenge--contains-duplicate--vi"];
    const before = await snapshots(paths);
    await approved("en-2", input("en", 2)); await change("publisher", "en-2", "publish", { expectedPromotionRevision: 1 });
    expect(await snapshots(paths)).toEqual(before);
    await change("author-en", "en-1", "save", { input: { ...input("en"), rights: "Changed rights" } });
    await change("author-en", "en-1", "submit"); await change("reviewer", "en-1", "approve", { expectedDependencyKeys: [] });
    await expect(change("publisher", "en-1", "publish", { expectedPromotionRevision: 1 })).rejects.toMatchObject({ code: "IMMUTABLE_PAIR_EXISTS" });
    expect(await snapshots(paths)).toEqual(before);
  });
  it("current revoked grant and publisher equal to either author reject with no writes", async () => {
    await approved("en-1", input("en")); await approved("vi-1", input("vi"));
    await change("publisher", "en-1", "publish", { expectedPromotionRevision: 0 });
    await expect(change("author-en", "vi-1", "publish", { expectedPromotionRevision: 0 })).rejects.toMatchObject({ code: "INDEPENDENT_PUBLISHER_REQUIRED" });
    await db.doc("studioAccess/publisher").update({ active: false });
    await expect(change("publisher", "vi-1", "publish", { expectedPromotionRevision: 0 })).rejects.toMatchObject({ code: "STUDIO_ACCESS_REQUIRED" });
    expect((await state("vi-1"))?.revision).toBe(3);
  });
  it("retained rollback has associated record/shared CAS, preserves both histories and replays exactly", async () => {
    await pair(); await pair(2, 1);
    const immutablePaths = ["publicDsaBindings/contains-duplicate--dsa-001-v1", "publicDsaBindings/contains-duplicate--dsa-001-v2", "publicStudioVersions/en-1--4", "publicStudioVersions/en-2--4"];
    const before = await snapshots(immutablePaths);
    const c = { requestId: crypto.randomUUID(), id: "en-2", action: "publish", expectedRevision: 4, expectedPromotionRevision: 2,
      promotionIntent: { kind: "rollback", targetPairKey: dsaPairKey(input("en").binding), reason: "Restore retained reviewed pair" } };
    const rolled = await own("publisher", c);
    expect(rolled.publication).toMatchObject({ phase: "ROLLED_BACK", promotionRevision: 3 });
    expect(await snapshots(immutablePaths)).toEqual(before);
    expect(await own("publisher", c)).toEqual(rolled);
    expect((await state("en-2"))?.revision).toBe(4);
    await approved("unrelated", input("en", 3));
    await expect(own("publisher", { ...c, requestId: crypto.randomUUID(), id: "unrelated", expectedRevision: 3, expectedPromotionRevision: 3 })).rejects.toMatchObject({ code: "ROLLBACK_RECORD_MISMATCH" });
    await expect(own("publisher", { ...c, requestId: crypto.randomUUID() })).rejects.toMatchObject({ code: "PROMOTION_REVISION_CHANGED" });
  });
  it("changed/deleted linked publications fail inside the transaction before staging", async () => {
    const publication = { id: "dep", revision: 1, publishedAtMs: now, dependencies: [], input: { ...blankStudioInput("lesson"),
      slug: "dep", title: "Independent dependency", body: "Independent text", rights: "Independent rights", outcome: "Concrete outcome" } };
    await track("publicStudioVersions/dep--1").set(publication); await track("studioLive/dep").set({ versionKey: "dep--1", revision: 1 });
    await change("author-en", "en-1", "save", { input: { ...input("en"), relatedIds: ["dep"] } });
    await change("author-en", "en-1", "submit"); await change("reviewer", "en-1", "approve", { expectedDependencyKeys: ["dep--1"] });
    await db.doc("studioLive/dep").set({ versionKey: "dep--2", revision: 2 });
    await expect(change("publisher", "en-1", "publish", { expectedPromotionRevision: 0 })).rejects.toMatchObject({ code: "DEPENDENCY_CHANGED" });
    await db.doc("studioLive/dep").set({ versionKey: "dep--1", revision: 1 }); await db.doc("publicStudioVersions/dep--1").delete();
    await expect(change("publisher", "en-1", "publish", { expectedPromotionRevision: 0 })).rejects.toMatchObject({ code: "DEPENDENCY_MISSING" });
    expect((await state("en-1"))?.revision).toBe(3);
    expect((await db.doc("publicStudioVersions/en-1--4").get()).exists).toBe(false);
  });
  it("default actual handler rejects bound publication registration and generic management import cannot bypass", async () => {
    const c = { requestId: crypto.randomUUID(), id: "default-bound", action: "save", expectedRevision: 0, input: input("en") };
    await expect(handler(request("author-en", c))).rejects.toMatchObject({ code: "unavailable", message: "REGISTRATION_UNAVAILABLE" });
    let callbacks = 0;
    await expect(handler(request("author-en", c), async () => { callbacks++; })).rejects.toMatchObject({ code: "failed-precondition", message: "BOUND_IMPORT_UNSUPPORTED" });
    expect(callbacks).toBe(0); expect(await state("default-bound")).toBeUndefined();
  });
  it("unchanged actual handler preserves generic save/import, review/publish/replay/restore and reserved slug rejection", async () => {
    const value: StudioInput = { ...blankStudioInput("lesson"), slug: "generic-owned", title: "Generic", body: "Independent body", outcome: "Concrete outcome", rights: "Independent rights" };
    const generic = async (uid: string, action: string, extra: Record<string, unknown> = {}, id = "generic") => {
      const previous = (await db.doc(`studioContent/${id}`).get()).data();
      const c = { requestId: crypto.randomUUID(), id, action, expectedRevision: previous?.revision ?? 0, ...extra };
      const result = await handler(request(uid, c));
      for (const path of [`studioContent/${id}`, `studioReceipts/${uid}-${c.requestId}`, `studioAudit/${uid}-${c.requestId}`, `studioRate/${uid}`]) track(path);
      return { result, c };
    };
    let hook = 0;
    const saved = await handler(request("legacy-author", { requestId: "00000000-0000-4000-8000-000000000001", id: "generic", action: "save", expectedRevision: 0, input: value }), async (_tx, uid, input) => {
      hook++; expect(uid).toBe("legacy-author"); expect(input).toEqual(value);
    });
    for (const path of ["studioContent/generic", "studioReceipts/legacy-author-00000000-0000-4000-8000-000000000001", "studioAudit/legacy-author-00000000-0000-4000-8000-000000000001", "studioRate/legacy-author"]) track(path);
    expect(saved).toEqual({ id: "generic", revision: 1, status: "draft" }); expect(hook).toBe(1);
    await generic("legacy-author", "submit"); await generic("reviewer", "approve", { expectedDependencyKeys: [] });
    const published = await generic("publisher", "publish");
    for (const path of ["publicStudioVersions/generic--4", "publicStudioContent/lesson--generic-owned--vi", "studioContent/generic/publications/4", "studioLive/generic", `studioDaily/dsa--${new Date().toISOString().slice(0, 10)}`]) track(path);
    expect(await handler(request("publisher", published.c))).toEqual(published.result);
    expect((await generic("legacy-author", "restore", { restoreRevision: 4 })).result).toMatchObject({ revision: 5, status: "draft" });
    const reserved = { ...value, slug: "contains-duplicate" };
    await generic("legacy-author", "save", { input: reserved }, "reserved-generic"); await generic("legacy-author", "submit", {}, "reserved-generic");
    await generic("reviewer", "approve", { expectedDependencyKeys: [] }, "reserved-generic");
    await expect(generic("publisher", "publish", {}, "reserved-generic")).rejects.toMatchObject({ code: "failed-precondition" });
  });
  it("actual handler retains authentication and bound-to-generic replacement denial", async () => {
    await expect(handler({ data: {} } as CallableRequest)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(handler({ ...request("anonymous", {}), auth: { uid: "anonymous", token: { firebase: { sign_in_provider: "anonymous" } } } } as unknown as CallableRequest)).rejects.toMatchObject({ code: "permission-denied" });
    await approved("en-1", input("en"));
    const generic = { ...blankStudioInput("lesson"), title: "Cannot convert" };
    await expect(handler(request("author-en", { requestId: crypto.randomUUID(), id: "en-1", action: "save", expectedRevision: 3, input: generic }))).rejects.toMatchObject({ code: "failed-precondition" });
    expect((await state("en-1"))?.input.format).toBe("studio-dsa-bound-v1");
  });
});
