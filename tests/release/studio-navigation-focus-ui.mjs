// Local browser regression of the imported production component, not a copied handler.
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, firefox, webkit, expect } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer as tcpServer } from "node:net";
import path from "node:path";
import assert from "node:assert/strict";

const args = process.argv.slice(2),
  options = {};
while (args.length) {
  const key = args.shift();
  assert(
    /^--(phase|browser|browsers|locale|locales|viewport|viewports|case|output)$/.test(
      key,
    ),
    "UNKNOWN_OPTION",
  );
  assert(!options[key.slice(2)] && args.length, "DUPLICATE_OR_MISSING_OPTION");
  options[key.slice(2)] = args.shift();
}
const baseline = options.phase === "baseline";
assert(baseline || options.phase === "candidate", "EXPLICIT_PHASE_REQUIRED");
const engines = (options.browsers || options.browser || "").split(",");
const locales = (options.locales || options.locale || "").split(",");
const viewports = (options.viewports || options.viewport || "").split(",");
const cases = [
  "late-close-search",
  "late-close-outside",
  "reopened",
  "body-fallback",
  "disconnected-trigger",
  "native-escape-tab",
  "native-close-tab",
  "navigate-shortcut",
];
assert(
  options.output && path.isAbsolute(options.output),
  "ABSOLUTE_OUTPUT_REQUIRED",
);
assert(
  baseline
    ? JSON.stringify([engines, locales, viewports, options.case]) ===
        JSON.stringify([["chromium"], ["en"], ["390x844"], cases[0]])
    : JSON.stringify([engines, locales, viewports, options.case]) ===
        JSON.stringify([
          ["chromium", "firefox", "webkit"],
          ["en", "vi"],
          ["390x844", "1280x900"],
          undefined,
        ]),
  "EXACT_APPROVED_SELECTION_REQUIRED",
);
const out = options.output,
  root = process.cwd();
await mkdir(out); // Exclusive reservation: never replay into an existing output directory.
await mkdir(path.join(out, "empty-env"));
for (const key of Object.keys(process.env))
  if (key.startsWith("VITE_")) delete process.env[key];
const sourcePath = "apps/web/src/studio/components/StudioNavigation.tsx";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sourceSha256 = digest(await readFile(sourcePath));
const receipt = {
  phase: options.phase,
  sourcePath,
  sourceSha256,
  fixture: "ACTUAL_PRODUCTION_IMPORT",
  baselineIsExpectedToFail: baseline,
  results: [],
  cleanup: "NOT_RUN",
  provider: "NOT_RUN",
  production: "NOT_VERIFIED",
};
const entry = `import React,{useState}from'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';
import{LanguageProvider,useLanguage}from'/apps/web/src/i18n';
import{StudioNavigationTools}from'/apps/web/src/studio/components/StudioNavigation';
import'/apps/web/src/styles.css';import'/apps/web/src/studio/studio.css';
function Fixture(){const[view,setView]=useState('overview');const{locale,toggle}=useLanguage();const vi=locale==='vi';return <main className="studio-shell"><section className="studio-main"><header className="studio-topbar"><div>Studio</div><div><StudioNavigationTools items={[{id:'overview',label:vi?'Tổng quan':'Overview',group:'home'},{id:'content',label:vi?'Nội dung':'Content',group:'content'}]} view={view} onNavigate={setView}/><button id="fixture-locale" onClick={toggle}>{vi?'EN':'VI'}</button></div></header><button id="fixture-outside">Outside focus target</button><output id="fixture-view">{view}</output></section></main>}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/studio'+location.search]}><LanguageProvider><Fixture/></LanguageProvider></MemoryRouter>);`;
let server,
  browser,
  currentContext,
  origin,
  port,
  stopped = false;
