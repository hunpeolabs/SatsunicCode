/** Server-only publication ownership. No execution/provider authority or network I/O. */
import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import { parseStudioPublication, studioGrant, type StudioGrant } from "../../packages/domain/src/studio";
import {
  dsaPairKey, sameDsaBinding, studioDsaInput, studioDsaRecord, studioDsaCommand, studioDsaPairState,
  studioDsaResult, dsaPublicationPointer, parseDsaMetadata, parseDsaPair, parseDsaPublication,
  type StudioDsaInput, type StudioDsaRecord, type StudioDsaSlot, type StudioDsaPairState,
  type StudioDsaPublication, type StudioDsaResult, type StudioDsaDetail, type DsaPublicationPair,
} from "../../packages/domain/src/studio-dsa";
import {
  parseDsaDraftIndex, parseDsaPublicArchiveIndex, assertDsaPublicRevisionUnion,
  parseDsaPublicArtifact, bindingOf, artifactHashInput, canonicalPublicJson, freezePublicData,
  type DsaReaderBinding, type DsaLanguage,
} from "../../packages/contracts/src/dsa-public";

export class DsaPublicationError extends Error {
  constructor(readonly code: string) { super(code); this.name = "DsaPublicationError"; }
}
function fail(code: string): never { throw new DsaPublicationError(code); }
export const studioDsaDigest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export type DsaDescriptor = Readonly<{
  binding: DsaReaderBinding; title: Readonly<{ en: string; vi: string }>;
  difficulty: "Easy" | "Medium" | "Hard"; languages: readonly DsaLanguage[];
}>;
export interface DsaRegistrationPort { get(binding: DsaReaderBinding): DsaDescriptor; }
export const unavailableDsaRegistration: DsaRegistrationPort = Object.freeze({ get(): never { return fail("REGISTRATION_UNAVAILABLE"); } });
/** Trusted, bounded data-only join. Historical difficulty comes from its verified artifact, never today's catalog. */
export function buildDsaRegistration(rawCurrent: unknown, rawArchive: unknown,
  rawCatalog: readonly { slug: string; title: string; topic: string; difficulty: string }[],
  archivedArtifacts: ReadonlyMap<string, unknown> = new Map()): DsaRegistrationPort {
  const current = parseDsaDraftIndex(rawCurrent), archive = parseDsaPublicArchiveIndex(rawArchive);
  assertDsaPublicRevisionUnion(current, archive);
  if (current.entries.length !== 450 || rawCatalog.length !== 450 || archivedArtifacts.size !== archive.entries.length)
    fail("INVALID_REGISTRATION");
  canonicalPublicJson(rawCatalog, 1048576, 32768);
  const catalog = new Map(rawCatalog.map(row => [row.slug, row]));
  if (catalog.size !== 450) fail("INVALID_REGISTRATION");
  const rows = new Map<string, DsaDescriptor>();
  const difficulty = (value: string): DsaDescriptor["difficulty"] => {
    if (value !== "Easy" && value !== "Medium" && value !== "Hard") fail("INVALID_REGISTRATION");
    return value;
  };
  for (const entry of current.entries) {
    const row = catalog.get(entry.slug);
    if (!row || row.title !== entry.title.en || (row.topic === "JavaScript") !== (entry.interface === "js-semantics-v1"))
      fail("INVALID_REGISTRATION");
    rows.set(dsaPairKey(entry), freezePublicData({ binding: bindingOf(entry), title: entry.title,
      difficulty: difficulty(row.difficulty), languages: [...entry.languages] }));
  }
  for (const entry of archive.entries) {
    const raw = archivedArtifacts.get(entry.revision);
    if (raw === undefined || !catalog.has(entry.slug)) fail("ARCHIVE_ARTIFACT_MISSING");
    const artifact = parseDsaPublicArtifact(raw), binding = bindingOf(entry);
    const digest = createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex");
    if (artifact.slug !== binding.slug || artifact.revision !== binding.revision || artifact.interface !== binding.interface ||
        digest !== binding.publicArtifactHash || canonicalPublicJson(artifact.title) !== canonicalPublicJson(entry.title) ||
        canonicalPublicJson(Object.keys(artifact.starters).sort()) !== canonicalPublicJson([...entry.languages].sort()))
      fail("ARCHIVE_ARTIFACT_MISMATCH");
    rows.set(dsaPairKey(entry), freezePublicData({ binding, title: artifact.title,
      difficulty: difficulty(artifact.difficulty), languages: [...entry.languages] }));
  }
  return Object.freeze({ get(binding: DsaReaderBinding): DsaDescriptor {
    const row = rows.get(dsaPairKey(binding));
    if (!row || !sameDsaBinding(row.binding, binding)) fail("UNREGISTERED_DSA_BINDING");
    return row;
  } });
}
export interface DsaReadPort { get(path: string): Promise<unknown | undefined>; }
export type DsaWrite =
  | { op: "set" | "create"; path: string; value: Record<string, unknown> }
  | { op: "delete"; path: string }
  | { op: "increment"; path: string; value: Record<string, unknown>; field: string; amount: number };
