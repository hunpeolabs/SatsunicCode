import type { DsaPublishedReaderResult } from "../../../packages/contracts/src/dsa-published-reader";
import type { DsaCallableInput } from "./actor";
import type { DsaExecutionApi } from "./api";

/** Trusted composition only. Auth/AppCheck are platform-verified request context,
 * never deserialized from callable data. An injected provider is not qualification. */
export function createDsaVersionedHandlers(deps: Readonly<{
  reader: (raw: unknown) => Promise<DsaPublishedReaderResult>; api: DsaExecutionApi;
}>) {
  const reader = deps.reader;
  const createRun = deps.api.createRun.bind(deps.api), createSubmission = deps.api.createSubmission.bind(deps.api),
    capabilities = deps.api.capabilities.bind(deps.api), status = deps.api.status.bind(deps.api), cancel = deps.api.cancel.bind(deps.api);
  return Object.freeze({
    getPublishedDsaV1: (request: DsaCallableInput) => reader(request.data),
    getDsaExecutionCapabilitiesV1: capabilities,
    createDsaRunV1: createRun,
    createDsaSubmissionV1: createSubmission,
    getDsaExecutionJobV1: status,
    cancelDsaExecutionV1: cancel,
  });
}
