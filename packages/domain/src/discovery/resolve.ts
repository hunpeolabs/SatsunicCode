import {
  curriculumPublication,
  type CurriculumInput,
} from "../studio-curriculum";
import { parseDsaPublication } from "../studio-dsa";
import {
  parseStudioPublication,
  reservedStudioSlugs,
  type StudioPublication,
} from "../studio";
import { siteConfig } from "../studio-site";
import { staticDocument } from "./catalog";
import {
  document,
  shellDocument,
  unavailable,
  type PublicDocument,
  type Block,
} from "./model";
import { localizedPath, type DiscoveryLocale } from "./policy";

export type PublicCollection = "publicStudioContent" | "companies";
export type PublicRow = { id: string; data: unknown };
/** Capabilities deliberately cannot name private collections or accept arbitrary query fields. */
export interface PublicStore {
  curriculum?(): Promise<unknown | null>;
  site(): Promise<unknown | null>;
  publication(key: string): Promise<unknown | null>;
  version(key: string): Promise<unknown | null>;
  company(id: string): Promise<unknown | null>;
  page(
    collection: PublicCollection,
    after: string,
    limit: number,
  ): Promise<PublicRow[]>;
  ids(collection: PublicCollection): Promise<string[]>;
}
export function publicationPath(
  p: Pick<StudioPublication["input"], "kind" | "slug">,
): string | null {
  if (p.kind === "challenge" || reservedStudioSlugs.has(p.slug)) return null;
  return `/${p.kind === "lesson" ? "learn" : p.kind === "roadmap" ? "roadmaps" : "projects"}/${p.slug}`;
}
function publicationDocument(
  p: StudioPublication,
  path: string,
): PublicDocument {
  const x = p.input,
    locale = x.locale,
    vi = locale === "vi";
  const blocks: Block[] = [{ paragraphs: x.body.split(/\n\s*\n/) }];
  if (x.project)
    blocks.push(
      {
        heading: vi ? "Môi trường" : "Environment",
        paragraphs: [x.project.environment],
        links: x.project.repository
          ? [
              {
                href: x.project.repository,
                label: vi ? "Repo tham khảo" : "Reference repository",
              },
            ]
          : [],
      },
      ...x.project.milestones.map((m) => ({
        heading: m.title,
        paragraphs: [m.instructions],
      })),
      ...x.project.files.map((f) => ({ heading: f.name, code: f.source })),
      ...x.project.criteria.map((c) => ({
        heading: c.title,
        paragraphs: [c.description],
      })),
    );
  blocks.push(
    ...x.nodes.map((n) => ({ heading: n.title, paragraphs: [n.outcome] })),
  );
  if (p.dependencies.length)
    blocks.push({
      heading: vi ? "Nội dung liên quan" : "Related content",
      links: p.dependencies.map((d) => ({
        href: `/published/${d.key}`,
        label: d.title ?? (vi ? "Mở nội dung" : "Open content"),
      })),
    });
  blocks.push({
    heading: vi ? "Nguồn và quyền sử dụng" : "Sources and rights",
    paragraphs: [x.rights],
  });
  return {
    ...document(path, locale, x.title, x.outcome, blocks),
    alternates: [locale],
    kind: x.kind === "roadmap" ? "CollectionPage" : "LearningResource",
    ...(p.publishedAtMs <= Date.now() && p.publishedAtMs >= 946684800000
      ? { modified: new Date(p.publishedAtMs).toISOString() }
      : {}),
  };
}
export function projectCompany(
  raw: unknown,
): { name: string; industry: string; country: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const x = raw as Record<string, unknown>;
  if (x.publicationState !== "PUBLISHED") return null;
  if (
    typeof x.name !== "string" ||
    !x.name.trim() ||
    x.name.length > 100 ||
    typeof x.industry !== "string" ||
    !x.industry.trim() ||
    x.industry.length > 100 ||
    !["VN", "US"].includes(x.country as string)
  )
    throw Error("INVALID_PUBLIC_COMPANY");
  return { name: x.name, industry: x.industry, country: x.country as string };
}
function companyDocument(
  raw: unknown,
  path: string,
  locale: DiscoveryLocale,
): PublicDocument {
  const x = projectCompany(raw);
  if (!x) return unavailable(path, locale, 404);
  return {
    ...document(
      path,
      locale,
      x.name,
      locale === "vi"
        ? `Thông tin công ty ${x.name}.`
        : `Company information for ${x.name}.`,
      [{ paragraphs: [x.industry, x.country] }],
    ),
    alternates: [locale],
  };
}
export async function resolveDocument(
  path: string,
  locale: DiscoveryLocale,
  store: PublicStore,
): Promise<PublicDocument> {
  const shell = shellDocument(path, locale);
  if (shell && !path.startsWith("/published/")) return shell;
  try {
    if (path.startsWith("/published/")) {
      const key = path.slice(11);
      if (!/^[a-zA-Z0-9-]{1,200}$/.test(key))
        return unavailable(path, locale, 404);
      const raw = await store.version(key);
      if (!raw) return unavailable(path, locale, 404);
      if (
        (raw as { input?: { format?: unknown } }).input?.format ===
        "studio-dsa-bound-v1"
      ) {
        const p = parseDsaPublication(raw, key);
        return {
          ...document(
            path,
            p.input.locale,
            p.input.title,
            p.input.locale === "vi"
              ? "Mở bài tập để đọc đề và tiếp tục học."
              : "Open the exercise to read the problem and continue learning.",
          ),
          indexable: false,
          alternates: [],
        };
      }
      const p = parseStudioPublication(raw, key);
      // Historic public versions remain readable, never acquire an unverified alias canonical.
      return {
        ...publicationDocument(p, path),
        indexable: false,
        alternates: [],
      };
    }
    if (path === "/companies") {
      const rows = await store.page("companies", "", 30);
      const links = rows.flatMap((r) => {
        const c = projectCompany(r.data);
        return c
          ? [
              {
                href: localizedPath(`/companies/${r.id}`, locale),
                label: c.name,
              },
            ]
          : [];
      });
      return {
        ...document(
          path,
          locale,
          locale === "vi" ? "Công ty" : "Companies",
          locale === "vi"
            ? "Góc nhìn từ người đã làm việc và phỏng vấn. Để quyết định tiếp theo có thêm cơ sở."
            : "Experiences from employees and interview candidates, to inform your next decision.",
          [{ links }],
        ),
        kind: "CollectionPage",
      };
    }
    const company = /^\/companies\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
    if (company)
      return companyDocument(await store.company(company[1]!), path, locale);
    let curriculum: CurriculumInput | undefined;
    if (
      (path === "/projects" || path.startsWith("/guides/ai-builder/")) &&
      store.curriculum
    ) {
      try {
        const parsed = curriculumPublication.safeParse(
          await store.curriculum(),
        );
        if (parsed.success) curriculum = parsed.data.input;
      } catch {
        /* Keep the bundled public guide available during a curriculum outage. */
      }
    }
    const fixed = staticDocument(path, locale, curriculum);
    if (fixed?.indexable) {
      if (path === "/") {
        const raw = await store.site();
        if (raw !== null) {
          const parsed = siteConfig.safeParse(
            (raw as { input?: unknown }).input,
          );
          if (!parsed.success) throw Error("INVALID_PUBLIC_SITE");
          fixed.blocks.push({
            heading: locale === "vi" ? "Hướng học" : "Learning paths",
            links: parsed.data.tracks
              .filter((t) => !t.path.startsWith("/practice"))
              .map((t) => ({
                href: t.versionKey
                  ? `/published/${t.versionKey}`
                  : localizedPath(t.path, locale),
                label: t.label[locale],
              })),
          });
          fixed.blocks.push({
            heading: locale === "vi" ? "Nội dung nổi bật" : "Featured content",
            links: parsed.data.featured.map((f) => ({
              href: `/published/${f.versionKey}`,
              label: f.label[locale],
            })),
          });
        }
      }
      return fixed;
    }
    const match = /^\/(learn|roadmaps|projects)\/([a-z0-9-]{1,80})$/.exec(path);
    if (match) {
      const slug = match[2]!;
      if (reservedStudioSlugs.has(slug))
        return fixed ?? unavailable(path, locale, 404);
      const kinds =
        match[1] === "learn"
          ? ["lesson"]
          : match[1] === "roadmaps"
            ? ["roadmap"]
            : ["project", "lab"];
      for (const kind of kinds) {
        const key = `${kind}--${slug}--${locale}`;
        const raw = await store.publication(key);
        if (!raw) continue;
        const p = parseStudioPublication(raw, undefined, key);
        const result = publicationDocument(p, path);
        const other = locale === "en" ? "vi" : "en";
        const otherKey = `${kind}--${slug}--${other}`;
        const alternate = await store.publication(otherKey);
        if (alternate) {
          parseStudioPublication(alternate, undefined, otherKey);
          result.alternates = ["en", "vi"];
        }
        return result;
      }
    }
    return fixed ?? unavailable(path, locale, 404);
  } catch {
    return unavailable(path, locale, 503);
  }
}
