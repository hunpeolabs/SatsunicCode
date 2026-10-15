import { randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { budgetDispatchId, moneyReservationSchema } from "./budget";
import { assertAssociation, dsaAttemptSchema, metadataHash, ProofAuthority, type ProofHandle } from "./proofs";
import { planVercelCapacityRelease, vercelCapacityBindingSchema } from "./vercel-capacity";
import { vercelCleanupFenceSchema, type VercelCleanupFence, type VerifiedVercelCleanup } from "./vercel-sdk-session";
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const cleanupEvidenceSchema = z.object({ dispatchId: sha, attemptId: z.string().uuid(), providerScopeHash: sha,
  sessionId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), receiptHash: sha, evidenceHash: sha,
  verifiedAtMs: z.number().int().positive() }).strict();
const bindingSchema = vercelCapacityBindingSchema.extend({ slot: z.union([z.literal(0), z.literal(1)]),
  generation: z.number().int().positive() });
const recordSchema = vercelCleanupFenceSchema.extend({ state: z.enum(["CONSUMED","ACKNOWLEDGED","UNKNOWN"]),
  ownerUid: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), requestId: z.string().uuid(),
  cleanupEvidenceHash: sha.optional() }).strict();

/** Separate durable cleanup lane. Read-only recovery never calls this store.
 * Capacity release uses the captured genuine driver proof, never a caller hash.
 * Stopping a VM does not settle any money or discard unresolved billing. */
