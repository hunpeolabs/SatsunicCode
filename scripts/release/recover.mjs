import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  PROJECT,
  assert,
  evidenceDir,
  saveJson,
  verifyCandidate,
  safeCode,
} from "./core.mjs";
import { currentHosting, request } from "./provider.mjs";

import { admitCandidate } from "./admission.mjs";

// Recovery after a browser failure, including process-level smoke failure.
const file = path.join(evidenceDir(), "journal.json");
let state;
try {
  state = JSON.parse(await readFile(file, "utf8"));
  assert(
    state.revision === process.env.GITHUB_SHA && state.project === PROJECT,
    "RECOVERY_BINDING_REQUIRED",
  );
  assert(
    state.steps.some((row) => row.component === "hosting"),
    "HOSTING_NOT_MUTATED",
  );
  const admission = await admitCandidate(await verifyCandidate());
  assert(admission.allowed, "PREPARE_MODE_CANNOT_RECOVER");
  assert(
    [
      "BROWSER_FAILED",
      "DEPLOYED_PENDING_BROWSER",
      "BOOTSTRAP_DEPLOYED_PENDING_ACCEPTANCE",
    ].includes(state.status),
    "RECOVERY_STATE_NOT_ALLOWED",
  );
  const r = admission.bindings;
  assert(
    r.rollbackHostingCompatible === true,
    "HOSTING_ROLLBACK_COMPATIBILITY_REQUIRED",
  );
  const version = state.preflight?.previousHosting;
  assert(
    /^sites\/satsuniccode\/versions\/[A-Za-z0-9]+$/.test(version),
    "INVALID_PREVIOUS_HOSTING",
  );
  const observed = await currentHosting();
  if (observed === version) {
    state.recovery = {
      ...state.recovery,
      component: "hosting",
      status: "VERIFIED",
      version,
      reconciledWithoutMutation: true,
    };
    await saveJson(file, state);
    console.log("HOSTING_RECOVERY_ALREADY_OBSERVED");
    process.exit(0);
  }
  assert(
    !["INTENT", "UNKNOWN_OR_FAILED", "VERIFIED"].includes(
      state.recovery?.status,
    ),
    "RECOVERY_OUTCOME_UNRESOLVED_NO_RETRY",
  );
  state.recovery = { component: "hosting", status: "INTENT", version };
  await saveJson(file, state);
  await request(
    `https://firebasehosting.googleapis.com/v1beta1/sites/${PROJECT}/releases?versionName=${encodeURIComponent(version)}`,
    { method: "POST", body: {} },
  );
  assert(
    (await currentHosting()) === version,
    "HOSTING_ROLLBACK_READBACK_FAILED",
  );
  state.recovery.status = "VERIFIED";
  await saveJson(file, state);
  console.log("HOSTING_RECOVERED_RELEASE_FAILED");
} catch (error) {
  if (state) {
    state.recovery = {
      ...state.recovery,
      status: "UNKNOWN_OR_FAILED",
      code: safeCode(error),
    };
    await saveJson(file, state);
  }
  console.error("RECOVERY_BLOCKED_RECONCILE_WITH_JOURNAL");
  process.exitCode = 1;
}
