import { getFirestore, FieldPath, type Firestore } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { z } from "zod/v3";
import { loadDsaRuntime } from "./dsa-runtime";
import { dsaPrivatePayloadSchema } from "./execution/dsa-identity";
import { dsaDispatchQueueSchema, ExecutionCoordinator } from "./execution/coordinator";
import { dsaAttemptSchema, qualifiedDsaFixedPolicyHash, type DsaDispatchAttempt } from "./execution/proofs";
import { createVercelRunSubmitComposition } from "./execution/vercel-composition";
import { loadPinnedVercelSdk } from "./execution/vercel-sdk";
import { createRunSubmitRecovery } from "./execution/recovery";
import { getServerDsaPublicRegistry } from "./execution/public-registry";
import { getDsaRuntimeSourceIdentity } from "./dsa-runtime-source";
import { readDsaRuntimeCredential } from "./dsa-runtime-credential";
import { decodeDsaRuntimeBank } from "./dsa-runtime-bank";
import { EXECUTION_PHASES } from "./execution/performance";
import { boundedDsaRuntimeRead } from "./dsa-runtime-read";
import { initialRuntimeRecoveryEnvelope, reserveRuntimeRecovery } from "./execution/runtime-recovery-envelope";

// CI provisions this dedicated principal only after the credential plan is
// approved. No learner callable uses this principal or reads a secret payload.
const workerAccount="release-runner-runtime@satsuniccode.iam.gserviceaccount.com";
const credential=()=>readDsaRuntimeCredential(getFirestore(),process.env.DSA_VERCEL_CREDENTIAL_REVISION??"");
const hash=z.string().regex(/^[a-f0-9]{64}$/);
const taskSchema=z.object({format:z.literal("feedcode-runtime-recovery-task-v1"),dispatchId:hash,runtimeRevision:hash,
  profileHash:hash,registrationDigest:hash,state:z.enum(["PENDING","COMPLETE"]),completedAtMs:z.number().int().positive().optional()}).strict();
const duration=z.number().finite().min(0).max(86400000),timingSchema=z.object({totalMs:duration,totalSeconds:duration,
  phasesMs:z.record(z.enum(EXECUTION_PHASES),duration)}).strict().refine(value=>value.totalSeconds===value.totalMs/1000);
export function dsaRuntimeTimingSummary(result:unknown,elapsedMs:number){
  const parsed=z.object({timing:timingSchema.optional()}).passthrough().safeParse(result);
  return {scope:"SERVER_WORKER_ONLY_NOT_CLIENT_E2E",workerInvocationMs:duration.parse(elapsedMs),
    workerInvocationSeconds:elapsedMs/1000,...(parsed.success&&parsed.data.timing?{work:parsed.data.timing}:{})};
}
export function dsaRuntimeCleanupDue(status:string,consumedAtMs:number|undefined,sessionTimeoutMs:number,now:number){
  if(!Number.isSafeInteger(now)||now<=0||sessionTimeoutMs!==60000)return false;
  if(status==="TERMINAL")return true;
  return typeof consumedAtMs==="number"&&Number.isSafeInteger(consumedAtMs)&&consumedAtMs>0&&now>=consumedAtMs+sessionTimeoutMs+15000;
}
async function fixtureBank(db:Firestore,attempt:DsaDispatchAttempt){
  const a=dsaAttemptSchema.parse(attempt);
  return decodeDsaRuntimeBank((await boundedDsaRuntimeRead(()=>db.doc(`executionRuntimeFixtureBanks/${a.policy.suiteDigest}`).get(),10000)).data(),a.policy.suiteDigest);
}

/** Existing queue IDs only. No operator qualification or direct provider grant.
 * Recovery calls never reconstruct CREATE/START/input after consumption. */
