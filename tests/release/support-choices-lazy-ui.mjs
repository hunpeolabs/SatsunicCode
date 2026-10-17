// Imported production component + hook; only callable transport is synthetic.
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
    "apps/web/src/studio/StudioSupport.tsx",
    "apps/web/src/studio/components/Management.tsx",
    "apps/web/src/studio/api.ts",
    "tests/release/support-choices-lazy-ui.mjs",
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
  fixture: "ACTUAL_COMPONENT_AND_HOOK_MOCK_CALLABLE_TRANSPORT",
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
const entry = `import React,{useState} from 'react';import{createRoot}from'react-dom/client';import{createMemoryRouter,RouterProvider}from'react-router-dom';
import{LanguageProvider}from'/apps/web/src/i18n';import StudioSupport from'/apps/web/src/studio/StudioSupport';
import'/apps/web/src/styles.css';import'/apps/web/src/studio/studio.css';
const pending=[];window.__supportFixture={invalid:0,submits:0,calls:[],call(name,data){this.calls.push(name);if(name==='listOwnSupportCases')return Promise.resolve({items:[],cursor:null});if(!['listOwnProjectWork','getOwnVersionedProgress'].includes(name))return Promise.reject(Error('UNEXPECTED_CALL:'+name));return new Promise((resolve,reject)=>pending.push({name,resolve,reject}));},settle(mode='success',tag='Current'){for(const p of pending.splice(0)){const outcome=typeof mode==='object'?mode[p.name]:mode;if(outcome!=='success'&&outcome!=='empty'){p.reject({code:outcome});continue;}const items=outcome==='empty'?[]:[{versionKey:tag+'-'+p.name,title:tag+' '+p.name,track:'dsa'}];const page={items,cursor:null};p.resolve(p.name==='getOwnVersionedProgress'?{enrollments:page}:page);}},count(){return this.calls.filter(n=>n!=='listOwnSupportCases').length;}};
document.addEventListener('invalid',()=>window.__supportFixture.invalid++,true);document.addEventListener('submit',()=>window.__supportFixture.submits++,true);
function Fixture(){const[owner,setOwner]=useState(0);return <main className="studio-shell"><section className="studio-main"><button id="owner" onClick={()=>setOwner(n=>n+1)}>Change fixture owner</button><output id="owner-id">{owner}</output><StudioSupport key={owner} learner/></section></main>}
const router=createMemoryRouter([{path:'*',element:<LanguageProvider><Fixture/></LanguageProvider>}],{initialEntries:['/progress'+location.search]});createRoot(document.getElementById('root')).render(<React.StrictMode><RouterProvider router={router}/></React.StrictMode>);`;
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
async function journey(engine, locale, viewport) {
  const row = { engine, locale, viewport, status: "RUNNING", checks: [] };
  receipt.results.push(row);
  const errors = [],
    blocked = [];
  context = await browser.newContext({ viewport, serviceWorkers: "block" });
  context.setDefaultTimeout(6000);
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
  await context.tracing.start({
    screenshots: true,
    snapshots: true,
    sources: false,
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("WebSocket"))
      errors.push(m.text());
  });
  const vi = locale === "vi",
    prefix = engine + "-" + locale + "-" + viewport.width;
  const count = () => page.evaluate(() => window.__supportFixture.count());
  const settle = (mode = "success", tag = "Current") =>
    page.evaluate(
      ([m, t]) => window.__supportFixture.settle(m, t),
      [mode, tag],
    );
  try {
    await page.goto(origin + "/support-fixture?lang=" + locale);
    await expect(page).toHaveTitle("Support disclosure regression");
    await expect(
      page.getByRole("heading", {
        name: vi ? "Hỗ trợ học viên" : "Learner support",
      }),
    ).toBeVisible();
    await expect(page.locator("main .studio-table-wrap")).toBeVisible();
    const detail = page.locator("details.studio-panel"),
      summary = detail.locator("summary");
    await expect(detail).not.toHaveAttribute("open", "");
    assert.equal(await count(), 0, "CLOSED_FORM_MUST_NOT_REQUEST_CHOICES");
    await expect(detail.locator("[role=status]")).toHaveCount(0);
    row.checks.push("closed-no-choice-reads");
    if (phase === "baseline") return;
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(detail).toHaveAttribute("open", "");
    await expect.poll(count).toBe(2);
    await expect(detail.getByRole("status")).toBeVisible();
    row.checks.push("native-keyboard-open-loading");
    await page.screenshot({
      path: path.join(out, prefix + "-loading.png"),
      fullPage: true,
    });
    await settle();
    const select = detail.getByRole("combobox", {
      name: vi ? /^Nội dung đang học/ : /^Learning version/,
    });
    await expect(select.locator("option")).toHaveCount(3);
    await select.selectOption("Current-getOwnVersionedProgress");
    const message = detail.getByRole("textbox", {
      name: vi ? /^Bạn gặp vấn đề gì/ : /^What went wrong/,
    });
    await message.fill("Synthetic support draft");
    await summary.click();
    await expect(detail).not.toHaveAttribute("open", "");
    await summary.click();
    await expect(message).toHaveValue("Synthetic support draft");
    await expect(select).toHaveValue("Current-getOwnVersionedProgress");
    assert.equal(await count(), 2);
    row.checks.push("draft-selection-retained-no-reload");
    await page.screenshot({
      path: path.join(out, prefix + "-ready.png"),
      fullPage: true,
    });
    async function reset() {
      const old = await page.locator("#owner-id").textContent();
      await page.locator("#owner").click();
      await expect(page.locator("#owner-id")).not.toHaveText(old);
      await expect(detail).not.toHaveAttribute("open", "");
      await expect(detail.locator("textarea")).toHaveValue("");
      await expect(
        detail.locator("select").first().locator("option"),
      ).toHaveCount(1);
    }
    // Closing with an outstanding read must retain its completion on reopening.
    await reset();
    let before = await count();
    await summary.click();
    await expect.poll(count).toBe(before + 2);
    await summary.click();
    await settle("success", "Pending");
    await summary.click();
    await expect(select.locator("option")).toHaveCount(3);
    await expect(select.locator("option").nth(1)).toContainText("Pending");
    assert.equal(await count(), before + 2);
    row.checks.push("closed-pending-completion-retained");
    // A remounted owner must reject completion from the old component instance.
    await reset();
    before = await count();
    await summary.click();
    await expect.poll(count).toBe(before + 2);
    await reset();
    await settle("success", "OLD_OWNER");
    await summary.click();
    await expect.poll(count).toBe(before + 4);
    await expect(select.locator("option")).toHaveCount(1);
    await settle("success", "New");
    await expect(select.locator("option")).toHaveCount(3);
    await expect(detail).not.toContainText("OLD_OWNER");
    row.checks.push("keyed-owner-reset-late-result-fenced");
    for (const code of ["unavailable", "studio/offline", "permission-denied"]) {
      await reset();
      before = await count();
      await summary.click();
      await expect.poll(count).toBe(before + 2);
      await settle(code);
      await expect(detail.getByRole("alert")).toContainText(
        code === "permission-denied"
          ? vi
            ? "Bạn không có quyền"
            : "You do not have access"
          : vi
            ? "Chưa tải được dữ liệu"
            : "Data could not be loaded",
      );
      await expect(select.locator("option")).toHaveCount(1);
      await page.screenshot({
        path: path.join(out, prefix + "-" + code.replace("/", "-") + ".png"),
        fullPage: true,
      });
      await detail
        .getByRole("button", { name: vi ? "Thử lại" : "Retry", exact: true })
        .click();
      await expect.poll(count).toBe(before + 4);
      await settle("empty");
      await expect(detail.getByRole("alert")).toHaveCount(0);
      await expect(detail.getByRole("status")).toHaveCount(0);
      await expect(select.locator("option")).toHaveCount(1);
      row.checks.push(code + "-retry-empty");
    }
    await reset();
    before = await count();
    await summary.click();
    await expect.poll(count).toBe(before + 2);
    await settle(
      { listOwnProjectWork: "success", getOwnVersionedProgress: "unavailable" },
      "Partial",
    );
    await expect(select.locator("option")).toHaveCount(2);
    await select.selectOption("Partial-listOwnProjectWork");
    await message.fill("Valid synthetic support draft");
    await detail
      .getByRole("button", { name: vi ? "Thử lại" : "Retry", exact: true })
      .click();
    await expect.poll(count).toBe(before + 4);
    await expect(message).toHaveValue("Valid synthetic support draft");
    await settle("success", "Partial");
    await expect(select).toHaveValue("Partial-listOwnProjectWork");
    row.checks.push("valid-form-retry-keeps-draft-selection");
    assert.deepEqual(
      await page.evaluate(() => ({
        invalid: window.__supportFixture.invalid,
        submits: window.__supportFixture.submits,
      })),
      { invalid: 0, submits: 0 },
      "RETRY_MUST_NOT_SUBMIT_OR_VALIDATE_FORM",
    );
    await page.addStyleTag({ content: "html{font-size:200%}" });
    await expect(summary).toBeVisible();
    await page.screenshot({
      path: path.join(out, prefix + "-large-text.png"),
      fullPage: true,
    });
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(detail).not.toHaveAttribute("open", "");
    await page.keyboard.press("Enter");
    await expect(detail).toHaveAttribute("open", "");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      "LARGE_TEXT_HORIZONTAL_OVERFLOW",
    );
    row.checks.push(
      "large-text-native-disclosure",
      "retry-no-form-submission-or-validation",
    );
    assert.deepEqual(errors, [], "PAGE_CONSOLE_ERRORS");
    assert.deepEqual(blocked, [], "UNEXPECTED_EXTERNAL_NETWORK");
    row.status = "PASSED";
  } catch (error) {
    row.status = "FAILED";
    row.error = String(error.message).slice(0, 2500);
    await page
      .screenshot({
        path: path.join(out, prefix + "-failed.png"),
        fullPage: true,
      })
      .catch(() => {});
    throw error;
  } finally {
    row.errors = errors;
    row.blocked = blocked;
    await bounded(
      context.tracing.stop({ path: path.join(out, prefix + ".zip") }),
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
        name: "support-transport-fixture",
        enforce: "pre",
        resolveId(id) {
          if (id === "/support-entry.tsx" || id === root + "/support-entry.tsx")
            return root + "/support-entry.tsx";
        },
        load(id) {
          if (id === root + "/support-entry.tsx") return entry;
          if (id === root + "/" + sourcePaths[2]) return api;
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
        for (const locale of phase === "baseline" ? ["en"] : ["en", "vi"])
          for (const viewport of phase === "baseline"
            ? [{ width: 390, height: 844 }]
            : [
                { width: 390, height: 844 },
                { width: 1280, height: 900 },
              ])
            await journey(engine, locale, viewport);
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
