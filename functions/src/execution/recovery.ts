import type { ExecutionCoordinator } from "./coordinator";
import type { ExecutionController } from "./controller";
import type { DsaDispatchAttempt } from "./proofs";

/** No CREATE, input write, EOF, EXEC or STOP permission exists in this recovery path. */
export function createRunSubmitRecovery(
  coordinator: ExecutionCoordinator,
  controller: ExecutionController,
  fixtureBank: (attempt: DsaDispatchAttempt) => Promise<unknown>,
  clock: () => number = Date.now,
) {
  return async (ownerUid: string, requestId: string) => {
    // A cancellation before dispatch has no attempt; never require one just to observe its terminal state.
    const observed = await coordinator.readDsaJob(ownerUid, { requestId });
    if (observed.kind === "NOT_FOUND") return { status: "NOT_OBSERVABLE" as const };
    if (["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(observed.job.state))
      return { status: "TERMINAL" as const };
    if (observed.job.state === "PREPARED") return { status: "NOT_OBSERVABLE" as const };
    const initial = await coordinator.inspectOwned(ownerUid, requestId);
    const a = initial.attempt,
      now = clock();
    if (!Number.isSafeInteger(now) || now < initial.job.createdAtMs)
      throw Error("INVALID_TIME");
    if (
      a.format !== "v2" ||
      a.gateState !== "CONSUMED" ||
      now < a.consumedAtMs! + 15000
    )
      return { status: "NOT_OBSERVABLE" as const };
    try {
      if (!initial.money.providerId) {
        await controller.recoverDsaReceipt(ownerUid, requestId);
        const refreshed = await coordinator.inspectOwned(ownerUid, requestId);
        if (!refreshed.money.providerId) return {status:"PENDING" as const};
      }
      const bank = await fixtureBank(a);
      const readback = await controller.reconcile(ownerUid, requestId, bank);
      const current = await coordinator.inspectOwned(ownerUid, requestId);
      return {
        status: ["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(
          current.job.state,
        )
          ? ("TERMINAL" as const)
          : ("PENDING" as const),
        readback: readback.status,
      };
    } catch {
      // A losing observer cannot overwrite a live winner, mint a verdict or free its reservation.
      return { status: "PENDING" as const };
    }
  };
}
