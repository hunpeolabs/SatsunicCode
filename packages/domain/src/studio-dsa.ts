/** Additive public-content contracts. Registration/publication never grants execution. */
import { z } from "zod";
import { studioCommand, type StudioRecord } from "./studio";
import { canonicalPublicJson, parseDsaReaderBinding, type DsaReaderBinding } from "../../contracts/src/dsa-public";

const id = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const counter = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const positive = counter.refine(n => n > 0);
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const versionKey = z.string().regex(/^[a-zA-Z0-9-]{1,200}$/);
export const dsaBindingSchema = z.unknown().transform((raw, ctx): DsaReaderBinding => {
  try { return parseDsaReaderBinding(raw); }
  catch { ctx.addIssue({ code: "custom", message: "INVALID_DSA_BINDING" }); return z.NEVER; }
});
export const studioDsaInput = z.object({
  format: z.literal("studio-dsa-bound-v1"), kind: z.literal("challenge"), track: z.literal("dsa"),
  slug, locale: z.enum(["en", "vi"]), binding: dsaBindingSchema,
  title: z.string().trim().min(1).max(160), difficulty: z.enum(["Easy", "Medium", "Hard"]),
  rights: z.string().trim().max(2000), outcome: z.string().trim().max(2000),
  relatedIds: z.array(id).max(20),
}).strict().superRefine((v, ctx) => {
  if (v.slug !== v.binding.slug || new Set(v.relatedIds).size !== v.relatedIds.length)
    ctx.addIssue({ code: "custom", message: "INVALID_DSA_IDENTITY_OR_DEPENDENCIES" });
});
export type StudioDsaInput = z.infer<typeof studioDsaInput>;
export function isStudioDsaInput(raw: unknown): raw is StudioDsaInput {
  return raw !== null && typeof raw === "object" &&
    Object.hasOwn(raw, "format") && (raw as { format?: unknown }).format === "studio-dsa-bound-v1";
}
export const studioDsaDependency = z.object({
  id, revision: positive, key: versionKey, title: z.string().max(160).optional(),
}).strict().refine(v => v.key === `${v.id}--${v.revision}`, "INVALID_DEPENDENCY_KEY");
const dependencies = z.array(studioDsaDependency).max(20).refine(v => new Set(v.map(d => d.id)).size === v.length);
export const studioDsaPublication = z.object({
  id, revision: positive, input: studioDsaInput, publishedAtMs: positive, dependencies,
  // Discovery aliases add only these two projections to the immutable envelope.
  kind: z.literal("challenge").optional(), locale: z.enum(["en", "vi"]).optional(),
}).strict().refine(v => (!v.locale || v.locale === v.input.locale) &&
  v.input.rights.length > 0 && v.input.outcome.length > 0 &&
  v.dependencies.length === v.input.relatedIds.length &&
  v.dependencies.every(d => v.input.relatedIds.includes(d.id)), "INVALID_DSA_PUBLICATION");
