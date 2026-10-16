import { z } from "zod/v3";
import type { Firestore } from "firebase-admin/firestore";
import { isPinnedVercelSdk,type PinnedVercelSdk } from "./vercel-sdk";
import { vercelRunnerProfileSchema,vercelRunnerProfileHash,vercelProviderScopeHash,matchesPinnedVercelImage,vercelProviderMemoryMb,type VercelRunnerProfile } from "./vercel-identity";
import { createVercelPinnedFetch } from "./vercel-transport";
import { metadataHash } from "./proofs";
import {qualificationFixturePurpose,resolveQualificationFixture} from './vercel-qualification-fixtures';
import { qualificationSmokePurpose,type QualificationSmokeCase } from "./vercel-qualification-entry";
import { vercelCapacityBindingSchema,planVercelCapacityRelease } from "./vercel-capacity";
export {loadPinnedVercelSdk} from "./vercel-sdk";
const sha=z.string().regex(/^[a-f0-9]{64}$/),id=z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),instant=z.number().int().positive(),
  holdSchema=z.object({format:z.literal("vercel-qualification-hold-v1"),id:z.string().uuid(),providerScopeHash:sha,
    month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),amountMicroUsd:z.number().int().positive().max(100000000),purposeHash:sha,
    authorityRevision:sha,state:z.enum(["RESERVED","CONSUMED","UNKNOWN"]),createdAtMs:instant,consumptionId:z.string().uuid().optional()}).strict(),
  capacitySchema=vercelCapacityBindingSchema.extend({slot:z.union([z.literal(0),z.literal(1)]),generation:z.number().int().positive()}),
  sessionSchema=z.object({sessionId:id,sandboxName:z.string().max(63),profileHash:sha,receiptHash:sha}).strict(),
  cases=z.enum(["json-python","json-javascript","json-typescript","json-java","native-javascript","native-typescript"]);
const observedSchema=z.object({resumed:z.boolean().optional(),sandbox:z.object({name:z.string(),image:z.string(),persistent:z.literal(false),
  currentSessionId:id,status:z.literal("stopped")}).passthrough(),session:z.object({id,status:z.literal("stopped"),vcpus:z.union([z.literal(1),z.literal(2),z.literal(4)]),
    memory:z.union([z.literal(2048),z.literal(4096),z.literal(8192)]),timeout:z.literal(60000),region:z.string(),createdAt:instant,startedAt:instant,stoppedAt:instant,
    projectId:z.string().nullish(),sourceSandboxName:z.string().nullish(),networkPolicy:z.object({mode:z.literal("deny-all")}).passthrough()}).passthrough()}).passthrough();
type ProofData=Readonly<{reservationId:string;consumptionId:string;providerScopeHash:string;purposeHash:string;profileHash:string;
  sessionId:string;sandboxName:string;evidenceHash:string;providerObservationHash:string;verifiedAtMs:number;
  providerCreatedAtMs:number;providerStartedAtMs:number;providerStoppedAtMs:number}>;
const proofs=new WeakMap<object,ProofData>();

/** Existing consumed qualification only. One exact read with resume=false,
 * then an atomic capacity-only release. No CREATE/START/input/STOP authority,
 * financial settlement, refund, fabricated receipt or QUALIFIED state. */
