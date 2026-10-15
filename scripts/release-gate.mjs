import path from "node:path";
import {
  safeCode,
  verifyCandidate,
  evidenceDir,
  saveJson,
} from "./release/core.mjs";
import { admitCandidate } from "./release/admission.mjs";
try {
  const manifest = await verifyCandidate();
  const result = await admitCandidate(manifest);
  await saveJson(path.join(evidenceDir(), "admission.json"), {
    allowed: result.allowed,
    mode: result.mode,
    reason: result.reason ?? "SIGNED_ADMISSION_VERIFIED",
    revision: manifest.revision,
    deployed: false,
  });
  console.log(
    `${result.allowed ? "SIGNED_READINESS_PASSED" : "PREPARED_NOT_RELEASED"} ${manifest.revision}`,
  );
} catch (error) {
  console.error(
    `NOT_READY ${safeCode(error)}. See docs/operations/cicd-full-release-v1.md.`,
  );
  process.exitCode = 1;
}
