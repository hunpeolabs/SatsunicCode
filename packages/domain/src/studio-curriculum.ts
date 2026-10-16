import { z } from "zod";
import {
  builderStages,
  builderSources,
  builderVersion,
} from "./ai-builder-catalog";
import { revisionCommand } from "./studio-management";
const prose = z.string().trim().min(1).max(12000);
const text = z.object({ vi: prose, en: prose }).strict();
const paragraphs = z.array(text).min(1).max(30);
const lines = z.array(prose).max(30);
const path = z
  .string()
  .min(1)
  .max(180)
  .refine((s) => !s.includes("..") && !/^[\\/]|[\\\u0000-\u001f]/.test(s));
const https = z
  .string()
  .max(2000)
  .refine((s) => {
    try {
      const u = new URL(s);
      return (
        u.protocol === "https:" && !u.username && !u.password && !!u.hostname
      );
    } catch {
      return false;
    }
  }, "Use an HTTPS URL without credentials.");
const practice = z
  .object({
    start: text,
    steps: paragraphs,
    command: z.string().max(4000).nullable(),
    expected: text,
    hint: text,
    challenge: text,
    answer: text,
    edit: z.array(path).max(30),
  })
  .strict();
const workshop = z
  .object({
    id: z.string().regex(/^[LA]\d{2}$/),
    nodeId: z.string().max(40),
    title: text,
    steps: paragraphs,
    cases: z
      .array(z.object({ input: text, expected: text }).strict())
      .min(1)
      .max(10),
    optional: z.boolean(),
    command: z.string().max(4000).nullable(),
    guide: path,
    providerObservation: z.boolean(),
    sources: z.array(https).max(30),
    rubric: paragraphs,
    recovery: text,
    transfer: text,
    artifact: text,
    preparation: text,
  })
  .strict();
const stage = z
  .object({
    id: z.string().max(40),
    n: z.string().max(2),
    phase: z.number().int(),
    optional: z.boolean().optional(),
    parents: z.array(z.string().max(40)).max(14),
    x: z.number(),
    y: z.number(),
    title: text,
    outcome: text,
    lessons: z.object({ vi: lines, en: lines }).strict(),
    lab: text,
    artifact: path,
    checks: z.object({ vi: lines.min(1), en: lines.min(1) }).strict(),
    prompt: text,
    sources: z.array(z.string().max(40)).min(1).max(40),
    pilot: z
      .object({
        lessons: z
          .array(
            z.object({ title: text, body: paragraphs, example: text }).strict(),
          )
          .min(1)
          .max(12),
        lab: practice,
      })
      .strict(),
    workshops: z.array(workshop).max(5),
  })
  .strict();
// Stable downloadable exercise identities; changing these needs a new runtime/content contract.
const workshopStages = [
  ...builderStages.map((s, i) => [`L${String(i + 1).padStart(2, "0")}`, s.id]),
  ["A01", "rules"],
  ["A02", "quality"],
  ["A03", "tools"],
  ["A04", "team"],
  ["A05", "release"],
];
export const curriculumInput = z
  .object({
    schemaVersion: z.literal(1),
    sourceVersion: z.literal(builderVersion),
    checkedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((s) => {
        const d = new Date(`${s}T00:00:00Z`);
        return (
          Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s
        );
      }),
    stages: z.array(stage).length(builderStages.length),
    sources: z.record(
      z.string().regex(/^[A-Z0-9]{1,12}$/),
      z.object({ title: prose, publisher: prose, url: https }).strict(),
    ),
  })
  .strict()
  .superRefine((input, ctx) => {
    const error = (message: string, path: (string | number)[] = []) =>
      ctx.addIssue({ code: "custom", message, path });
    if (new TextEncoder().encode(JSON.stringify(input)).length > 700000)
      error("Curriculum exceeds 700 KB.");
    if (Object.keys(input.sources).length > 100)
      error("Too many sources.", ["sources"]);
    for (const key of Object.keys(builderSources))
      if (!input.sources[key]) error(`Keep source ${key}.`, ["sources"]);
    input.stages.forEach((s, i) => {
      const base = builderStages[i]!;
      for (const key of [
        "id",
        "n",
        "phase",
        "optional",
        "parents",
        "x",
        "y",
        "artifact",
      ] as const)
        if (JSON.stringify(s[key]) !== JSON.stringify(base[key]))
          error(`Keep stage ${key} compatible.`, ["stages", i, key]);
      for (const key of s.sources)
        if (!input.sources[key])
          error("Unknown source.", ["stages", i, "sources"]);
      const expected = workshopStages
        .filter(([, id]) => id === s.id)
        .map(([id]) => id!);
      if (
        s.workshops.length !== expected.length ||
        new Set(s.workshops.map((w) => w.id)).size !== expected.length ||
        s.workshops.some((w) => !expected.includes(w.id))
      )
        error("Keep downloadable workshop identities.", [
          "stages",
          i,
          "workshops",
        ]);
      for (const w of s.workshops)
        if (w.nodeId !== s.id || w.guide !== `workshops/${w.id}.md`)
          error("Workshop reference mismatch.", ["stages", i, "workshops"]);
    });
  });
export type CurriculumInput = z.infer<typeof curriculumInput>;
export type CurriculumStage = CurriculumInput["stages"][number];
export const curriculumCommand = z
  .object({
    ...revisionCommand,
    action: z.enum([
      "save",
      "submit",
      "approve",
      "return",
      "publish",
      "restore",
    ]),
    input: curriculumInput.optional(),
    reason: z.string().trim().max(1000).optional(),
    restoreRevision: z.number().int().positive().optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (
      (c.action === "save") !== !!c.input ||
      (c.action === "restore") !== !!c.restoreRevision ||
      (c.action === "return" && !c.reason)
    )
      ctx.addIssue({
        code: "custom",
        message: "Provide only the fields needed for this action.",
      });
  });
export type CurriculumCommand = z.infer<typeof curriculumCommand>;
export interface CurriculumRecord {
  input: CurriculumInput;
  revision: number;
  status: "draft" | "review" | "approved";
  authorUid: string;
  changedAtMs: number;
  liveRevision?: number;
  approvedBy?: string;
  approvedHash?: string;
  reason?: string;
}
export interface CurriculumDetail {
  record: CurriculumRecord | null;
  versions: { revision: number; publishedAtMs: number }[];
  cursor: number | null;
}
export const curriculumPublication = z
  .object({
    input: curriculumInput,
    revision: z.number().int().positive(),
    publishedAtMs: z.number().int().positive(),
  })
  .strict();
export type CurriculumPublication = z.infer<typeof curriculumPublication>;
