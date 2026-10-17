// Imported production hooks; session, auth and callable transport are synthetic test ports.
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, firefox, webkit, expect } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createServer as tcpServer } from "node:net";
import path from "node:path";
import assert from "node:assert/strict";
const [phase, out, ...extra] = process.argv.slice(2);
assert(
  ["baseline", "candidate"].includes(phase) &&
    path.isAbsolute(out || "") &&
    !extra.length,
  "PHASE_ABSOLUTE_OUTPUT_REQUIRED",
);
await mkdir(out, { mode: 0o700 });
await mkdir(path.join(out, "empty-env"));
for (const key of Object.keys(process.env))
  if (key.startsWith("VITE_")) delete process.env[key];
const root = process.cwd(),
  sourcePaths = [
    "apps/web/src/features/learner/useLearnerData.ts",
    "apps/web/src/studio/components/Management.tsx",
    "apps/web/src/studio/api.ts",
    "tests/release/resource-effect-lifecycle-ui.mjs",
    "apps/web/src/features/learner/account-read.ts",
  ];
const hash = (b) => createHash("sha256").update(b).digest("hex");
async function hashes() {
  return Object.fromEntries(
    await Promise.all(
      sourcePaths.map(async (p) => [p, hash(await readFile(p))]),
    ),
  );
}
const receipt = {
  phase,
  sourceHashes: await hashes(),
  fixture: "ACTUAL_HOOKS_SYNTHETIC_SESSION_AUTH_TRANSPORT",
  results: [],
  provider: "NOT_RUN",
  production: "NOT_VERIFIED",
};
let server, browser, context, origin, port;
const bounded = async (p, ms, code) => {
  let t;
  try {
    return await Promise.race([
      p,
      new Promise((_, reject) => {
        t = setTimeout(() => reject(Error(code)), ms);
      }),
    ]);
  } finally {
    clearTimeout(t);
  }
};
const entry = `import React,{useState}from'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';import{MemoryRouter}from'react-router-dom';import{LanguageProvider}from'/apps/web/src/i18n';import{useSession}from'/apps/web/src/session';import{useLearnerData}from'/apps/web/src/features/learner/useLearnerData';import{useResource}from'/apps/web/src/studio/components/Management';
const f=window.__supportFixture={user:{uid:'a',isAnonymous:false},listeners:new Set(),calls:[],pending:new Map(),call(name,data){const id=this.calls.length+1;this.calls.push({id,name,uid:this.user?.uid??null,scope:data.scope??null});return new Promise((resolve,reject)=>this.pending.set(id,{resolve,reject}));},settle(ids,code='',label='value'){for(const id of ids){const p=this.pending.get(id);if(!p)throw Error('UNKNOWN_PENDING');this.pending.delete(id);code?p.reject({code}):p.resolve({label});}},auth(uid){flushSync(()=>{this.user=uid?{uid,isAnonymous:false}:null;for(const fn of this.listeners)fn();});}};
function Hooks({config}){const user=useSession(),learner=useLearnerData(()=>f.call('learner',{}),config.reliable),resource=useResource('fixture-resource',{scope:config.scope},user?.uid??'',config.enabled&&!!user);f.learnerReload=learner.reload;f.resourceReload=resource.reload;return <pre id="state">{JSON.stringify({learner:{data:learner.data,error:learner.error,loading:learner.loading},resource:{value:resource.value??null,error:resource.error,refreshing:resource.refreshing}})}</pre>}
function Fixture(){const[config,setConfig]=useState({show:true,reliable:new URLSearchParams(location.search).get('reliable')!=='0',enabled:true,scope:'one'});f.set=patch=>flushSync(()=>setConfig(c=>({...c,...patch})));return <main><h1>Resource lifecycle fixture</h1>{config.show?<Hooks config={config}/>:<p id="unmounted">Unmounted</p>}</main>}
createRoot(document.getElementById('root')).render(<React.StrictMode><MemoryRouter><LanguageProvider><Fixture/></LanguageProvider></MemoryRouter></React.StrictMode>);`;
const originalApi = await readFile(path.join(root, sourcePaths[2]), "utf8");
let api = originalApi;
for (const line of [
  'import { httpsCallable } from "firebase/functions";',
  'import { functions, studioAppCheckConfigured } from "../firebase";',
]) {
  assert(api.includes(line));
  api = api.replace(line, "");
}
const a = api.indexOf("export async function call<T>"),
  b = api.indexOf("export function studioError");
