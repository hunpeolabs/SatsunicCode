import type { Firestore } from "firebase-admin/firestore";
import type { DsaRegistrationPort } from "../studio-dsa";
import type { DsaExecutionRegistrationPort } from "./registration";
import { ExecutionCoordinator } from "./coordinator";
import { ExecutionController } from "./controller";
import { ProofAuthority, type DsaDispatchAttempt, type DsaReadinessReport } from "./proofs";
import { createVercelSdkSessionDriver, vercelCleanupFenceSchema } from "./vercel-sdk-session";
import type { PinnedVercelSdk } from "./vercel-sdk";
import type { VercelRunnerProfile } from "./vercel-identity";
import { createVercelExecutionPorts } from "./vercel-provider";
import { createVercelCleanupStore } from "./vercel-cleanup-store";
import { createVercelRecoveryLoader } from "./vercel-recovery-store";
import { createRunSubmitWorker } from "./run-submit-worker";

/** Trusted server composition, never called from a learner request. CI must
 * provision explicit scoped credentials and independently qualified immutable
 * registration/readiness. No import activates endpoints, jobs or deployment. */
export function createVercelRunSubmitComposition(options:Readonly<{db:Firestore;sdk:PinnedVercelSdk;
  profile:VercelRunnerProfile;token:string;network:typeof globalThis.fetch;implementationRevision:string;
  executions:DsaExecutionRegistrationPort;publications:DsaRegistrationPort;limits:Readonly<{daily:number;concurrent:number}>;
  enabled:()=>boolean;readiness:(fixedHash:string,atMs:number)=>DsaReadinessReport;
  fixtureBank:(attempt:DsaDispatchAttempt)=>Promise<unknown>;clock?:()=>number}>){
  const clock=options.clock??Date.now,driver=createVercelSdkSessionDriver(options),load=createVercelRecoveryLoader(options.db),
    ports=createVercelExecutionPorts({driver,implementationRevision:options.implementationRevision,enabled:options.enabled,
      readiness:options.readiness,fixtureBank:options.fixtureBank,clock,loadPersistedSession:load}),
    proofs=new ProofAuthority(ports.verifier,ports.verifier),coordinator=new ExecutionCoordinator(options.db,clock,proofs,new Set(),{
      executions:options.executions,publications:options.publications,provider:ports.provider,limits:options.limits}),
    controller=new ExecutionController(coordinator,proofs,ports.provider,clock),cleanupStore=createVercelCleanupStore(options.db,proofs,driver.cleanup,clock);
  const cleanup=async(ownerUid:string,requestId:string):Promise<"ACKNOWLEDGED"|"UNKNOWN"|"NOT_REQUIRED">=>{
    const snapshot=await coordinator.inspectOwned(ownerUid,requestId);
    if(snapshot.attempt.format!=="v2"||!snapshot.attempt.policy.vercel||!snapshot.money.providerId)return "NOT_REQUIRED";
    const attempt=snapshot.attempt,previous=await cleanupStore.observe(ownerUid,requestId);
    if(previous?.state==="ACKNOWLEDGED"&&["EVALUATED","FAILED_INFRA","CANCELLED"].includes(snapshot.job.state))return "ACKNOWLEDGED";
    let owned;
    try{owned=ports.ownedSession(attempt);}catch{
      const persisted=await load(attempt);owned=await driver.hydrateKnown(attempt,persisted.receipt,persisted.start,clock()+15000);
    }
    const receipt=await proofs.verifyDsaReceipt(owned,attempt);
    const closeNonterminal=async(proof:Parameters<typeof driver.cleanup>[0])=>{
      const fresh=await coordinator.inspectOwned(ownerUid,requestId);
      if(!["EVALUATED","FAILED_INFRA","CANCELLED"].includes(fresh.job.state))
        await controller.finalizeOutcome(ownerUid,requestId,proof,undefined);
    };
    if(previous){
      // Lost STOP ACK is resolved only by a fresh stopped-session read, never STOP resend.
      const persisted=await load(attempt),readOnly=await driver.hydrateKnown(attempt,persisted.receipt,persisted.start,clock()+15000),
        fence=vercelCleanupFenceSchema.parse({format:previous.format,dispatchId:previous.dispatchId,attemptId:previous.attemptId,
          providerScopeHash:previous.providerScopeHash,receiptHash:previous.receiptHash,sessionId:previous.sessionId,
          consumptionId:previous.consumptionId,state:"CONSUMED",consumedAtMs:previous.consumedAtMs,expiresAtMs:previous.expiresAtMs});
      try{const proof=driver.proveStoppedKnown(readOnly,fence);
        if(previous.state!=="ACKNOWLEDGED")await cleanupStore.record(proof,fence.consumptionId);
        await closeNonterminal(proof);return "ACKNOWLEDGED";}
      catch{return "UNKNOWN";}
    }
    const fence=await cleanupStore.consume(ownerUid,requestId,receipt);
    try{
      let proof;try{proof=driver.proveStoppedKnown(owned,fence);}catch{proof=await driver.stopOnce(owned,fence);}
      await cleanupStore.record(proof,fence.consumptionId);await closeNonterminal(proof);return "ACKNOWLEDGED";
    }
    catch{await cleanupStore.markUnknown(fence.dispatchId,fence.consumptionId).catch(()=>undefined);return "UNKNOWN";}
  };
  const worker=createRunSubmitWorker(options.db,coordinator,controller,ports.input,options.fixtureBank,clock,undefined,cleanup);
  return Object.freeze({coordinator,controller,proofs,provider:ports.provider,verifier:ports.verifier,worker,cleanup,
    qualification:"NOT_ESTABLISHED_BY_COMPOSITION" as const});
}
