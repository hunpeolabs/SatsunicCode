// Serial fresh demo fixtures; never restart shared emulators or reuse seeded data.
const { spawn, execFile } = require("node:child_process"),
  { promisify } = require("node:util"),
  fs = require("node:fs"),
  path = require("node:path"),
  net = require("node:net");
const run = promisify(execFile),
  repo = path.resolve(__dirname, "../.."),
  node = path.join(repo, "node_modules/node/bin/node"),
  harness = path.join(__dirname, "dsa-editorial-sdk-runtime.cjs");
const engines = process.argv.slice(2);
if (
  !engines.length ||
  engines.some((x) => !["chromium", "firefox", "webkit"].includes(x))
)
  throw Error("Explicit known engine required");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function freePort(port) {
  await new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(port, "127.0.0.1", () => s.close(resolve));
  });
}
async function main() {
  for (const browser of engines) {
    for (let port = 28711; port <= 28718; port++) await freePort(port);
    const prepared = await run(node, [harness, "prepare"], {
      cwd: repo,
      maxBuffer: 16 * 1024 * 1024,
    });
    const runtime = prepared.stdout.trim().split("\n").at(-1);
    if (!runtime.startsWith("/private/tmp/feedcode-editorial-sdk-"))
      throw Error("OWNED_RUNTIME_REQUIRED");
    const log = fs.openSync(path.join(runtime, "matrix-emulator.log"), "a"),
      child = spawn(node, [harness, "start", runtime], {
        cwd: repo,
        stdio: ["ignore", log, log],
      });
    const ended = new Promise((resolve) => child.once("exit", resolve));
    console.log(
      `${browser}: owned runtime ${runtime}, launcher PID ${child.pid}`,
    );
    try {
      let ready = false;
      for (let i = 0; i < 90; i++) {
        if (child.exitCode !== null)
          throw Error("EMULATOR_EXITED_BEFORE_READY");
        try {
          const r = await fetch(
            "http://127.0.0.1:28712/demo-editorial-ui/us-central1/getStudioContent",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ data: { id: "owned-readiness-only" } }),
              signal: AbortSignal.timeout(1000),
            },
          );
          if (r.status === 401) {
            ready = true;
            break;
          }
        } catch {}
        await delay(500);
      }
      if (!ready) throw Error("EMULATOR_NOT_READY");
      await run(node, [harness, "seed", runtime], {
        cwd: repo,
        maxBuffer: 16 * 1024 * 1024,
      });
      const env = {
        ...process.env,
        DSA_EDITORIAL_BROWSER: browser,
        DSA_EDITORIAL_SDK_RUN: "1",
        DSA_EDITORIAL_SDK_RUNTIME: runtime,
      };
      await run(
        node,
        [
          path.join(repo, "node_modules/@playwright/test/cli.js"),
          "test",
          "--config=/private/tmp/feedcode-editorial-sdk.config.cjs",
        ],
        { cwd: repo, env, maxBuffer: 16 * 1024 * 1024 },
      );
      console.log(`${browser}: browser matrix PASSED`);
    } finally {
      child.kill("SIGINT");
      await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error("OWNED_RUNTIME_SHUTDOWN_TIMEOUT")),
          30000,
        );
        ended.then(() => {
          clearTimeout(timer);
          resolve();
        });
      });
      fs.closeSync(log);
      for (let port = 28711; port <= 28718; port++) await freePort(port);
      console.log(`${browser}: owned ports released; fixture preserved`);
    }
  }
}
main().catch((e) => {
  console.error(
    (e.stdout?.slice(-7000) ?? "") + (e.stderr?.slice(-2000) ?? e.message),
  );
  process.exitCode = 1;
});
