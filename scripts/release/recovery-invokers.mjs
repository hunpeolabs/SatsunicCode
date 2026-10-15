import { discoverInvokerMapping } from "./recovery-invoker-map.mjs";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { assert, canonical, sha256 } from "./core.mjs";
import { requireVerifiedAdmission } from "./admission.mjs";
import { runtimeContractFor } from "./runtime.mjs";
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
const policyShape = (p) =>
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
export async function completeRecoveryInvokers(
  admission,
  manifest,
  root,
  ports,
  evidence,
) {
  requireVerifiedAdmission(admission);
  assert(
    admission.manifest === manifest ||
      canonical(admission.manifest) === canonical(manifest),
    "RECOVERY_ADMISSION_MANIFEST_MISMATCH",
  );
  const binding = admission.bindings.bootstrapContinuation;
  if (!binding) return { status: "NOT_APPLICABLE" };
  const mapping = discoverInvokerMapping(root, manifest);
  assert(
    sha256(canonical(mapping)) === binding.invokerMappingHash,
    "RECOVERY_INVOKER_MAPPING_MISMATCH",
  );
  // The caller must finish the unchanged full provider source/runtime verification first.
  await ports.verifyFunctions(manifest, root);
  await mkdir(evidence, { recursive: true });
  const results = [];
  for (const row of mapping) {
    const f = await ports.request(
      `https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/us-central1/functions/${row.id}`,
    );
    assert(
      f.state === "ACTIVE" &&
        f.serviceConfig?.serviceAccountEmail ===
          runtimeContractFor(row.id).serviceAccount,
      "RECOVERY_INVOKER_FUNCTION_NOT_READY",
    );
    const service = f.serviceConfig.service;
    assert(
      new RegExp(
        `^projects/(?:satsuniccode|295420145391)/locations/us-central1/services/${row.id.toLowerCase()}$`,
      ).test(service),
      "RECOVERY_INVOKER_TARGET_INVALID",
    );
    const url = `https://run.googleapis.com/v2/${service}`;
    const run = await ports.request(
      url + "?fields=name,uid,template(serviceAccount),invokerIamDisabled",
    );
    assert(
      run.uid &&
        run.template?.serviceAccount === f.serviceConfig.serviceAccountEmail &&
        run.invokerIamDisabled !== true,
      "RECOVERY_INVOKER_SERVICE_INVALID",
    );
    if (row.kind === "eventTrigger") {
      assert(
        f.eventTrigger?.serviceAccountEmail ===
          f.serviceConfig.serviceAccountEmail,
        "RECOVERY_EVENT_IDENTITY_INVALID",
      );
      const trigger = await ports.request(
        `https://eventarc.googleapis.com/v1/${f.eventTrigger.trigger}`,
      );
      assert(
        trigger.serviceAccount === f.serviceConfig.serviceAccountEmail &&
          trigger.destination?.cloudRun?.service ===
            service.split("/").at(-1) &&
          trigger.destination.cloudRun.region === "us-central1",
        "RECOVERY_EVENT_TARGET_INVALID",
      );
    }
    const get = () =>
      ports.request(url + ":getIamPolicy?options.requestedPolicyVersion=3");
    const before = await get();
    const desired = invokerPolicy(before, row);
    if (policyShape(before) !== policyShape(desired)) {
      const again = await ports.request(
        url + "?fields=name,uid,template(serviceAccount),invokerIamDisabled",
      );
      assert(
        again.uid === run.uid && again.invokerIamDisabled !== true,
        "RECOVERY_SERVICE_UID_DRIFT",
      );
      assert(
        canonical(await get()) === canonical(before),
        "RECOVERY_INVOKER_POLICY_DRIFT",
      );
      const base = path.join(evidence, "recovery-invoker-" + row.id);
      await writeFile(
        base + ".intent.json",
        JSON.stringify({
          service,
          uid: run.uid,
          etag: before.etag,
          desiredDigest: sha256(canonical(desired)),
        }),
        { flag: "wx", mode: 0o600 },
      );
      try {
        await ports.request(url + ":setIamPolicy", {
          method: "POST",
          body: { policy: desired },
        });
        const after = await get();
        assert(
          policyShape(after) === policyShape(desired),
          "RECOVERY_INVOKER_READBACK_MISMATCH",
        );
        const identity = await ports.request(
          url + "?fields=name,uid,template(serviceAccount),invokerIamDisabled",
        );
        assert(
          identity.uid === run.uid &&
            identity.invokerIamDisabled !== true &&
            identity.template?.serviceAccount ===
              f.serviceConfig.serviceAccountEmail,
          "RECOVERY_SERVICE_UID_DRIFT",
        );
        await writeFile(
          base + ".verified.json",
          JSON.stringify({
            service,
            uid: run.uid,
            policyDigest: sha256(canonical(after)),
          }),
          { flag: "wx", mode: 0o600 },
        );
      } catch {
        let readback;
        try {
          readback = {
            status: "OBSERVED",
            policySha256: sha256(canonical(await get())),
          };
        } catch {
          readback = { status: "READBACK_FAILED" };
        }
        await writeFile(
          base + ".unknown.json",
          JSON.stringify({
            status: "UNKNOWN_STOP_NO_RETRY",
            readback,
            furtherWrites: false,
          }),
          { flag: "wx", mode: 0o600 },
        );
        throw Error("RECOVERY_INVOKER_WRITE_UNKNOWN_STOP");
      }
    }
    const finalPolicy = await get();
    assert(
      policyShape(finalPolicy) === policyShape(desired),
      "RECOVERY_INVOKER_FINAL_POLICY_DRIFT",
    );
    const finalIdentity = await ports.request(
      url + "?fields=name,uid,template(serviceAccount),invokerIamDisabled",
    );
    assert(
      finalIdentity.uid === run.uid &&
        finalIdentity.invokerIamDisabled !== true &&
        finalIdentity.template?.serviceAccount ===
          f.serviceConfig.serviceAccountEmail,
      "RECOVERY_SERVICE_UID_DRIFT",
    );
    if (row.kind === "scheduleTrigger") {
      const job = await ports.request(
        `https://cloudscheduler.googleapis.com/v1/projects/satsuniccode/locations/us-central1/jobs/firebase-schedule-${row.id}-us-central1`,
      );
      assert(
        job.httpTarget?.oidcToken?.serviceAccountEmail ===
          f.serviceConfig.serviceAccountEmail &&
          job.httpTarget.uri.replace(/\/$/, "") ===
            f.serviceConfig.uri.replace(/\/$/, ""),
        "RECOVERY_SCHEDULER_IDENTITY_INVALID",
      );
      assert(
        !job.httpTarget.oidcToken.audience ||
          job.httpTarget.oidcToken.audience.replace(/\/$/, "") ===
            job.httpTarget.uri.replace(/\/$/, ""),
        "RECOVERY_SCHEDULER_AUDIENCE_INVALID",
      );
    }
    results.push({ id: row.id, service, uid: run.uid, status: "VERIFIED" });
  }
  return {
    status: "VERIFIED",
    mappingHash: binding.invokerMappingHash,
    services: results,
  };
}

