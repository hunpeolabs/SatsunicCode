// Runs only owned demo allocations; a receipt is never a provider qualification.
const fs = require("node:fs"),
  path = require("node:path");
const { performance } = require("node:perf_hooks");
const {
  repo,
  createAllocation,
  assertAllocation,
  freePorts,
  launch,
  cleanupOwned,
  ready,
} = require("./runtime.cjs");
const studioSegments = require("./studio-segments.cjs");
const { projectsReady } = require("./projects-ready.cjs");
const { getLane, portabilityIssues } = require("./inventory.cjs");
const {
  GENERAL_LANES,
  snapshotGeneralRuntime,
  verifyGeneralRuntime,
} = require("./general-runtime.cjs");
const {
  hash,
  fixtureProof,
  inputSeal,
  builtWebSeal,
  sealDigest,
  verifyResults,
} = require("./evidence.cjs");
const {
  assertBytes: assertPublishedWebEnvBytes,
} = require("./published-web-env.cjs");
const node = path.join(repo, "node_modules/node/bin/node");
const cli = path.join(repo, "node_modules/@playwright/test/cli.js");
const config = path.join(__dirname, "playwright.config.cjs");
const firebase = path.join(
  repo,
  "node_modules/firebase-tools/lib/bin/firebase.js",
);
const portsFor = (name) =>
  ["visualizer", "editor"].includes(name)
    ? [28861, 28862]
    : name === "studio-publishing"
      ? [28711, 28712, 28713, 28714, 28715, 28716, 28717, 28718]
      : ["published-sdk", "real-app"].includes(name)
        ? [28611, 28612, 28613, 28614, 28615, 28616, 28617, 28618]
        : ["editorial-render", "rights-render"].includes(name)
          ? [28614]
          : name === "execution-panel"
            ? [28814]
            : name === "authored-workspace"
              ? [28815]
              : name === "projects-data"
                ? [18084, 18085, 18086, 18087, 5344, 5345]
                : GENERAL_LANES.includes(name)
                  ? [5173, 9099, 8080, 9000, 9199, 5001, 4400, 4500, 19150]
                  : [];
