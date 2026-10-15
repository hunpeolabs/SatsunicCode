// Local-only real-handler SDK acceptance. Never deploy, use ADC, or seed production.
const fs = require("node:fs"),
  path = require("node:path"),
  { createHash } = require("node:crypto"),
  { spawn } = require("node:child_process");
const repo = path.resolve(__dirname, "../.."),
  node = path.join(repo, "node_modules/node/bin/node");
const project = "demo-editorial-ui",
  sha = (x) => createHash("sha256").update(x).digest("hex");
const command = process.argv[2],
  allocation = process.argv[3];
async function main() {
  if (command === "prepare") {
    const dir = fs.mkdtempSync("/private/tmp/feedcode-editorial-sdk-"),
      fn = path.join(dir, "functions");
    fs.mkdirSync(fn);
    fs.symlinkSync(
      path.join(repo, "node_modules"),
      path.join(fn, "node_modules"),
      "dir",
    );
    const entry = path.join(dir, "entry.ts");
    fs.writeFileSync(
      entry,
      `export {getStudioSession,listStudioContent,getStudioContent,changeStudioContent,getStudioOverview} from ${JSON.stringify(path.join(repo, "functions/src/studio.ts"))};\nexport {getStudioCapabilities} from ${JSON.stringify(path.join(repo, "functions/src/studio-capabilities.ts"))};\nexport {getPublishedDsaV1} from ${JSON.stringify(path.join(repo, "functions/src/dsa-callables.ts"))};`,
    );
    const hashes = {};
    const { build } = await import("vite");
    await build({
      root: repo,
      configFile: false,
      logLevel: "warn",
      plugins: [
        {
          name: "capture-editorial-inputs",
          enforce: "pre",
          load(id) {
            const f = id.split("?")[0];
            if (
              f.startsWith(repo + "/") &&
              !f.includes("/node_modules/") &&
              fs.existsSync(f) &&
              fs.statSync(f).isFile()
            )
              hashes[path.relative(repo, f)] = sha(fs.readFileSync(f));
            return null;
          },
        },
      ],
      build: {
        outDir: fn,
        emptyOutDir: false,
        minify: false,
        target: "node22",
        lib: { entry, formats: ["cjs"], fileName: () => "handlers.cjs" },
        rolldownOptions: {
          external: (id) => !id.startsWith(".") && !id.startsWith("/"),
        },
      },
    });
    for (const [f, h] of Object.entries(hashes)) {
      if (sha(fs.readFileSync(path.join(repo, f))) !== h)
        throw Error("BACKEND_CHANGED_DURING_BUILD");
      const to = path.join(dir, "backend-source-snapshot", f);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(path.join(repo, f), to);
    }
    fs.writeFileSync(
      path.join(dir, "backend-input-manifest.json"),
      JSON.stringify(
        {
          scope: "REAL_ONCALL_EXPORTS_LOCAL_DEMO_ONLY",
          sourceHashes: hashes,
          compiledSha256: sha(fs.readFileSync(path.join(fn, "handlers.cjs"))),
        },
        null,
        2,
      ),
    );
    const snapshot = path.join(dir, "app-source-snapshot");
    for (const part of [
      "apps/web/src",
      "apps/web/public",
      "apps/web/index.html",
      "packages/domain/src",
      "packages/contracts/src",
      "content/original",
      "content/reference",
    ]) {
      const to = path.join(snapshot, part);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.cpSync(path.join(repo, part), to, { recursive: true });
    }
    fs.symlinkSync(
      path.join(repo, "node_modules"),
      path.join(snapshot, "node_modules"),
      "dir",
    );
    const appHashes = {};
    function walk(d) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) walk(f);
        else if (e.isFile())
          appHashes[path.relative(snapshot, f)] = sha(fs.readFileSync(f));
      }
    }
    walk(snapshot);
    for (const [f, h] of Object.entries(appHashes))
      if (sha(fs.readFileSync(path.join(repo, f))) !== h)
        throw Error("APP_CHANGED_DURING_COPY");
    fs.writeFileSync(
      path.join(dir, "app-input-manifest.json"),
      JSON.stringify(
        {
          sourceHashes: appHashes,
          composition: "TEST_ONLY_PINS_AFTER_SEED_RECORDED_SEPARATELY",
        },
        null,
        2,
      ),
    );
    fs.copyFileSync(
      path.join(repo, "firestore.rules"),
      path.join(dir, "firestore.rules"),
    );
    fs.writeFileSync(
      path.join(dir, "firebase.json"),
      JSON.stringify({
        functions: { source: "functions" },
        firestore: { rules: "firestore.rules" },
        emulators: {
          auth: { host: "127.0.0.1", port: 28711 },
          functions: { host: "127.0.0.1", port: 28712 },
          firestore: { host: "127.0.0.1", port: 28713, websocketPort: 28717 },
          ui: { enabled: false },
          hub: { host: "127.0.0.1", port: 28715 },
          logging: { host: "127.0.0.1", port: 28716 },
          singleProjectMode: true,
        },
      }),
    );
    fs.writeFileSync(
      path.join(fn, "package.json"),
      JSON.stringify({
        name: "never-deploy-editorial-acceptance",
        private: true,
        main: "index.cjs",
        engines: { node: "22" },
        dependencies: {
          "firebase-admin": require(
            path.join(repo, "node_modules/firebase-admin/package.json"),
          ).version,
          "firebase-functions": require(
            path.join(repo, "node_modules/firebase-functions/package.json"),
          ).version,
        },
      }),
    );
    fs.writeFileSync(
      path.join(fn, "index.cjs"),
      `if(process.env.FUNCTIONS_EMULATOR!=='true'||process.env.GCLOUD_PROJECT!==${JSON.stringify(project)}||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:28713')throw Error('OWNED_DEMO_ONLY');process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:28711';const{initializeApp,applicationDefault}=require('firebase-admin/app');const localCredential=applicationDefault();localCredential.getAccessToken=async()=>{throw Error('REAL_ADC_DISABLED_IN_FIXTURE')};localCredential.getProjectId=async()=>${JSON.stringify(project)};localCredential.isComputeEngineCredential=async()=>false;initializeApp({projectId:${JSON.stringify(project)},credential:localCredential});Object.assign(exports,require('./handlers.cjs'));`,
    );
    console.log(dir);
    return;
  }
  if (
    !allocation ||
    !/^\/private\/tmp\/feedcode-editorial-sdk-[A-Za-z0-9_-]+$/.test(
      allocation,
    ) ||
    fs.realpathSync(allocation) !== allocation
  )
    throw Error("OWNED_ALLOCATION_REQUIRED");
  if (command === "start") {
    const child = spawn(
      node,
      [
        path.join(repo, "node_modules/firebase-tools/lib/bin/firebase.js"),
        "emulators:start",
        "--only",
        "auth,functions,firestore",
        "--project",
        project,
        "--config",
        path.join(allocation, "firebase.json"),
      ],
      {
        cwd: allocation,
        stdio: "inherit",
        env: {
          ...process.env,
          PATH: path.dirname(node) + path.delimiter + process.env.PATH,
          GOOGLE_APPLICATION_CREDENTIALS: "/dev/null",
        },
      },
    );
    for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
    child.on("exit", (c) => {
      process.exitCode = c ?? 1;
    });
    return;
  }
  if (command === "seed") {
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:28713";
    process.env.GOOGLE_APPLICATION_CREDENTIALS = "/dev/null";
    const { Firestore } = require("@google-cloud/firestore"),
      db = new Firestore({
        projectId: project,
        host: "127.0.0.1:28713",
        ssl: false,
      });
    try {
      if ((await db.collection("studioContent").limit(1).get()).size)
        throw Error("NEVER_RESEED_EXISTING_RUNTIME");
      const users = [];
      for (const [name, roles] of [
        ["author", ["editor"]],
        ["reviewer", ["reviewer", "publisher"]],
        ["foreign", ["editor"]],
      ]) {
        const email = `editorial-${name}@example.test`;
        const response = await fetch(
          "http://127.0.0.1:28711/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-only",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              email,
              password: "local-editorial-test-123",
              returnSecureToken: true,
            }),
          },
        );
        const body = await response.json();
        if (!response.ok || !body.localId) throw Error("DEMO_AUTH_SEED_FAILED");
        await db.doc(`studioAccess/${body.localId}`).create({
          active: true,
          roles,
          tracks: ["dsa"],
          expiresAtMs: Date.now() + 3600000,
        });
        users.push({ name, email, uidSha256: sha(body.localId) });
      }
      const m = JSON.parse(
        fs.readFileSync(
          path.join(
            repo,
            "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
          ),
        ),
      );
      m.actorMapping[0].uidSha256 = users[0].uidSha256;
      m.actorMapping[1].uidSha256 = users[1].uidSha256;
      const manifestBytes = JSON.stringify(m, null, 2) + "\n",
        manifestHash = sha(manifestBytes);
      fs.writeFileSync(
        path.join(allocation, "synthetic-manifest.json"),
        manifestBytes,
      );
      const packet = JSON.parse(
        fs.readFileSync(
          path.join(
            repo,
            "docs/evidence/first-production-release/editorial-operator-preflight.json",
          ),
        ),
      );
      packet.project = project;
      packet.actors = m.actorMapping.map((a) => ({
        role: a.role,
        uidSha256: a.uidSha256,
      }));
      const original = packet.manifests[2].sha256;
      packet.manifests[2].sha256 = manifestHash;
      for (const c of packet.coverage)
        if (c.manifest === original) c.manifest = manifestHash;
      const packetBytes = JSON.stringify(packet, null, 2) + "\n";
      fs.writeFileSync(
        path.join(allocation, "synthetic-preflight.json"),
        packetBytes,
      );
      const src = path.join(
        allocation,
        "app-source-snapshot/apps/web/src/studio",
      );
      const manifestFile = path.join(src, "dsa-publishing-manifest.ts");
      fs.writeFileSync(
        manifestFile,
        fs.readFileSync(manifestFile, "utf8").replace(original, manifestHash),
      );
      fs.writeFileSync(
        path.join(src, "dsa-publishing-preflight-pins.ts"),
        `// TEST COMPOSITION ONLY; NEVER PRODUCTION\nexport const EDITORIAL_PREFLIGHT_SHA256:readonly string[]=Object.freeze([${JSON.stringify(sha(packetBytes))}]);\n`,
      );
      fs.mkdirSync(path.join(allocation, "web-env"));
      fs.writeFileSync(
        path.join(allocation, "web-env/.env.local"),
        `VITE_USE_EMULATORS=true\nVITE_FIREBASE_EMULATOR_PROJECT_ID=${project}\nVITE_FIREBASE_AUTH_EMULATOR_PORT=28711\nVITE_FIREBASE_FUNCTIONS_EMULATOR_PORT=28712\nVITE_FIREBASE_FIRESTORE_EMULATOR_PORT=28713\nVITE_FIREBASE_STORAGE_EMULATOR_PORT=28718\n`,
      );
      fs.writeFileSync(
        path.join(allocation, "synthetic-composition.json"),
        JSON.stringify(
          {
            scope: "DEMO_ACTORS_AND_TEST_PINS_ONLY_NOT_PRODUCTION_PROOF",
            users,
            manifestHash,
            packetHash: sha(packetBytes),
            modifiedSourceHashes: Object.fromEntries(
              [
                "dsa-publishing-manifest.ts",
                "dsa-publishing-preflight-pins.ts",
              ].map((f) => [f, sha(fs.readFileSync(path.join(src, f)))]),
            ),
          },
          null,
          2,
        ),
      );
      console.log(
        "Fresh demo roles seeded; no content or published pairs seeded",
      );
    } finally {
      await db.terminate();
    }
    return;
  }
  throw Error("Use prepare/start/seed");
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
