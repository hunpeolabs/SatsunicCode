import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { assertAssociation, dsaAttemptSchema, metadataHash, receiptSchema, type DsaDispatchAttempt } from "./proofs";
import { moneyReservationSchema } from "./budget";
import { inputDeliverySchema } from "./input-delivery";
import { vercelStartSchema } from "./vercel-start";
const sha=z.string().regex(/^[a-f0-9]{64}$/),id=z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const indexSchema=z.object({format:z.literal("vercel-receipt-index-v1"),ownerUid:id,requestId:z.string().uuid(),
  dispatchId:sha,attemptId:z.string().uuid(),providerScopeHash:sha,providerId:id,receiptDigest:sha}).strict();
/** Read-only trusted private Firestore association, reauthenticated separately
 * against exact provider IDs through pinned SDK GET(resume=false). Never emits
 * a permit, rewrites history, renews a START/input fence or settles cost. */
export function createVercelRecoveryLoader(db:Firestore){
  return async(raw:DsaDispatchAttempt)=>{
    const expected=dsaAttemptSchema.parse(raw);
    return db.runTransaction(async tx=>{
      const paths=[`executionAttempts/${expected.dispatchId}`,`executionBudgetDispatches/${expected.dispatchId}`,
        `executionVercelReceipts/${expected.dispatchId}`,`executionVercelStarts/${expected.dispatchId}`,`executionInputDeliveries/${expected.dispatchId}`];
      const docs=await Promise.all(paths.map(path=>tx.get(db.doc(path)))),attempt=dsaAttemptSchema.parse(docs[0]!.data()),
        money=moneyReservationSchema.parse(docs[1]!.data()),index=indexSchema.parse(docs[2]!.data());
      if(metadataHash(expected)!==metadataHash(attempt)||!attempt.policy.vercel||attempt.gateState!=="CONSUMED"||
        index.ownerUid!==attempt.ownerUid||index.requestId!==attempt.requestId||index.attemptId!==attempt.attemptId||
        index.dispatchId!==attempt.dispatchId||index.providerScopeHash!==attempt.policy.vercel.providerScopeHash||
        money.providerId!==index.providerId||money.dispatchId!==index.dispatchId||money.ownerUid!==index.ownerUid||
        money.requestId!==index.requestId||money.providerScopeHash!==index.providerScopeHash||money.coordinationOwner!=="atomic-coordinator-v1")
        throw Error("INVALID_DURABLE_VERCEL_ASSOCIATION");
      const retained=(await tx.get(db.doc(`executionProofs/${index.receiptDigest}`))).data();
      const record=z.object({format:z.literal("v1"),coordinationOwner:z.literal("atomic-coordinator-v1"),kind:z.literal("RECEIPT"),data:receiptSchema}).strict().parse(retained),receipt=record.data;
      if(index.receiptDigest!==metadataHash({kind:"RECEIPT",data:receipt})||receipt.providerId!==index.providerId)
        throw Error("INVALID_DURABLE_VERCEL_RECEIPT");
      assertAssociation(receipt,attempt);
      const start=docs[3]!.exists?vercelStartSchema.parse(docs[3]!.data()):undefined,input=docs[4]!.exists?inputDeliverySchema.parse(docs[4]!.data()):undefined;
      if(start&&(start.ownerUid!==attempt.ownerUid||start.requestId!==attempt.requestId||start.attemptId!==attempt.attemptId||
        start.dispatchId!==attempt.dispatchId||start.sessionId!==index.providerId||start.receiptHash!==metadataHash(receipt)||
        start.providerScopeHash!==index.providerScopeHash))throw Error("INVALID_DURABLE_VERCEL_START");
      if(input&&(!start||start.state!=="ACKNOWLEDGED"||input.ownerUid!==attempt.ownerUid||input.requestId!==attempt.requestId||
        input.attemptId!==attempt.attemptId||input.dispatchId!==attempt.dispatchId||input.receiptDigest!==index.receiptDigest||
        input.providerId!==index.providerId||input.providerScopeHash!==index.providerScopeHash||input.policyHash!==attempt.policyHash||
        input.sourceHash!==attempt.policy.binding.sourceHash||input.suiteDigest!==attempt.policy.suiteDigest))
        throw Error("INVALID_DURABLE_VERCEL_INPUT");
      return {receipt,...(start?{start}:{}),...(input?{input}:{})};
    });
  };
}
