import { assert } from "./core.mjs";
import { normalizeResource } from "./bootstrap-recovery.mjs";
export function validateEventDestination(trigger, f, service) {
  const functionName = normalizeResource(f.name),
    run = normalizeResource(service);
  assert(
    /^projects\/satsuniccode\/locations\/us-central1\/functions\/dispatchDsaExecutionV1$/.test(
      functionName,
    ) &&
      run ===
        "projects/satsuniccode/locations/us-central1/services/dispatchdsaexecutionv1",
    "RECOVERY_EVENT_RESOURCE_INVALID",
  );
  assert(
    normalizeResource(trigger.name) ===
      normalizeResource(f.eventTrigger?.trigger) &&
      /^projects\/satsuniccode\/locations\/asia-southeast1\/triggers\/[A-Za-z0-9_-]+$/.test(
        normalizeResource(trigger.name),
      ) &&
      trigger.serviceAccount === f.serviceConfig.serviceAccountEmail &&
      f.eventTrigger.serviceAccountEmail === trigger.serviceAccount,
    "RECOVERY_EVENT_IDENTITY_INVALID",
  );
  const d = trigger.destination;
  assert(
    d &&
      Object.keys(d).length === 1 &&
      ["cloudRun", "cloudFunction"].includes(Object.keys(d)[0]),
    "RECOVERY_EVENT_DESTINATION_UNION_INVALID",
  );
  if (Object.hasOwn(d, "cloudFunction"))
    assert(
      typeof d.cloudFunction === "string" &&
        normalizeResource(d.cloudFunction) === functionName,
      "RECOVERY_EVENT_TARGET_INVALID",
    );
  else {
    const c = d.cloudRun;
    assert(
      c &&
        Object.keys(c).every((k) =>
          ["service", "region", "path"].includes(k),
        ) &&
        (!Object.hasOwn(c, "path") || c.path === "") &&
        c.service === "dispatchdsaexecutionv1" &&
        c.region === "us-central1",
      "RECOVERY_EVENT_TARGET_INVALID",
    );
  }
  return true;
}
