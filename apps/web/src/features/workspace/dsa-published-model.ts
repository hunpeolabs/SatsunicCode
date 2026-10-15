import {
  dsaPublishedReaderInputSchema,
  verifyDsaPublishedReaderResult,
} from "../../../../../packages/contracts/src/dsa-published-reader";
import type { PublicDigest } from "../../../../../packages/contracts/src/dsa-public";

/** Public content correlation only. No publication, auth or execution authority is minted here. */
export async function verifiedPublishedDsa(
  raw: unknown,
  rawInput: unknown,
  versionKey?: string,
  digest?: PublicDigest,
) {
  const input = dsaPublishedReaderInputSchema.parse(rawInput);
  if (versionKey !== undefined && !/^[a-zA-Z0-9-]{1,200}$/.test(versionKey))
    throw Error("INVALID_DSA_PUBLICATION_VERSION");
  const result = await verifyDsaPublishedReaderResult(raw, digest);
  if (
    result.state === "PUBLISHED" &&
    (result.pair.binding.slug !== input.slug ||
      (input.revision !== undefined &&
        result.pair.binding.revision !== input.revision) ||
      (versionKey !== undefined &&
        result.pair.versions.en !== versionKey &&
        result.pair.versions.vi !== versionKey))
  )
    throw Error("FOREIGN_DSA_PUBLICATION");
  return result;
}
