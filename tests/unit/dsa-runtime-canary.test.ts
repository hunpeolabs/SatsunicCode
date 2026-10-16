import { createHash, randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Firestore, Transaction, DocumentReference } from "firebase-admin/firestore";
import { type DsaCallableInput } from "../../functions/src/execution/actor";
import { createDsaExecutionApi } from "../../functions/src/execution/api";
import { ExecutionCoordinator } from "../../functions/src/execution/coordinator";
import { ExecutionController, captureExecutionProvider, type ConfiguredExecutionProvider } from "../../functions/src/execution/controller";
import { ProofAuthority, metadataHash, qualifiedDsaFixedPolicyHash, dsaFixedPolicySchema,
  receiptSchema, outcomeSchema, costSchema, type DsaProofVerifierPort, type VerifiedOutcomeArtifact } from "../../functions/src/execution/proofs";
import { buildDsaExecutionRegistration, dsaExecutionRegistrationDigest } from "../../functions/src/execution/registration";
import { dsaExecutionContext } from "../../functions/src/execution/dsa-identity";
import { dsaPublicationEvidenceDigest, type DsaRegistrationPort } from "../../functions/src/studio-dsa";
import { dsaPublicationPair, studioDsaPublication } from "../../packages/domain/src/studio-dsa";
import { parseDsaPublicArtifact, artifactHashInput } from "../../packages/contracts/src/dsa-public";
import { dsaExecutionInputSchema } from "../../packages/contracts/src/execution";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
const at = Date.UTC(2026, 9, 13, 12), owner = "api-synthetic-owner", sha = (c = "a") => c.repeat(64);
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();vi.useRealTimers();});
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
import { permitsDsaRuntimeCanary } from "../../functions/src/dsa-runtime-canary";
import * as runtimeModule from "../../functions/src/dsa-runtime";
import * as sourceModule from "../../functions/src/dsa-runtime-source";
import * as apiModule from "../../functions/src/execution/api";
import * as firestoreModule from "firebase-admin/firestore";
vi.mock("firebase-admin/firestore",async importOriginal=>({...await importOriginal<typeof import("firebase-admin/firestore")>(),getFirestore:vi.fn()}));
const canaryNow=Date.UTC(2026,9,16,3),canaryExpiry=Date.UTC(2026,9,16,4,25),canaryRevision=sha("b");
const canaryManifest={expiresAtMs:canaryExpiry,limits:{daily:2,concurrent:1}};
function canaryRecord(){return {format:"feedcode-runtime-canary-admission-v1",runtimeRevision:canaryRevision,
  actorUidSha256:createHash("sha256").update(owner).digest("hex"),utcDay:"2026-10-16",expiresAtMs:canaryExpiry};}
