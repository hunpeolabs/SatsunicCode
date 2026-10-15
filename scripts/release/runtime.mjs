import { isDeepStrictEqual } from "node:util";
export const RUNTIME_CONTRACT = Object.freeze({
  serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com",
  minInstances: 0,
  maxInstances: 2,
  concurrency: 2,
});
export const BUILD_SERVICE_ACCOUNT =
  "projects/satsuniccode/serviceAccounts/release-builder@satsuniccode.iam.gserviceaccount.com";
export function validateBuildIdentity(value) {
  if (value !== BUILD_SERVICE_ACCOUNT)
    throw new Error("UNREVIEWED_BUILD_IDENTITY");
}
export function validateRuntimeContract(value) {
  if (!isDeepStrictEqual(value, RUNTIME_CONTRACT))
    throw new Error("UNREVIEWED_RUNTIME_IDENTITY_OR_SCALING");
  return value;
}
export function validateRuntimeReadback(service, expected) {
  validateRuntimeContract(expected);
  if (!(
    service?.serviceAccountEmail === expected.serviceAccount &&
    (service.minInstanceCount ?? 0) === expected.minInstances &&
    service.maxInstanceCount === expected.maxInstances &&
    service.maxInstanceRequestConcurrency === expected.concurrency
  ))
    throw new Error("FUNCTION_RUNTIME_IDENTITY_OR_SCALING_MISMATCH");
}
