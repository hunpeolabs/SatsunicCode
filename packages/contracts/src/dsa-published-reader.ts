/** Public content only; this envelope never grants dispatch or grading authority. */
import { z } from "zod/v3";
import { canonicalPublicJson, parseDsaPublicArtifact, hashPublicArtifact, type DsaPublicArtifact,
  type PublicDigest } from "./dsa-public";
import { dsaPairKey, parseDsaPair, parseDsaPublication, sameDsaBinding,
  type DsaPublicationPair, type StudioDsaPublication } from "../../domain/src/studio-dsa";

export const DSA_PUBLISHED_READER_PROTOCOL = "dsa-published-reader-v1" as const;
export const dsaPublishedReaderInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  revision: z.string().regex(/^dsa-[0-9]{3}-v[1-9][0-9]*$/).max(80).optional(),
}).strict();
export type DsaPublishedReaderInput = z.infer<typeof dsaPublishedReaderInputSchema>;
export type DsaPublishedReaderResult =
  | { schemaVersion: typeof DSA_PUBLISHED_READER_PROTOCOL; state: "PUBLISHED";
      pair: DsaPublicationPair; en: StudioDsaPublication; vi: StudioDsaPublication;
      publicArtifact: DsaPublicArtifact }
  | { schemaVersion: typeof DSA_PUBLISHED_READER_PROTOCOL;
      state: "ABSENT" | "UNKNOWN_REVISION" | "INVALID" | "UNAVAILABLE" };

export function parseDsaPublishedReaderResult(raw: unknown): DsaPublishedReaderResult {
  const value = JSON.parse(canonicalPublicJson(raw, 1048576, 65536)) as Record<string, unknown>;
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      value.schemaVersion !== DSA_PUBLISHED_READER_PROTOCOL) throw Error("INVALID_DSA_READER");
  const expected = value.state === "PUBLISHED" ?
    ["schemaVersion", "state", "pair", "en", "vi", "publicArtifact"] : ["schemaVersion", "state"];
  if (Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key)))
    throw Error("INVALID_DSA_READER");
  if (value.state !== "PUBLISHED") {
    if (!["ABSENT", "UNKNOWN_REVISION", "INVALID", "UNAVAILABLE"].includes(String(value.state)))
      throw Error("INVALID_DSA_READER");
    return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL,
      state: value.state as "ABSENT" | "UNKNOWN_REVISION" | "INVALID" | "UNAVAILABLE" };
  }
  const artifact = parseDsaPublicArtifact(value.publicArtifact);
  const pair = parseDsaPair(value.pair, `${artifact.slug}--${artifact.revision}`);
  const en = parseDsaPublication(value.en, pair.versions.en), vi = parseDsaPublication(value.vi, pair.versions.vi);
  if (dsaPairKey(pair.binding) !== `${artifact.slug}--${artifact.revision}` ||
      pair.binding.interface !== artifact.interface || en.input.locale !== "en" || vi.input.locale !== "vi" ||
      !sameDsaBinding(en.input.binding, pair.binding) || !sameDsaBinding(vi.input.binding, pair.binding) ||
      en.input.title !== artifact.title.en.trim() || vi.input.title !== artifact.title.vi.trim() ||
      en.input.difficulty !== artifact.difficulty || vi.input.difficulty !== artifact.difficulty || en.id === vi.id)
    throw Error("INVALID_DSA_READER_BINDING");
  return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "PUBLISHED", pair, en, vi, publicArtifact: artifact };
}
export const dsaPublishedReaderResultSchema = z.unknown().transform((raw, ctx): DsaPublishedReaderResult => {
  try { return parseDsaPublishedReaderResult(raw); }
  catch { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_READER" }); return z.NEVER; }
});
/** Verify actual artifact bytes independently at each consumer before rendering. */
export async function verifyDsaPublishedReaderResult(raw: unknown, digest?: PublicDigest): Promise<DsaPublishedReaderResult> {
  const result = parseDsaPublishedReaderResult(raw);
  if (result.state === "PUBLISHED" && await hashPublicArtifact(result.publicArtifact, digest) !== result.pair.binding.publicArtifactHash)
    throw Error("INVALID_DSA_READER_ARTIFACT_HASH");
  return result;
}