export async function runDsaRuntimeQueue(db:Firestore,dispatchId:string,token:()=>string|Promise<string>,recoveryOnly=false){
  hash.parse(dispatchId);
  const revision=process.env.DSA_VERCEL_RUNTIME_REVISION;
  // With no configured deployment and no retained task, remain inert without
  // touching the store. Recovery-only sweeps may still resolve a retained task.
  if(!revision&&!recoveryOnly)return {status:"RUNTIME_UNAVAILABLE" as const};
  const queue=dsaDispatchQueueSchema.parse((await db.doc(`executionDispatchQueue/${dispatchId}`).get()).data());
  if(queue.dispatchId!==dispatchId)throw Error("INVALID_DISPATCH_QUEUE_BINDING");
  const taskRef=db.doc(`executionRuntimeRecoveryTasks/${dispatchId}`),taskDoc=await taskRef.get(),
    retained=taskDoc.exists?taskSchema.parse(taskDoc.data()):undefined;
  if(retained?.dispatchId!==undefined&&retained.dispatchId!==dispatchId)throw Error("INVALID_RUNTIME_TASK_BINDING");
  if(retained?.state==="COMPLETE")return {status:"ALREADY_HANDLED" as const};
  if(queue.expiresAtMs<=Date.now()){
    const expired=await new ExecutionCoordinator(db).expireDsaScheduled(dispatchId);
    if(expired.kind==="CANCELLED"||expired.kind==="NOT_FOUND"){
      if(retained)await taskRef.set({...retained,state:"COMPLETE",completedAtMs:Date.now()});
      return {status:expired.kind};
    }
  }
  const payload=dsaPrivatePayloadSchema.parse((await db.doc(`executionPayloads/${dispatchId}`).get()).data());
  if(payload.ownerUid!==queue.ownerUid||payload.requestId!==queue.requestId||payload.clientFingerprint!==queue.clientFingerprint)
    throw Error("PAYLOAD_IDENTITY_MISMATCH");
  const boundRevision=retained?.runtimeRevision??revision;
  if(!boundRevision)return {status:"RUNTIME_UNAVAILABLE" as const};
  if(boundRevision!==revision)recoveryOnly=true;
  const sourceIdentity=getDsaRuntimeSourceIdentity();
  let runtime:Awaited<ReturnType<typeof loadDsaRuntime>>;
  try{runtime=await loadDsaRuntime(db,boundRevision,Date.now,recoveryOnly,sourceIdentity);}
  catch{runtime=await loadDsaRuntime(db,boundRevision,Date.now,true,sourceIdentity);recoveryOnly=true;}
  const registration=runtime.executions.lookup(payload.resolved.selection);
  if(!registration)throw Error("DSA_POLICY_UNAVAILABLE");
  const profile=runtime.profiles.get(registration.policy.vercel?.profileHash??"");
  if(!profile||registration.policy.dsa.registrationDigest!==payload.resolved.registrationDigest||
    (retained&&(retained.profileHash!==registration.policy.vercel?.profileHash||
      retained.registrationDigest!==payload.resolved.registrationDigest)))throw Error("DSA_CONFIGURATION_UNAVAILABLE");
  const recoveryBinding={dispatchId,ownerUid:queue.ownerUid,requestId:queue.requestId,runtimeRevision:boundRevision,
    profileHash:registration.policy.vercel!.profileHash,registrationDigest:registration.policy.dsa.registrationDigest,
    fixedPolicyHash:qualifiedDsaFixedPolicyHash(registration.policy)};
  // Persist original immutable deployment BEFORE any claim/SDK call. Rollout
  // and rollback recover this revision instead of adopting the new manifest.
  const task=await db.runTransaction(async tx=>{
    const envelopeRef=db.doc(`executionRuntimeRecoveryEnvelopes/${dispatchId}`);
    const [existing,attempt,envelope]=await Promise.all([tx.get(taskRef),tx.get(db.doc(`executionAttempts/${dispatchId}`)),tx.get(envelopeRef)]);
    if(existing.exists){const old=taskSchema.parse(existing.data());
      if(old.dispatchId!==dispatchId||old.runtimeRevision!==boundRevision||old.profileHash!==registration.policy.vercel!.profileHash||
        old.registrationDigest!==payload.resolved.registrationDigest)throw Error("INVALID_RUNTIME_TASK_BINDING");return old;}
    if(attempt.exists||envelope.exists)throw Error("MISSING_ORIGINAL_RUNTIME_BINDING");
    const created=taskSchema.parse({format:"feedcode-runtime-recovery-task-v1",dispatchId,runtimeRevision:boundRevision,
      profileHash:registration.policy.vercel!.profileHash,registrationDigest:payload.resolved.registrationDigest,state:"PENDING"});
    tx.create(taskRef,created);
    tx.create(envelopeRef,initialRuntimeRecoveryEnvelope(recoveryBinding,Date.now()));return created;
  });
  if(task.state==="COMPLETE")return {status:"ALREADY_HANDLED" as const};
  const completed=async(result:{status:string;cleanup?:string})=>{
    if((result.status==="TERMINAL"||result.status==="ALREADY_HANDLED")&&result.cleanup==="ACKNOWLEDGED")
      await taskRef.set({...task,state:"COMPLETE",completedAtMs:Date.now()});
    return result;
  };
  const grant=await reserveRuntimeRecovery(db,recoveryBinding,{primaryEligible:!recoveryOnly&&runtime.enabled(),nowMs:Date.now()});
  if(grant.kind==="WAIT")return {status:"RECOVERY_WAIT" as const};
  if(grant.kind==="ATTENTION"){
    if(grant.notify)console.warn(JSON.stringify({event:"DSA_RUNTIME_RECOVERY_ATTENTION_V1",category:"AUTOMATIC_OBSERVATION_EXHAUSTED"}));
    return {status:"RECOVERY_ATTENTION" as const};
  }
  // Duplicate dispatches can observe only; they never regain CREATE authority.
  recoveryOnly=grant.kind!=="PRIMARY";
  const accessToken=await token();
  if(!accessToken||accessToken.split('.').length===3)
    throw Error("DSA_CONFIGURATION_UNAVAILABLE");
  const sdk=await loadPinnedVercelSdk(),bank=(attempt:DsaDispatchAttempt)=>fixtureBank(db,attempt),
    composition=createVercelRunSubmitComposition({db,sdk,profile,token:accessToken,network:globalThis.fetch,
      implementationRevision:runtime.manifest.implementationRevision,executions:runtime.executions,
      publications:getServerDsaPublicRegistry().registration,
      limits:runtime.manifest.limits,enabled:runtime.enabled,readiness:runtime.readiness,fixtureBank:bank});
  if(!recoveryOnly)return completed(await composition.worker(dispatchId));
  if(grant.kind==="FIRST_CLEANUP"){
    const cleanup=await composition.cleanup(queue.ownerUid,queue.requestId);
    const observed=await composition.coordinator.readDsaJob(queue.ownerUid,{requestId:queue.requestId});
    const terminal=observed.kind!=="NOT_FOUND"&&["EVALUATED","FAILED_INFRA","CANCELLED"].includes(observed.job.state);
    return completed({status:terminal?"TERMINAL":"PENDING",cleanup});
  }
  const observed=await composition.coordinator.readDsaJob(queue.ownerUid,{requestId:queue.requestId});
  if(observed.kind==="NOT_FOUND"||observed.job.state==="PREPARED")return {status:"NOT_OBSERVABLE" as const};
  const recover=createRunSubmitRecovery(composition.coordinator,composition.controller,bank),result=await recover(queue.ownerUid,queue.requestId);
  if(result.status!=="TERMINAL"){
    const current=await composition.coordinator.inspectOwned(queue.ownerUid,queue.requestId);
    // A periodic observer must not stop another worker's live execution.
    // Unresolved execution reaches cleanup only after its hard VM lifetime
    // plus readback allowance; terminal authenticated outcomes may clean sooner.
    if(current.attempt.gateState!=="CONSUMED"||
      !dsaRuntimeCleanupDue(result.status,current.attempt.consumedAtMs,profile.sessionTimeoutMs,Date.now()))return {status:result.status};
  }
  // Cleanup has its own consumed fence; a scheduler retry cannot resend STOP.
  const cleanup=await composition.cleanup(queue.ownerUid,queue.requestId);
  return completed({status:result.status,cleanup});
}

