import { randomUUID } from "node:crypto";
import { ExecutionCoordinator, type DispatchPermit } from "./coordinator";
import { ProofAuthority, checkedDsaReadiness, qualifiedDsaFixedPolicyHash, type ProofHandle, type DsaFixedPolicy, type DsaReadinessReport, type DsaDispatchAttempt, type DispatchAttempt } from "./proofs";
import type { VercelStartFence } from "./vercel-start";

/** Trusted port contract: one RPC, SDK retry disabled, no preparation/build/network before consumed gate.
 * This batch supplies no implementation. Raw results are still untrusted until the separate verifier accepts them.
 * A future real adapter additionally needs the reviewed binary transport/runtime/billing qualification.
 */
export interface ExecutionProviderPort {
  readonly available: boolean;
  createOnce(request: { attempt: DispatchAttempt; source: string; customInput?: string }): Promise<unknown>;
  readKnown(request: { attempt: DispatchAttempt; providerId: string; cursor?: string;
    deadlineMs: number; signal: AbortSignal }): Promise<{
      receipt?: unknown; outcome?: unknown; finalCost?: unknown; nextCursor?: string;
    }>;
}
const unavailable = async (): Promise<never> => { throw Error("PROVIDER_PORT_UNAVAILABLE"); };
const unavailableProvider: ExecutionProviderPort = { available: false, createOnce: unavailable, readKnown: unavailable };

export interface DsaProviderReadiness {
  readonly implementationRevision: string;
  dsaReadiness(fixedPolicyHash: string, atMs: number): DsaReadinessReport;
  createDsaOnce(request: Readonly<{ attempt: DsaDispatchAttempt; source: string }>): Promise<unknown>;
  readDsaKnown(request: Readonly<{ attempt: DsaDispatchAttempt; providerId: string; cursor?: string;
    deadlineMs: number; signal: AbortSignal }>): Promise<{
      receipt?: unknown; outcome?: unknown; finalCost?: unknown; nextCursor?: string;
    }>;
  findDsaConsumedReceipt?(request: Readonly<{attempt: DsaDispatchAttempt; deadlineMs: number; signal: AbortSignal}>): Promise<unknown>;
  dsaStartCommandBodyHash?(attempt: DsaDispatchAttempt): string;
  startDsaOnce?(request: Readonly<{attempt: DsaDispatchAttempt; fence: VercelStartFence}>): Promise<string>;
}
export type ConfiguredExecutionProvider = ExecutionProviderPort & Partial<DsaProviderReadiness>;
/** Captures methods once before the first request; no request can swap a configured driver. */
export function captureExecutionProvider(port: ConfiguredExecutionProvider = unavailableProvider): ConfiguredExecutionProvider {
  const create = port.createOnce.bind(port), read = port.readKnown.bind(port);
  const complete = typeof port.dsaReadiness === "function" && typeof port.createDsaOnce === "function" &&
    typeof port.readDsaKnown === "function" && /^[a-f0-9]{64}$/.test(port.implementationRevision ?? "");
  const extension = complete ? { implementationRevision: port.implementationRevision!,
    dsaReadiness: port.dsaReadiness!.bind(port), createDsaOnce: port.createDsaOnce!.bind(port),
    readDsaKnown: port.readDsaKnown!.bind(port),
    ...(typeof port.dsaStartCommandBodyHash === "function" && typeof port.startDsaOnce === "function" ? {
      dsaStartCommandBodyHash:port.dsaStartCommandBodyHash.bind(port),startDsaOnce:port.startDsaOnce.bind(port) } : {}),
    ...(typeof port.findDsaConsumedReceipt === "function" ? {findDsaConsumedReceipt:port.findDsaConsumedReceipt.bind(port)} : {}) } : {};
  return Object.freeze({ get available() { return port.available === true; }, createOnce: create, readKnown: read, ...extension });
}
export function requireDsaProviderReadiness(port: ConfiguredExecutionProvider, fixed: DsaFixedPolicy, atMs: number) {
  if (!port.available || !port.dsaReadiness || !port.createDsaOnce || !port.readDsaKnown || !port.implementationRevision)
    throw Error("PROVIDER_PORT_UNAVAILABLE");
  const hash = qualifiedDsaFixedPolicyHash(fixed);
  return checkedDsaReadiness(port.dsaReadiness(hash, atMs), port.implementationRevision, hash, atMs);
}

type PendingComponent = "RECEIPT" | "FINAL_COST" | "OUTCOME" | "NONCREATION_TERMINAL";
type PendingComponentStatus = { component: PendingComponent; code: "PENDING_VERIFICATION" };