const start = Date.now();
function bounded(promise, ms, code) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error(code)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
async function save() {
  await writeFile(
    path.join(out, "receipt.json"),
    JSON.stringify(receipt, null, 2) + "\n",
  );
}
async function cleanup() {
  stopped = true;
  try {
    await bounded(
      (async () => {
        await currentContext?.close();
        await browser?.close();
        await server?.close();
      })(),
      10000,
      "CLEANUP_DEADLINE",
    );
    if (port)
      await bounded(
        new Promise((resolve, reject) => {
          const probe = tcpServer();
          probe.once("error", reject);
          probe.listen(port, "127.0.0.1", () =>
            probe.close((error) => (error ? reject(error) : resolve())),
          );
        }),
        1000,
        "PORT_REBIND_DEADLINE",
      );
    receipt.cleanup = port ? "FREE_BIND_VERIFIED" : "NO_LISTENER_STARTED";
  } catch (error) {
    receipt.cleanup = "FAILED";
    receipt.cleanupError = error.message;
  }
}
async function oneCase(engine, locale, viewport, name) {
  const [width, height] = viewport.split("x").map(Number);
  const row = {
    engine,
    locale,
    viewport,
    name,
    kind:
      name.startsWith("native-") || name === "navigate-shortcut"
        ? "NATIVE_INTERACTION"
        : "SYNTHETIC_CLOSE_HANDLER_REGRESSION",
    status: "RUNNING",
  };
  receipt.results.push(row);
  const errors = [],
    network = [];
  const context = (currentContext = await browser.newContext({
    viewport: { width, height },
    serviceWorkers: "block",
  }));
  context.setDefaultTimeout(5000);
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === origin)
      return route.continue();
    network.push("EXTERNAL_HTTP_BLOCKED");
    return route.abort();
  });
  await context.routeWebSocket("**/*", (socket) => {
    const url = new URL(socket.url());
    // Vite's development client still probes its local socket with HMR disabled.
    // Every socket remains blocked; only the owned dev probe is not an external request.
    if (
      url.protocol === "ws:" &&
      url.hostname === "127.0.0.1" &&
      (url.port === String(port) || url.port === "0") &&
      url.pathname === "/"
    )
      row.localDevSocketsBlocked = (row.localDevSocketsBlocked ?? 0) + 1;
    else network.push("EXTERNAL_WEBSOCKET_BLOCKED");
    socket.close();
  });
  await context.tracing.start({
    screenshots: true,
    snapshots: true,
    sources: false,
  });
  const page = await context.newPage();
  page.on("pageerror", () => errors.push("PAGE_ERROR"));
  const menu = page.locator(".studio-mobile-menu"),
    search = page.locator(".studio-search-trigger"),
    modal = page.locator(".studio-navigation-dialog");
  const opener = width < 851 ? menu : search;
  const textbox = modal.getByRole("textbox");
  const outside = page.locator("#fixture-outside");
  const tab =
    engine === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  const backtab =
    engine === "webkit" && process.platform === "darwin"
      ? "Alt+Shift+Tab"
      : "Shift+Tab";
  const focusExpect = (locator) =>
    expect(locator).toBeFocused({ timeout: 5000 });
  async function open() {
    await opener.focus();
    await opener.press("Enter");
    await focusExpect(textbox);
  }
  try {
    await bounded(
      (async () => {
        await page.goto(origin + "/focus-fixture?lang=" + locale);
        await expect(page.locator("html")).toHaveAttribute("lang", locale, {
          timeout: 5000,
        });
        await expect(opener).toBeVisible({ timeout: 5000 });
        await open();
        if (name === "late-close-search" || name === "late-close-outside") {
          const target =
            name === "late-close-search"
              ? ".studio-search-trigger"
              : "#fixture-outside";
          await page.evaluate((target) => {
            const d = document.querySelector("dialog");
            d.close();
            document.querySelector(target).focus();
            d.dispatchEvent(new Event("close"));
          }, target);
          await focusExpect(name === "late-close-search" ? search : outside);
        } else if (name === "reopened") {
          await page.evaluate(() => {
            const d = document.querySelector("dialog");
            d.close();
            const t =
              window.innerWidth < 851
                ? document.querySelector(".studio-mobile-menu")
                : document.querySelector(".studio-search-trigger");
            t.focus();
            t.click();
            d.dispatchEvent(new Event("close"));
          });
          await expect(modal).toHaveAttribute("open", "", { timeout: 5000 });
          await focusExpect(textbox);
        } else if (name === "body-fallback") {
          await page.evaluate(() => {
            const d = document.querySelector("dialog");
            d.close();
            document.activeElement.blur();
            if (document.activeElement !== document.body)
              throw Error("BODY_PRECONDITION");
            d.dispatchEvent(new Event("close"));
          });
          await focusExpect(opener);
        } else if (name === "disconnected-trigger") {
          await page.evaluate(() => {
            const d = document.querySelector("dialog");
            const t =
              window.innerWidth < 851
                ? document.querySelector(".studio-mobile-menu")
                : document.querySelector(".studio-search-trigger");
            t.remove();
            d.close();
            document.activeElement.blur();
            if (document.activeElement !== document.body)
              throw Error("BODY_PRECONDITION");
            d.dispatchEvent(new Event("close"));
          });
          assert(
            await page.evaluate(() => document.activeElement === document.body),
            "DISCONNECTED_TRIGGER_MOVED_FOCUS",
          );
        } else if (name === "native-escape-tab") {
          await page.keyboard.press("Escape");
          await focusExpect(opener);
          await page.keyboard.press(tab);
          await focusExpect(
            width < 851 ? search : page.locator("#fixture-locale"),
          );
          await page.keyboard.press(backtab);
          await focusExpect(opener);
        } else if (name === "native-close-tab") {
          const close = modal.getByRole("button", {
            name: locale === "vi" ? "Đóng menu" : "Close menu",
            exact: true,
          });
          await close.click();
          await focusExpect(opener);
          await page.keyboard.press(tab);
          await focusExpect(
            width < 851 ? search : page.locator("#fixture-locale"),
          );
        } else if (name === "navigate-shortcut") {
          await modal
            .getByRole("button", {
              name: locale === "vi" ? "Nội dung" : "Content",
              exact: true,
            })
            .click();
          await expect(modal).not.toBeVisible({ timeout: 5000 });
          await expect(page.locator("#fixture-view")).toHaveText("content", {
            timeout: 5000,
          });
          await page.keyboard.press(
            process.platform === "darwin" ? "Meta+k" : "Control+k",
          );
          await focusExpect(textbox);
        }
        assert.equal(errors.length, 0, "PAGE_ERROR");
        assert.equal(network.length, 0, "EXTERNAL_REQUEST");
        row.status = "PASSED";
      })(),
      15000,
      "CASE_DEADLINE",
    );
  } catch (error) {
    row.status = "FAILED";
    row.error = String(error.message).slice(0, 3000);
    await page
      .screenshot({
        path: path.join(out, `${engine}-${locale}-${width}-${name}.png`),
      })
      .catch(() => {});
    throw error;
  } finally {
    row.durationMs = Date.now() - rowStart;
    await bounded(
      context.tracing.stop(
        row.status === "FAILED"
          ? { path: path.join(out, `${engine}-${locale}-${width}-${name}.zip`) }
          : undefined,
      ),
      3000,
      "TRACE_CLEANUP",
    ).catch(() => {
      row.traceCleanup = "FAILED";
    });
    await bounded(context.close(), 3000, "CONTEXT_CLEANUP");
    currentContext = null;
    await save();
    console.log(
      JSON.stringify({ engine, locale, viewport, name, status: row.status }),
    );
  }
}
let rowStart;
async function run() {
  for (const engine of engines)
    assert(
      existsSync({ chromium, firefox, webkit }[engine].executablePath()),
      "BROWSER_NOT_INSTALLED:" + engine,
    );
  server = await createServer({
    configFile: false,
    envDir: path.join(out, "empty-env"),
    root,
    publicDir: false,
    cacheDir: path.join(out, "vite-cache"),
    plugins: [
      react(),
      {
        name: "actual-studio-focus-fixture",
        resolveId(id) {
          if (id === "/focus-entry.tsx" || id === root + "/focus-entry.tsx")
            return root + "/focus-entry.tsx";
        },
        load(id) {
          if (id === root + "/focus-entry.tsx") return entry;
        },
        configureServer(s) {
          s.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith("/focus-fixture")) {
              res.setHeader("Content-Type", "text/html");
              res.end(
                await s.transformIndexHtml(
                  req.url,
                  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/focus-entry.tsx"></script></body></html>',
                ),
              );
            } else next();
          });
        },
      },
    ],
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  await server.listen();
  origin = new URL(server.resolvedUrls.local[0]).origin;
  port = Number(new URL(origin).port);
  for (const engine of engines) {
    if (stopped) throw Error("STOPPED");
    await bounded(
      (async () => {
        browser = await { chromium, firefox, webkit }[engine].launch({
          headless: true,
        });
        for (const locale of locales)
          for (const viewport of viewports)
            for (const name of baseline ? [options.case] : cases) {
              if (stopped) throw Error("STOPPED");
              rowStart = Date.now();
              await oneCase(engine, locale, viewport, name);
            }
        await browser.close();
        browser = null;
      })(),
      180000,
      "ENGINE_DEADLINE",
    );
  }
}
try {
  await bounded(run(), baseline ? 30000 : 540000, "RUN_DEADLINE");
  receipt.status = "PASSED";
} catch (error) {
  receipt.status = "FAILED";
  receipt.error = String(error.message).slice(0, 3000);
  process.exitCode = 1;
} finally {
  // Hard cap only for this owner process after bounded browser/server cleanup.
  const hardStop = setTimeout(() => process.exit(1), 11000);
  await cleanup();
  receipt.durationMs = Date.now() - start;
  receipt.endSourceSha256 = digest(await readFile(sourcePath));
  if (
    receipt.endSourceSha256 !== sourceSha256 ||
    receipt.cleanup === "FAILED"
  ) {
    receipt.status = "FAILED";
    process.exitCode = 1;
  }
  await save();
  clearTimeout(hardStop);
  console.log(
    JSON.stringify({
      status: receipt.status,
      cleanup: receipt.cleanup,
      results: receipt.results.length,
      output: out,
    }),
  );
}