export const dispatchDsaExecutionV1=onDocumentCreated({document:"executionDispatchQueue/{dispatchId}",
  region:"us-central1",serviceAccount:workerAccount,maxInstances:2,concurrency:1,timeoutSeconds:120,memory:"1GiB",retry:false},async event=>{
  if(!event.data)return;
  const started=performance.now();
  try{const result=await runDsaRuntimeQueue(getFirestore(),event.params.dispatchId,credential);
    console.info(JSON.stringify({event:"DSA_DISPATCH_FINISHED_V1",status:result.status,
      ...dsaRuntimeTimingSummary(result,performance.now()-started)}));}
  catch(error){console.error(JSON.stringify({event:"DSA_DISPATCH_UNAVAILABLE_V1",category:errorCategory(error)}));}
});

const cursorSchema=z.object({format:z.literal("feedcode-runtime-recovery-cursor-v1"),after:hash.nullable()}).strict();
export function dsaRuntimeErrorCategory(error:unknown){
  const code=error instanceof Error?error.message:"";
  if(code==="RUNTIME_RECOVERY_IDENTITY_MISMATCH")return "RECOVERY_IDENTITY_MISMATCH";
  if(code==="MISSING_ORIGINAL_RUNTIME_BINDING")return "ORIGINAL_RUNTIME_BINDING_MISSING";
  if(code==="DSA_DEPLOYED_SOURCE_MISMATCH")return "DEPLOYED_SOURCE_MISMATCH";
  if(code.includes("CONFIGURATION")||code.includes("QUALIFICATION")||code.includes("CREDENTIAL"))return "RUNTIME_OR_CREDENTIAL_UNAVAILABLE";
  if(code.includes("PAYLOAD")||code.includes("BINDING")||code.includes("REGISTRATION"))return "PERSISTED_BINDING_INVALID";
  return "RECOVERY_DEPENDENCY_UNAVAILABLE";
}
const errorCategory=dsaRuntimeErrorCategory;
/** Eight document IDs per sweep, bounded memory and no new learner jobs.
 * Pagination prevents old terminal rows from permanently starving newer jobs. */