export type DsaChangePlan = { result: StudioDsaResult; writes: readonly DsaWrite[] };
export function dsaTransactionPort(tx: Transaction, db: Firestore): DsaReadPort {
  return { async get(path) { const snap = await tx.get(db.doc(path)); return snap.exists ? snap.data() : undefined; } };
}
export function applyDsaChangePlan(tx: Transaction, db: Firestore, plan: DsaChangePlan): void {
  for (const write of plan.writes) {
    const ref = db.doc(write.path);
    if (write.op === "delete") tx.delete(ref);
    else if (write.op === "increment") tx.set(ref, { ...write.value, [write.field]: FieldValue.increment(write.amount) }, { merge: true });
    else if (write.op === "create") tx.create(ref, write.value);
    else tx.set(ref, write.value);
  }
}
function scope(access: Pick<StudioGrant, "tracks">, track: string): void {
  if (!access.tracks.includes("*") && !access.tracks.includes(track)) fail("TRACK_ACCESS_REQUIRED");
}
function taskRole(action: string): StudioGrant["roles"][number] {
  return action === "approve" || action === "return" ? "reviewer" : action === "publish" ? "publisher" : "editor";
}
function checkedRecord(raw: unknown, expectedId: string): StudioDsaRecord {
  const record = parseDsaMetadata(studioDsaRecord, raw);
  if (record.id !== expectedId || record.liveRevision !== undefined && record.liveRevision > record.revision)
    fail("INVALID_BOUND_RECORD");
  return record;
}
function descriptor(input: StudioDsaInput, registration: DsaRegistrationPort): void {
  const value = registration.get(input.binding);
  if (!sameDsaBinding(value.binding, input.binding) || value.title[input.locale].trim() !== input.title || value.difficulty !== input.difficulty)
    fail("ARTIFACT_METADATA_MISMATCH");
}
function complete(input: StudioDsaInput): void {
  if (!input.rights || !input.outcome) fail("EDITORIAL_METADATA_REQUIRED");
}
function nextRevision(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0 || value >= Number.MAX_SAFE_INTEGER) fail("REVISION_LIMIT");
  return value + 1;
}
function projected(record: StudioDsaRecord): Record<string, unknown> {
  return { ...record, kind: record.input.kind, track: record.input.track, hasPublished: !!record.liveRevision,
    ...(record.publishedTitle ? { publishedTitleKey: record.publishedTitle.toLocaleLowerCase("vi") } : {}),
    actionNeeded: record.status === "review" || record.status === "approved" && record.liveRevision !== record.revision,
    titleKey: record.input.title.toLocaleLowerCase("vi") };
}
function eligible(record: StudioDsaRecord, slot: StudioDsaSlot, binding: DsaReaderBinding): boolean {
  return record.revision === slot.recordRevision && record.createdBy === slot.authorUid && record.status === "approved" &&
    !!record.approvedBy && record.approvedBy !== record.createdBy && sameDsaBinding(record.input.binding, binding) &&
    record.approvedHash === slot.approvalHash && studioDsaDigest(record.input) === slot.inputHash &&
    studioDsaDigest(record.approvedDependencies) === studioDsaDigest(slot.dependencies);
}
function approved(record: StudioDsaRecord): void {
  complete(record.input);
  if (record.status !== "approved" || !record.approvedBy || record.approvedBy === record.createdBy ||
      record.approvedHash !== studioDsaDigest(record.input) || !record.approvedDependencies ||
      record.approvedDependencies.length !== record.input.relatedIds.length ||
      record.approvedDependencies.some(dep => !record.input.relatedIds.includes(dep.id))) fail("APPROVAL_NOT_CURRENT");
}
function slotFor(record: StudioDsaRecord): StudioDsaSlot {
  return { contentId: record.id, versionKey: `${record.id}--${record.revision}`, recordRevision: record.revision,
    inputHash: studioDsaDigest(record.input), approvalHash: record.approvedHash!, authorUid: record.createdBy,
    dependencies: record.approvedDependencies! };
}
async function dependenciesValid(read: DsaReadPort, deps: StudioDsaPublication["dependencies"], access: Pick<StudioGrant, "tracks">,
  registration: DsaRegistrationPort, requireCurrent: boolean): Promise<void> {
  await Promise.all(deps.map(async dep => {
    if (requireCurrent) {
      const live = await read.get(`studioLive/${dep.id}`) as { versionKey?: unknown; revision?: unknown } | undefined;
      if (!live || live.versionKey !== dep.key || live.revision !== dep.revision) fail("DEPENDENCY_CHANGED");
    }
    const raw = await read.get(`publicStudioVersions/${dep.key}`);
    if (raw === undefined) fail("DEPENDENCY_MISSING");
    let publication: { input: { track: string } };
    if (typeof raw === "object" && raw !== null && "input" in raw &&
        studioDsaInput.safeParse((raw as { input: unknown }).input).success) {
      const bound = parseDsaPublication(raw, dep.key); descriptor(bound.input, registration); publication = bound;
    } else publication = parseStudioPublication(raw, dep.key);
    scope(access, publication.input.track);
  }));
}
function bindingPair(pair: DsaPublicationPair, en: StudioDsaPublication, vi: StudioDsaPublication): void {
  if (en.input.locale !== "en" || vi.input.locale !== "vi" || en.id === vi.id ||
      pair.versions.en !== `${en.id}--${en.revision}` || pair.versions.vi !== `${vi.id}--${vi.revision}` ||
      !sameDsaBinding(pair.binding, en.input.binding) || !sameDsaBinding(pair.binding, vi.input.binding)) fail("PAIR_VERSION_MISMATCH");
}
/** Stable evidence of an exact retained public pair; excludes the mutable discovery pointer.
 * This is a content digest, never a qualification, editorial grant, or dispatch certificate.
 */
