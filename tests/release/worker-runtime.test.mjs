import test from "node:test";
import assert from "node:assert/strict";
import {
  RUNTIME_CONTRACT, runtimeContractFor, validateRuntimeContract,
  validateRuntimeReadback,
} from "../../scripts/release/runtime.mjs";

const ids = ["dispatchDsaExecutionV1", "recoverDsaExecutionsV1"];
test("dedicated worker profiles are immutable and exact export-bound", () => {
  for (const id of ids) {
    const expected = runtimeContractFor(id);
    assert.equal(expected.serviceAccount, "release-runner-runtime@satsuniccode.iam.gserviceaccount.com");
    assert.equal(expected.concurrency, 1);
    assert.equal(expected.maxInstances, id === ids[0] ? 2 : 1);
    assert.ok(Object.isFrozen(expected));
    assert.equal(validateRuntimeContract({ ...expected }, id).serviceAccount, expected.serviceAccount);
    for (const other of [undefined, "publicDiscovery", "unknownWorker", "__proto__", ...ids.filter(x => x !== id)])
      assert.throws(() => validateRuntimeContract(expected, other), /UNREVIEWED_RUNTIME/);
    assert.throws(() => validateRuntimeContract(RUNTIME_CONTRACT, id), /UNREVIEWED_RUNTIME/);
    for (const change of [
      { serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com" },
      { minInstances: 1 }, { maxInstances: 3 }, { concurrency: 2 },
    ]) assert.throws(() => validateRuntimeContract({ ...expected, ...change }, id), /UNREVIEWED_RUNTIME/);
  }
  assert.equal(runtimeContractFor("publicDiscovery"), RUNTIME_CONTRACT);
});
test("provider readback rejects worker identity, scaling and ID substitutions", () => {
  for (const id of ids) {
    const expected = runtimeContractFor(id);
    const actual = {
      serviceAccountEmail: expected.serviceAccount,
      minInstanceCount: 0, maxInstanceCount: expected.maxInstances,
      maxInstanceRequestConcurrency: expected.concurrency,
    };
    validateRuntimeReadback(actual, expected, id);
    assert.throws(() => validateRuntimeReadback(actual, expected, "publicDiscovery"), /UNREVIEWED_RUNTIME/);
    for (const change of [
      { serviceAccountEmail: "wrong@satsuniccode.iam.gserviceaccount.com" },
      { minInstanceCount: 1 }, { maxInstanceCount: 3 }, { maxInstanceRequestConcurrency: 2 },
    ]) assert.throws(() => validateRuntimeReadback({ ...actual, ...change }, expected, id), /FUNCTION_RUNTIME/);
  }
});
