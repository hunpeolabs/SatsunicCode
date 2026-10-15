import { z } from "zod/v3";
import type { Firestore } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
import { admitBudget, currentBudgetAuthority, budgetMonthSchema, requireBudgetProviderScope } from "./budget";
import { requirePaidAdmission, metadataHash } from "./proofs";
import { vercelProviderScopeHash, vercelTargetSchema, type VercelTarget } from "./vercel-identity";
import { planVercelCapacityAcquire,planVercelCapacityRelease,vercelCapacityBindingSchema } from "./vercel-capacity";
const sha=z.string().regex(/^[a-f0-9]{64}$/),money=z.number().int().min(0).max(100000000),instant=z.number().int().positive();
export const qualificationBudgetMonthSchema=z.object({format:z.literal("vercel-qualification-budget-v1"),
  month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),providerScopeHash:sha,heldMicroUsd:money,
  spentMicroUsd:money,revision:z.number().int().nonnegative(),initializationEvidenceHash:sha}).strict();
const reservationSchema=z.object({format:z.literal("vercel-qualification-hold-v1"),id:z.string().uuid(),
  providerScopeHash:sha,month:z.string(),amountMicroUsd:money.positive(),purposeHash:sha,
  authorityRevision:sha,state:z.enum(["RESERVED","CONSUMED","UNKNOWN"]),createdAtMs:instant,
  consumptionId:z.string().uuid().optional()}).strict();
const costBoundSchema=z.object({format:z.literal("vercel-qualification-cost-bound-v1"),purposeHash:sha,providerScopeHash:sha,
  grossUpperBoundMicroUsd:money.positive().max(10000000),currency:z.literal("USD"),
  coverage:z.literal("REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES"),evidenceHash:sha,
  verifiedAtMs:instant,expiresAtMs:instant}).strict();
function costBound(raw:unknown,purposeHash:string,scope:string,amount:number,at:number){
  const b=costBoundSchema.parse(raw);
  if(b.purposeHash!==purposeHash||b.providerScopeHash!==scope||amount<b.grossUpperBoundMicroUsd||b.verifiedAtMs>at||b.expiresAtMs<=at||
    b.expiresAtMs<=b.verifiedAtMs||b.expiresAtMs-b.verifiedAtMs>7200000)throw Error("QUALIFICATION_COST_BOUND_UNAVAILABLE");
  return b;
}
declare const permitBrand:unique symbol;
export type QualificationPermit=Readonly<{[permitBrand]:true}>;
const permits=new WeakMap<object,{issuer:object;hold:z.infer<typeof reservationSchema>;used:boolean}>();
const budgets=new WeakSet<object>();
export function isVercelQualificationBudget(value:unknown):value is ReturnType<typeof createVercelQualificationBudget>{
  return value!==null&&typeof value==="object"&&budgets.has(value);
}

/** Both limits apply to one new hold. Plan/registry/legacy exposure stays in
 * combined authority; consumed or unknown qualification jobs keep full holds. */
export function admitVercelQualification(rawMonth:unknown,rawAuthority:unknown,rawQualification:unknown,
  amountMicroUsd:number,atMs:number,rawTarget:VercelTarget){
  const target=vercelTargetSchema.parse(rawTarget),scope=vercelProviderScopeHash(target),authority=currentBudgetAuthority(rawAuthority,atMs),
    qualification=qualificationBudgetMonthSchema.parse(rawQualification);
  requireBudgetProviderScope(authority,scope);
  const subcap=authority.combined!.qualificationLimitMicroUsd,total=qualification.heldMicroUsd+qualification.spentMicroUsd+amountMicroUsd;
  if(qualification.month!==authority.billingMonth||qualification.providerScopeHash!==scope||!Number.isSafeInteger(total)||total>subcap)
    throw Error("QUALIFICATION_BUDGET_EXCEEDED");
  const month=admitBudget(rawMonth,authority,amountMicroUsd,atMs);
  return {month,qualification:qualificationBudgetMonthSchema.parse({...qualification,
    heldMicroUsd:qualification.heldMicroUsd+amountMicroUsd,revision:qualification.revision+1})};
}

/** Internal operator qualification lane, never a public callable. Initialization
 * requires reviewed evidence; missing ledgers are not silently seeded as zero.
 * No estimate-based final settlement or expiry-based refund is provided. */