export function dsaPublicationEvidenceDigest(pair: DsaPublicationPair, en: StudioDsaPublication, vi: StudioDsaPublication): string {
  bindingPair(pair, en, vi);
  const envelope = (v: StudioDsaPublication) => ({ id: v.id, revision: v.revision, input: v.input,
    publishedAtMs: v.publishedAtMs, dependencies: v.dependencies });
  return createHash("sha256").update("dsa-publication-evidence-v1\n" +
    canonicalPublicJson({ pair, en: envelope(en), vi: envelope(vi) }, 196608, 24576), "utf8").digest("hex");
}
async function readPair(read: DsaReadPort, key: string, registration: DsaRegistrationPort) {
  const raw = await read.get(`publicDsaBindings/${key}`);
  if (raw === undefined) fail("PAIR_MISSING");
  const pair = parseDsaPair(raw, key);
  const [enRaw, viRaw] = await Promise.all([read.get(`publicStudioVersions/${pair.versions.en}`), read.get(`publicStudioVersions/${pair.versions.vi}`)]);
  if (enRaw === undefined || viRaw === undefined) fail("PAIR_VERSION_MISSING");
  const en = parseDsaPublication(enRaw, pair.versions.en), vi = parseDsaPublication(viRaw, pair.versions.vi);
  bindingPair(pair, en, vi); descriptor(en.input, registration); descriptor(vi.input, registration);
  return { pair, en, vi };
}
function memoized(read: DsaReadPort): DsaReadPort {
  const cache = new Map<string, Promise<unknown | undefined>>();
  return { get(path) {
    if (!cache.has(path)) {
      if (cache.size >= 180) fail("PUBLICATION_READ_LIMIT");
      cache.set(path, read.get(path));
    }
    return cache.get(path)!;
  } };
}
/** Owning change planner: validates every read before returning any writes to the real transaction. */
export async function planStudioDsaChange(source: DsaReadPort, context: {
  uid: string; access: StudioGrant; command: unknown; now: number;
}, registration: DsaRegistrationPort = unavailableDsaRegistration): Promise<DsaChangePlan> {
  const read = memoized(source), c = parseDsaMetadata(studioDsaCommand, context.command), access = studioGrant.parse(context.access);
  const { uid, now } = context;
  if (!uid || !Number.isSafeInteger(now) || now <= 0 || !access.active || access.expiresAtMs <= now) fail("STUDIO_ACCESS_REQUIRED");
  scope(access, "dsa");
  if (!access.roles.includes(taskRole(c.action))) fail("TASK_ACCESS_REQUIRED");
  const recordPath = `studioContent/${c.id}`, receiptPath = `studioReceipts/${uid}-${c.requestId}`;
  const [rawPrevious, rawReceipt] = await Promise.all([read.get(recordPath), read.get(receiptPath)]);
  const previous = rawPrevious === undefined ? null : checkedRecord(rawPrevious, c.id);
  const fingerprint = studioDsaDigest(c);
  if (rawReceipt !== undefined) {
    const receipt = parseDsaMetadata(z.object({ fingerprint: z.string().regex(/^[a-f0-9]{64}$/), result: studioDsaResult,
      atMs: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) }).strict(), rawReceipt);
    if (receipt.fingerprint !== fingerprint) fail("REQUEST_CONFLICT");
    return { result: receipt.result, writes: [] };
  }
  if ((previous?.revision ?? 0) !== c.expectedRevision) fail("CONTENT_REVISION_CHANGED");
  if (c.action !== "save" && !previous) fail("CONTENT_MISSING");
  const ratePath = `studioRate/${uid}`, rawRate = await read.get(ratePath);
  const rate = rawRate === undefined ? { windowStart: 0, count: 0 } : parseDsaMetadata(z.object({
    windowStart: z.number().int().nonnegative(), count: z.number().int().nonnegative().max(120),
  }).strict(), rawRate);
  const windowStart = Math.floor(now / 60000), count = rate.windowStart === windowStart ? rate.count : 0;
  if (count >= 120) fail("RATE_LIMIT");
  let next: StudioDsaRecord;
  const writes: DsaWrite[] = [];
  const put = (path: string, value: Record<string, unknown>, op: "set" | "create" = "set") => writes.push({ op, path, value });
  let publicationResult: StudioDsaResult["publication"];
  if (c.action === "save") {
    if (!c.input) fail("BOUND_INPUT_REQUIRED");
    descriptor(c.input, registration);
    if (previous && previous.createdBy !== uid) fail("AUTHOR_REQUIRED");
    if (previous && (previous.input.locale !== c.input.locale || !sameDsaBinding(previous.input.binding, c.input.binding)))
      fail("BOUND_IDENTITY_IMMUTABLE");
    next = { id: c.id, input: c.input, revision: nextRevision(c.expectedRevision), status: "draft", createdBy: previous?.createdBy ?? uid,
      changedBy: uid, createdAtMs: previous?.createdAtMs ?? now, changedAtMs: now,
      ...(previous?.liveRevision ? { liveRevision: previous.liveRevision, publishedTitle: previous.publishedTitle } : {}) };
  } else {
    const old = previous!;
    descriptor(old.input, registration);
    next = { ...old, revision: c.promotionIntent ? old.revision : nextRevision(old.revision), changedBy: uid, changedAtMs: now };
    if (c.action === "restore") {
      if (old.createdBy !== uid) fail("AUTHOR_REQUIRED");
      if (!c.restoreRevision) fail("RESTORE_VERSION_REQUIRED");
      const raw = await read.get(`${recordPath}/publications/${c.restoreRevision}`);
      if (raw === undefined) fail("RESTORE_VERSION_MISSING");
      const restored = parseDsaPublication(raw, `${c.id}--${c.restoreRevision}`);
      if (restored.input.locale !== old.input.locale || !sameDsaBinding(restored.input.binding, old.input.binding)) fail("BOUND_IDENTITY_IMMUTABLE");
      descriptor(restored.input, registration); next.input = restored.input; next.status = "draft";
      delete next.approvedBy; delete next.approvedHash; delete next.approvedDependencies;
    } else if (c.action === "submit") {
      if (old.createdBy !== uid) fail("AUTHOR_REQUIRED");
      if (old.status !== "draft") fail("DRAFT_REQUIRED");
      complete(old.input); next.status = "review";
    } else if (c.action === "approve" || c.action === "return") {
      if (old.createdBy === uid) fail("INDEPENDENT_REVIEW_REQUIRED");
      if (old.status !== "review") fail("REVIEW_REQUIRED");
      if (c.action === "return") {
        if (!c.reason || c.reason.length < 5) fail("RETURN_REASON_REQUIRED");
        next.status = "draft"; next.reason = c.reason;
        delete next.approvedBy; delete next.approvedHash; delete next.approvedDependencies;
      } else {
        complete(old.input);
        if (old.input.relatedIds.includes(c.id)) fail("SELF_DEPENDENCY");
        const deps = await Promise.all(old.input.relatedIds.map(async id => {
          const live = await read.get(`studioLive/${id}`) as { versionKey?: unknown; revision?: unknown } | undefined;
          if (!live || typeof live.versionKey !== "string" || !Number.isSafeInteger(live.revision)) fail("DEPENDENCY_MISSING");
          const raw = await read.get(`publicStudioVersions/${live.versionKey}`);
          if (raw === undefined) fail("DEPENDENCY_MISSING");
          const bound = raw !== null && typeof raw === "object" && "input" in raw && studioDsaInput.safeParse((raw as { input: unknown }).input).success;
          const p = bound ? parseDsaPublication(raw, live.versionKey) : parseStudioPublication(raw, live.versionKey);
          if (p.id !== id || p.revision !== live.revision) fail("DEPENDENCY_MISMATCH");
          scope(access, p.input.track);
          if (bound) descriptor((p as StudioDsaPublication).input, registration);
          return { id, revision: p.revision, key: live.versionKey, title: p.input.title };
        }));
        if (!c.expectedDependencyKeys || studioDsaDigest([...c.expectedDependencyKeys].sort()) !== studioDsaDigest(deps.map(d => d.key).sort()))
          fail("DEPENDENCY_CHANGED");
        next.status = "approved"; next.approvedBy = uid; next.approvedHash = studioDsaDigest(old.input); next.approvedDependencies = deps;
      }
    } else {
      if (old.createdBy === uid) fail("INDEPENDENT_PUBLISHER_REQUIRED");
      if (c.expectedPromotionRevision === undefined) fail("PROMOTION_REVISION_REQUIRED");
      const slug = old.input.slug, pointerPath = `publicDsaBindings/${slug}`;
      const rawPointer = await read.get(pointerPath);
      const pointer = rawPointer === undefined ? null : parseDsaMetadata(dsaPublicationPointer, rawPointer);
      if (pointer && pointer.slug !== slug) fail("POINTER_SLUG_MISMATCH");
      const currentRevision = pointer?.promotionRevision ?? 0;
      if (c.expectedPromotionRevision !== currentRevision) fail("PROMOTION_REVISION_CHANGED");
      const promotionRevision = nextRevision(currentRevision);
      const pairKey = c.promotionIntent?.targetPairKey ?? dsaPairKey(old.input.binding);
      const aliases = ["en", "vi"] as const;
      const existingAliases = await Promise.all(aliases.map(locale => read.get(`publicStudioContent/challenge--${slug}--${locale}`)));
      let current: Awaited<ReturnType<typeof readPair>> | null = null;
      if (pointer) {
        current = await readPair(read, pointer.pairKey, registration);
        if (!sameDsaBinding(pointer.binding, current.pair.binding)) fail("CURRENT_PAIR_MISMATCH");
      }
      for (const [index, locale] of aliases.entries()) {
        const rawAlias = existingAliases[index];
        if (!pointer) { if (rawAlias !== undefined) fail("ALIAS_COLLISION"); }
        else {
          if (rawAlias === undefined) fail("CURRENT_ALIAS_MISSING");
          const p = parseDsaPublication(rawAlias, current!.pair.versions[locale]);
          const original = current![locale];
          const envelope = (v: StudioDsaPublication) => ({ id: v.id, revision: v.revision, input: v.input, publishedAtMs: v.publishedAtMs, dependencies: v.dependencies });
          if (!sameDsaBinding(p.input.binding, pointer.binding) || p.input.locale !== locale ||
              canonicalPublicJson(envelope(p)) !== canonicalPublicJson(envelope(original))) fail("CURRENT_ALIAS_MISMATCH");
        }
      }
      let selected: Awaited<ReturnType<typeof readPair>> | undefined;
      let state: StudioDsaPairState;
      if (c.promotionIntent) {
        selected = await readPair(read, pairKey, registration);
        if (selected.pair.binding.slug !== slug) fail("ROLLBACK_SLUG_MISMATCH");
        const rawState = await read.get(`studioDsaPairs/${pairKey}`);
        if (rawState === undefined) fail("PAIR_PROVENANCE_MISSING");
        state = parseDsaMetadata(studioDsaPairState, rawState);
        if (state.state !== "PROMOTED" || !sameDsaBinding(state.binding, selected.pair.binding)) fail("INVALID_PAIR_PROVENANCE");
        // c.id/record CAS must belong to the target/current locale context, never an unrelated record.
        const contextIds = new Set([selected.en.id, selected.vi.id, ...(current ? [current.en.id, current.vi.id] : [])]);
        if (!contextIds.has(c.id)) fail("ROLLBACK_RECORD_MISMATCH");
        next = { ...old }; // Rollback only changes live metadata; preserves draft revision/approval/timestamps.
      } else {
        approved(old);
        if (await read.get(`publicDsaBindings/${pairKey}`) !== undefined) fail("IMMUTABLE_PAIR_EXISTS");
        const rawState = await read.get(`studioDsaPairs/${pairKey}`);
        state = rawState === undefined ? { format: "studio-dsa-pair-v1", binding: old.input.binding,
          expectedPromotionRevision: currentRevision, state: "PENDING", slots: {} } : parseDsaMetadata(studioDsaPairState, rawState);
        if (state.state !== "PENDING" || !sameDsaBinding(state.binding, old.input.binding)) fail("INVALID_PENDING_PAIR");
        if (state.expectedPromotionRevision !== currentRevision) fail("STALE_PENDING_BASE");
        await dependenciesValid(read, old.approvedDependencies!, access, registration, true);
        const locale = old.input.locale, other = locale === "en" ? "vi" : "en", opposite = state.slots[other];
        const publication: StudioDsaPublication = { id: c.id, revision: next.revision, input: old.input,
          publishedAtMs: now, dependencies: old.approvedDependencies! };
        const version = `${c.id}--${next.revision}`;
        state = { ...state, slots: { ...state.slots, [locale]: slotFor(next) } };
        if (!opposite) {
          put(`publicStudioVersions/${version}`, publication, "create"); put(`${recordPath}/publications/${next.revision}`, publication, "create");
          put(`studioDsaPairs/${pairKey}`, state);
          publicationResult = { phase: "STAGED", pairKey, promotionRevision: currentRevision };
        } else {
          const rawOther = await read.get(`studioContent/${opposite.contentId}`);
          if (rawOther === undefined) fail("STAGED_RECORD_MISSING");
          const otherRecord = checkedRecord(rawOther, opposite.contentId);
          if (otherRecord.input.locale !== other || !eligible(otherRecord, opposite, state.binding)) fail("STAGED_APPROVAL_INVALID");
          if (uid === opposite.authorUid) fail("INDEPENDENT_PUBLISHER_REQUIRED");
          const rawVersion = await read.get(`publicStudioVersions/${opposite.versionKey}`);
          if (rawVersion === undefined) fail("STAGED_VERSION_MISSING");
          const otherPublication = parseDsaPublication(rawVersion, opposite.versionKey);
          if (studioDsaDigest(otherPublication.input) !== opposite.inputHash || studioDsaDigest(otherPublication.dependencies) !== studioDsaDigest(opposite.dependencies)) fail("STAGED_VERSION_MISMATCH");
          descriptor(otherPublication.input, registration);
          await dependenciesValid(read, opposite.dependencies, access, registration, true);
          selected = { pair: { format: "dsa-publication-pair-v1", binding: state.binding,
            versions: { en: locale === "en" ? version : opposite.versionKey, vi: locale === "vi" ? version : opposite.versionKey }, publishedAtMs: now },
            en: locale === "en" ? publication : otherPublication, vi: locale === "vi" ? publication : otherPublication };
          bindingPair(selected.pair, selected.en, selected.vi);
          put(`publicStudioVersions/${version}`, publication, "create"); put(`${recordPath}/publications/${next.revision}`, publication, "create");
          put(`publicDsaBindings/${pairKey}`, selected.pair, "create");
          state = { ...state, state: "PROMOTED" };
          put(`studioDsaPairs/${pairKey}`, state);
        }
      }
      if (!publicationResult) {
        if (!selected) fail("PAIR_SELECTION_MISSING");
        const target = selected;
        for (const locale of aliases) {
          const p = target[locale], slot = state.slots[locale];
          if (!slot || slot.contentId !== p.id || slot.versionKey !== target.pair.versions[locale] ||
              slot.inputHash !== studioDsaDigest(p.input) || slot.authorUid === uid ||
              studioDsaDigest(slot.dependencies) !== studioDsaDigest(p.dependencies)) fail("INVALID_PAIR_PROVENANCE");
          await dependenciesValid(read, p.dependencies, access, registration, !c.promotionIntent);
        }
        const involved = new Map<string, StudioDsaRecord>();
        for (const p of [target.en, target.vi, ...(current ? [current.en, current.vi] : [])]) {
          if (!involved.has(p.id)) {
            const raw = p.id === c.id ? next : await read.get(`studioContent/${p.id}`);
            if (raw === undefined) fail("LIVE_RECORD_MISSING");
            const r = checkedRecord(raw, p.id);
            if (r.input.slug !== slug || r.input.locale !== p.input.locale || !sameDsaBinding(r.input.binding, p.input.binding)) fail("LIVE_RECORD_IDENTITY_MISMATCH");
            involved.set(p.id, r);
          }
        }
        for (const record of involved.values()) {
          const live = await read.get(`studioLive/${record.id}`) as { key?: unknown; versionKey?: unknown; revision?: unknown } | undefined;
          const wasCurrent = current ? [current.en, current.vi].find(v => v.id === record.id) : undefined;
          if (wasCurrent ? !live || live.key !== `challenge--${slug}--${wasCurrent.input.locale}` ||
              live.versionKey !== `${wasCurrent.id}--${wasCurrent.revision}` || live.revision !== wasCurrent.revision ||
              record.liveRevision !== wasCurrent.revision : live !== undefined || record.liveRevision !== undefined)
            fail("LIVE_ASSOCIATION_MISMATCH");
          const p = [target.en, target.vi].find(v => v.id === record.id);
          if (p) {
            if (record.createdBy !== state.slots[p.input.locale]?.authorUid) fail("INVALID_PAIR_PROVENANCE");
            record.liveRevision = p.revision; record.publishedTitle = p.input.title;
            put(`studioLive/${record.id}`, { key: `challenge--${slug}--${p.input.locale}`, versionKey: `${p.id}--${p.revision}`, revision: p.revision });
          } else {
            delete record.liveRevision; delete record.publishedTitle;
            // Remove only the association already validated against the current pointer.
            writes.push({ op: "delete", path: `studioLive/${record.id}` });
            delete (record as unknown as Record<string, unknown>).publishedTitleKey;
          }
          if (record.id === c.id) next = record; else put(`studioContent/${record.id}`, projected(record));
        }
        for (const locale of aliases) put(`publicStudioContent/challenge--${slug}--${locale}`, { ...target[locale], kind: "challenge", locale });
        put(pointerPath, { format: "dsa-publication-pointer-v1", slug, pairKey, binding: target.pair.binding, promotionRevision, promotedAtMs: now });
        publicationResult = { phase: c.promotionIntent ? "ROLLED_BACK" : "PROMOTED", pairKey, promotionRevision };
        if (!c.promotionIntent) {
          const day = new Date(now).toISOString().slice(0, 10);
          writes.push({ op: "increment", path: `studioDaily/dsa--${day}`, value: { track: "dsa", day }, field: "count", amount: 2 });
        }
      }
    }
  }
  const result = studioDsaResult.parse({ id: c.id, revision: next.revision, status: next.status,
    ...(publicationResult ? { publication: publicationResult } : {}) });
  put(recordPath, projected(next)); put(ratePath, { windowStart, count: count + 1 });
  put(`studioAudit/${uid}-${c.requestId}`, { actorUid: uid, contentId: c.id, track: "dsa", action: c.action, revision: next.revision, atMs: now,
    ...(c.reason ? { reason: c.reason } : {}), ...(publicationResult ? { publication: publicationResult, expectedPromotionRevision: c.expectedPromotionRevision } : {}),
    ...(c.promotionIntent ? { reason: c.promotionIntent.reason } : {}) }, "create");
  put(receiptPath, { fingerprint, result, atMs: now }, "create");
  if (writes.length > 24) fail("PUBLICATION_WRITE_LIMIT");
  for (const write of writes) if (write.op !== "delete") canonicalPublicJson(write.value, 65536, 8192);
  return { result, writes };
}

