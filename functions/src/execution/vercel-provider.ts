import { createHash } from "node:crypto";
import { z } from "zod/v3";
import type { ConfiguredExecutionProvider } from "./controller";
import type { InputDeliveryPort } from "./input-delivery-worker";
import { checkedDsaReadiness, dsaAttemptSchema, metadataHash, outcomeSchema, type DsaDispatchAttempt,
  type DsaProofVerifierPort, type DsaReadinessReport, type VerifiedOutcomeArtifact } from "./proofs";
import { createVercelSdkSessionDriver, type OwnedVercelSession, type VerifiedVercelCleanup } from "./vercel-sdk-session";
import { decodeAsciiNativeRunnerEnvelope, decodeAsciiRunnerEnvelope } from "./runner-protocol";
import { runnerInputProjection } from "./json-grader";
import { nativeInputProjection } from "./native-grader";
import { inputDeliverySchema, type InputDelivery } from "./input-delivery";
const failureSchema=z.object({format:z.literal("feedcode-runner-phase-failure-v1"),inputDigest:z.string().regex(/^[a-f0-9]{64}$/),
  phase:z.enum(["COMPILE","EXECUTE","SUPERVISE"]),category:z.enum(["COMPILE_ERROR","RUNTIME_ERROR","TIME_LIMIT","MEMORY_LIMIT","INFRASTRUCTURE"])}).strict();

/** Composition only. Readiness must come from independently qualified immutable
 * policies, never the SDK import or HTTP stub results. No live adapter is enabled
 * by importing this file, and authoritative cost is deliberately a separate port. */
