import { randomUUID } from "node:crypto";
import type { ExecutionCoordinator } from "./coordinator";
import type { ProofHandle } from "./proofs";
import type { InputDelivery } from "./input-delivery";

/** Trusted adapter contract: exactly one stdin write sequence and one EOF, SDK retries disabled.
 * No CREATE/EXEC/STOP. ACK means both delivery and EOF were acknowledged. */
export interface InputDeliveryPort {
  deliverOnce(
    request: Readonly<{ binding: InputDelivery; raw: string }>,
  ): Promise<void>;
}

/** Internal only; no public endpoint or provider adapter is enabled by constructing this worker. */
export function createInputDeliveryWorker(
  coordinator: ExecutionCoordinator,
  port: InputDeliveryPort,
  clock: () => number = Date.now,
) {
  const deliverOnce = port.deliverOnce.bind(port);
  return async (
    ownerUid: string,
    requestId: string,
    receipt: ProofHandle,
    privateBank: unknown,
  ) => {
    const prepared = await coordinator.prepareInputDelivery(
      ownerUid,
      requestId,
      receipt,
      privateBank,
    );
    if (prepared.record.state !== "PREPARED")
      return { status: prepared.record.state };
    const consumptionId = randomUUID();
    try {
      const binding = await coordinator.consumeInput(
        ownerUid,
        requestId,
        prepared.record.inputDigest,
        consumptionId,
      );
      // Consumption acknowledgement uncertainty never reaches I/O. No timer expiration can renew this gate.
      const now = clock();
      if (
        !Number.isSafeInteger(now) ||
        now < binding.changedAtMs ||
        now >= binding.expiresAtMs
      )
        throw Error("INPUT_DELIVERY_EXPIRED");
      await deliverOnce(
        Object.freeze({ binding: Object.freeze(binding), raw: prepared.raw }),
      );
      await coordinator.acknowledgeInput(
        ownerUid,
        requestId,
        consumptionId,
        true,
      );
      return { status: "ACKNOWLEDGED" as const };
    } catch {
      // A competing delivery owns its consumed gate. A duplicate observer must not mark its job unknown.
      const observed = await coordinator
        .observeInputDelivery(ownerUid, requestId)
        .catch(() => undefined);
      if (observed?.consumptionId && observed.consumptionId !== consumptionId)
        return { status: observed.state };
      if (observed?.state === "ACKNOWLEDGED")
        return { status: "ACKNOWLEDGED" as const };
      // Unknown before/after input write or EOF never retries delivery or releases financial holds.
      await coordinator
        .acknowledgeInput(ownerUid, requestId, consumptionId, false)
        .catch(() => undefined);
      await coordinator.markUnknown(ownerUid, requestId).catch(() => undefined);
      return { status: "UNKNOWN" as const };
    }
  };
}
