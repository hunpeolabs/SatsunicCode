import { z } from "zod";
import {
  parseDsaMetadata,
  studioDsaCommand,
} from "../../../../packages/domain/src/studio-dsa";
import type { StudioDsaCommand } from "../../../../packages/domain/src/studio-dsa";
import { EDITORIAL_PREFLIGHT_SHA256 } from "./dsa-publishing-preflight-pins";
import {
  EDITORIAL_MANIFEST_SHA,
  sha256,
  type EditorialManifest,
} from "./dsa-publishing-manifest";
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const packetSchema = z
  .object({
    format: z.literal("dsa-editorial-operator-preflight-v1"),
    project: z.string().min(1).max(40),
    observedAt: z.string().max(80),
    readTime: z.string().max(80),
    status: z.literal("INITIAL_BASELINE_ABSENT_VERIFIED"),
    manifests: z
      .array(
        z
          .object({
            name: z.string(),
            sha256: hash,
            actionCount: z.literal(3600),
          })
          .strict(),
      )
      .length(3),
    actors: z
      .array(
        z
          .object({
            role: z.enum(["author-editor", "independent-reviewer-publisher"]),
            uidSha256: hash,
          })
          .strict(),
      )
      .length(2),
    exactDocumentCount: z.literal(13050),
    counts: z.unknown(),
    coverage: z
      .array(
        z
          .object({
            kind: z.enum([
              "pointer",
              "immutablePair",
              "record",
              "pair",
              "receipt",
            ]),
            state: z.literal("ABSENT"),
            documentKeyHash: hash,
            keySha256: hash.optional(),
            actorRole: z
              .enum(["author-editor", "independent-reviewer-publisher"])
              .optional(),
            requestId: z.string().uuid().optional(),
            manifest: hash.optional(),
            commandHash: hash.optional(),
          })
          .strict(),
      )
      .length(13050),
    dispatchDuringRead: z.literal(false),
    dispatchGate: z.string().max(200),
    unknownOrPresentDeniesInitialDispatch: z.literal(true),
    cloudWrites: z.literal(0),
    commandReplayProbes: z.literal(0),
    rawIdentityExported: z.literal(false),
    limits: z.array(z.string().max(1000)).max(20),
  })
  .strict();
export type EditorialPreflight = {
  readonly project: string;
  readonly manifestHash: string;
  readonly actorHashes: readonly string[];
  readonly readTime: string;
  readonly receiptHashes: ReadonlyMap<string, string>;
};
const admitted = new WeakSet<EditorialPreflight>();
export async function importEditorialPreflight(
  file: File,
  manifest: EditorialManifest,
  project: string,
): Promise<EditorialPreflight> {
  if (file.size > 8 * 1024 * 1024) throw Error("PREFLIGHT_TOO_LARGE");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!EDITORIAL_PREFLIGHT_SHA256.includes(await sha256(bytes)))
    throw Error("PREFLIGHT_NOT_PINNED");
  const p = packetSchema.parse(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
  );
  if (
    p.project !== project ||
    !Number.isFinite(Date.parse(p.readTime)) ||
    !p.manifests.some((m) => m.sha256 === EDITORIAL_MANIFEST_SHA) ||
    new Set(p.manifests.map((m) => m.sha256)).size !== 3 ||
    p.actors.some(
      (a) =>
        !manifest.actorMapping.some(
          (m) => m.role === a.role && m.uidSha256 === a.uidSha256,
        ),
    ) ||
    new Set(p.coverage.map((c) => c.documentKeyHash)).size !== 13050
  )
    throw Error("PREFLIGHT_CONTEXT_MISMATCH");
  const counts = {
    pointer: 450,
    immutablePair: 450,
    record: 900,
    pair: 450,
    receipt: 10800,
  };
  for (const [kind, count] of Object.entries(counts))
    if (p.coverage.filter((c) => c.kind === kind).length !== count)
      throw Error("PREFLIGHT_COVERAGE");
  const receipts = p.coverage.filter(
    (c) => c.kind === "receipt" && c.manifest === EDITORIAL_MANIFEST_SHA,
  );
  if (
    receipts.length !== 3600 ||
    new Set(receipts.map((r) => r.requestId)).size !== 3600
  )
    throw Error("PREFLIGHT_RECEIPT_COVERAGE");
  const receiptHashes = new Map<string, string>();
  for (const action of manifest.actions) {
    const receipt = receipts.find(
      (r) => r.requestId === action.command.requestId,
    );
    const fingerprint = await sha256(
      JSON.stringify(parseDsaMetadata(studioDsaCommand, action.command)),
    );
    if (
      !receipt ||
      receipt.actorRole !== action.actorRole ||
      receipt.commandHash !==
        manifest.rawCommandHashes.get(action.command.requestId)
    )
      throw Error("PREFLIGHT_COMMAND_MISMATCH");
    const actorHash = p.actors.find(
      (a) => a.role === action.actorRole,
    )!.uidSha256;
    receiptHashes.set(`${actorHash}:${action.command.requestId}`, fingerprint);
  }
  const result: EditorialPreflight = Object.freeze({
    project,
    manifestHash: EDITORIAL_MANIFEST_SHA,
    actorHashes: Object.freeze(p.actors.map((a) => a.uidSha256)),
    readTime: p.readTime,
    receiptHashes,
  });
  admitted.add(result);
  return result;
}
export async function assertEditorialPreflight(
  preflight: EditorialPreflight | undefined,
  project: string,
  actorHash: string,
  command: StudioDsaCommand,
) {
  if (
    !preflight ||
    !admitted.has(preflight) ||
    preflight.project !== project ||
    !preflight.actorHashes.includes(actorHash) ||
    preflight.receiptHashes.get(`${actorHash}:${command.requestId}`) !==
      (await sha256(
        JSON.stringify(parseDsaMetadata(studioDsaCommand, command)),
      ))
  )
    throw Error("VERIFIED_PREFLIGHT_REQUIRED");
}
