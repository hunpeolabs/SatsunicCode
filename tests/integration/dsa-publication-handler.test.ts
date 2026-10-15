import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { CallableRequest } from "firebase-functions/https";
import index from "../../content/original/dsa/public-index.generated.json";
import { getServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
import { parseDsaReaderBinding } from "../../packages/contracts/src/dsa-public";
import type { StudioDsaInput } from "../../packages/domain/src/studio-dsa";

const endpoint = process.env.DSA_PUBLICATION_EMULATOR_HOST;
const port = Number(endpoint?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/)?.[1]);
const projectId = process.env.DSA_PUBLICATION_DEMO_PROJECT;
if (!port || port > 65535 || [8080, 9099, 5001].includes(port) ||
    process.env.FIRESTORE_EMULATOR_HOST !== endpoint ||
    !projectId || !/^demo-dsa-publication-[a-z0-9-]{1,30}$/.test(projectId))
  throw Error("Explicit isolated loopback Firestore endpoint/demo project required");

let app: App, db: Firestore;
let handler: typeof import("../../functions/src/studio")["changeStudioContentHandler"];
const previousLocal = process.env.FUNCTIONS_EMULATOR;
const prefix = `handler-${crypto.randomUUID().slice(0, 8)}`;
const author = `${prefix}-author`, reviewer = `${prefix}-reviewer`, reader = `${prefix}-reader`;
const grant = (roles: string[]) => ({ active: true, roles, tracks: ["dsa"], expiresAtMs: Date.now() + 3600000 });
const request = (uid: string, data: unknown, provider = "password") => ({ data,
  auth: { uid, token: { firebase: { sign_in_provider: provider } } },
} as unknown as CallableRequest);
const command = (id: string, action = "save", expectedRevision = 0, extra: Record<string, unknown> = {}) => ({
  id, action, expectedRevision, requestId: crypto.randomUUID(), ...extra,
});
function input(native = false, locale: "en" | "vi" = "en"): StudioDsaInput {
  const row = index.entries.find(entry => entry.interface === (native ? "js-semantics-v1" : "json-solve-v1"))!;
  const binding = parseDsaReaderBinding({ slug: row.slug, revision: row.revision, interface: row.interface,
    hashFormat: row.hashFormat, publicArtifactHash: row.publicArtifactHash });
  const descriptor = getServerDsaPublicRegistry().registration.get(binding);
  return { format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: binding.slug, locale,
    binding, title: descriptor.title[locale], difficulty: descriptor.difficulty,
    rights: "Synthetic editorial fixture only", outcome: "Validate authenticated publication handler", relatedIds: [] };
}
const read = async (path: string) => (await db.doc(path).get()).data();
const snapshot = async (uid: string, c: ReturnType<typeof command>) => Promise.all([
  `studioContent/${c.id}`, `studioReceipts/${uid}-${c.requestId}`, `studioRate/${uid}`,
].map(read));
beforeAll(async () => {
  process.env.FUNCTIONS_EMULATOR = "true";
  app = initializeApp({ projectId }); db = getFirestore(app);
  handler = (await import("../../functions/src/studio")).changeStudioContentHandler;
  const batch = db.batch();
  batch.set(db.doc(`studioAccess/${author}`), grant(["editor", "reviewer", "publisher"]));
  batch.set(db.doc(`studioAccess/${reviewer}`), grant(["reviewer", "publisher"]));
  batch.set(db.doc(`studioAccess/${reader}`), grant(["reviewer"]));
  await batch.commit();
});
afterAll(async () => {
  if (previousLocal === undefined) delete process.env.FUNCTIONS_EMULATOR;
  else process.env.FUNCTIONS_EMULATOR = previousLocal;
  await db?.terminate(); if (app) await deleteApp(app);
  // Dedicated ephemeral demo emulator is stopped by the caller. Never reset shared data.
});

describe("actual publication handler + generated registry + isolated Firestore", () => {
  for (const native of [false, true]) it(`publishes a registered ${native ? "native" : "algorithm"} pair using independent review`, async () => {
    for (const locale of ["en", "vi"] as const) {
      const id = `${prefix}-${native ? "native" : "algorithm"}-${locale}`;
      const value = input(native, locale);
      expect(await handler(request(author, command(id, "save", 0, { input: value })))).toMatchObject({ revision: 1 });
      await handler(request(author, command(id, "submit", 1)));
      await handler(request(reviewer, command(id, "approve", 2, { expectedDependencyKeys: [] })));
      const result = await handler(request(reviewer, command(id, "publish", 3, { expectedPromotionRevision: 0 })));
      expect(result).toMatchObject({ revision: 4, publication: { phase: locale === "en" ? "STAGED" : "PROMOTED" } });
      if (locale === "en") expect(await read(`publicDsaBindings/${value.slug}`)).toBeUndefined();
      else expect(await read(`publicDsaBindings/${value.slug}`)).toMatchObject({ binding: value.binding });
    }
  });
  it("rejects a forged hash before writing content, receipts or rate state", async () => {
    const value = input(); value.binding = { ...value.binding, publicArtifactHash: "0".repeat(64) };
    const c = command(`${prefix}-forged`, "save", 0, { input: value });
    const before = await snapshot(author, c);
    await expect(handler(request(author, c))).rejects.toMatchObject({ code: "failed-precondition", message: "UNREGISTERED_DSA_BINDING" });
    expect(await snapshot(author, c)).toEqual(before);
  });
  it("rejects missing identity, anonymous identity and wrong role without writes", async () => {
    const c = command(`${prefix}-denied`, "save", 0, { input: input() });
    const before = await snapshot(reader, c);
    await expect(handler({ data: c } as CallableRequest)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(handler(request(author, c, "anonymous"))).rejects.toMatchObject({ code: "permission-denied" });
    await expect(handler(request(reader, c))).rejects.toMatchObject({ code: "permission-denied", message: "TASK_ACCESS_REQUIRED" });
    expect(await snapshot(reader, c)).toEqual(before);
  });
  it("rejects author self review even when the author also holds the reviewer role", async () => {
    const id = `${prefix}-self-review`;
    await handler(request(author, command(id, "save", 0, { input: input() })));
    await handler(request(author, command(id, "submit", 1)));
    const c = command(id, "approve", 2, { expectedDependencyKeys: [] });
    const before = await snapshot(author, c);
    await expect(handler(request(author, c))).rejects.toMatchObject({ code: "permission-denied", message: "INDEPENDENT_REVIEW_REQUIRED" });
    expect(await snapshot(author, c)).toEqual(before);
  });
  it("replays once, rejects changed payload, and checks revoked grants before replay", async () => {
    const uid = `${prefix}-replay`;
    await db.doc(`studioAccess/${uid}`).set(grant(["editor"]));
    const c = command(`${prefix}-replay`, "save", 0, { input: input() });
    const result = await handler(request(uid, c)), before = await snapshot(uid, c);
    expect(await handler(request(uid, c))).toEqual(result);
    expect(await snapshot(uid, c)).toEqual(before);
    await expect(handler(request(uid, { ...c, expectedRevision: 1 }))).rejects.toMatchObject({ code: "failed-precondition", message: "REQUEST_CONFLICT" });
    await db.doc(`studioAccess/${uid}`).update({ active: false });
    await expect(handler(request(uid, c))).rejects.toMatchObject({ code: "permission-denied" });
    expect(await snapshot(uid, c)).toEqual(before);
  });
});
