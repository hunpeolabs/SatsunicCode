import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { GoogleAuth } from "google-auth-library";
import { verifyFunctions } from "../../scripts/release/provider.mjs";
import {
  runtimeContractFor,
  BUILD_SERVICE_ACCOUNT,
} from "../../scripts/release/runtime.mjs";
import {
  GROWTH_FUNCTION_IDS,
  GROWTH_AUTH_EVENTS,
  GROWTH_SECRET,
} from "../../scripts/release/growth-contract.mjs";
import { syntheticCandidate } from "./fixtures.mjs";
for (const scenario of [
  "matching",
  "missing-auth",
  "wrong-entrypoint",
  "wrong-builder",
  "wrong-secret-version",
  "missing-secret",
  "missing-retry",
  "wrong-project",
  "changed-source",
  "version-race",
  "unsafe-download",
  "wrong-generation",
]) {
  test(`mixed-generation archive and secret readback: ${scenario}`, async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "growth-readback-"));
    const beforeFetch = globalThis.fetch,
      beforeToken = GoogleAuth.prototype.getAccessToken;
    try {
      const m = await syntheticCandidate(root);
      m.functionContractVersion = 1;
      m.functions = GROWTH_FUNCTION_IDS.map((id) => ({
        id,
        region: "us-central1",
        runtime: runtimeContractFor(id),
        buildServiceAccount: BUILD_SERVICE_ACCOUNT,
        platform: GROWTH_AUTH_EVENTS[id] ? "gcfv1" : "gcfv2",
        secrets: GROWTH_AUTH_EVENTS[id] ? [] : [GROWTH_SECRET],
        ...(GROWTH_AUTH_EVENTS[id]
          ? {
              authTrigger: {
                eventType: GROWTH_AUTH_EVENTS[id],
                resource: "projects/satsuniccode",
                retry: true,
                timeoutSeconds: 60,
              },
            }
          : {}),
      }));
      if (scenario === "changed-source")
        await writeFile(
          path.join(root, "functions/lib/functions/src/index.js"),
          "tampered fixture",
        );
      const zip = path.join(root, "source.zip");
      execFileSync("zip", ["-qr", zip, "."], {
        cwd: path.join(root, "functions"),
      });
      const bytes = await readFile(zip);
      const auth = m.functions
        .filter((f) => f.platform === "gcfv1")
        .map((f) => ({
          name: `projects/satsuniccode/locations/us-central1/functions/${f.id}`,
          entryPoint: f.id,
          status: "ACTIVE",
          runtime: "nodejs22",
          versionId: "3",
          serviceAccountEmail: f.runtime.serviceAccount,
          minInstances: 0,
          maxInstances: 2,
          timeout: "60s",
          buildServiceAccount: BUILD_SERVICE_ACCOUNT,
          eventTrigger: {
            eventType: f.authTrigger.eventType,
            resource: f.authTrigger.resource,
            service: "firebaseauth.googleapis.com",
            failurePolicy: { retry: {} },
          },
        }));
      const v2 = m.functions
        .filter((f) => f.platform === "gcfv2")
        .map((f) => ({
          name: `projects/satsuniccode/locations/us-central1/functions/${f.id}`,
          environment: "GEN_2",
          state: "ACTIVE",
          buildConfig: {
            runtime: "nodejs22",
            entryPoint: f.id,
            serviceAccount: BUILD_SERVICE_ACCOUNT,
            sourceProvenance: {
              resolvedStorageSource: {
                bucket: "synthetic",
                object: "source.zip",
                generation: "1",
              },
            },
          },
          serviceConfig: {
            revision: "revision1",
            uri: "https://example.invalid",
            serviceAccountEmail: f.runtime.serviceAccount,
            minInstanceCount: 0,
            maxInstanceCount: 2,
            maxInstanceRequestConcurrency: 2,
            secretEnvironmentVariables: [
              {
                key: GROWTH_SECRET,
                secret: GROWTH_SECRET,
                projectId: "satsuniccode",
                version: "7",
              },
            ],
          },
        }));
      if (scenario === "missing-auth") auth.pop();
      if (scenario === "wrong-entrypoint")
        auth[0].entryPoint = "observeGrowthDeletion";
      if (scenario === "wrong-builder")
        auth[0].buildServiceAccount = "unreviewed";
      if (scenario === "wrong-secret-version")
        v2[0].serviceConfig.secretEnvironmentVariables[0].version = "8";
      if (scenario === "missing-secret")
        v2[0].serviceConfig.secretEnvironmentVariables = [];
      if (scenario === "missing-retry")
        delete auth[0].eventTrigger.failurePolicy;
      if (scenario === "wrong-project")
        auth[0].eventTrigger.resource = "projects/other";
      if (scenario === "wrong-generation") v2[0].environment = "GEN_1";
      GoogleAuth.prototype.getAccessToken = async () => "synthetic-test-only";
      const downloads = [];
      globalThis.fetch = async (url, opts = {}) => {
        assert.ok(!url.includes(":access"));
        if (url.startsWith("https://storage.googleapis.com/")) {
          if (url.includes("signed-fixture"))
            assert.equal(
              opts.headers,
              undefined,
              "signed URL download must not forward provider bearer token",
            );
          return new Response(bytes);
        }
        if (url.includes(":generateDownloadUrl")) {
          assert.equal(opts.method, "POST");
          assert.deepEqual(JSON.parse(opts.body), { versionId: "3" });
          downloads.push(url);
          return Response.json({
            downloadUrl:
              scenario === "unsafe-download"
                ? "https://attacker.invalid/source"
                : "https://storage.googleapis.com/synthetic/signed-fixture.zip?test=fixture",
          });
        }
        if (url.includes("/v2/")) return Response.json({ functions: v2 });
        if (url.includes("pageSize="))
          return Response.json({ functions: auth });
        const current = auth.find((f) => url.endsWith(f.name));
        assert.ok(current, "unexpected provider call");
        return Response.json(
          scenario === "version-race"
            ? { ...current, versionId: "4" }
            : current,
        );
      };
      const run = () =>
        verifyFunctions(m, root, {
          requiredSecrets: [GROWTH_SECRET],
          secretVersions: { [GROWTH_SECRET]: "7" },
        });
      if (scenario === "matching") {
        const result = await run();
        assert.equal(result.functions.length, 36);
        assert.equal(downloads.length, 2);
        assert.equal(
          result.functions.filter((f) => f.platform === "gcfv1").length,
          2,
        );
      } else await assert.rejects(run(), /AUTH_|FUNCTION_|UNSAFE_/);
    } finally {
      globalThis.fetch = beforeFetch;
      GoogleAuth.prototype.getAccessToken = beforeToken;
      await rm(root, { recursive: true, force: true });
    }
  });
}
