// Network and auth doubles only; real deployer validation must pass separately in CI.
import test from "node:test";
import strict from "node:assert/strict";
import { mkdtemp, writeFile, rm, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parse } from "yaml";
import {
  createTransport,
  validateTransport,
  validateContext,
  candidateSources,
  validateComponents,
  READ_URLS,
  PERMISSIONS,
  DATABASE,
  IDENTITY,
  PUBLISHED_COMPONENT_BASELINE,
} from "../../scripts/release/component-preflight.mjs";
import { sha256 } from "../../scripts/release/core.mjs";
import { classifyFirebaseFailure } from "../../scripts/release/cli-error.mjs";
async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "component-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const data = {
    "firestore.rules": 'rules_version = "2"; service cloud.firestore {}',
    "storage.rules": 'rules_version = "2"; service firebase.storage {}',
    "database.rules.json": '{"rules":{".read":false,".write":false}}',
    "firebase.json": JSON.stringify({
      hosting: {
        public: "hosting",
        ignore: [
          "firebase.json",
          "**/.*",
          "**/node_modules/**",
          "discovery-shell.json",
        ],
        rewrites: [
          {
            source: "**",
            function: { functionId: "publicDiscovery", region: "us-central1" },
          },
        ],
      },
    }),
  };
  await Promise.all(
    Object.entries(data).map(([n, v]) => writeFile(path.join(root, n), v)),
  );
  const m = {
    files: Object.entries(data)
      .map(([path, v]) => ({ path, sha256: sha256(v) }))
      .concat([{ path: "hosting/index.html", sha256: "a".repeat(64) }]),
  };
  return { root, m, sources: await candidateSources(root, m) };
}
function client(email = IDENTITY) {
  return {
    getServiceAccountEmail: () => email,
    getAccessToken: async () => ({ token: "LOCAL_SYNTHETIC_TOKEN" }),
  };
}
test("exact manual main operator and admin authorization is mandatory", () => {
  const env = {
    RELEASE_STAGE: "verify-components",
    GITHUB_WORKFLOW_REF:
      "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main",
    GITHUB_ACTIONS: "true",
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_REF: "refs/heads/main",
    GITHUB_REPOSITORY: "phamhungptithcm/SatsunicCode",
    GITHUB_SHA: "a".repeat(40),
    APPROVED_OPERATOR_REVISION: "a".repeat(40),
  };
  validateContext(env, true, env.GITHUB_SHA);
  for (const key of Object.keys(env))
    strict.throws(() =>
      validateContext({ ...env, [key]: "foreign" }, true, env.GITHUB_SHA),
    );
  strict.throws(() => validateContext(env, false, env.GITHUB_SHA));
  strict.throws(() => validateContext(env, true, "b".repeat(40)));
});
for (const [name, url, options] of [
  [
    "non-dry PUT",
    DATABASE + "/.settings/rules.json",
    { method: "PUT", body: {} },
  ],
  [
    "foreign host",
    "https://foreign.example/.settings/rules.json?dryRun=true",
    { method: "PUT", body: {} },
  ],
  [
    "rules create",
    "https://firebaserules.googleapis.com/v1/projects/satsuniccode/rulesets",
    { method: "POST", body: {} },
  ],
  [
    "hosting version",
    "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/versions",
    { method: "POST", body: {} },
  ],
  [
    "rules test suite",
    "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
    { method: "POST", body: { source: { files: [] }, testSuite: {} } },
  ],
  ["method", READ_URLS.site, { method: "DELETE" }],
  ["redirect option", READ_URLS.site, { redirect: "follow" }],
  ["GET body", READ_URLS.site, { body: {} }],
])
  test("typed transport denies before auth/network: " + name, async (t) => {
    const f = await fixture(t);
    let auth = 0,
      network = 0;
    const transport = createTransport(
      f.sources,
      async () => {
        auth++;
        return client();
      },
      async () => {
        network++;
      },
    );
    await strict.rejects(transport(url, options));
    strict.equal(auth, 0);
    strict.equal(network, 0);
  });
