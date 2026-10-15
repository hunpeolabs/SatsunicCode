import test from "node:test";
import strict from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { saveJson } from "../../scripts/release/core.mjs";
import { syntheticCandidate, syntheticReadiness } from "./fixtures.mjs";

for (const scenario of [
  "success",
  "provider-failure",
  "incompatible",
  "already-restored",
  "wrong-revision",
  "expired",
  "uncertain",
]) {
  test(`unsigned recovery CLI is denied: ${scenario}`, async () => {
    const temp = await mkdtemp(path.join(os.tmpdir(), "release-recovery-"));
    try {
      const candidate = path.join(temp, "candidate"),
        evidence = path.join(temp, "evidence");
      await saveJson(path.join(candidate, "placeholder.json"), {}); // mkdir without reusing package output.
      await rm(path.join(candidate, "placeholder.json"));
      const m = await syntheticCandidate(candidate),
        r = syntheticReadiness(m);
      const journal = {
        project: m.project,
        revision: m.revision,
        status: "BROWSER_FAILED",
        steps: [{ component: "hosting", status: "VERIFIED" }],
        preflight: { previousHosting: "sites/satsuniccode/versions/previous" },
      };
      if (scenario === "incompatible") r.rollbackHostingCompatible = false;
      if (scenario === "already-restored")
        journal.recovery = { status: "VERIFIED" };
      if (scenario === "wrong-revision") journal.revision = "b".repeat(40);
      if (scenario === "expired") r.expiresAt = "2020-01-01T00:00:00Z";
      if (scenario === "uncertain") journal.status = "DEPLOYED_PENDING_BROWSER";
      await saveJson(path.join(evidence, "journal.json"), journal);
      const log = path.join(temp, "requests.log");
      const result = spawnSync(
        process.execPath,
        [
          "--import",
          "./tests/release/mock-hosting.mjs",
          "./scripts/release/recover.mjs",
        ],
        {
          encoding: "utf8",
          timeout: 10000,
          env: {
            ...process.env,
            RELEASE_DIR: candidate,
            RELEASE_EVIDENCE_DIR: evidence,
            RELEASE_READINESS_JSON: JSON.stringify(r),
            GITHUB_SHA: m.revision,
            MOCK_REQUEST_LOG: log,
            MOCK_FAIL: scenario === "provider-failure" ? "true" : "false",
          },
        },
      );
      const final = JSON.parse(
        await readFile(path.join(evidence, "journal.json"), "utf8"),
      );
      let calls = "";
      try {
        calls = await readFile(log, "utf8");
      } catch {
        /* Expected before provider admission. */
      }
      strict.equal(result.status, 1);
      strict.equal(final.recovery.status, "UNKNOWN_OR_FAILED");
      strict.equal(calls, "");
      strict.doesNotMatch(result.stdout + result.stderr, /synthetic-token/);
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
}
