"use strict";
// Private Linux-only passive sampler. Never reads argv, environ, fd targets or bodies.
const fs = require("node:fs");
const { captureHostAnchor, validHostClock } = require("./host-clock.cjs");
const path = require("node:path");
const { performance } = require("node:perf_hooks");
const {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} = require("node:worker_threads");
const { execFileSync } = require("node:child_process");
const LIMITS = Object.freeze({
  hostPids: 4096,
  descendants: 128,
  identities: 512,
  rows: 900,
  logBytes: 8388608,
  logChunk: 65536,
  events: 2048,
});
const STAGES = [
  "START_REQUEST_FAILED",
  "HANDLER_BEGIN",
  "WORKER_READY_DEADLINE",
  "WORKER_ADDED_LOG",
  "WORKER_IDLE_LOG",
  "WORKER_BUSY_LOG",
  "WORKER_FINISHED_LOG",
  "WORKER_EXITED_LOG",
];
const OPS = [
  "getLearnerDashboard",
  "getLearningProgress",
  "getStudioCommunityCase",
  "listStudioAudit",
];
const REASONS = [
  "SCAN_FAILED",
  "SCAN_DEADLINE",
  "ROOT_IDENTITY_LOST",
  "HOST_PID_CAP",
  "DESCENDANT_CAP",
  "IDENTITY_CAP",
  "ROW_CAP",
  "LOG_LIMIT",
  "LOG_CHANGED",
  "LOG_LINE_LIMIT",
  "EVENT_CAP",
  "WORKER_ERROR",
  "CLEANUP_FAILED",
  "NO_SAMPLE",
  "LOG_UNAVAILABLE",
];
const int = (n) => Number.isSafeInteger(n) && n >= 0;
const num = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0;
const exact = (v, keys) =>
  v &&
  !Array.isArray(v) &&
  Object.keys(v).sort().join() === [...keys].sort().join();