test("wrong actual ADC identity denies before token/network", async (t) => {
  const f = await fixture(t);
  let token = 0,
    network = 0;
  const transport = createTransport(
    f.sources,
    async () => ({
      getServiceAccountEmail: () => "foreign",
      getAccessToken: async () => {
        token++;
      },
    }),
    async () => {
      network++;
    },
  );
  await strict.rejects(transport(READ_URLS.site), /IDENTITY/);
  strict.equal(token, 0);
  strict.equal(network, 0);
});
async function responses(url, options, baseline, mode, calls) {
  calls.push({ url, method: options.method, body: options.body });
  if (url.includes(":testIamPermissions"))
    return new Response(
      JSON.stringify({
        permissions:
          mode === "permission-missing" ? PERMISSIONS.slice(1) : PERMISSIONS,
      }),
    );
  if (url.endsWith(":test"))
    return new Response(
      JSON.stringify({
        issues: mode === "compile-error" ? [{ severity: "ERROR" }] : [],
      }),
    );
  if (url === READ_URLS.database)
    return new Response(
      mode === "baseline-drift" && calls.filter((c) => c.url === url).length > 1
        ? "changed"
        : baseline,
    );
  if (options.method === "PUT") return new Response("{}");
  let body = {};
  if (url === READ_URLS.firestoreRules)
    body = {
      rulesetName:
        "projects/satsuniccode/rulesets/972f7b6b-4dad-4348-9e25-1d236b5087ef",
    };
  if (url === READ_URLS.storageRules)
    body = {
      rulesetName:
        "projects/satsuniccode/rulesets/f7768bec-30bb-453b-adac-754008d049bd",
    };
  if (url === READ_URLS.site)
    body = {
      name: "projects/satsuniccode/sites/satsuniccode",
      defaultUrl: "https://satsuniccode.web.app",
    };
  if (url === READ_URLS.bucket)
    body = {
      bucket: {
        name: "projects/satsuniccode/buckets/satsuniccode.firebasestorage.app",
      },
    };
  if (url === READ_URLS.storage)
    body = {
      name: "satsuniccode.firebasestorage.app",
      projectNumber: "295420145391",
    };
  if (url === READ_URLS.firestore)
    body = {
      deleteProtectionState: "DELETE_PROTECTION_ENABLED",
      pointInTimeRecoveryEnablement: "POINT_IN_TIME_RECOVERY_ENABLED",
    };
  if (url === READ_URLS.discovery)
    body = {
      name: "projects/satsuniccode/locations/us-central1/functions/publicDiscovery",
      state: "ACTIVE",
      buildConfig: { runtime: "nodejs22", entryPoint: "publicDiscovery" },
      serviceConfig: {
        service:
          "projects/satsuniccode/locations/us-central1/services/publicdiscovery",
        serviceAccountEmail:
          "release-runtime@satsuniccode.iam.gserviceaccount.com",
      },
    };
  if (url === READ_URLS.run)
    body = {
      name: "projects/satsuniccode/locations/us-central1/services/publicdiscovery",
      uid: "retained-uid",
      template: {
        serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com",
      },
    };
  if (url === READ_URLS.invoker)
    body = {
      bindings: [
        {
          role: "roles/run.invoker",
          members: mode === "public-missing" ? [] : ["allUsers"],
        },
      ],
    };
  if (url === READ_URLS.releases)
    body = {
      releases: [
        {
          version: {
            name:
              mode === "public-app"
                ? "sites/satsuniccode/versions/0e8c0794535f39b0"
                : "sites/satsuniccode/versions/34248b5bc8bc5415",
          },
        },
      ],
    };
  return new Response(JSON.stringify(body));
}
test("all component validation executes only typed nonpersistent calls and unchanged DB readback", async (t) => {
  const f = await fixture(t),
    calls = [],
    baseline = await readFile(
      new URL("./fixtures/database-rules-recovery.raw", import.meta.url),
    );
  const transport = createTransport(
    f.sources,
    async () => client(),
    (url, options) => responses(url, options, baseline, "success", calls),
  );
  const result = await validateComponents(f.root, f.m, transport);
  strict.equal(result.length, 5);
  strict.ok(result.every((x) => x.status === "PASS"));
  strict.equal(calls.filter((x) => x.method === "PUT").length, 1);
  strict.ok(
    calls
      .filter((x) => x.method === "PUT")
      .every((x) => x.url.endsWith("?dryRun=true")),
  );
  strict.equal(calls.filter((x) => x.method === "POST").length, 3);
});
for (const mode of [
  "permission-missing",
  "compile-error",
  "baseline-drift",
  "public-missing",
])
  test("component denial prevents false PASS: " + mode, async (t) => {
    const f = await fixture(t),
      calls = [],
      baseline = await readFile(
        new URL("./fixtures/database-rules-recovery.raw", import.meta.url),
      );
    const transport = createTransport(
      f.sources,
      async () => client(),
      (url, options) => responses(url, options, baseline, mode, calls),
    );
    await strict.rejects(validateComponents(f.root, f.m, transport));
  });
