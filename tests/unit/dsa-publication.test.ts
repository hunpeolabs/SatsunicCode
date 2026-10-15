import { readFileSync } from "node:fs";
import { historicalPublicRegistrations } from "../../content/original/dsa/public-revisions";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import currentIndex from "../../content/original/dsa/public-index.generated.json";
import archiveIndex from "../../content/original/dsa/public-archive.generated.json";
import catalog from "../../content/reference/neetcode-catalog.json";
import { studioCommand, blankStudioInput, type StudioGrant } from "../../packages/domain/src/studio";
import { studioDsaInput, studioDsaCommand, parseStudioChangeCommand, parseDsaMetadata, dsaPublicationPointer,
  dsaPairKey, parseDsaPair, parseDsaPublication, type StudioDsaInput, type StudioDsaRecord } from "../../packages/domain/src/studio-dsa";
import { planStudioDsaChange, studioDsaDigest, studioDsaDetail, resolveDsaPublication, buildDsaRegistration,
  DsaPublicationError, dsaPublicationEvidenceDigest, type DsaReadPort, type DsaRegistrationPort, type DsaChangePlan } from "../../functions/src/studio-dsa";
import { bindingOf, parseDsaDraftIndex, parseDsaPublicArchiveIndex, artifactHashInput, parseDsaPublicArtifact } from "../../content/original/dsa/public-index-contract";
const now = Date.UTC(2026, 9, 13, 12);
const access: StudioGrant = { active: true, roles: ["editor", "reviewer", "publisher"], tracks: ["dsa"], expiresAtMs: now + 60000 };
const input = (locale: "en" | "vi" = "en", version = 1, native = false): StudioDsaInput => ({
  format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: native ? "create-hello-world-function" : "contains-duplicate", locale,
  binding: { slug: native ? "create-hello-world-function" : "contains-duplicate", revision: `dsa-${native ? "421" : "001"}-v${version}`,
    interface: native ? "js-semantics-v1" : "json-solve-v1", hashFormat: "dsa-public-artifact-v1", publicArtifactHash: "a".repeat(64) },
  title: locale === "en" ? "Original title" : "Tên bài độc lập", difficulty: "Easy", rights: "Independent rights", outcome: "A concrete learning outcome", relatedIds: [],
});
const registration: DsaRegistrationPort = { get(binding) {
  if (binding.publicArtifactHash !== "a".repeat(64)) throw new DsaPublicationError("UNREGISTERED_DSA_BINDING");
  return { binding, title: { en: "Original title", vi: "Tên bài độc lập" }, difficulty: "Easy",
    languages: binding.interface === "json-solve-v1" ? ["python", "javascript", "typescript", "java"] : ["javascript", "typescript"] };
} };
class Memory implements DsaReadPort {
  data = new Map<string, unknown>(); reads = new Set<string>();
  async get(path: string) { this.reads.add(path); return this.data.has(path) ? structuredClone(this.data.get(path)) : undefined; }
  snapshot() { return structuredClone([...this.data]); }
  apply(plan: DsaChangePlan) {
    for (const write of plan.writes) {
      if (write.op === "delete") this.data.delete(write.path);
      else if (write.op === "increment") {
        const before = this.data.get(write.path) as Record<string, number> | undefined;
        this.data.set(write.path, { ...write.value, [write.field]: (before?.[write.field] ?? 0) + write.amount });
      } else {
        if (write.op === "create" && this.data.has(write.path)) throw Error("DUPLICATE_CREATE");
        this.data.set(write.path, structuredClone(write.value));
      }
    }
  }
  async change(id: string, action: string, actor: string, fields: Record<string, unknown> = {}, grant = access) {
    const record = this.data.get(`studioContent/${id}`) as StudioDsaRecord | undefined;
    const command = { requestId: crypto.randomUUID(), id, action, expectedRevision: record?.revision ?? 0, ...fields };
    const plan = await planStudioDsaChange(this, { uid: actor, access: grant, now, command }, registration);
    this.apply(plan); return { plan, command };
  }
}
async function approved(store: Memory, id: string, value: StudioDsaInput, author = `author-${id}`) {
  await store.change(id, "save", author, { input: value });
  await store.change(id, "submit", author);
  await store.change(id, "approve", "reviewer", { expectedDependencyKeys: [] });
}
async function pair(store: Memory, version = 1, base = 0, native = false) {
  const en = `en-v${version}`, vi = `vi-v${version}`;
  await approved(store, en, input("en", version, native)); await approved(store, vi, input("vi", version, native));
  const staged = await store.change(en, "publish", "publisher", { expectedPromotionRevision: base });
  const promoted = await store.change(vi, "publish", "publisher", { expectedPromotionRevision: base });
  return { en, vi, staged, promoted };
}
async function denied(store: Memory, command: unknown, code: string, actor = "publisher", grant = access) {
  const before = store.snapshot();
  await expect(planStudioDsaChange(store, { uid: actor, access: grant, now, command }, registration)).rejects.toMatchObject({ code });
  expect(store.snapshot()).toEqual(before);
}
const command = (id: string, revision: number, extra: Record<string, unknown> = {}) => ({ requestId: crypto.randomUUID(), id,
  action: "publish", expectedRevision: revision, expectedPromotionRevision: 0, ...extra });

