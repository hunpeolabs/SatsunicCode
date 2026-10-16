import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { isPinnedVercelSdk, type PinnedVercelSdk } from "./vercel-sdk";
import { createVercelPinnedFetch, vercelRequestBodyHash, type VercelRequestPlan } from "./vercel-transport";
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash,matchesPinnedVercelImage,vercelProviderMemoryMb, type VercelRunnerProfile } from "./vercel-identity";
import { vercelStartSchema, type VercelStartFence } from "./vercel-start";
import { inputDeliverySchema, type InputDelivery } from "./input-delivery";
import { assertAssociation, dsaAttemptSchema, metadataHash, receiptSchema, type DsaDispatchAttempt, type VerifiedProviderReceipt } from "./proofs";

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const digest = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const denied = (): never => { throw Error("VERCEL_SESSION_AUTHORITY_UNAVAILABLE"); };
type Command = { cmdId: string; writeStdin(raw: string): Promise<void>; closeStdin(): Promise<void> };
type Session = { sessionId: string; runCommand(params: unknown): Promise<Command>;
  getCommand(id: string, params?: unknown): Promise<Command>;
  readFileToBuffer(params: unknown): Promise<Buffer | null>; stop(): Promise<unknown> };
type Sandbox = { currentSession(): Session };
type Observation = { resumed?: unknown; sandbox?: { name?: unknown; image?: unknown; persistent?: unknown; currentSessionId?: unknown };
  session?: { id?: unknown; status?: unknown; vcpus?: unknown; memory?:unknown; region?: unknown; timeout?: unknown;
    networkPolicy?: { mode?: unknown } }; command?: { id?: unknown; sessionId?: unknown; name?: unknown; args?:unknown; cwd?:unknown } };
declare const sessionBrand: unique symbol;
export type OwnedVercelSession = Readonly<{ [sessionBrand]: true }>;
export const vercelCleanupFenceSchema = z.object({ format: z.literal("vercel-cleanup-fence-v1"),
  dispatchId: z.string().regex(/^[a-f0-9]{64}$/), attemptId: z.string().uuid(),
  providerScopeHash: z.string().regex(/^[a-f0-9]{64}$/), receiptHash: z.string().regex(/^[a-f0-9]{64}$/),
  sessionId: id, consumptionId: z.string().uuid(), state: z.literal("CONSUMED"),
  consumedAtMs: z.number().int().positive(), expiresAtMs: z.number().int().positive(),
}).strict();
export type VercelCleanupFence = z.infer<typeof vercelCleanupFenceSchema>;
declare const cleanupBrand: unique symbol;
export type VerifiedVercelCleanup = Readonly<{ [cleanupBrand]: true }>;
type State = { attempt: DsaDispatchAttempt; profile: VercelRunnerProfile; session: Session;
  receipt: VerifiedProviderReceipt; fetch: typeof globalThis.fetch; route?: ReturnType<typeof createVercelPinnedFetch>;
  command?: Command; start?: VercelStartFence; phase: "CREATED" | "STARTING" | "STARTED" | "INPUT" | "DELIVERED" | "STOPPING" | "STOPPED" | "UNKNOWN";
  busy: boolean; recovered?: boolean; observedStopped?:boolean; stoppedEvidence?:Observation["session"];
  cleanupConsumed?: boolean; observations: Observation[] };

/** Server-only SDK session driver. It does not mint money, qualification or
 * transaction permits. Caller must persist each consumed fence before invoking
 * a mutation. Private handles and network observations cannot be serialized or
 * reconstructed from learner/provider JSON. Never uses Sandbox resume helpers. */
