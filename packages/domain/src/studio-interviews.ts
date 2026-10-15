import { z } from "zod";
import { studioId } from "./studio-projects";
export const interviewMaterial = z
  .object({
    kind: z.enum(["question", "template"]),
    title: z.string().trim().max(160),
    role: z.string().max(120),
    level: z.enum(["junior", "mid", "senior"]),
    durationMinutes: z.number().int().min(5).max(240),
    languages: z.array(z.string().trim().min(1).max(40)).max(10),
    instructions: z.string().max(20000),
    allowedTools: z.string().max(2000),
    aiPolicy: z.string().max(2000),
    accommodations: z.string().max(2000),
    rights: z.string().max(1000),
    rounds: z
      .array(
        z
          .object({
            id: studioId,
            title: z.string().min(1).max(160),
            durationMinutes: z.number().int().min(5).max(240),
            questionKeys: z
              .array(z.string().regex(/^[a-zA-Z0-9-]{1,200}$/))
              .max(10),
          })
          .strict(),
      )
      .max(10),
    criteria: z
      .array(
        z
          .object({
            id: studioId,
            title: z.string().min(1).max(160),
            description: z.string().max(2000),
          })
          .strict(),
      )
      .max(30),
  })
  .strict();
export type InterviewMaterial = z.infer<typeof interviewMaterial>;
export interface InterviewRecord {
  id: string;
  orgId: string;
  input: InterviewMaterial;
  revision: number;
  status: "draft" | "review" | "approved";
  authorUid: string;
  changedAtMs: number;
  approvedBy?: string;
  approvedHash?: string;
  liveRevision?: number;
  reason?: string;
}
export function interviewReady(i: InterviewMaterial): boolean {
  return (
    !!i.title.trim() &&
    !!i.role.trim() &&
    !!i.instructions.trim() &&
    !!i.rights.trim() &&
    !!i.aiPolicy.trim() &&
    !!i.allowedTools.trim() &&
    !!i.criteria.length &&
    !!i.languages.length &&
    (i.kind === "question" ||
      (i.rounds.length > 0 &&
        i.rounds.every((r) => r.questionKeys.length > 0) &&
        i.rounds.reduce((sum, r) => sum + r.durationMinutes, 0) <=
          i.durationMinutes)) &&
    new Set(i.criteria.map((c) => c.id)).size === i.criteria.length &&
    new Set(i.rounds.map((r) => r.id)).size === i.rounds.length
  );
}
export const emptyInterview = (
  kind: InterviewMaterial["kind"],
): InterviewMaterial => ({
  kind,
  title: "",
  role: "",
  level: "mid",
  durationMinutes: 45,
  languages: ["vi"],
  instructions: "",
  allowedTools: "",
  aiPolicy: "",
  accommodations: "",
  rights: "",
  rounds: [],
  criteria: [],
});
