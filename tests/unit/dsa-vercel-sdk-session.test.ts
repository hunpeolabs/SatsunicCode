import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { loadPinnedVercelSdk } from "../../functions/src/execution/vercel-sdk";
import { createVercelSdkSessionDriver } from "../../functions/src/execution/vercel-sdk-session";
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
import { dsaAttemptSchema, qualifiedDsaPolicySchema, qualifiedDsaPolicyHash, metadataHash } from "../../functions/src/execution/proofs";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { vercelRequestBodyHash } from "../../functions/src/execution/vercel-transport";
import { vercelStartSchema } from "../../functions/src/execution/vercel-start";
import { inputDeliverySchema } from "../../functions/src/execution/input-delivery";
import { createVercelExecutionPorts } from "../../functions/src/execution/vercel-provider";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { nativeBankDigest, NATIVE_COMPARISON_REVISION, NATIVE_GRADER_REVISION } from "../../functions/src/execution/native-grader";
const directory = process.env.DSA_VERCEL_SDK_CANDIDATE;
const h = "a".repeat(64), at = Date.UTC(2026, 9, 14), sid = "session_owned", cmdId = "command_owned";
const target = { provider: "vercel-sandbox", firebaseProject: "satsuniccode", teamId: "team_inert", projectId: "prj_inert" };
const legacyProfile = vercelRunnerProfileSchema.parse({ format: "vercel-runner-profile-v1", target, sdkVersion: "3.8.0",
  imageReference: "owned/runner@sha256:" + h, imageDigest: h, entrypointHash: h, harnessHash: h, protocolHash: h,
  resourceProfileHash: h, startProtocolHash: h, region: "sin1", vcpus: 1, persistent: false, networkPolicy: "deny-all",
  ports: [], mounts: [], sessionTimeoutMs: 60000, learnerMemoryBytes: 536870912, memoryEnforcementRevision: h });
