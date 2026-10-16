import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { budgetDispatchId, moneyReservationSchema } from "./budget";
import { dsaAttemptSchema, fixedDsaPolicy, metadataHash, qualifiedDsaFixedPolicyHash } from "./proofs";

const hash=z.string().regex(/^[a-f0-9]{64}$/),instant=z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const bindingSchema=z.object({dispatchId:hash,ownerUid:z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),requestId:z.string().uuid(),
  runtimeRevision:hash,profileHash:hash,registrationDigest:hash,fixedPolicyHash:hash}).strict();
export type RuntimeRecoveryBinding=z.infer<typeof bindingSchema>;
const envelopeSchema=z.object({format:z.literal("feedcode-runtime-recovery-envelope-v1"),binding:bindingSchema,
  primary:z.enum(["AVAILABLE","CONSUMED","LEGACY_BLOCKED"]),recoveryCount:z.number().int().min(0).max(3),
  firstCleanupConsumed:z.boolean(),attemptId:z.string().uuid().optional(),attemptPolicyHash:hash.optional(),
  createdAtMs:instant,leaseUntilMs:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),attentionRaised:z.boolean()}).strict();
export function initialRuntimeRecoveryEnvelope(raw:RuntimeRecoveryBinding,nowMs:number){
  const binding=bindingSchema.parse(raw);instant.parse(nowMs);
  if(binding.dispatchId!==budgetDispatchId(binding))throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
  return envelopeSchema.parse({format:"feedcode-runtime-recovery-envelope-v1",binding,primary:"AVAILABLE",recoveryCount:0,
    firstCleanupConsumed:false,createdAtMs:nowMs,leaseUntilMs:0,attentionRaised:false});
}
export type RuntimeRecoveryGrant={kind:"PRIMARY"|"RECOVERY"|"FIRST_CLEANUP"|"WAIT"|"ATTENTION";notify:boolean};
/** Observation allowance only: never a provider/STOP/financial authorization.
 * Primary envelopes are created atomically with NEW runtime tasks. A retained
 * task missing this record is legacy; it cannot receive another primary grant.
 * Grants burn before secret/SDK work and are never refunded on crash. */
export async function reserveRuntimeRecovery(db:Firestore,raw:RuntimeRecoveryBinding,
  options:Readonly<{primaryEligible:boolean;nowMs:number}>):Promise<RuntimeRecoveryGrant>{
  const binding=bindingSchema.parse(raw),now=instant.parse(options.nowMs);
  if(binding.dispatchId!==budgetDispatchId(binding))throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
  return db.runTransaction(async tx=>{
    const ref=db.doc(`executionRuntimeRecoveryEnvelopes/${binding.dispatchId}`),
      attemptRef=db.doc(`executionAttempts/${binding.dispatchId}`),moneyRef=db.doc(`executionBudgetDispatches/${binding.dispatchId}`),
      cleanupRef=db.doc(`executionVercelCleanups/${binding.dispatchId}`);
    const [stored,attemptDoc,moneyDoc,cleanupDoc]=await Promise.all([tx.get(ref),tx.get(attemptRef),tx.get(moneyRef),tx.get(cleanupRef)]);
    const record=stored.exists?envelopeSchema.parse(stored.data()):{
      ...initialRuntimeRecoveryEnvelope(binding,now),primary:"LEGACY_BLOCKED" as const,recoveryCount:3};
    if(metadataHash(record.binding)!==metadataHash(binding)||now<record.createdAtMs)
      throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
    const attempt=attemptDoc.exists?dsaAttemptSchema.parse(attemptDoc.data()):undefined;
    const attachAttempt=attempt!==undefined&&record.attemptId===undefined;
    if(attempt){
      if(attempt.dispatchId!==binding.dispatchId||attempt.ownerUid!==binding.ownerUid||attempt.requestId!==binding.requestId||
        attempt.policy.vercel?.profileHash!==binding.profileHash||attempt.policy.dsa.registrationDigest!==binding.registrationDigest||
        qualifiedDsaFixedPolicyHash(fixedDsaPolicy(attempt.policy))!==binding.fixedPolicyHash||
        (record.attemptId!==undefined&&record.attemptId!==attempt.attemptId)||
        (record.attemptPolicyHash!==undefined&&record.attemptPolicyHash!==attempt.policyHash))throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
      record.attemptId=attempt.attemptId;record.attemptPolicyHash=attempt.policyHash;
    }else if(record.attemptId!==undefined)throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
    const save=()=>tx.set(ref,envelopeSchema.parse(record));
    if(now<record.leaseUntilMs)return {kind:"WAIT",notify:false};
    if(record.primary==="AVAILABLE"&&options.primaryEligible&&!attempt){
      record.primary="CONSUMED";record.leaseUntilMs=now+120000;save();return {kind:"PRIMARY",notify:false};
    }
    // A scheduled observer arriving before the initial worker cannot burn its
    // grant; no automatic recovery may recreate a missing or unconsumed attempt.
    if(!attempt||attempt.gateState!=="CONSUMED"){
      if(record.primary==="AVAILABLE")return {kind:"WAIT",notify:false};
      const notify=!record.attentionRaised;record.attentionRaised=true;
      if(notify||attachAttempt)save();return {kind:"ATTENTION",notify};
    }
    if(now<attempt.consumedAtMs!+75000)return {kind:"WAIT",notify:false};
    if(record.recoveryCount<3){
      record.recoveryCount++;record.leaseUntilMs=now+60000;save();return {kind:"RECOVERY",notify:false};
    }
    // The independent first-cleanup allowance does not authorize STOP. Existing
    // composition must still validate receipt, capacity and its one-shot fence.
    if(!record.firstCleanupConsumed&&!cleanupDoc.exists&&moneyDoc.exists){
      const money=moneyReservationSchema.parse(moneyDoc.data());
      if(money.dispatchId!==binding.dispatchId||money.ownerUid!==binding.ownerUid||money.requestId!==binding.requestId||
        money.payloadHash!==attempt.policy.payloadHash||money.providerScopeHash!==attempt.policy.vercel!.providerScopeHash||
        money.coordinationOwner!=="atomic-coordinator-v1"||money.amountMicroUsd!==attempt.reservedMicroUsd)
        throw Error("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
      if(money.providerId){record.firstCleanupConsumed=true;record.leaseUntilMs=now+60000;save();return {kind:"FIRST_CLEANUP",notify:false};}
    }
    const notify=!record.attentionRaised;record.attentionRaised=true;
    if(notify||attachAttempt)save();return {kind:"ATTENTION",notify};
  });
}