function parseStat(text) {
  if (typeof text !== "string" || text.length > 4096)
    throw Error("SCAN_FAILED");
  const match = /^(\d+) \((.*)\) ([A-Za-z]) (.*)$/s.exec(text.trim());
  if (!match) throw Error("SCAN_FAILED");
  const fields = match[4].split(/\s+/),
    pid = Number(match[1]);
  // fields start at Linux proc stat field 4 (ppid); CPU 14/15, start 22, RSS 24.
  const v = {
    pid,
    ppid: Number(fields[0]),
    pgid: Number(fields[1]),
    startTicks: Number(fields[18]),
    cpuTicks: Number(fields[10]) + Number(fields[11]),
    rssPages: Number(fields[20]),
    kind:
      match[2] === "node"
        ? "NODE_NAME"
        : match[2] === "java"
          ? "JAVA_NAME"
          : "OTHER_NAME",
  };
  if (
    !pid ||
    !v.startTicks ||
    !Object.entries(v)
      .filter(([k]) => k !== "kind")
      .every(([, n]) => int(n))
  )
    throw Error("SCAN_FAILED");
  return v;
}
const identity = (p) => `${p.pid}:${p.startTicks}`;
function selectDescendants(all, root) {
  const map = new Map(all.map((p) => [p.pid, p]));
  if (map.size !== all.length) throw Error("SCAN_FAILED");
  const current = map.get(root.pid);
  if (
    !current ||
    current.startTicks !== root.startTicks ||
    current.pgid !== root.pid
  )
    throw Error("ROOT_IDENTITY_LOST");
  const owned = new Set([root.pid]);
  for (let i = 0; i < all.length; i++) {
    let changed = false;
    for (const p of all)
      if (!owned.has(p.pid) && owned.has(p.ppid)) {
        if (p.startTicks < map.get(p.ppid).startTicks)
          throw Error("SCAN_FAILED");
        owned.add(p.pid);
        changed = true;
      }
    if (!changed) break;
  }
  const result = all.filter((p) => p.pid !== root.pid && owned.has(p.pid));
  if (result.length > LIMITS.descendants) throw Error("DESCENDANT_CAP");
  return result;
}
function createAccumulator(root, units) {
  const seen = new Map(),
    previous = new Map(),
    rows = [],
    identities = [];
  function add(all, elapsedMs) {
    const selected = selectDescendants(all, root),
      current = new Map();
    let delta = 0,
      firstSeen = 0,
      rss = 0,
      nodeCount = 0,
      javaCount = 0;
    for (const p of selected) {
      const key = identity(p);
      if (!seen.has(key)) {
        if (seen.size >= LIMITS.identities) throw Error("IDENTITY_CAP");
        const ordinal = seen.size + 1;
        seen.set(key, ordinal);
        identities.push({
          ordinal,
          pid: p.pid,
          startTicks: p.startTicks,
          firstObservedMs: elapsedMs,
          kind: p.kind,
        });
      }
      const prior = previous.get(key);
      if (prior === undefined) firstSeen++;
      else {
        if (p.cpuTicks < prior) throw Error("SCAN_FAILED");
        delta += p.cpuTicks - prior;
      }
      current.set(key, p.cpuTicks);
      rss += p.rssPages * units.pageBytes;
      nodeCount += Number(p.kind === "NODE_NAME");
      javaCount += Number(p.kind === "JAVA_NAME");
    }
    const disappeared = [...previous.keys()].filter(
      (k) => !current.has(k),
    ).length;
    const row = {
      elapsedMs,
      count: selected.length,
      nodeNameCount: nodeCount,
      javaNameCount: javaCount,
      rssBytes: rss,
      cpuDeltaTicksObserved: delta,
      firstSeenCount: firstSeen,
      disappearedCount: disappeared,
    };
    if (!Object.values(row).every(num)) throw Error("SCAN_FAILED");
    if (rows.length >= LIMITS.rows) throw Error("ROW_CAP");
    rows.push(row);
    previous.clear();
    for (const [k, v] of current) previous.set(k, v);
  }
  return { add, rows, identities };
}
function classifyLine(line) {
  // Pinned logger appends structured metadata after the fixed message. Drop it without parsing.
  line = line.split(" {", 1)[0];
  // Exact fixed markers only. No raw line, paths, errors, worker UUID or payload retained.
  for (const op of OPS) {
    if (line.endsWith(`[worker-pool] addWorker(us-central1-${op})`))
      return { op, stage: "WORKER_ADDED_LOG" };
    const state = new RegExp(
      "\\[worker-us-central1-" +
        op +
        "-[a-f0-9-]{36}\\] (IDLE|BUSY|FINISHED|exited)$",
    ).exec(line);
    if (state)
      return {
        op,
        stage: {
          IDLE: "WORKER_IDLE_LOG",
          BUSY: "WORKER_BUSY_LOG",
          FINISHED: "WORKER_FINISHED_LOG",
          exited: "WORKER_EXITED_LOG",
        }[state[1]],
      };
    if (
      line.endsWith(`Failed to handle request for function us-central1-${op}`)
    )
      return { op, stage: "START_REQUEST_FAILED" };
    if (line.endsWith(`Beginning execution of "us-central1-${op}"`))
      return { op, stage: "HANDLER_BEGIN" };
  }
  if (
    /Failed to start functions in [^\r\n]+: Failed to load function\.$/.test(
      line,
    )
  )
    return { op: "UNKNOWN_OPERATION", stage: "WORKER_READY_DEADLINE" };
  return null;
}
function validateReport(r) {
  if (
    !exact(r, [
      "format",
      "hostClock",
      "coverage",
      "reasons",
      "root",
      "units",
      "scope",
      "cpuMeaning",
      "identityMeaning",
      "rows",
      "identities",
      "events",
      "cleanup",
    ])
  )
    return false;
  if (!validHostClock(r.hostClock)) return false;
  if (
    r.format !== "owned-emulator-descendants-v1" ||
    !["COLLECTED_DIAGNOSTIC_ONLY", "INCOMPLETE"].includes(r.coverage) ||
    r.scope !== "OBSERVED_PPID_DESCENDANTS_EXCLUDES_ROOT" ||
    r.cpuMeaning !== "SURVIVING_IDENTITIES_DELTA_LOWER_BOUND" ||
    r.identityMeaning !==
      "PID_AND_START_TICKS_SAME_BOOT_NOT_FUNCTION_MAPPING" ||
    !["PASSED", "FAILED"].includes(r.cleanup)
  )
    return false;
  if (
    !Array.isArray(r.reasons) ||
    new Set(r.reasons).size !== r.reasons.length ||
    r.reasons.some((x) => !REASONS.includes(x))
  )
    return false;
  if (
    r.coverage === "COLLECTED_DIAGNOSTIC_ONLY" &&
    (r.reasons.length || r.cleanup !== "PASSED" || !r.root || !r.rows.length)
  )
    return false;
  if (r.coverage === "INCOMPLETE" && !r.reasons.length) return false;
  if (
    r.root !== null &&
    (!exact(r.root, ["pid", "startTicks"]) ||
      !int(r.root.pid) ||
      !r.root.pid ||
      !int(r.root.startTicks) ||
      !r.root.startTicks)
  )
    return false;
  if (
    !exact(r.units, ["pageBytes", "clockTicksPerSecond"]) ||
    ![4096, 8192, 16384, 65536].includes(r.units.pageBytes) ||
    !int(r.units.clockTicksPerSecond) ||
    r.units.clockTicksPerSecond < 1 ||
    r.units.clockTicksPerSecond > 10000
  )
    return false;
  if (
    !Array.isArray(r.rows) ||
    r.rows.length > LIMITS.rows ||
    !Array.isArray(r.identities) ||
    r.identities.length > LIMITS.identities ||
    !Array.isArray(r.events) ||
    r.events.length > LIMITS.events
  )
    return false;
  let last = -1;
  for (const row of r.rows) {
    if (
      !exact(row, [
        "elapsedMs",
        "count",
        "nodeNameCount",
        "javaNameCount",
        "rssBytes",
        "cpuDeltaTicksObserved",
        "firstSeenCount",
        "disappearedCount",
      ]) ||
      !Object.values(row).every(num) ||
      row.elapsedMs < last ||
      row.count > LIMITS.descendants ||
      row.nodeNameCount + row.javaNameCount > row.count
    )
      return false;
    last = row.elapsedMs;
    for (const [k, v] of Object.entries(row))
      if (k !== "elapsedMs" && !int(v)) return false;
  }
  const ids = new Set();
  for (const [index, p] of r.identities.entries()) {
    if (
      !exact(p, ["ordinal", "pid", "startTicks", "firstObservedMs", "kind"]) ||
      p.ordinal !== index + 1 ||
      !int(p.pid) ||
      !p.pid ||
      !int(p.startTicks) ||
      !p.startTicks ||
      !num(p.firstObservedMs) ||
      !["NODE_NAME", "JAVA_NAME", "OTHER_NAME"].includes(p.kind) ||
      ids.has(identity(p))
    )
      return false;
    ids.add(identity(p));
  }
  for (const e of r.events)
    if (
      !exact(e, ["observedMs", "op", "stage"]) ||
      !num(e.observedMs) ||
      ![...OPS, "UNKNOWN_OPERATION"].includes(e.op) ||
      !STAGES.includes(e.stage) ||
      (e.stage === "WORKER_READY_DEADLINE") !== (e.op === "UNKNOWN_OPERATION")
    )
      return false;
  return true;
}
function scanProc(procRoot = "/proc") {
  const dir = fs.opendirSync(procRoot);
  const all = [];
  let count = 0;
  try {
    let entry;
    while ((entry = dir.readSync())) {
      if (!/^\d+$/.test(entry.name)) continue;
      if (++count > LIMITS.hostPids) throw Error("HOST_PID_CAP");
      try {
        const fd = fs.openSync(path.join(procRoot, entry.name, "stat"), "r");
        try {
          const buffer = Buffer.alloc(4097),
            n = fs.readSync(fd, buffer, 0, 4097, 0);
          if (n > 4096) throw Error("SCAN_FAILED");
          const parsed = parseStat(buffer.toString("utf8", 0, n));
          if (parsed.pid !== Number(entry.name)) throw Error("SCAN_FAILED");
          all.push(parsed);
        } finally {
          fs.closeSync(fd);
        }
      } catch (e) {
        if (!["ENOENT", "ESRCH"].includes(e.code)) throw e;
      }
    }
  } finally {
    dir.closeSync();
  }
  return all;
}
function createLogReader(file) {
  let offset = 0,
    tail = "",
    droppingLine = false,
    fileIdentity;
  return () => {
    let stat;
    try {
      stat = fs.lstatSync(file);
    } catch (e) {
      if (e.code === "ENOENT" && !fileIdentity)
        return { events: [], backlog: false, unavailable: true };
      throw e;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error("LOG_CHANGED");
    const id = `${stat.dev}:${stat.ino}`;
    if ((fileIdentity && fileIdentity !== id) || stat.size < offset)
      throw Error("LOG_CHANGED");
    fileIdentity = id;
    if (stat.size > LIMITS.logBytes) throw Error("LOG_LIMIT");
    const fd = fs.openSync(
        file,
        fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW,
      ),
      b = Buffer.alloc(LIMITS.logChunk);
    let n;
    try {
      const opened = fs.fstatSync(fd);
      if (`${opened.dev}:${opened.ino}` !== id) throw Error("LOG_CHANGED");
      n = fs.readSync(fd, b, 0, b.length, offset);
    } finally {
      fs.closeSync(fd);
    }
    offset += n;
    let text = b.toString("utf8", 0, n),
      overflow = false;
    if (droppingLine) {
      const newline = text.indexOf("\n");
      if (newline < 0)
        return {
          events: [],
          backlog: stat.size > offset,
          reason: "LOG_LINE_LIMIT",
        };
      text = text.slice(newline + 1);
      droppingLine = false;
      overflow = true;
    }
    const lines = (tail + text).split("\n");
    tail = lines.pop();
    if (tail.length > 8192) {
      tail = "";
      droppingLine = true;
      overflow = true;
    }
    const safeLines = lines.filter((line) => {
      if (line.length > 8192) {
        overflow = true;
        return false;
      }
      return true;
    });
    return {
      events: safeLines.map(classifyLine).filter(Boolean),
      backlog: stat.size > offset,
      ...(overflow ? { reason: "LOG_LINE_LIMIT" } : {}),
    };
  };
}
// Blocking proc filesystem reads are isolated in a terminable worker thread.
if (!isMainThread && workerData?.type === "owned-emulator-descendants-v1") {
  const log = createLogReader(workerData.log);
  parentPort.on("message", () => {
    try {
      const all = scanProc();
      let logs;
      try {
        logs = log();
      } catch (e) {
        logs = {
          events: [],
          reason: REASONS.includes(e.message) ? e.message : "LOG_UNAVAILABLE",
        };
      }
      parentPort.postMessage({ all, logs });
    } catch (e) {
      parentPort.postMessage({
        reason: REASONS.includes(e.message) ? e.message : "SCAN_FAILED",
      });
    }
  });
}
function attachDescendants({ owner, log, output }, deps = {}) {
  if (
    !owner ||
    !Number.isSafeInteger(owner.pid) ||
    owner.pid < 1 ||
    typeof owner.stop !== "function" ||
    typeof log !== "string" ||
    !path.isAbsolute(log) ||
    typeof output !== "string" ||
    !path.isAbsolute(output)
  )
    throw Error("OWNED_EMULATOR_REQUIRED");
  if (!deps.makeWorker && process.platform !== "linux")
    throw Error("LINUX_PROC_REQUIRED");
  const units = deps.units || {
    pageBytes: Number(
      execFileSync("getconf", ["PAGESIZE"], {
        encoding: "utf8",
        timeout: 1000,
        maxBuffer: 128,
      }),
    ),
    clockTicksPerSecond: Number(
      execFileSync("getconf", ["CLK_TCK"], {
        encoding: "utf8",
        timeout: 1000,
        maxBuffer: 128,
      }),
    ),
  };
  if (
    ![4096, 8192, 16384, 65536].includes(units.pageBytes) ||
    !int(units.clockTicksPerSecond) ||
    units.clockTicksPerSecond < 1 ||
    units.clockTicksPerSecond > 10000
  )
    throw Error("INVALID_PROC_UNITS");
  const now = deps.now || (() => performance.now()),
    { start, hostClock } = captureHostAnchor(now),
    reasons = new Set(),
    events = [];
  let root = null,
    acc = null,
    pending = false,
    closed = false,
    finalized = false,
    deadline,
    timer,
    stopping,
    settleSample;
  let currentSample = Promise.resolve();
  const worker = deps.makeWorker
    ? deps.makeWorker()
    : new Worker(__filename, {
        workerData: { type: "owned-emulator-descendants-v1", log },
      });
  function reason(code) {
    reasons.add(code);
  }
  function sample(final = false) {
    if ((closed && !final) || pending) return;
    pending = true;
    currentSample = new Promise((resolve) => {
      settleSample = resolve;
    });
    deadline = setTimeout(() => {
      reason("SCAN_DEADLINE");
      settleSample();
      void stop();
    }, 500);
    try {
      worker.postMessage("sample");
    } catch {
      clearTimeout(deadline);
      pending = false;
      settleSample();
      reason("WORKER_ERROR");
      void stop();
    }
  }
  worker.on("error", () => {
    reason("WORKER_ERROR");
    settleSample?.();
    void stop();
  });
  worker.on("exit", () => {
    if (!closed) {
      reason("WORKER_ERROR");
      settleSample?.();
      void stop();
    }
  });
  worker.on("message", (value) => {
    if (finalized || !pending) return;
    clearTimeout(deadline);
    pending = false;
    try {
      if (value.reason) {
        reason(REASONS.includes(value.reason) ? value.reason : "SCAN_FAILED");
        return;
      }
      const elapsed = now() - start;
      if (!root) {
        const p = value.all.find((p) => p.pid === owner.pid);
        if (
          !p ||
          p.pgid !== owner.pid ||
          p.ppid !== (deps.parentPid || process.pid)
        )
          throw Error("ROOT_IDENTITY_LOST");
        root = { pid: p.pid, startTicks: p.startTicks };
        acc = createAccumulator(root, units);
      }
      acc.add(value.all, elapsed);
      if (value.logs.reason) reason(value.logs.reason);
      for (const e of value.logs.events) {
        if (events.length >= LIMITS.events) {
          reason("EVENT_CAP");
          break;
        }
        events.push({ observedMs: elapsed, ...e });
      }
      // Chunk bound limits work per sample; unread tail is explicit at disposal.
      worker.backlog = !!value.logs.backlog;
      worker.logUnavailable = !!value.logs.unavailable;
    } catch (e) {
      reason(REASONS.includes(e.message) ? e.message : "SCAN_FAILED");
    } finally {
      settleSample();
    }
  });
  function stop() {
    if (stopping) return stopping;
    closed = true;
    clearInterval(timer);
    stopping = (async () => {
      await currentSample;
      if (!reasons.has("SCAN_DEADLINE") && !reasons.has("WORKER_ERROR")) {
        sample(true);
        await currentSample;
      }
      finalized = true;
      clearTimeout(deadline);
      let cleanup = "PASSED",
        endTimer;
      try {
        await Promise.race([
          worker.terminate(),
          new Promise((_, reject) => {
            endTimer = setTimeout(() => reject(Error("CLEANUP_FAILED")), 1000);
          }),
        ]);
      } catch {
        cleanup = "FAILED";
        reason("CLEANUP_FAILED");
      } finally {
        clearTimeout(endTimer);
      }
      if (!acc?.rows.length) reason("NO_SAMPLE");
      if (pending) reason("SCAN_DEADLINE");
      if (worker.backlog) reason("LOG_LIMIT");
      if (worker.logUnavailable) reason("LOG_UNAVAILABLE");
      const report = {
        format: "owned-emulator-descendants-v1",
        hostClock,
        coverage: reasons.size ? "INCOMPLETE" : "COLLECTED_DIAGNOSTIC_ONLY",
        reasons: [...reasons],
        root,
        units,
        scope: "OBSERVED_PPID_DESCENDANTS_EXCLUDES_ROOT",
        cpuMeaning: "SURVIVING_IDENTITIES_DELTA_LOWER_BOUND",
        identityMeaning: "PID_AND_START_TICKS_SAME_BOOT_NOT_FUNCTION_MAPPING",
        rows: acc?.rows || [],
        identities: acc?.identities || [],
        events,
        cleanup,
      };
      if (!validateReport(report)) throw Error("DESCENDANT_SCHEMA_REJECTED");
      try {
        fs.writeFileSync(output, JSON.stringify(report) + "\n", {
          flag: "wx",
          mode: 0o600,
        });
      } catch {
        throw Error("DESCENDANT_RECEIPT_WRITE_FAILED");
      }
      return report;
    })();
    stopping.catch(() => {});
    return stopping;
  }
  timer = setInterval(sample, 1000);
  sample();
  return { stop };
}
module.exports = {
  parseStat,
  selectDescendants,
  createAccumulator,
  classifyLine,
  validateReport,
  scanProc,
  createLogReader,
  attachDescendants,
  LIMITS,
};