test("immutable rules bytes cannot be swapped", async (t) => {
  const f = await fixture(t);
  await writeFile(path.join(f.root, "storage.rules"), "changed");
  await strict.rejects(candidateSources(f.root, f.m), /HASH/);
});
test("CLI diagnostics expose fixed safe classifiers and no arbitrary output", () => {
  const secret = "DO_NOT_PRINT_LOCAL_CREDENTIAL";
  const code = classifyFirebaseFailure(
    {
      code: 1,
      stderr:
        "HTTP 403 permission denied firebaserules.rulesets.test " + secret,
    },
    "firestore:rules",
  );
  strict.match(
    code,
    /FIREBASE_FIRESTORE_RULES_PERMISSION_DENIED_EXIT_1_HTTP_403_FIREBASERULES_RULESETS_TEST/,
  );
  strict.ok(!code.includes(secret));
  strict.equal(
    classifyFirebaseFailure({ stdout: secret }, "hosting"),
    "FIREBASE_HOSTING_CHILD_FAILED",
  );
});
test("manual validation shares existing release workflow/WIF and has no deployment command", async () => {
  const workflow = parse(
    await readFile(
      new URL("../../.github/workflows/release.yml", import.meta.url),
      "utf8",
    ),
  );
  const job = workflow.jobs["component-preflight"];
  strict.match(job.if, /verify-components/);
  strict.match(job.if, /refs\/heads\/main/);
  strict.equal(job.environment, "production");
  strict.equal(job.permissions["id-token"], "write");
  const auth = job.steps.find((x) =>
    x.uses?.startsWith("google-github-actions/auth@"),
  );
  strict.equal(
    auth.with.service_account,
    "${{ vars.GCP_DEPLOY_SERVICE_ACCOUNT }}",
  );
  strict.ok(
    job.steps.findIndex((x) => x.id === "input") < job.steps.indexOf(auth),
  );
  strict.ok(
    !job.steps.some((x) =>
      /firebase.*deploy|--dry-run|gcloud.*enable/.test(x.run ?? ""),
    ),
  );
  strict.ok(
    workflow.jobs.verify.if.includes("inputs.stage != 'verify-components'"),
  );
  strict.ok(
    workflow.jobs.production.if.includes("inputs.stage == 'deploy-bootstrap'"),
  );
});
test("changed Rules source, testSuite key and wrong DB body deny before credentials", async (t) => {
  const f = await fixture(t);
  for (const [url, body] of [
    [
      "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
      { source: { files: [{ ...f.sources[0], content: "foreign" }] } },
    ],
    [
      "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
      { source: { files: [f.sources[0]] }, testSuite: undefined },
    ],
    [
      DATABASE + "/.settings/rules.json?dryRun=true",
      { rules: { ".read": true } },
    ],
  ]) {
    let calls = 0;
    const transport = createTransport(
      f.sources,
      async () => {
        calls++;
        return client();
      },
      async () => {
        calls++;
      },
    );
    await strict.rejects(
      transport(url, { method: url.includes("dryRun") ? "PUT" : "POST", body }),
    );
    strict.equal(calls, 0);
  }
});
test("streamed response size is bounded and redirects are disabled", async (t) => {
  const f = await fixture(t);
  let redirect;
  const transport = createTransport(
    f.sources,
    async () => client(),
    async (url, options) => {
      redirect = options.redirect;
      return new Response(new Uint8Array(4 * 1024 * 1024 + 1));
    },
  );
  await strict.rejects(transport(READ_URLS.site), /TOO_LARGE/);
  strict.equal(redirect, "error");
});
test("actual HTTP errors retain fixed component labels without raw URL/body", async (t) => {
  const f = await fixture(t);
  for (const [url, options, status, label] of [
    [
      "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
      { method: "POST", body: { source: { files: [f.sources[0]] } } },
      403,
      "RULES_FIRESTORE",
    ],
    [
      "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
      { method: "POST", body: { source: { files: [f.sources[1]] } } },
      400,
      "RULES_STORAGE",
    ],
    [
      DATABASE + "/.settings/rules.json?dryRun=true",
      { method: "PUT", body: f.sources.database },
      403,
      "DATABASE_DRYRUN",
    ],
    [READ_URLS.site, {}, 403, "HOSTING_SITE"],
  ]) {
    const transport = createTransport(
      f.sources,
      async () => client(),
      async () => new Response("DO_NOT_EXPOSE_RAW_PROVIDER_BODY", { status }),
    );
    await strict.rejects(
      transport(url, options),
      (e) => e.message === "PREFLIGHT_" + label + "_HTTP_" + status,
    );
  }
});
test("singular remote Rules compilation error is classified safely", () => {
  strict.equal(
    classifyFirebaseFailure(
      { code: 1, stderr: "Compilation error in firestore.rules" },
      "firestore:rules",
    ),
    "FIREBASE_FIRESTORE_RULES_RULES_COMPILATION_FAILED_EXIT_1",
  );
});

