import { createHash } from "node:crypto";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { createPublishedDsaReader } from "./execution/published-reader";
import { getServerDsaPublicRegistry } from "./execution/public-registry";
import { createDsaExecutionApi, type DsaExecutionApi } from "./execution/api";
import { buildDsaExecutionRegistration } from "./execution/registration";
import { DSA_PUBLISHED_READER_PROTOCOL } from "../../packages/contracts/src/dsa-published-reader";
import { createDsaVersionedHandlers } from "./execution/versioned-handlers";
import { loadDsaRuntime } from "./dsa-runtime";
import { dsaExecutionActor, type DsaCallableInput } from "./execution/actor";
import { getDsaRuntimeSourceIdentity } from "./dsa-runtime-source";
import { permitsDsaRuntimeCanary } from "./dsa-runtime-canary";

const options = { region: "us-central1", enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== "true", maxInstances: 2 };
// There is intentionally no ambient token or inferred policy/image configuration.
// Empty execution registration stays closed until an exact qualified runtime is composed.
let closedApi: DsaExecutionApi | undefined;
function api(): DsaExecutionApi {
  if (!closedApi) {
    const publicRegistry = getServerDsaPublicRegistry();
    const executions = buildDsaExecutionRegistration([], new Map(), publicRegistry.registration);
    closedApi = createDsaExecutionApi({ db: getFirestore(), publications: publicRegistry.registration,
      executions, limits: { daily: 20, concurrent: 1 } });
  }
  return closedApi;
}
async function readPublished(raw: unknown) {
  try {
    const db = getFirestore(), registry = getServerDsaPublicRegistry();
    // One read-only transaction ensures pointer/pair/locales/dependencies form a coherent view.
    return await db.runTransaction(async tx => createPublishedDsaReader({
      source: { async get(path) { const snapshot = await tx.get(db.doc(path)); return snapshot.exists ? snapshot.data() : undefined; } },
      registration: registry.registration, artifacts: registry.artifacts,
      digest: async bytes => createHash("sha256").update(bytes).digest("hex"),
    })(raw));
  } catch { return { schemaVersion: DSA_PUBLISHED_READER_PROTOCOL, state: "UNAVAILABLE" as const }; }
}
let configured: {revision:string; value:Promise<Awaited<ReturnType<typeof loadDsaRuntime>>>; expiresAtMs:number} | undefined;
async function executionApi(request:DsaCallableInput, newAdmission=false): Promise<DsaExecutionApi> {
  // Authenticate before private configuration reads. No provider secret is
  // bound to or accessed by any learner callable.
  const ownerUid=dsaExecutionActor(request);
  const revision=process.env.DSA_VERCEL_RUNTIME_REVISION;
  try {
    if(!revision)return api();
    if(!configured||configured.revision!==revision||Date.now()>=configured.expiresAtMs){
      const value=loadDsaRuntime(getFirestore(),revision,Date.now,false,getDsaRuntimeSourceIdentity());
      const current={revision,value,expiresAtMs:Date.now()+10000};configured=current;
      void value.then(runtime=>{if(configured===current)current.expiresAtMs=runtime.expiresAtMs;},
        ()=>{if(configured===current)configured=undefined;});
    }
    const runtime=await configured.value;
    // Authorization is per request, outside the shared runtime cache. Existing
    // jobs remain observable/cancellable after the new-admission window closes.
    if(newAdmission&&!await permitsDsaRuntimeCanary(getFirestore(),revision,ownerUid,runtime.manifest))return api();
    return runtime.api;
  } catch {
    // Existing jobs remain observable through the owner-checked closed API.
    // Configuration errors grant no new execution registration.
    try{return api();}catch{throw new HttpsError("unavailable", "EXECUTION_UNAVAILABLE");}
  }
}
const handlers = createDsaVersionedHandlers({ reader: readPublished, api: Object.freeze({
  createRun: async request => (await executionApi(request,true)).createRun(request),
  createSubmission: async request => (await executionApi(request,true)).createSubmission(request),
  capabilities: async request => (await executionApi(request,true)).capabilities(request),
  status: async request => (await executionApi(request)).status(request),
  cancel: async request => (await executionApi(request)).cancel(request),
} satisfies DsaExecutionApi) });
export const getPublishedDsaV1 = onCall(options, handlers.getPublishedDsaV1);
export const getDsaExecutionCapabilitiesV1 = onCall(options, handlers.getDsaExecutionCapabilitiesV1);
export const createDsaRunV1 = onCall(options, handlers.createDsaRunV1);
export const createDsaSubmissionV1 = onCall(options, handlers.createDsaSubmissionV1);
export const getDsaExecutionJobV1 = onCall(options, handlers.getDsaExecutionJobV1);
export const cancelDsaExecutionV1 = onCall(options, handlers.cancelDsaExecutionV1);
