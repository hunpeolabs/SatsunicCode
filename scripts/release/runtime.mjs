import { isDeepStrictEqual } from "node:util";
import { growthAuthRuntime } from "./growth-contract.mjs";
export const RUNTIME_CONTRACT = Object.freeze({
  serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com",
  minInstances: 0,
  maxInstances: 2,
  concurrency: 2,
});
const dispatchRuntime = Object.freeze({
  serviceAccount: "release-runner-runtime@satsuniccode.iam.gserviceaccount.com",
  minInstances: 0,
  maxInstances: 2,
  concurrency: 1,
});
const recoveryRuntime = Object.freeze({ ...dispatchRuntime, maxInstances: 1 });
export function runtimeContractFor(functionId) {
  const auth = growthAuthRuntime(functionId);
  if (auth) return auth;
  if (functionId === "dispatchDsaExecutionV1") return dispatchRuntime;
  if (functionId === "recoverDsaExecutionsV1") return recoveryRuntime;
  return RUNTIME_CONTRACT;
}
export const BUILD_SERVICE_ACCOUNT =
  "projects/satsuniccode/serviceAccounts/release-builder@satsuniccode.iam.gserviceaccount.com";
export function validateBuildIdentity(value) {
  if (value !== BUILD_SERVICE_ACCOUNT)
    throw new Error("UNREVIEWED_BUILD_IDENTITY");
}
export function validateRuntimeContract(value, functionId) {
  if (!isDeepStrictEqual(value, runtimeContractFor(functionId)))
    throw new Error("UNREVIEWED_RUNTIME_IDENTITY_OR_SCALING");
  return value;
}
export function validateRuntimeReadback(service, expected, functionId) {
  validateRuntimeContract(expected, functionId);
  if (!(
    service?.serviceAccountEmail === expected.serviceAccount &&
    (service.minInstanceCount ?? 0) === expected.minInstances &&
    service.maxInstanceCount === expected.maxInstances &&
    service.maxInstanceRequestConcurrency === expected.concurrency
  ))
    throw new Error("FUNCTION_RUNTIME_IDENTITY_OR_SCALING_MISMATCH");
}