export async function studioDsaDetail(source: DsaReadPort, record: StudioDsaRecord): Promise<StudioDsaDetail> {
  const read = memoized(source), key = dsaPairKey(record.input.binding);
  const [rawPair, rawPointer] = await Promise.all([read.get(`studioDsaPairs/${key}`), read.get(`publicDsaBindings/${record.input.slug}`)]);
  const state = rawPair === undefined ? null : parseDsaMetadata(studioDsaPairState, rawPair);
  const pointer = rawPointer === undefined ? null : parseDsaMetadata(dsaPublicationPointer, rawPointer);
  if (state && !sameDsaBinding(state.binding, record.input.binding) || pointer && pointer.slug !== record.input.slug) fail("DETAIL_IDENTITY_MISMATCH");
  const slot = state?.state === "PENDING" ? state.slots[record.input.locale] : undefined;
  return { binding: record.input.binding,
    pending: slot?.contentId === record.id ? { locale: record.input.locale, versionKey: slot.versionKey,
      eligible: state!.expectedPromotionRevision === (pointer?.promotionRevision ?? 0) && eligible(record, slot, state!.binding) } : null,
    current: pointer ? { pairKey: pointer.pairKey, promotionRevision: pointer.promotionRevision } : null };
}
export type DsaResolution =
  | { state: "PUBLISHED"; pair: DsaPublicationPair; en: StudioDsaPublication; vi: StudioDsaPublication; executionAvailable: false }
  | { state: "ABSENT" | "UNKNOWN_REVISION" | "UNAVAILABLE" | "INVALID" };
