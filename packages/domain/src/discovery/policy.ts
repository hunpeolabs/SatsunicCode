/** Public URL contract. No browser state, request host, or authentication inputs. */
export const SITE_ORIGIN = "https://feedcode.me";
export const DISCOVERY_VERSION = 1;
export type DiscoveryLocale = "en" | "vi";
export const localeOf = (search: string): DiscoveryLocale =>
  new URLSearchParams(search).get("lang") === "vi" ? "vi" : "en";
export const localizedPath = (path: string, locale: DiscoveryLocale) =>
  `${path}${locale === "vi" ? "?lang=vi" : ""}`;
export const canonicalUrl = (path: string, locale: DiscoveryLocale) =>
  SITE_ORIGIN + localizedPath(path, locale);
export const isPrivatePath = (path: string) =>
  /^\/(?:account|progress|settings|studio|admin|org|community)(?:\/|$)/.test(
    path,
  );
export const isExcludedPath = (path: string) =>
  isPrivatePath(path) ||
  /^\/(?:practice|published|interview-board)(?:\/|$)/.test(path);
export const validPath = (path: string) =>
  path === "/" || /^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path);
export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const safeJson = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
export const socialImage = `${SITE_ORIGIN}/brand/feedcode/feedcode-social-1200x630.png`;
