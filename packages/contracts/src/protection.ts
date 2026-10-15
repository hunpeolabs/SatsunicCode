import { z } from "zod";

const token = z.string().min(10).max(12000);
export const protectionEnvelope = z.discriminatedUnion("stage", [
  z.object({ stage: z.literal("receipt") }).strict(),
  z.object({ stage: z.literal("score"), token }).strict(),
  z
    .object({
      stage: z.literal("challenge"),
      token,
      attemptId: z.string().uuid(),
    })
    .strict(),
]);
export type ProtectionEnvelope = z.infer<typeof protectionEnvelope>;
export type AssessmentEnvelope = Exclude<
  ProtectionEnvelope,
  { stage: "receipt" }
>;
export type ProtectionAction =
  | "community_review_send"
  | "community_salary_send"
  | "community_report_send"
  | "community_company_send"
  | "community_logo_upload";
export type ProtectionDetails = {
  kind: "recaptcha";
  reason:
    | "score_required"
    | "challenge_required"
    | "pending"
    | "expired"
    | "unavailable"
    | "rejected"
    | "limited";
  attemptId?: string;
};

/** Strip only this security field; the unchanged domain schema still rejects all other extras. */
export function splitProtection(data: unknown): {
  command: unknown;
  envelope?: ProtectionEnvelope;
} {
  if (!data || typeof data !== "object" || Array.isArray(data))
    return { command: data };
  const { protection, ...command } = data as Record<string, unknown>;
  return {
    command,
    ...(protection === undefined
      ? {}
      : { envelope: protectionEnvelope.parse(protection) }),
  };
}
export function protectionAction(command: {
  action?: unknown;
  draft?: unknown;
}): ProtectionAction | null {
  switch (command.action) {
    case "saveReview":
      return command.draft === false ? "community_review_send" : null;
    case "saveSalary":
      return "community_salary_send";
    case "report":
      return "community_report_send";
    case "suggestCompanyProfile":
      return "community_company_send";
    default:
      return null;
  }
}