/** Dormant internal orchestration. No HTTP export, learner-source evaluation, provider SDK or credentials. */
export class ExecutionController {
  constructor(private readonly coordinator: ExecutionCoordinator, private readonly proofs: ProofAuthority,
    private readonly provider: ConfiguredExecutionProvider = unavailableProvider, private readonly clock: () => number = Date.now) { this.provider = captureExecutionProvider(provider); }
  async dispatch(permit: DispatchPermit) {
    return (await this.dispatchWithReceipt(permit)).job;
  }
  /** Internal worker handoff only. The opaque verified handle is never returned by a public callable. */
  async dispatchWithReceipt(permit: DispatchPermit) {
    // This line runs synchronously before the first await. A second invocation cannot reach any I/O.
    const identity = this.coordinator.takePermit(permit);
    if (!this.provider.available) {
      await this.coordinator.abortUnconsumed(identity.ownerUid, identity.requestId, "LOCAL_PREPARATION_FAILED");
      throw Error("PROVIDER_PORT_UNAVAILABLE");
    }
    try {
      const format = await this.coordinator.beginConsume(identity);
      if (format === "v2") await this.coordinator.consumeDsaGate(identity);
      else await this.coordinator.consumeGate(identity);
      const fence = await this.coordinator.preIoFence(identity);
      let receipt: ProofHandle;
      if (fence.attempt.format === "v2") {
        if (fence.payload.schemaVersion !== 2 || !this.provider.createDsaOnce) throw Error("INVALID_DSA_DISPATCH");
        const request = { attempt: fence.attempt, source: fence.payload.request.source };
        this.coordinator.validatePreIo(fence);
        // The final synchronous authority fence is immediately adjacent to the one captured create call.
        const rawReceipt = await this.provider.createDsaOnce(request);
        receipt = await this.proofs.verifyDsaReceipt(rawReceipt, fence.attempt);
      } else {
        if (fence.payload.schemaVersion !== 1) throw Error("INVALID_LEGACY_DISPATCH");
        const request = { attempt: fence.attempt, source: fence.payload.source,
          ...(fence.payload.customInput === undefined ? {} : { customInput: fence.payload.customInput }) };
        this.coordinator.validatePreIo(fence);
        const rawReceipt = await this.provider.createOnce(request);
        receipt = await this.proofs.verifyReceipt(rawReceipt, fence.attempt);
      }
      return { job: await this.coordinator.recordReceipt(identity.ownerUid, identity.requestId, receipt), receipt };
    } catch {
      // Gate/RPC/receipt acknowledgement uncertainty never retries create or implies a zero cost.
      // If this persistence also fails, the existing DISPATCHING/consumed sidecar and full hold remain.
      await this.coordinator.markUnknown(identity.ownerUid, identity.requestId).catch(() => undefined);
      throw Error("DISPATCH_UNCERTAIN");
    }
  }
  async finalizeOutcome(ownerUid: string, requestId: string, rawAuthenticatedArtifact: unknown, privateBank: unknown) {
    try {
      const snapshot = await this.coordinator.inspectOwned(ownerUid, requestId);
      const outcome = snapshot.attempt.format === "v2" ?
        await this.proofs.verifyDsaOutcome(rawAuthenticatedArtifact, snapshot.attempt) :
        await this.proofs.verifyOutcome(rawAuthenticatedArtifact, snapshot.attempt);
      await this.coordinator.retain(ownerUid, requestId, outcome);
      // Complete-only grading uses original bytes. Native JS cannot qualify through JSON observations.
      const certificate = snapshot.attempt.format === "v2" ?
        this.proofs.gradeDsa(outcome, snapshot.job, snapshot.attempt, snapshot.integrity, snapshot.qualification, privateBank) :
        this.proofs.grade(outcome, snapshot.job, snapshot.attempt, snapshot.integrity, snapshot.qualification, privateBank);
      return await this.coordinator.commitResult(ownerUid, requestId, certificate);
    } catch {
      await this.coordinator.markUnknown(ownerUid, requestId).catch(() => undefined);
      throw Error("OUTCOME_PENDING_VERIFICATION");
    }
  }
  /** Explicit durable START; CREATE never executes the image entrypoint. */
  async startDsaWithReceipt(ownerUid: string, requestId: string, receipt: ProofHandle) {
    const snapshot = await this.coordinator.inspectOwned(ownerUid, requestId), a = snapshot.attempt;
    if (a.format !== "v2") throw Error("INVALID_DSA_DISPATCH");
    if (!a.policy.vercel) return {status:"NOT_REQUIRED" as const};
    if (!this.provider.startDsaOnce || !this.provider.dsaStartCommandBodyHash) throw Error("VERCEL_START_PORT_UNAVAILABLE");
    const record = await this.coordinator.prepareVercelStart(ownerUid, requestId, receipt, this.provider.dsaStartCommandBodyHash(a));
    if (record.state !== "PREPARED") return {status:record.state};
    const consumptionId = randomUUID();
    const fence = await this.coordinator.consumeVercelStart(ownerUid, requestId, consumptionId);
    try {
      const now = this.clock();
      if (!Number.isSafeInteger(now) || now < fence.changedAtMs || now >= fence.expiresAtMs) throw Error("VERCEL_START_EXPIRED");
      const commandId = await this.provider.startDsaOnce({attempt:a,fence});
      await this.coordinator.acknowledgeVercelStart(ownerUid, requestId, consumptionId, commandId);
      return {status:"ACKNOWLEDGED" as const};
    } catch {
      await this.coordinator.acknowledgeVercelStart(ownerUid, requestId, consumptionId).catch(()=>undefined);
      await this.coordinator.markUnknown(ownerUid, requestId).catch(()=>undefined);
      return {status:"UNKNOWN" as const};
    }
  }

