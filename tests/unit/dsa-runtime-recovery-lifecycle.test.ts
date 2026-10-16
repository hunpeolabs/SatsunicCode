import {describe,it,expect,vi,afterEach} from "vitest";
import type {Firestore} from "firebase-admin/firestore";
import {dsaExecutionCancelResultSchema} from "../../packages/contracts/src/execution";
import {createHash,randomUUID} from "node:crypto";
import * as runtimeModule from "../../functions/src/dsa-runtime";
import * as sourceModule from "../../functions/src/dsa-runtime-source";
import * as sdkModule from "../../functions/src/execution/vercel-sdk";
import * as compositionModule from "../../functions/src/execution/vercel-composition";
import {ExecutionCoordinator} from "../../functions/src/execution/coordinator";
import {runDsaRuntimeQueue} from "../../functions/src/dsa-runtime-workers";
import {budgetDispatchId,reservationFingerprint,moneyReservationSchema} from "../../functions/src/execution/budget";
import {dsaFixedPolicySchema,dsaAttemptSchema,qualifiedDsaPolicySchema,qualifiedDsaPolicyHash} from "../../functions/src/execution/proofs";
import {createDsaPrivatePayload} from "../../functions/src/execution/dsa-identity";
import {vercelProviderScopeHash,vercelRunnerProfileHash,vercelRunnerProfileSchema} from "../../functions/src/execution/vercel-identity";
const h="a".repeat(64),at=1792110000000,hash=(s:string)=>createHash("sha256").update(s).digest("hex");
type Ref={path:string};
type Tx={get:(r:Ref)=>Promise<{exists:boolean;data:()=>unknown}>;set:(r:Ref,v:unknown)=>void;create:(r:Ref,v:unknown)=>void};
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();});
function setup(){
 let now=at,active=true,jobState="RUNNING",cleanupMode:"ack"|"unknown"|"throw"="unknown",reads=0,stops=0,workerCalls=0;
 const ownerUid="synthetic-owner",requestId=randomUUID(),dispatchId=budgetDispatchId({ownerUid,requestId}),runtimeRevision=hash("runtime"),
  target={provider:"vercel-sandbox" as const,firebaseProject:"satsuniccode",teamId:"team_dtLGNjdUdVHnPLE22vOJlugW",projectId:"prj_4AsB83CJcDdimYUe6aqieEoOWoIt"},
  profile=vercelRunnerProfileSchema.parse({format:"vercel-runner-profile-v2",target,sdkVersion:"3.8.0",imageReference:"owned/runner@sha256:"+h,imageDigest:h,
    entrypointHash:h,harnessHash:h,protocolHash:h,resourceProfileHash:h,startProtocolHash:h,region:"sin1",vcpus:2,persistent:false,networkPolicy:"deny-all",ports:[],mounts:[],sessionTimeoutMs:60000,
    resourceModel:"whole-vm-v1",providerMemoryMb:4096,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false,memoryEnforcementRevision:h}),profileHash=vercelRunnerProfileHash(profile),
  policy=dsaFixedPolicySchema.parse({format:"v2",binding:{problemRevision:"dsa-001-v1",testRevision:"sha256-"+h,runtimeRevision:"synthetic-runtime-v1"},language:"python",interface:"json-solve-v1",suiteDigest:h,
    comparison:"exact-json-v1",comparisonRevision:"json-comparison-v1",graderRevision:"json-grader-v1",imageId:h,entrypointHash:h,harnessHash:h,protocolHash:h,resourceProfileHash:h,preIoProfileHash:h,target,
    qualificationId:"synthetic",qualificationRevision:1,policyRevision:h,verifiedAtMs:at-1000,expiresAtMs:at+3600000,worstCostMicroUsd:500000,
    vercel:{sdkVersion:"3.8.0",providerScopeHash:vercelProviderScopeHash(target),profileHash,startProtocolHash:h,memoryEnforcementRevision:h,imageReference:profile.imageReference},
    dsa:{selection:{problemRevision:"dsa-001-v1",hashFormat:"dsa-public-artifact-v1",publicArtifactHash:h,interface:"json-solve-v1",language:"python",mode:"submit"},registrationDigest:h,publicationEvidenceDigest:h}}),
  request={schemaVersion:"dsa-execution-v1" as const,requestId,...policy.dsa.selection,source:"Inert test source, never executed"},
  resolved={selection:policy.dsa.selection,registrationDigest:h,publicationEvidenceDigest:h,testRevision:policy.binding.testRevision,runtimeRevision:policy.binding.runtimeRevision},
  payload=createDsaPrivatePayload(ownerUid,request,resolved,at,h),
  queue={format:"dsa-dispatch-queue-v1",dispatchId,ownerUid,requestId,payloadHash:h,clientFingerprint:payload.clientFingerprint,createdAtMs:at,expiresAtMs:at+30000},
  rows=new Map<string,unknown>([[`executionDispatchQueue/${dispatchId}`,queue],[`executionPayloads/${dispatchId}`,payload]]),
  envelopePath=`executionRuntimeRecoveryEnvelopes/${dispatchId}`,taskPath=`executionRuntimeRecoveryTasks/${dispatchId}`,
  cleanupPath=`executionVercelCleanups/${dispatchId}`;
 let chain=Promise.resolve();
 const snapshot=(p:string)=>({exists:rows.has(p),data:()=>rows.get(p)});
 const db={doc:(path:string)=>({path,get:async()=>snapshot(path),set:async(v:unknown)=>{rows.set(path,structuredClone(v));}}),
  runTransaction:<T>(fn:(tx:Tx)=>Promise<T>)=>{const run=chain.then(async()=>{const writes=new Map<string,unknown>();const result=await fn({get:async r=>snapshot(r.path),set:(r,v)=>writes.set(r.path,structuredClone(v)),create:(r,v)=>{if(rows.has(r.path))throw Error("ALREADY_EXISTS");writes.set(r.path,structuredClone(v))}});for(const [p,v]of writes)rows.set(p,v);return result});chain=run.then(()=>undefined,()=>undefined);return run;}} as unknown as Firestore;
 const makeAttempt=()=>{
  const qualified=qualifiedDsaPolicySchema.parse({...policy,ownerUid,requestId,payloadHash:h,clientFingerprint:payload.clientFingerprint,binding:{...policy.binding,sourceHash:hash(request.source)}}),policyHash=qualifiedDsaPolicyHash(qualified);
  const attempt=dsaAttemptSchema.parse({format:"v2",coordinationOwner:"atomic-coordinator-v1",dispatchId,ownerUid,requestId,attemptId:randomUUID(),permitSecretHash:h,policy:qualified,policyHash,
    dispatchQualification:{format:"v1",revision:1,status:"QUALIFIED",policyHash,suiteDigest:h,comparisonRevision:policy.comparisonRevision,graderRevision:policy.graderRevision,runtimeRevision:policy.binding.runtimeRevision,imageId:h,harnessHash:h,protocolHash:h,vercel:policy.vercel,dispatchFromMs:at-1000,dispatchUntilMs:at+3600000},
    claimAuthorityHash:h,originMonth:"2026-10",reservedMicroUsd:500000,liabilityGenerationHash:h,claimedAtMs:at,gateState:"CONSUMED",gateRevision:1,consumeStarted:true,consumedAtMs:at});
  rows.set(`executionAttempts/${dispatchId}`,attempt);
  const base={coordinationOwner:"atomic-coordinator-v1" as const,dispatchId,ownerUid,requestId,payloadHash:h,binding:qualified.binding,month:"2026-10",amountMicroUsd:500000,state:"RECEIPTED",createdAtMs:at,changedAtMs:at,authorityRevision:h,providerId:"session_synthetic",providerScopeHash:policy.vercel!.providerScopeHash};
  rows.set(`executionBudgetDispatches/${dispatchId}`,moneyReservationSchema.parse({...base,fingerprint:reservationFingerprint(base)}));return attempt;
 };
 const inspect=async()=>({attempt:rows.get(`executionAttempts/${dispatchId}`),money:rows.get(`executionBudgetDispatches/${dispatchId}`),job:{state:jobState,createdAtMs:at}});
 const token=vi.fn(async()=>"synthetic-token-not-a-credential"),worker=vi.fn(async()=>{workerCalls++;makeAttempt();return {status:"UNKNOWN",cleanup:"UNKNOWN"}}),
  cleanup=vi.fn(async()=>{reads+=2;if(cleanupMode==="throw")throw Error("SIMULATED_READ_FAILURE");if(!rows.has(cleanupPath)){stops++;rows.set(cleanupPath,{state:"CONSUMED"});}
    if(cleanupMode==="ack"){jobState="FAILED_INFRA";rows.set(cleanupPath,{state:"ACKNOWLEDGED"});return "ACKNOWLEDGED";}return "UNKNOWN";});
 vi.spyOn(ExecutionCoordinator.prototype,"expireDsaScheduled").mockImplementation(async()=>dsaExecutionCancelResultSchema.parse({schemaVersion:"dsa-execution-cancel-v1",kind:rows.has(`executionAttempts/${dispatchId}`)?"NOT_CANCELLABLE":"CANCELLED",job:{...policy.dsa.selection,requestId,sourceHash:hash(request.source),state:rows.has(`executionAttempts/${dispatchId}`)?jobState:"CANCELLED",revision:1,createdAtMs:at,changedAtMs:now}}));
 vi.spyOn(Date,"now").mockImplementation(()=>now);vi.stubEnv("DSA_VERCEL_RUNTIME_REVISION",runtimeRevision);
 vi.spyOn(sourceModule,"getDsaRuntimeSourceIdentity").mockReturnValue({revision:h,compatibleImplementationRevisions:[]});
 vi.spyOn(runtimeModule,"loadDsaRuntime").mockImplementation(async()=>({manifest:{implementationRevision:h},profiles:new Map([[profileHash,profile]]),executions:{lookup:()=>({policy})},enabled:()=>active,readiness:()=>({kind:"UNAVAILABLE"})}) as unknown as Awaited<ReturnType<typeof runtimeModule.loadDsaRuntime>>);
 vi.spyOn(sdkModule,"loadPinnedVercelSdk").mockResolvedValue({} as Awaited<ReturnType<typeof sdkModule.loadPinnedVercelSdk>>);
 vi.spyOn(compositionModule,"createVercelRunSubmitComposition").mockImplementation(()=>({worker,cleanup,coordinator:{readDsaJob:async()=>({kind:"FOUND",job:{state:jobState}}),inspectOwned:inspect},controller:{reconcile:async()=>{reads++;return {status:"READBACK_COMPLETE"}}}}) as unknown as ReturnType<typeof compositionModule.createVercelRunSubmitComposition>);
 return {db,dispatchId,rows,envelopePath,taskPath,cleanupPath,token,worker,cleanup,makeAttempt,advance:(ms:number)=>{now+=ms},expire:()=>{active=false},mode:(m:typeof cleanupMode)=>{cleanupMode=m},counts:()=>({reads,stops,workerCalls}),invoke:(recovery=false)=>runDsaRuntimeQueue(db,dispatchId,token,recovery)};
}
describe("actual runtime queue wrapper with inert SDK/composition and synthetic transactional store",()=>{
 it("serializes duplicate deliveries and does not stop a live primary",async()=>{
  const s=setup();await Promise.all(Array.from({length:8},()=>s.invoke()));expect(s.counts().workerCalls).toBe(1);expect(s.token).toHaveBeenCalledTimes(1);
  expect((await s.invoke(true)).status).toBe("RECOVERY_WAIT");expect(s.cleanup).not.toHaveBeenCalled();
 });
 it("burns primary before a credential failure; a duplicate cannot create",async()=>{
  const s=setup();s.token.mockRejectedValueOnce(Error("CREDENTIAL_UNAVAILABLE"));await expect(s.invoke()).rejects.toThrow("CREDENTIAL_UNAVAILABLE");
  s.advance(120001);expect((await s.invoke()).status).toBe("CANCELLED");expect(s.counts().workerCalls).toBe(0);expect(s.token).toHaveBeenCalledTimes(1);
 });
 it("caps mixed duplicate/scheduled recovery and retains unknown without refund",async()=>{
  const s=setup();await s.invoke();s.advance(120001);
  for(let i=0;i<3;i++){await s.invoke(i%2===0);s.advance(60001);}
  const before=s.counts();expect(before.stops).toBe(1);
  for(let i=0;i<5;i++)expect((await s.invoke(i%2===0)).status).toBe("RECOVERY_ATTENTION");
  expect(s.counts()).toEqual(before);expect(s.token).toHaveBeenCalledTimes(4);expect(s.rows.get(s.taskPath)).toMatchObject({state:"PENDING"});
  expect(s.rows.get(`executionBudgetDispatches/${s.dispatchId}`)).toMatchObject({state:"RECEIPTED",amountMicroUsd:500000});
 });
 it("preserves first cleanup after observation exhaustion and admission expiry",async()=>{
  const s=setup();await s.invoke();s.advance(120001);s.mode("throw");
  for(let i=0;i<3;i++){await expect(s.invoke(true)).rejects.toThrow("SIMULATED_READ_FAILURE");s.advance(60001);}
  s.expire();s.mode("ack");expect(await s.invoke(true)).toMatchObject({status:"TERMINAL",cleanup:"ACKNOWLEDGED"});
  const before=s.counts();expect(before.stops).toBe(1);expect(s.rows.get(s.taskPath)).toMatchObject({state:"COMPLETE"});
  expect((await s.invoke(true)).status).toBe("ALREADY_HANDLED");expect(s.counts()).toEqual(before);expect(s.token).toHaveBeenCalledTimes(5);
 });
 it("legacy missing envelope preserves cleanup but never another primary",async()=>{
  const s=setup();await s.invoke();s.rows.delete(s.envelopePath);s.advance(120001);s.mode("ack");
  expect(await s.invoke()).toMatchObject({status:"TERMINAL",cleanup:"ACKNOWLEDGED"});expect(s.counts().workerCalls).toBe(1);
  expect(s.rows.get(s.envelopePath)).toMatchObject({primary:"LEGACY_BLOCKED",firstCleanupConsumed:true});
 });
 it("concurrent observers consume only one recovery grant per lease",async()=>{
  const s=setup();await s.invoke();s.advance(120001);
  const results=await Promise.all(Array.from({length:10},(_,i)=>s.invoke(i%2===0)));
  expect(results.filter(r=>r.status==="RECOVERY_WAIT")).toHaveLength(9);expect(s.token).toHaveBeenCalledTimes(2);
  expect(s.rows.get(s.envelopePath)).toMatchObject({recoveryCount:1});expect(s.counts().stops).toBe(1);
 });
 it("a crash in reserved first cleanup never replenishes that allowance",async()=>{
  const s=setup();await s.invoke();s.advance(120001);s.mode("throw");
  for(let i=0;i<4;i++){await expect(s.invoke(true)).rejects.toThrow("SIMULATED_READ_FAILURE");s.advance(60001);}
  const before=s.counts();s.mode("ack");expect((await s.invoke(true)).status).toBe("RECOVERY_ATTENTION");
  expect(s.counts()).toEqual(before);expect(s.rows.get(s.envelopePath)).toMatchObject({firstCleanupConsumed:true,recoveryCount:3});
  expect(s.rows.get(s.taskPath)).toMatchObject({state:"PENDING"});expect(before.stops).toBe(0);
 });
 it("legacy already-consumed STOP gets no new cleanup grant",async()=>{
  const s=setup();await s.invoke();s.advance(120001);s.rows.delete(s.envelopePath);s.rows.set(s.cleanupPath,{state:"UNKNOWN"});
  expect((await s.invoke(true)).status).toBe("RECOVERY_ATTENTION");expect(s.token).toHaveBeenCalledTimes(1);expect(s.cleanup).not.toHaveBeenCalled();
 });
 it("changed profile binding is rejected before any recovery credential",async()=>{
  const s=setup();await s.invoke();s.advance(120001);
  const record=s.rows.get(s.envelopePath) as {binding:Record<string,unknown>};s.rows.set(s.envelopePath,{...record,binding:{...record.binding,profileHash:"b".repeat(64)}});
  await expect(s.invoke(true)).rejects.toThrow("RUNTIME_RECOVERY_IDENTITY_MISMATCH");expect(s.token).toHaveBeenCalledTimes(1);
 });
 it("rejects changed attempt identity before credential or SDK",async()=>{
  const s=setup();await s.invoke();s.advance(120001);await s.invoke(true);s.advance(60001);s.makeAttempt();const before=s.token.mock.calls.length;
  await expect(s.invoke(true)).rejects.toThrow("RUNTIME_RECOVERY_IDENTITY_MISMATCH");expect(s.token).toHaveBeenCalledTimes(before);
 });
});
