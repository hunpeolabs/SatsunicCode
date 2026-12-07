// Local compatibility checks only. No cloud exporter, model or provider calls.
import test from "node:test";
import strict from "node:assert/strict";
import { createRequire } from "node:module";
import {
  mkdtemp,
  writeFile,
  readFile,
  lstat,
  symlink,
  rm,
  mkdir,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
const require = createRequire(import.meta.url);

test("Firebase watcher preserves glob and regex ignored filters", async () => {
  const cli = createRequire(require.resolve("firebase-tools"));
  const chokidar = cli("chokidar");
  const directory = await mkdtemp(path.join(os.tmpdir(), "release-ignore-"));
  let statsObserved = false;
  const watcher = new chokidar.FSWatcher({
    ignoreInitial: true,
    usePolling: true,
    interval: 25,
    ignored: [
      "**/*.ts",
      "**/node_modules/**",
      "**/lib/**",
      /(^|[\\/])\../,
      /blocked[\\/]/g,
      (file, stats) => {
        if (file.endsWith("allowed.js") && stats?.isFile())
          statsObserved = true;
        return file.endsWith("private.secret");
      },
    ],
  });
  const events = [];
  watcher.on("add", (file) => events.push(file));
  try {
    const ready = new Promise((resolve) => watcher.once("ready", resolve));
    watcher.add(directory);
    await ready;
    const allowed = path.join(directory, "allowed.js");
    const observed = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("ALLOWED_FILE_NOT_WATCHED")),
        5000,
      );
      watcher.on("add", (file) => {
        if (file === allowed) {
          clearTimeout(timer);
          resolve();
        }
      });
    });
    await writeFile(path.join(directory, "ignored.ts"), "inert");
    await mkdir(path.join(directory, "blocked"));
    await writeFile(path.join(directory, "blocked/private.js"), "inert");
    await writeFile(path.join(directory, "blocked/other.js"), "inert");
    for (const folder of ["node_modules", "lib", ".private"]) {
      await mkdir(path.join(directory, folder));
      await writeFile(path.join(directory, folder, "private.js"), "inert");
    }
    await writeFile(path.join(directory, "private.secret"), "inert");
    await writeFile(allowed, "inert");
    await observed;
    await new Promise((resolve) => setTimeout(resolve, 100));
    strict.deepEqual(events, [allowed]);
    strict.equal(statsObserved, true);
    strict.throws(
      () => new chokidar.FSWatcher({ ignored: [{}] }),
      /Unsupported watcher/,
    );
  } finally {
    await watcher.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("CLI literal path watcher observes changes with security-pinned Chokidar4", async () => {
  const cli = createRequire(require.resolve("firebase-tools"));
  const chokidar = cli("chokidar");
  const directory = await mkdtemp(path.join(os.tmpdir(), "release-watch-"));
  const file = path.join(directory, "rules.json");
  await writeFile(file, "{}");
  const watcher = chokidar.watch(file, { ignoreInitial: true });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("WATCHER_READY_TIMEOUT")),
        5000,
      );
      watcher.once("ready", () => {
        clearTimeout(timer);
        resolve();
      });
      watcher.once("error", reject);
    });
    const changed = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("WATCHER_CHANGE_TIMEOUT")),
        5000,
      );
      watcher.once("change", () => {
        clearTimeout(timer);
        resolve();
      });
    });
    await writeFile(file, '{"rules":{}}');
    await changed;
  } finally {
    await watcher.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("assistant callable rejects anonymous and invalid requests and stays unavailable", async () => {
  const {
    sendAssistantMessage,
  } = require("../../functions/lib/functions/src/index.js");
  const valid = {
    message: "Explain arrays",
    clientRequestId: "b2e289da-32ac-4cf7-837c-bd93450d5e56",
    locale: "en",
  };
  const auth = { uid: "synthetic-compat", token: {} };
  const request = (data, authenticated = true) => ({
    data,
    auth: authenticated ? auth : undefined,
    rawRequest: {},
  });
  await strict.rejects(sendAssistantMessage.run(request(valid, false)), {
    code: "unauthenticated",
  });
  for (const invalid of [
    null,
    {},
    { ...valid, message: "" },
    { ...valid, message: " ".repeat(10) },
    { ...valid, message: "x".repeat(8001) },
    { ...valid, clientRequestId: "invalid" },
    { ...valid, locale: "unknown" },
    { ...valid, unexpected: true },
  ]) {
    await strict.rejects(sendAssistantMessage.run(request(invalid)), {
      code: "invalid-argument",
    });
  }
  for (const locale of ["en", "vi"]) {
    await strict.rejects(
      sendAssistantMessage.run(request({ ...valid, locale })),
      { code: "unavailable" },
    );
  }
  let chunks = 0;
  await strict.rejects(
    sendAssistantMessage.run(
      { ...request(valid), acceptsStreaming: true },
      {
        sendChunk: async () => {
          chunks += 1;
        },
      },
    ),
    { code: "unavailable" },
  );
  strict.equal(chunks, 0);
  strict.ok(sendAssistantMessage.__endpoint.callableTrigger);
  // Exercise Firebase's real HTTP wrapper as well as its callable handler.
  const express = require("express");
  const app = express();
  app.use(express.json());
  app.post("/", sendAssistantMessage);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    for (const accept of ["application/json", "text/event-stream"]) {
      const response = await fetch(
        `http://127.0.0.1:${server.address().port}/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: accept },
          body: JSON.stringify({ data: valid }),
        },
      );
      if (accept === "application/json") {
        strict.equal(response.status, 401);
        strict.equal((await response.json()).error.status, "UNAUTHENTICATED");
      } else {
        // Firebase starts an SSE response before emitting a callable error.
        strict.equal(response.status, 200);
        const body = await response.text();
        const events = body
          .split("\n")
          .filter((line) => line.startsWith("data: "))
          .map((line) => JSON.parse(line.slice(6)));
        strict.equal(events.length, 1);
        strict.equal(events[0].error.status, "UNAUTHENTICATED");
      }
    }
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test("CLI proxy URI loader remains loadable with fixed basic-ftp6", async () => {
  const cli = createRequire(require.resolve("firebase-tools"));
  const proxy = createRequire(cli.resolve("pac-proxy-agent"));
  const { getUri } = proxy("get-uri");
  const stream = await getUri("data:text/plain,synthetic-compat");
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  strict.equal(Buffer.concat(chunks).toString(), "synthetic-compat");
});

test("patched tar round-trips files and refuses extraction through a symlink", async () => {
  const tar = require("tar");
  const directory = await mkdtemp(path.join(os.tmpdir(), "release-tar-"));
  try {
    const source = path.join(directory, "source");
    const target = path.join(directory, "target");
    const outside = path.join(directory, "outside");
    await Promise.all([source, target, outside].map((dir) => mkdir(dir)));
    await writeFile(path.join(source, "allowed.txt"), "synthetic-compat");
    const archive = path.join(directory, "valid.tar");
    await tar.c({ cwd: source, file: archive }, ["allowed.txt"]);
    await tar.x({ cwd: target, file: archive, strict: true });
    strict.equal(
      await readFile(path.join(target, "allowed.txt"), "utf8"),
      "synthetic-compat",
    );

    const gyp = createRequire(require.resolve("node-gyp"));
    const legacy = gyp("tar");
    strict.equal(legacy.extract, tar.extract);
    const streamed = path.join(directory, "streamed");
    await mkdir(streamed);
    let entryCompleted = false;
    const seen = [];
    await pipeline(
      createReadStream(archive, { highWaterMark: 17 }),
      legacy.extract({
        cwd: streamed,
        filter: (name) => {
          seen.push(name);
          return name === "allowed.txt";
        },
        onEntry: async () => {
          await new Promise((resolve) => setTimeout(resolve, 25));
          entryCompleted = true;
        },
      }),
    );
    strict.equal(entryCompleted, true);
    strict.deepEqual(seen, ["allowed.txt"]);
    strict.equal(
      await readFile(path.join(streamed, "allowed.txt"), "utf8"),
      "synthetic-compat",
    );

    // Match node-gyp's downloaded header archive: gzip, prefix, strip,
    // and an allow filter. Reject non-header contents without warnings.
    const headerRoot = path.join(source, "node-v22/include");
    await mkdir(headerRoot, { recursive: true });
    await writeFile(path.join(headerRoot, "node.h"), "synthetic header");
    await writeFile(path.join(headerRoot, "ignored.txt"), "not a header");
    const headersArchive = path.join(directory, "headers.tar.gz");
    await tar.c(
      { cwd: source, file: headersArchive, gzip: true, portable: true },
      ["node-v22"],
    );
    const headersOut = path.join(directory, "headers");
    await mkdir(headersOut);
    const warnings = [];
    await pipeline(
      createReadStream(headersArchive, { highWaterMark: 23 }),
      legacy.extract({
        cwd: headersOut,
        strip: 1,
        filter: (name) => name.endsWith(".h"),
        onwarn: (...args) => warnings.push(args),
      }),
    );
    strict.equal(
      await readFile(path.join(headersOut, "include/node.h"), "utf8"),
      "synthetic header",
    );
    await strict.rejects(lstat(path.join(headersOut, "include/ignored.txt")), {
      code: "ENOENT",
    });
    strict.deepEqual(warnings, []);

    // A failing source cancels the extraction; the pipeline must settle.
    await strict.rejects(
      pipeline(
        Readable.from(
          (async function* () {
            yield Buffer.alloc(32);
            throw Error("SYNTHETIC_SOURCE_FAILURE");
          })(),
        ),
        legacy.extract({ cwd: streamed }),
      ),
      /SYNTHETIC_SOURCE_FAILURE/,
    );
    // A parser failure reaches the Node pipeline rather than succeeding early.
    await strict.rejects(
      pipeline(
        Readable.from([Buffer.from("not an archive")]),
        legacy.extract({
          cwd: streamed,
          strict: true,
        }),
      ),
      /TAR_|archive|header|truncat/i,
    );

    await symlink(outside, path.join(target, "escape"));
    const pack = require("tar-stream").pack();
    pack.entry({ name: "escape/probe.txt" }, "must stay inside");
    pack.finalize();
    await strict.rejects(
      pipeline(pack, tar.x({ cwd: target, strict: true })),
      /symlink|TAR_ENTRY|escape/i,
    );
    await strict.rejects(lstat(path.join(outside, "probe.txt")), {
      code: "ENOENT",
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test(
  "tar stream destruction waits for pending filesystem writes",
  { timeout: 5000 },
  async () => {
    const tar = require("tar");
    const fs = require("node:fs/promises");
    const directory = await mkdtemp(
      path.join(os.tmpdir(), "release-tar-abort-"),
    );
    let releaseWrite;
    const writeGate = new Promise((resolve) => {
      releaseWrite = resolve;
    });
    let started;
    const writeStarted = new Promise((resolve) => {
      started = resolve;
    });
    let handleClosed = false;
    let pipelineSettled = false;
    let destination;
    try {
      const archive = path.join(directory, "input.tar");
      await writeFile(
        path.join(directory, "input.txt"),
        "synthetic pending write",
      );
      await tar.c({ cwd: directory, file: archive }, ["input.txt"]);
      const output = path.join(directory, "out");
      await mkdir(output);
      const io = {
        ...fs,
        constants: require("node:fs").constants,
        async open(...args) {
          const handle = await fs.open(...args);
          return {
            async write(data) {
              started();
              await writeGate;
              return handle.write(data);
            },
            utimes: (...args) => handle.utimes(...args),
            chown: (...args) => handle.chown(...args),
            async close() {
              await handle.close();
              handleClosed = true;
            },
          };
        },
      };
      destination = tar.extract({ cwd: output, fs: io });
      const completed = pipeline(createReadStream(archive), destination);
      completed.then(
        () => {
          pipelineSettled = true;
        },
        () => {
          pipelineSettled = true;
        },
      );
      await writeStarted;
      destination.destroy(Error("SYNTHETIC_CANCELLATION"));
      await new Promise((resolve) => setTimeout(resolve, 25));
      strict.equal(
        pipelineSettled,
        false,
        "stream closed before filesystem work settled",
      );
      releaseWrite();
      await strict.rejects(completed, /SYNTHETIC_CANCELLATION/);
      strict.equal(handleClosed, true);
    } finally {
      releaseWrite();
      destination?.destroy();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

test(
  "tar parser failure interrupts a backpressured input",
  { timeout: 5000 },
  async () => {
    const tar = require("tar");
    const directory = await mkdtemp(
      path.join(os.tmpdir(), "release-tar-invalid-"),
    );
    try {
      await strict.rejects(
        pipeline(
          Readable.from([
            Buffer.alloc(512, 255),
            Buffer.alloc(1024 * 1024, 255),
          ]),
          tar.extract({ cwd: directory, strict: true, highWaterMark: 1 }),
        ),
        /TAR_|archive|header|checksum/i,
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);