  async finalizeCost(ownerUid: string, requestId: string, rawAuthenticatedCost: unknown) {
    const snapshot = await this.coordinator.inspectOwned(ownerUid, requestId);
    const cost = snapshot.attempt.format === "v2" ?
      await this.proofs.verifyDsaFinalCost(rawAuthenticatedCost, snapshot.attempt) :
      await this.proofs.verifyFinalCost(rawAuthenticatedCost, snapshot.attempt);
    const settlement = await this.coordinator.settleFinalCost(ownerUid, requestId, cost);
    const verified = this.proofs.read(cost);
    if (verified.kind === "COST" && verified.data.kind === "NOT_CREATED_FINAL" &&
        !["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(snapshot.job.state)) {
      try {
        const fresh = await this.coordinator.inspectOwned(ownerUid, requestId);
        const outcome = fresh.attempt.format === "v2" ? this.proofs.noncreationOutcomeDsa(cost, fresh.attempt) :
          this.proofs.noncreationOutcome(cost, fresh.attempt);
        await this.coordinator.retain(ownerUid, requestId, outcome);
        const certificate = fresh.attempt.format === "v2" ?
          this.proofs.gradeDsa(outcome, fresh.job, fresh.attempt, fresh.integrity, fresh.qualification, undefined) :
          this.proofs.grade(outcome, fresh.job, fresh.attempt, fresh.integrity, fresh.qualification, undefined);
        return { settlement, terminal: await this.coordinator.commitResult(ownerUid, requestId, certificate) };
      } catch {
        // Financial finality already committed. A pending terminal projection must not disguise it as unpaid.
        return { settlement, terminal: { status: "PENDING_VERIFICATION" as const } };
      }
    }
    return { settlement };
  }
  cancelIntent(ownerUid: string, requestId: string) {
    // No terminate operation, no false learner failure and no financial release.
    return this.coordinator.recordCancelIntent(ownerUid, requestId);
  }
  /** Recover association after a lost CREATE acknowledgement; absence never proves noncreation. */
  async recoverDsaReceipt(ownerUid: string, requestId: string) {
    const snapshot = await this.coordinator.inspectOwned(ownerUid, requestId);
    if (snapshot.money.providerId) return {status:"KNOWN" as const};
    if (!this.provider.available || !this.provider.findDsaConsumedReceipt ||
      snapshot.attempt.format !== "v2" || snapshot.attempt.gateState !== "CONSUMED")
      return {status:"UNKNOWN" as const};
    const started=this.clock(), deadlineMs=started+15000;
    if(!Number.isSafeInteger(started)||started<snapshot.attempt.consumedAtMs!||!Number.isSafeInteger(deadlineMs))throw Error("INVALID_TIME");
    const leaseId=randomUUID();
    if(!await this.coordinator.acquireReadLease(ownerUid,requestId,leaseId,16000))return {status:"LEASE_BUSY" as const};
    const abort=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
    try {
      const raw=await Promise.race([
        this.provider.findDsaConsumedReceipt({attempt:snapshot.attempt,deadlineMs,signal:abort.signal}),
        new Promise<never>((_,reject)=>{timer=setTimeout(()=>{abort.abort();reject(Error("READBACK_DEADLINE"));},15000);}),
      ]);
      if(abort.signal.aborted||this.clock()>=deadlineMs)throw Error("READBACK_DEADLINE");
      const receipt=await this.proofs.verifyDsaReceipt(raw,snapshot.attempt);
      await this.coordinator.recordReceipt(ownerUid,requestId,receipt);
      return {status:"RECORDED" as const};
    } finally {if(timer!==undefined)clearTimeout(timer);abort.abort();
      await this.coordinator.releaseReadLease(ownerUid,requestId,leaseId).catch(()=>undefined);}
  }
  /** Bounded exact-ID readback only. A lease cannot reconstruct a permit or call create/exec/stop. */
  async reconcile(ownerUid: string, requestId: string, privateBank: unknown) {
    if (!this.provider.available) throw Error("PROVIDER_PORT_UNAVAILABLE");
    const pending = new Map<PendingComponent, PendingComponentStatus>();
    const unresolved = (component: PendingComponent) => pending.set(component, { component, code: "PENDING_VERIFICATION" });
    const snapshot = await this.coordinator.inspectOwned(ownerUid, requestId);
    if (!snapshot.money.providerId || snapshot.attempt.gateState !== "CONSUMED")
      return { status: "UNKNOWN" as const, pages: 0, pendingComponents: [...pending.values()] };
    const leaseId = randomUUID(), duration = 15_000;
    if (!await this.coordinator.acquireReadLease(ownerUid, requestId, leaseId, duration + 1000))
      return { status: "LEASE_BUSY" as const, pages: 0, pendingComponents: [...pending.values()] };
    const started = this.clock(), deadline = started + duration;
    if (!Number.isSafeInteger(started) || !Number.isSafeInteger(deadline)) throw Error("INVALID_TIME");
    let cursor: string | undefined;
    const seen = new Set<string>();
    try { for (let page = 1; page <= 4; page++) {
      const now = this.clock();
      if (now < started || now >= deadline) return { status: "READBACK_INCOMPLETE" as const, pages: page - 1, pendingComponents: [...pending.values()] };
      const abort = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const common = { providerId: snapshot.money.providerId, ...(cursor ? { cursor } : {}), deadlineMs: deadline, signal: abort.signal };
        const read = snapshot.attempt.format === "v2" ?
          (this.provider.readDsaKnown ? this.provider.readDsaKnown({ ...common, attempt: snapshot.attempt }) : Promise.reject(Error("PROVIDER_PORT_UNAVAILABLE"))) :
          this.provider.readKnown({ ...common, attempt: snapshot.attempt });
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => { abort.abort(); reject(Error("READBACK_DEADLINE")); }, deadline - now);
        });
        const result = await Promise.race([read, timeout]);
        if (result.receipt !== undefined) {
          try {
            const handle = snapshot.attempt.format === "v2" ?
              await this.proofs.verifyDsaReceipt(result.receipt, snapshot.attempt) :
              await this.proofs.verifyReceipt(result.receipt, snapshot.attempt);
            await this.coordinator.recordReceipt(ownerUid, requestId, handle);
            pending.delete("RECEIPT");
          } catch { unresolved("RECEIPT"); }
        }
        // Components have independent proof gates. Prioritize factual cost even when receipt/outcome is bad.
        if (result.finalCost !== undefined) {
          try {
            const cost = await this.finalizeCost(ownerUid, requestId, result.finalCost);
            pending.delete("FINAL_COST");
            if (cost.terminal && cost.terminal.status !== "COMMITTED") unresolved("NONCREATION_TERMINAL");
            else if (cost.terminal) pending.delete("NONCREATION_TERMINAL");
          } catch { unresolved("FINAL_COST"); }
        }
        if (result.outcome !== undefined) {
          try {
            const outcome = await this.finalizeOutcome(ownerUid, requestId, result.outcome, privateBank);
            if (outcome.status === "COMMITTED") pending.delete("OUTCOME");
            else unresolved("OUTCOME");
          } catch { unresolved("OUTCOME"); }
        }
        // Only four fixed component keys can be retained, regardless of provider errors/pages.
        if (result.nextCursor === undefined) return { status: pending.size ? "READBACK_PENDING" as const : "READBACK_COMPLETE" as const,
          pages: page, pendingComponents: [...pending.values()] };
        if (!/^[a-zA-Z0-9_./:-]{1,256}$/.test(result.nextCursor) || seen.has(result.nextCursor))
          throw Error("INVALID_READBACK_CURSOR");
        seen.add(result.nextCursor); cursor = result.nextCursor;
      } finally { if (timer !== undefined) clearTimeout(timer); abort.abort(); }
    }
    return { status: "READBACK_INCOMPLETE" as const, pages: 4, pendingComponents: [...pending.values()] };
    } finally {await this.coordinator.releaseReadLease(ownerUid,requestId,leaseId).catch(()=>undefined);}
  }
}
