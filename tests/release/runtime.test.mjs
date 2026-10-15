import test from "node:test";
import strict from "node:assert/strict";
import {
  RUNTIME_CONTRACT,
  validateRuntimeContract,
  validateRuntimeReadback,
} from "../../scripts/release/runtime.mjs";
test("runtime contract rejects another identity or unreviewed scaling", () => {
  strict.equal(validateRuntimeContract(RUNTIME_CONTRACT), RUNTIME_CONTRACT);
  for (const patch of [
    { serviceAccount: "295420145391-compute@developer.gserviceaccount.com" },
    { maxInstances: 3 },
    { concurrency: 80 },
    { minInstances: 1 },
  ])
    strict.throws(
      () => validateRuntimeContract({ ...RUNTIME_CONTRACT, ...patch }),
      /UNREVIEWED_RUNTIME/,
    );
});
test("actual provider identity and limits must match frozen contract", () => {
  const observed = {
    serviceAccountEmail: RUNTIME_CONTRACT.serviceAccount,
    maxInstanceCount: 2,
    maxInstanceRequestConcurrency: 2,
  };
  validateRuntimeReadback(observed, RUNTIME_CONTRACT);
  for (const patch of [
    { serviceAccountEmail: "other" },
    { maxInstanceCount: 3 },
    { maxInstanceRequestConcurrency: 80 },
    { minInstanceCount: 1 },
  ])
    strict.throws(
      () =>
        validateRuntimeReadback({ ...observed, ...patch }, RUNTIME_CONTRACT),
      /RUNTIME_IDENTITY_OR_SCALING_MISMATCH/,
    );
});
