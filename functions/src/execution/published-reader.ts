import { dsaPublishedReaderInputSchema, DSA_PUBLISHED_READER_PROTOCOL,
  verifyDsaPublishedReaderResult, type DsaPublishedReaderResult } from "../../../packages/contracts/src/dsa-published-reader";
import { type DsaReaderBinding, type PublicDigest } from "../../../packages/contracts/src/dsa-public";
import { resolveDsaPublication, type DsaReadPort, type DsaRegistrationPort } from "../studio-dsa";

export interface DsaPublicArtifactPort { get(binding: DsaReaderBinding): Promise<unknown>; }
/** Dependencies are configured source-owned ports; no URL/file selector from a client. */
export function createPublishedDsaReader(deps: Readonly<{ source: DsaReadPort;
  registration: DsaRegistrationPort; artifacts: DsaPublicArtifactPort; digest: PublicDigest }>) {
  const source = Object.freeze({ get: deps.source.get.bind(deps.source) });
  const registration = Object.freeze({ get: deps.registration.get.bind(deps.registration) });
  const get = deps.artifacts.get.bind(deps.artifacts), digest = deps.digest;
  return async (raw: unknown): Promise<DsaPublishedReaderResult> => {
    const input = dsaPublishedReaderInputSchema.safeParse(raw);
    if (!input.success) return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "INVALID" };
    const resolved = await resolveDsaPublication(source, input.data.slug, input.data.revision, registration);
    if (resolved.state !== "PUBLISHED") return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: resolved.state };
    let artifact: unknown;
    try { artifact = await get(resolved.pair.binding); }
    catch { return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "UNAVAILABLE" }; }
    try {
      return await verifyDsaPublishedReaderResult({ schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "PUBLISHED",
        pair: resolved.pair, en: resolved.en, vi: resolved.vi, publicArtifact: artifact }, digest);
    } catch { return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "INVALID" }; }
  };
}
