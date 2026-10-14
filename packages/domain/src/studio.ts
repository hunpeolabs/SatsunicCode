import { z } from "zod";
import { projectDefinition, projectIssues } from "./studio-projects";
import { dsaProblems } from "./dsa-catalog";

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(80);
const id = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
export const studioKind = z.enum([
  "lesson",
  "challenge",
  "roadmap",
  "project",
  "lab",
]);
export const studioRole = z.enum(["editor", "reviewer", "publisher"]);
export const studioGrant = z
  .object({
    active: z.boolean(),
    roles: z.array(studioRole).min(1).max(3),
    tracks: z
      .array(z.union([slug, z.literal("*")]))
      .min(1)
      .max(10),
    expiresAtMs: z.number().int().positive(),
  })
  .strict();
export const STUDIO_DEPENDENCY_LIMIT = 20;
export const STUDIO_NODE_LINK_LIMIT = 10;
const node = z
  .object({
    id: slug,
    title: z.string().trim().min(1).max(160),
    outcome: z.string().trim().max(600),
    prerequisites: z.array(slug).max(20),
    contentIds: z.array(id).max(STUDIO_NODE_LINK_LIMIT),
    optional: z.boolean(),
  })
  .strict();
/** Public-authorable schema deliberately has no hidden tests or reference solution. */
export const studioInput = z
  .object({
    kind: studioKind,
    title: z.string().trim().max(160),
    slug,
    track: slug,
    locale: z.enum(["vi", "en"]),
    outcome: z.string().trim().max(2000),
    body: z.string().max(60000),
    rights: z.string().trim().max(2000),
    relatedIds: z.array(id).max(20),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    examples: z
      .array(
        z
          .object({
            input: z.string().max(4000),
            output: z.string().max(4000),
            explanation: z.string().max(2000),
          })
          .strict(),
      )
      .max(10),
    constraints: z.string().max(6000),
    starters: z
      .array(
        z
          .object({
            language: z.enum(["javascript", "typescript", "python", "java"]),
            source: z.string().max(12000),
          })
          .strict(),
      )
      .max(4),
    nodes: z.array(node).max(60),
    project: projectDefinition.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      new Set([
        ...value.relatedIds,
        ...value.nodes.flatMap((n) => n.contentIds),
      ]).size > STUDIO_DEPENDENCY_LIMIT
    )
      ctx.addIssue({
        code: "custom",
        path: ["relatedIds"],
        message: "At most 20 linked contents",
      });
    if (JSON.stringify(value).length > 100000)
      ctx.addIssue({ code: "custom", message: "Content exceeds size limit" });
    if (
      new Set(value.starters.map((s) => s.language)).size !==
      value.starters.length
    )
      ctx.addIssue({
        code: "custom",
        path: ["starters"],
        message: "Duplicate language",
      });
  });
