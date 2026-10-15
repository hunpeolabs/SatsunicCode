import type { Firestore } from "firebase-admin/firestore";
import { ExecutionCoordinator, dsaDispatchQueueSchema } from "./coordinator";
import { ExecutionController } from "./controller";
import { budgetDispatchId } from "./budget";
import {
  createInputDeliveryWorker,
  type InputDeliveryPort,
} from "./input-delivery-worker";
import { createExecutionTimer } from "./performance";
import type { DsaDispatchAttempt } from "./proofs";
import { createRunSubmitRecovery } from "./recovery";

/** Internal full worker path; public admission never waits for provider execution.
 * A qualified Firestore trigger must supply only its private queue document ID.
 * Duplicate/restarted deliveries never rebuild a CREATE permit or redeliver consumed input. */
export function createRunSubmitWorker(
  db: Firestore,
  coordinator: ExecutionCoordinator,
  controller: ExecutionController,
  inputPort: InputDeliveryPort,
  fixtureBank: (attempt: DsaDispatchAttempt) => Promise<unknown>,
  clock: () => number = Date.now,
  pause: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms)),
  cleanup?: (ownerUid:string,requestId:string)=>Promise<"ACKNOWLEDGED"|"UNKNOWN"|"NOT_REQUIRED">,
) {
  const deliver = createInputDeliveryWorker(coordinator, inputPort, clock);
  const recover = createRunSubmitRecovery(coordinator,controller,fixtureBank,clock);
  return async (dispatchId: string) => {
    if (!/^[a-f0-9]{64}$/.test(dispatchId))
      throw Error("INVALID_DISPATCH_QUEUE_ID");
    const timer = createExecutionTimer(),
      claimEnd = timer.begin("claim");
    const doc = await db.doc(`executionDispatchQueue/${dispatchId}`).get();
    const queue = dsaDispatchQueueSchema.parse(doc.data());
    if (
      queue.dispatchId !== dispatchId ||
      budgetDispatchId(queue) !== dispatchId
    )
      throw Error("INVALID_DISPATCH_QUEUE_BINDING");
    let permit;
    try {permit=await coordinator.claimDsaScheduled(dispatchId);}
    catch(error) {
      claimEnd();
      if(error instanceof Error && error.message==="DISPATCH_QUEUE_EXPIRED") {
        const expired=await coordinator.expireDsaScheduled(dispatchId);
        return {status:expired.kind==="CANCELLED"?"EXPIRED_CANCELLED" as const:"ALREADY_HANDLED" as const,timing:timer.finish()};
      }
      throw Error("DISPATCH_CLAIM_UNAVAILABLE");
    }
    claimEnd();
    const finish=async(status:"TERMINAL"|"READBACK_PENDING"|"ALREADY_HANDLED"|"UNKNOWN")=>{
      let cleanupStatus: "ACKNOWLEDGED"|"UNKNOWN"|"NOT_REQUIRED"|undefined;
      if(cleanup){const end=timer.begin("cleanup");
        try{cleanupStatus=await cleanup(queue.ownerUid,queue.requestId);}catch{cleanupStatus="UNKNOWN";}finally{end();}}
      if(cleanupStatus==="ACKNOWLEDGED"&&status!=="ALREADY_HANDLED"){
        const terminal=await coordinator.inspectOwned(queue.ownerUid,queue.requestId).catch(()=>undefined);
        if(terminal&&["EVALUATED","FAILED_INFRA","CANCELLED"].includes(terminal.job.state))status="TERMINAL";
      }
      return {status,timing:timer.finish(),...(cleanupStatus===undefined?{}:{cleanup:cleanupStatus})};
    };
    if (!permit) {
      const snapshot=await coordinator.inspectOwned(queue.ownerUid,queue.requestId).catch(()=>undefined);
      if(snapshot&&["EVALUATED","FAILED_INFRA","CANCELLED"].includes(snapshot.job.state)&&cleanup)return finish("ALREADY_HANDLED");
      if(snapshot && !["EVALUATED","FAILED_INFRA","CANCELLED"].includes(snapshot.job.state)) {
        const recovery=await recover(queue.ownerUid,queue.requestId);
        if(recovery.status!=="NOT_OBSERVABLE")return recovery.status==="TERMINAL"?finish("TERMINAL"):
          {status:"READBACK_PENDING" as const,timing:timer.finish()};
      }
      return { status: "ALREADY_HANDLED" as const, timing: timer.finish() };
    }
    let dispatchEnd: (() => number) | undefined;
    try {
      dispatchEnd = timer.begin("dispatch");
      const { receipt } = await controller.dispatchWithReceipt(permit);
      dispatchEnd();
      dispatchEnd = undefined;
      const startEnd=timer.begin("providerStart");
      let start:Awaited<ReturnType<ExecutionController["startDsaWithReceipt"]>>;
      try{start=await controller.startDsaWithReceipt(queue.ownerUid, queue.requestId, receipt);}finally{startEnd();}
      if (!["NOT_REQUIRED","ACKNOWLEDGED"].includes(start.status))
        return finish("UNKNOWN");
      const snapshot = await coordinator.inspectOwned(
        queue.ownerUid,
        queue.requestId,
      );
      if (snapshot.attempt.format !== "v2") throw Error("INVALID_DSA_DISPATCH");
      const bank = await fixtureBank(snapshot.attempt);
      const deliveryEnd=timer.begin("delivery");
      let delivery:Awaited<ReturnType<typeof deliver>>;
      try{delivery=await deliver(
        queue.ownerUid,
        queue.requestId,
        receipt,
        bank,
      );}finally{deliveryEnd();}
      // A readback can resolve an uncertain EOF ACK using protected complete output and exact input hash.
      // No new input write is made by reconciliation.
      if (!["ACKNOWLEDGED", "UNKNOWN"].includes(delivery.status))
        return finish("ALREADY_HANDLED");
      const started = clock(),
        deadline = started + 45000;
      if (!Number.isSafeInteger(started) || !Number.isSafeInteger(deadline))
        throw Error("INVALID_TIME");
      for (let polls = 0; polls < 120; polls++) {
        const now = clock();
        if (now < started || now >= deadline) break;
        await controller.reconcile(queue.ownerUid, queue.requestId, bank);
        const state = await coordinator.inspectOwned(
          queue.ownerUid,
          queue.requestId,
        );
        if (
          ["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(state.job.state)
        )
          return finish("TERMINAL");
        await pause(
          Math.min(polls < 5 ? 100 : polls < 15 ? 250 : 500, deadline - now),
        );
      }
      await coordinator.markUnknown(queue.ownerUid, queue.requestId);
      return finish("READBACK_PENDING");
    } catch {
      if (dispatchEnd) {
        try {
          dispatchEnd();
        } catch {
          /* Preserve the original failure path. */
        }
      }
      await coordinator
        .markUnknown(queue.ownerUid, queue.requestId)
        .catch(() => undefined);
      // A crash/failed observer does not award a verdict or release financial reservation.
      return finish("UNKNOWN");
    }
  };
}
