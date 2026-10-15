import { ExecutionCoordinator } from "./coordinator";
import { ExecutionController } from "./controller";
import { createExecutionTimer } from "./performance";

/** Internal composition. A reviewed IAM-bound Firestore trigger must supply only the queue document ID.
 * No browser callable, credentials, automatic create retry, or activation is provided by this module. */
export function createDsaDispatchWorker(coordinator: ExecutionCoordinator, controller: ExecutionController) {
  return async (dispatchId: string) => {
    const timing = createExecutionTimer(), end = timing.begin("claim");
    const permit = await coordinator.claimDsaScheduled(dispatchId); end();
    if (!permit) return { status: "ALREADY_HANDLED" as const, timing: timing.finish() };
    const endDispatch = timing.begin("dispatch");
    await controller.dispatch(permit); endDispatch();
    return { status: "DISPATCHED" as const, timing: timing.finish() };
  };
}
