// Test-only allocations. No cloud identities or arbitrary existing directories.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const net = require("node:net");
const { spawn } = require("node:child_process");
const repo = fs.realpathSync(path.resolve(__dirname, "../../.."));
const kinds = Object.freeze({
  published: "demo-dsa-ui-sdk",
  editorial: "demo-editorial-ui",
  lane: "demo-ci-e2e",
});
const prefixes = Object.freeze({
  published: "feedcode-dsa-sdk-",
  editorial: "feedcode-editorial-sdk-",
  lane: "feedcode-ci-e2e-",
});
function createAllocation(kind) {
  if (!Object.hasOwn(kinds, kind)) throw Error("UNKNOWN_ALLOCATION_KIND");
  const dir = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), prefixes[kind]),
  );
  fs.writeFileSync(
    path.join(dir, ".owned-e2e.json"),
    JSON.stringify({
      format: "feedcode-owned-e2e-v1",
      kind,
      project: kinds[kind],
      repo,
      nonce: crypto.randomUUID(),
    }),
    { mode: 0o600, flag: "wx" },
  );
  return dir;
}
function assertAllocation(dir, kind) {
  if (
    !Object.hasOwn(kinds, kind) ||
    typeof dir !== "string" ||
    !path.isAbsolute(dir)
  )
    throw Error("OWNED_ALLOCATION_REQUIRED");
  const parent = fs.realpathSync(os.tmpdir());
  if (
    path.dirname(dir) !== parent ||
    !path.basename(dir).startsWith(prefixes[kind]) ||
    fs.lstatSync(dir).isSymbolicLink() ||
    fs.realpathSync(dir) !== dir
  )
    throw Error("OWNED_ALLOCATION_REQUIRED");
  const file = path.join(dir, ".owned-e2e.json");
  if (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink())
    throw Error("OWNED_MARKER_REQUIRED");
  if (fs.statSync(file).size > 4096) throw Error("OWNED_MARKER_LIMIT");
  const marker = JSON.parse(fs.readFileSync(file, "utf8"));
  if (
    marker.format !== "feedcode-owned-e2e-v1" ||
    marker.kind !== kind ||
    marker.project !== kinds[kind] ||
    marker.repo !== repo ||
    !/^[-a-f0-9]{36}$/.test(marker.nonce)
  )
    throw Error("OWNED_MARKER_MISMATCH");
  return dir;
}
async function freePorts(ports) {
  for (const port of ports) {
    if (!Number.isInteger(port) || port < 1024 || port > 65535)
      throw Error("INVALID_OWNED_PORT");
    await new Promise((resolve, reject) => {
      const s = net.createServer();
      s.once("error", reject);
      s.listen(port, "127.0.0.1", () => s.close(resolve));
    });
  }
}
const PROCESS_TIMEOUT_MS = 600000;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function launch(
  command,
  args,
  { env = process.env, cwd = repo, log, timeoutMs = PROCESS_TIMEOUT_MS } = {},
) {
  if (process.platform === "win32") throw Error("POSIX_PROCESS_GROUP_REQUIRED");
  const fd = fs.openSync(log, "a");
  let child;
  try {
    child = spawn(
      process.execPath,
      [path.join(__dirname, "process-owner.cjs"), command, ...args],
      { cwd, env, detached: true, stdio: ["ignore", fd, fd, "ipc"] },
    );
  } finally {
    fs.closeSync(fd);
  }
  let ownerInitialized = false,
    markOwnerReady;
  const ownerReady = new Promise((resolve) => {
    markOwnerReady = resolve;
  });
  let finished = false,
    exited = false,
    stopping = false,
    stopPromise;
  const gone = new Promise((resolve) =>
    child.once("exit", () => {
      exited = true;
      resolve();
    }),
  );
  const done = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.on("message", (m) => {
      if (m.type === "owner-ready") {
        ownerInitialized = true;
        markOwnerReady();
      } else if (m.type === "target-exit") {
        finished = true;
        resolve({ code: m.code, signal: m.signal });
      } else if (m.type === "target-error") {
        finished = true;
        reject(Error("OWNED_TARGET_START_FAILED"));
      }
    });
    child.once("exit", () => {
      if (!finished)
        reject(
          Error(
            stopping ? "OWNED_PROCESS_STOPPED" : "OWNED_PROCESS_OWNER_LOST",
          ),
        );
    });
  });
  done.catch(() => {});
  function signal(sig) {
    // A live stable group leader is the ownership witness. Never signal a
    // historical PID after losing that witness, even if the numeric PGID exists.
    if (
      exited ||
      child.exitCode !== null ||
      child.signalCode !== null ||
      !child.pid
    )
      throw Error("OWNED_PROCESS_OWNER_LOST");
    try {
      process.kill(-child.pid, sig);
    } catch (e) {
      if (e.code !== "ESRCH") throw e;
    }
  }
  async function stop() {
    if (stopPromise) return stopPromise;
    stopPromise = (async () => {
      stopping = true;
      let initializationTimer;
      try {
        await Promise.race([
          ownerReady,
          gone,
          new Promise((resolve) => {
            initializationTimer = setTimeout(resolve, 1000);
          }),
        ]);
      } finally {
        clearTimeout(initializationTimer);
      }
      if (!ownerInitialized) {
        signal("SIGKILL");
        await gone;
        return;
      }
      signal("SIGTERM");
      // Let CLI targets finish their own detached emulator shutdown first.
      let gracefulTimer;
      try {
        await Promise.race([
          done.catch(() => {}),
          new Promise((resolve) => {
            gracefulTimer = setTimeout(resolve, 5000);
          }),
        ]);
      } finally {
        clearTimeout(gracefulTimer);
      }

      signal("SIGKILL");
      let timer;
      try {
        await Promise.race([
          gone,
          new Promise((_, reject) => {
            timer = setTimeout(
              () => reject(Error("OWNED_PROCESS_CLEANUP_TIMEOUT")),
              3000,
            );
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    })();
    return stopPromise;
  }
  async function wait() {
    let timer;
    try {
      return await Promise.race([
        done,
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(Error("OWNED_PROCESS_DEADLINE")),
            timeoutMs,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    pid: child.pid,
    done,
    wait,
    stop,
    get finished() {
      return finished;
    },
  };
}
async function cleanupOwned(processes, ports) {
  const errors = [];
  // Every group is attempted even when one owner is lost or cleanup fails.
  for (const p of [...processes].reverse())
    try {
      await p.stop();
    } catch (e) {
      errors.push(e.message);
    }
  const deadline = Date.now() + 5000;
  while (true) {
    try {
      await freePorts(ports);
      break;
    } catch (e) {
      if (Date.now() >= deadline) {
        errors.push(e.message);
        break;
      }
      await delay(100);
    }
  }
  if (errors.length) throw Error("OWNED_CLEANUP_FAILED:" + errors.join("|"));
}
async function ready(check, { process: proc, timeoutMs = 90000 } = {}) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (proc?.finished) throw Error("OWNED_PROCESS_EXITED_BEFORE_READY");
    try {
      if (await check()) return;
    } catch {}
    await delay(300);
  }
  throw Error("OWNED_RUNTIME_NOT_READY");
}
function artifactDirectory(fallback) {
  if (!process.env.FEEDCODE_E2E_ALLOCATION) return fallback;
  const dir = path.join(
    assertAllocation(process.env.FEEDCODE_E2E_ALLOCATION, "lane"),
    "artifacts",
  );
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
function artifactFile(fallback) {
  return path.join(
    artifactDirectory(path.dirname(fallback)),
    path.basename(fallback),
  );
}
module.exports = {
  PROCESS_TIMEOUT_MS,
  repo,
  artifactDirectory,
  artifactFile,
  createAllocation,
  assertAllocation,
  freePorts,
  launch,
  cleanupOwned,
  ready,
  delay,
};
