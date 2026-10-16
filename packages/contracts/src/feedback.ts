import { z } from "zod";
import {
  requestId,
  capability,
  growthFeature,
  growthScope,
  pageCursor,
} from "./growth";
export const feedbackStatus = z.enum([
  "new",
  "reviewing",
  "planned",
  "resolved",
  "declined",
]);
export type FeedbackStatus = z.infer<typeof feedbackStatus>;
export const feedbackInput = z
  .object({
    category: z.enum(["bug", "idea", "content", "other"]),
    feature: growthFeature,
    body: z.string().trim().min(10).max(2000),
    rating: z.number().int().min(1).max(5).nullable().optional(),
    safeRoute: z
      .enum([
        "home",
        "dsa",
        "ai-builder",
        "roadmaps",
        "projects",
        "interviews",
        "ask",
      ])
      .optional(),
  })
  .strict();
export const submitFeedbackInput = z
  .object({
    requestId,
    capability: capability.optional(),
    input: feedbackInput,
  })
  .strict();
export const feedbackReceiptInput = z
  .object({ requestId, capability: capability.optional() })
  .strict();
export const feedbackListInput = z
  .object({
    scope: growthScope,
    status: feedbackStatus.optional(),
    assignee: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,128}$/)
      .optional(),
    cursor: pageCursor,
  })
  .strict();
export const feedbackChangeInput = z
  .object({
    requestId,
    caseRef: z.string().regex(/^[a-f0-9]{64}$/),
    expectedRevision: z.number().int().positive(),
    status: feedbackStatus,
    note: z.string().trim().max(1000),
    assignee: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,128}$/)
      .nullable(),
  })
  .strict();
export interface FeedbackCase {
  caseRef: string;
  category: string;
  feature: string;
  body: string;
  rating: number | null;
  status: FeedbackStatus;
  assignee: string | null;
  revision: number;
  createdAt: number;
  changedAt: number;
}
export function transitionAllowed(
  from: FeedbackStatus,
  to: FeedbackStatus,
  note: string,
) {
  const legal: Record<FeedbackStatus, FeedbackStatus[]> = {
    new: ["reviewing"],
    reviewing: ["planned", "resolved", "declined"],
    planned: ["reviewing", "resolved", "declined"],
    resolved: ["reviewing"],
    declined: ["reviewing"],
  };
  return (
    (from === to || legal[from].includes(to)) &&
    (!(
      (["resolved", "declined"].includes(to) && from !== to) ||
      (["planned", "resolved", "declined"].includes(from) && to === "reviewing")
    ) ||
      note.trim().length > 0)
  );
}
