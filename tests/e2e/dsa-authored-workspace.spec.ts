import { test, expect, type Request } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { build, createServer, isFileLoadingAllowed, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { mkdtemp, rm, writeFile, realpath, lstat, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import catalog from "../../content/reference/neetcode-catalog.json" with { type: "json" };
import { draftKey } from "../../apps/web/src/features/workspace/drafts";
import { DSA_REVIEW_LOAD_TIMEOUT_MS } from "../../apps/web/src/features/workspace/dsa-workspace-model";

// NOT_RUN proposal. Use a dedicated temporary Playwright config WITHOUT the repository
// webServer setting. Root must allocate the explicit port and own the browser/CPU lane.
test.skip(process.env.DSA_WORKSPACE_UI_RUN !== "1", "Isolated DSA workspace review requires explicit opt-in and runtime ownership");
test.describe.configure({ mode: "serial" });
test.use({ serviceWorkers: "block" });
const repository = fileURLToPath(new URL("../../", import.meta.url));
const requireFromRepository = createRequire(join(repository, "package.json"));
// Test-process expectations use Playwright CJS transforms; browser loads the real ESM loader.
const { arraysA } = requireFromRepository("./content/original/dsa/arrays-a.ts") as typeof import("../../content/original/dsa/arrays-a");
const { javascript } = requireFromRepository("./content/original/js/public.ts") as typeof import("../../content/original/js/public");
const fsImport = (path: string) => JSON.stringify(`/@fs${resolve(repository, path)}`);
let server: ViteDevServer | undefined;
let fixture: string | undefined;
let origin = "";
let unexpectedOrigins: string[] = [];
let requestedPaths: string[] = [];
const NORMAL_MONACO_CASE = "mounts actual local Monaco and preserves accepted edits through locale/language/reload/fallback";
const MONACO_WINDOWS = [
  { name: "initial", limit: 448 }, { name: "normal-reload", limit: 256 },
  { name: "intended-fallback", limit: 64 }, { name: "recovery-reload", limit: 256 },
] as const;
const CODE_EDITOR_GLOB = "**/CodeEditor.tsx*";
const INERT_PROBE_BYTES = "inert-dsa-permission-fixture\n";
const CODICON_HASH = "9d25513c861704be650eacef8c4588aceabdc8b668857747b5e42b299e926918";
let deniedFixture: string | undefined;
let fontPath = "";
let workerBuildProof: { entry: string; sourceHash: string; outputs: Record<string, string> }[] = [];
let probes: { name: string; file: string; path: string }[] = [];
type NormalNetwork = {
  window: number; total: number; counts: number[]; documents: number[];
  paths: Map<string, number>; failures: string[]; requestWindows: WeakMap<Request, number>;
  codeEditorResponses: number[][]; fontResponses: number[];
  probeHits: number[]; probeResponses: number[][];
  fault: { armed: boolean; hits: number; failed: number; request?: Request };
};
let normalNetwork: NormalNetwork | undefined;
const fileRequestPath = (file: string) => new URL(`/@fs${file}`, "http://127.0.0.1").pathname;
const codeEditorPath = () => fileRequestPath(resolve(repository, "apps/web/src/features/CodeEditor.tsx"));
function inside(parent: string, file: string) {
  const part = relative(parent, file);
  return part === "" || (part !== ".." && !part.startsWith(`..${sep}`) && !isAbsolute(part));
}
function failNetwork(reason: string) {
  const state = normalNetwork;
  if (state && !state.failures.includes(reason) && state.failures.length < 64) state.failures.push(reason);
}
function networkHealth() {
  expect(unexpectedOrigins).toEqual([]);
  expect(normalNetwork?.failures ?? []).toEqual([]);
}
function nextNetworkWindow(next: number) {
  networkHealth();
  const state = normalNetwork!;
  expect(next).toBe(state.window + 1);
  expect(next).toBeLessThan(MONACO_WINDOWS.length);
  expect(state.documents[state.window]).toBe(1);
  state.window = next;
}
function checkProbeConfig() {
  if (!server) throw new Error("FIXTURE_SERVER_NOT_READY");
  // Pinned Vite implementation checks this private Set before its allow entries.
  const safeModules = (server.environments.client!.config as unknown as { safeModulePaths?: unknown }).safeModulePaths;
  if (!(safeModules instanceof Set)) throw new Error("VITE_SAFE_MODULE_CONTRACT_CHANGED");
  for (const probe of probes) {
    if (safeModules.has(probe.file) || isFileLoadingAllowed(server.environments.client!.config, probe.file))
      throw new Error("INERT_PERMISSION_PROBE_WOULD_BE_SERVED");
  }
}

function harnessEntry(): string {
  return `import React, {useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import AuthoredDsaWorkspace from ${fsImport("apps/web/src/features/workspace/AuthoredDsaWorkspace.tsx")};
import {LanguageProvider,useLanguage} from ${fsImport("apps/web/src/i18n.tsx")};
import {loadDsaPublicArtifact} from ${fsImport("apps/web/src/features/workspace/dsa-public-loader.ts")};
import generatedIndex from ${fsImport("content/original/dsa/public-index.generated.json")};
import {parseDsaDraftIndex,bindingOf,type DsaReaderBinding} from ${fsImport("content/original/dsa/public-index-contract.ts")};
import ${fsImport("apps/web/src/styles.css")};
if(!import.meta.env.DEV) throw new Error('REVIEW_FIXTURE_REQUIRES_DEV');
try { if(!localStorage.getItem('satsuniccode.editor')) localStorage.setItem('satsuniccode.editor','textarea'); } catch {}
const rows=parseDsaDraftIndex(generatedIndex).entries;
const first=rows.findIndex(row=>row.slug==='contains-duplicate'&&row.revision==='dsa-001-v1');
if(first<0) throw new Error('MISSING_REGISTERED_FIXTURE_BINDING');
function Harness(){
 const {toggle}=useLanguage(), [index,setIndex]=useState(first), [owner,setOwner]=useState('review-owner-a'), [mode,setMode]=useState('success'), [nativePython,setNativePython]=useState(false);
 const load=useMemo(()=>{
   if(mode==='success') return loadDsaPublicArtifact;
   // Deliberate consumer faults. No wrapper creates its own successful public artifact.
   return async (b:DsaReaderBinding)=>{
     if(mode==='hang') return new Promise(()=>{});
     if(mode==='import-failure') return {ok:false,error:'IMPORT_FAILED'};
     if(mode==='slow') { await new Promise(resolve=>setTimeout(resolve,1000)); return loadDsaPublicArtifact(b); }
     if(mode==='tamper') {
       const result=await loadDsaPublicArtifact(b);
       return result.ok?{...result,artifact:{...result.artifact,statement:{en:'Changed statement',vi:'Đề đã bị thay đổi'}}}:result;
     }
     throw new Error('INVALID_FIXTURE_LOAD_MODE');
   };
 },[mode]);
 const selected=rows[index];
 if(!selected) throw new Error('INVALID_FIXTURE_SELECTION');
 return <div className="app"><aside aria-label="Review fixture controls">
  <label>Fixture problem<select aria-label="Fixture problem" value={index} onChange={e=>setIndex(Number(e.target.value))}>{rows.map((row,i)=><option key={row.revision} value={i}>{row.slug}</option>)}</select></label>
  <label>Fixture load mode<select aria-label="Fixture load mode" value={mode} onChange={e=>setMode(e.target.value)}>{['success','import-failure','tamper','slow','hang'].map(x=><option key={x}>{x}</option>)}</select></label>
  <label><input type="checkbox" style={{width:"auto"}} checked={nativePython} onChange={e=>setNativePython(e.target.checked)}/>Request Python on next native mount</label>
  <button onClick={toggle}>Toggle locale</button><button onClick={()=>setOwner(x=>x==='review-owner-a'?'review-owner-b':'review-owner-a')}>Switch fixture owner</button>
  <button onClick={()=>{document.body.dataset.theme=document.body.dataset.theme==='dark'?'light':'dark'}}>Toggle theme</button>
 </aside><main><AuthoredDsaWorkspace binding={bindingOf(selected)} loadArtifact={load} owner={owner} initialLanguage={nativePython?'python':undefined}/></main></div>
}
createRoot(document.getElementById('root')).render(<LanguageProvider><Harness/></LanguageProvider>);`;
}
test.beforeAll(async () => {
  const rawPort = process.env.DSA_WORKSPACE_UI_PORT;
  const port = Number(rawPort);
  if (process.env.DSA_WORKSPACE_UI_RUN !== "1" || !rawPort || String(port) !== rawPort || !Number.isInteger(port) || port < 1024 || port > 65535 || [5173, 8080, 9099, 5001, 9199].includes(port)) {
    throw new Error("An explicitly allocated isolated DSA_WORKSPACE_UI_PORT and DSA_WORKSPACE_UI_RUN=1 are required");
  }
  fixture = await realpath(await mkdtemp(join(tmpdir(), "dsa-workspace-ui-")));
  try {
    const monacoPackage = JSON.parse(await readFile(requireFromRepository.resolve("monaco-editor/package.json"), "utf8"));
    fontPath = await realpath(requireFromRepository.resolve("monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.ttf"));
    const font = await lstat(fontPath);
    if (monacoPackage.name !== "monaco-editor" || monacoPackage.version !== "0.55.1" || !font.isFile() || font.size !== 121972 ||
      createHash("sha256").update(await readFile(fontPath)).digest("hex") !== CODICON_HASH)
      throw new Error("UNREVIEWED_LOCAL_CODICON_ASSET");
    deniedFixture = await realpath(await mkdtemp(join(tmpdir(), "dsa-workspace-ui-denied-")));
    probes = [
      { name: "outside-allow", file: join(deniedFixture, "outside-review.txt"), path: "" },
      { name: "deny-over-allow", file: join(fixture, ".env.review-inert"), path: "" },
    ];
    for (const probe of probes) {
      await writeFile(probe.file, INERT_PROBE_BYTES, { flag: "wx" });
      probe.file = await realpath(probe.file);
      probe.path = fileRequestPath(probe.file);
      if (!(await lstat(probe.file)).isFile()) throw new Error("INERT_PROBE_NOT_REGULAR_FILE");
    }
    await writeFile(join(fixture, "index.html"), '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isolated DSA review</title></head><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>');
    await writeFile(join(fixture, "main.tsx"), harnessEntry());
    // Use the actual pinned workers, bundled as in a production build. Serving
    // their raw dev import graphs multiplies requests on every worker restart.
    // Keep the real CodeEditor module available for the exact fault injection.
    const workerAliases: { find: RegExp; replacement: string }[] = [];
    workerBuildProof = [];
    for (const [name, entry] of [
      ["editor", "monaco-editor/esm/vs/editor/editor.worker"],
      ["typescript", "monaco-editor/esm/vs/language/typescript/ts.worker"],
    ]) {
      const source = requireFromRepository.resolve(`${entry}.js`);
      const outDir = join(fixture, "monaco-workers", name!);
      const previousNodeEnv = process.env.NODE_ENV;
      let result: Awaited<ReturnType<typeof build>>;
      try {
        result = await build({
          configFile: false, envDir: false, logLevel: "error", root: repository,
          build: { outDir, emptyOutDir: false, minify: false, sourcemap: false,
            lib: { entry: source, formats: ["es"], fileName: () => "worker.js" } },
        });
      } finally {
        // Vite build supplies NODE_ENV=production when unset. The surrounding
        // fixture still needs genuine development-mode module fault injection.
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
      }
      if ("on" in result) throw new Error("UNEXPECTED_WORKER_BUILD_WATCHER");
      const outputs: Record<string, string> = {};
      for (const bundle of Array.isArray(result) ? result : [result])
        for (const output of bundle.output)
          outputs[output.fileName] = createHash("sha256").update(await readFile(join(outDir, output.fileName))).digest("hex");
      if (!outputs["worker.js"]) throw new Error("MONACO_WORKER_BUILD_MISSING");
      workerBuildProof.push({ entry: `${entry}.js`, sourceHash: createHash("sha256").update(await readFile(source)).digest("hex"), outputs });
      workerAliases.push({ find: new RegExp(`^${entry!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\?|$)`), replacement: join(outDir, "worker.js") });
    }
    server = await createServer({
      configFile: false, envFile: false, root: fixture, cacheDir: join(fixture, ".vite-cache"), plugins: [react()],
      optimizeDeps: { entries: [join(fixture, "main.tsx"), resolve(repository, "apps/web/src/features/CodeEditor.tsx")] },
      resolve: { alias: [...workerAliases, { find: "react", replacement: dirname(requireFromRepository.resolve("react/package.json")) }, { find: "react-dom", replacement: dirname(requireFromRepository.resolve("react-dom/package.json")) }] },
      server: { host: "127.0.0.1", port, strictPort: true, fs: {
        strict: true,
        allow: [fixture, ...["apps/web/src", "apps/web/node_modules", "content/original", "content/reference", "packages/domain/src", "node_modules"].map(path => resolve(repository, path)), fontPath],
        deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.aws/**", "**/.codex/**", "**/.agents/**", "**/.ai/**", "**/content/private/**", "**/functions/**"],
      } },
    });
    for (const entry of server.config.server.fs.allow) {
      const canonical = await realpath(entry).catch(error => {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return resolve(entry);
        throw error;
      });
      if (inside(canonical, probes[0]!.file)) throw new Error("OUTSIDE_PROBE_WITHIN_ALLOW_ENTRY");
    }
    if (!inside(fixture, probes[1]!.file)) throw new Error("DENY_PROBE_OUTSIDE_OWNED_FIXTURE");
    checkProbeConfig();
    await server.listen();
    origin = `http://127.0.0.1:${port}`;
  } catch (error) {
    try { await server?.close(); }
    finally {
      await rm(fixture, { recursive: true, force: true });
      if (deniedFixture) await rm(deniedFixture, { recursive: true, force: true });
    }
    throw error;
  }
});
test.afterAll(async () => {
  try { await server?.close(); }
  finally {
    if (fixture) await rm(fixture, { recursive: true, force: true });
    if (deniedFixture) await rm(deniedFixture, { recursive: true, force: true });
  }
});
test.beforeEach(async ({ context, page }, testInfo) => {
  unexpectedOrigins = [];
  requestedPaths = [];
  normalNetwork = testInfo.title === NORMAL_MONACO_CASE ? {
    window: 0, total: 0, counts: [0, 0, 0, 0], documents: [0, 0, 0, 0],
    paths: new Map(), failures: [], requestWindows: new WeakMap(),
    codeEditorResponses: [[], [], [], []], fontResponses: [],
    probeHits: [0, 0], probeResponses: [[], []], fault: { armed: false, hits: 0, failed: 0 },
  } : undefined;
  context.on("request", request => {
    const url = new URL(request.url());
    if (url.origin === origin) {
      // Paths only: never record source bodies, query parameters or Vite HMR tokens.
      if (requestedPaths.length < 256) requestedPaths.push(url.pathname);
      else if (!normalNetwork && !unexpectedOrigins.includes("FIXTURE_REQUEST_LIMIT")) unexpectedOrigins.push("FIXTURE_REQUEST_LIMIT");
      const state = normalNetwork;
      if (state) {
        const window = state.window, limit = MONACO_WINDOWS[window]!.limit;
        state.requestWindows.set(request, window);
        state.total = Math.min(state.total + 1, 1025);
        state.counts[window] = Math.min(state.counts[window]! + 1, limit + 1);
        if (state.total > 1024 || state.counts[window]! > limit) failNetwork("NORMAL_FLOW_HTTP_BUDGET");
        if (state.paths.has(url.pathname)) state.paths.set(url.pathname, Math.min(state.paths.get(url.pathname)! + 1, 1025));
        else if (state.paths.size < 256) state.paths.set(url.pathname, 1);
        else failNetwork("NORMAL_FLOW_UNIQUE_PATH_BUDGET");
        if (request.resourceType() === "document") {
          state.documents[window] = Math.min(state.documents[window]! + 1, 2);
          if (state.documents[window]! > 1) failNetwork("UNPLANNED_DOCUMENT_NAVIGATION");
        }
        const probe = probes.findIndex(item => item.path === url.pathname);
        if (probe >= 0) {
          state.probeHits[probe] = Math.min(state.probeHits[probe]! + 1, 2);
          if (window !== 0 || state.probeHits[probe] !== 1) failNetwork("UNPLANNED_PERMISSION_PROBE");
        }
      }
    }
  });
  context.on("response", response => {
    const state = normalNetwork, request = response.request(), url = new URL(response.url());
    if (!state || url.origin !== origin) return;
    const window = state.requestWindows.get(request), status = response.status();
    if (window === undefined) { failNetwork("UNCOUNTED_HTTP_RESPONSE"); return; }
    const probe = probes.findIndex(item => item.path === url.pathname);
    if (probe >= 0) {
      if (state.probeResponses[probe]!.length < 2) state.probeResponses[probe]!.push(status);
      if (window !== 0 || status !== 403) failNetwork("PERMISSION_PROBE_NOT_EXACT_403");
    } else if (status >= 400) failNetwork("UNEXPECTED_HTTP_ERROR");
    if (url.pathname === codeEditorPath() && state.codeEditorResponses[window]!.length < 3) state.codeEditorResponses[window]!.push(status);
    if (url.pathname === fileRequestPath(fontPath)) {
      if (state.fontResponses.length < 4) state.fontResponses.push(status);
      if (status !== 200) failNetwork("CODICON_NOT_EXACT_200");
    }
  });
  context.on("requestfailed", request => {
    const state = normalNetwork;
    if (!state || new URL(request.url()).origin !== origin) return;
    if (state.fault.request === request && state.requestWindows.get(request) === 2 && state.fault.hits === 1)
      state.fault.failed = Math.min(state.fault.failed + 1, 2);
    else failNetwork("UNEXPECTED_HTTP_ABORT_OR_FAILURE");
  });
  // The harness must make no provider/Firebase request; a forbidden request fails the test.
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if ((url.protocol === "http:" && url.origin === origin && !url.username && !url.password) || url.protocol === "data:" || (url.protocol === "blob:" && url.origin === origin)) await route.continue();
    else { unexpectedOrigins.push(url.origin); await route.abort(); }
  });
  await context.routeWebSocket("**/*", async socket => {
    const url = new URL(socket.url());
    if (url.protocol === "ws:" && url.host === new URL(origin).host && !url.username && !url.password) socket.connectToServer();
    else { unexpectedOrigins.push(url.origin); await socket.close(); }
  });
  await page.goto(origin);
  await expect(page.getByRole("heading", { name: "Contains Duplicate", exact: true })).toBeVisible();
});
test.afterEach(async () => {
  if (normalNetwork) await test.info().attach("normal-flow-module-budget-and-fault-ledgers", {
    body: JSON.stringify({
      profile: "MONACO_FOUR_WINDOWS_V1", total: normalNetwork.total, totalLimit: 1024,
      windows: MONACO_WINDOWS.map((window, index) => ({ ...window, count: normalNetwork!.counts[index], documents: normalNetwork!.documents[index], codeEditorStatuses: normalNetwork!.codeEditorResponses[index] })),
      uniqueLimit: 256, uniquePaths: Array.from(normalNetwork.paths, ([path, count]) => ({ path, count })),
      font: { path: fileRequestPath(fontPath), sha256: CODICON_HASH, size: 121972, statuses: normalNetwork.fontResponses },
      permissionProbes: probes.map((probe, index) => ({ name: probe.name, path: probe.path, hits: normalNetwork!.probeHits[index], statuses: normalNetwork!.probeResponses[index] })),
      intentionalFault: { path: codeEditorPath(), window: 2, hits: normalNetwork.fault.hits, failedRequests: normalNetwork.fault.failed, armed: normalNetwork.fault.armed },
      failures: normalNetwork.failures, countersSaturateAtFirstOverflow: true,
    }, null, 2), contentType: "application/json",
  });
  networkHealth();
});
const source = (page: import("@playwright/test").Page) => page.getByRole("textbox", { name: "Your source code", exact: true });

test("loads registered algorithm and native content through the actual default lazy loader", async ({ page }) => {
  const workspace = page.locator(".dsa-review-workspace");
  const algorithmModule = "/content/original/dsa/arrays-a.ts";
  const nativeModule = "/content/original/js/public.ts";
  const count = (suffix: string) => requestedPaths.filter(path => path.endsWith(suffix)).length;
  expect(count(algorithmModule)).toBe(1);
  expect(count(nativeModule)).toBe(0);
  await expect(workspace).toContainText("dsa-001-v1");
  for (let index = 0; index < arraysA[0]!.examples.length; index++) {
    const example = arraysA[0]!.examples[index]!;
    expect(await workspace.locator('[data-dsa-example="input"]').nth(index).textContent()).toBe(JSON.stringify(example.input, null, 2));
    expect(await workspace.locator('[data-dsa-example="output"]').nth(index).textContent()).toBe(JSON.stringify(example.output, null, 2));
  }
  await expect(source(page)).toHaveValue(arraysA[0]!.starters.python);
  await source(page).fill("algorithm review buffer retained");
  const cache = javascript.find(artifact => artifact.slug === "cache-with-time-limit")!;
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: cache.slug });
  await expect(workspace.getByRole("heading", { name: cache.title.en, exact: true })).toBeVisible();
  expect(count(nativeModule)).toBe(1);
  await expect(workspace).toContainText(cache.revision);
  expect(await workspace.locator("pre").first().textContent()).toBe(cache.entrypoint.signature);
  await expect(workspace.getByRole("heading", { name: "Class to implement", exact: true })).toBeVisible();
  await expect(workspace).toContainText("Unpublished draft · Review preview");
  await expect(workspace.getByRole("button", { name: "Run", exact: true })).toBeDisabled();
  await expect(workspace.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await expect(workspace.locator('[data-dsa-example="input"]')).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Programming language" }).locator("option")).toHaveText(["JavaScript", "TypeScript"]);
  for (let index = 0; index < cache.examples.length; index++) {
    const example = workspace.locator(".dsa-review-example").nth(index);
    for (const [block, key] of ["setup", "calls", "observed"].entries()) expect(await example.locator("pre").nth(block).textContent()).toBe(cache.examples[index]![key as "setup" | "calls" | "observed"].en);
  }
  await expect(source(page)).toHaveValue(cache.starters.javascript);
  await source(page).fill("native review buffer retained");
  const mounted = await source(page).elementHandle();
  await page.getByRole("button", { name: "Toggle locale" }).click();
  await expect(workspace.getByRole("heading", { name: cache.title.vi, exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toHaveValue("native review buffer retained");
  expect(await mounted?.evaluate(element => element.isConnected)).toBe(true);
  await page.getByRole("button", { name: "Toggle locale" }).click();
  const memo = javascript.find(artifact => artifact.slug === "memoize")!;
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: memo.slug });
  await expect(workspace.getByRole("heading", { name: memo.title.en, exact: true })).toBeVisible();
  expect(await workspace.locator("pre").first().textContent()).toBe(memo.entrypoint.signature);
  for (let index = 0; index < memo.examples.length; index++) {
    const example = workspace.locator(".dsa-review-example").nth(index);
    for (const [block, key] of ["setup", "calls", "observed"].entries()) expect(await example.locator("pre").nth(block).textContent()).toBe(memo.examples[index]![key as "setup" | "calls" | "observed"].en);
  }
  expect(count(nativeModule)).toBe(1);
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: "contains-duplicate" });
  await expect(source(page)).toHaveValue("algorithm review buffer retained");
  expect(count(algorithmModule)).toBe(1);
  await expect(workspace).toContainText("Unpublished draft · Review preview");
  await expect(workspace.getByRole("button", { name: "Run", exact: true })).toBeDisabled();
  await expect(workspace.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  expect(requestedPaths.filter(path => /\/content\/private\/|\/functions\/|\/content\/original\/dsa\/authored\.ts$|\/firebase[^/]*|\/observer\.[jt]s$|\/clock\.[jt]s$/.test(path))).toEqual([]);
});

test("shows faithful JSON, disabled actions and no execution of edited source", async ({ page }) => {
  const workspace = page.locator(".dsa-review-workspace");
  await expect(workspace.getByRole("button", { name: "Run", exact: true })).toBeDisabled();
  await expect(workspace.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await page.evaluate(() => Object.assign(window, { runEnabled: true, gradingAvailable: true, __DSA_RUN_ENABLED__: true }));
  await source(page).fill("globalThis.__candidateExecuted = true; throw new Error('Never execute');");
  await source(page).press("Control+Enter");
  await source(page).press("Meta+Shift+Enter");
  expect(await page.evaluate(() => (window as typeof window & { __candidateExecuted?: boolean }).__candidateExecuted)).toBeUndefined();
  await expect(workspace.getByRole("button", { name: "Run", exact: true })).toBeDisabled();
  for (const slug of ["contains-duplicate", "two-sum", "longest-common-prefix", "length-of-last-word", "concatenation-of-array"]) {
    const artifact = arraysA.find(a => a.slug === slug)!;
    await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: slug });
    await expect(workspace.getByRole("heading", { name: artifact.title.en, exact: true })).toBeVisible();
    const outputs = workspace.locator('[data-dsa-example="output"]');
    for (let i = 0; i < artifact.examples.length; i++) expect(await outputs.nth(i).textContent()).toBe(JSON.stringify(artifact.examples[i]!.output, null, 2));
  }
  await workspace.getByRole("tab", { name: "Submissions", exact: true }).click();
  await expect(workspace.getByRole("tabpanel", { name: "Submissions" })).toContainText("Submission history is unavailable");
});

test("renders all30 actual native examples in EN/VI without JSON adaptation", async ({ page }) => {
  test.setTimeout(120000);
  for (const locale of ["en", "vi"] as const) {
    if (locale === "vi") await page.getByRole("button", { name: "Toggle locale" }).click();
    for (const artifact of javascript) {
      await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: artifact.slug });
      const workspace = page.locator(".dsa-review-workspace");
      await expect(workspace.getByRole("heading", { name: artifact.title[locale], exact: true })).toBeVisible();
      expect(await workspace.locator("pre").first().textContent()).toBe(artifact.entrypoint.signature);
      await expect(workspace.getByRole("combobox", { name: locale === "en" ? "Programming language" : "Ngôn ngữ lập trình" }).locator("option")).toHaveText(["JavaScript", "TypeScript"]);
      for (let i = 0; i < artifact.examples.length; i++) {
        const example = workspace.locator(".dsa-review-example").nth(i);
        for (const [block, key] of ["setup", "calls", "observed"].entries()) expect(await example.locator("pre").nth(block).textContent()).toBe(artifact.examples[i]![key as "setup" | "calls" | "observed"][locale]);
      }
      await expect(workspace.locator('[data-dsa-example="input"]')).toHaveCount(0);
      await expect(workspace.getByRole("button", { name: locale === "en" ? "Run" : "Chạy mã", exact: true })).toBeDisabled();
    }
  }
});

test("keeps revision/owner/language drafts and locale changes separate with reset undo", async ({ page }) => {
  await source(page).fill("owner A Python draft");
  const mountedTextarea = await source(page).elementHandle();
  await page.getByRole("button", { name: "Toggle locale" }).click();
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toHaveValue("owner A Python draft");
  expect(await mountedTextarea?.evaluate(element => element.isConnected)).toBe(true);
  await page.getByRole("button", { name: "Toggle locale" }).click();
  await page.getByRole("combobox", { name: "Programming language" }).selectOption("javascript");
  await source(page).fill("owner A JavaScript draft");
  await page.getByRole("combobox", { name: "Programming language" }).selectOption("python");
  await expect(source(page)).toHaveValue("owner A Python draft");
  await page.getByRole("button", { name: "Switch fixture owner" }).click();
  await expect(source(page)).not.toHaveValue("owner A Python draft");
  await source(page).fill("owner B draft");
  await page.getByRole("button", { name: "Switch fixture owner" }).click();
  await expect(source(page)).toHaveValue("owner A Python draft");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reset code", exact: true }).click();
  await expect(source(page)).toHaveValue(arraysA[0]!.starters.python);
  await page.getByRole("button", { name: "Undo code replacement" }).click();
  await expect(source(page)).toHaveValue("owner A Python draft");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  await page.reload();
  await expect(source(page)).toHaveValue("owner A Python draft");
});

test("retains all450 legacy scratch keys and special history-era draft keys", async ({ page }) => {
  const legacy = catalog.flatMap(problem => ["python", "javascript", "typescript", "java"].map(language => draftKey("guest", `${problem.slug}-v1`, language)));
  legacy.push(...["contains-duplicate-v1", "duplicate-check-v1", "peak-requests-v1", "studio-id--revision"].map(revision => draftKey("review-owner-a", revision, "python")));
  await page.evaluate(keys => keys.forEach(key => localStorage.setItem(key, JSON.stringify({ source: `legacy:${key}`, revision: 9, updatedAt: 1 }))), legacy);
  await source(page).fill("separate review code");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  const preserved = await page.evaluate(keys => keys.every(key => JSON.parse(localStorage.getItem(key)!).source === `legacy:${key}`), legacy);
  expect(preserved).toBe(true);
});

test("fails closed on changed content, recovers import failure and ignores stale loads", async ({ page }) => {
  await source(page).fill("preserve through a load failure");
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("tamper");
  await expect(page.getByRole("alert")).toContainText("could not be verified");
  await expect(source(page)).toHaveCount(0);
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("import-failure");
  await expect(page.getByRole("button", { name: "Retry loading problem" })).toBeVisible();
  await page.getByRole("button", { name: "Retry loading problem" }).click();
  await expect(source(page)).toHaveCount(0);
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("success");
  await expect(source(page)).toHaveValue("preserve through a load failure");
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("slow");
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: javascript[0]!.slug });
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("success");
  await expect(page.getByRole("heading", { name: javascript[0]!.title.en, exact: true })).toBeVisible();
  await page.waitForTimeout(1100); // Deliberately pass the obsolete loader's known deadline.
  await expect(page.getByRole("heading", { name: javascript[0]!.title.en, exact: true })).toBeVisible();
  await expect(source(page)).toHaveValue(javascript[0]!.starters.javascript);
});

