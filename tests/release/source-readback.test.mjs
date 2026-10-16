import test from "node:test";
import strict from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { GoogleAuth } from "google-auth-library";
import { verifyFunctions } from "../../scripts/release/provider.mjs";
import { PROFILE_PROGRESS_FUNCTIONS } from "../../scripts/release/profile-progress.mjs";
import { syntheticCandidate } from "./fixtures.mjs";

for (const scenario of [
  "matching",
  "tampered",
  "unexpected-file",
  "inactive",
  "missing-provenance",
  "wrong-runtime",
  "wrong-builder",
  "scoped-matching",
  "scoped-config-mismatch",
  "scoped-missing-function",
  "dsa-matching",
  "dsa-mismatch",
  "dsa-partial",
  "dsa-closed-stale",
]) {
  test(`Functions archive readback: ${scenario}`, async () => {
    const temp = await mkdtemp(path.join(os.tmpdir(), "release-readback-"));
    const originalFetch = globalThis.fetch,
      originalToken = GoogleAuth.prototype.getAccessToken;
    try {
      const m = await syntheticCandidate(temp),
        source = path.join(temp, "functions");
      const scoped =
        scenario.startsWith("scoped-") || scenario.startsWith("dsa-");
      const dsa = {
        DSA_VERCEL_RUNTIME_REVISION: "a".repeat(64),
        DSA_VERCEL_IMPLEMENTATION_REVISION: "b".repeat(64),
        DSA_VERCEL_CREDENTIAL_REVISION: "c".repeat(64),
      };
      if (scoped) {
        m.productionConfigHash = "a".repeat(64);
        m.functions = PROFILE_PROGRESS_FUNCTIONS.map((id) => ({
          ...m.functions[0],
          id,
        }));
        await mkdir(path.join(temp, "runtime"));
        await writeFile(
          path.join(temp, "runtime/backend.env"),
          "LEARNER_PROGRESS_ENABLED=false\nLEARNER_PROGRESS_ACCESS_MODE=closed\n" +
            (scenario.startsWith("dsa-")
              ? Object.entries(dsa)
                  .map(
                    ([k, v]) =>
                      `${k}=${scenario === "dsa-closed-stale" ? "" : v}\n`,
                  )
                  .join("")
              : ""),
        );
      }
      if (scenario === "tampered")
        await writeFile(
          path.join(source, "lib/functions/src/index.js"),
          "different bytes",
        );
      if (scenario === "unexpected-file")
        await writeFile(path.join(source, "unexpected.txt"), "unreviewed");
      const zip = path.join(temp, "source.zip");
      execFileSync("zip", ["-qr", zip, "."], { cwd: source });
      const bytes = await readFile(zip);
      GoogleAuth.prototype.getAccessToken = async () => "synthetic-token";
      globalThis.fetch = async (url) => {
        if (url.startsWith("https://storage.googleapis.com/"))
          return new Response(bytes);
        strict.match(url, /^https:\/\/cloudfunctions\.googleapis\.com\//);
        const observed = {
          functions: [
            {
              name: "projects/satsuniccode/locations/us-central1/functions/getLearnerDashboard",
              state: scenario === "inactive" ? "FAILED" : "ACTIVE",
              buildConfig: {
                runtime: "nodejs22",
                serviceAccount:
                  scenario === "wrong-builder"
                    ? "projects/satsuniccode/serviceAccounts/295420145391-compute@developer.gserviceaccount.com"
                    : "projects/satsuniccode/serviceAccounts/release-builder@satsuniccode.iam.gserviceaccount.com",
                sourceProvenance:
                  scenario === "missing-provenance"
                    ? {}
                    : {
                        resolvedStorageSource: {
                          bucket: "synthetic-bucket",
                          object: "source.zip",
                          generation: "1",
                        },
                      },
              },
              serviceConfig: {
                revision: "synthetic-revision",
                uri: "https://synthetic.invalid",
                serviceAccountEmail:
                  scenario === "wrong-runtime"
                    ? "other"
                    : "release-runtime@satsuniccode.iam.gserviceaccount.com",
                maxInstanceCount: 2,
                maxInstanceRequestConcurrency: 2,
              },
            },
          ],
        };
        if (scoped) {
          const base = observed.functions[0];
          observed.functions = PROFILE_PROGRESS_FUNCTIONS.map((id) => ({
            ...base,
            name: `projects/satsuniccode/locations/us-central1/functions/${id}`,
            serviceConfig: {
              ...base.serviceConfig,
              environmentVariables: {
                LEARNER_PROGRESS_ENABLED: "false",
                LEARNER_PROGRESS_ACCESS_MODE: "closed",
                ...(scenario.startsWith("dsa-") ? dsa : {}),
              },
            },
          }));
          if (scenario === "dsa-mismatch")
            observed.functions[0].serviceConfig.environmentVariables.DSA_VERCEL_RUNTIME_REVISION =
              "d".repeat(64);
          if (scenario === "dsa-partial")
            delete observed.functions[0].serviceConfig.environmentVariables
              .DSA_VERCEL_CREDENTIAL_REVISION;
          if (scenario === "scoped-config-mismatch")
            observed.functions[0].serviceConfig.environmentVariables.LEARNER_PROGRESS_ACCESS_MODE =
              "public";
          if (scenario === "scoped-missing-function") observed.functions.pop();
        }
        return new Response(JSON.stringify(observed));
      };
      if (scenario === "scoped-matching" || scenario === "dsa-matching") {
        const result = await verifyFunctions(m, temp);
        strict.equal(result.functions.length, 5);
        strict.deepEqual(
          result.profileProgress.map((row) => row.id),
          PROFILE_PROGRESS_FUNCTIONS,
        );
        strict.ok(
          result.profileProgress.every(
            (row) => !row.enabled && row.configuredMode === "closed",
          ),
        );
      } else if (scenario === "matching")
        strict.equal(
          (await verifyFunctions(m, temp)).functions[0].revision,
          "synthetic-revision",
        );
      else
        await strict.rejects(
          verifyFunctions(m, temp),
          /MISMATCH|ACTIVE|PROVENANCE|DSA_RUNTIME_REVISIONS_INCOMPLETE_OR_INVALID/,
        );
    } finally {
      globalThis.fetch = originalFetch;
      GoogleAuth.prototype.getAccessToken = originalToken;
      await rm(temp, { recursive: true, force: true });
    }
  });
}
