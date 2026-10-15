import { z } from "zod/v3";
/** Private sidecar only. Creation requires coordinator-owned receipt/payload validation.
 * These pure state transitions grant no provider I/O authority by themselves. */
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.number().int().positive().max(8_640_000_000_000_000);
export const inputDeliverySchema = z.object({
  format: z.literal("feedcode-input-delivery-v1"),
  ownerUid: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), requestId: z.string().uuid(),
  attemptId: z.string().uuid(), dispatchId: sha,
  providerId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), providerScopeHash:sha.optional(), imageId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  policyHash: sha, sourceHash: sha, suiteDigest: sha, inputDigest: sha, receiptDigest: sha,
  state: z.enum(["PREPARED", "CONSUMED", "ACKNOWLEDGED", "UNKNOWN"]),
  revision: z.number().int().min(0).max(2), preparedAtMs: instant, expiresAtMs: instant,
  changedAtMs: instant, consumptionId: z.string().uuid().optional(),
}).strict().superRefine((v, ctx) => {
  if ((v.providerScopeHash===undefined&&!/^sb-[a-zA-Z0-9_-]{8,100}$/.test(v.providerId)) || v.expiresAtMs <= v.preparedAtMs || v.expiresAtMs - v.preparedAtMs > 15000 ||
      v.changedAtMs < v.preparedAtMs ||
      (v.state === "PREPARED" ? v.revision !== 0 || v.consumptionId !== undefined || v.changedAtMs !== v.preparedAtMs :
        v.consumptionId === undefined || v.revision !== (v.state === "CONSUMED" ? 1 : 2)))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_INPUT_DELIVERY_STATE" });
});
export type InputDelivery = z.infer<typeof inputDeliverySchema>;
/** Must be persisted atomically before the first write or EOF; retries only observe this state. */
export function consumeInputDelivery(raw: unknown, consumptionId: string, now: number): InputDelivery {
  const record = inputDeliverySchema.parse(raw);
  instant.parse(now); z.string().uuid().parse(consumptionId);
  if (record.state !== "PREPARED") throw Error("INPUT_DELIVERY_ALREADY_CONSUMED");
  if (now < record.changedAtMs || now >= record.expiresAtMs) throw Error("INPUT_DELIVERY_EXPIRED");
  return inputDeliverySchema.parse({ ...record, state: "CONSUMED", revision: 1, consumptionId, changedAtMs: now });
}
/** No retry/release transition exists. Missing write or EOF acknowledgement retains UNKNOWN. */
export function finishInputDelivery(raw: unknown, consumptionId: string,
  acknowledged: boolean, now: number): InputDelivery {
  const record = inputDeliverySchema.parse(raw); instant.parse(now);
  if (record.consumptionId !== consumptionId || now < record.changedAtMs) throw Error("INPUT_DELIVERY_OWNER_MISMATCH");
  const state = acknowledged ? "ACKNOWLEDGED" : "UNKNOWN";
  if (record.state === state) return record;
  if (record.state !== "CONSUMED") throw Error("INPUT_DELIVERY_FINAL");
  return inputDeliverySchema.parse({ ...record, state, revision: 2, changedAtMs: now });
}