assert(a >= 0 && b > a);
api =
  api.slice(0, a) +
  "export async function call<T>(name: string,data: unknown): Promise<T> {return (window as any).__supportFixture.call(name,data);}\n" +
  api.slice(b);
async function journey(engine) {
  const row = { engine, status: "RUNNING", checks: [] };
  receipt.results.push(row);
  const errors = [],
    blocked = [];
  context = await browser.newContext({
    viewport: { width: 1000, height: 800 },
    serviceWorkers: "block",
  });
  context.setDefaultTimeout(5000);
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === origin)
      return route.continue();
    blocked.push("EXTERNAL_HTTP");
    return route.abort();
  });
  await context.routeWebSocket("**/*", (socket) => {
    const u = new URL(socket.url());
    if (!(u.hostname === "127.0.0.1" && [String(port), "0"].includes(u.port)))
      blocked.push("EXTERNAL_WS");
    socket.close();
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("WebSocket"))
      errors.push(m.text());
  });
  await context.tracing.start({
    screenshots: true,
    snapshots: true,
    sources: false,
  });
  const state = async () =>
    JSON.parse(await page.locator("#state").textContent());
  const calls = () => page.evaluate(() => window.__supportFixture.calls);
  const count = async (name) =>
    (await calls()).filter((c) => c.name === name).length;
  const pending = () =>
    page.evaluate(() => [...window.__supportFixture.pending.keys()]);
  const settle = (ids, code = "", label = "value") =>
    page.evaluate(
      ([ids, code, label]) => window.__supportFixture.settle(ids, code, label),
      [ids, code, label],
    );
  const set = (patch) =>
    page.evaluate((p) => window.__supportFixture.set(p), patch);
  const auth = (uid) =>
    page.evaluate((u) => window.__supportFixture.auth(u), uid);
  const reload = (kind) =>
    page.evaluate((k) => {
      void window.__supportFixture[k + "Reload"]();
    }, kind);
  try {
    await page.goto(origin + "/support-fixture");
    await expect(page.locator("#state")).toBeVisible();
    await expect.poll(() => count("fixture-resource")).toBeGreaterThan(0);
    assert.equal(
      await count("learner"),
      1,
      "STRICTMODE_LEARNER_ONE_LIVE_DISPATCH",
    );
    assert.equal(
      await count("fixture-resource"),
      1,
      "STRICTMODE_RESOURCE_ONE_LIVE_DISPATCH",
    );
    row.checks.push("strictmode-one-dispatch-per-hook");
    await settle(await pending(), "", "initial");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("initial");
    await expect
      .poll(async () => (await state()).resource.value?.label)
      .toBe("initial");
    let before = await count("learner");
    await page.evaluate(() => {
      for (let i = 0; i < 15; i++) window.dispatchEvent(new Event("focus"));
      void window.__supportFixture.learnerReload();
    });
    await expect.poll(() => count("learner")).toBe(before + 1);
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent("learner:changed", {
          detail: window.__supportFixture.user.uid,
        }),
      ),
    );
    await settle(await pending(), "", "before-write");
    await expect.poll(() => count("learner")).toBe(before + 2);
    await settle(await pending(), "", "after-write");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("after-write");
    row.checks.push("focus-manual-coalesced-write-refresh-after-pending");
    await reload("learner");
    await reload("resource");
    await expect.poll(async () => (await pending()).length).toBe(2);
    await settle(await pending(), "functions/permission-denied");
    await expect.poll(async () => (await state()).learner.data).toBe(null);
    await expect.poll(async () => (await state()).resource.value).toBe(null);
    assert((await state()).resource.error);
    row.checks.push("denial-clears-data");
    await reload("learner");
    await reload("resource");
    await expect.poll(async () => (await pending()).length).toBe(2);
    await settle(await pending(), "", "recovered");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("recovered");
    row.checks.push("manual-retry-recovers");
    await reload("learner");
    await reload("resource");
    await expect.poll(async () => (await pending()).length).toBe(2);
    const old = await pending();
    await auth("b");
    await expect.poll(async () => (await pending()).length).toBe(4);
    assert.equal((await state()).learner.data, null);
    assert.equal((await state()).resource.value, null);
    await settle(old, "", "OLD_OWNER");
    assert.equal((await state()).learner.data, null);
    await settle(await pending(), "", "B");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("B");
    row.checks.push("uid-switch-late-response-fenced");
    await reload("learner");
    await reload("resource");
    await expect.poll(async () => (await pending()).length).toBe(2);
    await auth(null);
    await settle(await pending(), "", "LOGGED_OUT");
    assert.equal((await state()).learner.data, null);
    assert.equal((await state()).resource.value, null);
    row.checks.push("logout-hides-late-data");
    await auth("c");
    await expect.poll(async () => (await pending()).length).toBe(2);
    await settle(await pending(), "", "C");
    await expect
      .poll(async () => (await state()).resource.value?.label)
      .toBe("C");
    await set({ scope: "two" });
    await expect.poll(async () => (await pending()).length).toBe(1);
    const oldScope = await pending();
    await set({ scope: "three" });
    await expect.poll(async () => (await pending()).length).toBe(2);
    await settle(oldScope, "", "OLD_SCOPE");
    assert.equal((await state()).resource.value, null);
    await settle(await pending(), "", "three");
    await expect
      .poll(async () => (await state()).resource.value?.label)
      .toBe("three");
    row.checks.push("scope-change-late-response-fenced");
    before = await count("fixture-resource");
    await set({ enabled: false });
    assert.equal((await state()).resource.value, null);
    assert.equal(await count("fixture-resource"), before);
    await set({ enabled: true });
    await expect.poll(() => count("fixture-resource")).toBe(before + 1);
    await settle(await pending(), "", "enabled");
    row.checks.push("disabled-no-dispatch-enable-loads");
    await set({ show: false });
    await expect(page.locator("#unmounted")).toBeVisible();
    const total = (await calls()).length;
    await page.evaluate(() => {
      window.__supportFixture.set({ show: true });
      window.__supportFixture.set({ show: false });
    });
    await expect(page.locator("#unmounted")).toBeVisible();
    assert.equal(
      (await calls()).length,
      total,
      "UNMOUNT_BEFORE_MICROTASK_MUST_CANCEL",
    );
    await set({ show: true });
    await expect.poll(async () => (await calls()).length).toBe(total + 2);
    await settle(await pending(), "", "remounted");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("remounted");
    row.checks.push("cleanup-before-dispatch-cancel-real-remount-loads");
    await page.clock.install();
    await reload("learner");
    await expect.poll(async () => (await pending()).length).toBe(1);
    await page.clock.fastForward(15001);
    await expect
      .poll(async () => (await state()).learner.error?.code)
      .toBe("account/timeout");
    await settle(await pending(), "", "TOO_LATE");
    assert.equal((await state()).learner.data?.label, "remounted");
    assert.equal((await state()).learner.error?.code, "account/timeout");
    await reload("learner");
    await expect.poll(async () => (await pending()).length).toBe(1);
    await settle(await pending(), "", "timeout-retry");
    await expect
      .poll(async () => (await state()).learner.data?.label)
      .toBe("timeout-retry");
    row.checks.push("unchanged-15s-timeout-late-ignore-retry");
    await page.clock.resume();
    await page.goto(origin + "/support-fixture?reliable=0");
    await expect(page.locator("#state")).toBeVisible();
    await expect.poll(() => count("fixture-resource")).toBe(1);
    assert.equal(
      await count("learner"),
      2,
      "NONRELIABLE_EXISTING_STRICTMODE_BEHAVIOR",
    );
    await settle(await pending());
    row.checks.push("nonreliable-existing-dispatch-behavior");
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
    row.status = "PASSED";
  } catch (error) {
    row.status = "FAILED";
    row.error = String(error.message).slice(0, 2500);
    await page
      .screenshot({ path: path.join(out, engine + "-failed.png") })
      .catch(() => {});
    throw error;
  } finally {
    row.errors = errors;
    row.blocked = blocked;
    await bounded(
      context.tracing.stop({ path: path.join(out, engine + ".zip") }),
      4000,
      "TRACE_CLOSE",
    );
    await bounded(context.close(), 4000, "CONTEXT_CLOSE");
    context = null;
    await writeFile(
      path.join(out, "receipt.json"),
      JSON.stringify(receipt, null, 2),
      { mode: 0o600 },
    );
    console.log(JSON.stringify(row));
  }
}
const start = Date.now();
try {
  server = await createServer({
    configFile: false,
    envDir: path.join(out, "empty-env"),
    root,
    publicDir: false,
    cacheDir: path.join(out, "vite-cache"),
    plugins: [
      {
        name: "resource-lifecycle-transport-fixture",
        enforce: "pre",
        resolveId(id) {
          if (id === "/support-entry.tsx" || id === root + "/support-entry.tsx")
            return root + "/support-entry.tsx";
        },
        load(id) {
          if (id === root + "/support-entry.tsx") return entry;
          if (id === root + "/" + sourcePaths[2]) return api;
          if (id === root + "/apps/web/src/firebase.ts")
            return "export const auth={get currentUser(){return window.__supportFixture.user}};";
          if (id === root + "/apps/web/src/session.tsx")
            return "import{useSyncExternalStore}from'react';export function useSession(){return useSyncExternalStore(fn=>{window.__supportFixture.listeners.add(fn);return()=>window.__supportFixture.listeners.delete(fn)},()=>window.__supportFixture.user)}";
        },
        configureServer(s) {
          s.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith("/support-fixture")) {
              res.setHeader("Content-Type", "text/html");
              res.end(
                await s.transformIndexHtml(
                  req.url,
                  '<!doctype html><html><head><title>Support disclosure regression</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/support-entry.tsx"></script></body></html>',
                ),
              );
            } else next();
          });
        },
      },
      react(),
    ],
    server: { host: "127.0.0.1", port: 0, hmr: false, forwardConsole: false },
  });
  await server.listen();
  origin = new URL(server.resolvedUrls.local[0]).origin;
  port = Number(new URL(origin).port);
  await bounded(
    (async () => {
      for (const engine of phase === "baseline"
        ? ["chromium"]
        : ["chromium", "firefox", "webkit"]) {
        browser = await { chromium, firefox, webkit }[engine].launch();
        await journey(engine);
        await browser.close();
        browser = null;
      }
    })(),
    phase === "baseline" ? 30000 : 360000,
    "RUN_DEADLINE",
  );
  receipt.status = "PASSED";
} catch (error) {
  receipt.status = "FAILED";
  receipt.error = String(error.message).slice(0, 2500);
  process.exitCode = 1;
} finally {
  const hardStop = setTimeout(() => process.exit(1), 12000);
  try {
    await bounded(
      (async () => {
        await context?.close();
        await browser?.close();
        await server?.close();
        if (port)
          await new Promise((resolve, reject) => {
            const probe = tcpServer();
            probe.once("error", reject);
            probe.listen(port, "127.0.0.1", () =>
              probe.close((e) => (e ? reject(e) : resolve())),
            );
          });
      })(),
      10000,
      "CLEANUP_DEADLINE",
    );
    receipt.cleanup = port ? "FREE_BIND_VERIFIED" : "NO_LISTENER_STARTED";
  } catch (e) {
    receipt.cleanup = "FAILED";
    receipt.cleanupError = e.message;
    receipt.status = "FAILED";
    process.exitCode = 1;
  }
  receipt.endSourceHashes = await hashes();
  if (
    JSON.stringify(receipt.sourceHashes) !==
    JSON.stringify(receipt.endSourceHashes)
  ) {
    receipt.status = "FAILED";
    receipt.sourceDrift = true;
    process.exitCode = 1;
  }
  receipt.durationMs = Date.now() - start;
  await writeFile(
    path.join(out, "receipt.json"),
    JSON.stringify(receipt, null, 2) + "\n",
    { mode: 0o600 },
  );
  clearTimeout(hardStop);
  console.log(
    JSON.stringify({
      status: receipt.status,
      cleanup: receipt.cleanup,
      journeys: receipt.results.length,
      out,
    }),
  );
}