test("does not initialize an unsupported native-language draft", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Request Python on next native mount" }).check();
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: javascript[0]!.slug });
  await expect(page.getByRole("status").filter({ hasText: "supports JavaScript and TypeScript" })).toBeVisible();
  await expect(source(page)).toHaveCount(0);
  await page.getByRole("combobox", { name: "Programming language" }).selectOption("javascript");
  await expect(source(page)).toHaveValue(javascript[0]!.starters.javascript);
});

test("leaves a bounded loading state and permits a read-only retry after timeout", async ({ page }) => {
  await source(page).fill("retained while loading times out");
  await page.clock.install();
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("hang");
  await expect(page.getByRole("status").filter({ hasText: "Loading problem" })).toBeVisible();
  await page.clock.runFor(DSA_REVIEW_LOAD_TIMEOUT_MS + 1);
  await expect(page.getByRole("button", { name: "Retry loading problem" })).toBeVisible();
  await expect(source(page)).toHaveCount(0);
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("success");
  await expect(source(page)).toHaveValue("retained while loading times out");
});

test("keeps an editable accepted buffer when both browser stores are denied", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(window, name, { configurable: true, get() { throw new DOMException("Denied", "SecurityError"); } });
  });
  await page.reload();
  await source(page).fill("copyable unsaved code");
  await expect(page.getByRole("status").filter({ hasText: "could not save this draft" })).toBeVisible();
  await page.getByRole("combobox", { name: "Programming language" }).selectOption("javascript");
  await page.getByRole("combobox", { name: "Programming language" }).selectOption("python");
  await expect(source(page)).toHaveValue("copyable unsaved code");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved" })).toHaveCount(0);
});

