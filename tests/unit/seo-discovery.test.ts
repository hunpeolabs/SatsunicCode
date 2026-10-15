import { describe, expect, it, vi } from "vitest";
import { blankStudioInput } from "../../packages/domain/src/studio";
import {
  canonicalUrl,
  localeOf,
  safeJson,
} from "../../packages/domain/src/discovery/policy";
import {
  renderContent,
  safeHref,
  structuredData,
} from "../../packages/domain/src/discovery/model";
import {
  staticDocument,
  staticPaths,
} from "../../packages/domain/src/discovery/catalog";
import {
  projectCompany,
  resolveDocument,
  type PublicStore,
} from "../../packages/domain/src/discovery/resolve";
import { renderHead } from "../../packages/domain/src/discovery/head";
import { createDiscoveryHandler } from "../../functions/src/discovery/handler";
import { sitemap } from "../../functions/src/discovery/sitemap";

const publication = (locale: "en" | "vi" = "en") => ({
  id: "seo-fixture",
  revision: 1,
  input: {
    ...blankStudioInput("lesson"),
    locale,
    slug: "readable-lesson",
    title: "Readable lesson",
    body: "Public teaching text",
    outcome: "Explain the example",
    rights: "Original test fixture",
  },
  publishedAtMs: 1791936000000,
  dependencies: [],
});
const emptyStore = (): PublicStore => ({
  site: vi.fn(async () => null),
  publication: vi.fn(async () => null),
  version: vi.fn(async () => null),
  company: vi.fn(async () => null),
  page: vi.fn(async () => []),
  ids: vi.fn(async () => []),
});
const shell = () => ({
  version: 1,
  sha256: "fixture",
  template:
    '<!doctype html><html lang="en"><head><!--discovery-head--></head><body><!--discovery-root--></body></html>',
});

