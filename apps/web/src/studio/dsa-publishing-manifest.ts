import { z } from "zod";
import { canonicalPublicJson } from "../../../../packages/contracts/src/dsa-public";
import {
  studioDsaCommand,
  studioDsaInput,
} from "../../../../packages/domain/src/studio-dsa";
export const EDITORIAL_MANIFEST_SHA =
  "b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de";
const role = z.enum(["author-editor", "independent-reviewer-publisher"]);
const schema = z
  .object({
    format: z.literal("dsa-editorial-release-manifest-v1"),
    actorMapping: z
      .array(
        z
          .object({ role, uidSha256: z.string().regex(/^[a-f0-9]{64}$/) })
          .passthrough(),
      )
      .length(2),
    records: z
      .array(
        z
          .object({
            id: z.string(),
            input: studioDsaInput,
            inputCanonicalSha256: z.string().regex(/^[a-f0-9]{64}$/),
          })
          .passthrough(),
      )
      .length(900),
    actions: z
      .array(
        z
          .object({
            sequence: z.number().int().positive(),
            actorRole: role,
            command: studioDsaCommand,
            expectedResultRevision: z.number().int().positive(),
          })
          .passthrough(),
      )
      .length(3600),
  })
  .passthrough();
export type EditorialManifest = z.infer<typeof schema> & {
  readonly rawCommandHashes: ReadonlyMap<string, string>;
};
export async function sha256(value: string | Uint8Array): Promise<string> {
  const bytes =
    typeof value === "string" ? new TextEncoder().encode(value) : value;
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)),
    ),
  ]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export async function validateEditorialManifest(
  raw: unknown,
): Promise<EditorialManifest> {
  const m = schema.parse(raw);
  const rawActions = (raw as { actions: { command: { requestId: string } }[] })
    .actions;
  const rawCommandHashes = new Map<string, string>();
  for (const action of rawActions)
    rawCommandHashes.set(
      action.command.requestId,
      await sha256(JSON.stringify(action.command)),
    );
  if (
    new Set(m.actorMapping.map((a) => a.role)).size !== 2 ||
    new Set(m.actorMapping.map((a) => a.uidSha256)).size !== 2 ||
    new Set(m.records.map((r) => r.id)).size !== 900 ||
    new Set(m.actions.map((a) => a.command.requestId)).size !== 3600
  )
    throw Error("MANIFEST_DUPLICATES");
  const pairs = new Map<string, Set<string>>();
  for (const record of m.records) {
    const key = canonicalPublicJson(record.input.binding);
    const locales = pairs.get(key) ?? new Set<string>();
    if (locales.has(record.input.locale))
      throw Error("MANIFEST_DUPLICATE_LOCALE");
    locales.add(record.input.locale);
    pairs.set(key, locales);
    if (
      (await sha256(canonicalPublicJson(record.input))) !==
      record.inputCanonicalSha256
    )
      throw Error("MANIFEST_INPUT_HASH");
    const actions = m.actions.filter((a) => a.command.id === record.id);
    const expected = ["save", "submit", "approve", "publish"];
    if (actions.length !== 4) throw Error("MANIFEST_ACTION_COUNT");
    for (let i = 0; i < 4; i++) {
      const a = actions[i]!;
      if (
        a.command.action !== expected[i] ||
        a.command.expectedRevision !== i ||
        a.expectedResultRevision !== i + 1 ||
        a.actorRole !==
          (i < 2 ? "author-editor" : "independent-reviewer-publisher")
      )
        throw Error("MANIFEST_ACTION_ORDER");
      if (
        i === 0 &&
        canonicalPublicJson(a.command.input) !==
          canonicalPublicJson(record.input)
      )
        throw Error("MANIFEST_SAVE_INPUT");
      if (i === 3 && a.command.expectedPromotionRevision !== 0)
        throw Error("MANIFEST_PROMOTION_BASE");
    }
  }
  if (pairs.size !== 450 || [...pairs.values()].some((p) => p.size !== 2))
    throw Error("MANIFEST_PAIR_COUNT");
  return { ...m, rawCommandHashes };
}
export async function importEditorialManifest(
  file: File,
): Promise<EditorialManifest> {
  if (file.size > 8 * 1024 * 1024) throw Error("MANIFEST_TOO_LARGE");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if ((await sha256(bytes)) !== EDITORIAL_MANIFEST_SHA)
    throw Error("MANIFEST_HASH_MISMATCH");
  return validateEditorialManifest(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
  );
}
