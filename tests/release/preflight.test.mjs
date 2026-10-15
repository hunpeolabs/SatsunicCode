import test from "node:test";
import strict from "node:assert/strict";
import { preflight } from "../../scripts/release/run.mjs";
import { mkdtemp, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { syntheticCandidate, syntheticReadiness } from "./fixtures.mjs";
import { payloadDigest, saveJson } from "../../scripts/release/core.mjs";

test("first backend deployment cannot be admitted by a generic readiness receipt", async () => {
  let calls = 0;
  await strict.rejects(
    preflight(
      {},
      { backendBaseline: "not-deployed" },
      {
        request: async () => {
          calls++;
        },
      },
    ),
    /CRYPTOGRAPHIC_ADMISSION_REQUIRED/,
  );
  strict.equal(calls, 0);
});
test("release gate rejects current backend baseline before requesting cloud credentials", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "release-admission-"));
  try {
    const m = await syntheticCandidate(root);
    m.backendBaseline = "not-deployed";
    m.payloadHash = payloadDigest(m);
    await saveJson(path.join(root, "manifest.json"), m);
    const result = spawnSync(process.execPath, ["scripts/release-gate.mjs"], {
      encoding: "utf8",
      env: {
        ...process.env,
        RELEASE_DIR: root,
        GITHUB_SHA: m.revision,
        RELEASE_READINESS_JSON: JSON.stringify(syntheticReadiness(m)),
      },
    });
    strict.equal(result.status, 1);
    strict.match(result.stderr, /RELEASE_POLICY_MISMATCH/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