export const recoverDsaExecutionsV1=onSchedule({schedule:"every 1 minutes",region:"us-central1",maxInstances:1,
  serviceAccount:workerAccount,concurrency:1,timeoutSeconds:540,memory:"1GiB"},async()=>{
  try{
  const db=getFirestore(),cursorRef=db.doc("executionRecoveryCursors/vercel-v1"),snapshot=await cursorRef.get(),
    cursor=snapshot.exists?cursorSchema.parse(snapshot.data()):{format:"feedcode-runtime-recovery-cursor-v1" as const,after:null};
  let query=db.collection("executionDispatchQueue").orderBy(FieldPath.documentId()).limit(8);
  if(cursor.after)query=query.startAfter(cursor.after);
  const rows=await query.get();
  const pendingCursorRef=db.doc("executionRecoveryCursors/vercel-pending-v1"),pendingCursorDoc=await pendingCursorRef.get(),
    pendingCursor=pendingCursorDoc.exists?cursorSchema.parse(pendingCursorDoc.data()):{format:cursor.format,after:null};
  let pendingQuery=db.collection("executionRuntimeRecoveryTasks").where("state","==","PENDING")
    .orderBy(FieldPath.documentId()).limit(8);
  if(pendingCursor.after)pendingQuery=pendingQuery.startAfter(pendingCursor.after);
  const pending=await pendingQuery.get(),ids=[...new Set([...pending.docs.map(row=>row.id),...rows.docs.map(row=>row.id)])],
    counters:Record<string,number>={},started=Date.now();let processed=0;
  for(const id of ids){
    if(Date.now()-started>=450000)break;
    try{const result=await runDsaRuntimeQueue(db,id,credential,true);
      counters[result.status]=(counters[result.status]??0)+1;}
    catch(error){const category=errorCategory(error);counters[category]=(counters[category]??0)+1;}
    processed++;
  }
  // Only bounded categories/counts/timing: never raw errors, source, owner,
  // request/provider IDs, secret values or private bank data.
  console.info(JSON.stringify({event:"DSA_RECOVERY_SWEEP_V1",processed,counters,durationMs:Date.now()-started}));
  await pendingCursorRef.set(cursorSchema.parse({format:cursor.format,after:pending.size<8?null:pending.docs.at(-1)!.id}));
  await cursorRef.set(cursorSchema.parse({format:cursor.format,after:rows.size<8?null:rows.docs.at(-1)!.id}));
  }catch(error){console.error(JSON.stringify({event:"DSA_RECOVERY_SWEEP_UNAVAILABLE_V1",category:errorCategory(error)}));}
});