export type StudioDsaPublication = z.infer<typeof studioDsaPublication>;
export type StudioDsaRecord = Omit<StudioRecord, "input"> & { input: StudioDsaInput };
export const studioDsaRecord = z.object({
  id, input: studioDsaInput, revision: positive, status: z.enum(["draft", "review", "approved"]),
  createdBy: z.string().min(1).max(128), changedBy: z.string().min(1).max(128),
  createdAtMs: positive, changedAtMs: positive,
  approvedBy: z.string().min(1).max(128).optional(), approvedHash: hash.optional(),
  approvedDependencies: dependencies.optional(), liveRevision: positive.optional(),
  publishedTitle: z.string().max(160).optional(), reason: z.string().max(1000).optional(),
  kind: z.literal("challenge").optional(), track: z.literal("dsa").optional(),
  hasPublished: z.boolean().optional(), publishedTitleKey: z.string().max(160).optional(),
  actionNeeded: z.boolean().optional(), titleKey: z.string().max(160).optional(),
}).strict();
export const studioDsaCommand = z.object({
  requestId: z.string().uuid(), action: z.enum(["save", "submit", "approve", "return", "publish", "restore"]),
  id, expectedRevision: counter, input: studioDsaInput.optional(), reason: z.string().trim().max(1000).optional(),
  restoreRevision: positive.optional(), expectedDependencyKeys: z.array(versionKey).max(20).optional(),
  expectedPromotionRevision: counter.optional(),
  promotionIntent: z.object({ kind: z.literal("rollback"), targetPairKey: versionKey, reason: z.string().trim().min(5).max(1000) }).strict().optional(),
}).strict().superRefine((v, ctx) => {
  if ((v.expectedPromotionRevision !== undefined || v.promotionIntent) && v.action !== "publish" ||
      v.promotionIntent && v.input)
    ctx.addIssue({ code: "custom", message: "INVALID_PROMOTION_COMMAND" });
});
export type StudioDsaCommand = z.infer<typeof studioDsaCommand>;
/** Legacy success is returned unchanged, preserving its JSON field ordering/digest. */
export function parseStudioChangeCommand(raw: unknown) {
  const legacy = studioCommand.safeParse(raw);
  return legacy.success ? legacy.data : studioDsaCommand.parse(raw);
}
export const dsaPublicationPair = z.object({
  format: z.literal("dsa-publication-pair-v1"), binding: dsaBindingSchema,
  versions: z.object({ en: versionKey, vi: versionKey }).strict(), publishedAtMs: positive,
}).strict().refine(v => v.versions.en !== v.versions.vi, "DUPLICATE_LOCALE_VERSION");
export type DsaPublicationPair = z.infer<typeof dsaPublicationPair>;
export const dsaPublicationPointer = z.object({
  format: z.literal("dsa-publication-pointer-v1"), slug, pairKey: versionKey,
  binding: dsaBindingSchema, promotionRevision: positive, promotedAtMs: positive,
}).strict().refine(v => v.slug === v.binding.slug && v.pairKey === dsaPairKey(v.binding), "INVALID_POINTER_IDENTITY");
export type DsaPublicationPointer = z.infer<typeof dsaPublicationPointer>;
export const studioDsaSlot = z.object({
  contentId: id, versionKey, recordRevision: positive, inputHash: hash, approvalHash: hash,
  authorUid: z.string().min(1).max(128), dependencies,
}).strict().refine(v => v.versionKey === `${v.contentId}--${v.recordRevision}` && v.inputHash === v.approvalHash, "INVALID_STAGED_SLOT");
export type StudioDsaSlot = z.infer<typeof studioDsaSlot>;
export const studioDsaPairState = z.object({
  format: z.literal("studio-dsa-pair-v1"), binding: dsaBindingSchema,
  expectedPromotionRevision: counter, state: z.enum(["PENDING", "PROMOTED"]),
  slots: z.object({ en: studioDsaSlot.optional(), vi: studioDsaSlot.optional() }).strict(),
}).strict().refine(v => (v.slots.en || v.slots.vi) &&
  (!v.slots.en || !v.slots.vi || v.slots.en.contentId !== v.slots.vi.contentId) &&
  (v.state !== "PROMOTED" || !!v.slots.en && !!v.slots.vi), "INVALID_PAIR_STATE");
export type StudioDsaPairState = z.infer<typeof studioDsaPairState>;
export const studioDsaResult = z.object({
  id, revision: positive, status: z.enum(["draft", "review", "approved"]),
  publication: z.object({ phase: z.enum(["STAGED", "PROMOTED", "ROLLED_BACK"]), pairKey: versionKey,
    promotionRevision: counter }).strict().optional(),
}).strict();
export type StudioDsaResult = z.infer<typeof studioDsaResult>;
export type StudioDsaDetail = {
  binding: DsaReaderBinding;
  pending: { locale: "en" | "vi"; versionKey: string; eligible: boolean } | null;
  current: { pairKey: string; promotionRevision: number } | null;
};
export const dsaPairKey = (binding: DsaReaderBinding) => `${binding.slug}--${binding.revision}`;
export function sameDsaBinding(a: DsaReaderBinding, b: DsaReaderBinding): boolean {
  return a.slug === b.slug && a.revision === b.revision && a.interface === b.interface &&
    a.hashFormat === b.hashFormat && a.publicArtifactHash === b.publicArtifactHash;
}
/** Bounded preflight runs before recursive schema parsing; no private/raw projections. */
export function parseDsaMetadata<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.output<S> {
  const data: unknown = JSON.parse(canonicalPublicJson(raw, 65536, 8192));
  const queue: { value: unknown; depth: number }[] = [{ value: data, depth: 0 }];
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i]!;
    if (item.depth > 16) throw Error("DSA_METADATA_LIMIT");
    if (item.value !== null && typeof item.value === "object")
      for (const child of Object.values(item.value)) queue.push({ value: child, depth: item.depth + 1 });
  }
  return schema.parse(data);
}
export function parseDsaPublication(raw: unknown, expectedKey: string): StudioDsaPublication {
  const value = parseDsaMetadata(studioDsaPublication, raw);
  if (expectedKey !== `${value.id}--${value.revision}`) throw Error("INVALID_DSA_VERSION_KEY");
  return value;
}
export function parseDsaPair(raw: unknown, expectedKey: string): DsaPublicationPair {
  const value = parseDsaMetadata(dsaPublicationPair, raw);
  if (expectedKey !== dsaPairKey(value.binding)) throw Error("INVALID_DSA_PAIR_KEY");
  return value;
}