export function createVercelCleanupStore(db: Firestore, proofs: ProofAuthority,
  authenticateCleanup: (proof: VerifiedVercelCleanup) => unknown, clock: () => number = Date.now) {
  const verify = authenticateCleanup.bind(undefined);
  const now = () => { const at = clock(); if (!Number.isSafeInteger(at) || at <= 0) throw Error("INVALID_TIME"); return at; };
  return Object.freeze({
    async observe(ownerUid:string,requestId:string){
      const dispatchId=budgetDispatchId({ownerUid,requestId}),doc=await db.doc(`executionVercelCleanups/${dispatchId}`).get();
      if(!doc.exists)return undefined;
      const record=recordSchema.parse(doc.data());
      if(record.ownerUid!==ownerUid||record.requestId!==requestId||record.dispatchId!==dispatchId)throw Error("FOREIGN_VERCEL_CLEANUP_FENCE");
      return record;
    },
    async consume(ownerUid: string, requestId: string, receiptHandle: ProofHandle): Promise<VercelCleanupFence> {
      const receipt = proofs.read(receiptHandle);
      if (receipt.kind !== "RECEIPT") throw Error("RECEIPT_REQUIRED");
      const dispatchId = budgetDispatchId({ownerUid,requestId}), consumptionId = randomUUID();
      return db.runTransaction(async tx => {
        const refs = [db.doc(`executionAttempts/${dispatchId}`), db.doc(`executionBudgetDispatches/${dispatchId}`),
          db.doc(`executionVercelCleanups/${dispatchId}`), db.doc(`executionVercelCapacityBindings/${dispatchId}`)];
        const docs = await Promise.all(refs.map(ref=>tx.get(ref)));
        const a = dsaAttemptSchema.parse(docs[0]!.data()), money = moneyReservationSchema.parse(docs[1]!.data()),
          binding = bindingSchema.parse(docs[3]!.data());
        assertAssociation(receipt.data,a);
        if (!a.policy.vercel || a.ownerUid !== ownerUid || a.requestId !== requestId || a.dispatchId !== dispatchId ||
          a.gateState !== "CONSUMED" || money.providerId !== receipt.data.providerId || money.dispatchId !== dispatchId ||
          money.ownerUid !== ownerUid || money.requestId !== requestId || money.providerScopeHash !== a.policy.vercel.providerScopeHash ||
          money.payloadHash !== a.policy.payloadHash || money.amountMicroUsd !== a.reservedMicroUsd ||
          money.coordinationOwner !== "atomic-coordinator-v1" ||
          binding.attemptId !== a.attemptId || binding.policyHash !== a.policyHash || binding.providerScopeHash !== a.policy.vercel.providerScopeHash)
          throw Error("INVALID_VERCEL_CLEANUP_BINDING");
        if (docs[2]!.exists) throw Error("VERCEL_CLEANUP_ALREADY_CONSUMED");
        const at = now(), fence = vercelCleanupFenceSchema.parse({ format:"vercel-cleanup-fence-v1",dispatchId,
          attemptId:a.attemptId,providerScopeHash:binding.providerScopeHash,receiptHash:metadataHash(receipt.data),
          sessionId:receipt.data.providerId,consumptionId,state:"CONSUMED",consumedAtMs:at,expiresAtMs:at+15000 });
        tx.create(refs[2]!,recordSchema.parse({...fence,ownerUid,requestId})); return fence;
      });
    },
    async record(proof: VerifiedVercelCleanup, consumptionId: string) {
      const evidence = cleanupEvidenceSchema.parse(verify(proof)), evidenceHash = metadataHash(evidence);
      return db.runTransaction(async tx => {
        const cleanupRef = db.doc(`executionVercelCleanups/${evidence.dispatchId}`),
          bindingRef = db.doc(`executionVercelCapacityBindings/${evidence.dispatchId}`);
        const [cleanupDoc,bindingDoc] = await Promise.all([tx.get(cleanupRef),tx.get(bindingRef)]);
        const record = recordSchema.parse(cleanupDoc.data()), binding = bindingSchema.parse(bindingDoc.data());
        const slotRef = db.doc(`executionGlobalSlots/${binding.providerScopeHash}--${binding.slot}`), slot = await tx.get(slotRef), at = now();
        if (record.consumptionId !== consumptionId || record.attemptId !== evidence.attemptId || record.sessionId !== evidence.sessionId ||
          record.receiptHash !== evidence.receiptHash || record.providerScopeHash !== evidence.providerScopeHash ||
          binding.attemptId !== evidence.attemptId || binding.dispatchId !== evidence.dispatchId ||
          binding.ownerUid !== record.ownerUid || binding.requestId !== record.requestId ||
          at < evidence.verifiedAtMs || evidence.verifiedAtMs < record.consumedAtMs)
          throw Error("FOREIGN_VERCEL_CLEANUP_PROOF");
        if (record.state === "ACKNOWLEDGED") {
          if (record.cleanupEvidenceHash !== evidenceHash) throw Error("CONFLICTING_VERCEL_CLEANUP_PROOF");
          return {status:"REPLAY" as const};
        }
        const released = planVercelCapacityRelease(slot.data(), vercelCapacityBindingSchema.parse({
          providerScopeHash:binding.providerScopeHash,dispatchId:binding.dispatchId,attemptId:binding.attemptId,
          ownerUid:binding.ownerUid,requestId:binding.requestId,policyHash:binding.policyHash }),binding.generation,evidenceHash,at);
        tx.set(slotRef,released.slot); tx.set(cleanupRef,{...record,state:"ACKNOWLEDGED",cleanupEvidenceHash:evidenceHash});
        tx.set(db.doc(`executionVercelCleanupProofs/${evidenceHash}`),evidence);
        return {status:"RELEASED" as const};
      });
    },
    async markUnknown(dispatchId:string,consumptionId:string) {
      sha.parse(dispatchId);z.string().uuid().parse(consumptionId);
      await db.runTransaction(async tx=>{
        const ref=db.doc(`executionVercelCleanups/${dispatchId}`),record=recordSchema.parse((await tx.get(ref)).data());
        if(record.consumptionId!==consumptionId)throw Error("FOREIGN_VERCEL_CLEANUP_FENCE");
        if(record.state==="CONSUMED")tx.set(ref,{...record,state:"UNKNOWN"});
      });
    },
  });
}
