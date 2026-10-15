import crawlerPolicy from "../../../packages/domain/src/discovery/robots.json";
import {
  DISCOVERY_VERSION,
  localeOf,
  safeJson,
  validPath,
} from "../../../packages/domain/src/discovery/policy";
import { renderHead } from "../../../packages/domain/src/discovery/head";
import { renderContent, unavailable } from "../../../packages/domain/src/discovery/model";
import {
  resolveDocument,
  type PublicStore,
} from "../../../packages/domain/src/discovery/resolve";
import { sitemap } from "./sitemap";

export interface DiscoveryShell {
  version: number;
  template: string;
  sha256: string;
}
export interface DiscoveryResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}
const robots = crawlerPolicy.content;
// Crawling remains allowed so robots noindex and withdrawal/404 responses can be observed.
export function createDiscoveryHandler(
  store: PublicStore,
  getShell: () => DiscoveryShell,
  timeoutMs = 8000,
) {
  // Coalesce sitemap inventory requests; cache contains only public URLs, never HTML/user state.
  let sitemapIndex:
    { until: number; value: Promise<string | null> } | undefined;
  return async function handle(
    method: string,
    requestUrl: string,
  ): Promise<DiscoveryResponse> {
    const headers: Record<string, string> = {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
    };
    const response = (status: number, body: string): DiscoveryResponse => ({
      status,
      headers,
      body: method === "HEAD" ? "" : body,
    });
    if (method !== "GET" && method !== "HEAD") {
      headers.Allow = "GET, HEAD";
      headers["X-Robots-Tag"] = "noindex";
      return response(405, "Method not allowed");
    }
    if (
      requestUrl.length > 2048 ||
      !requestUrl.startsWith("/") ||
      requestUrl.startsWith("//") ||
      /[\\\r\n]/.test(requestUrl)
    ) {
      headers["X-Robots-Tag"] = "noindex";
      return response(400, "Invalid URL");
    }
    const url = new URL(requestUrl, "https://feedcode.me"),
      locale = localeOf(url.search);
    const normalized = url.pathname.replace(/\/+$/, "") || "/";
    if (normalized !== url.pathname && validPath(normalized)) {
      headers.Location = normalized + url.search;
      return response(308, "");
    }
    if (url.pathname === "/robots.txt") {
      headers["Content-Type"] = "text/plain; charset=utf-8";
      return response(200, robots);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        (async () => {
          if (
            url.pathname === "/sitemap.xml" ||
            url.pathname.startsWith("/sitemaps/")
          ) {
            let xml: string | null;
            if (url.pathname === "/sitemap.xml") {
              if (!sitemapIndex || sitemapIndex.until < Date.now()) {
                const value = sitemap(url.pathname, store);
                sitemapIndex = { until: Date.now() + 60000, value };
                void value.catch(() => {
                  if (sitemapIndex?.value === value) sitemapIndex = undefined;
                });
              }
              xml = await sitemapIndex.value;
            } else xml = await sitemap(url.pathname, store);
            headers["Content-Type"] = "application/xml; charset=utf-8";
            return response(xml === null ? 404 : 200, xml ?? "");
          }
          const metadata = url.pathname === "/_discovery";
          const path = metadata
            ? (url.searchParams.get("path") ?? "/")
            : url.pathname;
          const doc = await resolveDocument(path, locale, store);
          if (!doc.indexable || metadata)
            headers["X-Robots-Tag"] = "noindex, nofollow";
          if (doc.status === 503) headers["Retry-After"] = "60";
          if (metadata) {
            headers["Content-Type"] = "application/json; charset=utf-8";
            const payload = safeJson({
              version: DISCOVERY_VERSION,
              document: doc,
            });
            if (Buffer.byteLength(payload) > 1000000)
              throw Error("DISCOVERY_RESPONSE_LIMIT");
            return response(doc.status, payload);
          }
          const shell = getShell();
          if (
            shell.version !== DISCOVERY_VERSION ||
            !shell.template.includes("<!--discovery-head-->") ||
            !shell.template.includes("<!--discovery-root-->")
          )
            throw Error("DISCOVERY_SHELL_MISMATCH");
          const body = shell.template
            .replace('<html lang="en">', `<html lang="${doc.locale}">`)
            .replace("<!--discovery-head-->", renderHead(doc))
            .replace(
              "<!--discovery-root-->",
              `<div id="root"><main id="main">${renderContent(doc)}</main></div><script type="application/json" id="discovery-bootstrap">${safeJson({ version: DISCOVERY_VERSION, document: doc })}</script>`,
            );
          if (Buffer.byteLength(body) > 1000000)
            throw Error("DISCOVERY_RESPONSE_LIMIT");
          return response(doc.status, body);
        })(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(Error("DISCOVERY_TIMEOUT")),
            timeoutMs,
          );
        }),
      ]);
      return result;
    } catch {
      headers["Content-Type"] = "text/html; charset=utf-8";
      headers["X-Robots-Tag"] = "noindex, nofollow";
      headers["Retry-After"] = "60";
      const failure = unavailable(url.pathname, locale, 503);
      return response(
        503,
        `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">${renderHead(failure)}</head><body><main>${renderContent(failure)}</main></body></html>`,
      );
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
}