// Final verification is read-only: drift must stop release rather than repair IAM.
export async function verifyRecoveryInvokers(
  admission,
  manifest,
  root,
  ports,
  receipt,
) {
  requireVerifiedAdmission(admission);
  if (!admission.bindings.bootstrapContinuation)
    return { status: "NOT_APPLICABLE" };
  assert(
    canonical(admission.manifest) === canonical(manifest),
    "RECOVERY_ADMISSION_MANIFEST_MISMATCH",
  );
  const mapping = discoverInvokerMapping(root, manifest);
  assert(
    sha256(canonical(mapping)) ===
      admission.bindings.bootstrapContinuation.invokerMappingHash &&
      receipt?.mappingHash ===
        admission.bindings.bootstrapContinuation.invokerMappingHash &&
      receipt?.status === "VERIFIED",
    "RECOVERY_INVOKER_MAPPING_MISMATCH",
  );
  assert(
    receipt.services?.length === mapping.length &&
      new Set(receipt.services.map((x) => x.id)).size === mapping.length,
    "RECOVERY_INVOKER_RECEIPT_INVALID",
  );
  for (const row of mapping) {
    const prior = receipt.services.find((x) => x.id === row.id);
    assert(prior?.uid, "RECOVERY_INVOKER_RECEIPT_INVALID");
    const f = await ports.request(
      `https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/us-central1/functions/${row.id}`,
    );
    assert(
      f.state === "ACTIVE" &&
        f.serviceConfig?.serviceAccountEmail ===
          runtimeContractFor(row.id).serviceAccount &&
        f.serviceConfig.service === prior.service,
      "RECOVERY_FINAL_FUNCTION_DRIFT",
    );
    const url = `https://run.googleapis.com/v2/${prior.service}`;
    const run = await ports.request(
      url + "?fields=name,uid,template(serviceAccount),invokerIamDisabled",
    );
    assert(
      run.uid === prior.uid &&
        run.template?.serviceAccount === f.serviceConfig.serviceAccountEmail &&
        run.invokerIamDisabled !== true,
      "RECOVERY_FINAL_SERVICE_DRIFT",
    );
    const policy = await ports.request(
      url + ":getIamPolicy?options.requestedPolicyVersion=3",
    );
    assert(
      policyShape(policy) === policyShape(invokerPolicy(policy, row)),
      "RECOVERY_FINAL_INVOKER_DRIFT",
    );
    if (row.kind === "eventTrigger") {
      assert(
        f.eventTrigger?.serviceAccountEmail ===
          f.serviceConfig.serviceAccountEmail,
        "RECOVERY_FINAL_EVENT_DRIFT",
      );
      const trigger = await ports.request(
        `https://eventarc.googleapis.com/v1/${f.eventTrigger.trigger}`,
      );
      assert(
        trigger.serviceAccount === f.serviceConfig.serviceAccountEmail &&
          trigger.destination?.cloudRun?.service ===
            prior.service.split("/").at(-1) &&
          trigger.destination.cloudRun.region === "us-central1",
        "RECOVERY_FINAL_EVENT_DRIFT",
      );
    }
    if (row.kind === "scheduleTrigger") {
      const job = await ports.request(
        `https://cloudscheduler.googleapis.com/v1/projects/satsuniccode/locations/us-central1/jobs/firebase-schedule-${row.id}-us-central1`,
      );
      assert(
        job.httpTarget?.oidcToken?.serviceAccountEmail ===
          f.serviceConfig.serviceAccountEmail &&
          job.httpTarget.uri.replace(/\/$/, "") ===
            f.serviceConfig.uri.replace(/\/$/, ""),
        "RECOVERY_FINAL_SCHEDULER_DRIFT",
      );
      assert(
        !job.httpTarget.oidcToken.audience ||
          job.httpTarget.oidcToken.audience.replace(/\/$/, "") ===
            job.httpTarget.uri.replace(/\/$/, ""),
        "RECOVERY_FINAL_SCHEDULER_DRIFT",
      );
    }
  }
  return {
    status: "VERIFIED",
    services: mapping.length,
    mappingHash: receipt.mappingHash,
  };
}
