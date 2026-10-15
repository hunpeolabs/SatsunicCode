import { studioDsaPublication, parseDsaPublication } from "../../../../../packages/domain/src/studio-dsa";

export type PublishedDsaCatalogItem = { key: string; title: string; outcome: string; href: string };
/** Discovery is public metadata, never proof of execution availability. */
export function publishedDsaCatalogPage(records: readonly { id: string; data: unknown }[], locale: "en" | "vi") {
  if (records.length > 20) throw new Error("PUBLIC_CATALOG_WINDOW_EXCEEDED");
  const items: PublishedDsaCatalogItem[] = [];
  let invalid = false;
  for (const record of records) {
    const raw = record.data;
    if (!raw || typeof raw !== "object" || !("input" in raw) || !raw.input || typeof raw.input !== "object") { invalid = true; continue; }
    if (!("format" in raw.input)) continue;
    if (raw.input.format !== "studio-dsa-bound-v1") { invalid = true; continue; }
    try {
      const value = studioDsaPublication.parse(raw);
      const key = `${value.id}--${value.revision}`;
      const publication = parseDsaPublication(raw, key);
      if (record.id !== `challenge--${publication.input.slug}--${locale}` || publication.kind !== "challenge" || publication.locale !== locale || publication.input.locale !== locale)
        throw new Error("INVALID_DISCOVERY_IDENTITY");
      items.push({key,title:publication.input.title,outcome:publication.input.outcome,href:`/published/${encodeURIComponent(key)}?lang=${locale}`});
    } catch {
      invalid = true;
    }
  }
  return { items, invalid };
}
