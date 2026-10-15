import { parseStudioPublication } from "../../../packages/domain/src/studio";
import {
  staticPaths,
  staticDocument,
} from "../../../packages/domain/src/discovery/catalog";
import {
  publicationPath,
  projectCompany,
  type PublicStore,
} from "../../../packages/domain/src/discovery/resolve";
import {
  canonicalUrl,
  escapeHtml as e,
  SITE_ORIGIN,
} from "../../../packages/domain/src/discovery/policy";
const preamble = '<?xml version="1.0" encoding="UTF-8"?>';
export const xmlUrls = (urls: string[]) =>
  `${preamble}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(urls)].map((url) => `<url><loc>${e(url)}</loc></url>`).join("")}</urlset>`;
export async function sitemap(
  path: string,
  store: PublicStore,
): Promise<string | null> {
  if (path === "/sitemap.xml") {
    const urls = [`${SITE_ORIGIN}/sitemaps/static.xml`];
    for (const collection of ["publicStudioContent", "companies"] as const) {
      const ids = await store.ids(collection);
      // A leaf contains at most 100 records. Cursors are document names, not offsets.
      for (let i = 0; i < ids.length; i += 100) {
        const after = i === 0 ? "first" : `after-${ids[i - 1]!}`;
        if (!/^[a-zA-Z0-9_-]{1,200}$/.test(after))
          throw Error("INVALID_PUBLIC_KEY");
        urls.push(`${SITE_ORIGIN}/sitemaps/${collection}/${after}.xml`);
      }
    }
    return `${preamble}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<sitemap><loc>${e(url)}</loc></sitemap>`).join("")}</sitemapindex>`;
  }
  if (path === "/sitemaps/static.xml")
    return xmlUrls(
      [...staticPaths, "/companies"].flatMap((path) =>
        (["en", "vi"] as const).flatMap((locale) =>
          path === "/companies" || staticDocument(path, locale)?.indexable
            ? [canonicalUrl(path, locale)]
            : [],
        ),
      ),
    );
  const match =
    /^\/sitemaps\/(publicStudioContent|companies)\/([a-zA-Z0-9_-]{1,200})\.xml$/.exec(
      path,
    );
  if (!match) return null;
  const collection = match[1] as "publicStudioContent" | "companies";
  if (match[2] !== "first" && !match[2]!.startsWith("after-")) return null;
  const rows = await store.page(
    collection,
    match[2] === "first"
      ? ""
      : match[2]!.startsWith("after-")
        ? match[2]!.slice(6)
        : "INVALID_CURSOR",
    100,
  );
  const urls: string[] = [];
  for (const row of rows) {
    if (collection === "companies") {
      if (projectCompany(row.data))
        urls.push(canonicalUrl(`/companies/${row.id}`, "en"));
    } else {
      if (
        (row.data as { input?: { kind?: unknown } })?.input?.kind ===
        "challenge"
      )
        continue;
      const p = parseStudioPublication(row.data, undefined, row.id);
      if (p.input.kind === "lab") {
        const projectKey = `project--${p.input.slug}--${p.input.locale}`;
        const project = await store.publication(projectKey);
        if (project) { parseStudioPublication(project, undefined, projectKey); continue; }
      }
      const path = publicationPath(p.input);
      if (path) urls.push(canonicalUrl(path, p.input.locale));
    }
  }
  return xmlUrls(urls);
}
