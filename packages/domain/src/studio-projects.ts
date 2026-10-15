import { z } from "zod";
export const studioId = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const projectIdentity = z.object({
  id: studioId,
  revision: z.number().int().positive().safe(),
});
type ProjectIdentity = z.infer<typeof projectIdentity>;

export function legacyProjectWorkId(publication: ProjectIdentity): string {
  const p = projectIdentity.parse(publication);
  return `${p.id.slice(0, 60)}-v${p.revision}`;
}

export async function canonicalProjectWorkId(
  publication: ProjectIdentity,
): Promise<string> {
  const p = projectIdentity.parse(publication);
  if (p.id.length <= 60) return legacyProjectWorkId(p);
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify([p.id, p.revision])),
  );
  return `p-${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

// The reader must return null only for an authoritative own-work not-found.
// Permission/transport errors must reject, so they cannot create a new identity.
export async function resolveProjectWorkIdentity<
  T extends { work: { id: string; versionKey: string } },
>(
  publication: ProjectIdentity,
  readOwn: (id: string) => Promise<T | null>,
): Promise<{ id: string; detail: T | null }> {
  const p = projectIdentity.parse(publication),
    id = await canonicalProjectWorkId(p),
    versionKey = `${p.id}--${p.revision}`,
    detail = await readOwn(id);
  if (detail) {
    if (detail.work.id !== id || detail.work.versionKey !== versionKey)
      throw new Error("Project work identity mismatch");
    return { id, detail };
  }
  const legacyId = legacyProjectWorkId(p);
  if (legacyId !== id) {
    const legacy = await readOwn(legacyId);
    if (legacy?.work.id === legacyId && legacy.work.versionKey === versionKey)
      return { id: legacyId, detail: legacy };
  }
  return { id, detail: null };
}
export const projectDefinition = z
  .object({
    environment: z.string().max(6000),
    repository: z
      .string()
      .url()
      .refine((v) => v.startsWith("https://"))
      .or(z.literal("")),
    milestones: z
      .array(
        z
          .object({
            id: studioId,
            title: z.string().trim().min(1).max(160),
            instructions: z.string().max(4000),
          })
          .strict(),
      )
      .max(30),
    files: z
      .array(
        z
          .object({
            name: z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/),
            source: z.string().max(12000),
          })
          .strict(),
      )
      .max(10),
    rubricVersion: studioId,
    policyVersion: studioId,
    criteria: z
      .array(
        z
          .object({
            id: studioId,
            title: z.string().trim().min(1).max(160),
            description: z.string().max(2000),
          })
          .strict(),
      )
      .max(30),
    outcomes: z
      .array(
        z
          .object({
            id: studioId,
            milestoneId: studioId,
            skill: studioId,
            requiredCriteria: z.array(studioId).min(1).max(30),
            requiresArtifact: z.boolean(),
          })
          .strict(),
      )
      .max(30),
  })
  .strict();
export type ProjectDefinition = z.infer<typeof projectDefinition>;
export const emptyProject = (): ProjectDefinition => ({
  environment: "",
  repository: "",
  milestones: [],
  files: [],
  rubricVersion: "rubric-v1",
  policyVersion: "policy-v1",
  criteria: [],
  outcomes: [],
});
export function projectIssues(p: ProjectDefinition): string[] {
  const issues: string[] = [];
  for (const rows of [p.milestones, p.criteria, p.outcomes])
    if (new Set(rows.map((r) => r.id)).size !== rows.length)
      issues.push("duplicate");
  if (
    !p.environment.trim() ||
    !p.milestones.length ||
    !p.criteria.length ||
    !p.outcomes.length
  )
    issues.push("incomplete");
  if (new Set(p.files.map((f) => f.name)).size !== p.files.length)
    issues.push("files");
  for (const o of p.outcomes)
    if (
      !p.milestones.some((m) => m.id === o.milestoneId) ||
      o.requiredCriteria.some((id) => !p.criteria.some((c) => c.id === id)) ||
      new Set(o.requiredCriteria).size !== o.requiredCriteria.length
    )
      issues.push("mapping");
  return issues;
}
export const criterionResult = z.enum([
  "met",
  "partial",
  "not-met",
  "not-observed",
]);
export const projectSubmission = z
  .object({
    repository: z
      .string()
      .url()
      .refine((v) => v.startsWith("https://")),
    commit: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),
    milestones: z
      .array(
        z
          .object({
            id: studioId,
            evidence: z.string().trim().min(1).max(2000),
          })
          .strict(),
      )
      .min(1)
      .max(30),
    assetIds: z.array(studioId).max(10),
  })
  .strict();
export const projectReview = z
  .object({
    results: z
      .array(
        z
          .object({
            id: studioId,
            result: criterionResult,
            feedback: z.string().max(2000),
          })
          .strict(),
      )
      .min(1)
      .max(30),
    feedback: z.string().trim().min(1).max(4000),
    supersedesReviewId: studioId.optional(),
  })
  .strict();
export function attainedOutcomes(
  p: ProjectDefinition,
  results: z.infer<typeof projectReview>["results"],
  hasVerifiedArtifact: boolean,
): ProjectDefinition["outcomes"] {
  if (
    results.length !== p.criteria.length ||
    new Set(results.map((r) => r.id)).size !== p.criteria.length ||
    results.some((r) => !p.criteria.some((c) => c.id === r.id))
  )
    return [];
  return p.outcomes.filter(
    (o) =>
      (!o.requiresArtifact || hasVerifiedArtifact) &&
      o.requiredCriteria.every(
        (id) => results.find((r) => r.id === id)?.result === "met",
      ),
  );
}
export interface ProjectWork {
  id: string;
  ownerUid: string;
  versionKey: string;
  title: string;
  track: string;
  revision: number;
  milestoneIds: string[];
  changedAtMs: number;
}
export interface ProjectAttempt {
  id: string;
  workId: string;
  ownerUid: string;
  versionKey: string;
  track: string;
  title: string;
  submission: z.infer<typeof projectSubmission>;
  artifactHashes: { id: string; hash: string }[];
  revision: number;
  status: "submitted" | "assigned" | "reviewed";
  reviewerUid?: string;
  latestReviewId?: string;
  atMs: number;
}
export interface ProjectReviewRecord {
  id: string;
  attemptId: string;
  reviewerUid: string;
  results: z.infer<typeof projectReview>["results"];
  feedback: string;
  atMs: number;
  supersedesReviewId?: string;
}
export interface ProjectEvidence {
  id: string;
  outcome: string;
  skill: string;
  assignmentVersion: string;
  rubricVersion: string;
  policyVersion: string;
  attemptId: string;
  reviewId: string;
  artifactHashes: { id: string; hash: string }[];
  reviewerUid: string;
  atMs: number;
  supersedesEvidenceId?: string;
}