export function createVercelExecutionPorts(options: Readonly<{
  driver: ReturnType<typeof createVercelSdkSessionDriver>; implementationRevision: string;
  enabled: () => boolean; readiness: (fixedHash: string, atMs: number) => DsaReadinessReport;
  fixtureBank: (attempt: DsaDispatchAttempt) => Promise<unknown>; clock?: () => number;
  loadPersistedSession?: (attempt:DsaDispatchAttempt)=>Promise<Readonly<{receipt: import("./proofs").VerifiedProviderReceipt;
    start?: import("./vercel-start").VercelStartFence; input?:InputDelivery}>>;
}>) {
  const driver = options.driver, enabled = options.enabled.bind(undefined), readiness = options.readiness.bind(undefined),
    bank = options.fixtureBank.bind(undefined), clock = options.clock ?? Date.now,
    implementationRevision=options.implementationRevision,load=options.loadPersistedSession?.bind(undefined);
  if (!/^[a-f0-9]{64}$/.test(implementationRevision)) throw Error("INVALID_VERCEL_IMPLEMENTATION_REVISION");
  const sessions = new Map<string,{attempt:DsaDispatchAttempt;handle:OwnedVercelSession;input?:InputDelivery}>(),
    artifacts = new WeakMap<object,{attemptHash:string;artifact:VerifiedOutcomeArtifact}>();
  const fail = async ():Promise<never>=>{throw Error("PROVIDER_PORT_UNAVAILABLE");};
  const report = (hash:string,at:number):DsaReadinessReport => {
    if(!enabled())return {kind:"UNAVAILABLE"};
    try{return checkedDsaReadiness(readiness(hash,at),implementationRevision,hash,at);}
    catch{return {kind:"UNAVAILABLE"};}
  };
  const own = (a:DsaDispatchAttempt) => {
    const s=sessions.get(a.dispatchId);
    if(!s||metadataHash(s.attempt)!==metadataHash(a))throw Error("VERCEL_SESSION_READBACK_NOT_HYDRATED");
    return s;
  };
  const recoverOwned = async(a:DsaDispatchAttempt,deadline:number)=>{
    if(sessions.has(a.dispatchId))return own(a);
    if(!load)throw Error("VERCEL_SESSION_READBACK_NOT_HYDRATED");
    const persisted=await load(a),handle=await driver.hydrateKnown(a,persisted.receipt,persisted.start,deadline);
    const input=persisted.input===undefined?undefined:inputDeliverySchema.parse(persisted.input);
    if(input&&(input.attemptId!==a.attemptId||input.dispatchId!==a.dispatchId||input.policyHash!==a.policyHash||
      input.providerId!==persisted.receipt.providerId||input.providerScopeHash!==driver.scopeHash||
      input.receiptDigest!==metadataHash({kind:"RECEIPT",data:persisted.receipt})||input.state==="PREPARED"))
      throw Error("INVALID_RECOVERED_INPUT_BINDING");
    const state={attempt:dsaAttemptSchema.parse(a),handle,...(input?{input}: {})};sessions.set(a.dispatchId,state);return state;
  };
  const provider:ConfiguredExecutionProvider={get available(){return enabled()===true;},
    implementationRevision,dsaReadiness:report,createOnce:fail,readKnown:fail,
    async createDsaOnce({attempt,source}){
      const a=dsaAttemptSchema.parse(attempt);
      if(!enabled()||createHash("sha256").update(source).digest("hex")!==a.policy.binding.sourceHash)
        throw Error("INVALID_VERCEL_SOURCE_BINDING");
      if(sessions.has(a.dispatchId))throw Error("VERCEL_CREATE_ALREADY_CONSUMED");
      const handle=await driver.createOnce(a);sessions.set(a.dispatchId,{attempt:a,handle});return handle;
    },
    dsaStartCommandBodyHash:a=>driver.startCommandBodyHash(a),
    async startDsaOnce({attempt,fence}){if(!enabled())throw Error("PROVIDER_PORT_UNAVAILABLE");return driver.startOnce(own(attempt).handle,fence);},
    async readDsaKnown({attempt,providerId,deadlineMs,signal}){
      if(signal.aborted)throw Error("READBACK_DEADLINE");
      const s=await recoverOwned(attempt,deadlineMs),receipt=driver.receipt(s.handle,attempt);
      if(providerId!==receipt.providerId)throw Error("INVALID_VERCEL_RECEIPT_ASSOCIATION");
      if(!s.input)return {receipt:s.handle};
      const raw=await driver.readProtectedOutput(s.handle,deadlineMs);
      if(signal.aborted||clock()>=deadlineMs)throw Error("READBACK_DEADLINE");
      if(raw===null){
        const failureBytes=await driver.readProtectedOutput(s.handle,deadlineMs,"FAILURE");
        if(failureBytes===null)return {receipt:s.handle};
        if(signal.aborted||clock()>=deadlineMs||failureBytes.byteLength>4096||failureBytes.some(byte=>byte>127))throw Error("INVALID_PROTECTED_FAILURE");
        const failure=failureSchema.parse(JSON.parse(failureBytes.toString("ascii")));
        if(failure.category==="MEMORY_LIMIT"&&!driver.memoryVerdictAvailable)throw Error("UNSUPPORTED_MEMORY_VERDICT");
        if(failure.inputDigest!==s.input.inputDigest)throw Error("INVALID_PROTECTED_FAILURE_INPUT");
        const evidenceHash=createHash("sha256").update(failureBytes).digest("hex"),artifact:VerifiedOutcomeArtifact={metadata:outcomeSchema.parse({
          format:"v1",kind:"AUTHENTICATED_PHASE_FAILURE",origin:"PROVIDER_EXECUTION",attemptId:attempt.attemptId,dispatchId:attempt.dispatchId,
          target:attempt.policy.target,imageId:attempt.policy.imageId,providerId,harnessHash:attempt.policy.harnessHash,protocolHash:attempt.policy.protocolHash,
          phase:failure.phase,category:failure.category,terminalProofHash:evidenceHash,evidence:{verifier:"vercel-sdk-source-sealed-v1",
            verifiedAtMs:clock(),evidenceHash,evidenceRef:`vercel-session:${providerId}`}})};
        const handle=Object.freeze(Object.create(null));artifacts.set(handle,{attemptHash:metadataHash(attempt),artifact});return {receipt:s.handle,outcome:handle};
      }
      if(raw.byteLength>90276||raw.some(byte=>byte>127))throw Error("INVALID_PROTECTED_OUTPUT");
      const privateBank=await bank(attempt),native=attempt.policy.interface==="js-semantics-v1",
        projection=native?nativeInputProjection(privateBank):runnerInputProjection(privateBank);
      if(projection.suiteDigest!==attempt.policy.suiteDigest)throw Error("INVALID_RUNNER_SCHEDULE");
      const decoded=native?decodeAsciiNativeRunnerEnvelope(raw.toString("ascii"),s.input.inputDigest,projection.schedule,new Uint8Array()):
        decodeAsciiRunnerEnvelope(raw.toString("ascii"),s.input.inputDigest,projection.schedule,new Uint8Array());
      const outputs="observations" in decoded?decoded.observations:decoded.outputs,
        diagnosticDigest=createHash("sha256").update(decoded.diagnostics).digest("hex"),diagnosticByteLength=decoded.diagnostics.byteLength;
      const artifact:VerifiedOutcomeArtifact={metadata:outcomeSchema.parse({format:"v1",kind:"COMPLETE_CASE_BUNDLE",
        attemptId:attempt.attemptId,dispatchId:attempt.dispatchId,target:attempt.policy.target,imageId:attempt.policy.imageId,
        providerId,harnessHash:attempt.policy.harnessHash,protocolHash:attempt.policy.protocolHash,
        artifactRef:`vercel-session:${providerId}`,diagnosticDigest,diagnosticByteLength,
        rawByteLength:outputs.reduce((n,row)=>n+row.stdout.byteLength,0)+diagnosticByteLength,caseCount:outputs.length,
        byteDigest:metadataHash({cases:outputs.map(row=>[row.caseId,row.exitCode,createHash("sha256").update(row.stdout).digest("hex")]),diagnosticDigest,diagnosticByteLength}),
        evidence:{verifier:"vercel-sdk-source-sealed-v1",verifiedAtMs:clock(),evidenceHash:createHash("sha256").update(raw).digest("hex"),
          evidenceRef:`vercel-session:${providerId}`}}),outputs};
      const handle=Object.freeze(Object.create(null));artifacts.set(handle,{attemptHash:metadataHash(attempt),artifact});
      return {receipt:s.handle,outcome:handle};
    },
    async findDsaConsumedReceipt({attempt,deadlineMs,signal}){
      if(signal.aborted)throw Error("READBACK_DEADLINE");
      if(sessions.has(attempt.dispatchId))return own(attempt).handle;
      const handle=await driver.hydrateKnown(attempt,undefined,undefined,deadlineMs);
      if(signal.aborted||clock()>=deadlineMs)throw Error("READBACK_DEADLINE");
      sessions.set(attempt.dispatchId,{attempt:dsaAttemptSchema.parse(attempt),handle});return handle;
    },
  };
  const verifier:DsaProofVerifierPort={implementationRevision,dsaReadiness:report,
    receipt:fail,outcome:fail,finalCost:fail,finalCostDsa:fail,
    async receiptDsa(raw,attempt){return driver.receipt(raw as OwnedVercelSession,attempt);},
    async outcomeDsa(raw,attempt){
      if(raw===null||typeof raw!=="object")throw Error("INVALID_VERCEL_OUTCOME_PROVENANCE");
      const a=artifacts.get(raw);
      if(!a){
        let stopped;
        try{stopped=driver.cleanup(raw as VerifiedVercelCleanup);}catch{throw Error("INVALID_VERCEL_OUTCOME_PROVENANCE");}
        if(stopped.dispatchId!==attempt.dispatchId||stopped.attemptId!==attempt.attemptId||
          stopped.providerScopeHash!==attempt.policy.vercel?.providerScopeHash||attempt.policy.vercel.profileHash!==driver.profileHash)
          throw Error("INVALID_VERCEL_OUTCOME_PROVENANCE");
        return {metadata:outcomeSchema.parse({format:"v1",kind:"AUTHENTICATED_PHASE_FAILURE",origin:"PROVIDER_EXECUTION",
          attemptId:attempt.attemptId,dispatchId:attempt.dispatchId,target:attempt.policy.target,imageId:attempt.policy.imageId,
          providerId:stopped.sessionId,harnessHash:attempt.policy.harnessHash,protocolHash:attempt.policy.protocolHash,
          phase:"SUPERVISE",category:"INFRASTRUCTURE",terminalProofHash:stopped.evidenceHash,
          evidence:{verifier:"vercel-sdk-source-sealed-v1",verifiedAtMs:stopped.verifiedAtMs,evidenceHash:stopped.evidenceHash,
            evidenceRef:`vercel-session:${stopped.sessionId}`}})};
      }
      if(a.attemptHash!==metadataHash(attempt))throw Error("INVALID_VERCEL_OUTCOME_PROVENANCE");
      return {metadata:outcomeSchema.parse(a.artifact.metadata),outputs:a.artifact.outputs?.map(row=>({...row,stdout:Uint8Array.from(row.stdout)}))};
    },
  };
  const input:InputDeliveryPort={async deliverOnce({binding,raw}){
    const f=inputDeliverySchema.parse(binding),s=sessions.get(f.dispatchId);
    if(!s)throw Error("VERCEL_SESSION_READBACK_NOT_HYDRATED");
    // Retain the exact consumed input association even when the write ACK is lost.
    s.input=f;await driver.deliverOnce(s.handle,f,raw);
  }};
  return Object.freeze({provider:Object.freeze(provider),verifier:Object.freeze(verifier),input:Object.freeze(input),
    ownedSession:(a:DsaDispatchAttempt)=>own(a).handle});
}
