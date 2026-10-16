import { createHash,randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { afterEach,describe,expect,it,vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { loadDsaRuntime } from "../../functions/src/dsa-runtime";
import { runDsaRuntimeQueue,dsaRuntimeCleanupDue,dsaRuntimeErrorCategory,dsaRuntimeTimingSummary,dispatchDsaExecutionV1,recoverDsaExecutionsV1 } from "../../functions/src/dsa-runtime-workers";
import * as runtimeModule from "../../functions/src/dsa-runtime";
import * as sourceModule from "../../functions/src/dsa-runtime-source";
import { createDsaPrivatePayload } from "../../functions/src/execution/dsa-identity";
import { ExecutionCoordinator } from "../../functions/src/execution/coordinator";
import { metadataHash,dsaFixedPolicySchema,qualifiedDsaFixedPolicyHash } from "../../functions/src/execution/proofs";
import { dsaExecutionRegistrationDigest } from "../../functions/src/execution/registration";
import { vercelRunnerProfileSchema,vercelRunnerProfileHash,vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
import { artifactHashInput,parseDsaPublicArtifact,PUBLIC_ARTIFACT_HASH_FORMAT } from "../../packages/contracts/src/dsa-public";
import generated from "../../functions/src/execution/public-artifacts.generated.json";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { verifyDsaRuntimeSourceFiles } from "../../functions/src/dsa-runtime-source";
import { mkdtempSync,mkdirSync,writeFileSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const require=createRequire(import.meta.url),
  sha=(s:string)=>createHash("sha256").update(s).digest("hex"),at=Date.UTC(2026,9,14,20);
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();});
function seed(vcpus=2){
  // Synthetic qualification records in a private in-memory read-only test map.
  // No record here is written to Firebase or provider authority.
  const profile=vercelRunnerProfileSchema.parse({format:vcpus===4?"vercel-runner-profile-v3":"vercel-runner-profile-v2",resourceModel:"whole-vm-v1",
      target:{provider:"vercel-sandbox",firebaseProject:"satsuniccode",teamId:"team_dtLGNjdUdVHnPLE22vOJlugW",projectId:"prj_4AsB83CJcDdimYUe6aqieEoOWoIt"},
      sdkVersion:"3.8.0",imageReference:`registry.example/test@sha256:${sha("test-image")}`,imageDigest:sha("test-image"),
      entrypointHash:sha("entrypoint"),harnessHash:sha("harness"),protocolHash:sha("protocol"),resourceProfileHash:sha("resources"),
      startProtocolHash:sha("start"),region:"sin1",vcpus,providerMemoryMb:vcpus*2048,persistent:false,networkPolicy:"deny-all",ports:[],mounts:[],
      sessionTimeoutMs:60000,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false,memoryEnforcementRevision:sha("memory-policy")}),
    artifact=parseDsaPublicArtifact(generated.artifacts.find(a=>a.interface==="json-solve-v1"&&"python" in a.starters)!);
  if(artifact.interface!=="json-solve-v1")throw Error("JSON_FIXTURE_REQUIRED");
  const binding={slug:artifact.slug,revision:artifact.revision,interface:artifact.interface,
      hashFormat:PUBLIC_ARTIFACT_HASH_FORMAT,publicArtifactHash:sha(artifactHashInput(artifact))},
    suiteDigest=sha("synthetic-private-bank"),policy=dsaFixedPolicySchema.parse({
      format:"v2",binding:{problemRevision:artifact.revision,testRevision:"sha256-"+suiteDigest,runtimeRevision:"test-python-v1"},
      language:"python",interface:"json-solve-v1",suiteDigest,comparison:artifact.comparison,
      comparisonRevision:JSON_COMPARISON_REVISION,graderRevision:"json-grader-v1",imageId:profile.imageDigest,
      entrypointHash:profile.entrypointHash,harnessHash:profile.harnessHash,protocolHash:profile.protocolHash,
      resourceProfileHash:profile.resourceProfileHash,preIoProfileHash:sha("pre-io"),target:profile.target,
      qualificationId:"synthetic-submit",qualificationRevision:1,policyRevision:sha("policy"),verifiedAtMs:at-1000,
      expiresAtMs:at+60000,worstCostMicroUsd:1000,
      vercel:{sdkVersion:"3.8.0",providerScopeHash:vercelProviderScopeHash(profile.target),profileHash:vercelRunnerProfileHash(profile),
        startProtocolHash:profile.startProtocolHash,memoryEnforcementRevision:profile.memoryEnforcementRevision,imageReference:profile.imageReference},
      dsa:{selection:{problemRevision:artifact.revision,hashFormat:binding.hashFormat,publicArtifactHash:binding.publicArtifactHash,
        interface:artifact.interface,language:"python",mode:"submit"},registrationDigest:sha("placeholder"),publicationEvidenceDigest:sha("publication")}}),
    row={format:"dsa-execution-registration-v1",publicBinding:binding,exampleCount:artifact.examples.length,policy};
  policy.dsa.registrationDigest=dsaExecutionRegistrationDigest(row);
  const qualification={format:"feedcode-runtime-profile-qualification-v1",status:"QUALIFIED",profileHash:vercelRunnerProfileHash(profile),
    implementationRevision:sha("implementation"),evidenceHash:sha("synthetic-evidence"),qualifiedAtMs:at-1000,expiresAtMs:at+60000},
    qid=metadataHash(qualification),shard={format:"feedcode-runtime-registration-shard-v1",entries:[row]},sid=metadataHash(shard),
    manifest={format:"feedcode-runtime-manifest-v1",implementationRevision:sha("implementation"),enabled:true,expiresAtMs:at+60000,
      profiles:[{profile,qualificationHash:qid}],registrationShards:[sid],limits:{daily:20,concurrent:1}},revision=metadataHash(manifest),
    values=new Map<string,unknown>([[`executionRuntimeManifests/${revision}`,manifest],
      [`executionRuntimeQualifications/${qid}`,qualification],[`executionRuntimeRegistrationShards/${sid}`,shard]]),reads:string[]=[],
    db={doc:(path:string)=>({get:async()=>{reads.push(path);return {data:()=>structuredClone(values.get(path))};}})} as unknown as Firestore;
  return {db,values,reads,revision,manifest,row,qualification,qid,sid};
}
describe("source-bound runtime loader; synthetic records only, no SDK or provider calls",()=>{
  it.each([2,4])("loads %i-vCPU exact source registration and readiness, then expires without granting a mutation port",async(vcpus)=>{
    const s=seed(vcpus);let now=at;const runtime=await loadDsaRuntime(s.db,s.revision,()=>now,false,{revision:sha("implementation"),compatibleImplementationRevisions:[]}),fixed=qualifiedDsaFixedPolicyHash(s.row.policy);
    expect(runtime.executions.lookup(s.row.policy.dsa.selection)).not.toBeNull();
    expect(runtime.readiness(fixed,now).kind).toBe("READY");
    expect(runtime.readiness(sha("foreign-policy"),now)).toEqual({kind:"UNAVAILABLE"});
    now+=30000;expect(runtime.enabled()).toBe(false);expect(runtime.readiness(fixed,now)).toEqual({kind:"UNAVAILABLE"});
    expect(s.reads.every(path=>path.startsWith("executionRuntime"))).toBe(true);
  });
  it("rejects changed manifest, qualification and shard bytes before admission",async()=>{
    for(const target of ["manifest","qualification","shard"]){const s=seed();
      const key=target==="manifest"?`executionRuntimeManifests/${s.revision}`:target==="qualification"?
        `executionRuntimeQualifications/${s.qid}`:`executionRuntimeRegistrationShards/${s.sid}`;
      s.values.set(key,{...(s.values.get(key) as object),unexpected:true});
      await expect(loadDsaRuntime(s.db,s.revision,()=>at,false,{revision:sha("implementation"),compatibleImplementationRevisions:[]})).rejects.toThrow();}
  });
  it("permits historical profile reads only in recovery mode and never reports admission readiness",async()=>{
    const s=seed(),runtime=await loadDsaRuntime(s.db,s.revision,()=>at+70000,true,{revision:sha("implementation"),compatibleImplementationRevisions:[]});
    expect(runtime.enabled()).toBe(false);
    expect(runtime.readiness(qualifiedDsaFixedPolicyHash(s.row.policy),at+70000)).toEqual({kind:"UNAVAILABLE"});
    await expect(loadDsaRuntime(s.db,s.revision,()=>at+70000,false,{revision:sha("implementation"),compatibleImplementationRevisions:[]})).rejects.toThrow();
  });
  it("rejects duplicate shard IDs even within one fetch batch",async()=>{
    const s=seed(),manifest={...s.manifest,registrationShards:[s.sid,s.sid]},revision=metadataHash(manifest);
    s.values.set(`executionRuntimeManifests/${revision}`,manifest);
    await expect(loadDsaRuntime(s.db,revision,()=>at,false,{revision:sha("implementation"),compatibleImplementationRevisions:[]})).rejects.toThrow("INVALID_EXECUTION_REGISTRATION");
  });
  it("does not admit an arbitrary implementation revision or unreviewed recovery compatibility",async()=>{
    const s=seed(),identity={revision:sha("different-source"),compatibleImplementationRevisions:[]};
    await expect(loadDsaRuntime(s.db,s.revision,()=>at,false,identity)).rejects.toThrow("DSA_DEPLOYED_SOURCE_MISMATCH");
    await expect(loadDsaRuntime(s.db,s.revision,()=>at,true,identity)).rejects.toThrow("DSA_DEPLOYED_SOURCE_MISMATCH");
    const runtime=await loadDsaRuntime(s.db,s.revision,()=>at,true,
      {...identity,compatibleImplementationRevisions:[sha("implementation")]});
    expect(runtime.enabled()).toBe(false);
  });
});
describe("compiled source binding",()=>{
  it("round-trips the CI generator and rejects changed deployed bytes",()=>{
    const root=mkdtempSync(join(tmpdir(),"feedcode-runtime-seal-test-"));
    try{
      mkdirSync(join(root,"functions/src"),{recursive:true});
      for(const name of ["dsa-callables","dsa-runtime","dsa-runtime-workers","dsa-runtime-source","dsa-runtime-credential",...Array.from({length:16},(_,i)=>"fixture-"+i)])
        writeFileSync(join(root,"functions/src",name+".js"),"// Inert compiled-source fixture only.\n");
      const {generate}=require("../../scripts/feedcode-vercel-runtime-seal.cjs"),seal=generate(root);
      expect(verifyDsaRuntimeSourceFiles(root,seal.implementationRevision).revision).toBe(seal.implementationRevision);
      writeFileSync(join(root,"functions/src/unsealed-extra.js"),"// unsealed\n");
      expect(()=>verifyDsaRuntimeSourceFiles(root,seal.implementationRevision)).toThrow("DSA_DEPLOYED_SOURCE_MISMATCH");
      rmSync(join(root,"functions/src/unsealed-extra.js"));
      writeFileSync(join(root,"functions/src/dsa-runtime.js"),"// changed\n");
      expect(()=>verifyDsaRuntimeSourceFiles(root,seal.implementationRevision)).toThrow("DSA_DEPLOYED_SOURCE_MISMATCH");
    }finally{rmSync(root,{recursive:true,force:true});}
  });
});
describe("queue entry without runtime or provider authority",()=>{
  it("binds exactly the two worker exports to the dedicated runtime principal",()=>{
    for(const worker of [dispatchDsaExecutionV1,recoverDsaExecutionsV1])
      expect(worker.__endpoint.serviceAccountEmail).toBe("release-runner-runtime@satsuniccode.iam.gserviceaccount.com");
  });
  it.each(["new", "disabled"])("keeps a consumed dispatch on its original manifest after rollout %s, before any credential read",async state=>{
    const s=seed(),currentRevision=state==="new"?sha("new-deployment"):"",sourceIdentity={revision:sha("source"),compatibleImplementationRevisions:[]};
    vi.stubEnv("DSA_VERCEL_RUNTIME_REVISION",currentRevision);
    vi.spyOn(sourceModule,"getDsaRuntimeSourceIdentity").mockReturnValue(sourceIdentity);
    const load=vi.spyOn(runtimeModule,"loadDsaRuntime").mockRejectedValue(Error("STOP_BEFORE_CREDENTIAL")),
      requestId=randomUUID(),ownerUid="synthetic-owner",dispatchId=budgetDispatchId({ownerUid,requestId}),
      policy=s.row.policy,request={...policy.dsa.selection,schemaVersion:"dsa-execution-v1",requestId,source:"Inert fixture only"},
      resolved={selection:policy.dsa.selection,registrationDigest:policy.dsa.registrationDigest,
        publicationEvidenceDigest:policy.dsa.publicationEvidenceDigest,testRevision:policy.binding.testRevision,runtimeRevision:policy.binding.runtimeRevision},
      now=Date.now(),payload=createDsaPrivatePayload(ownerUid,request,resolved,now,sha("liability")),
      queue={format:"dsa-dispatch-queue-v1",ownerUid,requestId,dispatchId,payloadHash:sha("payload"),clientFingerprint:payload.clientFingerprint,
        createdAtMs:now,expiresAtMs:now+20000},task={format:"feedcode-runtime-recovery-task-v1",dispatchId,runtimeRevision:s.revision,
        profileHash:policy.vercel!.profileHash,registrationDigest:policy.dsa.registrationDigest,state:"PENDING"},
      rows=new Map<string,unknown>([[`executionDispatchQueue/${dispatchId}`,queue],[`executionPayloads/${dispatchId}`,payload],
        [`executionRuntimeRecoveryTasks/${dispatchId}`,task]]),
      db={doc:(path:string)=>({get:async()=>({exists:rows.has(path),data:()=>rows.get(path)})})} as unknown as Firestore,token=vi.fn(()=>"never");
    await expect(runDsaRuntimeQueue(db,dispatchId,token,state==="disabled")).rejects.toThrow("STOP_BEFORE_CREDENTIAL");
    expect(load).toHaveBeenCalledWith(db,s.revision,Date.now,true,sourceIdentity);
    expect(load.mock.calls.every(call=>call[1]===s.revision)).toBe(true);expect(token).not.toHaveBeenCalled();
  });
  it("does not stop live nonterminal work and opens cleanup only at lifetime plus readback allowance",()=>{
    expect(dsaRuntimeCleanupDue("PENDING",at,60000,at+74999)).toBe(false);
    expect(dsaRuntimeCleanupDue("PENDING",at,60000,at+75000)).toBe(true);
    expect(dsaRuntimeCleanupDue("PENDING",undefined,60000,at+90000)).toBe(false);
    expect(dsaRuntimeCleanupDue("PENDING",at,60000,at-1)).toBe(false);
    expect(dsaRuntimeCleanupDue("TERMINAL",at,60000,at+1000)).toBe(true);
  });
  it("maps private raw dependency errors to bounded operator categories",()=>{
    expect(dsaRuntimeErrorCategory(Error("secret/source/request-private-data"))).toBe("RECOVERY_DEPENDENCY_UNAVAILABLE");
    expect(dsaRuntimeErrorCategory(Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE"))).toBe("RUNTIME_OR_CREDENTIAL_UNAVAILABLE");
    expect(dsaRuntimeErrorCategory(Error("DSA_DEPLOYED_SOURCE_MISMATCH"))).toBe("DEPLOYED_SOURCE_MISMATCH");
  });
  it("reports measured server milliseconds/seconds with fixed phases and excludes arbitrary payload fields",()=>{
    const report=dsaRuntimeTimingSummary({timing:{totalMs:1250,totalSeconds:1.25,phasesMs:{dispatch:800,cleanup:10}},
      source:"never log",providerId:"never log"},1500);
    expect(report).toEqual({scope:"SERVER_WORKER_ONLY_NOT_CLIENT_E2E",workerInvocationMs:1500,workerInvocationSeconds:1.5,
      work:{totalMs:1250,totalSeconds:1.25,phasesMs:{dispatch:800,cleanup:10}}});
    expect(dsaRuntimeTimingSummary({timing:{totalMs:1,totalSeconds:0.001,phasesMs:{secret:"never log"}}},2)).not.toHaveProperty("work");
  });
  it("does not read credentials, SDK or store when no runtime is explicitly deployed",async()=>{
    vi.stubEnv("DSA_VERCEL_RUNTIME_REVISION","");const token=vi.fn(()=>"never");
    expect(await runDsaRuntimeQueue({} as Firestore,sha("queue"),token)).toEqual({status:"RUNTIME_UNAVAILABLE"});
    expect(token).not.toHaveBeenCalled();
  });
  it("expires a missed pre-dispatch job before obtaining a provider credential",async()=>{
    vi.stubEnv("DSA_VERCEL_RUNTIME_REVISION",sha("runtime"));const requestId=randomUUID(),base={ownerUid:"synthetic-owner",requestId},
      dispatchId=budgetDispatchId(base),queue={format:"dsa-dispatch-queue-v1",...base,dispatchId,payloadHash:sha("payload"),
        clientFingerprint:sha("client"),createdAtMs:Date.now()-40000,expiresAtMs:Date.now()-10001},token=vi.fn(()=>"never"),
      expire=vi.spyOn(ExecutionCoordinator.prototype,"expireDsaScheduled").mockResolvedValue({schemaVersion:"dsa-execution-cancel-v1",kind:"NOT_FOUND",requestId}),
      db={doc:()=>({get:async()=>({data:()=>queue})})} as unknown as Firestore;
    expect(await runDsaRuntimeQueue(db,dispatchId,token,true)).toEqual({status:"NOT_FOUND"});
    expect(expire).toHaveBeenCalledWith(dispatchId);expect(token).not.toHaveBeenCalled();
  });
});