function canaryDb(value:unknown){return {doc:vi.fn(()=>({get:vi.fn(async()=>({exists:value!==undefined,data:()=>value}))}))} as unknown as Firestore;}
describe("private one-owner canary admission; synthetic records, no cloud",()=>{
  it("allows the approved UID only with exact revision/day/deadline and combined daily2",async()=>{
    expect(await permitsDsaRuntimeCanary(canaryDb(canaryRecord()),canaryRevision,owner,canaryManifest,()=>canaryNow)).toBe(true);
    expect(await permitsDsaRuntimeCanary(canaryDb(canaryRecord()),canaryRevision,"foreign",canaryManifest,()=>canaryNow)).toBe(false);
  });
  it.each([undefined,{}, {...canaryRecord(),extra:true},{...canaryRecord(),actorUidSha256:[sha()]},
    {...canaryRecord(),runtimeRevision:sha("c")},{...canaryRecord(),utcDay:"2026-10-17"},
    {...canaryRecord(),expiresAtMs:canaryExpiry+1},{...canaryRecord(),expiresAtMs:NaN},
    {...canaryRecord(),actorUidSha256:sha("f")}])("closes missing, malformed or mismatched records %#",async value=>{
    expect(await permitsDsaRuntimeCanary(canaryDb(value),canaryRevision,owner,canaryManifest,()=>canaryNow)).toBe(false);
  });
  it.each([canaryExpiry,canaryExpiry+1,canaryNow-86400000,NaN,Infinity])("closes expired/foreignday/invalid clocks %s",async now=>{
    expect(await permitsDsaRuntimeCanary(canaryDb(canaryRecord()),canaryRevision,owner,canaryManifest,()=>now)).toBe(false);
  });
  it.each([{daily:20,concurrent:1},{daily:2,concurrent:2}])("rejects broader quotas before private reads %j",async limits=>{
    const db=canaryDb(canaryRecord());expect(await permitsDsaRuntimeCanary(db,canaryRevision,owner,{...canaryManifest,limits},()=>canaryNow)).toBe(false);
    expect(db.doc).not.toHaveBeenCalled();
  });
  it("rejects unequal manifest expiry and cross-midnight expiry",async()=>{
    expect(await permitsDsaRuntimeCanary(canaryDb(canaryRecord()),canaryRevision,owner,{...canaryManifest,expiresAtMs:canaryExpiry+1},()=>canaryNow)).toBe(false);
    const expiresAtMs=Date.UTC(2026,9,17);expect(await permitsDsaRuntimeCanary(canaryDb({...canaryRecord(),expiresAtMs}),canaryRevision,owner,{...canaryManifest,expiresAtMs},()=>canaryNow)).toBe(false);
  });
  it("bounds read failure/timeout and rechecks the clock after a delayed read",async()=>{
    vi.useFakeTimers();
    const db={doc:()=>({get:()=>new Promise(()=>{})})} as unknown as Firestore;
    const result=permitsDsaRuntimeCanary(db,canaryRevision,owner,canaryManifest,()=>canaryNow);
    await vi.advanceTimersByTimeAsync(5000);expect(await result).toBe(false);
    const failed={doc:()=>({get:async()=>{throw Error("PRIVATE_DETAILS");}})} as unknown as Firestore;
    expect(await permitsDsaRuntimeCanary(failed,canaryRevision,owner,canaryManifest,()=>canaryNow)).toBe(false);
    let now=canaryNow;const delayed={doc:()=>({get:async()=>{now=canaryExpiry;return {exists:true,data:canaryRecord};}})} as unknown as Firestore;
    expect(await permitsDsaRuntimeCanary(delayed,canaryRevision,owner,canaryManifest,()=>now)).toBe(false);
  });
  it("actual callable adapter checks every warm-cache request and retains status/cancel",async()=>{
    vi.stubEnv("FUNCTIONS_EMULATOR","false");vi.stubEnv("DSA_VERCEL_RUNTIME_REVISION",canaryRevision);
    vi.spyOn(Date,"now").mockReturnValue(canaryNow);
    let record:unknown=canaryRecord();const reads:string[]=[];
    const db={doc:(path:string)=>({get:async()=>{reads.push(path);return {exists:record!==undefined,data:()=>record};}})} as unknown as Firestore;
    vi.spyOn(firestoreModule,"getFirestore").mockReturnValue(db);
    const methods=["createRun","createSubmission","capabilities","status","cancel"] as const;
    const active=Object.fromEntries(methods.map(m=>[m,vi.fn(async()=>({lane:"active",method:m}))]));
    const closed=Object.fromEntries(methods.map(m=>[m,vi.fn(async()=>({lane:"closed",method:m}))]));
    vi.spyOn(apiModule,"createDsaExecutionApi").mockReturnValue(closed as unknown as ReturnType<typeof createDsaExecutionApi>);
    const load=vi.spyOn(runtimeModule,"loadDsaRuntime").mockResolvedValue({api:active,manifest:canaryManifest,expiresAtMs:canaryExpiry} as unknown as Awaited<ReturnType<typeof runtimeModule.loadDsaRuntime>>);
    vi.spyOn(sourceModule,"getDsaRuntimeSourceIdentity").mockReturnValue({revision:sha(),compatibleImplementationRevisions:[]});
    const handlers=await import("../../functions/src/dsa-callables");
    const run=(fn:unknown,req:DsaCallableInput)=> (fn as {run:(r:DsaCallableInput)=>Promise<unknown>}).run(req);
    const req=callable({}),foreign={...req,auth:{...req.auth!,uid:"foreign"}};
    for(const fn of [handlers.createDsaRunV1,handlers.createDsaSubmissionV1,handlers.getDsaExecutionCapabilitiesV1]){
      expect(await run(fn,req)).toMatchObject({lane:"active"});expect(await run(fn,foreign)).toMatchObject({lane:"closed"});
    }
    expect(load).toHaveBeenCalledTimes(1);expect(reads).toHaveLength(6);
    record=undefined;expect(await run(handlers.createDsaRunV1,req)).toMatchObject({lane:"closed"});
    const before=reads.length;
    expect(await run(handlers.getDsaExecutionJobV1,req)).toMatchObject({lane:"active",method:"status"});
    expect(await run(handlers.cancelDsaExecutionV1,req)).toMatchObject({lane:"active",method:"cancel"});expect(reads.length).toBe(before);
    await expect(run(handlers.createDsaRunV1,{...req,auth:undefined})).rejects.toThrow("AUTH_REQUIRED");
    await expect(run(handlers.createDsaRunV1,{...req,app:undefined})).rejects.toThrow("APP_CHECK_REQUIRED");expect(reads.length).toBe(before);
  });
  it("actual coordinator shares daily2 across Run+Submit, replay and cancellation never restore a slot",async()=>{
    const f=fixture(),deps={...f.deps,limits:{daily:2,concurrent:1}},c=new ExecutionCoordinator(f.store.db(),f.clock,f.proofs,new Set(),deps);
    const run=request("run"),submit=request("submit");
    expect((await c.prepareDsa(owner,run)).kind).toBe("CREATED");
    expect((await c.prepareDsa(owner,run)).kind).toBe("REPLAY");
    await expect(c.prepareDsa(owner,submit)).rejects.toThrow("QUOTA_EXCEEDED");
    expect((await c.cancelDsaPrepared(owner,{requestId:run.requestId})).kind).toBe("CANCELLED");
    expect((await c.prepareDsa(owner,submit)).kind).toBe("CREATED");
    expect((await c.cancelDsaPrepared(owner,{requestId:submit.requestId})).kind).toBe("CANCELLED");
    expect(f.store.values.get(`executionOwners/${owner}/days/2026-10-13`)).toEqual({count:2});
    await expect(c.prepareDsa(owner,request("run"))).rejects.toThrow("QUOTA_EXCEEDED");
    expect(f.ports.calls()).toBe(0);
  });
  it("simultaneous actual coordinator requests serialize against the shared day counter",async()=>{
    const f=fixture(),original=f.store.runTransaction.bind(f.store);let queue=Promise.resolve();
    // Synthetic serializable transaction scheduler; not a Firestore emulator claim.
    f.store.runTransaction=<T>(body:(tx:Transaction)=>Promise<T>)=>{const next=queue.then(()=>original(body));queue=next.then(()=>{},()=>{});return next;};
    const c=new ExecutionCoordinator(f.store.db(),f.clock,f.proofs,new Set(),{...f.deps,limits:{daily:2,concurrent:1}});
    const results=await Promise.allSettled([c.prepareDsa(owner,request("run")),c.prepareDsa(owner,request("submit"))]);
    expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    expect(f.store.values.get(`executionOwners/${owner}/days/2026-10-13`)).toEqual({count:1});
    expect(f.ports.calls()).toBe(0);
  });
});
