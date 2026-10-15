// Local compatibility checks only. No cloud exporter, model or provider calls.
import test from "node:test";
import strict from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, writeFile, rm, mkdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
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

test("Genkit resource and matched readers retain trace and metric export through patched NodeSDK", async () => {
  const gcp = createRequire(require.resolve("@genkit-ai/google-cloud"));
  const { Resource } = gcp("@opentelemetry/resources");
  const { SimpleSpanProcessor, InMemorySpanExporter } = gcp(
    "@opentelemetry/sdk-trace-base",
  );
  const {
    PeriodicExportingMetricReader,
    InMemoryMetricExporter,
    AggregationTemporality,
  } = gcp("@opentelemetry/sdk-metrics");
  const { NodeSDK } = require("@opentelemetry/sdk-node");
  const api = require("@opentelemetry/api");
  const traces = new InMemorySpanExporter();
  const metrics = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
  const reader = new PeriodicExportingMetricReader({
    exporter: metrics,
    exportIntervalMillis: 60000,
  });
  const sdk = new NodeSDK({
    autoDetectResources: false,
    resource: new Resource({ "service.name": "synthetic-release-compat" }),
    spanProcessors: [new SimpleSpanProcessor(traces)],
    metricReader: reader,
  });
  try {
    sdk.start();
    api.trace.getTracer("release-compat").startSpan("synthetic-span").end();
    api.metrics
      .getMeter("release-compat")
      .createCounter("synthetic-count")
      .add(1);
    await reader.forceFlush();
    strict.equal(traces.getFinishedSpans().length, 1);
    strict.ok(
      metrics
        .getMetrics()
        .some((row) =>
          row.scopeMetrics.some((scope) =>
            scope.metrics.some(
              (metric) => metric.descriptor.name === "synthetic-count",
            ),
          ),
        ),
    );
    const { createTimeSeries } = gcp(
      path.join(
        path.dirname(
          gcp.resolve("@google-cloud/opentelemetry-cloud-monitoring-exporter"),
        ),
        "transform.js",
      ),
    );
    const collected = metrics
      .getMetrics()
      .flatMap((row) => row.scopeMetrics.flatMap((scope) => scope.metrics));
    const counter = collected.find(
      (metric) => metric.descriptor.name === "synthetic-count",
    );
    const series = createTimeSeries(
      counter,
      { type: "global", labels: { project_id: "synthetic-local-only" } },
      "custom.googleapis.com/",
    );
    strict.equal(series.length, 1);
    strict.equal(series[0].points[0].value.doubleValue, 1);
  } finally {
    await sdk.shutdown();
    api.trace.disable();
    api.metrics.disable();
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