export type StudioInput = z.infer<typeof studioInput>;
export type StudioGrant = z.infer<typeof studioGrant>;
export type StudioKind = StudioInput["kind"];
export type StudioStatus = "draft" | "review" | "approved";
export interface StudioRecord {
  id: string;
  input: StudioInput;
  revision: number;
  status: StudioStatus;
  createdBy: string;
  changedBy: string;
  changedAtMs: number;
  createdAtMs: number;
  approvedBy?: string;
  approvedHash?: string;
  approvedDependencies?: {
    id: string;
    revision: number;
    key: string;
    title?: string;
  }[];
  liveRevision?: number;
  publishedTitle?: string;
  reason?: string;
}
export interface StudioSummary {
  id: string;
  title: string;
  slug: string;
  kind: StudioKind;
  track: string;
  locale: StudioInput["locale"];
  status: StudioStatus;
  revision: number;
  liveRevision?: number;
  changedAtMs: number;
}
export interface StudioPublication {
  id: string;
  revision: number;
  input: StudioInput;
  publishedAtMs: number;
  dependencies: { id: string; revision: number; key: string; title?: string }[];
}
export interface StudioIssue {
  field: keyof StudioInput;
  message: string;
  en: string;
}
export function validatePublication(input: StudioInput): StudioIssue[] {
  const issues: StudioIssue[] = [];
  const add = (field: keyof StudioInput, message: string, en: string) =>
    issues.push({ field, message, en });
  if (!input.title.trim()) add("title", "Nhập tên nội dung.", "Enter a title.");
  if (!input.body.trim())
    add(
      "body",
      "Nhập nội dung trước khi gửi duyệt.",
      "Add content before requesting review.",
    );
  if (!input.rights.trim())
    add(
      "rights",
      "Ghi nguồn và quyền sử dụng.",
      "Add the source and usage rights.",
    );
  if (dependencyIds(input).length > STUDIO_DEPENDENCY_LIMIT)
    add(
      "relatedIds",
      "Giữ tối đa 20 nội dung liên kết trong mỗi bài hoặc roadmap.",
      "Keep at most 20 unique linked contents per item or roadmap.",
    );
  if (!input.outcome.trim())
    add("outcome", "Nêu mục tiêu học tập.", "Add a learning outcome.");
  if (input.kind === "challenge") {
    if (
      !input.examples.length ||
      input.examples.some((e) => !e.input.trim() || !e.output.trim())
    )
      add(
        "examples",
        "Thêm ví dụ có input và output.",
        "Add an example with input and output.",
      );
    if (!input.constraints.trim())
      add("constraints", "Nhập ràng buộc của đề.", "Add problem constraints.");
    if (!input.starters.length)
      add(
        "starters",
        "Thêm mã khởi đầu cho ít nhất một ngôn ngữ.",
        "Add starter code for at least one language.",
      );
  }
  if (input.kind === "project" || input.kind === "lab") {
    if (!input.project || projectIssues(input.project).length)
      add(
        "project",
        "Vui lòng thêm môi trường, mốc hoàn thành, tiêu chí và điều kiện đạt.",
        "Add environment, milestones, criteria and completion rules.",
      );
  }
  if (input.kind === "roadmap") {
    const nodes = new Map(input.nodes.map((n) => [n.id, n]));
    if (!nodes.size)
      add(
        "nodes",
        "Thêm ít nhất một bước học.",
        "Add at least one learning step.",
      );
    if (nodes.size !== input.nodes.length)
      add(
        "nodes",
        "Mỗi bước học cần mã riêng.",
        "Each step needs a unique key.",
      );
    if (input.nodes.some((n) => !n.outcome.trim() || !n.contentIds.length))
      add(
        "nodes",
        "Mỗi bước cần mục tiêu và nội dung đã xuất bản.",
        "Each step needs an outcome and published content.",
      );
    if (input.nodes.some((n) => n.prerequisites.some((p) => !nodes.has(p))))
      add(
        "nodes",
        "Bước học đang liên kết tới bước không tồn tại.",
        "A prerequisite points to a missing step.",
      );
    const visited = new Set<string>(),
      visiting = new Set<string>();
    const cycle = (key: string): boolean => {
      if (visiting.has(key)) return true;
      if (visited.has(key)) return false;
      visiting.add(key);
      if ((nodes.get(key)?.prerequisites ?? []).some(cycle)) return true;
      visiting.delete(key);
      visited.add(key);
      return false;
    };
    if (input.nodes.some((n) => cycle(n.id)))
      add(
        "nodes",
        "Các bước học đang phụ thuộc vòng vào nhau.",
        "Learning steps contain a dependency cycle.",
      );
  }
  return issues;
}
export function blankStudioInput(kind: StudioKind): StudioInput {
  return {
    kind,
    title: "",
    slug: `content-${crypto.randomUUID().slice(0, 8)}`,
    track: "dsa",
    locale: "vi",
    outcome: "",
    body: "",
    rights: "",
    relatedIds: [],
    difficulty: "beginner",
    examples: [],
    constraints: "",
    starters: [],
    nodes: [],
  };
}
export const publicationKey = (
  input: Pick<StudioInput, "kind" | "slug" | "locale">,
) => `${input.kind}--${input.slug}--${input.locale}`;
export const reservedStudioSlugs = new Set([
  "request-window",
  "peak-requests",
  "duplicate-check",
  "dsa",
  ...dsaProblems.map((p) => p.slug),
]);
export function dependencyIds(input: StudioInput): string[] {
  return [
    ...new Set([
      ...input.relatedIds,
      ...input.nodes.flatMap((n) => n.contentIds),
    ]),
  ];
}
export const studioCommand = z
  .object({
    requestId: z.string().uuid(),
    action: z.enum([
      "save",
      "submit",
      "approve",
      "return",
      "publish",
      "restore",
    ]),
    id,
    expectedRevision: z.number().int().min(0),
    input: studioInput.optional(),
    reason: z.string().trim().max(1000).optional(),
    restoreRevision: z.number().int().positive().optional(),
    expectedDependencyKeys: z
      .array(z.string().regex(/^[a-zA-Z0-9-]{1,200}$/))
      .max(STUDIO_DEPENDENCY_LIMIT)
      .optional(),
  })
  .strict();

export interface StudioSource {
  id: string;
  title: { vi: string; en: string };
  kind: StudioKind;
  track: string;
  path: string;
  source: "bundled" | "reference";
  sourceUrl?: string;
  topic?: string;
  difficulty?: string;
  contentState?: string;
  sourceHash: string;
}

/** Validate the public envelope before creating a version-scoped learner workspace. */
export function parseStudioPublication(
  raw: unknown,
  expectedVersionKey?: string,
  expectedAliasKey?: string,
): StudioPublication {
  const publication = z
    .object({
      id,
      revision: z.number().int().positive(),
      input: studioInput,
      publishedAtMs: z.number().int().positive(),
      dependencies: z
        .array(
          z.object({
            id,
            revision: z.number().int().positive(),
            key: z.string().max(200),
            title: z.string().max(160).optional(),
          }),
        )
        .max(STUDIO_DEPENDENCY_LIMIT),
    })
    .parse(raw);
  if (
    (expectedVersionKey &&
      expectedVersionKey !== `${publication.id}--${publication.revision}`) ||
    (expectedAliasKey &&
      expectedAliasKey !== publicationKey(publication.input)) ||
    publication.dependencies.some((d) => d.key !== `${d.id}--${d.revision}`) ||
    validatePublication(publication.input).length
  )
    throw Error("INVALID_PUBLICATION");
  return publication;
}

/** Keep valid rows in a bounded public catalog page; never render unchecked envelopes. */
export function parseStudioPublicationPage(
  records: { id: string; data: unknown }[],
  kind: StudioInput["kind"],
  locale: StudioInput["locale"],
) {
  if (records.length > 20) throw Error("INVALID_PUBLICATION_PAGE");
  const items: StudioPublication[] = [];
  let invalid = false;
  for (const record of records) {
    try {
      const publication = parseStudioPublication(
        record.data,
        undefined,
        record.id,
      );
      if (
        publication.input.kind !== kind ||
        publication.input.locale !== locale
      )
        throw Error("INVALID_PUBLICATION");
      items.push(publication);
    } catch {
      invalid = true;
    }
  }
  return { items, invalid };
}
