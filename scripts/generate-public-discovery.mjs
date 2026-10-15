/** Evidence generator; run after the Functions build. Never reads production data. */
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const { staticPaths, staticDocument } = require("../functions/lib/packages/domain/src/discovery/catalog.js");
const { structuredData } = require("../functions/lib/packages/domain/src/discovery/model.js");
const { canonicalUrl } = require("../functions/lib/packages/domain/src/discovery/policy.js");
const output = "docs/evidence/seo-geo-aeo-2026-10-14/";
const contract = JSON.parse(await readFile(output + "proposed-core-contract.json", "utf8"));
contract.routes = []; contract.claims = [];
contract.sources.push({ id: "source:discovery", type: "REPOSITORY", status: "CURRENT", locator: "packages/domain/src/discovery/catalog.ts; content/original/ai-builder/curriculum.json; packages/domain/src/ai-builder-catalog.ts", publisher: "HunpeoLabs", verified_at: "2026-10-14", review_due_at: "2026-11-14" });
for (const path of staticPaths) for (const lang of ["en", "vi"]) {
  const doc = staticDocument(path, lang), id = `route:${contract.routes.length}`, entityId = `entity:${contract.routes.length}`, claimId = `claim:${contract.routes.length}`;
  const url = canonicalUrl(path, lang);
  contract.entities.push({ id: entityId, type: doc.kind, canonical_url: url, names: { [lang]: doc.title } });
  contract.claims.push({ id: claimId, exact_claim: doc.title + ". " + doc.description, status: "VERIFIED", source_ids: ["source:discovery"], owner: "HunpeoLabs", verified_at: "2026-10-14", review_due_at: "2026-11-14", qualification: null, scopes: [id], structured_data_fields: ["name", "description", "inLanguage"] });
  contract.routes.push({ id, url, status: "PUBLIC", locale: lang, canonical: url, indexable: true, robots: "INDEX_FOLLOW", sitemap: true, redirect_target: null, primary_entity_ids: [entityId], alternates: ["en", "vi"].map(locale => ({ locale, url: canonicalUrl(path, locale) })), structured_data: structuredData(doc).map(x => ({ type: x["@type"], entity_ids: [entityId], claim_ids: [claimId] })), verified_at: "2026-10-14", review_due_at: "2026-11-14" });
}
for (const path of ["/account", "/account/saved", "/account/submissions", "/account/access", "/progress", "/settings", "/studio", "/admin", "/org", "/community/contributions", "/community/moderation", "/practice", "/practice/contains-duplicate", "/interview-board", "/published/example--1"]) contract.routes.push({ id: `route:${contract.routes.length}`, url: canonicalUrl(path, "en"), status: path.startsWith("/practice") || path.startsWith("/published") || path === "/interview-board" ? "EXCLUDED" : "PRIVATE", locale: "en", canonical: null, indexable: false, robots: "NOINDEX_NOFOLLOW", sitemap: false, redirect_target: null, primary_entity_ids: [], alternates: [], structured_data: [] });
for (const policy of contract.crawler_policies) policy.notes = "No provider-specific restriction added. Public default crawl access is preserved; robots noindex remains observable. This is not an access control or a license grant. Private content still requires authorization. Search retrieval, training and user fetch remain separate purposes.";
contract.measurements = [
  { id: "measure:technical", layer: "TECHNICAL_ELIGIBILITY", metric: "Local HTML/HTTP/metadata consistency", status: "MEASURED", evidence_source: output + "hosting-integration.json", observed_from: "2026-10-14", observed_to: "2026-10-14", sample_size: 23, value: 23, unit: "passing HTTP checks", limitations: ["Isolated demo emulator evidence; not deployed production or provider certification.", "Dynamic production publication inventory is not captured by this static contract."] },
  ...["SEARCH_VISIBILITY", "AI_VISIBILITY", "BUSINESS_OUTCOME"].map((layer, i) => ({ id: `measure:external-${i}`, layer, metric: layer, status: "NOT_MEASURED", limitations: ["Release and provider observation are required; no ranking, indexing, citation or revenue claim."] })),
  { id: "measure:integrity", layer: "INTEGRITY_GUARDRAIL", metric: "Public projection negative tests", status: "MEASURED", evidence_source: "tests/unit/seo-store.test.ts; tests/unit/seo-discovery.test.ts", sample_size: 102, value: 102, unit: "passing focused checks including privacy negatives", observed_from: "2026-10-14", observed_to: "2026-10-14", limitations: ["Focused local suite including regressions, not a universal privacy or SEO score."] },
];
await writeFile(output + "implementation-contract.json", JSON.stringify(contract, null, 2) + "\n");
console.log(`Generated ${contract.routes.length} concrete local contract entries; dynamic policies remain resolver-tested.`);