describe("bound contracts preserve generic identity and strict public/private separation", () => {
  it("accepts native metadata without invented generic Input/Output fields", () => {
    expect(studioDsaInput.parse(input("vi", 1, true))).toEqual(input("vi", 1, true));
    for (const extra of [{ body: "fake" }, { examples: [] }, { approvedBy: "attacker" }, { binding: { ...input().binding, slug: "other" } }, { locale: "fr" }])
      expect(studioDsaInput.safeParse({ ...input(), ...extra }).success).toBe(false);
    expect(studioDsaInput.safeParse({ ...input(), relatedIds: Array(21).fill("linked") }).success).toBe(false);
    expect(studioDsaCommand.safeParse(command("en", Number.MAX_SAFE_INTEGER + 1)).success).toBe(false);
    expect(studioDsaCommand.safeParse({ ...command("en", 1), action: "save" }).success).toBe(false);
  });
  it("retains a fixed legacy parsed command representation and SHA input", () => {
    const raw = { id: "legacy", requestId: "00000000-0000-4000-8000-000000000001", expectedRevision: 3, action: "approve", expectedDependencyKeys: [] };
    const bytes = '{"requestId":"00000000-0000-4000-8000-000000000001","action":"approve","id":"legacy","expectedRevision":3,"expectedDependencyKeys":[]}';
    expect(JSON.stringify(parseStudioChangeCommand(raw))).toBe(bytes);
    expect(parseStudioChangeCommand(raw)).toEqual(studioCommand.parse(raw));
    expect(studioDsaDigest(parseStudioChangeCommand(raw))).toBe(createHash("sha256").update(bytes).digest("hex"));
  });
  it("rejects malformed pair keys, dangling pointer identity and oversized metadata before recursive parsing", () => {
    expect(() => parseDsaPair({ format: "dsa-publication-pair-v1", binding: input().binding, versions: { en: "en--4", vi: "vi--4" }, publishedAtMs: now }, "wrong")).toThrow("INVALID_DSA_PAIR_KEY");
    expect(() => parseDsaMetadata(dsaPublicationPointer, { format: "dsa-publication-pointer-v1", slug: "other", binding: input().binding,
      pairKey: dsaPairKey(input().binding), promotionRevision: 1, promotedAtMs: now })).toThrow();
    expect(() => parseDsaMetadata(studioDsaInput, { ...input(), rights: "x".repeat(65537) })).toThrow("INVALID_PUBLIC_DSA_DATA");
    let deep: unknown = 1; for (let i = 0; i < 34; i++) deep = { child: deep };
    expect(() => parseDsaMetadata(studioDsaInput, deep)).toThrow("INVALID_PUBLIC_DSA_DATA");
  });
});
describe("data-only registration is identity metadata, not publish approval", () => {
  it("joins all450 strict current identities to actual catalog difficulty", () => {
    const historical = new Map(historicalPublicRegistrations.map(row => [row.binding.revision, JSON.parse(readFileSync(`content/original/dsa/${row.sourceFile}`, "utf8"))]));
    const port = buildDsaRegistration(currentIndex, archiveIndex, catalog, historical);
    for (const entry of parseDsaPublicArchiveIndex(archiveIndex).entries)
      expect(port.get(bindingOf(entry)).binding).toEqual(bindingOf(entry));
    for (const entry of parseDsaDraftIndex(currentIndex).entries) {
      const row = port.get(bindingOf(entry));
      expect(row.difficulty).toBe(catalog.find(p => p.slug === entry.slug)!.difficulty);
      expect(Object.isFrozen(row)).toBe(true);
    }
    const first = bindingOf(parseDsaDraftIndex(currentIndex).entries[0]!);
    expect(() => port.get({ ...first, publicArtifactHash: "0".repeat(64) })).toThrow("UNREGISTERED_DSA_BINDING");
    expect(() => buildDsaRegistration(currentIndex, archiveIndex, catalog.slice(1), historical)).toThrow("INVALID_REGISTRATION");
  });
  it("requires each historical actual artifact's strict full hash and original difficulty", () => {
    const current = parseDsaDraftIndex(currentIndex), original = current.entries[0]!;
    const artifact = parseDsaPublicArtifact({ slug: original.slug, revision: "dsa-001-v2", title: original.title, topic: "Arrays & Hashing", difficulty: "Hard",
      interface: "json-solve-v1", comparison: "exact-json-v1", statement: { en: "An independent retained contract.", vi: "Hợp đồng độc lập đã lưu." },
      constraints: { en: "A bounded contract.", vi: "Hợp đồng có giới hạn." }, examples: [{ input: 1, output: 1 }, { input: 2, output: 2 }, { input: 3, output: 3 }], hints: [{ en: "A retained hint.", vi: "Gợi ý đã lưu." }], solution: { en: "A retained explanation.", vi: "Giải thích đã lưu." },
      starters: { python: "def solve(x): pass", javascript: "function solve(x) {}", typescript: "function solve(x: unknown) {}", java: "class Solution {}" },
      authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED", gradingAvailable: false });
    const hash = createHash("sha256").update(artifactHashInput(artifact)).digest("hex");
    const archived = { ...original, revision: artifact.revision, publicArtifactHash: hash, chunk: `archive:${artifact.revision}` };
    const metadata = { format: "dsa-public-archive-v1", entries: [archived] };
    expect(buildDsaRegistration(currentIndex, metadata, catalog, new Map([[artifact.revision, artifact]])).get(bindingOf(parseDsaPublicArchiveIndex(metadata).entries[0]!)).difficulty).toBe("Hard");
    expect(() => buildDsaRegistration(currentIndex, metadata, catalog)).toThrow("INVALID_REGISTRATION");
    expect(() => buildDsaRegistration(currentIndex, metadata, catalog, new Map([[artifact.revision, { ...artifact, difficulty: "Easy" }]]))).toThrow("ARCHIVE_ARTIFACT_MISMATCH");
  });
  it("default registration closes real mutation planning before returning writes", async () => {
    const store = new Memory(), before = store.snapshot();
    await expect(planStudioDsaChange(store, { uid: "author", access, now, command: { requestId: crypto.randomUUID(), id: "new", action: "save", expectedRevision: 0, input: input() } })).rejects.toMatchObject({ code: "REGISTRATION_UNAVAILABLE" });
    expect(store.snapshot()).toEqual(before);
  });
});
describe("paired publication ownership, recovery, and denied state", () => {
  for (const native of [false, true]) for (const first of ["en", "vi"] as const) it(`stages ${first} without discovery then promotes both locales (${native ? "native" : "algorithm"})`, async () => {
    const store = new Memory();
    await approved(store, "en", input("en", 1, native)); await approved(store, "vi", input("vi", 1, native));
    const second = first === "en" ? "vi" : "en";
    const staged = await store.change(first, "publish", "publisher", { expectedPromotionRevision: 0 });
    expect(staged.plan.result.publication?.phase).toBe("STAGED");
    expect(staged.plan.writes.some(w => w.path.startsWith("publicStudioContent/") || w.path.startsWith("publicDsaBindings/") || w.path.startsWith("studioLive/") || w.path.startsWith("studioDaily/"))).toBe(false);
    expect((store.data.get(`studioContent/${first}`) as StudioDsaRecord).liveRevision).toBeUndefined();
    expect(await studioDsaDetail(store, store.data.get(`studioContent/${first}`) as StudioDsaRecord)).toMatchObject({ pending: { eligible: true }, current: null });
    const promoted = await store.change(second, "publish", "publisher", { expectedPromotionRevision: 0 });
    expect(promoted.plan.result.publication).toMatchObject({ phase: "PROMOTED", promotionRevision: 1 });
    for (const locale of ["en", "vi"]) {
      expect((store.data.get(`studioContent/${locale}`) as StudioDsaRecord).revision).toBe(4);
      expect(store.data.get(`studioLive/${locale}`)).toMatchObject({ versionKey: `${locale}--4` });
    }
    const resolved = await resolveDsaPublication(store, input("en", 1, native).slug, undefined, registration);
    expect(resolved).toMatchObject({ state: "PUBLISHED", executionAvailable: false });
    if (resolved.state !== "PUBLISHED") throw Error("Expected the exact validated pair");
    const evidence = dsaPublicationEvidenceDigest(resolved.pair, resolved.en, resolved.vi);
    expect(evidence).toMatch(/^[a-f0-9]{64}$/);
    expect(dsaPublicationEvidenceDigest(resolved.pair, { ...resolved.en, kind: "challenge", locale: "en" }, resolved.vi)).toBe(evidence);
    expect(dsaPublicationEvidenceDigest(resolved.pair, { ...resolved.en, input: { ...resolved.en.input, rights: "Changed metadata" } }, resolved.vi)).not.toBe(evidence);
    expect(store.reads.size).toBeLessThan(90);
  });
  it("replays original STAGED result after promotion without writes or re-promotion", async () => {
    const store = new Memory(), p = await pair(store), before = store.snapshot();
    const replay = await planStudioDsaChange(store, { uid: "publisher", access, now, command: p.staged.command }, registration);
    expect(replay).toEqual({ result: p.staged.plan.result, writes: [] }); expect(store.snapshot()).toEqual(before);
    await denied(store, { ...p.staged.command, expectedPromotionRevision: 1 }, "REQUEST_CONFLICT");
    await denied(store, command(p.en, 4, { expectedPromotionRevision: 1 }), "IMMUTABLE_PAIR_EXISTS");
  });
  it("retains old discovery while merely staging a newer revision", async () => {
    const store = new Memory(); await pair(store);
    const pointer = structuredClone(store.data.get("publicDsaBindings/contains-duplicate"));
    const aliases = structuredClone([store.data.get("publicStudioContent/challenge--contains-duplicate--en"), store.data.get("publicStudioContent/challenge--contains-duplicate--vi")]);
    await approved(store, "en-v2", input("en", 2));
    await store.change("en-v2", "publish", "publisher", { expectedPromotionRevision: 1 });
    expect(store.data.get("publicDsaBindings/contains-duplicate")).toEqual(pointer);
    expect([store.data.get("publicStudioContent/challenge--contains-duplicate--en"), store.data.get("publicStudioContent/challenge--contains-duplicate--vi")]).toEqual(aliases);
    expect((store.data.get("studioContent/en-v2") as StudioDsaRecord).liveRevision).toBeUndefined();
  });
  it("never resets a stale pending base even for a new UUID/current-base command", async () => {
    const store = new Memory();
    await approved(store, "en-old", input("en")); await store.change("en-old", "publish", "publisher", { expectedPromotionRevision: 0 });
    await pair(store, 2, 0);
    await approved(store, "vi-old", input("vi"));
    await denied(store, command("vi-old", 3), "PROMOTION_REVISION_CHANGED");
    await denied(store, command("vi-old", 3, { expectedPromotionRevision: 1 }), "STALE_PENDING_BASE");
  });
  it("rejects either author, changed staged approval, wrong metadata and alias collision with no writes", async () => {
    const store = new Memory(); await approved(store, "en", input()); await approved(store, "vi", input("vi"));
    await denied(store, command("en", 3), "INDEPENDENT_PUBLISHER_REQUIRED", "author-en");
    await store.change("en", "publish", "publisher", { expectedPromotionRevision: 0 });
    await denied(store, command("vi", 3), "INDEPENDENT_PUBLISHER_REQUIRED", "author-en");
    await store.change("en", "save", "author-en", { input: { ...input(), outcome: "Changed editorial metadata" } });
    await denied(store, command("vi", 3), "STAGED_APPROVAL_INVALID");
    const empty = new Memory(); await approved(empty, "en", input());
    empty.data.set("publicStudioContent/challenge--contains-duplicate--vi", { id: "unrelated" });
    await denied(empty, command("en", 3), "ALIAS_COLLISION");
    await denied(new Memory(), { requestId: crypto.randomUUID(), action: "save", id: "new", expectedRevision: 0, input: { ...input(), title: "Altered" } }, "ARTIFACT_METADATA_MISMATCH", "author");
  });
  it("denies revoked/expired/wrong-track/wrong-role grants and stale content CAS before mutation", async () => {
    const store = new Memory(); await approved(store, "en", input());
    const badGrants: { grant: StudioGrant; code: string }[] = [
      { grant: { ...access, active: false }, code: "STUDIO_ACCESS_REQUIRED" }, { grant: { ...access, expiresAtMs: now }, code: "STUDIO_ACCESS_REQUIRED" },
      { grant: { ...access, tracks: ["web"] }, code: "TRACK_ACCESS_REQUIRED" }, { grant: { ...access, roles: ["editor"] }, code: "TASK_ACCESS_REQUIRED" },
    ];
    for (const { grant, code } of badGrants) await denied(store, command("en", 3), code, "publisher", grant);
    await denied(store, command("en", 2), "CONTENT_REVISION_CHANGED");
    await denied(store, { requestId: crypto.randomUUID(), id: "en", action: "publish", expectedRevision: 3 }, "PROMOTION_REVISION_REQUIRED");
  });
  it("requires dependency approval, current published association and retained immutable versions", async () => {
    const store = new Memory(), value = { ...input(), relatedIds: ["dep"] };
    await store.change("en", "save", "author-en", { input: value }); await store.change("en", "submit", "author-en");
    await denied(store, { requestId: crypto.randomUUID(), id: "en", action: "approve", expectedRevision: 2, expectedDependencyKeys: [] }, "DEPENDENCY_MISSING", "reviewer");
    const dep = { id: "dep", revision: 1, publishedAtMs: now, dependencies: [], input: { ...blankStudioInput("lesson"),
      slug: "dep", title: "Published dependency", body: "Independent text", rights: "Independent rights", outcome: "Concrete outcome" } };
    store.data.set("publicStudioVersions/dep--1", dep); store.data.set("studioLive/dep", { versionKey: "dep--1", revision: 1 });
    await store.change("en", "approve", "reviewer", { expectedDependencyKeys: ["dep--1"] });
    store.data.set("studioLive/dep", { versionKey: "dep--2", revision: 2 });
    await denied(store, command("en", 3), "DEPENDENCY_CHANGED");
    store.data.set("studioLive/dep", { versionKey: "dep--1", revision: 1 }); store.data.delete("publicStudioVersions/dep--1");
    await denied(store, command("en", 3), "DEPENDENCY_MISSING");
  });
  it("rollback reselects a retained pair with current CAS and keeps immutable history/draft revisions", async () => {
    const store = new Memory(); await pair(store); const immutable = structuredClone(store.data.get("publicDsaBindings/contains-duplicate--dsa-001-v1"));
    await pair(store, 2, 1);
    const revisions = ["en-v1", "vi-v1", "en-v2", "vi-v2"].map(id => (store.data.get(`studioContent/${id}`) as StudioDsaRecord).revision);
    const request = command("en-v2", 4, { expectedPromotionRevision: 2, promotionIntent: { kind: "rollback", targetPairKey: "contains-duplicate--dsa-001-v1", reason: "Restore reviewed retained pair" } });
    const plan = await planStudioDsaChange(store, { uid: "publisher", access, now, command: request }, registration); store.apply(plan);
    expect(plan.result.publication).toMatchObject({ phase: "ROLLED_BACK", promotionRevision: 3 });
    expect(store.data.get("publicDsaBindings/contains-duplicate--dsa-001-v1")).toEqual(immutable);
    expect(["en-v1", "vi-v1", "en-v2", "vi-v2"].map(id => (store.data.get(`studioContent/${id}`) as StudioDsaRecord).revision)).toEqual(revisions);
    expect(store.data.get("studioLive/en-v2")).toBeUndefined();
    expect(store.data.get("studioLive/en-v1")).toMatchObject({ versionKey: "en-v1--4" });
    expect(await resolveDsaPublication(store, "contains-duplicate", "dsa-001-v2", registration)).toMatchObject({ state: "PUBLISHED" });
    expect((await planStudioDsaChange(store, { uid: "publisher", access, now, command: request }, registration)).writes).toEqual([]);
    await approved(store, "unrelated", input("en", 3));
    await denied(store, { ...request, requestId: crypto.randomUUID(), id: "unrelated", expectedRevision: 3, expectedPromotionRevision: 3 }, "ROLLBACK_RECORD_MISMATCH");
    await denied(store, { ...request, requestId: crypto.randomUUID(), expectedPromotionRevision: 2 }, "PROMOTION_REVISION_CHANGED");
  });
  it("requires independent review/own author transitions and restores a retained staged input without approval carryover", async () => {
    const store = new Memory(); await store.change("en", "save", "author-en", { input: input() });
    await denied(store, { requestId: crypto.randomUUID(), id: "en", action: "submit", expectedRevision: 1 }, "AUTHOR_REQUIRED", "other");
    await store.change("en", "submit", "author-en");
    await denied(store, { requestId: crypto.randomUUID(), id: "en", action: "approve", expectedRevision: 2, expectedDependencyKeys: [] }, "INDEPENDENT_REVIEW_REQUIRED", "author-en");
    await denied(store, { requestId: crypto.randomUUID(), id: "en", action: "return", expectedRevision: 2, reason: "bad" }, "RETURN_REASON_REQUIRED", "reviewer");
    await store.change("en", "approve", "reviewer", { expectedDependencyKeys: [] });
    await store.change("en", "publish", "publisher", { expectedPromotionRevision: 0 });
    await store.change("en", "save", "author-en", { input: { ...input(), outcome: "Temporary metadata edit" } });
    await store.change("en", "restore", "author-en", { restoreRevision: 4 });
    const restored = store.data.get("studioContent/en") as StudioDsaRecord;
    expect(restored).toMatchObject({ revision: 6, status: "draft", input: input() });
    expect(restored.approvedHash).toBeUndefined();
    expect(await studioDsaDetail(store, restored)).toMatchObject({ pending: { eligible: false } });
  });
  it("rejects mutated alias metadata and malformed private provenance rather than trusting just a matching binding", async () => {
    const store = new Memory(); await pair(store);
    const path = "publicStudioContent/challenge--contains-duplicate--en";
    const alias = structuredClone(store.data.get(path)) as { input: StudioDsaInput };
    store.data.set(path, { ...alias, input: { ...alias.input, rights: "Unreviewed alias change" } });
    await approved(store, "new-en", input("en", 2));
    await denied(store, command("new-en", 3, { expectedPromotionRevision: 1 }), "CURRENT_ALIAS_MISMATCH");
    const brokenLive = new Memory(); await pair(brokenLive); await approved(brokenLive, "new-en", input("en", 2)); await approved(brokenLive, "new-vi", input("vi", 2));
    await brokenLive.change("new-en", "publish", "publisher", { expectedPromotionRevision: 1 });
    brokenLive.data.delete("studioLive/en-v1");
    await denied(brokenLive, command("new-vi", 3, { expectedPromotionRevision: 1 }), "LIVE_ASSOCIATION_MISMATCH");
    const clean = new Memory(); await pair(clean); await pair(clean, 2, 1);
    const key = "studioDsaPairs/contains-duplicate--dsa-001-v1";
    const state = structuredClone(clean.data.get(key)) as { slots: { en: { authorUid: string } } };
    state.slots.en.authorUid = "publisher"; clean.data.set(key, state);
    await denied(clean, command("en-v2", 4, { expectedPromotionRevision: 2, promotionIntent: { kind: "rollback", targetPairKey: "contains-duplicate--dsa-001-v1", reason: "Retained reviewed target" } }), "INVALID_PAIR_PROVENANCE");
  });
  it("distinguishes absence, explicit unknown, read failure, malformed mapping and registration unavailability", async () => {
    const store = new Memory();
    expect(await resolveDsaPublication(store, "contains-duplicate", undefined, registration)).toEqual({ state: "ABSENT" });
    expect(await resolveDsaPublication(store, "contains-duplicate", "dsa-001-v9", registration)).toEqual({ state: "UNKNOWN_REVISION" });
    expect(await resolveDsaPublication({ get: async () => { throw Error("transport failed"); } }, "contains-duplicate", undefined, registration)).toEqual({ state: "UNAVAILABLE" });
    await pair(store);
    expect(await resolveDsaPublication(store, "contains-duplicate")).toEqual({ state: "UNAVAILABLE" });
    store.data.delete("publicStudioVersions/en-v1--4");
    expect(await resolveDsaPublication(store, "contains-duplicate", undefined, registration)).toEqual({ state: "INVALID" });
    expect(() => parseDsaPublication({ id: "bad" }, "bad--1")).toThrow();
  });
});
