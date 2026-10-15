import { assert, canonical } from "./core.mjs";
export function invokerPolicy(before, row) {
  assert(before.etag, "RECOVERY_INVOKER_ETAG_REQUIRED");
  const worker = row.kind === "eventTrigger" || row.kind === "scheduleTrigger";
  if (worker) {
    assert(
      !before.bindings?.some((b) =>
        b.members?.some(
          (m) => m === "allUsers" || m === "allAuthenticatedUsers",
        ),
      ),
      "RECOVERY_PUBLIC_WORKER_DENIED",
    );
    assert(
      !before.bindings?.some(
        (b) =>
          b.role === "roles/run.invoker" &&
          (b.condition || b.members?.some((m) => !row.principals.includes(m))),
      ),
      "RECOVERY_FOREIGN_WORKER_INVOKER_DENIED",
    );
  }
  const after = structuredClone(before);
  after.version = 3;
  after.bindings ??= [];
  const existing = after.bindings.find(
    (b) => b.role === "roles/run.invoker" && !b.condition,
  );
  if (existing)
    existing.members = [
      ...new Set([...existing.members, ...row.principals]),
    ].sort();
  else
    after.bindings.push({
      role: "roles/run.invoker",
      members: [...row.principals],
    });
  return after;
}
export const policyShape = (p) =>
  canonical({
    bindings: (p.bindings ?? [])
      .map((b) => ({ ...b, members: [...b.members].sort() }))
      .sort((a, b) => canonical(a).localeCompare(canonical(b))),
    other: Object.fromEntries(
      Object.entries(p).filter(
        ([k]) => !["bindings", "etag", "version"].includes(k),
      ),
    ),
  });
