import { randomUUID } from "node:crypto";
import { ExecutionCoordinator, type DispatchPermit } from "./coordinator";
import { ProofAuthority, type DispatchAttempt } from "./proofs";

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

type PendingComponent = "RECEIPT" | "FINAL_COST" | "OUTCOME" | "NONCREATION_TERMINAL";
type PendingComponentStatus = { component: PendingComponent; code: "PENDING_VERIFICATION" };

/** Dormant internal orchestration. No HTTP export, learner-source evaluation, Modal SDK or credentials. */
export class ExecutionController {
  constructor(private readonly coordinator: ExecutionCoordinator, private readonly proofs: ProofAuthority,
    private readonly provider: ExecutionProviderPort = unavailableProvider, private readonly clock: () => number = Date.now) {}
  async dispatch(permit: DispatchPermit) {
    // This line runs synchronously before the first await. A second invocation cannot reach any I/O.
    const identity = this.coordinator.takePermit(permit);
    if (!this.provider.available) {
      await this.coordinator.abortUnconsumed(identity.ownerUid, identity.requestId, "LOCAL_PREPARATION_FAILED");
      throw Error("PROVIDER_PORT_UNAVAILABLE");
    }
    try {
      await this.coordinator.beginConsume(identity);
      await this.coordinator.consumeGate(identity);
      const fence = await this.coordinator.preIoFence(identity);
      const request = { attempt: fence.attempt, source: fence.payload.source,
        ...(fence.payload.customInput === undefined ? {} : { customInput: fence.payload.customInput }) };
      this.coordinator.validatePreIo(fence);
      // No unrelated await/work between the final validation and the single create invocation.
      const rawReceipt = await this.provider.createOnce(request);
      const receipt = await this.proofs.verifyReceipt(rawReceipt, fence.attempt);
      return await this.coordinator.recordReceipt(identity.ownerUid, identity.requestId, receipt);
    } catch {
      // Gate/RPC/receipt acknowledgement uncertainty never retries create or implies a zero cost.
      // If this persistence also fails, the existing DISPATCHING/consumed sidecar and full hold remain.
      await this.coordinator.markUnknown(identity.ownerUid, identity.requestId).catch(() => undefined);
      throw Error("DISPATCH_UNCERTAIN");
    }
  }
  async finalizeOutcome(ownerUid: string, requestId: string, rawAuthenticatedArtifact: unknown, privateBank: unknown) {
    try {
      const snapshot = await this.coordinator.inspect(ownerUid, requestId);
      const outcome = await this.proofs.verifyOutcome(rawAuthenticatedArtifact, snapshot.attempt);
      await this.coordinator.retain(ownerUid, requestId, outcome);
      // Complete-only grading uses original bytes. Native JS cannot qualify through JSON observations.
      const certificate = this.proofs.grade(outcome, snapshot.job, snapshot.attempt,
        snapshot.integrity, snapshot.qualification, privateBank);
      return await this.coordinator.commitResult(ownerUid, requestId, certificate);
    } catch {
      await this.coordinator.markUnknown(ownerUid, requestId).catch(() => undefined);
      throw Error("OUTCOME_PENDING_VERIFICATION");
    }
  }

  async finalizeCost(ownerUid: string, requestId: string, rawAuthenticatedCost: unknown) {
    const snapshot = await this.coordinator.inspect(ownerUid, requestId);
    const cost = await this.proofs.verifyFinalCost(rawAuthenticatedCost, snapshot.attempt);
    const settlement = await this.coordinator.settleFinalCost(ownerUid, requestId, cost);
    const verified = this.proofs.read(cost);
    if (verified.kind === "COST" && verified.data.kind === "NOT_CREATED_FINAL" &&
        !["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(snapshot.job.state)) {
      try {
        const fresh = await this.coordinator.inspect(ownerUid, requestId);
        const outcome = this.proofs.noncreationOutcome(cost, fresh.attempt);
        await this.coordinator.retain(ownerUid, requestId, outcome);
        const certificate = this.proofs.grade(outcome, fresh.job, fresh.attempt, fresh.integrity, fresh.qualification, undefined);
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
  /** Bounded exact-ID readback only. A lease cannot reconstruct a permit or call create/exec/stop. */
  async reconcile(ownerUid: string, requestId: string, privateBank: unknown) {
    if (!this.provider.available) throw Error("PROVIDER_PORT_UNAVAILABLE");
    const pending = new Map<PendingComponent, PendingComponentStatus>();
    const unresolved = (component: PendingComponent) => pending.set(component, { component, code: "PENDING_VERIFICATION" });
    const snapshot = await this.coordinator.inspect(ownerUid, requestId);
    if (!snapshot.money.providerId || snapshot.attempt.gateState !== "CONSUMED")
      return { status: "UNKNOWN" as const, pages: 0, pendingComponents: [...pending.values()] };
    const leaseId = randomUUID(), duration = 15_000;
    if (!await this.coordinator.acquireReadLease(ownerUid, requestId, leaseId, duration + 1000))
      return { status: "LEASE_BUSY" as const, pages: 0, pendingComponents: [...pending.values()] };
    const started = this.clock(), deadline = started + duration;
    if (!Number.isSafeInteger(started) || !Number.isSafeInteger(deadline)) throw Error("INVALID_TIME");
    let cursor: string | undefined;
    const seen = new Set<string>();
    for (let page = 1; page <= 4; page++) {
      const now = this.clock();
      if (now < started || now >= deadline) return { status: "READBACK_INCOMPLETE" as const, pages: page - 1, pendingComponents: [...pending.values()] };
      const abort = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const read = this.provider.readKnown({ attempt: snapshot.attempt, providerId: snapshot.money.providerId,
          ...(cursor ? { cursor } : {}), deadlineMs: deadline, signal: abort.signal });
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => { abort.abort(); reject(Error("READBACK_DEADLINE")); }, deadline - now);
        });
        const result = await Promise.race([read, timeout]);
        if (result.receipt !== undefined) {
          try {
            const handle = await this.proofs.verifyReceipt(result.receipt, snapshot.attempt);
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
  }
}
