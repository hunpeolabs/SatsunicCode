import { assert, canonical, sha256 } from "./core.mjs";
import {
  readActiveSnapshot,
  activeRows,
  activeSnapshotProjection,
  activeSnapshotDigest,
  validateActiveInventory,
  loadActiveRecord,
} from "./active-recovery.mjs";
import { normalizeResource } from "./bootstrap-recovery.mjs";
import { discoverInvokerMapping } from "./recovery-invoker-map.mjs";
import { invokerPolicy, policyShape } from "./invoker-policy.mjs";
import { validateEventDestination } from "./event-destination.mjs";
import { runtimeContractFor } from "./runtime.mjs";
export const JOURNAL_RUN = 38775042739,
  JOURNAL_ARTIFACT = 11994316201,
  JOURNAL_DIGEST =
    "2c36025186ba32dc16be27b54cea5f26ef0065d2b5a7f4e1be3953c7c48dc7f0";
export function validateCompletedJournal(files, baseline) {
  const j = files["journal.json"];
  assert(
    j?.project === "satsuniccode" &&
      j.revision === "8451e68cb0faf896ce95d496a8f281abb124e893" &&
      j.candidate === baseline.payloadHash &&
      j.status === "PARTIAL_OR_FAILED" &&
      j.mode === "bootstrap" &&
      j.steps?.length === 3 &&
      j.steps[0].component === "indexes" &&
      j.steps[0].status === "VERIFIED" &&
      j.steps[1].component === "functions" &&
      j.steps[1].status === "VERIFIED" &&
      j.steps[1].result?.functionDeploySkipped === true &&
      j.steps[1].result.reason === "ACTIVE_SOURCE_VERIFIED" &&
      j.steps[2].component === "firestore-rules" &&
      j.steps[2].status === "UNKNOWN_OR_FAILED" &&
      j.steps[2].code === "FIREBASE_DEPLOY_FAILED_OR_UNKNOWN",
    "REMAINING_PRIOR_JOURNAL_INVALID",
  );
  const result = j.steps[1].result;
  assert(
    result.functions?.length === 76 &&
      result.recoveryInvokers?.status === "VERIFIED" &&
      result.recoveryInvokers.services?.length === 76 &&
      new Set(result.recoveryInvokers.services.map((x) => x.id)).size === 76,
    "REMAINING_PRIOR_BACKEND_INCOMPLETE",
  );
  assert(
    canonical(result.functions.map((f) => f.id).sort()) ===
      canonical(
        baseline.resources.map((r) => r.name.split("/").at(-1)).sort(),
      ) &&
      result.functions.every((f) => {
        const r = baseline.resources.find((r) => r.name.endsWith("/" + f.id));
        return (
          f.revision === r.revision ||
          f.revision === r.revision.split("/").at(-1)
        );
      }) &&
      result.recoveryInvokers.mappingHash === baseline.invokerMappingHash,
    "REMAINING_PRIOR_FUNCTION_PROVENANCE_INVALID",
  );
  const rows = structuredClone(baseline.resources),
    names = Object.keys(files);
  assert(
    !names.some((n) => n.includes(".unknown.")),
    "REMAINING_UNKNOWN_PRIOR_WRITE",
  );
  const verified = names.filter((n) =>
      /^recovery-invoker-[A-Za-z0-9]+\.verified\.json$/.test(n),
    ),
    intents = names.filter((n) =>
      /^recovery-invoker-[A-Za-z0-9]+\.intent\.json$/.test(n),
    );
  const base = [
    "journal.json",
    "admission.json",
    "admission.json.signature.json",
    "assessment.json",
    "assessment.json.signature.json",
    "assessment-subject.json",
    "runtime-bindings.json",
    "runtime-bindings.json.signature.json",
  ];
  assert(
    verified.length === 53 &&
      intents.length === 53 &&
      names.length === 114 &&
      names.every(
        (n) => base.includes(n) || verified.includes(n) || intents.includes(n),
      ),
    "REMAINING_PRIOR_RECEIPT_COUNT_INVALID",
  );
  for (const n of verified) {
    const id = n.slice("recovery-invoker-".length, -".verified.json".length),
      v = files[n],
      i = files[`recovery-invoker-${id}.intent.json`],
      r = rows.find((x) => x.name.endsWith("/" + id));
    assert(
      r &&
        i &&
        normalizeResource(v.service) === r.service &&
        v.uid === r.uid &&
        i.service === v.service &&
        i.uid === v.uid &&
        typeof i.etag === "string" &&
        /^[a-f0-9]{64}$/.test(i.desiredDigest) &&
        /^[a-f0-9]{64}$/.test(v.policyDigest),
      "REMAINING_PRIOR_RECEIPT_INVALID",
    );
    r.policyHash = v.policyDigest;
  }
  for (const v of result.recoveryInvokers.services) {
    const r = rows.find((r) => r.name.endsWith("/" + v.id));
    assert(
      r &&
        normalizeResource(v.service) === r.service &&
        v.uid === r.uid &&
        v.status === "VERIFIED",
      "REMAINING_PRIOR_SERVICE_UID_INVALID",
    );
  }
  assert(
    j.preflight.previousHosting === baseline.previousHosting &&
      j.preflight.previousRules.firestore ===
        baseline.previousRules["cloud.firestore"] &&
      j.preflight.previousRules.storage ===
        baseline.previousRules["firebase.storage/" + baseline.storageBucket],
    "REMAINING_PRIOR_BASELINE_INVALID",
  );
  return { rows, receipt: result.recoveryInvokers };
}
export function verifyCompletedState(baseline, s, rows, m) {
  assert(
    canonical(activeRows(s)) === canonical(rows),
    "REMAINING_BACKEND_POLICY_SOURCE_DRIFT",
  );
  const historical = {
    ...activeSnapshotProjection(s),
    resources: baseline.resources,
  };
  assert(
    sha256(canonical(historical)) === baseline.snapshotDigest,
    "REMAINING_NONPOLICY_PROVIDER_DRIFT",
  );
  validateActiveInventory(
    { ...baseline, resources: rows, snapshotDigest: activeSnapshotDigest(s) },
    s,
    m,
  );
  return true;
}
export async function reconcileCompletedBackend(
  root,
  candidate,
  m,
  files,
  ports,
) {
  // This expired record is ONLY immutable historical metadata; new signed intent supplies current authority/deadline.
  const baseline = await loadActiveRecord(root);
  assert(baseline, "REMAINING_HISTORICAL_RECORD_REQUIRED");
  const { rows, receipt } = validateCompletedJournal(files, baseline);
  const snapshot = await readActiveSnapshot(baseline, ports);
  verifyCompletedState(baseline, snapshot, rows, m);
  const verified = await ports.verifyFunctions(m, candidate);
  await ports.verifyIndexes(candidate);
  const mapping = (ports.discoverInvokerMapping ?? discoverInvokerMapping)(
    candidate,
    m,
  );
  assert(
    sha256(canonical(mapping)) === baseline.invokerMappingHash,
    "REMAINING_INVOKER_MAPPING_DRIFT",
  );
  for (const row of mapping) {
    const sr = snapshot.services.find((x) => x.function.endsWith("/" + row.id));
    assert(
      policyShape(invokerPolicy(sr.policy, row)) === policyShape(sr.policy),
      "REMAINING_INVOKER_NOT_COMPLETE",
    );
    assert(
      receipt.services.find((x) => x.id === row.id)?.uid === sr.service.uid,
      "REMAINING_CURRENT_SERVICE_UID_DRIFT",
    );
  }
  const f = snapshot.functions.find((f) =>
    f.name.endsWith("/dispatchDsaExecutionV1"),
  );
  assert(
    f.serviceConfig.serviceAccountEmail ===
      runtimeContractFor("dispatchDsaExecutionV1").serviceAccount &&
      snapshot.triggers.length === 1,
    "REMAINING_WORKER_IDENTITY_INVALID",
  );
  validateEventDestination(snapshot.triggers[0], f, f.serviceConfig.service);
  const recover = snapshot.functions.find((f) =>
      f.name.endsWith("/recoverDsaExecutionsV1"),
    ),
    job = snapshot.schedules[0];
  assert(
    snapshot.schedules.length === 1 &&
      job.httpTarget?.oidcToken?.serviceAccountEmail ===
        recover.serviceConfig.serviceAccountEmail &&
      job.httpTarget.uri.replace(/\/$/, "") ===
        recover.serviceConfig.uri.replace(/\/$/, "") &&
      job.httpTarget.oidcToken.audience?.replace(/\/$/, "") ===
        recover.serviceConfig.uri.replace(/\/$/, ""),
    "REMAINING_SCHEDULER_IDENTITY_INVALID",
  );
  return {
    snapshotDigest: activeSnapshotDigest(snapshot),
    functions: verified,
    recoveryInvokers: receipt,
    indexes: { indexes: 44, fieldOverrides: 5, readOnly: true },
  };
}