export function createVercelQualificationBudget(db:Firestore,rawTarget:VercelTarget,clock:()=>number=Date.now,expectedAuthorityRevision?:string){
  if(expectedAuthorityRevision!==undefined)sha.parse(expectedAuthorityRevision);
  const target=vercelTargetSchema.parse(rawTarget),scope=vercelProviderScopeHash(target);
  const issuer=Object.freeze({});
  const api=Object.freeze({
    async reserve(id:string,purposeHash:string,amountMicroUsd:number){
      z.string().uuid().parse(id);sha.parse(purposeHash);money.positive().max(10000000).parse(amountMicroUsd);
      return db.runTransaction(async tx=>{
        const at=clock();instant.parse(at);const month=new Date(at).toISOString().slice(0,7),
          holdRef=db.doc(`executionQualificationReservations/${id}`),monthRef=db.doc(`executionBudgetMonths/${month}`),
          qualificationRef=db.doc(`executionQualificationBudgetMonths/${month}`);
        const paths=["executionBudgetAuthority/runner-main",`executionBudgetMonths/${month}`,"executionAdmissionControl/runner-main",
          "executionLiabilities/runner-main","executionLiabilityAuthority/runner-main",`executionQualificationBudgetMonths/${month}`,
          `executionQualificationCostBounds/${purposeHash}`];
        const [previous,...docs]=await Promise.all([tx.get(holdRef),...paths.map(path=>tx.get(db.doc(path)))]);
        if(previous.exists){const hold=reservationSchema.parse(previous.data());
          if(hold.providerScopeHash!==scope||hold.purposeHash!==purposeHash||hold.amountMicroUsd!==amountMicroUsd||hold.month!==month)
            throw Error("CONFLICTING_QUALIFICATION_HOLD");return hold;}
        const raw={authority:docs[0]!.data(),month:docs[1]!.data(),admission:docs[2]!.data(),liabilities:docs[3]!.data(),liabilityAuthority:docs[4]!.data()},
          control=requirePaidAdmission(raw,at);
        if(expectedAuthorityRevision!==undefined&&control.authority.revision!==expectedAuthorityRevision)throw Error("QUALIFICATION_AUTHORITY_CHANGED");
        costBound(docs[6]!.data(),purposeHash,scope,amountMicroUsd,at);
        const next=admitVercelQualification(control.month,control.authority,docs[5]!.data(),amountMicroUsd,at,target),
          hold=reservationSchema.parse({format:"vercel-qualification-hold-v1",id,providerScopeHash:scope,month,amountMicroUsd,
            purposeHash,authorityRevision:control.authority.revision,state:"RESERVED",createdAtMs:at});
        tx.create(holdRef,hold);tx.set(monthRef,next.month);tx.set(qualificationRef,next.qualification);return hold;
      });
    },
    async consume(id:string){
      z.string().uuid().parse(id);const consumptionId=randomUUID();
      return db.runTransaction(async tx=>{
        const ref=db.doc(`executionQualificationReservations/${id}`),hold=reservationSchema.parse((await tx.get(ref)).data()),at=clock();
        instant.parse(at);if(hold.state!=="RESERVED"||hold.providerScopeHash!==scope||at<hold.createdAtMs)throw Error("QUALIFICATION_HOLD_ALREADY_CONSUMED");
        const docs=await Promise.all(["executionBudgetAuthority/runner-main",`executionBudgetMonths/${hold.month}`,
          "executionAdmissionControl/runner-main","executionLiabilities/runner-main","executionLiabilityAuthority/runner-main",
          `executionQualificationBudgetMonths/${hold.month}`,`executionQualificationCostBounds/${hold.purposeHash}`].map(path=>tx.get(db.doc(path))));
        const control=requirePaidAdmission({authority:docs[0]!.data(),month:docs[1]!.data(),admission:docs[2]!.data(),
          liabilities:docs[3]!.data(),liabilityAuthority:docs[4]!.data()},at),authority=control.authority,month=budgetMonthSchema.parse(control.month),
          qualification=qualificationBudgetMonthSchema.parse(docs[5]!.data());
        requireBudgetProviderScope(authority,scope);
        costBound(docs[6]!.data(),hold.purposeHash,scope,hold.amountMicroUsd,at);
        if(authority.revision!==hold.authorityRevision||(expectedAuthorityRevision!==undefined&&authority.revision!==expectedAuthorityRevision)||
          authority.billingMonth!==hold.month||month.heldMicroUsd<hold.amountMicroUsd||
          qualification.providerScopeHash!==scope||qualification.month!==hold.month||qualification.heldMicroUsd<hold.amountMicroUsd||
          qualification.heldMicroUsd+qualification.spentMicroUsd>authority.combined!.qualificationLimitMicroUsd)
          throw Error("QUALIFICATION_AUTHORITY_CHANGED");
        const dispatchId=metadataHash({kind:"qualification",id}),binding=vercelCapacityBindingSchema.parse({providerScopeHash:scope,dispatchId,
          attemptId:consumptionId,requestId:id,ownerUid:"qualification-operator",policyHash:hold.purposeHash}),
          slotRefs=[0,1].map(slot=>db.doc(`executionGlobalSlots/${scope}--${slot}`)),slots=await Promise.all(slotRefs.map(ref=>tx.get(ref))),
          capacity=planVercelCapacityAcquire(slots.map(doc=>doc.exists?doc.data():undefined),binding,at);
        if(capacity.kind!=="ACQUIRED")throw Error("VERCEL_GLOBAL_CAPACITY_FULL");
        const next=reservationSchema.parse({...hold,state:"CONSUMED",consumptionId});tx.set(ref,next);
        tx.set(slotRefs[capacity.slot.slot]!,capacity.slot);
        tx.create(db.doc(`executionQualificationCapacity/${id}`),{...binding,slot:capacity.slot.slot,generation:capacity.slot.generation});
        return next;
      }).then(hold=>{
        const permit=Object.freeze(Object.create(null)) as QualificationPermit;permits.set(permit,{issuer,hold,used:false});
        return Object.freeze({hold,identityHash:metadataHash(hold),permit});
      });
    },
    take(permit:QualificationPermit){
      const value=permits.get(permit);if(!value||value.issuer!==issuer||value.used)throw Error("QUALIFICATION_PERMIT_UNAVAILABLE");
      value.used=true;return Object.freeze({...value.hold,dispatchId:metadataHash({kind:"qualification",id:value.hold.id})});
    },
    async consumePhase(permit:QualificationPermit,phase:"START"|"INPUT"|"STOP",payload:unknown){
      z.enum(["START","INPUT","STOP"]).parse(phase);
      const selected=phase==="START"?z.object({sessionId:z.string(),commandBodyHash:sha}).strict().parse(payload):
        phase==="INPUT"?z.object({sessionId:z.string(),commandId:z.string(),inputDigest:sha}).strict().parse(payload):
          z.object({sessionId:z.string()}).strict().parse(payload);
      const value=permits.get(permit);if(!value||value.issuer!==issuer||!value.used)throw Error("QUALIFICATION_PERMIT_UNAVAILABLE");
      const phaseNonce=randomUUID(),payloadHash=metadataHash(payload);
      return db.runTransaction(async tx=>{
        const hold=reservationSchema.parse((await tx.get(db.doc(`executionQualificationReservations/${value.hold.id}`))).data()),
          ref=db.doc(`executionQualificationPhases/${value.hold.id}--${phase}`),previous=await tx.get(ref);
        if(hold.state!=="CONSUMED"||hold.consumptionId!==value.hold.consumptionId||hold.providerScopeHash!==scope||previous.exists)
          throw Error("QUALIFICATION_PHASE_ALREADY_CONSUMED");
        const session=(await tx.get(db.doc(`executionQualificationSessions/${hold.id}`))).data();
        if(session?.sessionId!==selected.sessionId)throw Error("FOREIGN_QUALIFICATION_SESSION");
        if(phase!=="STOP"){
          const docs=await Promise.all(["executionBudgetAuthority/runner-main",`executionBudgetMonths/${hold.month}`,
            "executionAdmissionControl/runner-main","executionLiabilities/runner-main","executionLiabilityAuthority/runner-main"]
            .map(path=>tx.get(db.doc(path))));
          const current=requirePaidAdmission({authority:docs[0]!.data(),month:docs[1]!.data(),admission:docs[2]!.data(),
            liabilities:docs[3]!.data(),liabilityAuthority:docs[4]!.data()},clock());
          requireBudgetProviderScope(current.authority,scope);
          if(current.authority.revision!==hold.authorityRevision||current.month.heldMicroUsd<hold.amountMicroUsd)
            throw Error("QUALIFICATION_AUTHORITY_CHANGED");
        }
        // Only server-owned phase payload hashes are persisted; no source/token.
        const record={format:"vercel-qualification-phase-v1",id:hold.id,phase,consumptionId:hold.consumptionId,
          phaseNonce,payloadHash,consumedAtMs:clock(),state:"CONSUMED"};instant.parse(record.consumedAtMs);
        if(phase==="INPUT"){
          const started=(await tx.get(db.doc(`executionQualificationPhases/${hold.id}--START`))).data();
          if(started?.state!=="ACKNOWLEDGED")throw Error("QUALIFICATION_START_NOT_ACKNOWLEDGED");
        }
        tx.create(ref,record);return record;
      });
    },
    async acknowledgePhase(permit:QualificationPermit,phase:"START"|"INPUT"|"STOP",phaseNonce:string,acknowledged:boolean){
      z.enum(["START","INPUT","STOP"]).parse(phase);
      const value=permits.get(permit);if(!value||value.issuer!==issuer||!value.used)throw Error("QUALIFICATION_PERMIT_UNAVAILABLE");
      z.string().uuid().parse(phaseNonce);z.boolean().parse(acknowledged);
      await db.runTransaction(async tx=>{
        const ref=db.doc(`executionQualificationPhases/${value.hold.id}--${phase}`),record=(await tx.get(ref)).data();
        if(record?.phaseNonce!==phaseNonce||record?.consumptionId!==value.hold.consumptionId||record?.state!=="CONSUMED")throw Error("FOREIGN_QUALIFICATION_PHASE");
        tx.set(ref,{...record,state:acknowledged?"ACKNOWLEDGED":"UNKNOWN"});
      });
    },
    async recordSession(permit:QualificationPermit,metadata:Readonly<{sessionId:string;sandboxName:string;profileHash:string;receiptHash:string}>){
      const value=permits.get(permit);if(!value||value.issuer!==issuer||!value.used)throw Error("QUALIFICATION_PERMIT_UNAVAILABLE");
      const record=z.object({sessionId:z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),sandboxName:z.string().max(63),profileHash:sha,receiptHash:sha}).strict().parse(metadata);
      await db.runTransaction(async tx=>{
        const ref=db.doc(`executionQualificationSessions/${value.hold.id}`),existing=await tx.get(ref);
        if(existing.exists){if(metadataHash(existing.data())!==metadataHash(record))throw Error("CONFLICTING_QUALIFICATION_SESSION");return;}
        tx.create(ref,record);
      });
    },
    async releaseCapacity(permit:QualificationPermit,authenticateStopped:()=>Readonly<{sessionId:string;evidenceHash:string}>){
      const value=permits.get(permit);if(!value||value.issuer!==issuer||!value.used)throw Error("QUALIFICATION_PERMIT_UNAVAILABLE");
      const evidence=authenticateStopped();sha.parse(evidence.evidenceHash);
      return db.runTransaction(async tx=>{
        const session=(await tx.get(db.doc(`executionQualificationSessions/${value.hold.id}`))).data(),
          stop=(await tx.get(db.doc(`executionQualificationPhases/${value.hold.id}--STOP`))).data(),
          capacity=vercelCapacityBindingSchema.extend({slot:z.union([z.literal(0),z.literal(1)]),generation:z.number().int().positive()})
            .parse((await tx.get(db.doc(`executionQualificationCapacity/${value.hold.id}`))).data());
        if(session?.sessionId!==evidence.sessionId||stop?.state!=="ACKNOWLEDGED"||stop?.consumptionId!==value.hold.consumptionId)
          throw Error("QUALIFICATION_CLEANUP_NOT_VERIFIED");
        const ref=db.doc(`executionGlobalSlots/${scope}--${capacity.slot}`),doc=await tx.get(ref),
          binding={providerScopeHash:capacity.providerScopeHash,dispatchId:capacity.dispatchId,attemptId:capacity.attemptId,
            requestId:capacity.requestId,ownerUid:capacity.ownerUid,policyHash:capacity.policyHash};
        if(capacity.providerScopeHash!==scope||capacity.requestId!==value.hold.id||capacity.attemptId!==value.hold.consumptionId||capacity.policyHash!==value.hold.purposeHash)
          throw Error("FOREIGN_QUALIFICATION_CAPACITY");
        const released=planVercelCapacityRelease(doc.data(),binding,capacity.generation,evidence.evidenceHash,clock());
        tx.set(ref,released.slot);return {status:"RELEASED" as const,money:"RESERVED_UNTIL_AUTHORITATIVE_FINAL_COST" as const};
      });
    },
  });
  budgets.add(api);return api;
}