export async function recoverStoppedVercelQualificationCapacity(options:Readonly<{db:Firestore;sdk:PinnedVercelSdk;
  profile:VercelRunnerProfile;token:string;network:typeof globalThis.fetch;reservationId:string;
  expectedSessionId:string;expectedReservationHash:string;expectedCapacityHash:string;clock?:()=>number} &
  ({case:QualificationSmokeCase;fixture?:never}|{case?:never;fixture:Readonly<{id:string;version:number;expectedFixtureHash:string;sourceSealHash:string}>})>){
  if(!isPinnedVercelSdk(options.sdk)||!options.token||options.token.split('.').length===3)throw Error("QUALIFICATION_RECOVERY_AUTHORITY_UNAVAILABLE");
  const clock=options.clock??Date.now,profile=vercelRunnerProfileSchema.parse(options.profile),reservationId=z.string().uuid().parse(options.reservationId),
    sessionId=id.parse(options.expectedSessionId),scope=vercelProviderScopeHash(profile.target),profileHash=vercelRunnerProfileHash(profile);
  let purposeHash:string;
  if(options.fixture){
    if(options.case!==undefined)throw Error('QUALIFICATION_RECOVERY_BINDING_MISMATCH');
    const f=resolveQualificationFixture(options.fixture.id,options.fixture.version);
    if(f.fixtureHash!==options.fixture.expectedFixtureHash)throw Error('QUALIFICATION_RECOVERY_BINDING_MISMATCH');
    purposeHash=qualificationFixturePurpose(profile,f.id,f.version,options.sdk.sourcePinHash,options.fixture.sourceSealHash);
  }else purposeHash=qualificationSmokePurpose(profile,cases.parse(options.case),options.sdk.sourcePinHash);
  const
    dispatchId=metadataHash({kind:"qualification",id:reservationId}),name=`dsa-${dispatchId.slice(0,59)}`;
  sha.parse(options.expectedReservationHash);sha.parse(options.expectedCapacityHash);
  const holdRef=options.db.doc(`executionQualificationReservations/${reservationId}`),capacityRef=options.db.doc(`executionQualificationCapacity/${reservationId}`),
    sessionRef=options.db.doc(`executionQualificationSessions/${reservationId}`),recoveryRef=options.db.doc(`executionQualificationCapacityRecoveries/${reservationId}`);
  const bind=(rawHold:unknown,rawCapacity:unknown)=>{
    const hold=holdSchema.parse(rawHold),capacity=capacitySchema.parse(rawCapacity);
    if(metadataHash(hold)!==options.expectedReservationHash||metadataHash(capacity)!==options.expectedCapacityHash||
      !["CONSUMED","UNKNOWN"].includes(hold.state)||!hold.consumptionId||hold.id!==reservationId||hold.providerScopeHash!==scope||
      hold.purposeHash!==purposeHash||capacity.providerScopeHash!==scope||capacity.dispatchId!==dispatchId||
      capacity.attemptId!==hold.consumptionId||capacity.requestId!==reservationId||capacity.ownerUid!=="qualification-operator"||
      capacity.policyHash!==purposeHash)throw Error("QUALIFICATION_RECOVERY_BINDING_MISMATCH");
    return {hold,capacity};
  };
  const initial=await Promise.all([holdRef.get(),capacityRef.get()]);bind(initial[0]!.data(),initial[1]!.data());
  const lookup=`https://vercel.com/api/v2/sandboxes/${name}?teamId=${profile.target.teamId}&projectId=${profile.target.projectId}&resume=false`,
    deadline=clock()+15000,route=createVercelPinnedFetch({teamId:profile.target.teamId,projectId:profile.target.projectId,
      mode:"READ_ONLY",deadlineMs:deadline,maxResponseBytes:1048576,requests:[{operation:"READ",url:lookup}]},options.network,clock);
  let observed:unknown;
  try{
    const box=await options.sdk.get({teamId:profile.target.teamId,projectId:profile.target.projectId,token:options.token,name,resume:false,
      fetch:async(input:Parameters<typeof globalThis.fetch>[0],init?:Parameters<typeof globalThis.fetch>[1])=>{const response=await route.fetch(input,init);
        if(response.ok&&response.headers.get('content-type')?.includes('application/json'))observed=await response.clone().json();return response;}}) as {currentSession():{sessionId:string}};
    const row=observedSchema.parse(observed),verifiedAtMs=clock(),reported=box.currentSession();instant.parse(verifiedAtMs);
    if(verifiedAtMs>=deadline||row.resumed===true||row.sandbox.name!==name||row.sandbox.currentSessionId!==sessionId||
      row.session.id!==sessionId||reported.sessionId!==sessionId||row.session.region!==profile.region||
      row.session.vcpus!==profile.vcpus||row.session.memory!==vercelProviderMemoryMb(profile)||
      !matchesPinnedVercelImage(profile.imageReference,row.sandbox.image)||
      (row.session.projectId!=null&&row.session.projectId!==profile.target.projectId)||
      (row.session.sourceSandboxName!=null&&row.session.sourceSandboxName!==name)||
      row.session.stoppedAt<row.session.startedAt||row.session.startedAt<row.session.createdAt||row.session.stoppedAt>verifiedAtMs)
      throw Error("QUALIFICATION_STOPPED_READ_NOT_VERIFIED");
    const observationHash=metadataHash(row),proof=Object.freeze(Object.create(null)),
      evidenceHash=metadataHash({format:"vercel-qualification-stopped-read-v1",reservationId,scope,purposeHash,profileHash,sessionId,name,
        imageDigest:profile.imageDigest,createdAtMs:row.session.createdAt,startedAtMs:row.session.startedAt,stoppedAtMs:row.session.stoppedAt});
    proofs.set(proof,{reservationId,consumptionId:bind(initial[0]!.data(),initial[1]!.data()).hold.consumptionId!,providerScopeHash:scope,
      purposeHash,profileHash,sessionId,sandboxName:name,evidenceHash,providerObservationHash:observationHash,verifiedAtMs,
      providerCreatedAtMs:row.session.createdAt,providerStartedAtMs:row.session.startedAt,providerStoppedAtMs:row.session.stoppedAt});
    return await releaseCapacityOnly(options.db,proof,bind,{holdRef,capacityRef,sessionRef,recoveryRef},clock);
  }finally{route.close();}
}
async function releaseCapacityOnly(db:Firestore,proof:object,bind:(h:unknown,c:unknown)=>{
  hold:z.infer<typeof holdSchema>;capacity:z.infer<typeof capacitySchema>},refs:Readonly<{
    holdRef:ReturnType<Firestore["doc"]>;capacityRef:ReturnType<Firestore["doc"]>;sessionRef:ReturnType<Firestore["doc"]>;recoveryRef:ReturnType<Firestore["doc"]>;}>,clock:()=>number){
  const evidence=proofs.get(proof);if(!evidence)throw Error("QUALIFICATION_STOPPED_PROOF_REQUIRED");proofs.delete(proof);
  return db.runTransaction(async tx=>{
    const at=clock();if(at<evidence.verifiedAtMs||at>=evidence.verifiedAtMs+15000)throw Error("QUALIFICATION_STOPPED_PROOF_STALE");
    const [h,c,s,previous]=await Promise.all([tx.get(refs.holdRef),tx.get(refs.capacityRef),tx.get(refs.sessionRef),tx.get(refs.recoveryRef)]),
      {hold,capacity}=bind(h.data(),c.data());
    if(hold.consumptionId!==evidence.consumptionId)throw Error("QUALIFICATION_RECOVERY_BINDING_MISMATCH");
    if(s.exists){const session=sessionSchema.parse(s.data());
      if(session.sessionId!==evidence.sessionId||session.sandboxName!==evidence.sandboxName||session.profileHash!==evidence.profileHash)
        throw Error("QUALIFICATION_RECOVERY_SESSION_MISMATCH");}
    if(previous.exists){const old=previous.data();
      if(old?.format!=="vercel-qualification-capacity-recovery-v1"||old.state!=="CAPACITY_RELEASED"||
        old.consumptionId!==evidence.consumptionId||old.sessionId!==evidence.sessionId||old.profileHash!==evidence.profileHash||
        old.providerScopeHash!==evidence.providerScopeHash||old.purposeHash!==evidence.purposeHash||old.reservationId!==evidence.reservationId||old.slot!==capacity.slot||old.generation!==capacity.generation||
        old.sandboxName!==evidence.sandboxName||old.kind!=="VERIFIED_STOPPED_READ_NOT_STOP_ACK"||
        old.evidenceHash!==evidence.evidenceHash||old.providerCreatedAtMs!==evidence.providerCreatedAtMs||
        old.providerStartedAtMs!==evidence.providerStartedAtMs||old.providerStoppedAtMs!==evidence.providerStoppedAtMs)
        throw Error("QUALIFICATION_RECOVERY_RECORD_MISMATCH");
      return {status:"ALREADY_RELEASED" as const,money:"UNCHANGED_FULL_RESERVATION_RETAINED" as const,retainedGrossHoldMicroUsd:hold.amountMicroUsd};}
    const ref=db.doc(`executionGlobalSlots/${capacity.providerScopeHash}--${capacity.slot}`),slot=await tx.get(ref),
      {slot:_slot,generation:_generation,...binding}=capacity,
      released=planVercelCapacityRelease(slot.data(),binding,capacity.generation,evidence.evidenceHash,at);
    tx.set(ref,released.slot);
    tx.create(refs.recoveryRef,{format:"vercel-qualification-capacity-recovery-v1",state:"CAPACITY_RELEASED",...evidence,
      slot:capacity.slot,generation:capacity.generation,originalSessionRecordPresent:s.exists,kind:"VERIFIED_STOPPED_READ_NOT_STOP_ACK"});
    return {status:"CAPACITY_RELEASED" as const,money:"UNCHANGED_FULL_RESERVATION_RETAINED" as const,retainedGrossHoldMicroUsd:hold.amountMicroUsd};
  });
}