export function createVercelSdkSessionDriver(options: Readonly<{ sdk: PinnedVercelSdk;
  profile: VercelRunnerProfile; token: string; network: typeof globalThis.fetch; clock?: () => number }>) {
  if (!isPinnedVercelSdk(options.sdk) || typeof options.token !== "string" || !options.token.length ||
    options.token.length>4096 || options.token.split(".").length===3) denied();
  // SDK3.8 calls an ambient OIDC refresh resolver for three-part JWTs before
  // captured HTTP fetch. This Firebase-hosted lane requires explicit opaque
  // PAT/OAuth access tokens; it never receives a refresh token or ambient OIDC.
  const sdk = options.sdk, token = options.token, network = options.network, clock = options.clock ?? Date.now;
  const profile = vercelRunnerProfileSchema.parse(options.profile), profileHash = vercelRunnerProfileHash(profile);
  const scopeHash = vercelProviderScopeHash(profile.target), states = new WeakMap<object, State>();
  const creates = new Set<string>(), cleanupProofs = new WeakMap<object, Readonly<{ dispatchId: string;
    attemptId: string; providerScopeHash: string; sessionId: string; receiptHash: string; evidenceHash: string; verifiedAtMs: number }>>();
  const url = (path: string) => `https://vercel.com/api${path}?teamId=${profile.target.teamId}`;
  const state = (handle: OwnedVercelSession) => states.get(handle) ?? denied();
  const now = () => { const at = clock(); if (!Number.isSafeInteger(at) || at <= 0) denied(); return at; };
  const route = (s: State, requests: VercelRequestPlan["requests"], mode: VercelRequestPlan["mode"], deadlineMs: number) => {
    s.route?.close();
    s.observations = [];
    s.route = createVercelPinnedFetch({ teamId: profile.target.teamId, projectId: profile.target.projectId,
      mode, deadlineMs, maxResponseBytes: 1048576, requests }, async (input, init) => {
      const response = await network(input, init);
      // The pinned boundary owns bounded body consumption. Capture from its
      // returned response below, never duplicate-read an unbounded network body.
      return response;
    }, clock);
  };
  const step = (operation: VercelRequestPlan["requests"][number]["operation"], path: string, body: string) =>
    ({ operation, url: url(path), bodyHash: vercelRequestBodyHash(body) });
  const serial = async <T>(s: State, work: () => Promise<T>): Promise<T> => {
    if (s.busy) denied(); s.busy = true;
    try { return await work(); } finally { s.route?.close(); s.route = undefined; s.busy = false; }
  };
  const commandParameters = (attempt: DsaDispatchAttempt) => ({ cmd: "/usr/local/bin/python3.13",
    args: ["-I", attempt.policy.interface === "js-semantics-v1" ? "/opt/satscode/native/main.py" : "/opt/satscode/supervisor.py"],
    cwd: "/opt/satscode", sudo: true, stdin: true, detached: true });
  const commandBody = (attempt: DsaDispatchAttempt) => {
    const c = commandParameters(attempt);
    return JSON.stringify({ command: c.cmd, args: c.args, cwd: c.cwd, env: {}, sudo: true, attachStdin: true });
  };
  const bindStart = (s: State, raw: unknown) => {
    const f = vercelStartSchema.parse(raw), a = s.attempt;
    if (f.state !== "CONSUMED" || f.ownerUid !== a.ownerUid || f.requestId !== a.requestId ||
      f.attemptId !== a.attemptId || f.dispatchId !== a.dispatchId || f.providerScopeHash !== scopeHash ||
      f.receiptHash !== metadataHash(s.receipt) || f.sessionId !== s.session.sessionId ||
      f.imageDigest !== profile.imageDigest || f.sandboxName !== `dsa-${a.dispatchId.slice(0, 59)}` ||
      f.sourceHash !== a.policy.binding.sourceHash || f.suiteDigest !== a.policy.suiteDigest ||
      f.runtimeProfileHash !== profileHash || f.commandBodyHash !== digest(commandBody(a)) ||
      now() < f.changedAtMs || now() >= f.expiresAtMs) denied();
    return f;
  };
  return Object.freeze({
    profileHash, scopeHash, memoryVerdictAvailable: profile.format === "vercel-runner-profile-v1",
    startCommandBodyHash: (attempt: DsaDispatchAttempt) => digest(commandBody(attempt)),
    async createOnce(rawAttempt: DsaDispatchAttempt): Promise<OwnedVercelSession> {
      const attempt = dsaAttemptSchema.parse(rawAttempt), p = attempt.policy;
      if (attempt.gateState !== "CONSUMED" || !p.vercel || p.vercel.providerScopeHash !== scopeHash ||
        p.vercel.profileHash !== profileHash || p.vercel.imageReference !== profile.imageReference ||
        p.imageId !== profile.imageDigest || p.vercel.memoryEnforcementRevision !== profile.memoryEnforcementRevision ||
        p.entrypointHash!==profile.entrypointHash||p.harnessHash!==profile.harnessHash||p.protocolHash!==profile.protocolHash||
        p.resourceProfileHash!==profile.resourceProfileHash||p.vercel.startProtocolHash !== profile.startProtocolHash || metadataHash(p.target) !== metadataHash(profile.target)) denied();
      if (creates.has(attempt.attemptId)) denied(); creates.add(attempt.attemptId);
      const name = `dsa-${attempt.dispatchId.slice(0, 59)}`;
      const body = JSON.stringify({ projectId: profile.target.projectId, ports: [], timeout: 60000, resources: { vcpus: profile.vcpus },
        image: profile.imageReference, name, persistent: false, networkPolicy: { mode: "deny-all" }, region: profile.region });
      const s = { attempt, profile, phase: "CREATED", busy: false, observations: [] } as unknown as State;
      s.fetch = async (input, init) => {
        if (!s.route) denied();
        const response = await s.route!.fetch(input, init);
        if (response.ok && response.headers.get("content-type")?.includes("application/json"))
          s.observations.push(await response.clone().json() as Observation);
        return response;
      };
      route(s, [step("CREATE", "/v3/sandboxes", body)], "FENCED_MUTATION", now() + 15000);
      try {
        const box = await sdk.create({ teamId: profile.target.teamId, projectId: profile.target.projectId, token,
          image: profile.imageReference, name, persistent: false, networkPolicy: "deny-all", resources: { vcpus: profile.vcpus },
          timeout: 60000, region: profile.region, fetch: s.fetch }) as Sandbox;
        const observed = s.observations.at(-1), session = box.currentSession();
        id.parse(session.sessionId);
        if (observed?.sandbox?.name !== name || !matchesPinnedVercelImage(profile.imageReference,observed.sandbox.image) ||
          observed.sandbox.persistent !== false || observed.sandbox.currentSessionId !== session.sessionId ||
          observed.session?.id !== session.sessionId || observed.session.status !== "running" ||
          observed.session.vcpus !== profile.vcpus || observed.session.memory!==vercelProviderMemoryMb(profile) || observed.session.region !== profile.region || observed.session.timeout !== 60000 ||
          observed.session.networkPolicy?.mode !== "deny-all") denied();
        s.session = session;
        s.receipt = receiptSchema.parse({ format: "v1", attemptId: attempt.attemptId, dispatchId: attempt.dispatchId,
          target: profile.target, imageId: profile.imageDigest, providerId: session.sessionId,
          responseIdentityHash: metadataHash(observed), evidence: { verifier: "vercel-sdk-source-sealed-v1", verifiedAtMs: now(),
            evidenceHash: metadataHash(observed), evidenceRef: `vercel-session:${session.sessionId}` } });
        const handle = Object.freeze(Object.create(null)) as OwnedVercelSession; states.set(handle, s); return handle;
      } finally { s.route?.close(); s.route = undefined; }
    },
    receipt(handle: OwnedVercelSession, attempt: DsaDispatchAttempt): VerifiedProviderReceipt {
      const s = state(handle);
      if (metadataHash(s.attempt) !== metadataHash(attempt)) denied();
      return receiptSchema.parse(s.receipt);
    },
    /** Fresh worker recovery is exact-ID read-only. Never reconstructs CREATE,
     * START or stdin authority; stopped/replaced sessions cannot be resumed. */
    async hydrateKnown(rawAttempt:DsaDispatchAttempt,rawReceipt:VerifiedProviderReceipt|undefined,
      rawStart:VercelStartFence|undefined,deadlineMs:number):Promise<OwnedVercelSession>{
      const attempt=dsaAttemptSchema.parse(rawAttempt),receipt=rawReceipt===undefined?undefined:receiptSchema.parse(rawReceipt),start=rawStart===undefined?undefined:vercelStartSchema.parse(rawStart);
      if(receipt)assertAssociation(receipt,attempt);
      if(!attempt.policy.vercel||attempt.policy.vercel.providerScopeHash!==scopeHash||
        attempt.policy.vercel.profileHash!==profileHash||metadataHash(attempt.policy.target)!==metadataHash(profile.target)||
        attempt.policy.imageId!==profile.imageDigest||attempt.gateState!=="CONSUMED")denied();
      if(start&&(!receipt||start.dispatchId!==attempt.dispatchId||start.attemptId!==attempt.attemptId||start.sessionId!==receipt.providerId||
        start.receiptHash!==metadataHash(receipt)||start.providerScopeHash!==scopeHash||start.imageDigest!==profile.imageDigest||
        start.runtimeProfileHash!==profileHash||start.sourceHash!==attempt.policy.binding.sourceHash||start.suiteDigest!==attempt.policy.suiteDigest||
        start.commandBodyHash!==digest(commandBody(attempt))))denied();
      const name=`dsa-${attempt.dispatchId.slice(0,59)}`,s={attempt,profile,receipt,phase:"UNKNOWN",recovered:true,busy:false,observations:[]} as unknown as State;
      s.fetch=async(input,init)=>{
        if(!s.route)denied();const response=await s.route!.fetch(input,init);
        if(response.ok&&response.headers.get("content-type")?.includes("application/json"))s.observations.push(await response.clone().json() as Observation);
        return response;
      };
      const lookup=url(`/v2/sandboxes/${name}`)+`&projectId=${profile.target.projectId}&resume=false`;
      route(s,[{operation:"READ",url:lookup}],"READ_ONLY",deadlineMs);
      try{
        const box=await sdk.get({teamId:profile.target.teamId,projectId:profile.target.projectId,token,name,resume:false,fetch:s.fetch}) as Sandbox,
          observed=s.observations.at(-1),session=box.currentSession();
        id.parse(session.sessionId);
        if(observed?.resumed===true||observed?.sandbox?.name!==name||!matchesPinnedVercelImage(profile.imageReference,observed.sandbox.image)||observed.sandbox.persistent!==false||
          observed.sandbox.currentSessionId!==session.sessionId||observed.session?.id!==session.sessionId||
          (receipt&&session.sessionId!==receipt.providerId)||
          !["running","stopped"].includes(String(observed.session.status))||observed.session.region!==profile.region||
          observed.session.vcpus!==profile.vcpus||observed.session.memory!==vercelProviderMemoryMb(profile)||observed.session.timeout!==60000||observed.session.networkPolicy?.mode!=="deny-all")denied();
        s.session=session;
        s.observedStopped=observed!.session!.status==="stopped";s.stoppedEvidence=observed!.session;
        s.receipt=receipt??receiptSchema.parse({format:"v1",attemptId:attempt.attemptId,dispatchId:attempt.dispatchId,
          target:profile.target,imageId:profile.imageDigest,providerId:session.sessionId,responseIdentityHash:metadataHash(observed),
          evidence:{verifier:"vercel-sdk-source-sealed-v1",verifiedAtMs:now(),evidenceHash:metadataHash(observed),evidenceRef:`vercel-session:${session.sessionId}`}});
        if(start?.commandId){
          route(s,[{operation:"READ",url:url(`/v2/sandboxes/sessions/${s.receipt.providerId}/cmd/${start.commandId}`)}],"READ_ONLY",deadlineMs);
          const command=await session.getCommand(start.commandId),identity=s.observations.at(-1)?.command;
          const expectedCommand=commandParameters(attempt);
          if(command.cmdId!==start.commandId||identity?.id!==start.commandId||identity.sessionId!==s.receipt.providerId||
            identity.name!==expectedCommand.cmd||metadataHash(identity.args)!==metadataHash(expectedCommand.args)||identity.cwd!==expectedCommand.cwd)denied();
          s.command=command;s.start=start;
        }
        const handle=Object.freeze(Object.create(null)) as OwnedVercelSession;states.set(handle,s);creates.add(attempt.attemptId);return handle;
      }finally{s.route?.close();s.route=undefined;}
    },
    async startOnce(handle: OwnedVercelSession, rawFence: VercelStartFence): Promise<string> {
      const s = state(handle), fence = bindStart(s, rawFence);
      if (s.recovered || s.busy || s.phase !== "CREATED") denied(); s.phase = "STARTING"; s.start = fence;
      return serial(s, async () => {
        route(s, [step("START", `/v2/sandboxes/sessions/${s.session.sessionId}/cmd`, commandBody(s.attempt))], "FENCED_MUTATION", fence.expiresAtMs);
        try {
          const command = await s.session.runCommand(commandParameters(s.attempt)), observed = s.observations.at(-1)?.command;
          id.parse(command.cmdId);
          const expectedCommand=commandParameters(s.attempt);
          if (observed?.id !== command.cmdId || observed.sessionId !== s.session.sessionId || observed.name!==expectedCommand.cmd||
            metadataHash(observed.args)!==metadataHash(expectedCommand.args)||observed.cwd!==expectedCommand.cwd) denied();
          s.command = command; s.phase = "STARTED"; return command.cmdId;
        } catch { s.phase = "UNKNOWN"; throw Error("VERCEL_START_UNCERTAIN"); }
      });
    },
    async deliverOnce(handle: OwnedVercelSession, rawBinding: InputDelivery, raw: string): Promise<void> {
      const s = state(handle), f = inputDeliverySchema.parse(rawBinding), a = s.attempt;
      if (s.recovered || s.busy || s.phase !== "STARTED" || !s.command || f.state !== "CONSUMED" || f.providerScopeHash !== scopeHash ||
        f.ownerUid !== a.ownerUid || f.requestId !== a.requestId || f.attemptId !== a.attemptId || f.dispatchId !== a.dispatchId ||
        f.providerId !== s.session.sessionId || f.imageId !== profile.imageDigest || f.policyHash !== a.policyHash ||
        f.sourceHash !== a.policy.binding.sourceHash || f.suiteDigest !== a.policy.suiteDigest ||
        f.receiptDigest !== metadataHash({ kind: "RECEIPT", data: s.receipt }) || f.inputDigest !== digest(raw) || Buffer.byteLength(raw) > 2097152 ||
        now() < f.changedAtMs || now() >= f.expiresAtMs) denied();
      s.phase = "INPUT";
      await serial(s, async () => {
        const path = `/v2/sandboxes/sessions/${s.session.sessionId}/cmd/${s.command!.cmdId}/stdin`, bytes = Buffer.from(raw);
        const requests = [step("INPUT_PROBE", path, "{}")];
        for (let offset = 0; offset < bytes.length; offset += 524288)
          requests.push(step("INPUT_WRITE", path, JSON.stringify({ data: bytes.subarray(offset, offset + 524288).toString("base64"), offset })));
        requests.push(step("INPUT_EOF", path, JSON.stringify({ offset: bytes.length, close: true })));
        route(s, requests, "FENCED_MUTATION", f.expiresAtMs);
        try { await s.command!.writeStdin(raw); await s.command!.closeStdin(); s.phase = "DELIVERED"; }
        catch { s.phase = "UNKNOWN"; throw Error("VERCEL_INPUT_UNCERTAIN"); }
      });
    },
    async readProtectedOutput(handle: OwnedVercelSession, deadlineMs: number, kind:"RESULT"|"FAILURE"="RESULT"): Promise<Buffer | null> {
      const s = state(handle);
      if(kind!=="RESULT"&&kind!=="FAILURE")denied();
      const path=kind==="RESULT"?"/run/feedcode/result":"/run/feedcode/failure";
      return serial(s, async () => {
        route(s, [step("READ_FILE", `/v2/sandboxes/sessions/${s.session.sessionId}/fs/read`, JSON.stringify({ path }))], "READ_ONLY", deadlineMs);
        return s.session.readFileToBuffer({ path });
      });
    },
    async stopOnce(handle: OwnedVercelSession, rawFence: VercelCleanupFence): Promise<VerifiedVercelCleanup> {
      const s = state(handle), f = vercelCleanupFenceSchema.parse(rawFence), at = now();
      if (s.busy || s.cleanupConsumed || s.phase === "STOPPING" || s.phase === "STOPPED" || f.dispatchId !== s.attempt.dispatchId ||
        f.attemptId !== s.attempt.attemptId || f.providerScopeHash !== scopeHash || f.sessionId !== s.session.sessionId ||
        f.receiptHash !== metadataHash(s.receipt) || at < f.consumedAtMs || at >= f.expiresAtMs ||
        f.expiresAtMs - f.consumedAtMs > 15000) denied();
      s.cleanupConsumed = true; s.phase = "STOPPING";
      return serial(s, async () => {
        route(s, [step("STOP", `/v2/sandboxes/sessions/${s.session.sessionId}/stop`, "")], "FENCED_MUTATION", f.expiresAtMs);
        try {
          await s.session.stop(); const observed = s.observations.at(-1)?.session;
          if (observed?.id !== s.session.sessionId || observed.status !== "stopped") denied();
          const proof = Object.freeze(Object.create(null)) as VerifiedVercelCleanup;
          cleanupProofs.set(proof, Object.freeze({ dispatchId: f.dispatchId, attemptId: f.attemptId,
            providerScopeHash: scopeHash, sessionId: f.sessionId, receiptHash: f.receiptHash,
            evidenceHash: metadataHash(observed), verifiedAtMs: now() }));
          s.phase = "STOPPED"; return proof;
        } catch { s.phase = "UNKNOWN"; throw Error("VERCEL_STOP_UNCERTAIN"); }
      });
    },
    cleanup(proof: VerifiedVercelCleanup) { return cleanupProofs.get(proof) ?? denied(); },
    proveStoppedKnown(handle:OwnedVercelSession,rawFence:VercelCleanupFence):VerifiedVercelCleanup{
      const s=state(handle),f=vercelCleanupFenceSchema.parse(rawFence);
      if(!s.recovered||!s.observedStopped||!s.stoppedEvidence||f.dispatchId!==s.attempt.dispatchId||f.attemptId!==s.attempt.attemptId||
        f.providerScopeHash!==scopeHash||f.sessionId!==s.receipt.providerId||f.receiptHash!==metadataHash(s.receipt)||now()<f.consumedAtMs)denied();
      const proof=Object.freeze(Object.create(null)) as VerifiedVercelCleanup;
      cleanupProofs.set(proof,Object.freeze({dispatchId:f.dispatchId,attemptId:f.attemptId,providerScopeHash:scopeHash,
        sessionId:f.sessionId,receiptHash:f.receiptHash,evidenceHash:metadataHash(s.stoppedEvidence),verifiedAtMs:now()}));return proof;
    },
  });
}