describe("discovery URL and content contract", () => {
  it.each(["", "?lang=en", "?lang=fr", "?utm_source=vi"])(
    "uses English for %s",
    (search) => expect(localeOf(search)).toBe("en"),
  );
  it("has deterministic Vietnamese URLs without tracking state", () => {
    expect(localeOf("?lang=vi")).toBe("vi");
    expect(localeOf("?lang=vi&lang=en")).toBe("vi");
    expect(localeOf("?lang=invalid&lang=vi")).toBe("en");
    expect(canonicalUrl("/projects", "vi")).toBe(
      "https://feedcode.me/projects?lang=vi",
    );
  });
  it.each(staticPaths)(
    "renders substantive localized content and matching metadata for %s",
    (path) => {
      for (const locale of ["en", "vi"] as const) {
        const doc = staticDocument(path, locale)!;
        expect(doc.indexable).toBe(true);
        expect(renderContent(doc)).toContain(
          doc.title.replaceAll("&", "&amp;"),
        );
        expect(renderHead(doc)).toContain(canonicalUrl(path, locale));
        expect(doc.alternates).toEqual(["en", "vi"]);
        expect(structuredData(doc).length).toBeGreaterThan(0);
      }
    },
  );
  it.each([
    "javascript:alert(1)",
    "//evil.example",
    "/practice/test",
    "https://name:secret@example.com",
  ])("rejects unsafe or suppressed link %s", (url) =>
    expect(safeHref(url)).toBe(false),
  );
  it("escapes text, attributes and JSON independently", () => {
    const d = staticDocument("/projects", "en")!;
    d.title = '</title><script>alert("x")</script>';
    d.blocks = [
      {
        paragraphs: ['<img src=x onerror="alert(1)">'],
        links: [{ href: "javascript:alert(1)", label: "bad" }],
      },
    ];
    expect(renderContent(d)).not.toContain("<img");
    expect(renderContent(d)).not.toContain("javascript:");
    expect(renderHead(d)).not.toContain("</title><script>alert");
    expect(safeJson(d)).not.toContain("<");
  });
});
describe("public resolver and lifecycle", () => {
  it.each([
    "/account",
    "/account/submissions",
    "/progress",
    "/settings",
    "/studio",
    "/admin",
    "/org",
    "/community/moderation",
    "/community/contributions",
    "/practice",
    "/practice/contains-duplicate",
    "/interview-board",
  ])("never reads protected data for %s", async (path) => {
    const s = emptyStore();
    const doc = await resolveDocument(path, "en", s);
    expect(doc.indexable).toBe(false);
    expect(structuredData(doc)).toEqual([]);
    for (const method of Object.values(s))
      expect(method).not.toHaveBeenCalled();
  });
  it("distinguishes missing, invalid and unavailable publication", async () => {
    const s = emptyStore();
    expect((await resolveDocument("/learn/missing", "en", s)).status).toBe(404);
    s.publication = async () => ({ draft: "DO_NOT_EXPORT" });
    expect((await resolveDocument("/learn/missing", "en", s)).status).toBe(503);
    s.publication = async () => {
      throw Error("private diagnostic");
    };
    expect(
      JSON.stringify(await resolveDocument("/learn/missing", "en", s)),
    ).not.toContain("private diagnostic");
  });
  it("reflects publish, revise and withdraw without a build or stale HTML cache", async () => {
    const s = emptyStore();
    let row: ReturnType<typeof publication> | null = publication();
    s.publication = async (key) => (key.endsWith("--en") ? row : null);
    expect(
      (await resolveDocument("/learn/readable-lesson", "en", s)).title,
    ).toBe("Readable lesson");
    row.input.title = "Revised lesson";
    expect(
      (await resolveDocument("/learn/readable-lesson", "en", s)).title,
    ).toBe("Revised lesson");
    row = null;
    expect(
      (await resolveDocument("/learn/readable-lesson", "en", s)).status,
    ).toBe(404);
  });
  it("emits reciprocal alternates only for two validated publications", async () => {
    const s = emptyStore();
    s.publication = async (key) =>
      key.endsWith("--en") ? publication() : null;
    expect(
      (await resolveDocument("/learn/readable-lesson", "en", s)).alternates,
    ).toEqual(["en"]);
    s.publication = async (key) =>
      publication(key.endsWith("--vi") ? "vi" : "en");
    for (const lang of ["en", "vi"] as const)
      expect(
        (await resolveDocument("/learn/readable-lesson", lang, s)).alternates,
      ).toEqual(["en", "vi"]);
  });
  it("validates document identities and excludes historic versions", async () => {
    const s = emptyStore();
    s.publication = async () => publication();
    expect((await resolveDocument("/learn/wrong-alias", "en", s)).status).toBe(
      503,
    );
    s.version = async () => publication();
    const doc = await resolveDocument("/published/seo-fixture--1", "en", s);
    expect(doc.status).toBe(200);
    expect(doc.indexable).toBe(false);
    expect(renderHead(doc)).not.toContain('rel="canonical"');
  });
  it("projects only public company fields and enforces publication state", async () => {
    const raw = {
      name: "Example",
      industry: "Software",
      country: "US",
      publicationState: "PUBLISHED",
      authorUid: "PRIVATE_USER",
      phone: "PRIVATE_PHONE",
      moderation: "PRIVATE_REVIEW",
    };
    expect(projectCompany(raw)).toEqual({
      name: "Example",
      industry: "Software",
      country: "US",
    });
    expect(projectCompany({ ...raw, publicationState: "DRAFT" })).toBeNull();
    const s = emptyStore();
    s.company = async () => raw;
    expect(
      JSON.stringify(await resolveDocument("/companies/example", "en", s)),
    ).not.toContain("PRIVATE_");
  });
  it("keeps failed site configuration distinct from absent defaults", async () => {
    const s = emptyStore();
    expect((await resolveDocument("/", "en", s)).status).toBe(200);
    s.site = async () => ({ input: "invalid" });
    expect((await resolveDocument("/", "en", s)).status).toBe(503);
  });
});
describe("HTTP and sitemap behavior", () => {
  it("redirects trailing slash variants without destination metadata", async () => {
    const r = await createDiscoveryHandler(emptyStore(), shell)(
      "GET",
      "/projects/?lang=vi",
    );
    expect(r.status).toBe(308);
    expect(r.headers.Location).toBe("/projects?lang=vi");
    expect(r.body).toBe("");
  });
  it("excludes DSA workspace envelopes without breaking reading sitemaps", async () => {
    const s = emptyStore();
    s.page = async () => [
      {
        id: "challenge--bound--en",
        data: { input: { kind: "challenge", format: "studio-dsa-bound-v1" } },
      },
    ];
    expect(
      await sitemap("/sitemaps/publicStudioContent/first.xml", s),
    ).not.toContain("bound");
  });
  it("serves the same useful HTML, bootstrap and locale metadata", async () => {
    const h = createDiscoveryHandler(emptyStore(), shell);
    const r = await h("GET", "/projects?lang=vi&utm_source=test");
    expect(r.status).toBe(200);
    expect(r.body).toContain('<html lang="vi">');
    expect(r.body).toContain("/guides/ai-builder/foundations?lang=vi");
    expect(r.body).not.toContain("utm_source");
    expect(r.headers["Cache-Control"]).toBe("private, no-store");
    expect((await h("HEAD", "/projects")).body).toBe("");
  });
  it("returns real 404, retryable 503 and method rejection", async () => {
    const s = emptyStore(),
      h = createDiscoveryHandler(s, shell);
    expect((await h("GET", "/unknown")).status).toBe(404);
    for (const invalid of ["/learn/%", "/learn/%2Fprivate", "/learn/%ZZ"]) {
      const result = await h("GET", invalid);
      expect(result.status).toBe(404);
      expect(result.headers["X-Robots-Tag"]).toContain("noindex");
    }
    expect((await h("POST", "/")).status).toBe(405);
    s.company = async () => {
      throw Error("down");
    };
    const failure = await h("GET", "/companies/id");
    expect(failure.status).toBe(503);
    expect(failure.headers["Retry-After"]).toBe("60");
  });
  it("bounds dependency waiting and fails closed on incompatible shell", async () => {
    const s = emptyStore();
    s.site = async () => new Promise(() => {});
    expect((await createDiscoveryHandler(s, shell, 5)("GET", "/")).status).toBe(
      503,
    );
    const viFailure = await createDiscoveryHandler(s, shell, 5)("GET", "/?lang=vi");
    expect(viFailure.status).toBe(503);
    expect(viFailure.body).toContain('<html lang="vi">');
    expect(viFailure.body).toContain("Chưa tải được nội dung");
    expect(viFailure.body).toContain('href="/?lang=vi"');
    expect(viFailure.body).not.toContain('rel="canonical"');
    expect(
      (
        await createDiscoveryHandler(emptyStore(), () => ({
          ...shell(),
          version: 2,
        }))("GET", "/projects")
      ).status,
    ).toBe(503);
  });
  it.each(["//evil.example/", "/\\evil", "/" + "x".repeat(2048)])(
    "rejects invalid URL",
    async (url) =>
      expect(
        (await createDiscoveryHandler(emptyStore(), shell)("GET", url)).status,
      ).toBe(400),
  );
  it("provides crawl access to observe noindex and a valid sitemap location", async () => {
    const r = await createDiscoveryHandler(emptyStore(), shell)(
      "GET",
      "/robots.txt",
    );
    expect(r.headers["Content-Type"]).toContain("text/plain");
    expect(r.body).toContain("https://feedcode.me/sitemap.xml");
    expect(r.body).not.toContain("Disallow");
  });
  it("enumerates bounded cursor pages and excludes private/historic routes", async () => {
    const s = emptyStore();
    s.ids = async (c) =>
      c === "companies"
        ? Array.from(
            { length: 201 },
            (_, i) => `company-${String(i).padStart(3, "0")}`,
          )
        : [];
    const index = await sitemap("/sitemap.xml", s);
    expect(index).toContain("companies/first.xml");
    expect(index).toContain("companies/after-company-099.xml");
    expect(index).toContain("companies/after-company-199.xml");
    const ids = await s.ids("companies");
    s.page = async (_collection, after, limit) => ids
      .filter((id) => !after || id > after).slice(0, limit)
      .map((id) => ({id, data:{name:id, industry:"Software", country:"US", publicationState:"PUBLISHED"}}));
    const urls: string[] = [];
    for (const cursor of ["first", "after-company-099", "after-company-199"]) {
      const leaf = await sitemap(`/sitemaps/companies/${cursor}.xml`, s);
      urls.push(...[...leaf!.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!));
    }
    // Company records have no translated content pair; inventory uses their English URL.
    expect(urls).toHaveLength(201);
    expect(new Set(urls).size).toBe(201);
    for (const id of ids) expect(urls).toContain(`https://feedcode.me/companies/${id}`);
    const fixed = await sitemap("/sitemaps/static.xml", s);
    expect(fixed).not.toMatch(/\/(account|practice|published|studio)/);
    expect(fixed).toContain("?lang=vi");
  });
  it("includes only validated published alias URLs in dynamic sitemaps", async () => {
    const s = emptyStore();
    s.page = async () => [
      { id: "lesson--readable-lesson--en", data: publication() },
    ];
    expect(
      await sitemap("/sitemaps/publicStudioContent/first.xml", s),
    ).toContain("https://feedcode.me/learn/readable-lesson");
    expect(s.page).not.toBeUndefined();
    expect(await sitemap("/sitemaps/users/first.xml", s)).toBeNull();
    expect(await sitemap("/sitemaps/companies/wrong.xml", s)).toBeNull();
  });
  it("coalesces sitemap index reads without caching error responses", async () => {
    const s = emptyStore(),
      h = createDiscoveryHandler(s, shell);
    await Promise.all([h("GET", "/sitemap.xml"), h("GET", "/sitemap.xml")]);
    expect(s.ids).toHaveBeenCalledTimes(2);
  });
});
