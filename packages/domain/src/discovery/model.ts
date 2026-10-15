import {
  canonicalUrl,
  escapeHtml as e,
  type DiscoveryLocale,
  localizedPath,
  SITE_ORIGIN,
  isExcludedPath,
  validPath,
} from "./policy";

export type Block = {
  heading?: string;
  paragraphs?: string[];
  code?: string;
  links?: { href: string; label: string }[];
};
export interface PublicDocument {
  path: string;
  locale: DiscoveryLocale;
  title: string;
  description: string;
  status: 200 | 404 | 503;
  indexable: boolean;
  alternates: DiscoveryLocale[];
  blocks: Block[];
  kind: "WebPage" | "CollectionPage" | "LearningResource";
  modified?: string;
}
export function document(
  path: string,
  locale: DiscoveryLocale,
  title: string,
  description: string,
  blocks: Block[] = [],
): PublicDocument {
  return {
    path,
    locale,
    title,
    description,
    blocks,
    status: 200,
    indexable: true,
    alternates: ["en", "vi"],
    kind: "WebPage",
  };
}
export function unavailable(
  path: string,
  locale: DiscoveryLocale,
  status: 404 | 503,
): PublicDocument {
  const vi = locale === "vi";
  return {
    ...document(
      path,
      locale,
      status === 404
        ? vi
          ? "Không tìm thấy trang"
          : "Page not found"
        : vi
          ? "Chưa tải được nội dung"
          : "Content could not be loaded",
      status === 404
        ? vi
          ? "Trang này không tồn tại hoặc không còn được công bố."
          : "This page does not exist or is no longer published."
        : vi
          ? "Thử tải lại trang sau ít phút."
          : "Try reloading the page in a few minutes.",
      [
        {
          links: [
            {
              href: localizedPath("/", locale),
              label: vi ? "Về trang chủ" : "Go to homepage",
            },
          ],
        },
      ],
    ),
    status,
    indexable: false,
    alternates: [],
  };
}
export function shellDocument(
  path: string,
  locale: DiscoveryLocale,
): PublicDocument | null {
  if (!validPath(path)) return unavailable("/", locale, 404);
  if (!isExcludedPath(path)) return null;
  return {
    ...document(
      path,
      locale,
      "Feedcode",
      locale === "vi"
        ? "Mở ứng dụng Feedcode để tiếp tục."
        : "Open the Feedcode app to continue.",
    ),
    indexable: false,
    alternates: [],
  };
}
/** Only links produced by trusted projections reach this serializer. Defense in depth still rejects protocols. */
export function safeHref(href: string): boolean {
  return (
    (/^\/(?!\/)[a-zA-Z0-9_/?=&.#%-]*$/.test(href) &&
      !href.startsWith("/practice")) ||
    (/^https:\/\//.test(href) &&
      (() => {
        try {
          const u = new URL(href);
          return !u.username && !u.password;
        } catch {
          return false;
        }
      })())
  );
}
export function renderContent(
  doc: PublicDocument,
  heading: "h1" | "h2" = "h1",
): string {
  return `<article class="discovery-content" lang="${doc.locale}"><${heading}>${e(doc.title)}</${heading}><p>${e(doc.description)}</p>${doc.blocks
    .map(
      (b) =>
        `<section>${b.heading ? `<${heading === "h1" ? "h2" : "h3"}>${e(b.heading)}</${heading === "h1" ? "h2" : "h3"}>` : ""}${(b.paragraphs ?? []).map((p) => `<p>${e(p)}</p>`).join("")}${b.code ? `<pre><code>${e(b.code)}</code></pre>` : ""}${
          b.links?.length
            ? `<ul>${b.links
                .filter((l) => safeHref(l.href))
                .map((l) => `<li><a href="${e(l.href)}">${e(l.label)}</a></li>`)
                .join("")}</ul>`
            : ""
        }</section>`,
    )
    .join("")}</article>`;
}
export function structuredData(doc: PublicDocument): object[] {
  if (!doc.indexable || doc.status !== 200) return [];
  const url = canonicalUrl(doc.path, doc.locale);
  const site = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_ORIGIN}/#website`,
    name: "Feedcode",
    url: SITE_ORIGIN + "/",
    inLanguage: ["en", "vi"],
  };
  const page = {
    "@context": "https://schema.org",
    "@type": doc.kind,
    "@id": url + "#page",
    url,
    name: doc.title,
    description: doc.description,
    inLanguage: doc.locale,
    isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
    ...(doc.modified ? { dateModified: doc.modified } : {}),
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Feedcode",
        item: canonicalUrl("/", doc.locale),
      },
      { "@type": "ListItem", position: 2, name: doc.title, item: url },
    ],
  };
  return doc.path === "/" ? [site, page] : [page, crumbs];
}