describe.each(["legacy", "whole-vm", "whole-vm-performance"])("%s resource policy", resourceModel=>{
if(legacyProfile.format!=="vercel-runner-profile-v1")throw Error("LEGACY_FIXTURE_REQUIRED");
const {learnerMemoryBytes:_legacyMemory,...base}=legacyProfile;
const profile=resourceModel==="legacy"?legacyProfile:vercelRunnerProfileSchema.parse({...base,
  format:resourceModel==="whole-vm-performance"?"vercel-runner-profile-v3":"vercel-runner-profile-v2",resourceModel:"whole-vm-v1",
  vcpus:resourceModel==="whole-vm-performance"?4:2,providerMemoryMb:resourceModel==="whole-vm-performance"?8192:4096,
  learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false});
function attempt(sourceHash=h,suiteDigest=h) {
  const ownerUid = "owned", requestId = randomUUID(), scope = vercelProviderScopeHash(target);
  const policy = qualifiedDsaPolicySchema.parse({ format: "v2", ownerUid, requestId, payloadHash: h, clientFingerprint: h,
    binding: { sourceHash, problemRevision: "owned-v1", testRevision: "sha256-" + suiteDigest, runtimeRevision: "owned-v1" },
    language: "python", interface: "json-solve-v1", suiteDigest, comparison: "exact-json-v1", comparisonRevision: JSON_COMPARISON_REVISION,
    graderRevision: "json-v1", imageId: h, entrypointHash: h, harnessHash: h, protocolHash: h, resourceProfileHash: h,
    preIoProfileHash: h, target, vercel: { sdkVersion: "3.8.0", providerScopeHash: scope, profileHash: vercelRunnerProfileHash(profile),
      startProtocolHash: h, memoryEnforcementRevision: h, imageReference: profile.imageReference },
    qualificationId: "inert", qualificationRevision: 1, policyRevision: h, verifiedAtMs: at - 1000, expiresAtMs: at + 60000,
    worstCostMicroUsd: 1000, dsa: { selection: { mode: "submit", problemRevision: "owned-v1",
      hashFormat: "dsa-public-artifact-v1", publicArtifactHash: h, interface: "json-solve-v1", language: "python" },
      registrationDigest: h, publicationEvidenceDigest: h } });
  const policyHash = qualifiedDsaPolicyHash(policy);
  return dsaAttemptSchema.parse({ format: "v2", coordinationOwner: "atomic-coordinator-v1", ownerUid, requestId,
    dispatchId: budgetDispatchId({ ownerUid, requestId }), attemptId: randomUUID(), permitSecretHash: h, policy, policyHash,
    dispatchQualification: { format: "v1", revision: 1, status: "QUALIFIED", policyHash, suiteDigest,
      comparisonRevision: policy.comparisonRevision, graderRevision: policy.graderRevision, runtimeRevision: "owned-v1", imageId: h,
      harnessHash: h, protocolHash: h, vercel: policy.vercel, dispatchFromMs: at - 1000, dispatchUntilMs: at + 60000 },
    claimAuthorityHash: h, originMonth: "2026-10", reservedMicroUsd: 1000, liabilityGenerationHash: h,
    claimedAtMs: at - 1, gateState: "CONSUMED", gateRevision: 1, consumeStarted: true, consumedAtMs: at });
}
const session = (status = "running") => ({ id: sid, memory: profile.vcpus*2048, vcpus: profile.vcpus, region: "sin1", timeout: 60000,
  status, requestedAt: at, startedAt: at, createdAt: at, updatedAt: at, cwd: "/opt/satscode", networkPolicy: { mode: "deny-all" } });
const command = () => ({ id: cmdId, name: "/usr/local/bin/python3.13", args: ["-I", "/opt/satscode/supervisor.py"],
  cwd: "/opt/satscode", sessionId: sid, exitCode: null, startedAt: at });
describe.runIf(Boolean(directory))("source-pinned SDK session driver; synthetic qualification and HTTP only", () => {
  it("accepts the provider's exact hostless VCR image on CREATE and cold read-only recovery",async()=>{
    const p={...profile,imageReference:`vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-json@sha256:${h}`},base=attempt(),
      policy=qualifiedDsaPolicySchema.parse({...base.policy,vercel:{...base.policy.vercel,profileHash:vercelRunnerProfileHash(p),imageReference:p.imageReference}}),
      policyHash=qualifiedDsaPolicyHash(policy),a=dsaAttemptSchema.parse({...base,policy,policyHash,
        dispatchQualification:{...base.dispatchQualification,policyHash,vercel:policy.vercel}}),name=`dsa-${a.dispatchId.slice(0,59)}`,
      sdk=await loadPinnedVercelSdk(directory),network=vi.fn(async()=>new Response(JSON.stringify({sandbox:{name,
        image:p.imageReference.slice('vcr.vercel.com/'.length),persistent:false,currentSessionId:sid,status:'running',createdAt:at,updatedAt:at},
        session:session(),routes:[],resumed:false}),
        {headers:{'content-type':'application/json'}})),
      driver=createVercelSdkSessionDriver({sdk,profile:p,token:'owned-opaque-fixture',network,clock:()=>at}),handle=await driver.createOnce(a),
      receipt=driver.receipt(handle,a),cold=createVercelSdkSessionDriver({sdk,profile:p,token:'owned-opaque-fixture',network,clock:()=>at});
    const recovered=await cold.hydrateKnown(a,receipt,undefined,at+15000);
    expect(cold.receipt(recovered,a).providerId).toBe(sid);expect(network).toHaveBeenCalledTimes(2);
  });
  it.each(["memory","vcpus"])("rejects mismatched %s in allocation readback",async(field)=>{
    const a=attempt(),sdk=await loadPinnedVercelSdk(directory),name=`dsa-${a.dispatchId.slice(0,59)}`;
    const network=vi.fn(async(_input,init)=>{
      expect(JSON.parse(String(init?.body)).resources).toEqual({vcpus:profile.vcpus});
      return new Response(JSON.stringify({sandbox:{name,image:profile.imageReference,persistent:false,
        currentSessionId:sid,status:"running",createdAt:at,updatedAt:at},routes:[],
        session:{...session(),[field]:field==="memory"?(profile.vcpus===1?4096:2048):(profile.vcpus===1?2:1)}}),
        {headers:{"content-type":"application/json"}});
    });
    const driver=createVercelSdkSessionDriver({sdk,profile,token:"inert-not-a-credential",network,clock:()=>at});
    await expect(driver.createOnce(a)).rejects.toThrow();
    expect(network).toHaveBeenCalledTimes(1);
  });
  it("rejects JWT/OIDC credentials before the SDK can invoke ambient refresh",async()=>{
    const sdk=await loadPinnedVercelSdk(directory),network=vi.fn(),jwt="e30."+Buffer.from(JSON.stringify({owner_id:"team_inert",project_id:"prj_inert"})).toString("base64url")+".signature";
    expect(()=>createVercelSdkSessionDriver({sdk,profile,token:jwt,network})).toThrow("AUTHORITY_UNAVAILABLE");
    expect(network).not.toHaveBeenCalled();
  });
  it.each(["COMPLETE","NATIVE","COMPILE_ERROR","FOREIGN_INPUT","MEMORY_LIMIT"])("private SDK ports verify protected %s across fresh worker instances",async(kind)=>{
    const source="owned-inert-source",raw="x",inputDigest=vercelRequestBodyHash(raw),
      bank=kind==="NATIVE"?{format:"dsa-native-bank-v1",binding:{slug:"owned-native",revision:"dsa-421-v1",interface:"js-semantics-v1",
        hashFormat:"dsa-public-artifact-v1",publicArtifactHash:h},mode:"submit",comparison:"native-trace-v1",comparisonRevision:NATIVE_COMPARISON_REVISION,
        programHash:h,cases:[{caseId:"case-0001",scenario:{},expected:[]}]}:
        {format:"dsa-json-bank-v1",problemRevision:"owned-v1",comparison:"exact-json-v1",comparisonRevision:JSON_COMPARISON_REVISION,
        cases:[{caseId:"case-0001",input:[],expected:false}]};
    let a=attempt(vercelRequestBodyHash(source),kind==="NATIVE"?nativeBankDigest(bank):fixtureBankDigest(bank));
    if(kind==="NATIVE"){
      const policy=qualifiedDsaPolicySchema.parse({...a.policy,language:"javascript",interface:"js-semantics-v1",comparison:"native-trace-v1",
        comparisonRevision:NATIVE_COMPARISON_REVISION,graderRevision:NATIVE_GRADER_REVISION,native:{observerHash:h,clockHash:h,schemaHash:h},
        binding:{...a.policy.binding,problemRevision:"dsa-421-v1"},dsa:{...a.policy.dsa,selection:{...a.policy.dsa.selection,
          problemRevision:"dsa-421-v1",interface:"js-semantics-v1",language:"javascript"}}}),policyHash=qualifiedDsaPolicyHash(policy);
      a=dsaAttemptSchema.parse({...a,policy,policyHash,dispatchQualification:{...a.dispatchQualification,policyHash,native:policy.native,
        comparisonRevision:policy.comparisonRevision,graderRevision:policy.graderRevision}});
    }
    const
      name=`dsa-${a.dispatchId.slice(0,59)}`,sdk=await loadPinnedVercelSdk(directory);
    const text=kind==="NATIVE"?"[]":"false",frame=Buffer.alloc(24+text.length);
    frame.write(kind==="NATIVE"?"DSAN0001":"DSAJ0001",0,"ascii");frame.writeUInt16BE(1,8);frame.writeUInt32BE(text.length,20);frame.write(text,24,"ascii");
    const output=`DSAB0001:${inputDigest}:${createHash("sha256").update(frame).digest("hex")}:${frame.toString("base64")}\n`;
    const payload={sandbox:{name,image:profile.imageReference,persistent:false,currentSessionId:sid,status:"running",createdAt:at,updatedAt:at},session:session(),routes:[]};
    const network=vi.fn(async(input,init)=>{
      const url=String(input),body=init?.body?JSON.parse(String(init.body)):undefined;
      if(url.includes("/fs/read")){
        if(body.path==="/run/feedcode/result")return ["COMPLETE","NATIVE"].includes(kind)?new Response(output,{headers:{"content-type":"application/octet-stream"}}):new Response(null,{status:404});
        return new Response(JSON.stringify({format:"feedcode-runner-phase-failure-v1",inputDigest:kind==="FOREIGN_INPUT"?h:inputDigest,
          phase:kind==="MEMORY_LIMIT"?"EXECUTE":"COMPILE",category:kind==="MEMORY_LIMIT"?"MEMORY_LIMIT":"COMPILE_ERROR"}),{headers:{"content-type":"application/octet-stream"}});
      }
      const observedCommand=kind==="NATIVE"?{...command(),args:["-I","/opt/satscode/native/main.py"]}:command();
      if(url.includes("/stdin"))return new Response(JSON.stringify({command:observedCommand,bytesWritten:body?.data||body?.close?1:0}),{headers:{"content-type":"application/json"}});
      if(url.includes("/cmd"))return new Response(JSON.stringify({command:observedCommand}),{headers:{"content-type":"application/json"}});
      if(init?.method==="GET")expect(new URL(url).searchParams.get("resume")).toBe("false");
      return new Response(JSON.stringify(payload),{headers:{"content-type":"application/json"}});
    });
    const driver=createVercelSdkSessionDriver({sdk,profile,token:"inert-not-a-credential",network,clock:()=>at+1}),
      ports=createVercelExecutionPorts({driver,implementationRevision:h,enabled:()=>true,readiness:()=>({kind:"UNAVAILABLE"}),fixtureBank:async()=>bank,clock:()=>at+1});
    const handle=await ports.provider.createDsaOnce!({attempt:a,source}),receipt=await ports.verifier.receiptDsa(handle,a);
    const start=vercelStartSchema.parse({format:"vercel-start-fence-v1",provider:"vercel-sandbox",ownerUid:a.ownerUid,requestId:a.requestId,
      attemptId:a.attemptId,dispatchId:a.dispatchId,providerScopeHash:driver.scopeHash,receiptHash:metadataHash(receipt),imageDigest:h,sessionId:sid,
      sandboxName:name,sourceHash:a.policy.binding.sourceHash,suiteDigest:a.policy.suiteDigest,runtimeProfileHash:driver.profileHash,
      commandBodyHash:driver.startCommandBodyHash(a),state:"CONSUMED",revision:1,preparedAtMs:at,changedAtMs:at+1,
      expiresAtMs:at+15000,consumptionId:randomUUID()});
    await ports.provider.startDsaOnce!({attempt:a,fence:start});
    const input=inputDeliverySchema.parse({format:"feedcode-input-delivery-v1",ownerUid:a.ownerUid,requestId:a.requestId,attemptId:a.attemptId,
      dispatchId:a.dispatchId,providerId:sid,providerScopeHash:driver.scopeHash,imageId:h,policyHash:a.policyHash,sourceHash:a.policy.binding.sourceHash,
      suiteDigest:a.policy.suiteDigest,inputDigest,receiptDigest:metadataHash({kind:"RECEIPT",data:receipt}),state:"CONSUMED",revision:1,
      preparedAtMs:at,changedAtMs:at+1,expiresAtMs:at+15000,consumptionId:randomUUID()});
    await ports.input.deliverOnce({binding:input,raw});
    const restartedDriver=createVercelSdkSessionDriver({sdk,profile,token:"inert-not-a-credential",network,clock:()=>at+1}),
      restarted=createVercelExecutionPorts({driver:restartedDriver,implementationRevision:h,enabled:()=>true,readiness:()=>({kind:"UNAVAILABLE"}),
        fixtureBank:async()=>bank,clock:()=>at+1,loadPersistedSession:async()=>({receipt,start:vercelStartSchema.parse({...start,state:"ACKNOWLEDGED",revision:2,commandId:cmdId}),
          input:inputDeliverySchema.parse({...input,state:"ACKNOWLEDGED",revision:2})})});
    const readsBefore=network.mock.calls.length;
    const read=restarted.provider.readDsaKnown!({attempt:a,providerId:sid,deadlineMs:at+15000,signal:new AbortController().signal});
    if(kind==="MEMORY_LIMIT"&&resourceModel!=="legacy"){await expect(read).rejects.toThrow("UNSUPPORTED_MEMORY_VERDICT");return;}
    if(kind==="FOREIGN_INPUT"){await expect(read).rejects.toThrow("INVALID_PROTECTED_FAILURE_INPUT");return;}
    const result=await read,verified=await restarted.verifier.outcomeDsa(result.outcome,a);
    expect(verified.metadata.kind).toBe(["COMPLETE","NATIVE"].includes(kind)?"COMPLETE_CASE_BUNDLE":"AUTHENTICATED_PHASE_FAILURE");
    if(["COMPLETE","NATIVE"].includes(kind))expect(Buffer.from(verified.outputs![0]!.stdout).toString()).toBe(text);
    await expect(restarted.verifier.outcomeDsa(JSON.parse(JSON.stringify(verified)),a)).rejects.toThrow("PROVENANCE");
    for(const [,init] of network.mock.calls.slice(readsBefore))if(init?.method==="POST")expect(JSON.parse(String(init.body))).toHaveProperty("path");
  });
  it.each([false,true])("hydrates a new worker with resume=false and rejects foreign session (%s)",async(foreign)=>{
    const a=attempt(),sdk=await loadPinnedVercelSdk(directory),name=`dsa-${a.dispatchId.slice(0,59)}`;
    const payload={sandbox:{name,image:profile.imageReference,persistent:false,currentSessionId:sid,status:"running",createdAt:at,updatedAt:at},session:session(),routes:[]};
    const createNetwork=vi.fn(async()=>new Response(JSON.stringify(payload),{headers:{"content-type":"application/json"}}));
    const first=createVercelSdkSessionDriver({sdk,profile,token:"inert-not-a-credential",network:createNetwork,clock:()=>at+1});
    const original=await first.createOnce(a),receipt=first.receipt(original,a);
    const reads: string[]=[];
    const readNetwork=vi.fn(async(input,init)=>{
      expect(init?.method).toBe("GET");reads.push(String(input));
      expect(new URL(String(input)).searchParams.get("resume")).toBe("false");
      expect(new URL(String(input)).searchParams.get("projectId")).toBe(profile.target.projectId);
      const data=foreign?{...payload,sandbox:{...payload.sandbox,currentSessionId:"session_foreign"},session:{...session(),id:"session_foreign"}}:payload;
      return new Response(JSON.stringify(data),{headers:{"content-type":"application/json"}});
    });
    const restarted=createVercelSdkSessionDriver({sdk,profile,token:"inert-not-a-credential",network:readNetwork,clock:()=>at+1});
    if(foreign){await expect(restarted.hydrateKnown(a,receipt,undefined,at+15000)).rejects.toThrow();}
    else{
      const recovered=await restarted.hydrateKnown(a,receipt,undefined,at+15000);
      expect(restarted.receipt(recovered,a)).toEqual(receipt);
      await expect(restarted.createOnce(a)).rejects.toThrow();
      const rawFence={format:"vercel-start-fence-v1",provider:"vercel-sandbox",ownerUid:a.ownerUid,requestId:a.requestId,attemptId:a.attemptId,
        dispatchId:a.dispatchId,providerScopeHash:restarted.scopeHash,receiptHash:metadataHash(receipt),imageDigest:h,sessionId:sid,sandboxName:name,
        sourceHash:h,suiteDigest:h,runtimeProfileHash:restarted.profileHash,commandBodyHash:restarted.startCommandBodyHash(a),state:"CONSUMED",
        revision:1,preparedAtMs:at,changedAtMs:at+1,expiresAtMs:at+15000,consumptionId:randomUUID()};
      await expect(restarted.startOnce(recovered,vercelStartSchema.parse(rawFence))).rejects.toThrow();
    }
    expect(readNetwork).toHaveBeenCalledTimes(1);expect(reads).toHaveLength(1);
  });
  it.each([undefined,1,3,4,5])("binds session mutations and prevents resend after lost ACK at stage %s", async (failureStage) => {
    const a = attempt(); let stage = 0;
    const network = vi.fn(async () => {
      const n = stage++, data = n === 0 ? { sandbox: { name: `dsa-${a.dispatchId.slice(0, 59)}`, image: profile.imageReference,
        persistent: false, currentSessionId: sid, status: "running", createdAt: at, updatedAt: at }, session: session(), routes: [] } :
        n === 1 ? { command: command() } : n < 5 ? { command: command(), bytesWritten: n === 2 ? 0 : 1 } : { session: session("stopped") };
      if(n === failureStage) throw Error("OWNED_LOST_ACK");
      return new Response(JSON.stringify(data), { headers: { "content-type": "application/json" } });
    });
    const driver = createVercelSdkSessionDriver({ sdk: await loadPinnedVercelSdk(directory), profile,
      token: "inert-not-a-credential", network, clock: () => at + 1 });
    const owned = await driver.createOnce(a), receipt = driver.receipt(owned, a);
    expect(() => driver.receipt(Object.freeze({}) as typeof owned, a)).toThrow();
    await expect(driver.createOnce(a)).rejects.toThrow(); expect(network).toHaveBeenCalledTimes(1);
    const fence = vercelStartSchema.parse({ format: "vercel-start-fence-v1", provider: "vercel-sandbox", ownerUid: a.ownerUid,
      requestId: a.requestId, attemptId: a.attemptId, dispatchId: a.dispatchId, providerScopeHash: driver.scopeHash,
      receiptHash: metadataHash(receipt), imageDigest: h, sessionId: sid, sandboxName: `dsa-${a.dispatchId.slice(0, 59)}`,
      sourceHash: h, suiteDigest: h, runtimeProfileHash: driver.profileHash, commandBodyHash: driver.startCommandBodyHash(a),
      state: "CONSUMED", revision: 1, preparedAtMs: at, changedAtMs: at + 1, expiresAtMs: at + 15000, consumptionId: randomUUID() });
    if(failureStage === 1) {
      await expect(driver.startOnce(owned,fence)).rejects.toThrow("VERCEL_START_UNCERTAIN");
      await expect(driver.startOnce(owned,fence)).rejects.toThrow();
      expect(network).toHaveBeenCalledTimes(2); return;
    }
    expect(await driver.startOnce(owned, fence)).toBe(cmdId); await expect(driver.startOnce(owned, fence)).rejects.toThrow();
    const input = inputDeliverySchema.parse({ format: "feedcode-input-delivery-v1", ownerUid: a.ownerUid, requestId: a.requestId,
      attemptId: a.attemptId, dispatchId: a.dispatchId, providerId: sid, providerScopeHash: driver.scopeHash, imageId: h,
      policyHash: a.policyHash, sourceHash: h, suiteDigest: h, inputDigest: vercelRequestBodyHash("x"), receiptDigest: metadataHash({ kind: "RECEIPT", data: receipt }),
      state: "CONSUMED", revision: 1, preparedAtMs: at, changedAtMs: at + 1, expiresAtMs: at + 15000, consumptionId: randomUUID() });
    if(failureStage === 3 || failureStage === 4) {
      await expect(driver.deliverOnce(owned,input,"x")).rejects.toThrow("VERCEL_INPUT_UNCERTAIN");
      await expect(driver.deliverOnce(owned,input,"x")).rejects.toThrow();
      expect(network).toHaveBeenCalledTimes(failureStage+1); return;
    }
    await driver.deliverOnce(owned, input, "x"); await expect(driver.deliverOnce(owned, input, "x")).rejects.toThrow();
    const stopFence = { format: "vercel-cleanup-fence-v1" as const, dispatchId: a.dispatchId,
      attemptId: a.attemptId, providerScopeHash: driver.scopeHash, receiptHash: metadataHash(receipt), sessionId: sid,
      consumptionId: randomUUID(), state: "CONSUMED" as const, consumedAtMs: at, expiresAtMs: at + 15000 };
    if(failureStage === 5) {
      await expect(driver.stopOnce(owned,stopFence)).rejects.toThrow("VERCEL_STOP_UNCERTAIN");
      await expect(driver.stopOnce(owned,stopFence)).rejects.toThrow();
      expect(network).toHaveBeenCalledTimes(6); return;
    }
    const cleanup = await driver.stopOnce(owned, stopFence);
    expect(driver.cleanup(cleanup)).toMatchObject({ sessionId: sid, dispatchId: a.dispatchId });
    expect(() => driver.cleanup(Object.freeze({}) as typeof cleanup)).toThrow(); expect(network).toHaveBeenCalledTimes(6);
  });
});

});
