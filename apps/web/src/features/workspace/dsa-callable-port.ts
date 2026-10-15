import { httpsCallable, type Functions } from "firebase/functions";
import type { Auth } from "firebase/auth";
import {
  dsaCapabilitiesInputSchema,
  dsaCapabilitiesResultSchema,
  dsaExecutionInputSchema,
  dsaExecutionJobResultSchema,
  dsaExecutionCancelResultSchema,
  executionJobQuerySchema,
} from "../../../../../packages/contracts/src/execution";
import type { DsaExecutionClientPort } from "./dsa-execution-session";
import { DsaSessionRequired, DsaRequestNotSent } from "./dsa-execution-errors";
export { DsaSessionRequired } from "./dsa-execution-errors";
export type DsaCallableTransport = (
  name: string,
  input: unknown,
) => Promise<unknown>;
/** Exact versioned API only. Correlation checks do not replace server Auth/AppCheck. */
export function createDsaCallablePort(
  owner: string,
  currentUser: () => { uid: string; isAnonymous: boolean } | null,
  transport: DsaCallableTransport,
): DsaExecutionClientPort {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(owner) || owner === "guest")
    throw new DsaSessionRequired();
  function sameOwner(notSent = false) {
    const user = currentUser();
    if (!user || user.isAnonymous || user.uid !== owner)
      throw notSent ? new DsaRequestNotSent() : new DsaSessionRequired();
  }
  async function call(name: string, input: unknown) {
    sameOwner(true);
    try {
      const result = await transport(name, input);
      sameOwner();
      return result;
    } catch (error) {
      sameOwner();
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "functions/unauthenticated"
      )
        throw new DsaSessionRequired();
      throw error;
    }
  }
  return Object.freeze({
    async capabilities(raw) {
      const input = dsaCapabilitiesInputSchema.parse(raw);
      return dsaCapabilitiesResultSchema.parse(
        await call("getDsaExecutionCapabilitiesV1", input),
      );
    },
    async create(raw) {
      const input = dsaExecutionInputSchema.parse(raw);
      return dsaExecutionJobResultSchema.parse(
        await call(
          input.mode === "run" ? "createDsaRunV1" : "createDsaSubmissionV1",
          input,
        ),
      );
    },
    async read(raw) {
      return dsaExecutionJobResultSchema.parse(
        await call("getDsaExecutionJobV1", executionJobQuerySchema.parse(raw)),
      );
    },
    async cancel(raw) {
      return dsaExecutionCancelResultSchema.parse(
        await call("cancelDsaExecutionV1", executionJobQuerySchema.parse(raw)),
      );
    },
  } satisfies DsaExecutionClientPort);
}
export function firebaseDsaCallablePort(
  owner: string,
  auth: Auth,
  functions: Functions,
) {
  return createDsaCallablePort(
    owner,
    () => auth.currentUser,
    async (name, input) => (await httpsCallable(functions, name)(input)).data,
  );
}