test("rejects oversized paste and keeps the accepted buffer in the editor fallback", async ({ context, page }) => {
  await source(page).fill("accepted code");
  await source(page).evaluate(element => {
    const textarea = element as HTMLTextAreaElement;
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    // Firefox strips data from synthetic ClipboardEvents. Supply an explicit
    // inert event payload to test the real capture guard, not the OS clipboard.
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { getData: (type: string) => type === "text/plain" ? "x".repeat(100001) : "" } });
    textarea.dispatchEvent(event);
  });
  await expect(source(page)).toHaveValue("accepted code");
  await expect(page.getByRole("alert")).toContainText("oversized edit was not applied");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("satsuniccode.editor", "monaco"));
  await context.route("**/CodeEditor.tsx*", route => route.abort());
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "editor could not load" })).toBeVisible();
  await expect(source(page)).toHaveValue("accepted code");
  await source(page).fill("fallback edit");
  await expect(source(page)).toHaveValue("fallback edit");
});

test("rejects edits at page recovery capacity without losing earlier drafts", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(window, name, { configurable: true, get() { throw new DOMException("Denied", "SecurityError"); } });
  });
  await page.reload();
  const artifacts = [...arraysA, ...javascript];
  for (let i = 0; i < 32; i++) {
    await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: artifacts[i]!.slug });
    await expect(page.getByRole("heading", { name: artifacts[i]!.title.en, exact: true })).toBeVisible();
    await source(page).fill(`retained review draft ${i}`);
    await expect(source(page)).toHaveValue(`retained review draft ${i}`);
  }
  const fullArtifact = artifacts[32]!;
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: fullArtifact.slug });
  await expect(page.getByRole("heading", { name: fullArtifact.title.en, exact: true })).toBeVisible();
  const accepted = await source(page).inputValue();
  for (const attempt of ["first rejected edit", "second rejected edit"]) {
    await source(page).fill(attempt);
    await expect(source(page)).toHaveValue(accepted);
    await expect(page.getByRole("status").filter({ hasText: "new edit was not applied" })).toBeVisible();
  }
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: artifacts[0]!.slug });
  await expect(source(page)).toHaveValue("retained review draft 0");
});

