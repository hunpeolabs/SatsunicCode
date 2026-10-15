import type { EditorialManifest } from "./dsa-publishing-manifest";
export type EditorialBatchScope = "all" | "first-pair";
/** Select existing commands only. Never clone/reissue a UUID or change pacing. */
export function selectEditorialBatchActions(
  manifest: EditorialManifest,
  actorHash: string,
  scope: EditorialBatchScope = "all",
) {
  const role = manifest.actorMapping.find(
    (a) => a.uidSha256 === actorHash,
  )?.role;
  if (!role) throw Error("EDITORIAL_ACTOR_MISMATCH");
  if (scope !== "all" && scope !== "first-pair")
    throw Error("EDITORIAL_BATCH_SCOPE");
  const own = manifest.actions.filter((a) => a.actorRole === role);
  if (scope === "all") return own;
  const slug = manifest.records[0]?.input.slug;
  const pair = manifest.records.filter((r) => r.input.slug === slug);
  if (
    !slug ||
    pair.length !== 2 ||
    new Set(pair.map((r) => r.input.locale)).size !== 2 ||
    !pair.some((r) => r.input.locale === "vi") ||
    !pair.some((r) => r.input.locale === "en")
  )
    throw Error("EDITORIAL_CANARY_PAIR");
  const actions = own.filter((a) => pair.some((r) => r.id === a.command.id));
  const expected =
    role === "author-editor" ? ["save", "submit"] : ["approve", "publish"];
  if (
    actions.length !== 4 ||
    pair.some((r) =>
      expected.some(
        (kind) =>
          actions.filter(
            (a) => a.command.id === r.id && a.command.action === kind,
          ).length !== 1,
      ),
    )
  )
    throw Error("EDITORIAL_CANARY_COMMANDS");
  return actions;
}
