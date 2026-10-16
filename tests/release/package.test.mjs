import { createHash } from "node:crypto";
import test from "node:test";
import strict from "node:assert/strict";
import { mkdir, mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import {
  keys,
  digest,
  sourceContract,
} from "../../scripts/production-config.mjs";
import { packageCandidate } from "../../scripts/release/package.mjs";
import {
  GROWTH_FUNCTION_IDS,
  GROWTH_AUTH_EVENTS,
  GROWTH_SECRET,
} from "../../scripts/release/growth-contract.mjs";
import {
  canonical,
  inventory,
  payloadDigest,
  saveJson,
  verifyCandidate,
} from "../../scripts/release/core.mjs";

for (const scenario of [
  "valid",
  "valid-growth",
  "growth-missing-auth",
  "growth-secret-removed",
  "growth-wrong-event",
  "prepared-bytes-changed",
  "private-public-file",
  "lockfile-drift",
]) {
  test(`actual packaging with production guard: ${scenario}`, async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "release-package-"));
    const before = { ...process.env };
    try {
      const config = Object.fromEntries(keys.map((key) => [key, "disabled"]));
      Object.assign(config, {
        VITE_FIREBASE_ENV: "production",
        VITE_FIREBASE_API_KEY: `AIza${"a".repeat(35)}`,
        VITE_FIREBASE_APP_ID: `1:295420145391:web:${"a".repeat(22)}`,
        VITE_FIREBASE_STORAGE_BUCKET: "satsuniccode.firebasestorage.app",
        VITE_GOOGLE_CLIENT_ID:
          "295420145391-example.apps.googleusercontent.com",
        VITE_FIREBASE_MEASUREMENT_ID: "G-EXAMPLE",
        VITE_FIREBASE_ANALYTICS_REVIEWED: "true",
        VITE_RECAPTCHA_ENABLED: "false",
        VITE_FEEDCODE_GROWTH_ENABLED: "false",
        VITE_FEEDCODE_ACHIEVEMENTS_ENABLED: "false",
        VITE_FEEDCODE_FEEDBACK_ENABLED: "false",
        STUDIO_ENABLED: "false",
        COMMUNITY_PROGRESS_ENABLED: "false",
        LEARNER_PROGRESS_ENABLED: "false",
        LEARNER_PROGRESS_ACCESS_MODE: "closed",
        RECAPTCHA_MODE: "off",
        RECAPTCHA_LIVE_ENABLED: "false",
        RECAPTCHA_THRESHOLD: "0.3",
        RECAPTCHA_MONTHLY_LIMIT: "1000",
        PRODUCTION_FUNCTIONS_BASELINE: "not-deployed",
      });
      Object.assign(process.env, config, {
        PRODUCTION_CONFIG_SHA256: digest(config),
      });
      delete process.env.GITHUB_SHA;
      const put = async (file, content) => {
        await mkdir(path.dirname(path.join(root, file)), { recursive: true });
        await writeFile(path.join(root, file), content);
      };
      for (const file of [
        "apps/web/src/firebase.ts",
        "apps/web/src/analytics.ts",
        "apps/web/src/security/recaptcha.ts",
      ])
        await put(
          file,
          "export const configured = import.meta.env.VITE_FIREBASE_ENV;",
        );
      await put("functions/src/index.ts", "export const placeholder = true;");
      const source = await sourceContract(root);
      process.env.PRODUCTION_SOURCE_CONTRACT_JSON = JSON.stringify(source);
      await put("package.json", JSON.stringify({ type: "commonjs" }));
      await put(
        "firebase.json",
        JSON.stringify({
          functions: [
            {
              source: "functions",
              codebase: "default",
              runtime: "nodejs22",
              predeploy: ["DO_NOT_REBUILD"],
            },
          ],
          firestore: {
            rules: "firestore.rules",
            indexes: "firestore.indexes.json",
          },
          database: { rules: "database.rules.json" },
          storage: { rules: "storage.rules" },
          hosting: {
            public: "apps/web/dist",
            ignore: ["discovery-shell.json"],
            rewrites: [
              {
                source: "**",
                function: {
                  functionId: "publicDiscovery",
                  region: "us-central1",
                },
              },
            ],
          },
        }),
      );
      for (const file of [
        "firestore.rules",
        "firestore.indexes.json",
        "database.rules.json",
        "storage.rules",
      ])
        await put(file, "{}");
      await put(
        "functions/package.json",
        JSON.stringify({
          main: "lib/functions/src/index.js",
          scripts: { "gcp-build": "" },
          dependencies: {},
        }),
      );
      await put(
        "functions/package-lock.json",
        JSON.stringify({
          packages: {
            "": {
              dependencies: scenario === "lockfile-drift" ? { wrong: "1" } : {},
            },
          },
        }),
      );
      await put(
        "functions/lib/functions/src/index.js",
        'module.exports = {publicDiscovery:{__endpoint:{platform:"gcfv2",region:["us-central1"],serviceAccountEmail:"release-runtime@satsuniccode.iam.gserviceaccount.com",minInstances:0,maxInstances:2,concurrency:2}},getLearnerDashboard:{__endpoint:{platform:"gcfv2",region:["us-central1"],serviceAccountEmail:"release-runtime@satsuniccode.iam.gserviceaccount.com",minInstances:0,maxInstances:2,concurrency:2}}};',
      );
      if (scenario.includes("growth")) {
        const exports = Object.fromEntries(
          GROWTH_FUNCTION_IDS.map((id) => [
            id,
            {
              __endpoint: {
                platform: GROWTH_AUTH_EVENTS[id] ? "gcfv1" : "gcfv2",
                region: ["us-central1"],
                serviceAccountEmail:
                  "release-runtime@satsuniccode.iam.gserviceaccount.com",
                minInstances: 0,
                maxInstances: 2,
                timeoutSeconds: 60,
                ...(GROWTH_AUTH_EVENTS[id]
                  ? {
                      eventTrigger: {
                        eventType: GROWTH_AUTH_EVENTS[id],
                        eventFilters: { resource: "projects/satsuniccode" },
                        retry: true,
                      },
                    }
                  : {
                      concurrency: 2,
                      secretEnvironmentVariables: [{ key: GROWTH_SECRET }],
                    }),
              },
            },
          ]),
        );
        exports.publicDiscovery = {
          __endpoint: {
            platform: "gcfv2",
            region: ["us-central1"],
            serviceAccountEmail:
              "release-runtime@satsuniccode.iam.gserviceaccount.com",
            minInstances: 0,
            maxInstances: 2,
            concurrency: 2,
          },
        };
        if (scenario === "growth-missing-auth")
          delete exports.observeGrowthDeletion;
        if (scenario === "growth-secret-removed")
          exports.submitFeedback.__endpoint.secretEnvironmentVariables = [];
        if (scenario === "growth-wrong-event")
          exports.observeGrowthDeletion.__endpoint.eventTrigger.eventType =
            GROWTH_AUTH_EVENTS.observeGrowthRegistration;
        await put(
          "functions/lib/functions/src/index.js",
          `module.exports = ${JSON.stringify(exports)};`,
        );
      }
      await put("functions/runner/supervisor.py", "# synthetic fixture");
      const template =
        '<html><head><!--discovery-head--><link rel="stylesheet" href="/assets/app.css"></head><body><!--discovery-root--><script src="/assets/app.js"></script></body></html>';
      await put(
        "production-candidate/hosting/discovery-shell.json",
        JSON.stringify({
          version: 1,
          template,
          sha256: createHash("sha256").update(template).digest("hex"),
        }),
      );
      await put(
        "production-candidate/hosting/robots.txt",
        "User-agent: *\nAllow: /\n\nSitemap: https://feedcode.me/sitemap.xml\n",
      );
      await put("production-candidate/hosting/assets/app.js", "// fixture");
      await put("production-candidate/hosting/assets/app.css", "body{}");
      if (scenario === "private-public-file")
        await put("production-candidate/hosting/private/fixture.json", "{}");
      const files = Object.fromEntries(
        (await inventory(path.join(root, "production-candidate/hosting"))).map(
          (row) => [`hosting/${row.path}`, row.sha256],
        ),
      );
      await saveJson(path.join(root, "production-candidate/manifest.json"), {
        configSha256: digest(config),
        sourceContractSha256: digest(source),
        files,
      });
      if (scenario === "prepared-bytes-changed")
        await put(
          "production-candidate/hosting/discovery-shell.json",
          "changed after guarded build",
        );
      execFileSync("git", ["init", "--quiet"], { cwd: root });
      execFileSync("git", ["add", "."], { cwd: root });
      execFileSync(
        "git",
        [
          "-c",
          "user.name=Synthetic Test",
          "-c",
          "user.email=test@example.invalid",
          "commit",
          "--quiet",
          "-m",
          "test: initialize isolated packaging fixture",
        ],
        { cwd: root },
      );
      const output = path.join(root, "output");
      if (scenario === "valid" || scenario === "valid-growth") {
        const m = await packageCandidate(root, output);
        await verifyCandidate(output, m.revision);
        strict.equal(m.productionConfigHash, digest(config));
        strict.equal(m.backendBaseline, "not-deployed");
        strict.equal(m.payloadHash, payloadDigest(m));
        strict.equal(m.functionContractVersion, 1);
        if (scenario === "valid-growth") {
          strict.equal(m.functions.length, 37);
          strict.equal(
            m.functions.filter((f) => f.platform === "gcfv1").length,
            2,
          );
          strict.deepEqual(
            m.functions.find((f) => f.id === "submitFeedback").secrets,
            [GROWTH_SECRET],
          );
        }
        const packaged = JSON.parse(
          await readFile(path.join(output, "firebase.json")),
        );
        strict.deepEqual(packaged.functions[0].predeploy, []);
        strict.match(
          await readFile(path.join(output, "runtime/backend.env"), "utf8"),
          /STUDIO_ENABLED=false/,
        );
        const altered = structuredClone(m);
        altered.backendBaseline = "fake-approved";
        strict.notEqual(payloadDigest(altered), m.payloadHash);
        strict.equal(
          canonical(m.files),
          canonical(
            (await inventory(output)).filter(
              (row) => row.path !== "manifest.json",
            ),
          ),
        );
      } else
        await strict.rejects(
          packageCandidate(root, output),
          /CHANGED|PRIVATE|LOCKFILE|GROWTH|AUTH_TRIGGER/,
        );
    } finally {
      for (const key of Object.keys(process.env))
        if (!(key in before)) delete process.env[key];
      Object.assign(process.env, before);
      await rm(root, { recursive: true, force: true });
    }
  });
}