function options(args) {
  const name = args.shift();
  let browsers = [],
    list = false,
    reportDir,
    runId;
  while (args.length) {
    const a = args.shift();
    if (a === "--browser" || a === "--browsers")
      browsers = args.shift()?.split(",") ?? [];
    else if (a === "--list") list = true;
    else if (a === "--report-dir") reportDir = args.shift();
    else if (a === "--run-id") runId = args.shift();
    else throw Error("UNKNOWN_OPTION");
  }
  if (!name || !browsers.length || new Set(browsers).size !== browsers.length)
    throw Error("EXPLICIT_LANE_AND_BROWSERS_REQUIRED");
  for (const b of browsers) getLane(name, b);
  if (!reportDir) throw Error("EXPLICIT_REPORT_DIRECTORY_REQUIRED");
  if (
    typeof runId !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(runId)
  )
    throw Error("EXPLICIT_VALID_RUN_ID_REQUIRED");
  return { name, browsers, list, runId, reportDir: path.resolve(reportDir) };
}
async function runOne(name, browser, { list, reportDir, runId }) {
  if (
    typeof runId !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(runId)
  )
    throw Error("EXPLICIT_VALID_RUN_ID_REQUIRED");
  const lane = getLane(name, browser),
    allocation = createAllocation("lane"),
    owned = [],
    phasesMs = {},
    start = performance.now();
  const receipt = {
    format: "feedcode-e2e-lane-receipt-v1",
    runId,
    lane: name,
    browser,
    allocation,
    status: "FAILED",
    discoveryOnly: list,
    cleanup: "NOT_RUN",
    provider: "NOT_RUN",
    production: "NOT_VERIFIED",
    pids: [],
    phasesMs,
  };
  fs.mkdirSync(reportDir, { recursive: true });
  const destination = path.join(
    reportDir,
    `${name}-${browser}${list ? "-discovery" : ""}.json`,
  );
  // Never replace an earlier run's result; caller must allocate a fresh report directory.
  const reservation = fs.openSync(destination, "wx");
  fs.closeSync(reservation);
  const env = {
    ...process.env,
    CI: "true",
    GOOGLE_APPLICATION_CREDENTIALS: "/dev/null",
    FEEDCODE_E2E_LANE: name,
    FEEDCODE_E2E_BROWSER: browser,
    FEEDCODE_E2E_ALLOCATION: allocation,
    DSA_EDITORIAL_BROWSER: browser,
  };
  for (const k of [
    "FEEDCODE_E2E_STUDIO_SEGMENT",
    "FEEDCODE_E2E_BROWSER_BUDGET_MS",
    "VERCEL_TOKEN",
    "FIREBASE_TOKEN",
    "GOOGLE_OAUTH_ACCESS_TOKEN",
  ])
    delete env[k];
  const input = inputSeal();
  receipt.inputDigest = sealDigest(input);
  fs.writeFileSync(
    path.join(allocation, "input-seal.json"),
    JSON.stringify(input, null, 2),
  );
  let active = false,
    signalError;
  const onSignal = () => {
    signalError = Error("OWNED_RUN_INTERRUPTED");
    // Stop browser callers before their emulator dependencies, as in finally.
    void cleanupOwned(owned, []).catch(() => {});
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  const phase = async (name, fn) => {
    const t = performance.now();
    try {
      return await fn();
    } finally {
      phasesMs[name] = (phasesMs[name] ?? 0) + performance.now() - t;
    }
  };
  let segmentName;
  const startProcess = (command, args, label, timeoutMs) => {
    if (signalError) throw signalError;
    const p = launch(command, args, {
      env,
      log: path.join(
        allocation,
        `${segmentName ? segmentName + "-" : ""}${label}.log`,
      ),
      ...(timeoutMs === undefined ? {} : { timeoutMs }),
    });
    owned.push(p);
    receipt.pids.push({ label, pid: p.pid });
    return p;
  };
  async function command(command, args, label, timeoutMs) {
    const p = startProcess(command, args, label, timeoutMs);
    const r = await p.wait();
    if (signalError) throw signalError;
    if (r.code !== 0) throw Error(`OWNED_COMMAND_FAILED:${label}:${r.code}`);
  }
  async function prepare(kind) {
    const script = path.join(
      repo,
      `tests/e2e/dsa-${kind === "editorial" ? "editorial" : "published"}-sdk-runtime.cjs`,
    );
    await command(node, [script, "prepare"], "prepare");
    const lines = fs
      .readFileSync(path.join(allocation, "prepare.log"), "utf8")
      .trim()
      .split("\n");
    const runtime = assertAllocation(lines.at(-1), kind);
    receipt.runtime = runtime;
    receipt.runtimeKind = kind;
    receipt.initialFixtureProof = fixtureProof(runtime, kind);
    return { script, runtime };
  }
  async function appRuntime(projects = false) {
    const source = JSON.parse(
      fs.readFileSync(path.join(repo, "firebase.json"), "utf8"),
    );
    if (!projects) {
      if (receipt.generalRuntimeProof)
        verifyGeneralRuntime(allocation, receipt.generalRuntimeProof);
      else
        receipt.generalRuntimeProof = snapshotGeneralRuntime(
          repo,
          allocation,
          source,
        );
    }
    const cfg = projects
      ? {
          firestore: {
            rules: path.join(repo, "firestore.rules"),
            indexes: path.join(repo, "firestore.indexes.json"),
          },
          emulators: {
            firestore: { host: "127.0.0.1", port: 18084, websocketPort: 18087 },
            hub: { host: "127.0.0.1", port: 18085 },
            logging: { host: "127.0.0.1", port: 18086 },
            ui: { enabled: false },
            singleProjectMode: false,
          },
        }
      : {
          functions: source.functions.map((f) => ({
            ...f,
            source: f.source,
          })),
          firestore: {
            rules: "firestore.rules",
            indexes: "firestore.indexes.json",
          },
          database: { rules: "database.rules.json" },
          storage: { rules: "storage.rules" },
          emulators: {
            ...source.emulators,
            firestore: { ...source.emulators.firestore, websocketPort: 19150 },
            ui: { enabled: false },
            hub: { host: "127.0.0.1", port: 4400 },
            logging: { host: "127.0.0.1", port: 4500 },
            singleProjectMode: true,
          },
        };
    fs.writeFileSync(
      path.join(allocation, "firebase.json"),
      JSON.stringify(cfg),
    );
    const p = startProcess(
      node,
      [
        firebase,
        "emulators:start",
        "--only",
        projects ? "firestore" : "auth,firestore,database,storage,functions",
        "--project",
        projects ? "demo-projects-data-v1" : "demo-satsuniccode",
        "--config",
        path.join(allocation, "firebase.json"),
      ],
      "emulator",
    );
    // One existing readiness budget; the live Firestore read is inside it.
    const projectsDeadline = Date.now() + 90000;
    const expectedRules = projects
      ? fs.readFileSync(path.join(repo, "firestore.rules"), "utf8")
      : null;
    await ready(
      async () => {
        if (projects)
          return projectsReady({
            process: p,
            deadline: projectsDeadline,
            expectedRules,
          });
        const r = await fetch(
          `http://127.0.0.1:${projects ? 18085 : 4400}/emulators`,
          { signal: AbortSignal.timeout(1000) },
        );
        if (!r.ok) return false;
        const x = await r.json();
        return (
          x.firestore?.port === (projects ? 18084 : 8080) &&
          (projects || (x.auth?.port === 9099 && x.functions?.port === 5001))
        );
      },
      { process: p },
    );
    if (projects && p.finished)
      throw Error("OWNED_PROCESS_EXITED_BEFORE_READY");
    if (projects && Date.now() >= projectsDeadline)
      throw Error("OWNED_RUNTIME_NOT_READY");
    if (!projects)
      await ready(
        async () => {
          const response = await fetch(
            "http://127.0.0.1:5001/demo-satsuniccode/us-central1/getLearnerDashboard",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: '{"data":{}}',
              signal: AbortSignal.timeout(3000),
            },
          );
          return (
            response.status === 401 &&
            (await response.json()).error?.status === "UNAUTHENTICATED"
          );
        },
        { process: p },
      );
    if (!projects)
      await phase("seed", () =>
        command(node, [path.join(repo, "scripts/seed.mjs")], "seed"),
      );
    async function webApp(projectId, port) {
      env.VITE_FIREBASE_ENV = "emulator";
      env.VITE_FIREBASE_EMULATOR_PROJECT_ID = projectId;
      env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT = projects ? "18084" : "8080";
      const web = startProcess(
        node,
        [
          path.join(repo, "node_modules/vite/bin/vite.js"),
          "--config",
          path.join(repo, "apps/web/vite.config.ts"),
          path.join(repo, "apps/web"),
          "--host",
          "127.0.0.1",
          "--port",
          String(port),
          "--strictPort",
          // This lane intentionally owns two origins for one source tree.
          ...(projects ? ["--bypass-lock"] : []),
        ],
        `web-${port}`,
      );
      await ready(
        async () => {
          const r = await fetch(`http://127.0.0.1:${port}/`, {
            signal: AbortSignal.timeout(1000),
          });
          return r.ok;
        },
        { process: web },
      );
    }
    if (projects) await webApp("demo-projects-data-empty", 5345);
    await webApp(
      projects ? "demo-projects-data-v1" : "demo-satsuniccode",
      projects ? 5344 : 5173,
    );
  }

  async function emulator(h, project, fnPort) {
    const p = startProcess(node, [h.script, "start", h.runtime], "emulator");
    await ready(
      async () => {
        const r = await fetch(
          `http://127.0.0.1:${fnPort}/${project}/us-central1/${project === "demo-editorial-ui" ? "getStudioContent" : "getDsaExecutionCapabilitiesV1"}`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: '{"data":{}}',
            signal: AbortSignal.timeout(1000),
          },
        );
        return r.status === 401;
      },
      { process: p },
    );
    await phase("seed", () =>
      command(node, [h.script, "seed", h.runtime], "seed"),
    );
  }
  try {
    receipt.portabilityIssues = portabilityIssues(lane);
    if (!list && receipt.portabilityIssues.length)
      throw Error("NONPORTABLE_SPEC_REQUIRES_OWNER_FIX");
    if (!list) {
      await freePorts(portsFor(name));
      active = true;
    }
    await phase("prepare", async () => {
      if (["published-sdk", "real-app", "editorial-render"].includes(name)) {
        const h = await prepare("published");
        env.DSA_PUBLISHED_SDK_RUNTIME = h.runtime;
        if (name === "published-sdk") env.DSA_PUBLISHED_SDK_RUN = "1";
        if (name === "real-app") env.DSA_REAL_APP_RUN = "1";
        if (name === "editorial-render") env.DSA_EDITORIAL_RUN = "1";
        if (!list && name !== "editorial-render")
          await phase("startup", () => emulator(h, "demo-dsa-ui-sdk", 28612));
      } else if (name === "studio-publishing") {
        const h = await prepare("editorial");
        env.DSA_EDITORIAL_SDK_RUN = "1";
        env.DSA_EDITORIAL_SDK_RUNTIME = h.runtime;
        if (!list)
          await phase("startup", () => emulator(h, "demo-editorial-ui", 28712));
      } else if (name === "execution-panel") {
        env.DSA_EXECUTION_UI_RUN = "1";
        env.DSA_EXECUTION_UI_PORT = "28814";
      } else if (name === "authored-workspace") {
        env.DSA_WORKSPACE_UI_RUN = "1";
        env.DSA_WORKSPACE_UI_PORT = "28815";
      } else if (name === "projects-data") {
        env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18084";
        env.FEEDCODE_PROJECTS_EMPTY_ORIGIN = "http://127.0.0.1:5345";
        if (!list) await phase("startup", () => appRuntime(true));
      } else if (["visualizer", "editor"].includes(name)) {
        env.VISUALIZER_APP_ORIGIN = "http://127.0.0.1:28861";
        env.VISUALIZER_FIXTURE_PORT = "28862";
        env.VISUALIZER_EVIDENCE_DIR = path.join(allocation, "artifacts");
        env.EDITOR_EVIDENCE_DIR = path.join(allocation, "artifacts");
        if (!list) {
          const seal = builtWebSeal();
          receipt.builtWebDigest = sealDigest(seal);
          fs.writeFileSync(
            path.join(allocation, "built-web-seal.json"),
            JSON.stringify(seal),
          );
        }
        if (!list)
          await phase("startup", async () => {
            const web = startProcess(
              node,
              [path.join(repo, "tests/fixtures/visualizer/serve-built.mjs")],
              "built-web",
            );
            await ready(
              async () => {
                const response = await fetch(env.VISUALIZER_APP_ORIGIN, {
                  signal: AbortSignal.timeout(1000),
                });
                return response.ok;
              },
              { process: web },
            );
          });
      } else if (GENERAL_LANES.includes(name)) {
        if (name === "general") env.RECAPTCHA_S1_COMPONENT_TEST = "true";
        env.GCLOUD_PROJECT = "demo-satsuniccode";
        env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
        env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
        if (!list) {
          await phase("startup", () => appRuntime(false));
          if (studioSegments.isStudioLane(name)) {
            await phase("studio-seed", async () => {
              await command(
                node,
                [path.join(repo, "scripts/studio-phase2-fixture.mjs")],
                "studio-staff-seed",
              );
              await command(
                node,
                [path.join(__dirname, "seed-general-studio.cjs")],
                "studio-project-seed",
              );
            });
          }
        }
      }
    });
    env.FEEDCODE_E2E_DISCOVERY = "1";
    await phase("discovery", () =>
      command(node, [cli, "test", "--config", config, "--list"], "discovery"),
    );
    delete env.FEEDCODE_E2E_DISCOVERY;
    // Config writes distinct discovery/results files; no service hooks execute under --list.
    if (list) {
      receipt.status = "DISCOVERED_NOT_EXECUTED";
      return receipt;
    }
    if (studioSegments.isStudioLane(name)) {
      const discovery = JSON.parse(
        fs.readFileSync(path.join(allocation, "discovery.json"), "utf8"),
      );
      const groups = studioSegments.plan(discovery, name),
        reports = [];
      const proof = {
        format: "feedcode-studio-segments-v2",
        lane: name,
        segments: [],
        browserMs: 0,
      };
      fs.writeFileSync(
        path.join(allocation, "studio-segments.json"),
        JSON.stringify(proof),
      );
      for (const group of groups) {
        segmentName = group.name;
        const dir = path.join(allocation, "studio-segments", group.name);
        fs.mkdirSync(dir, { recursive: true });
        const discoveryBytes = JSON.stringify(group.discovery);
        fs.writeFileSync(path.join(dir, "discovery.json"), discoveryBytes, {
          flag: "wx",
        });
        const budget = studioSegments.remaining(proof.browserMs);
        env.FEEDCODE_E2E_STUDIO_SEGMENT = group.name;
        env.FEEDCODE_E2E_BROWSER_BUDGET_MS = String(budget.globalTimeout);
        const record = {
          name: group.name,
          inputDigest: sealDigest(inputSeal()),
          ...budget,
          cleanup: "NOT_RUN",
        };
        proof.segments.push(record);
        fs.rmSync(path.join(allocation, "results.json"), { force: true });
        const browserStart = performance.now();
        try {
          await phase("browser", () =>
            command(
              node,
              [cli, "test", "--config", config, "--grep", group.grep],
              "browser",
              budget.processTimeout,
            ),
          );
        } finally {
          record.browserMs = performance.now() - browserStart;
          proof.browserMs += record.browserMs;
          const resultPath = path.join(allocation, "results.json");
          if (fs.existsSync(resultPath)) {
            const bytes = fs.readFileSync(resultPath);
            fs.writeFileSync(path.join(dir, "results.json"), bytes, {
              flag: "wx",
            });
            record.resultsHash = hash(bytes);
          }
          record.discoveryHash = hash(discoveryBytes);
          try {
            await phase("segment-teardown", () =>
              cleanupOwned(owned, portsFor(name)),
            );
            owned.length = 0;
            record.cleanup = "FREE_BIND_VERIFIED";
            verifyGeneralRuntime(allocation, receipt.generalRuntimeProof);
            record.endInputDigest = sealDigest(inputSeal());
          } catch (error) {
            record.error = error.message;
            if (record.cleanup !== "FREE_BIND_VERIFIED")
              record.cleanup = "FAILED";
            throw error;
          } finally {
            // Preserve the failing segment even when cleanup/source verification fails.
            fs.writeFileSync(
              path.join(allocation, "studio-segments.json"),
              JSON.stringify(proof),
            );
          }
        }
        const result = JSON.parse(
          fs.readFileSync(path.join(dir, "results.json"), "utf8"),
        );
        verifyResults(group.discovery, result, lane.specs, browser);
        if (
          record.inputDigest !== receipt.inputDigest ||
          record.endInputDigest !== receipt.inputDigest
        )
          throw Error("INPUT_CHANGED_DURING_SEGMENT");
        reports.push(result);
        if (group !== groups.at(-1)) {
          // Same immutable source, entirely new emulator state and guarded fixtures.
          segmentName = groups[groups.indexOf(group) + 1].name;
          await phase("startup", () => appRuntime(false));
          await phase("studio-seed", async () => {
            await command(
              node,
              [path.join(repo, "scripts/studio-phase2-fixture.mjs")],
              "studio-staff-seed",
            );
            await command(
              node,
              [path.join(__dirname, "seed-general-studio.cjs")],
              "studio-project-seed",
            );
          });
        }
      }
      const combined = studioSegments.merge(reports);
      studioSegments.verifySegments(
        allocation,
        discovery,
        combined,
        proof,
        receipt.inputDigest,
        browser,
        name,
      );
      fs.writeFileSync(
        path.join(allocation, "results.json"),
        JSON.stringify(combined),
      );
      delete env.FEEDCODE_E2E_STUDIO_SEGMENT;
      delete env.FEEDCODE_E2E_BROWSER_BUDGET_MS;
    } else {
      await phase("browser", () =>
        command(node, [cli, "test", "--config", config], "browser"),
      );
    }
    const discovery = JSON.parse(
      fs.readFileSync(path.join(allocation, "discovery.json"), "utf8"),
    );
    const result = JSON.parse(
      fs.readFileSync(path.join(allocation, "results.json"), "utf8"),
    );
    receipt.counts = verifyResults(discovery, result, lane.specs, browser);
    receipt.status = "PASSED";
  } catch (e) {
    receipt.error = e.message;
    throw e;
  } finally {
    try {
      await phase("teardown", async () => {
        await cleanupOwned(owned, active ? portsFor(name) : []);
      });
      receipt.cleanup = active ? "FREE_BIND_VERIFIED" : "NO_RUNTIME_STARTED";
    } catch (e) {
      receipt.status = "FAILED";
      receipt.cleanup = "FAILED";
      receipt.cleanupError = e.message;
    }
    process.removeListener("SIGINT", onSignal);
    process.removeListener("SIGTERM", onSignal);
    if (receipt.generalRuntimeProof) {
      try {
        verifyGeneralRuntime(allocation, receipt.generalRuntimeProof);
      } catch (e) {
        receipt.status = "FAILED";
        receipt.sourceError = e.message;
      }
    }
    if (receipt.builtWebDigest) {
      try {
        receipt.endBuiltWebDigest = sealDigest(builtWebSeal());
      } catch {
        receipt.endBuiltWebDigest = null;
      }
      if (receipt.endBuiltWebDigest !== receipt.builtWebDigest) {
        receipt.status = "FAILED";
        receipt.buildError = "BUILT_WEB_CHANGED_DURING_RUN";
      }
    }
    receipt.endInputDigest = sealDigest(inputSeal());
    if (receipt.endInputDigest !== receipt.inputDigest) {
      receipt.status = "FAILED";
      receipt.sourceError = "INPUT_CHANGED_DURING_RUN";
    }
    if (signalError) {
      receipt.status = "FAILED";
      receipt.error = signalError.message;
    }
    receipt.totalMs = performance.now() - start;
    receipt.totalSeconds = receipt.totalMs / 1000;
    receipt.evidenceDirectory = `${name}-${browser}${list ? "-discovery" : ""}-evidence`;
    const bundle = path.join(reportDir, receipt.evidenceDirectory);
    fs.mkdirSync(bundle);
    if (receipt.generalRuntimeProof) {
      for (const relative of Object.keys(receipt.generalRuntimeProof.files)) {
        const output = path.join(bundle, "general-runtime-build", relative);
        fs.mkdirSync(path.dirname(output), { recursive: true });
        fs.copyFileSync(path.join(allocation, relative), output);
      }
    }
    for (const entry of fs.readdirSync(allocation, { withFileTypes: true })) {
      // Never export source snapshots/seed users: only test output and input hashes.
      if (
        entry.isFile() &&
        /\.(json|log)$/.test(entry.name) &&
        entry.name !== ".owned-e2e.json"
      )
        fs.copyFileSync(
          path.join(allocation, entry.name),
          path.join(bundle, entry.name),
        );
      if (
        entry.isDirectory() &&
        ["artifacts", "playwright-output", "studio-segments"].includes(
          entry.name,
        )
      )
        fs.cpSync(
          path.join(allocation, entry.name),
          path.join(bundle, entry.name),
          { recursive: true },
        );
    }
    if (receipt.runtime) {
      try {
        receipt.fixtureProof = fixtureProof(
          receipt.runtime,
          receipt.runtimeKind,
        );
        if (
          JSON.stringify(receipt.fixtureProof.compiledFiles) !==
          JSON.stringify(receipt.initialFixtureProof.compiledFiles)
        )
          throw Error("FIXTURE_COMPILED_OUTPUT_CHANGED_DURING_RUN");
        if (receipt.runtimeKind === "published") {
          if (
            JSON.stringify(receipt.fixtureProof.browserEnvironment) !==
            JSON.stringify(receipt.initialFixtureProof.browserEnvironment)
          )
            throw Error("FIXTURE_BROWSER_ENV_CHANGED_DURING_RUN");
          const webEnvBytes = fs.readFileSync(
            path.join(receipt.runtime, "web-env/.env.local"),
          );
          assertPublishedWebEnvBytes(webEnvBytes);
          fs.writeFileSync(
            path.join(bundle, "fixture-web-env.env"),
            webEnvBytes,
          );
        }
        fs.mkdirSync(path.join(bundle, "fixture-build"));
        for (const file of Object.keys(receipt.fixtureProof.compiledFiles))
          fs.copyFileSync(
            path.join(receipt.runtime, file),
            path.join(bundle, "fixture-build", path.basename(file)),
          );
        fs.writeFileSync(
          path.join(bundle, "fixture-proof.json"),
          JSON.stringify(receipt.fixtureProof, null, 2),
        );
        for (const file of [
          "backend-input-manifest.json",
          "app-input-manifest.json",
        ])
          fs.copyFileSync(
            path.join(receipt.runtime, file),
            path.join(bundle, `fixture-${file}`),
          );
      } catch (e) {
        receipt.status = "FAILED";
        receipt.fixtureError = e.message;
      }
    }
    receipt.evidenceHashes = {};
    for (const [key, file] of [
      ["discovery", "discovery.json"],
      ["results", "results.json"],
    ])
      if (fs.existsSync(path.join(bundle, file)))
        receipt.evidenceHashes[key] = hash(
          fs.readFileSync(path.join(bundle, file)),
        );
    fs.writeFileSync(destination, JSON.stringify(receipt, null, 2) + "\n");
  }
  if (receipt.status !== "PASSED") throw Error("LANE_FAILED_OR_UNVERIFIED");
  return receipt;
}
async function main() {
  const opts = options(process.argv.slice(2));
  for (const browser of opts.browsers) {
    const r = await runOne(opts.name, browser, opts);
    if (r.status === "FAILED") throw Error("LANE_FAILED");
    console.log(
      JSON.stringify({
        lane: opts.name,
        browser,
        status: r.status,
        allocation: r.allocation,
      }),
    );
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { options, portsFor, runOne };
