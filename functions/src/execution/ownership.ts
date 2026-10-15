import { z } from "zod/v3";

// Internal immutable ownership marker, never a learner request or public projection field.
export const ATOMIC_COORDINATION_OWNER = "atomic-coordinator-v1" as const;
export const coordinationOwnerSchema = z.literal(ATOMIC_COORDINATION_OWNER).optional();
export type ExecutionOwnership = { coordinationOwner?: typeof ATOMIC_COORDINATION_OWNER };

function marker(value: object) {
  return coordinationOwnerSchema.parse((value as { coordinationOwner?: unknown }).coordinationOwner);
}
/** Legacy mutators may operate only on unmarked standalone records. */
export function requireStandaloneOwnership(value: object): void {
  if (marker(value) !== undefined) throw Error("COORDINATOR_OWNED_OPERATION");
}
/** No adoption, migration or partial ownership is allowed by the coordinator. */
export function requireAtomicOwnership(...values: readonly object[]): void {
  if (!values.length || values.some(value => marker(value) !== ATOMIC_COORDINATION_OWNER))
    throw Error("COORDINATOR_OWNERSHIP_MISMATCH");
}
