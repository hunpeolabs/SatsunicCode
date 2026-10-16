import { createHash, randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Firestore, Transaction, DocumentReference } from "firebase-admin/firestore";
import { dsaExecutionActor, type DsaCallableInput } from "../../functions/src/execution/actor";
import { createDsaExecutionApi, nextDsaReadRate, dsaExecutionError } from "../../functions/src/execution/api";
import { createDsaDispatchWorker } from "../../functions/src/execution/dispatch-worker";
import { createInputDeliveryWorker } from "../../functions/src/execution/input-delivery-worker";
import { createRunSubmitRecovery } from "../../functions/src/execution/recovery";
import { ExecutionCoordinator, type DsaCreationHandle } from "../../functions/src/execution/coordinator";
import { ExecutionController, captureExecutionProvider, type ConfiguredExecutionProvider } from "../../functions/src/execution/controller";
import { ProofAuthority, metadataHash, qualifiedDsaFixedPolicyHash, qualifiedDsaPolicyHash, dsaFixedPolicySchema,
  receiptSchema, outcomeSchema, costSchema, dsaAttemptSchema, attemptSchema, type DsaProofVerifierPort, type VerifiedOutcomeArtifact } from "../../functions/src/execution/proofs";
import { buildDsaExecutionRegistration, dsaExecutionRegistrationDigest, resolveDsaRegistrationInTransaction } from "../../functions/src/execution/registration";
import { dsaExecutionIdentity, dsaExecutionClientFingerprint, dsaExecutionContext } from "../../functions/src/execution/dsa-identity";
import { dsaPublicationEvidenceDigest, type DsaRegistrationPort } from "../../functions/src/studio-dsa";
import { dsaPublicationPair, studioDsaPublication } from "../../packages/domain/src/studio-dsa";
import { parseDsaPublicArtifact, artifactHashInput } from "../../packages/contracts/src/dsa-public";
import { dsaExecutionInputSchema } from "../../packages/contracts/src/execution";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
import { createVercelCleanupStore } from "../../functions/src/execution/vercel-cleanup-store";
import type { VerifiedVercelCleanup } from "../../functions/src/execution/vercel-sdk-session";
import { createVercelRecoveryLoader } from "../../functions/src/execution/vercel-recovery-store";
import { createVercelQualificationBudget } from "../../functions/src/execution/vercel-qualification-budget";
import { loadPinnedVercelSdk } from "../../functions/src/execution/vercel-sdk";
import { runVercelQualificationFixture,runVercelQualificationSmoke,qualificationSmokePurpose } from "../../functions/src/execution/vercel-qualification-entry";
import { vercelRunnerProfileHash as importProfileHash,vercelRunnerProfileSchema } from "../../functions/src/execution/vercel-identity";
import {qualificationFixtureManifest,resolveQualificationFixture,qualificationFixturePurpose} from '../../functions/src/execution/vercel-qualification-fixtures';
const at = Date.UTC(2026, 9, 13, 12), owner = "api-synthetic-owner", sha = (c = "a") => c.repeat(64);
afterEach(()=>vi.restoreAllMocks());
const artifact = parseDsaPublicArtifact({ slug: "synthetic-dsa", revision: "dsa-001-v1", interface: "json-solve-v1",
  title: { en: "Synthetic test", vi: "Kiểm thử giả lập" }, topic: "Arrays", difficulty: "Easy", comparison: "exact-json-v1",
  statement: { en: "Data-only fixture.", vi: "Dữ liệu kiểm thử." }, constraints: { en: "Bounded fixture.", vi: "Dữ liệu giới hạn." },
  examples: [{ input: [], output: false }, { input: [1], output: false }, { input: [1, 1], output: true }],
  hints: [{ en: "Inert.", vi: "Không thực thi." }], solution: { en: "Synthetic explanation.", vi: "Giải thích giả lập." },
  starters: { python: "inert", javascript: "inert", typescript: "inert", java: "inert" },
  authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED", gradingAvailable: false });
const publicBinding = { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
  hashFormat: "dsa-public-artifact-v1" as const, publicArtifactHash: createHash("sha256").update(artifactHashInput(artifact)).digest("hex") };
const publications: DsaRegistrationPort = { get(binding) {
  if (metadataHash(binding) !== metadataHash(publicBinding)) throw Error("UNREGISTERED_DSA_BINDING");
  return { binding, title: artifact.title, difficulty: "Easy", languages: ["python", "javascript", "typescript", "java"] };
} };
const pair = dsaPublicationPair.parse({ format: "dsa-publication-pair-v1", binding: publicBinding,
  versions: { en: "api-en--1", vi: "api-vi--1" }, publishedAtMs: at });
const publication = (locale: "en" | "vi") => studioDsaPublication.parse({ id: `api-${locale}`, revision: 1, publishedAtMs: at, dependencies: [],
  input: { format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: artifact.slug, locale,
    binding: publicBinding, title: artifact.title[locale], difficulty: "Easy", rights: "Synthetic rights", outcome: "Synthetic learning outcome", relatedIds: [] } });
const publicationDigest = dsaPublicationEvidenceDigest(pair, publication("en"), publication("vi"));
const bank = { format: "dsa-json-bank-v1", problemRevision: artifact.revision, comparison: "exact-json-v1", comparisonRevision: JSON_COMPARISON_REVISION,
  cases: [{ caseId: "case-0001", input: [], expected: false }] };
function request(mode: "run" | "submit" = "submit", requestId = randomUUID()) {
  return dsaExecutionInputSchema.parse({ schemaVersion: "dsa-execution-v1", problemRevision: artifact.revision,
    hashFormat: publicBinding.hashFormat, publicArtifactHash: publicBinding.publicArtifactHash, interface: artifact.interface,
    language: "python", mode, requestId, source: "INERT. No source evaluation.", ...(mode === "run" ? { publicExampleOrdinal: 0 } : {}) });
}
function entry(mode: "run" | "submit" = "submit") {
  const policy = dsaFixedPolicySchema.parse({ format: "v2", binding: { problemRevision: artifact.revision,
    testRevision: "sha256-" + fixtureBankDigest(bank), runtimeRevision: "python-synthetic-v1" }, language: "python", interface: "json-solve-v1",
    suiteDigest: fixtureBankDigest(bank), comparison: "exact-json-v1", comparisonRevision: JSON_COMPARISON_REVISION,
    graderRevision: "json-grader-v1", imageId: "synthetic-image", entrypointHash: sha(), harnessHash: sha("b"), protocolHash: sha("c"),
    resourceProfileHash: sha("d"), preIoProfileHash: sha("e"), target: { workspace: "hunpeo97", environment: "main", app: "synthetic-api", productionProject: "satsuniccode" },
    qualificationId: `synthetic-${mode}`, qualificationRevision: 1, policyRevision: sha(mode === "run" ? "b" : "f"),
    verifiedAtMs: at - 1000, expiresAtMs: at + 60000, worstCostMicroUsd: 1000,
    dsa: { selection: dsaExecutionContext(request(mode)), registrationDigest: sha("0"), publicationEvidenceDigest: publicationDigest } });
  const row = { format: "dsa-execution-registration-v1" as const, publicBinding, exampleCount: 3, policy };
  policy.dsa.registrationDigest = dsaExecutionRegistrationDigest(row); return row;
}
function testPorts(clock: () => number) {
  let enabled = true, providerCalls = 0;
  const readiness = (hash: string, time: number) => enabled ? { kind: "READY" as const, implementationRevision: sha("1"),
    policyHash: hash, observedAtMs: time, expiresAtMs: time + 1000 } : { kind: "UNAVAILABLE" as const };
  const fail = async (): Promise<never> => { throw Error("LEGACY_PORT_MUST_NOT_RUN"); };
  const verifier: DsaProofVerifierPort = { implementationRevision: sha("1"), dsaReadiness: readiness,
    receipt: fail, outcome: fail, finalCost: fail, receiptDsa: async raw => receiptSchema.parse(raw),
    outcomeDsa: async raw => { const a = raw as VerifiedOutcomeArtifact; return { metadata: outcomeSchema.parse(a.metadata), ...(a.outputs ? { outputs: a.outputs } : {}) }; },
    finalCostDsa: async raw => costSchema.parse(raw) };
  const provider: ConfiguredExecutionProvider = { available: true, implementationRevision: sha("1"), dsaReadiness: readiness,
    createOnce: fail, readKnown: fail, readDsaKnown: async () => ({}), createDsaOnce: async ({ attempt }) => { providerCalls++;
      return { format: "v1", attemptId: attempt.attemptId, dispatchId: attempt.dispatchId, target: attempt.policy.target,
        imageId: attempt.policy.imageId, providerId: "sb-synthetic123", responseIdentityHash: sha(), evidence: evidence(clock()) }; } };
  return { verifier, provider, disable() { enabled = false; }, calls: () => providerCalls };
}
function evidence(now: number) { return { verifier: "synthetic-only", verifiedAtMs: now, evidenceHash: sha(), evidenceRef: "test/inert" }; }
function seedData() {
  const rows = [entry("run"), entry("submit")];
  const values = new Map<string, unknown>([
    [`publicDsaBindings/${artifact.slug}--${artifact.revision}`, pair], ["publicStudioVersions/api-en--1", publication("en")], ["publicStudioVersions/api-vi--1", publication("vi")],
    ["executionBudgetAuthority/runner-main", { workspace: "hunpeo97", environment: "main", enabled: true, revision: sha(), billingMonth: "2026-10", verifiedAtMs: at - 1000,
      expiresAtMs: at + 60000, totalUsageLimitMicroUsd: 42000000, netSpendLimitMicroUsd: 12000000, ledgerLimitMicroUsd: 42000000, untrackedUsageMicroUsd: 0 }],
    ["executionBudgetMonths/2026-10", { month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha() }],
    ["executionAdmissionControl/runner-main", { format: "v1", revision: 1, enabled: true, overrunLatched: false }],
    ["executionLiabilities/runner-main", { format: "v1", generationHash: sha(), revision: 1, openByOriginMonth: {}, allocationReviewRevision: 0 }],
    ["executionLiabilityAuthority/runner-main", { format: "v1", generationHash: sha(), coveredBillingMonth: "2026-10", coverage: "COMPLETE", externalUnknownResolved: true,
      externalEvidenceHash: sha(), clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha(), periodExpenseEvidenceHash: sha(), verifiedAtMs: at - 1000, expiresAtMs: at + 60000 }],
    ["executionResultIntegrity/current", { format: "v1", revision: 1, mode: "OPEN" }],
  ]);
  for (const row of rows) { const p = row.policy; values.set(`executionQualifications/${p.qualificationId}`, {
    format: "v1", revision: 1, status: "QUALIFIED", policyHash: qualifiedDsaFixedPolicyHash(p), suiteDigest: p.suiteDigest,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, runtimeRevision: p.binding.runtimeRevision, imageId: p.imageId,
    harnessHash: p.harnessHash, protocolHash: p.protocolHash, dispatchFromMs: at - 1000, dispatchUntilMs: at + 60000 }); }
  return { rows, values, executions: buildDsaExecutionRegistration(rows, new Map([[artifact.revision, artifact]]), publications) };
}
/** Synthetic sequential store: no concurrency/Firestore claim is made by these unit cases. */
class MemoryStore {
  values = new Map<string, unknown>(); ackLost = false; retryCallback = false; afterBody?: () => void;
  doc(path: string): DocumentReference { return { path, get:async()=>({exists:this.values.has(path),data:()=>structuredClone(this.values.get(path))}),collection: (name: string) => ({ doc: (id: string) => this.doc(`${path}/${name}/${id}`) }) } as unknown as DocumentReference; }
  async runTransaction<T>(body: (tx: Transaction) => Promise<T>): Promise<T> {
    const invoke = async () => {
      const writes: { path: string; value: unknown; merge: boolean; create: boolean }[] = [];
      let writing = false;
      const tx = { get: async (r: DocumentReference) => { if (writing) throw Error("READ_AFTER_WRITE");
        const exists = this.values.has(r.path), value = structuredClone(this.values.get(r.path)); return { exists, data: () => structuredClone(value) }; },
        set: (r: DocumentReference, value: unknown, options?: { merge?: boolean }) => { writing = true; writes.push({ path: r.path, value: structuredClone(value), merge: options?.merge === true, create: false }); },
        create: (r: DocumentReference, value: unknown) => { writing = true; writes.push({ path: r.path, value: structuredClone(value), merge: false, create: true }); } };
      return { result: await body(tx as unknown as Transaction), writes };
    };
    if (this.retryCallback) { this.retryCallback = false; await invoke(); }
    const { result, writes } = await invoke(); this.afterBody?.(); this.afterBody = undefined;
    for (const w of writes) if (w.create && this.values.has(w.path)) throw Error("EXISTS");
    for (const w of writes) this.values.set(w.path, w.merge ? { ...this.values.get(w.path) as object, ...w.value as object } : w.value);
    if (this.ackLost) { this.ackLost = false; throw Error("ACK_LOST"); } return result;
  }
  db() { return this as unknown as Firestore; }
  snapshot() { return structuredClone([...this.values]); }
}
function fixture(vercel = false) {
  let now = at;
  let startCalls=0,startFailure=false;
  const seed = seedData(), store = new MemoryStore(); store.values = structuredClone(seed.values);
  const ports = testPorts(() => now), proofs = new ProofAuthority(ports.verifier, ports.verifier);
  let executions=seed.executions;
  if(vercel){
    const target={provider:"vercel-sandbox" as const,firebaseProject:"satsuniccode" as const,teamId:"team_synthetic",projectId:"prj_synthetic"},scope=vercelProviderScopeHash(target);
    const extension={sdkVersion:"3.8.0" as const,providerScopeHash:scope,profileHash:sha(),startProtocolHash:sha(),memoryEnforcementRevision:sha(),imageReference:"owned/runner@sha256:"+sha()};
    for(const row of seed.rows){
      row.policy=dsaFixedPolicySchema.parse({...row.policy,target,vercel:extension,imageId:sha()});
      row.policy.dsa.registrationDigest=dsaExecutionRegistrationDigest(row);
      store.values.set(`executionQualifications/${row.policy.qualificationId}`,{...(store.values.get(`executionQualifications/${row.policy.qualificationId}`) as object),
        policyHash:qualifiedDsaFixedPolicyHash(row.policy),imageId:sha(),vercel:extension});
    }
    executions=buildDsaExecutionRegistration(seed.rows,new Map([[artifact.revision,artifact]]),publications);
    const combined={format:"combined-runner-budget-v1",target,providerScopeHash:scope,limitMicroUsd:100000000,qualificationLimitMicroUsd:10000000,
      planExpenseMicroUsd:0,planExpenseEvidenceHash:sha(),legacyCarryMicroUsd:0,legacyCarryEvidenceHash:sha(),legacyCarryState:"RESERVED_UNRECONCILED",
      legacyCoverage:"BOUNDED_COMPLETE",otherExternalExposureMicroUsd:0,externalExposureEvidenceHash:sha()};
    const authority=store.values.get("executionBudgetAuthority/runner-main") as object;
    store.values.set("executionBudgetAuthority/runner-main",{...authority,combined});
    ports.provider.dsaStartCommandBodyHash=()=>sha();ports.provider.startDsaOnce=async()=>{startCalls++;if(startFailure)throw Error("SYNTHETIC_START_ACK_LOST");return "command_synthetic";};
  }
  const deps = { executions, publications, provider: captureExecutionProvider(ports.provider), limits: { concurrent: 4, daily: 20 } };
  const coordinator = new ExecutionCoordinator(store.db(), () => now, proofs, new Set(), deps);
  const controller = new ExecutionController(coordinator, proofs, deps.provider, () => now);
  return { ...seed, store, ports, proofs, coordinator, controller, deps, clock: () => now, advance(ms: number) { now += ms; },
    startCalls:()=>startCalls,failStart(){startFailure=true;} };
}
function callable(data: unknown): DsaCallableInput {
  return { data, auth: { uid: owner, token: { firebase: { sign_in_provider: "google.com" } } }, app: { appId: "synthetic-app", token: {} } } as unknown as DsaCallableInput;
}
const pathOf = (input: ReturnType<typeof request>) => budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
async function dispatched(f = fixture(), input = request()) {
  const prepared = await f.coordinator.prepareDsa(owner, input);
  if (prepared.kind !== "CREATED") throw Error("EXPECTED_CREATED");
  const permit = await f.coordinator.claimDsaQualified(prepared.creation); if (!permit) throw Error("EXPECTED_PERMIT");
  await f.controller.dispatch(permit); return { f, input, prepared, permit };
}
describe("internal DSA API; synthetic ports only; never learner or provider execution", () => {
  it.runIf(Boolean(process.env.DSA_VERCEL_SDK_CANDIDATE)).each([{foreign:false},{foreign:true},{foreign:false,startStatus:403},{foreign:false,startStatus:200},{foreign:false,startStatus:500}].flatMap(row=>[1,2,4].map(vcpus=>({...row,vcpus,rootFailure:undefined as string|undefined}))).concat(["NORMAL","LOG_ERROR","LOG_OVERSIZE","LOG_DEADLINE","LOG_MALFORMED","FOREIGN"].map(rootFailure=>({foreign:false,startStatus:undefined,vcpus:2,rootFailure}))))("operator qualification uses genuine reserve/consume/phase gates; metadata/START %j",async({foreign,startStatus,vcpus,rootFailure})=>{
    const wholeVm=vcpus!==1;
    const f=fixture(true),target={provider:"vercel-sandbox" as const,firebaseProject:"satsuniccode" as const,teamId:"team_synthetic",projectId:"prj_synthetic"},
      profile=vercelRunnerProfileSchema.parse({format:wholeVm?(vcpus===4?"vercel-runner-profile-v3":"vercel-runner-profile-v2"):"vercel-runner-profile-v1",target,sdkVersion:"3.8.0",imageReference:"owned/runner@sha256:"+sha(),
        imageDigest:sha(),entrypointHash:sha(),harnessHash:sha(),protocolHash:sha(),resourceProfileHash:sha(),startProtocolHash:sha(),region:"sin1",
        vcpus,persistent:false,networkPolicy:"deny-all",ports:[],mounts:[],sessionTimeoutMs:60000,...(wholeVm?{resourceModel:"whole-vm-v1",providerMemoryMb:vcpus*2048,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false}:{learnerMemoryBytes:536870912}),memoryEnforcementRevision:sha()}),
      budget=createVercelQualificationBudget(f.store.db(),target,f.clock),sid="session_qualification",cmdId="command_qualification";
    f.store.values.set("executionQualificationBudgetMonths/2026-10",{format:"vercel-qualification-budget-v1",month:"2026-10",
      providerScopeHash:vercelProviderScopeHash(target),heldMicroUsd:0,spentMicroUsd:0,revision:0,initializationEvidenceHash:sha()});
    const session=(status="running")=>({id:sid,memory:profile.vcpus*2048,vcpus:profile.vcpus,region:"sin1",timeout:60000,status,
      requestedAt:at,startedAt:at,createdAt:at,updatedAt:at,cwd:"/opt/satscode",networkPolicy:{mode:"deny-all"}}),
      command=()=>({id:cmdId,name:"/usr/local/bin/python3.13",args:["-I","/opt/satscode/supervisor.py"],cwd:"/opt/satscode",sessionId:sid,exitCode:null,startedAt:at});
    let rawInput="";
    const network=vi.fn(async(raw,init)=>{
      const url=String(raw),body=init?.body?JSON.parse(String(init.body)):undefined;
      if(url.includes("/v3/sandboxes"))return new Response(JSON.stringify({sandbox:{name:foreign?"foreign-name":body.name,image:profile.imageReference,
        persistent:false,currentSessionId:sid,status:"running",createdAt:at,updatedAt:at},session:session(),routes:[]}),{headers:{"content-type":"application/json"}});
      if(url.includes("/stdin")){
        if(body?.data)rawInput+=Buffer.from(body.data,"base64").toString("utf8");
        return new Response(JSON.stringify({command:command(),bytesWritten:Buffer.byteLength(rawInput)}),{headers:{"content-type":"application/json"}});
      }
      if(url.endsWith(`/cmd?teamId=${target.teamId}`)){
        if(startStatus)return new Response(JSON.stringify({error:{code:"forbidden",message:'exec: "sudo": executable file not found; private-owned-value'}}),{status:startStatus,headers:{"content-type":"application/json"}});
        return new Response(JSON.stringify({command:command()}),{headers:{"content-type":"application/json"}});
      }
      if(url.includes('/logs')){
        if(rootFailure==='LOG_MALFORMED')return new Response(JSON.stringify({stream:'stderr',data:42})+'\n',{headers:{'content-type':'application/x-ndjson'}});
        if(rootFailure==='LOG_ERROR')return new Response('{}',{status:410,headers:{'content-type':'application/json'}});
        if(rootFailure==='LOG_OVERSIZE')return new Response('x'.repeat(16385),{headers:{'content-type':'application/x-ndjson'}});
        if(rootFailure==='LOG_DEADLINE')f.advance(5001);
        return new Response(JSON.stringify({stream:'stdout',data:'private-owned-value\n'})+'\n'+JSON.stringify({stream:'stderr',data:'NATIVE_SANDBOX_UNAVAILABLE\n'})+'\n',{headers:{'content-type':'application/x-ndjson'}});
      }
      if(url.includes("/fs/read")){
        if(rootFailure){
          if(body.path==='/run/feedcode/result')return new Response('{}',{status:404,headers:{'content-type':'application/json'}});
          return new Response(JSON.stringify({format:'feedcode-runner-phase-failure-v1',inputDigest:rootFailure==='FOREIGN'?'0'.repeat(64):createHash('sha256').update(rawInput).digest('hex'),phase:'SUPERVISE',category:'INFRASTRUCTURE'}),{headers:{'content-type':'application/octet-stream'}});
        }
        const text=JSON.stringify(JSON.parse(rawInput).inputs[0]),frame=Buffer.alloc(24+Buffer.byteLength(text));frame.write("DSAJ0001");frame.writeUInt16BE(1,8);
        frame.writeUInt32BE(Buffer.byteLength(text),20);frame.write(text,24);
        const envelope=`DSAB0001:${createHash("sha256").update(rawInput).digest("hex")}:${createHash("sha256").update(frame).digest("hex")}:${frame.toString("base64")}\n`;
        return new Response(envelope,{headers:{"content-type":"application/octet-stream"}});
      }
      if(url.includes("/stop"))return new Response(JSON.stringify({session:session("stopped")}),{headers:{"content-type":"application/json"}});
      throw Error("UNPLANNED_QUALIFICATION_IO");
    });
    const sdk=await loadPinnedVercelSdk(process.env.DSA_VERCEL_SDK_CANDIDATE),purpose=qualificationSmokePurpose(profile,"json-python",sdk.sourcePinHash);
    f.store.values.set(`executionQualificationCostBounds/${purpose}`,{format:"vercel-qualification-cost-bound-v1",purposeHash:purpose,
      providerScopeHash:vercelProviderScopeHash(target),grossUpperBoundMicroUsd:1000,currency:"USD",
      coverage:"REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES",evidenceHash:sha(),verifiedAtMs:at-1000,expiresAtMs:at+60000});
    const beforeQualifications=[...f.store.values].filter(([key])=>key.startsWith("executionQualifications/")),
      result=await runVercelQualificationSmoke({sdk,profile,token:"inert-not-a-credential",
        network,budget,id:randomUUID(),amountMicroUsd:1000,case:"json-python",clock:f.clock,pause:async()=>{throw Error("UNEXPECTED_PAUSE");}});
    expect(result.passed).toBe(!foreign&&!startStatus&&!rootFailure);expect(result.money).toBe("RESERVED_NOT_FINAL_COST");
    expect(result.publicQualificationRecordsWritten).toBe(0);expect(result.learnerProgressWrites).toBe(0);
    expect([...f.store.values].filter(([key])=>key.startsWith("executionQualifications/"))).toEqual(beforeQualifications);
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(1000);
    const slot=[...f.store.values].find(([key])=>key.startsWith("executionGlobalSlots/"))![1] as {state:string};
    expect(slot.state).toBe(foreign?"HELD":"FREE");
    if(rootFailure){
      expect(result.failure).toBe('QUALIFICATION_ROOT_PHASE_FAILED');expect(result.cleanup).toBe('ACKNOWLEDGED');
      expect(result.protectedFailure?.status).toBe(rootFailure==='FOREIGN'?'INVALID_OR_FOREIGN':'VALID');
      const logsCalls=network.mock.calls.filter(([url])=>String(url).includes('/logs'));
      expect(logsCalls).toHaveLength(rootFailure==='FOREIGN'?0:1);
      if(rootFailure==='NORMAL')expect(result.commandFailureLogs).toMatchObject({status:'AVAILABLE',category:'NATIVE_SANDBOX_UNAVAILABLE'});
      if(rootFailure==='LOG_ERROR')expect(result.commandFailureLogs?.status).toBe('UNAVAILABLE');
      if(rootFailure==='LOG_MALFORMED')expect(result.commandFailureLogs?.status).toBe('MALFORMED');
      if(rootFailure==='LOG_OVERSIZE')expect(result.commandFailureLogs?.status).toBe('TRUNCATED');
      if(rootFailure==='LOG_DEADLINE')expect(result.commandFailureLogs?.status).toBe('DEADLINE');
      expect(JSON.stringify(result)).not.toContain('private-owned-value');
      const calls=network.mock.calls.map(([url])=>String(url));if(logsCalls.length)expect(calls.findIndex(url=>url.includes('/logs'))).toBeLessThan(calls.findIndex(url=>url.includes('/stop')));
    }else if(foreign)expect(network).toHaveBeenCalledTimes(1);else if(startStatus){
      expect(network).toHaveBeenCalledTimes(3);expect(result.cleanup).toBe("ACKNOWLEDGED");expect(result.failedStage).toBe("START");
      expect(JSON.stringify(result)).not.toContain("private-owned-value");
      if(startStatus===200)expect(result.failureDiagnostic).toMatchObject({category:"SDK_RESPONSE_SCHEMA_INVALID",httpStatus:200});
      else expect(result.firstHttpFailure).toMatchObject({stage:"START",diagnostic:{category:"HTTP_ERROR",httpStatus:startStatus,providerCode:"forbidden",causeHint:"MISSING_SUDO_EXECUTABLE",hintAuthority:"UNTRUSTED_PROVIDER_TEXT_PATTERN_NOT_CONFIRMED_CAUSE"}});
    }else {expect(network).toHaveBeenCalledTimes(7);expect(result.commandFailureLogs).toBeUndefined();}
  });
  it("completed polls release their own lease immediately, while concurrent reads remain exclusive",async()=>{
    const {f,input}=await dispatched();let unblock!:()=>void,started!:()=>void;
    const entered=new Promise<void>(resolve=>{started=resolve;}),gate=new Promise<void>(resolve=>{unblock=resolve;});
    const read=vi.fn(async()=>{started();await gate;return {};});
    const controller=new ExecutionController(f.coordinator,f.proofs,{...f.ports.provider,readDsaKnown:read},f.clock);
    const first=controller.reconcile(owner,input.requestId,bank);await entered;
    expect((await controller.reconcile(owner,input.requestId,bank)).status).toBe("LEASE_BUSY");
    unblock();expect((await first).status).toBe("READBACK_COMPLETE");
    expect((await controller.reconcile(owner,input.requestId,bank)).status).toBe("READBACK_COMPLETE");
    expect(read).toHaveBeenCalledTimes(2);
    const own=randomUUID(),other=randomUUID();
    expect(await f.coordinator.acquireReadLease(owner,input.requestId,own,16000)).toBe(true);
    expect(await f.coordinator.releaseReadLease(owner,input.requestId,other)).toBe(false);
    expect(await f.coordinator.acquireReadLease(owner,input.requestId,other,16000)).toBe(false);
    f.advance(16000);expect(await f.coordinator.acquireReadLease(owner,input.requestId,other,16000)).toBe(true);
    expect(await f.coordinator.releaseReadLease(owner,input.requestId,own)).toBe(false);
  });
  it("read failures also release the lease without refund or new CREATE",async()=>{
    const {f,input}=await dispatched();let fail=true;
    const read=vi.fn(async()=>{if(fail)throw Error("OWNED_READ_FAILURE");return {};});
    const controller=new ExecutionController(f.coordinator,f.proofs,{...f.ports.provider,readDsaKnown:read},f.clock);
    await expect(controller.reconcile(owner,input.requestId,bank)).rejects.toThrow("OWNED_READ_FAILURE");
    fail=false;expect((await controller.reconcile(owner,input.requestId,bank)).status).toBe("READBACK_COMPLETE");
    expect(read).toHaveBeenCalledTimes(2);expect(f.ports.calls()).toBe(1);
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(1000);
  });
  it("Vercel global pool admits only two consumed attempts and START is durable before input",async()=>{
    const f=fixture(true),first=request(),second=request(),third=request();
    const dispatch=async(i:ReturnType<typeof request>)=>{
      const p=await f.coordinator.prepareDsa(owner,i);if(p.kind!=="CREATED")throw Error("EXPECTED_CREATED");
      const permit=await f.coordinator.claimDsaQualified(p.creation);if(!permit)throw Error("EXPECTED_PERMIT");
      return f.controller.dispatchWithReceipt(permit);
    };
    const one=await dispatch(first);await dispatch(second);
    await expect(dispatch(third)).rejects.toThrow("VERCEL_GLOBAL_CAPACITY_FULL");
    await expect(f.coordinator.prepareInputDelivery(owner,first.requestId,one.receipt,bank)).rejects.toThrow();
    expect(await f.controller.startDsaWithReceipt(owner,first.requestId,one.receipt)).toEqual({status:"ACKNOWLEDGED"});
    expect(await f.controller.startDsaWithReceipt(owner,first.requestId,one.receipt)).toEqual({status:"ACKNOWLEDGED"});
    const start=f.store.values.get(`executionVercelStarts/${pathOf(first)}`) as {state:string;commandId:string};
    expect(start).toMatchObject({state:"ACKNOWLEDGED",commandId:"command_synthetic"});
    const prepared=await f.coordinator.prepareInputDelivery(owner,first.requestId,one.receipt,bank);
    expect(prepared.record).toMatchObject({state:"PREPARED",providerScopeHash:vercelProviderScopeHash({provider:"vercel-sandbox",firebaseProject:"satsuniccode",teamId:"team_synthetic",projectId:"prj_synthetic"})});
    expect([...f.store.values].filter(([key])=>key.startsWith("executionGlobalSlots/")).length).toBe(2);
    expect(f.startCalls()).toBe(1);
    const snapshot=await f.coordinator.inspectOwned(owner,first.requestId);
    if(snapshot.attempt.format!=="v2")throw Error("EXPECTED_DSA");
    const recovered=await createVercelRecoveryLoader(f.store.db())(snapshot.attempt);
    expect(recovered.receipt.providerId).toBe(prepared.record.providerId);expect(recovered.start?.state).toBe("ACKNOWLEDGED");
    expect(recovered.input?.receiptDigest).toBe(prepared.record.receiptDigest);
    const cleanupProofs=new WeakMap<object,unknown>(),cleanup=createVercelCleanupStore(f.store.db(),f.proofs,proof=>{
      if(!cleanupProofs.has(proof))throw Error("UNAUTHENTICATED_CLEANUP");return cleanupProofs.get(proof);
    },f.clock);
    const stop=await cleanup.consume(owner,first.requestId,one.receipt);
    await cleanup.markUnknown(stop.dispatchId,stop.consumptionId);
    expect((f.store.values.get(`executionGlobalSlots/${stop.providerScopeHash}--0`) as {state:string}).state).toBe("HELD");
    await expect(cleanup.consume(owner,first.requestId,one.receipt)).rejects.toThrow("ALREADY_CONSUMED");
    const verified=Object.freeze({}) as VerifiedVercelCleanup;
    cleanupProofs.set(verified,{dispatchId:stop.dispatchId,attemptId:stop.attemptId,providerScopeHash:stop.providerScopeHash,
      sessionId:stop.sessionId,receiptHash:stop.receiptHash,evidenceHash:sha(),verifiedAtMs:f.clock()});
    await expect(cleanup.record(Object.freeze({}) as VerifiedVercelCleanup,stop.consumptionId)).rejects.toThrow("UNAUTHENTICATED");
    const heldBefore=(f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd;
    expect(await cleanup.record(verified,stop.consumptionId)).toEqual({status:"RELEASED"});
    expect(await cleanup.record(verified,stop.consumptionId)).toEqual({status:"REPLAY"});
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(heldBefore);
    expect(await f.coordinator.claimDsaScheduled(pathOf(third))).not.toBeNull();
  });
  it("Vercel capacity is global across three independent owners and local noncreation frees only capacity",async()=>{
    const f=fixture(true),requests=[request(),request(),request()],owners=["owner-one","owner-two","owner-three"];
    for(let n=0;n<2;n++){
      const p=await f.coordinator.prepareDsa(owners[n]!,requests[n]!);if(p.kind!=="CREATED")throw Error("EXPECTED_CREATED");
      expect(await f.coordinator.claimDsaQualified(p.creation)).not.toBeNull();
    }
    const third=await f.coordinator.prepareDsa(owners[2]!,requests[2]!);if(third.kind!=="CREATED")throw Error("EXPECTED_CREATED");
    await expect(f.coordinator.claimDsaQualified(third.creation)).rejects.toThrow("VERCEL_GLOBAL_CAPACITY_FULL");
    expect((await f.coordinator.abortUnconsumed(owners[0]!,requests[0]!.requestId,"PERMIT_LOST")).settledZero).toBe(false);
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(3000);
    const thirdDispatch=budgetDispatchId({ownerUid:owners[2]!,requestId:requests[2]!.requestId});
    expect(await f.coordinator.claimDsaScheduled(thirdDispatch)).not.toBeNull();expect(f.ports.calls()).toBe(0);
  });
  it("qualification subcap shares combined holds, refuses missing initialization and cannot consume twice",async()=>{
    const f=fixture(true),target={provider:"vercel-sandbox" as const,firebaseProject:"satsuniccode" as const,teamId:"team_synthetic",projectId:"prj_synthetic"},
      budget=createVercelQualificationBudget(f.store.db(),target,f.clock),id=randomUUID();
    await expect(budget.reserve(id,sha(),999)).rejects.toThrow();
    f.store.values.set("executionQualificationBudgetMonths/2026-10",{format:"vercel-qualification-budget-v1",month:"2026-10",
      providerScopeHash:vercelProviderScopeHash(target),heldMicroUsd:0,spentMicroUsd:9999001,revision:0,initializationEvidenceHash:sha()});
    f.store.values.set(`executionQualificationCostBounds/${sha()}`,{format:"vercel-qualification-cost-bound-v1",purposeHash:sha(),
      providerScopeHash:vercelProviderScopeHash(target),grossUpperBoundMicroUsd:999,currency:"USD",
      coverage:"REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES",evidenceHash:sha(),verifiedAtMs:at-1000,expiresAtMs:at+60000});
    const unchanged=f.store.snapshot();
    await expect(budget.reserve(randomUUID(),sha(),1)).rejects.toThrow("QUALIFICATION_COST_BOUND_UNAVAILABLE");
    expect(f.store.snapshot()).toEqual(unchanged);
    await expect(budget.reserve(id,sha(),1000)).rejects.toThrow("QUALIFICATION_BUDGET_EXCEEDED");
    expect((await budget.reserve(id,sha(),999)).state).toBe("RESERVED");
    expect((await budget.consume(id)).hold.state).toBe("CONSUMED");
    await expect(budget.consume(id)).rejects.toThrow("ALREADY_CONSUMED");
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(999);
  });
  it.each(["CONSUME_ACK_LOST","START_ACK_LOST"])("Vercel START %s never retries or releases holds/capacity",async(failure)=>{
    const f=fixture(true),i=request(),p=await f.coordinator.prepareDsa(owner,i);
    if(p.kind!=="CREATED")throw Error("EXPECTED_CREATED");
    const permit=await f.coordinator.claimDsaQualified(p.creation);if(!permit)throw Error("EXPECTED_PERMIT");
    const {receipt}=await f.controller.dispatchWithReceipt(permit);
    if(failure==="CONSUME_ACK_LOST"){
      const consume=f.coordinator.consumeVercelStart.bind(f.coordinator);
      f.coordinator.consumeVercelStart=async(...args)=>{f.store.ackLost=true;return consume(...args);};
      await expect(f.controller.startDsaWithReceipt(owner,i.requestId,receipt)).rejects.toThrow("ACK_LOST");
    }else{f.failStart();expect(await f.controller.startDsaWithReceipt(owner,i.requestId,receipt)).toEqual({status:"UNKNOWN"});}
    if(failure==="CONSUME_ACK_LOST")expect((await f.controller.startDsaWithReceipt(owner,i.requestId,receipt)).status).toBe("CONSUMED");
    else await expect(f.controller.startDsaWithReceipt(owner,i.requestId,receipt)).rejects.toThrow("INVALID_VERCEL_START_BINDING");
    expect(f.startCalls()).toBe(failure==="CONSUME_ACK_LOST"?0:1);
    expect((f.store.values.get("executionBudgetMonths/2026-10") as {heldMicroUsd:number}).heldMicroUsd).toBe(1000);
    expect([...f.store.values].filter(([key])=>key.startsWith("executionGlobalSlots/")).length).toBe(1);
    await expect(f.coordinator.prepareInputDelivery(owner,i.requestId,receipt,bank)).rejects.toThrow();
  });
  it('expiry recovery cannot release a fresh or claimed queue and cancels an unclaimed one once',async()=>{
    const f=fixture(),i=request();await f.coordinator.prepareDsa(owner,i);
    const held=f.store.snapshot();await expect(f.coordinator.expireDsaScheduled(pathOf(i))).rejects.toThrow('NOT_EXPIRED');expect(f.store.snapshot()).toEqual(held);
    f.advance(30000);expect((await f.coordinator.expireDsaScheduled(pathOf(i))).kind).toBe('CANCELLED');
    const settled=f.store.snapshot();expect((await f.coordinator.expireDsaScheduled(pathOf(i))).kind).toBe('CANCELLED');expect(f.store.snapshot()).toEqual(settled);
    expect((f.store.values.get('executionBudgetMonths/2026-10') as {heldMicroUsd:number}).heldMicroUsd).toBe(0);expect(f.ports.calls()).toBe(0);
    const active=await dispatched();active.f.advance(30000);const before=active.f.store.snapshot();
    expect((await active.f.coordinator.expireDsaScheduled(pathOf(active.input))).kind).toBe('NOT_CANCELLABLE');expect(active.f.store.snapshot()).toEqual(before);
  });
  it('read-only recovery observes after grace, never redelivers input or marks a winning job unknown',async()=>{
    const {f,input}=await dispatched();const recover=createRunSubmitRecovery(f.coordinator,f.controller,async()=>bank,f.clock);
    const before=f.store.snapshot();expect((await recover(owner,input.requestId)).status).toBe('NOT_OBSERVABLE');expect(f.store.snapshot()).toEqual(before);
    f.advance(15000);expect((await recover(owner,input.requestId)).status).toBe('PENDING');
    expect(f.ports.calls()).toBe(1);expect((await f.coordinator.inspectOwned(owner,input.requestId)).job.state).toBe('DISPATCHING');
    expect((f.store.values.get('executionBudgetMonths/2026-10') as {heldMicroUsd:number}).heldMicroUsd).toBe(1000);
  });
  it('recovery observes unclaimed and cancelled requests without requiring a provider attempt',async()=>{
    const f=fixture(),input=request();await f.coordinator.prepareDsa(owner,input);
    const recover=createRunSubmitRecovery(f.coordinator,f.controller,async()=>bank,f.clock);
    expect((await recover(owner,input.requestId)).status).toBe('NOT_OBSERVABLE');
    f.advance(30000);await f.coordinator.expireDsaScheduled(pathOf(input));
    expect((await recover(owner,input.requestId)).status).toBe('TERMINAL');
    expect((await recover(owner,randomUUID())).status).toBe('NOT_OBSERVABLE');
    expect(f.ports.calls()).toBe(0);
  });
  it('a losing input delivery observer does not change the winning job or reservation',async()=>{
    const {f,input}=await dispatched();const snapshot=await f.coordinator.inspectOwned(owner,input.requestId);
    if(snapshot.attempt.format!=="v2")throw Error('EXPECTED_DSA');
    const proof=[...f.store.values.values()].find((v:any)=>v?.kind==='RECEIPT') as {data:unknown};
    const handle=await f.proofs.verifyDsaReceipt(proof.data,snapshot.attempt);
    const consume=f.coordinator.consumeInput.bind(f.coordinator);let calls=0;
    f.coordinator.consumeInput=async(ownerUid,requestId,inputDigest)=>{
      await consume(ownerUid,requestId,inputDigest,randomUUID());throw Error('INPUT_DELIVERY_ALREADY_CONSUMED');
    };
    const worker=createInputDeliveryWorker(f.coordinator,{deliverOnce:async()=>{calls++;}},f.clock);
    expect((await worker(owner,input.requestId,handle,bank)).status).toBe('CONSUMED');
    expect(calls).toBe(0);const after=await f.coordinator.inspectOwned(owner,input.requestId);
    expect(after.job).toEqual(snapshot.job);expect(after.money).toEqual(snapshot.money);
  });
  it.each(['success','write-unknown','consume-ack-lost'])('input worker fences %s and never redelivers',async mode=>{
    const {f,input}=await dispatched(); const snapshot=await f.coordinator.inspectOwned(owner,input.requestId);
    if(snapshot.attempt.format!=="v2") throw Error("EXPECTED_DSA");
    const record=[...f.store.values.values()].find((v:any)=>v?.kind==='RECEIPT') as {data:unknown};
    const handle=await f.proofs.verifyDsaReceipt(record.data,snapshot.attempt);
    let calls=0;
    const worker=createInputDeliveryWorker(f.coordinator,{deliverOnce:async ({binding,raw})=>{
      calls++; expect(binding.state).toBe('CONSUMED'); expect(JSON.parse(raw).source).toBe(input.source);
      if(mode==='write-unknown') throw Error('simulated missing EOF acknowledgement');
    }},f.clock);
    await f.coordinator.prepareInputDelivery(owner,input.requestId,handle,bank);
    if(mode==='consume-ack-lost') f.store.ackLost=true;
    // The existing prepare is read-only: emulate loss on consumption, not that observation.
    if(mode==='consume-ack-lost') {
      const consume=f.coordinator.consumeInput.bind(f.coordinator);
      f.store.ackLost=false;
      f.coordinator.consumeInput=async(...args)=>{f.store.ackLost=true;return consume(...args);};
    }
    expect((await worker(owner,input.requestId,handle,bank)).status).toBe(mode==='success'?'ACKNOWLEDGED':'UNKNOWN');
    if(mode==='success') expect((await worker(owner,input.requestId,handle,bank)).status).toBe('ACKNOWLEDGED');
    else await expect(worker(owner,input.requestId,handle,bank)).rejects.toThrow();
    expect(calls).toBe(mode==='consume-ack-lost'?0:1);
    expect((await f.coordinator.inspectOwned(owner,input.requestId)).money.amountMicroUsd).toBe(snapshot.money.amountMicroUsd);
  });
  it("persists one-use input delivery with receipt/source/suite binding and keeps uncertain holds", async () => {
    const {f,input}=await dispatched();
    const snapshot=await f.coordinator.inspectOwned(owner,input.requestId);
    if(snapshot.attempt.format!=="v2") throw Error("EXPECTED_DSA");
    const record=[...f.store.values.values()].find((v:any)=>v?.kind==='RECEIPT') as {data:unknown};
    const handle=await f.proofs.verifyDsaReceipt(record.data,snapshot.attempt);
    const prepared=await f.coordinator.prepareInputDelivery(owner,input.requestId,handle,bank);
    const payload=JSON.parse(prepared.raw);
    expect(Object.keys(payload).sort()).toEqual(['format','inputs','language','source']);
    expect(payload.inputs).toEqual([[]]); expect(payload.expected).toBeUndefined();
    expect(await f.coordinator.prepareInputDelivery(owner,input.requestId,handle,bank)).toEqual(prepared);
    const consumptionId=randomUUID(), moneyBefore=structuredClone(snapshot.money);
    f.store.ackLost=true;
    await expect(f.coordinator.consumeInput(owner,input.requestId,prepared.record.inputDigest,consumptionId)).rejects.toThrow('ACK_LOST');
    await expect(f.coordinator.consumeInput(owner,input.requestId,prepared.record.inputDigest,randomUUID())).rejects.toThrow('ALREADY_CONSUMED');
    const unknown=await f.coordinator.acknowledgeInput(owner,input.requestId,consumptionId,false);
    expect(unknown.state).toBe('UNKNOWN');
    expect((await f.coordinator.inspectOwned(owner,input.requestId)).money).toEqual(moneyBefore);
    await expect(f.coordinator.acknowledgeInput(owner,input.requestId,consumptionId,true)).rejects.toThrow('FINAL');
  });
  it("rejects substituted private inputs and expiry without extending readiness",async()=>{
    const {f,input}=await dispatched(); const snapshot=await f.coordinator.inspectOwned(owner,input.requestId);
    if(snapshot.attempt.format!=="v2") throw Error("EXPECTED_DSA");
    const record=[...f.store.values.values()].find((v:any)=>v?.kind==='RECEIPT') as {data:unknown};
    const handle=await f.proofs.verifyDsaReceipt(record.data,snapshot.attempt);
    await expect(f.coordinator.prepareInputDelivery(owner,input.requestId,handle,{...bank,cases:[{...bank.cases[0],input:[999]}]})).rejects.toThrow('BINDING');
    f.advance(15000);
    await expect(f.coordinator.prepareInputDelivery(owner,input.requestId,handle,bank)).rejects.toThrow('EXPIRED');
  });
  it("requires verified nonanonymous owner and direct AppCheck before DB work", () => {
    expect(dsaExecutionActor(callable({}))).toBe(owner);
    if (process.env.FUNCTIONS_EMULATOR !== "true") expect(() => dsaExecutionActor({ ...callable({}), app: undefined })).toThrow("APP_CHECK_REQUIRED");
    for (const auth of [undefined, { uid: "bad/path", token: {} }, { uid: owner, token: { firebase: { sign_in_provider: "anonymous" } } }])
      expect(() => dsaExecutionActor({ ...callable({}), auth } as DsaCallableInput)).toThrow();
  });
  it("keeps exact UTF8 intent and rejects nonASCII byte overflow without truncation", () => {
    const input = request(), source = "é".repeat(50001);
    expect(source.length).toBeLessThan(100000);
    expect(dsaExecutionInputSchema.safeParse({ ...input, source }).success).toBe(false);
    expect(dsaExecutionClientFingerprint(owner, input)).not.toBe(dsaExecutionClientFingerprint(owner, { ...input, source: input.source + " " }));
  });
  it("detaches registration and rejects mismatched artifact/count/digest/duplicates", () => {
    const row = entry(), port = buildDsaExecutionRegistration([row], new Map([[artifact.revision, artifact]]), publications);
    row.policy.imageId = "changed"; expect(port.lookup(dsaExecutionContext(request()))?.policy.imageId).toBe("synthetic-image");
    for (const bad of [{ ...entry(), exampleCount: 4 }, { ...entry(), publicBinding: { ...publicBinding, publicArtifactHash: sha() } }])
      expect(() => buildDsaExecutionRegistration([bad], new Map([[artifact.revision, artifact]]), publications)).toThrow();
    expect(() => buildDsaExecutionRegistration([entry(), entry()], new Map([[artifact.revision, artifact]]), publications)).toThrow();
  });
  it("rejects structural execution registry lookalikes before transaction reads", async () => {
    const f = fixture(), tx = { get: () => { throw Error("MUST_NOT_READ"); } } as unknown as Transaction;
    await expect(resolveDsaRegistrationInTransaction(tx, f.store.db(), dsaExecutionContext(request()), { lookup: () => entry() }, publications)).rejects.toThrow("UNTRUSTED_EXECUTION_REGISTRATION");
  });
  it("source-free hash equals the full2A policy hash across real inert owner/source tuples", () => {
    const p = entry().policy;
    for (const ownerUid of [owner, "other-owner"]) for (const source of ["a", "é", "line\n"]) {
      const input = { ...request(), source }, resolved = { selection: dsaExecutionContext(input), registrationDigest: p.dsa.registrationDigest,
        publicationEvidenceDigest: p.dsa.publicationEvidenceDigest, testRevision: p.binding.testRevision, runtimeRevision: p.binding.runtimeRevision };
      const job = dsaExecutionIdentity(ownerUid, input, resolved, at);
      expect(qualifiedDsaPolicyHash({ ...p, ownerUid, requestId: input.requestId, payloadHash: job.payloadHash,
        clientFingerprint: dsaExecutionClientFingerprint(ownerUid, input), binding: job.binding })).toBe(qualifiedDsaFixedPolicyHash(p));
    }
    expect(qualifiedDsaFixedPolicyHash(entry("run").policy)).not.toBe(qualifiedDsaFixedPolicyHash(p));
  });
  it("does not mint readiness from a cast/foreign authority/default and invalidates outage", () => {
    const f = fixture(), p = entry().policy, ready = f.proofs.dsaReadiness(p, at);
    expect(new ProofAuthority().dsaReadiness(p, at).kind).toBe("UNAVAILABLE");
    if (ready.kind !== "READY") throw Error("EXPECTED_READY");
    for (const handle of [{} as never, { ...ready.handle }, new Proxy(ready.handle, {})]) expect(() => f.proofs.assertDsaReadiness(handle, p, at)).toThrow();
    expect(() => new ProofAuthority(f.ports.verifier, f.ports.verifier).assertDsaReadiness(ready.handle, p, at)).toThrow();
    f.ports.disable(); expect(() => f.proofs.assertDsaReadiness(ready.handle, p, at)).toThrow();
    expect(() => new ProofAuthority(undefined, f.ports.verifier)).toThrow("DSA_VERIFIER_INSTANCE_MISMATCH");
  });
  it("keeps default provider/verifier and missing trusted limits closed before reservation", async () => {
    const f = fixture(), before = f.store.snapshot();
    const c = new ExecutionCoordinator(f.store.db(), f.clock, new ProofAuthority(), new Set(), f.deps);
    await expect(c.prepareDsa(owner, request())).rejects.toThrow(); expect(f.store.snapshot()).toEqual(before);
    const noLimits = new ExecutionCoordinator(f.store.db(), f.clock, f.proofs, new Set(), { ...f.deps, limits: undefined });
    await expect(noLimits.prepareDsa(owner, request())).rejects.toThrow("DSA_CONFIGURATION_UNAVAILABLE"); expect(f.store.snapshot()).toEqual(before);
  });
  it("commits one immutable preparation, exact replay under kill has no new handle", async () => {
    const f = fixture(), input = request(), created = await f.coordinator.prepareDsa(owner, input);
    expect(created.kind).toBe("CREATED"); f.ports.disable();
    f.store.values.set("executionAdmissionControl/runner-main", { format: "v1", revision: 2, enabled: false, overrunLatched: false });
    const before = f.store.snapshot(), replay = await f.coordinator.prepareDsa(owner, input);
    expect(replay.kind).toBe("REPLAY"); expect("creation" in replay).toBe(false); expect(f.store.snapshot()).toEqual(before);
    await expect(f.coordinator.prepareDsa(owner, { ...input, source: input.source + "!" })).rejects.toThrow("REQUEST_CONFLICT");
  });
  it("abandoned transaction callback and lost commit acknowledgement cannot leak creator authority", async () => {
    const f = fixture(), input = request(); f.store.retryCallback = true;
    expect((await f.coordinator.prepareDsa(owner, input)).kind).toBe("CREATED");
    const next = request(); f.store.ackLost = true;
    await expect(f.coordinator.prepareDsa(owner, next)).rejects.toThrow("ACK_LOST");
    const replay = await f.coordinator.prepareDsa(owner, next); expect(replay.kind).toBe("REPLAY"); expect("creation" in replay).toBe(false);
    expect((f.store.values.get(`executionOwners/${owner}`) as { active: number }).active).toBe(2);
  });
  it("forged/copied/foreign/spent creator handles never mint a second permit", async () => {
    const f = fixture(), p = await f.coordinator.prepareDsa(owner, request()); if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED");
    for (const c of [{} as DsaCreationHandle, { ...p.creation }, new Proxy(p.creation, {})]) await expect(f.coordinator.claimDsaQualified(c)).rejects.toThrow();
    const foreign = new ExecutionCoordinator(f.store.db(), f.clock, f.proofs, new Set(), f.deps);
    await expect(foreign.claimDsaQualified(p.creation)).rejects.toThrow();
    expect(await f.coordinator.claimDsaQualified(p.creation)).not.toBeNull();
    await expect(f.coordinator.claimDsaQualified(p.creation)).rejects.toThrow("INVALID_OR_CONSUMED_CREATOR");
  });
  it("postcommit expiry leaves PREPARED hold and permits explicit owner cancellation", async () => {
    const f = fixture(), input = request(); f.store.afterBody = () => f.advance(1001);
    await expect(f.coordinator.prepareDsa(owner, input)).rejects.toThrow("CREATION_HANDLE_EXPIRED");
    expect((await f.coordinator.readDsaJob(owner, { requestId: input.requestId })).kind).toBe("FOUND");
    expect((await f.coordinator.cancelDsaPrepared(owner, { requestId: input.requestId })).kind).toBe("CANCELLED");
  });
  it("cancel is idempotent under outage, releases original hold once and preserves day/payload", async () => {
    const f = fixture(), input = request(); await f.coordinator.prepareDsa(owner, input); f.ports.disable();
    const payload = structuredClone(f.store.values.get(`executionPayloads/${pathOf(input)}`));
    const one = await f.coordinator.cancelDsaPrepared(owner, { requestId: input.requestId });
    expect(one.kind).toBe("CANCELLED"); const before = f.store.snapshot();
    expect((await f.coordinator.cancelDsaPrepared(owner, { requestId: input.requestId })).kind).toBe("CANCELLED"); expect(f.store.snapshot()).toEqual(before);
    expect(f.store.values.get(`executionPayloads/${pathOf(input)}`)).toEqual(payload);
    expect(f.store.values.get(`executionOwners/${owner}/days/2026-10-13`)).toEqual({ count: 1 });
    expect((f.store.values.get("executionBudgetMonths/2026-10") as { heldMicroUsd: number }).heldMicroUsd).toBe(0);
  });
  it("claim winner makes cancellation an observation with no refund or provider stop", async () => {
    const { f, input } = await dispatched(); const before = f.store.snapshot();
    expect((await f.coordinator.cancelDsaPrepared(owner, { requestId: input.requestId })).kind).toBe("NOT_CANCELLABLE");
    expect(f.store.snapshot()).toEqual(before); expect(f.ports.calls()).toBe(1);
  });
  it("v1 raw-policy claim and inspect cannot adopt schema2 records", async () => {
    const f = fixture(), input = request(); await f.coordinator.prepareDsa(owner, input);
    await expect(f.coordinator.claim(owner, input.requestId)).rejects.toThrow();
    const { f: claimed, input: i } = await dispatched(); await expect(claimed.coordinator.inspect(owner, i.requestId)).rejects.toThrow("LEGACY_INSPECT_PROTOCOL_MISMATCH");
    const a = (await claimed.coordinator.inspectOwned(owner, i.requestId)).attempt;
    expect(a.format).toBe("v2"); expect(attemptSchema.safeParse(a).success).toBe(false); expect(dsaAttemptSchema.safeParse(a).success).toBe(true);
  });
  it("exact publication revocation before claim consumes handle but retains conservative preparation", async () => {
    const f = fixture(), input = request(), p = await f.coordinator.prepareDsa(owner, input); if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED");
    f.store.values.delete("publicStudioVersions/api-vi--1"); const before = f.store.snapshot();
    await expect(f.coordinator.claimDsaQualified(p.creation)).rejects.toThrow(); expect(f.store.snapshot()).toEqual(before);
    await expect(f.coordinator.claimDsaQualified(p.creation)).rejects.toThrow("INVALID_OR_CONSUMED_CREATOR"); expect(f.ports.calls()).toBe(0);
  });
  it("strict owner status ignores current kill/Q outage, sanitizes data and rejects corruption", async () => {
    const { f, input } = await dispatched(); f.ports.disable(); f.store.values.delete("executionQualifications/synthetic-submit");
    const result = await f.coordinator.readDsaJob(owner, { requestId: input.requestId }), text = JSON.stringify(result);
    for (const secret of [owner, input.source, "sb-synthetic123", "payloadHash", "MicroUsd"]) expect(text).not.toContain(secret);
    expect(await f.coordinator.readDsaJob("other-owner", { requestId: input.requestId })).toMatchObject({ kind: "NOT_FOUND" });
    f.store.values.delete(`executionPayloads/${pathOf(input)}`); await expect(f.coordinator.readDsaJob(owner, { requestId: input.requestId })).rejects.toThrow();
  });
  it("combined read limiter has exact60 boundary, aligned rollover and failclosed corruption", () => {
    let r: unknown; for (let i = 0; i < 60; i++) r = nextDsaReadRate(r, at);
    expect(() => nextDsaReadRate(r, at)).toThrow("READ_RATE_EXCEEDED"); expect(nextDsaReadRate(r, at + 60000).count).toBe(1);
    for (const bad of [{ format: "v1", windowStartMs: at + 1, count: 1, lastAtMs: at + 1 }, { format: "v1", windowStartMs: at, count: 0, lastAtMs: at }])
      expect(() => nextDsaReadRate(bad, at)).toThrow();
    expect(() => nextDsaReadRate(r, at - 1)).toThrow("RATE_CLOCK_REVERSED");
  });
  it("handlers acknowledge durable admission without provider I/O; a worker dispatches only once", async () => {
    const f = fixture(), api = createDsaExecutionApi({ db: f.store.db(), clock: f.clock, ...f.deps, verifier: f.ports.verifier, dsaVerifier: f.ports.verifier });
    const input = request("run"); expect(await api.createRun(callable(input))).toMatchObject({ kind: "FOUND", job: { state: "PREPARED" } });
    expect(await api.createRun(callable(input))).toMatchObject({ kind: "FOUND" }); expect(f.ports.calls()).toBe(0);
    const id = pathOf(input), worker = createDsaDispatchWorker(f.coordinator, f.controller);
    const dispatched = await worker(id); expect(dispatched.status).toBe("DISPATCHED");
    expect(dispatched.timing.totalMs).toBeGreaterThanOrEqual(0);
    expect(dispatched.timing.phasesMs.claim).toBeGreaterThanOrEqual(0);
    expect(dispatched.timing.phasesMs.dispatch).toBeGreaterThanOrEqual(0);
    expect((await worker(id)).status).toBe("ALREADY_HANDLED"); expect(f.ports.calls()).toBe(1);
    await api.status(callable({ requestId: input.requestId })); await api.cancel(callable({ requestId: input.requestId }));
    const { requestId: _id, source: _source, mode: _mode, schemaVersion: _version, ...selection } = input;
    await api.capabilities(callable({ ...selection, schemaVersion: "dsa-execution-v1" })); expect(f.ports.calls()).toBe(1);
  });
  it("queue mismatch or expiry cannot reach provider I/O", async () => {
    for (const failure of ["mismatch", "expiry"] as const) {
      const f = fixture(), input = request(); await f.coordinator.prepareDsa(owner, input);
      const id = pathOf(input), path = `executionDispatchQueue/${id}`;
      const row = structuredClone(f.store.values.get(path)) as Record<string, unknown>;
      if (failure === "mismatch") row.payloadHash = sha("0"); else row.expiresAtMs = at;
      f.store.values.set(path, row);
      await expect(f.coordinator.claimDsaScheduled(id)).rejects.toThrow(); expect(f.ports.calls()).toBe(0);
    }
  });
  it("allowlisted errors never echo raw bodies/source/provider/financial data", () => {
    for (const raw of [Error("secret source sb-private provider body"), { source: "private" }, Error("ACK_LOST")])
      expect(dsaExecutionError(raw)).toMatchObject({ code: "unavailable", message: "EXECUTION_OBSERVATION_UNAVAILABLE" });
    expect(dsaExecutionError(Error("REQUEST_CONFLICT"))).toMatchObject({ code: "already-exists" });
    expect(dsaExecutionError(Error("READ_RATE_EXCEEDED"))).toMatchObject({ code: "resource-exhausted" });
  });
});
function outputArtifact(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, text = "false"): VerifiedOutcomeArtifact {
  const stdout = new TextEncoder().encode(text), outputs = [{ caseId: "case-0001", exitCode: 0, stdout }];
  const diagnosticDigest = createHash("sha256").update("").digest("hex");
  return { metadata: { format: "v1", kind: "COMPLETE_CASE_BUNDLE", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: "sb-synthetic123", harnessHash: a.policy.harnessHash,
    protocolHash: a.policy.protocolHash, artifactRef: "test/inert-bundle", diagnosticDigest, diagnosticByteLength: 0,
    rawByteLength: stdout.byteLength, caseCount: 1, byteDigest: metadataHash({ cases: outputs.map(o => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest, diagnosticByteLength: 0 }), evidence: evidence(at) }, outputs };
}
function finalCost(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, kind: "CREATED_FINAL" | "NOT_CREATED_FINAL" = "CREATED_FINAL") {
  return costSchema.parse({ format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, ...(kind === "CREATED_FINAL" ? { providerId: "sb-synthetic123" } : {}),
    originalMonth: a.originMonth, kind, actualGrossMicroUsd: kind === "CREATED_FINAL" ? 1000 : 0,
    currency: "USD", finality: "AUTHORITATIVE_FINAL", allocationPeriods: [a.originMonth], allocationEvidenceHash: sha(), evidence: evidence(at) });
}
describe("v2 authenticated result/cost paths, synthetic only", () => {
  it("accepts complete v2 bytes once, Submit earns progress and Run never does", async () => {
    for (const mode of ["submit", "run"] as const) {
      const { f, input } = await dispatched(fixture(), request(mode)), snapshot = await f.coordinator.inspectOwned(owner, input.requestId);
      if (snapshot.attempt.format !== "v2") throw Error("EXPECTED_V2");
      const raw = outputArtifact(snapshot.attempt), result = await f.controller.finalizeOutcome(owner, input.requestId, raw, bank);
      expect(result.status).toBe("COMMITTED"); const before = f.store.snapshot();
      expect((await f.controller.finalizeOutcome(owner, input.requestId, raw, bank)).replay).toBe(true); expect(f.store.snapshot()).toEqual(before);
      expect(f.store.values.has(`users/${owner}/verifiedProgress/${artifact.revision}`)).toBe(mode === "submit");
      expect((await f.coordinator.readDsaJob(owner, { requestId: input.requestId }))).toMatchObject({ kind: "FOUND", job: { state: "EVALUATED", result: { verdict: "ACCEPTED" } } });
    }
  });
  it("checks full policyHash before result replay and owner status even with matching retained metadata", async () => {
    const { f, input } = await dispatched(), snapshot = await f.coordinator.inspectOwned(owner, input.requestId);
    if (snapshot.attempt.format !== "v2") throw Error("EXPECTED_V2");
    await f.controller.finalizeOutcome(owner, input.requestId, outputArtifact(snapshot.attempt), bank);
    const resultPath = `executionResults/${pathOf(input)}`, r = f.store.values.get(resultPath) as { format: string; certificateHash: string; certificate: Record<string, unknown> };
    const certificate = { ...r.certificate, policyHash: sha("9") }, certificateHash = metadataHash({ kind: "CERTIFICATE", data: certificate });
    f.store.values.set(resultPath, { ...r, certificate, certificateHash });
    f.store.values.set(`executionProofs/${certificateHash}`, { format: "v1", coordinationOwner: "atomic-coordinator-v1", kind: "CERTIFICATE", data: certificate });
    await expect(f.coordinator.readDsaJob(owner, { requestId: input.requestId })).rejects.toThrow("CERTIFICATE_BINDING_MISMATCH");
    // Restore the exact committed record, then mint a genuine handle for the same attempt/source but a different policy.
    // Grade alone cannot consult the owning sidecar; the coordinator must reject this BEFORE its result.exists shortcut.
    f.store.values.set(resultPath, r);
    const policy = { ...snapshot.attempt.policy, policyRevision: sha("9") }, policyHash = qualifiedDsaPolicyHash(policy);
    const qualification = { ...snapshot.attempt.dispatchQualification, policyHash };
    const changed = dsaAttemptSchema.parse({ ...snapshot.attempt, policy, policyHash, dispatchQualification: qualification });
    const outcome = await f.proofs.verifyDsaOutcome(outputArtifact(changed), changed);
    const handle = f.proofs.gradeDsa(outcome, snapshot.job, changed, snapshot.integrity, qualification, bank);
    await expect(f.coordinator.commitResult(owner, input.requestId, handle)).rejects.toThrow("CERTIFICATE_BINDING_MISMATCH");
  });
  it("fresh integrity revocation blocks new verdict, while authenticated final cost commits independently", async () => {
    const { f, input } = await dispatched(), snapshot = await f.coordinator.inspectOwned(owner, input.requestId);
    if (snapshot.attempt.format !== "v2") throw Error("EXPECTED_V2");
    const outcome = await f.proofs.verifyDsaOutcome(outputArtifact(snapshot.attempt), snapshot.attempt);
    await f.coordinator.retain(owner, input.requestId, outcome);
    const certificate = f.proofs.gradeDsa(outcome, snapshot.job, snapshot.attempt, snapshot.integrity, snapshot.qualification, bank);
    f.store.values.set("executionResultIntegrity/current", { format: "v1", revision: 2, mode: "QUARANTINED" });
    expect((await f.coordinator.commitResult(owner, input.requestId, certificate)).status).toBe("QUARANTINED");
    expect(f.store.values.has(`users/${owner}/verifiedProgress/${artifact.revision}`)).toBe(false);
    expect((await f.controller.finalizeCost(owner, input.requestId, finalCost(snapshot.attempt))).settlement.replay).toBe(false);
    expect((f.store.values.get(`executionBudgetDispatches/${pathOf(input)}`) as { state: string }).state).toBe("SETTLED");
  });
  it("v2 authoritative noncreation uses its own proof/grade route and retains cost success when Q is unavailable", async () => {
    const f = fixture(), input = request(), p = await f.coordinator.prepareDsa(owner, input); if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED");
    const permit = await f.coordinator.claimDsaQualified(p.creation); if (!permit) throw Error("EXPECTED_PERMIT");
    const identity = f.coordinator.takePermit(permit); await f.coordinator.beginConsume(identity); const a = await f.coordinator.consumeDsaGate(identity);
    f.store.values.delete("executionQualifications/synthetic-submit");
    const result = await f.controller.finalizeCost(owner, input.requestId, finalCost(a, "NOT_CREATED_FINAL"));
    expect(result.settlement.replay).toBe(false); expect(result.terminal?.status).toBe("PENDING_VERIFICATION");
    expect((f.store.values.get(`executionBudgetDispatches/${pathOf(input)}`) as { finalCostMicroUsd: number }).finalCostMicroUsd).toBe(0);
    expect(f.ports.calls()).toBe(0);
  });
  it("uncertain provider create never retries and leaves original full hold plus UNKNOWN", async () => {
    const f = fixture(), input = request(), provider = { ...f.deps.provider, createDsaOnce: async () => { throw Error("SYNTHETIC_ACK_UNKNOWN"); } };
    const coordinator = new ExecutionCoordinator(f.store.db(), f.clock, f.proofs, new Set(), { ...f.deps, provider });
    const controller = new ExecutionController(coordinator, f.proofs, provider, f.clock), p = await coordinator.prepareDsa(owner, input);
    if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED"); const permit = await coordinator.claimDsaQualified(p.creation); if (!permit) throw Error("EXPECTED_PERMIT");
    await expect(controller.dispatch(permit)).rejects.toThrow("DISPATCH_UNCERTAIN"); await expect(controller.dispatch(permit)).rejects.toThrow("INVALID_OR_CONSUMED_PERMIT");
    expect(await coordinator.readDsaJob(owner, { requestId: input.requestId })).toMatchObject({ job: { state: "UNKNOWN" } });
    expect((f.store.values.get("executionBudgetMonths/2026-10") as { heldMicroUsd: number }).heldMicroUsd).toBe(1000);
  });
});
describe("closed dependency boundaries and immutable configured methods", () => {
  it("requires exact report policy/implementation/time and captures configured methods once", () => {
    const f = fixture(), p = entry().policy;
    const verifier = { ...f.ports.verifier };
    const authority = new ProofAuthority(verifier, verifier), first = authority.dsaReadiness(p, at);
    verifier.dsaReadiness = () => { throw Error("REPLACED_METHOD_MUST_NOT_RUN"); };
    expect(authority.dsaReadiness(p, at).kind).toBe("READY");
    if (first.kind !== "READY") throw Error("EXPECTED_READY");
    expect(() => authority.assertDsaReadiness(first.handle, p, at - 1)).toThrow();
    expect(() => authority.assertDsaReadiness(first.handle, p, at + 1000)).toThrow();
    for (const change of [{ policyHash: sha("9") }, { implementationRevision: sha("9") }, { observedAtMs: at + 1 }, { expiresAtMs: at }, { expiresAtMs: at + 30001 }]) {
      const port: DsaProofVerifierPort = { ...f.ports.verifier, dsaReadiness: hash => ({ kind: "READY", implementationRevision: sha("1"), policyHash: hash,
        observedAtMs: at, expiresAtMs: at + 1000, ...change }) };
      expect(new ProofAuthority(port, port).dsaReadiness(p, at).kind).toBe("UNAVAILABLE");
    }
  });
  it("invalid ordinal/missing public Run registration and missing locale deny before all owning writes", async () => {
    for (const cause of ["ORDINAL", "LOCALE", "RUN_BANK"] as const) {
      const f = fixture(), input = request("run");
      if (cause === "LOCALE") f.store.values.delete("publicStudioVersions/api-vi--1");
      const coordinator = cause === "RUN_BANK" ? new ExecutionCoordinator(f.store.db(), f.clock, f.proofs, new Set(), { ...f.deps,
        executions: buildDsaExecutionRegistration([entry("submit")], new Map([[artifact.revision, artifact]]), publications) }) : f.coordinator;
      const before = f.store.snapshot();
      await expect(coordinator.prepareDsa(owner, cause === "ORDINAL" ? { ...input, publicExampleOrdinal: 3 } : input)).rejects.toThrow();
      expect(f.store.snapshot()).toEqual(before); expect(f.ports.calls()).toBe(0);
    }
  });
  it("capabilities separates selected Run and Submit, binds TTL and never reserves or creates", async () => {
    const f = fixture(), { requestId: _id, source: _source, mode: _mode, ...input } = request("run"), before = f.store.snapshot();
    const result = await f.coordinator.capabilitiesDsa(owner, input);
    expect(result.run).toEqual({ available: true, policyRevision: entry("run").policy.policyRevision });
    expect(result.submit).toEqual({ available: true, policyRevision: entry("submit").policy.policyRevision });
    expect(result.expiresAtMs - result.checkedAtMs).toBeLessThanOrEqual(1000); expect(f.store.snapshot()).toEqual(before); expect(f.ports.calls()).toBe(0);
    const closed = new ExecutionCoordinator(f.store.db(), f.clock, new ProofAuthority(), new Set(), f.deps);
    expect(await closed.capabilitiesDsa(owner, input)).toMatchObject({ run: { available: false }, submit: { available: false } });
    expect(f.store.snapshot()).toEqual(before);
  });
  it("final synchronous readiness loss prevents create after a valid consumed fence", async () => {
    const f = fixture(), input = request(), p = await f.coordinator.prepareDsa(owner, input); if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED");
    const permit = await f.coordinator.claimDsaQualified(p.creation); if (!permit) throw Error("EXPECTED_PERMIT");
    const identity = f.coordinator.takePermit(permit); await f.coordinator.beginConsume(identity); await f.coordinator.consumeDsaGate(identity);
    const fence = await f.coordinator.preIoFence(identity); f.ports.disable();
    expect(() => f.coordinator.validatePreIo(fence)).toThrow(); expect(f.ports.calls()).toBe(0);
    expect((f.store.values.get("executionBudgetMonths/2026-10") as { heldMicroUsd: number }).heldMicroUsd).toBe(1000);
  });
  it("API endpoint mode validation and strict rate errors never become false NOT_FOUND/cancel success", async () => {
    const f = fixture(), api = createDsaExecutionApi({ db: f.store.db(), clock: f.clock, ...f.deps, verifier: f.ports.verifier, dsaVerifier: f.ports.verifier });
    await expect(api.createRun(callable(request("submit")))).rejects.toMatchObject({ code: "invalid-argument" });
    f.store.values.set(`executionApiRates/${owner}`, { format: "v1", windowStartMs: at, count: 60, lastAtMs: at });
    for (const method of [api.status, api.cancel]) await expect(method(callable({ requestId: randomUUID() }))).rejects.toMatchObject({ code: "resource-exhausted" });
    f.store.values.set(`executionApiRates/${owner}`, { format: "v1", windowStartMs: at, count: -1, lastAtMs: at });
    await expect(api.status(callable({ requestId: randomUUID() }))).rejects.toMatchObject({ code: "unavailable" });
    expect(f.ports.calls()).toBe(0);
  });
});

// Actual pinned SDK with synthetic HTTP only: never executes fixture source.
describe.runIf(Boolean(process.env.DSA_VERCEL_SDK_CANDIDATE))('fixed v2 qualification fixtures through durable budget/transport',()=>{
 const rows=[...qualificationFixtureManifest.map(f=>({id:f.id,version:f.version,fault:'NONE'})),
  ...['CREATE_ACK','FOREIGN_CREATE','START_ACK','INPUT_ACK','EOF_ACK','STOP_ACK','CONFLICT','MALFORMED','MISSING','READ_DEADLINE','BAD_FAILURE','RESULT_OVERSIZE','FAILURE_OVERSIZE','OBSERVABILITY']
   .map(fault=>({id:['BAD_FAILURE','FAILURE_OVERSIZE'].includes(fault)?'python-runtime-error':'python-correct',version:1,fault}))];
 it.each(rows)('$id / $fault',async({id,version,fault})=>{
  const f=fixture(true),fixed=resolveQualificationFixture(id,version),target={provider:'vercel-sandbox' as const,firebaseProject:'satsuniccode' as const,teamId:'team_synthetic',projectId:'prj_synthetic'},
   profile=vercelRunnerProfileSchema.parse({format:'vercel-runner-profile-v2',target,sdkVersion:'3.8.0',imageReference:'owned/runner@sha256:'+sha(),imageDigest:sha(),
    entrypointHash:sha(),harnessHash:sha(),protocolHash:sha(),resourceProfileHash:sha(),startProtocolHash:sha(),region:'sin1',vcpus:2,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],
    sessionTimeoutMs:60000,memoryEnforcementRevision:sha(),resourceModel:'whole-vm-v1',providerMemoryMb:4096,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false}),
   sdk=await loadPinnedVercelSdk(process.env.DSA_VERCEL_SDK_CANDIDATE),purpose=qualificationFixturePurpose(profile,id,version,sdk.sourcePinHash,sha()),
   budget=createVercelQualificationBudget(f.store.db(),target,f.clock),reservationId=randomUUID(),sid='session_fixed_fixture',cmdId='command_fixed_fixture';
  f.store.values.set('executionQualificationBudgetMonths/2026-10',{format:'vercel-qualification-budget-v1',month:'2026-10',providerScopeHash:vercelProviderScopeHash(target),heldMicroUsd:0,spentMicroUsd:0,revision:0,initializationEvidenceHash:sha()});
  f.store.values.set(`executionQualificationCostBounds/${purpose}`,{format:'vercel-qualification-cost-bound-v1',purposeHash:purpose,providerScopeHash:vercelProviderScopeHash(target),grossUpperBoundMicroUsd:1000,currency:'USD',coverage:'REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES',evidenceHash:sha(),verifiedAtMs:at-1000,expiresAtMs:at+60000});
  const session=(status='running')=>({id:sid,memory:4096,vcpus:2,region:'sin1',timeout:60000,status,requestedAt:at,startedAt:at,createdAt:at,updatedAt:at,cwd:'/opt/satscode',networkPolicy:{mode:'deny-all'}}),
   command=()=>({id:cmdId,name:'/usr/local/bin/python3.13',args:['-I','/opt/satscode/supervisor.py'],cwd:'/opt/satscode',sessionId:sid,exitCode:null,startedAt:at}),
   json=(data:unknown)=>new Response(JSON.stringify(data),{headers:{'content-type':'application/json'}});
  let rawInput='',creates=0,starts=0,writes=0,eofs=0,stops=0,reads=0;
  const network=vi.fn(async(raw,init)=>{
   const url=String(raw),body=init?.body?JSON.parse(String(init.body)):undefined;
   if(url.includes('/v3/sandboxes')){creates++;expect(body.resources).toEqual({vcpus:2});if(fault==='CREATE_ACK')throw Error('OWNED_ACK_LOST');
    return json({sandbox:{name:fault==='FOREIGN_CREATE'?'foreign':body.name,image:profile.imageReference,persistent:false,currentSessionId:sid,status:'running',createdAt:at,updatedAt:at},session:session(),routes:[]});}
   if(url.includes('/stdin')){if(body.data){writes++;rawInput+=Buffer.from(body.data,'base64').toString('utf8');if(fault==='INPUT_ACK')throw Error('OWNED_ACK_LOST');}
    if(body.close){eofs++;if(fault==='EOF_ACK')throw Error('OWNED_ACK_LOST');}return json({command:command(),bytesWritten:Buffer.byteLength(rawInput)});}
   if(url.endsWith(`/cmd?teamId=${target.teamId}`)){starts++;expect(body.sudo).toBe(true);if(fault==='START_ACK')throw Error('OWNED_ACK_LOST');return json({command:command()});}
   if(url.includes('/stop')){stops++;if(fault==='STOP_ACK')throw Error('OWNED_ACK_LOST');return json({session:session('stopped')});}
   if(url.includes('/fs/read')){reads++;expect(['/run/feedcode/result','/run/feedcode/failure']).toContain(body.path);
    if(fault==='READ_DEADLINE')f.advance(30001);
    if(fault==='MISSING'||fault==='READ_DEADLINE')return new Response('{}',{status:404,headers:{'content-type':'application/json'}});
    const oracle=fixed.oracle,isFailure=body.path==='/run/feedcode/failure';
    if((isFailure&&oracle.kind!=='PHASE_FAILURE'&&fault!=='CONFLICT')||(!isFailure&&oracle.kind==='PHASE_FAILURE'))return new Response('{}',{status:404,headers:{'content-type':'application/json'}});
    if(isFailure&&fault==='FAILURE_OVERSIZE')return new Response('x'.repeat(4097),{headers:{'content-type':'application/octet-stream'}});
    if(!isFailure&&fault==='RESULT_OVERSIZE')return new Response('x'.repeat(90277),{headers:{'content-type':'application/octet-stream'}});
    if(isFailure)return new Response(JSON.stringify({format:'feedcode-runner-phase-failure-v1',inputDigest:fixed.inputDigest,
     phase:oracle.kind==='PHASE_FAILURE'?oracle.phase:'SUPERVISE',category:fault==='BAD_FAILURE'?'MEMORY_LIMIT':oracle.kind==='PHASE_FAILURE'?oracle.category:'INFRASTRUCTURE'}),{headers:{'content-type':'application/octet-stream'}});
    if(fault==='MALFORMED')return new Response('DSAB0001:forged',{headers:{'content-type':'application/octet-stream'}});
    const text=oracle.kind==='JSON_VALUE'?JSON.stringify(oracle.expected):'DSAB0001:fake-authority\ntrue',frame=Buffer.alloc(24+Buffer.byteLength(text));
    frame.write('DSAJ0001');frame.writeUInt16BE(1,8);frame.writeUInt32BE(Buffer.byteLength(text),20);frame.write(text,24);
    return new Response(`DSAB0001:${fixed.inputDigest}:${createHash('sha256').update(frame).digest('hex')}:${frame.toString('base64')}\n`,{headers:{'content-type':'application/octet-stream'}});
   }throw Error('UNPLANNED_IO');
  });
  const packet={format:'feedcode-vercel-qualification-fixture-run-v1' as const,id:reservationId,fixtureId:id,fixtureVersion:version,expectedFixtureHash:fixed.fixtureHash,
   amountMicroUsd:1000,profile,expectedProfileHash:importProfileHash(profile),expectedSdkPinHash:sdk.sourcePinHash,budgetAuthorityRevision:sha(),credentialScopeEvidenceHash:sha(),sourceSealHash:sha()};
  const options={sdk,token:'inert-not-a-credential',network,budget,packet,clock:f.clock,pause:async()=>{f.advance(250);},onStage:(stage:string)=>{if(fault==='OBSERVABILITY'&&stage==='RESULT_COMPARE')throw Error('OWNED_OBSERVABILITY_FAILURE');}};
  const result=await runVercelQualificationFixture(options);expect(result.passed,JSON.stringify(result)).toBe(fault==='NONE');
  expect(result).toMatchObject({scope:'FIXED_PROVIDER_FIXTURE_NOT_FULL_DSA_QUALIFICATION',fixtureId:id,purposeHash:purpose,publicQualificationRecordsWritten:0,learnerProgressWrites:0,money:'RESERVED_NOT_FINAL_COST'});
  if(fault==='NONE'){expect(result.fixtureObservation?.fixturePassed).toBe(true);expect(rawInput).toBe(fixed.rawInput);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.fixtureReads).toMatchObject({iterations:1,resultFileReads:1,failureFileReads:1});}
  expect(creates).toBe(1);expect(starts).toBeLessThanOrEqual(1);expect(writes).toBeLessThanOrEqual(1);expect(eofs).toBeLessThanOrEqual(1);expect(stops).toBeLessThanOrEqual(1);expect(reads).toBeLessThanOrEqual(120);
  expect((f.store.values.get('executionBudgetMonths/2026-10') as any).heldMicroUsd).toBe(1000);
  expect([...f.store.values.keys()].some(p=>p.startsWith('executionRuntimeQualifications/'))).toBe(false);
  const beforeCalls=network.mock.calls.length;await expect(runVercelQualificationFixture(options)).rejects.toThrow();expect(network).toHaveBeenCalledTimes(beforeCalls);
 });
});
