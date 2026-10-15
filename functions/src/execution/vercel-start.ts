import { z } from "zod/v3";
/** Private START sidecar transitions only; no SDK, credential, financial permit
 * or provider authority. The owning transaction must verify the opaque CREATE
 * receipt and reserve global capacity before preparing this record. */
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
export const vercelStartSchema = z.object({
  format: z.literal("vercel-start-fence-v1"), provider: z.literal("vercel-sandbox"),
  ownerUid: identifier, requestId: z.string().uuid(), attemptId: z.string().uuid(), dispatchId: hash,
  providerScopeHash: hash, receiptHash: hash, imageDigest: hash,
  sessionId: identifier, sandboxName: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,62}$/),
  sourceHash: hash, suiteDigest: hash, runtimeProfileHash: hash, commandBodyHash: hash,
  state: z.enum(["PREPARED", "CONSUMED", "ACKNOWLEDGED", "UNKNOWN"]),
  revision: z.number().int().min(0).max(2), preparedAtMs: instant, expiresAtMs: instant, changedAtMs: instant,
  consumptionId: z.string().uuid().optional(), commandId: identifier.optional(),
}).strict().superRefine((value, ctx) => {
  if (value.expiresAtMs <= value.preparedAtMs || value.expiresAtMs - value.preparedAtMs > 15000 ||
      value.changedAtMs < value.preparedAtMs ||
      (value.state === "PREPARED" ? value.revision !== 0 || value.changedAtMs !== value.preparedAtMs ||
        value.consumptionId !== undefined || value.commandId !== undefined :
        !value.consumptionId || value.revision !== (value.state === "CONSUMED" ? 1 : 2)) ||
      (value.state === "CONSUMED" && value.commandId !== undefined) ||
      (value.state === "ACKNOWLEDGED" && !value.commandId))
    ctx.addIssue({code:z.ZodIssueCode.custom,message:"INVALID_VERCEL_START_STATE"});
});
export type VercelStartFence = z.infer<typeof vercelStartSchema>;
const acknowledgementSchema = z.object({acknowledged:z.boolean(),commandId:identifier.optional()}).strict();
export function consumeVercelStart(raw: unknown, consumptionId: string, atMs: number): VercelStartFence {
  const value = vercelStartSchema.parse(raw);
  z.string().uuid().parse(consumptionId); instant.parse(atMs);
  if (value.state !== "PREPARED") throw Error("VERCEL_START_ALREADY_CONSUMED");
  if (atMs < value.changedAtMs || atMs >= value.expiresAtMs) throw Error("VERCEL_START_EXPIRED");
  return vercelStartSchema.parse({...value,state:"CONSUMED",revision:1,consumptionId,changedAtMs:atMs});
}
/** ACK requires the exact command identity verified against the trusted session.
 * Uncertain ACK is terminal UNKNOWN; neither transition reconstructs runCommand. */
export function finishVercelStart(raw: unknown, consumptionId: string,
  acknowledgement: Readonly<{ acknowledged: boolean; commandId?: string }>, atMs: number): VercelStartFence {
  const value = vercelStartSchema.parse(raw), ack = acknowledgementSchema.parse(acknowledgement); instant.parse(atMs);
  if (value.state !== "CONSUMED" || value.consumptionId !== consumptionId) throw Error("VERCEL_START_FINAL_OR_FOREIGN");
  if (atMs < value.changedAtMs || (ack.acknowledged && atMs >= value.expiresAtMs))
    throw Error("VERCEL_START_ACK_EXPIRED");
  return vercelStartSchema.parse({...value,state:ack.acknowledged?"ACKNOWLEDGED":"UNKNOWN",
    revision:2,changedAtMs:atMs,...(ack.commandId===undefined?{}:{commandId:ack.commandId})});
}