test("public app preflight binds the actual applied Hosting baseline; historical default stays closed", async (t) => {
  const f = await fixture(t),
    calls = [],
    baseline = await readFile(
      new URL("./fixtures/database-rules-published.raw", import.meta.url),
    );
  const transport = createTransport(
    f.sources,
    async () => client(),
    (url, options) => responses(url, options, baseline, "public-app", calls),
  );
  const result = await validateComponents(
    f.root,
    f.m,
    transport,
    "sites/satsuniccode/versions/0e8c0794535f39b0",
    PUBLISHED_COMPONENT_BASELINE,
  );
  strict.equal(
    result.at(-1).previousVersion,
    "sites/satsuniccode/versions/0e8c0794535f39b0",
  );
  await strict.rejects(
    validateComponents(f.root, f.m, transport),
    /DATABASE_BASELINE_DRIFT/,
  );
  await strict.rejects(
    validateComponents(
      f.root,
      f.m,
      transport,
      "sites/satsuniccode/versions/foreign",
    ),
    /UNREVIEWED/,
  );
});
test("published profile rejects unknown/mismatched baseline pairs before any provider request", async (t) => {
  const f = await fixture(t);
  let calls = 0;
  const transport = async () => {
    calls++;
    throw Error("NETWORK_MUST_NOT_RUN");
  };
  for (const [hosting, profile] of [
    ["sites/satsuniccode/versions/0e8c0794535f39b0", "historical"],
    [
      "sites/satsuniccode/versions/34248b5bc8bc5415",
      PUBLISHED_COMPONENT_BASELINE,
    ],
    ["sites/satsuniccode/versions/0e8c0794535f39b0", "unknown"],
  ])
    await strict.rejects(
      validateComponents(f.root, f.m, transport, hosting, profile),
      /UNREVIEWED/,
    );
  strict.equal(calls, 0);
});
test("published raw baseline must also match candidate semantics before dry-run", async (t) => {
  const f = await fixture(t),
    name = "database.rules.json",
    text = '{"rules":{".read":true,".write":false}}';
  await writeFile(path.join(f.root, name), text);
  f.m.files.find((f) => f.path === name).sha256 = sha256(text);
  f.sources = await candidateSources(f.root, f.m);
  const calls = [],
    baseline = await readFile(
      new URL("./fixtures/database-rules-published.raw", import.meta.url),
    );
  const transport = createTransport(
    f.sources,
    async () => client(),
    (url, options) => responses(url, options, baseline, "public-app", calls),
  );
  await strict.rejects(
    validateComponents(
      f.root,
      f.m,
      transport,
      "sites/satsuniccode/versions/0e8c0794535f39b0",
      PUBLISHED_COMPONENT_BASELINE,
    ),
    /SOURCE_MISMATCH/,
  );
  strict.ok(!calls.some((c) => c.method === "PUT"));
});
test("published profile rejects raw change after nonpersistent dry-run", async (t) => {
  const f = await fixture(t),
    calls = [],
    baseline = await readFile(
      new URL("./fixtures/database-rules-published.raw", import.meta.url),
    );
  let reads = 0;
  const transport = createTransport(
    f.sources,
    async () => client(),
    (url, options) => {
      if (url === READ_URLS.database && ++reads > 1) return new Response("{}");
      return responses(url, options, baseline, "public-app", calls);
    },
  );
  await strict.rejects(
    validateComponents(
      f.root,
      f.m,
      transport,
      "sites/satsuniccode/versions/0e8c0794535f39b0",
      PUBLISHED_COMPONENT_BASELINE,
    ),
    /BASELINE_CHANGED/,
  );
});