/** Publication read only. The web loader still verifies complete actual artifact bytes. */
export async function resolveDsaPublication(source: DsaReadPort, rawSlug: string, revision?: string,
  registration: DsaRegistrationPort = unavailableDsaRegistration): Promise<DsaResolution> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug) || rawSlug.length > 80 ||
      revision !== undefined && (!/^dsa-[0-9]{3}-v[1-9][0-9]*$/.test(revision) || revision.length > 80)) return { state: "INVALID" };
  let readFailed = false;
  const read = memoized({ async get(path) {
    try { return await source.get(path); } catch { readFailed = true; throw Error("READ_FAILED"); }
  } });
  try {
    let key = `${rawSlug}--${revision}`;
    let pointerBinding: DsaReaderBinding | undefined;
    if (revision === undefined) {
      const raw = await read.get(`publicDsaBindings/${rawSlug}`);
      if (raw === undefined) return { state: "ABSENT" };
      const pointer = parseDsaMetadata(dsaPublicationPointer, raw);
      if (pointer.slug !== rawSlug) return { state: "INVALID" };
      key = pointer.pairKey; pointerBinding = pointer.binding;
    }
    const raw = await read.get(`publicDsaBindings/${key}`);
    if (raw === undefined) return { state: revision === undefined ? "INVALID" : "UNKNOWN_REVISION" };
    const selected = await readPair(read, key, registration);
    if (selected.pair.binding.slug !== rawSlug || pointerBinding && !sameDsaBinding(pointerBinding, selected.pair.binding)) return { state: "INVALID" };
    await Promise.all([dependenciesValid(read, selected.en.dependencies, { tracks: ["*"] }, registration, false),
      dependenciesValid(read, selected.vi.dependencies, { tracks: ["*"] }, registration, false)]);
    return { state: "PUBLISHED", ...selected, executionAvailable: false };
  } catch (error) {
    return { state: readFailed || error instanceof DsaPublicationError && error.code === "REGISTRATION_UNAVAILABLE" ? "UNAVAILABLE" : "INVALID" };
  }
}