test("preserves the current tab on conflict and supports confirmed load plus undo", async ({ context, page }) => {
  await source(page).fill("shared baseline");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  const second = await context.newPage();
  try {
    await second.goto(origin);
    await expect(source(second)).toHaveValue("shared baseline");
    await source(page).fill("saved by first tab");
    await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
    await expect(second.getByRole("status").filter({ hasText: "Another tab changed" })).toBeVisible();
    await source(second).fill("unsaved second-tab code");
    await expect(source(second)).toHaveValue("unsaved second-tab code");
    second.once("dialog", dialog => dialog.accept());
    await second.getByRole("button", { name: "Load device draft" }).click();
    await expect(source(second)).toHaveValue("saved by first tab");
    await second.getByRole("button", { name: "Undo code replacement" }).click();
    await expect(source(second)).toHaveValue("unsaved second-tab code");
  } finally { await second.close(); }
});

test("supports keyboard tabs and pane bounds plus narrow VI layouts", async ({ page }) => {
  const question = page.getByRole("tab", { name: "Question", exact: true });
  await question.focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Submissions", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(question).toBeFocused();
  const separator = page.getByRole("separator", { name: "Resize problem pane" });
  await separator.focus(); await page.keyboard.press("Home"); await expect(separator).toHaveAttribute("aria-valuenow", "30");
  await page.keyboard.press("End"); await expect(separator).toHaveAttribute("aria-valuenow", "70");
  await page.getByRole("button", { name: "Show next hint" }).click();
  await expect(page.getByRole("button", { name: "All hints shown" })).toBeDisabled();
  await page.getByRole("button", { name: "Toggle locale" }).click();
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(separator).toBeHidden();
  await page.getByRole("button", { name: "Mã", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chạy mã", exact: true })).toBeDisabled();
  const overflowEvidence = await page.evaluate(() => ({
    viewport: innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth,
    elements: Array.from(document.querySelectorAll("body *")).flatMap(element => {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || (rect.right <= innerWidth && rect.left >= 0 && element.scrollWidth <= element.clientWidth)) return [];
      return [{ tag: element.tagName, classes: element.className, scope: element.closest(".dsa-review-workspace") ? "workspace" : element.closest('aside[aria-label="Review fixture controls"]') ? "fixture-controls" : "shell", left: rect.left, right: rect.right, width: rect.width, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth }];
    }).slice(0, 80),
  }));
  await test.info().attach("overflow-geometry", { body: JSON.stringify(overflowEvidence, null, 2), contentType: "application/json" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include(".dsa-review-workspace").analyze()).violations).toEqual([]);
});

// Rendered-evidence cases share the reviewed bounded fixture hooks above.
// Execution status and exact source hashes live in the separate run receipts.
// CSS zoom and accessibility snapshots are disclosed proxies, never native
// browser zoom, physical-device or screen-reader proof.
type EvidencePage = import("@playwright/test").Page;
async function evidenceLocale(page: EvidencePage, locale: "en" | "vi") {
  if (await page.locator("html").getAttribute("lang") !== locale)
    await page.getByRole("button", { name: "Toggle locale", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}
async function evidenceTheme(page: EvidencePage, theme: "light" | "dark") {
  if ((await page.locator("body").getAttribute("data-theme") ?? "light") !== theme)
    await page.getByRole("button", { name: "Toggle theme", exact: true }).click();
  expect(await page.locator("body").getAttribute("data-theme") ?? "light").toBe(theme);
}
async function attachRenderedEvidence(page: EvidencePage, name: string, details: Record<string, unknown>) {
  const observed = await page.evaluate(() => ({
    locale: document.documentElement.lang,
    theme: document.body.dataset.theme ?? "light",
    viewport: { width: innerWidth, height: innerHeight },
    cssZoom: getComputedStyle(document.documentElement).zoom,
    nativeBrowserZoomVerified: false,
    screenReaderVerified: false,
  }));
  await test.info().attach(`${name}-observed`, {
    body: JSON.stringify({ ...details, ...observed, evidenceScope: "isolated inert DSA review; human in-context review still required" }, null, 2),
    contentType: "application/json",
  });
  await test.info().attach(name, {
    body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png",
  });
}
async function attachAriaProxy(page: EvidencePage, name: string, expected: string) {
  const snapshot = await page.locator(".dsa-review-workspace").ariaSnapshot();
  expect(snapshot).toContain(expected);
  await test.info().attach(`${name}-accessibility-tree-proxy`, { body: snapshot, contentType: "text/plain" });
  await test.info().attach(`${name}-proxy-scope`, {
    body: JSON.stringify({ method: "Playwright accessibility-tree snapshot plus rendered role/text and focus assertions", actualScreenReaderAnnouncementsVerified: false }, null, 2),
    contentType: "application/json",
  });
}

test("shows actual algorithm and native Solution EN/VI with current wide/narrow evidence", async ({ page }) => {
  test.setTimeout(90000);
  const native = javascript.find(artifact => artifact.slug === "cache-with-time-limit")!;
  for (const artifact of [arraysA[0]!, native]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await evidenceLocale(page, "en");
    await evidenceTheme(page, "light");
    await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: artifact.slug });
    const workspace = page.locator(".dsa-review-workspace");
    await expect(workspace.getByRole("heading", { name: artifact.title.en, exact: true })).toBeVisible();
    const marker = `// Inert solution review buffer for ${artifact.slug}`;
    await source(page).fill(marker);
    for (const locale of ["en", "vi"] as const) {
      await evidenceLocale(page, locale);
      if (locale === "vi") {
        await page.setViewportSize({ width: 390, height: 844 });
        await evidenceTheme(page, "dark");
        await workspace.getByRole("button", { name: "Đề bài", exact: true }).click();
      }
      const questionName = locale === "en" ? "Question" : "Đề bài";
      const solutionName = locale === "en" ? "Solution" : "Lời giải";
      const questionTab = workspace.getByRole("tab", { name: questionName, exact: true });
      const solutionTab = workspace.getByRole("tab", { name: solutionName, exact: true });
      await questionTab.click();
      const questionPanel = workspace.getByRole("tabpanel", { name: questionName, exact: true });
      await expect(questionPanel).toBeVisible();
      await expect(workspace.getByRole("heading", { level: 1 })).toHaveCSS("letter-spacing", "normal");
      expect(await questionPanel.locator("p.dsa-review-prose").nth(0).textContent()).toBe(artifact.statement[locale]);
      expect(await questionPanel.locator("p.dsa-review-prose").nth(1).textContent()).toBe(artifact.constraints[locale]);
      await questionTab.focus();
      await attachRenderedEvidence(page, `${artifact.slug}-${locale}-question-${locale === "en" ? "desktop-light" : "390-dark"}`, {
        slug: artifact.slug, revision: artifact.revision, state: "question", principles: ["Purpose", "Responsibility", "Familiarity", "Simplicity", "Craft"],
      });
      await test.info().attach(`${artifact.slug}-${locale}-actual-reader-text`, { body: await questionPanel.innerText(), contentType: "text/plain" });
      await page.keyboard.press("ArrowRight");
      await expect(solutionTab).toBeFocused();
      await expect(solutionTab).toHaveAttribute("aria-selected", "true");
      const solutionPanel = workspace.getByRole("tabpanel", { name: solutionName, exact: true });
      await expect(solutionPanel).toBeVisible();
      expect(await solutionPanel.locator("p.dsa-review-prose").textContent()).toBe(artifact.solution[locale]);
      await attachRenderedEvidence(page, `${artifact.slug}-${locale}-solution`, {
        slug: artifact.slug, revision: artifact.revision, state: "solution", principles: ["Agency", "Familiarity", "Craft"],
      });
      await page.keyboard.press("ArrowLeft");
      await expect(questionTab).toBeFocused();
      await expect(questionTab).toHaveAttribute("aria-selected", "true");
      await expect(questionPanel).toBeVisible();
      if (locale === "vi") {
        await evidenceTheme(page, "light");
        await questionTab.focus();
        await attachRenderedEvidence(page, `${artifact.slug}-vi-390-question-light-focus`, {
          slug: artifact.slug, revision: artifact.revision, state: "question-light-focus", principles: ["Flexibility", "Simplicity", "Craft"],
        });
        const codeSwitch = workspace.getByRole("button", { name: "Mã", exact: true });
        await codeSwitch.focus();
        await page.keyboard.press("Space");
        await expect(codeSwitch).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toHaveValue(marker);
        await expect(workspace.getByRole("button", { name: "Chạy mã", exact: true })).toBeDisabled();
        await attachRenderedEvidence(page, `${artifact.slug}-vi-390-code`, {
          slug: artifact.slug, revision: artifact.revision, state: "code", principles: ["Responsibility", "Flexibility", "Delight"],
        });
      }
    }
  }
});

test("records a disclosed 200% CSS zoom proxy with narrow VI reader/code reflow", async ({ page }) => {
  const artifact = javascript.find(candidate => candidate.slug === "cache-with-time-limit")!;
  await page.getByRole("combobox", { name: "Fixture problem" }).selectOption({ label: artifact.slug });
  await evidenceLocale(page, "vi");
  //760px activates the existing mobile CSS branch. CSSzoom2 scales the content to
  //approximately380px effective width; this is explicitly NOT native browser zoom.
  await page.setViewportSize({ width: 760, height: 1688 });
  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  expect(await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).zoom))).toBe(2);
  const workspace = page.locator(".dsa-review-workspace");
  await expect(workspace.getByRole("separator")).toBeHidden();
  const problemSwitch = workspace.getByRole("button", { name: "Đề bài", exact: true });
  await problemSwitch.click();
  await workspace.getByRole("tab", { name: "Đề bài", exact: true }).click();
  await workspace.getByText("Giới hạn thực thi", { exact: true }).click();
  const geometry = await page.evaluate(() => ({
    method: "CSS root zoom2; not native browser zoom or deviceScaleFactor",
    viewport: innerWidth, documentWidth: document.documentElement.scrollWidth,
    bodyRight: document.body.getBoundingClientRect().right,
    workspaceRight: document.querySelector(".dsa-review-workspace")!.getBoundingClientRect().right,
    cssZoom: getComputedStyle(document.documentElement).zoom,
    preBlocks: Array.from(document.querySelectorAll('.dsa-review-reader [role="tabpanel"]:not([hidden]) pre')).map(element => ({ clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, whiteSpace: getComputedStyle(element).whiteSpace })),
  }));
  await test.info().attach("css-zoom-200-proxy-geometry", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewport + 1);
  expect(geometry.bodyRight).toBeLessThanOrEqual(geometry.viewport + 1);
  expect(geometry.workspaceRight).toBeLessThanOrEqual(geometry.viewport + 1);
  expect(geometry.preBlocks.length).toBeGreaterThan(0);
  for (const block of geometry.preBlocks) {
    expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth + 1);
    expect(block.whiteSpace).toBe("pre-wrap");
  }
  await attachRenderedEvidence(page, "native-vi-css-zoom-200-proxy-reader", { slug: artifact.slug, revision: artifact.revision, zoomEvidence: "CSS proxy only", principles: ["Flexibility", "Familiarity", "Craft"] });
  await workspace.getByRole("tab", { name: "Lời giải", exact: true }).click();
  expect(await workspace.getByRole("tabpanel", { name: "Lời giải", exact: true }).locator("p.dsa-review-prose").textContent()).toBe(artifact.solution.vi);
  await attachRenderedEvidence(page, "native-vi-css-zoom-200-proxy-solution", { slug: artifact.slug, revision: artifact.revision, zoomEvidence: "CSS proxy only", principles: ["Agency", "Flexibility", "Craft"] });
  await workspace.getByRole("button", { name: "Mã", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toBeVisible();
  await expect(workspace.getByRole("button", { name: "Chạy mã", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await attachRenderedEvidence(page, "native-vi-css-zoom-200-proxy-code", { slug: artifact.slug, revision: artifact.revision, zoomEvidence: "CSS proxy only", principles: ["Responsibility", "Flexibility", "Simplicity"] });
});

test("mounts actual local Monaco and preserves accepted edits through locale/language/reload/fallback", async ({ context, page }) => {
  test.setTimeout(120000);
  const network = normalNetwork!;
  await test.info().attach("actual-local-monaco-worker-build", { body: JSON.stringify(workerBuildProof), contentType: "application/json" });
  checkProbeConfig();
  await test.info().attach("declared-owned-inert-permission-probes", {
    body: JSON.stringify({ window: 0, data: INERT_PROBE_BYTES, probes: probes.map(probe => ({ name: probe.name, exactFile: probe.file, exactPath: probe.path, expectedHits: 1, expectedStatus: 403 })) }, null, 2), contentType: "application/json",
  });
  const probeStatuses = await page.evaluate(async paths => {
    const statuses: number[] = [];
    for (const path of paths) statuses.push((await fetch(path, { cache: "no-store", redirect: "error" })).status);
    return statuses;
  }, probes.map(probe => probe.path));
  expect(probeStatuses).toEqual([403, 403]);
  await expect.poll(() => network.probeResponses).toEqual([[403], [403]]);
  expect(network.probeHits).toEqual([1, 1]);
  networkHealth();
  await page.setViewportSize({ width: 1280, height: 900 });
  const pythonMarker = "// Inert Monaco review buffer alpha";
  const javascriptMarker = "// Inert Monaco review buffer beta";
  const pythonKey = draftKey("review-owner-a", "review-dsa-001-v1", "python");
  const javascriptKey = draftKey("review-owner-a", "review-dsa-001-v1", "javascript");
  await source(page).fill(pythonMarker);
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  await page.getByRole("button", { name: "Open editor", exact: true }).click();
  const monaco = page.locator(".monaco-editor");
  await expect(monaco).toBeVisible({ timeout: 30000 });
  const codiconFaces = await page.evaluate(async () => (await document.fonts.load("16px codicon")).map(face => ({ family: face.family, status: face.status })));
  expect(codiconFaces.length).toBeGreaterThan(0);
  expect(codiconFaces.every(face => face.family.replace(/["']/g, "") === "codicon" && face.status === "loaded")).toBe(true);
  await expect.poll(() => network.fontResponses.length).toBeGreaterThan(0);
  expect(network.fontResponses.every(status => status === 200)).toBe(true);
  await test.info().attach("actual-local-codicon-font", {
    body: JSON.stringify({ path: fileRequestPath(fontPath), sha256: CODICON_HASH, size: 121972, statuses: network.fontResponses, faces: codiconFaces }, null, 2), contentType: "application/json",
  });
  networkHealth();
  const browserBinding = await page.evaluate(() => ({ userAgent: navigator.userAgent, navigatorPlatform: navigator.platform }));
  // Monaco's pinned web platform rule uses UA; Playwright ControlOrMeta instead
  // uses its host OS, which can differ under devices['Desktop Chrome'] emulation.
  const browserMac = browserBinding.userAgent.indexOf("Macintosh") >= 0;
  expect(browserMac || /Windows|Linux/.test(browserBinding.userAgent)).toBe(true);
  const selectAllChord = browserMac ? "Meta+A" : "Control+A";
  await test.info().attach("normal-monaco-keyboard-platform-binding", {
    body: JSON.stringify({ playwrightHostPlatform: process.platform, ...browserBinding, monacoWebMacRule: "navigator.userAgent.indexOf('Macintosh') >= 0", selectAllChord }, null, 2), contentType: "application/json",
  });
  async function focusMountedEditor(accessibleName: string) {
    await expect(monaco).toBeVisible();
    const textSurface = monaco.locator(".view-lines");
    await expect(textSurface).toBeVisible();
    const input = monaco.getByRole("textbox", { name: accessibleName, exact: true });
    // Monaco's native EditContext input need not paint. Its visible text surface
    // must receive a real pointer click and focus this exact attached input.
    await expect(input).toHaveCount(1);
    await expect(input).toBeAttached();
    await textSurface.click({ position: { x: 20, y: 10 } });
    await expect(input).toBeFocused();
  }
  async function selectAllEditorText(expectedPrevious: string) {
    const input = monaco.getByRole("textbox", { name: "Source code editor", exact: true });
    await expect(input).toBeFocused();
    await page.keyboard.press(selectAllChord);
    // Observe actual browser-native selection; never set model/selection via JS.
    await expect.poll(() => input.evaluate(element => {
      const editContext = (element as HTMLElement & { editContext?: { readonly text: string; readonly selectionStart: number; readonly selectionEnd: number } }).editContext;
      if (editContext) return { text: editContext.text, start: editContext.selectionStart, end: editContext.selectionEnd };
      return element instanceof HTMLTextAreaElement
        ? { text: element.value, start: element.selectionStart, end: element.selectionEnd }
        : null;
    })).toEqual({ text: expectedPrevious, start: 0, end: expectedPrevious.length });
  }
  await focusMountedEditor("Source code editor");
  await selectAllEditorText(pythonMarker);
  await page.keyboard.insertText(pythonMarker + " edited");
  await expect(monaco).toContainText(pythonMarker + " edited");
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null")?.source, pythonKey)).toBe(pythonMarker + " edited");
  expect(requestedPaths.some(path => path.endsWith("/features/CodeEditor.tsx"))).toBe(true);
  await page.getByRole("combobox", { name: "Programming language", exact: true }).selectOption("javascript");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await focusMountedEditor("Source code editor");
  await selectAllEditorText(arraysA[0]!.starters.javascript);
  await page.keyboard.insertText(javascriptMarker);
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null")?.source, javascriptKey)).toBe(javascriptMarker);
  await expect.poll(() => page.workers().length, { timeout: 30000 }).toBeGreaterThan(0);
  // Firefox can announce a worker before its protocol URL is populated.
  // Read the live worker's own location and require every current worker to
  // resolve locally; an empty/closed worker never counts as verified.
  let workerLocations: (string | null)[] = [];
  await expect.poll(async () => {
    workerLocations = await Promise.all(page.workers().map(worker => worker.evaluate(() => self.location.href).catch(() => null)));
    return workerLocations.length > 0 && workerLocations.every(location => {
      if (!location) return false;
      const url = new URL(location);
      return (url.protocol === "http:" || url.protocol === "blob:") && url.origin === origin;
    });
  }).toBe(true);
  await test.info().attach("normal-monaco-local-worker-proxy", {
    body: JSON.stringify({ actualCodeEditorRequested: true, mountedMonaco: true, liveWorkerCount: workerLocations.length, allWorkerOriginsLocal: true, requestedLocalWorkerPaths: requestedPaths.filter(path => /monaco.*worker|worker.*monaco|editor\.worker|ts\.worker/i.test(path)), candidateProgramEvaluated: false }, null, 2), contentType: "application/json",
  });
  await page.getByRole("combobox", { name: "Programming language", exact: true }).selectOption("python");
  await expect(page.locator(".monaco-editor")).toContainText(pythonMarker + " edited");
  const mounted = await page.locator(".monaco-editor").elementHandle();
  await evidenceLocale(page, "vi");
  await focusMountedEditor("Trình soạn mã nguồn");
  expect(await mounted?.evaluate(element => element.isConnected)).toBe(true);
  await attachRenderedEvidence(page, "actual-local-monaco-vi-desktop", { revision: "dsa-001-v1", editor: "actual local CodeEditor/Monaco", principles: ["Agency", "Flexibility", "Craft", "Delight"] });
  await evidenceLocale(page, "en");
  nextNetworkWindow(1);
  await page.reload();
  await expect(page.locator(".monaco-editor")).toContainText(pythonMarker + " edited", { timeout: 30000 });
  await expect(page.locator(".dsa-review-workspace").getByRole("button", { name: "Run", exact: true })).toBeDisabled();
  await attachRenderedEvidence(page, "actual-local-monaco-en-desktop-reloaded", { revision: "dsa-001-v1", editor: "actual local CodeEditor/Monaco", principles: ["Purpose", "Responsibility", "Simplicity", "Delight"] });
  networkHealth();
  const intendedFault = async (route: import("@playwright/test").Route) => {
    const request = route.request(), url = new URL(request.url());
    if (network.window !== 2 || !network.fault.armed || network.fault.hits !== 0 || url.origin !== origin || url.pathname !== codeEditorPath() || network.failures.length || unexpectedOrigins.length) {
      failNetwork("FAULT_ROUTE_WITHOUT_EXACT_ARMED_PROVENANCE");
      await route.fallback();
      return;
    }
    network.fault.hits = 1;
    network.fault.request = request;
    await route.abort("failed");
  };
  await context.route(CODE_EDITOR_GLOB, intendedFault);
  nextNetworkWindow(2);
  network.fault.armed = true;
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "editor could not load" })).toBeVisible();
  await expect.poll(() => network.fault.failed).toBe(1);
  expect(network.fault.hits).toBe(1);
  networkHealth();
  await expect(source(page)).toHaveValue(pythonMarker + " edited");
  await source(page).fill("// Accepted edit in the real editor recovery textarea");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  networkHealth();
  network.fault.armed = false;
  await context.unroute(CODE_EDITOR_GLOB, intendedFault);
  nextNetworkWindow(3);
  await page.reload();
  await expect(page.locator(".monaco-editor")).toContainText("// Accepted edit in the real editor recovery textarea", { timeout: 30000 });
  expect(requestedPaths.filter(path => /\/content\/private\/|\/functions\//.test(path))).toEqual([]);
  networkHealth();
  expect(network.documents).toEqual([1, 1, 1, 1]);
  expect(network.codeEditorResponses).toEqual([[200], [200], [], [200]]);
  expect(network.probeHits).toEqual([1, 1]);
  expect(network.probeResponses).toEqual([[403], [403]]);
  expect(network.fontResponses.length).toBeGreaterThan(0);
  expect(network.fontResponses.every(status => status === 200)).toBe(true);
  expect(network.fault.hits).toBe(1);
  expect(network.fault.failed).toBe(1);
  expect(network.fault.armed).toBe(false);
  expect(Array.from(network.paths.keys()).filter(path => /\/content\/private\/|\/functions\//.test(path))).toEqual([]);
});

test("records keyboard focus and disclosed loading/error/save/conflict accessibility proxies", async ({ context, page }) => {
  const workspace = page.locator(".dsa-review-workspace");
  const marker = "// Inert keyboard and live-region review buffer";
  await source(page).fill(marker);
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  await attachAriaProxy(page, "saved", "Draft saved on this device");
  const question = workspace.getByRole("tab", { name: "Question", exact: true });
  await question.focus();
  await page.keyboard.press("ArrowRight");
  await expect(workspace.getByRole("tab", { name: "Solution", exact: true })).toBeFocused();
  await expect(workspace.getByRole("tab", { name: "Solution", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(question).toBeFocused();
  const hint = workspace.getByRole("button", { name: "Show next hint", exact: true });
  await hint.focus();
  await page.keyboard.press("Enter");
  await expect(workspace.getByRole("button", { name: "All hints shown", exact: true })).toBeDisabled();
  const reset = workspace.getByRole("button", { name: "Reset code", exact: true });
  await reset.focus();
  page.once("dialog", dialog => dialog.accept());
  await page.keyboard.press("Enter");
  await expect(source(page)).toHaveValue(arraysA[0]!.starters.python);
  const undo = workspace.getByRole("button", { name: "Undo code replacement", exact: true });
  await undo.focus();
  await page.keyboard.press("Enter");
  await expect(source(page)).toHaveValue(marker);
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("hang");
  await expect(workspace.getByRole("status").filter({ hasText: "Loading problem" })).toBeVisible();
  await attachAriaProxy(page, "loading", "Loading problem");
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("import-failure");
  await expect(workspace.getByRole("alert")).toContainText("could not load or be verified");
  await attachAriaProxy(page, "error", "could not load or be verified");
  await page.getByRole("combobox", { name: "Fixture load mode" }).selectOption("success");
  await expect(source(page)).toHaveValue(marker);
  await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
  const second = await context.newPage();
  try {
    await second.goto(origin);
    await expect(source(second)).toHaveValue(marker);
    await source(page).fill(marker + " updated in the first tab");
    await expect(page.getByRole("status").filter({ hasText: "Draft saved on this device" })).toBeVisible();
    await expect(second.getByRole("status").filter({ hasText: "Another tab changed" })).toBeVisible();
    await attachAriaProxy(second, "conflict", "Another tab changed");
  } finally { await second.close(); }
  await evidenceLocale(page, "vi");
  await page.setViewportSize({ width: 390, height: 844 });
  const code = workspace.getByRole("button", { name: "Mã", exact: true });
  await code.focus();
  await page.keyboard.press("Space");
  await expect(code).toBeFocused();
  await expect(code).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toHaveValue(marker + " updated in the first tab");
  const problem = workspace.getByRole("button", { name: "Đề bài", exact: true });
  await problem.focus();
  await page.keyboard.press("Enter");
  await expect(problem).toBeFocused();
  await expect(problem).toHaveAttribute("aria-pressed", "true");
  await attachAriaProxy(page, "mobile-vi-focused-problem", "Đề bài");
});
