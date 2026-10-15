// Actual publishing component; inert imports and dispatch. No cloud requests.
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, expect } from "@playwright/test";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
const root = process.cwd(),
  out = await mkdtemp(path.join(tmpdir(), "feedcode-canary-ui-"));
const source = JSON.parse(
  await readFile(
    "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
    "utf8",
  ),
);
const first = source.records[0].input.slug,
  next = source.records.find((r) => r.input.slug !== first).input.slug;
const records = source.records.filter((r) =>
  [first, next].includes(r.input.slug),
);
const m = {
  records,
  actorMapping: source.actorMapping.map(({ role, uidSha256 }) => ({
    role,
    uidSha256,
  })),
  actions: source.actions.filter((a) =>
    records.some((r) => r.id === a.command.id),
  ),
};
const modules = {
  "dsa-publishing-manifest": `const m=${JSON.stringify(m)};export const importEditorialManifest=async()=>m;export const sha256=async()=>m.actorMapping.find(a=>a.role===new URLSearchParams(location.search).get('actor')).uidSha256;`,
  "dsa-publishing-preflight": `export const importEditorialPreflight=async()=>({readTime:'Local inert baseline'});`,
  "dsa-publishing-journal": `export const readEditorialJournal=async()=>undefined;`,
  "dsa-publishing-client": `export const editorialDetail=async()=>{throw Error('No cloud detail calls');};`,
  "dsa-publishing-session": `export const state=window.__canaryFixture={calls:[]};export const dispatchEditorialCommand=()=>{throw Error('No dispatch');};export function runEditorialBatch(...args){state.calls.push({scope:args[5],first:args[1].records[0].input.slug});state.stopped=args[3];args[4](0,args[5]==='first-pair'?4:1800);return new Promise(resolve=>{state.finish=()=>{args[4](4,4);resolve();};});}`,
  "dsa-public-loader": `export const loadDsaPublicArtifact=async()=>({ok:true,artifact:{}});`,
  DsaProblemContent: `import React from 'react';export default()=>React.createElement('p',null,'Local preview boundary');`,
  firebase: `export const auth={app:{options:{projectId:'demo-canary-local'}}};`,
};
const entry = `import React from'react';import{createRoot}from'react-dom/client';import{LanguageProvider}from'/apps/web/src/i18n';import Studio from'/apps/web/src/studio/StudioDsaPublishing';import{state}from'/apps/web/src/studio/dsa-publishing-session';import'/apps/web/src/styles.css';import'/apps/web/src/studio/studio.css';createRoot(document.getElementById('root')).render(<LanguageProvider><main className="studio-canvas" style={{padding:24}}><Studio uid="local-actor" access={{active:true,expiresAtMs:Date.now()+600000}}/><button onClick={()=>state.finish?.()}>Fixture finish</button></main></LanguageProvider>);`;
const server = await createServer({
  root,
  configFile: false,
  cacheDir: path.join(out, "vite-cache"),
  plugins: [
    react(),
    {
      name: "inert-canary-ui",
      enforce: "pre",
      resolveId(id, importer) {
        if (id === "/canary-entry.tsx" || id === root + "/canary-entry.tsx")
          return root + "/canary-entry.tsx";
        const name = id.split("/").at(-1);
        if (
          (importer?.includes("/apps/web/src/") ||
            id === "/apps/web/src/studio/dsa-publishing-session") &&
          Object.hasOwn(modules, name)
        )
          return "\0canary-" + name;
      },
      load(id) {
        if (id === root + "/canary-entry.tsx") return entry;
        if (id.startsWith("\0canary-"))
          return modules[id.slice("\0canary-".length)];
      },
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/canary-fixture")) {
            res.setHeader("Content-Type", "text/html");
            res.end(
              '<html><body data-theme="light"><div id="root"></div><script type="module" src="/canary-entry.tsx"></script></body></html>',
            );
          } else next();
        });
      },
    },
  ],
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser;
const results = [];
try {
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true });
  for (const locale of ["en", "vi"])
    for (const width of [390, 1280])
      for (const actor of ["author-editor", "independent-reviewer-publisher"]) {
        const context = await browser.newContext({
          viewport: { width, height: 1000 },
          serviceWorkers: "block",
        });
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.route("**/*", (route) =>
          new URL(route.request().url()).origin === new URL(origin).origin
            ? route.continue()
            : route.abort(),
        );
        await page.addInitScript(
          (locale) => localStorage.setItem("satsuniccode.locale", locale),
          locale,
        );
        await page.goto(origin + "canary-fixture?actor=" + actor);
        await page
          .getByRole("heading", {
            name: locale === "en" ? "DSA publishing" : "Biên tập DSA",
            exact: true,
          })
          .waitFor();
        await page
          .getByLabel(
            locale === "en" ? "Approved manifest" : "Manifest đã duyệt",
            { exact: true },
          )
          .setInputFiles({
            name: "local-inert.json",
            mimeType: "application/json",
            buffer: Buffer.from("{}"),
          });
        const canary = page.getByRole("button", {
          name:
            locale === "en"
              ? "Process first problem pair only"
              : "Chỉ xử lý cặp bài đầu tiên",
          exact: true,
        });
        await canary.waitFor();
        assert(await canary.isDisabled());
        await page
          .getByLabel(
            locale === "en"
              ? "CI reconciliation packet"
              : "Packet đối soát từ CI",
            { exact: true },
          )
          .setInputFiles({
            name: "local-inert-preflight.json",
            mimeType: "application/json",
            buffer: Buffer.from("{}"),
          });
        await page.getByRole("checkbox").check();
        await expect(canary).toBeEnabled();
        await page
          .getByRole("combobox")
          .selectOption(records.find((r) => r.input.slug === next).id);
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${actor}-ready.png`),
        });
        assert.deepEqual(
          (await new AxeBuilder({ page }).include("button").analyze())
            .violations,
          [],
        );
        await canary.focus();
        await page.keyboard.press("Enter");
        await expect(canary).toBeDisabled();
        await page
          .getByRole("status")
          .filter({ hasText: /0\s*\/\s*4/ })
          .waitFor();
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${actor}-pending.png`),
        });
        assert.deepEqual(
          await page.evaluate(() => window.__canaryFixture.calls),
          [{ scope: "first-pair", first }],
        );
        await page
          .getByRole("button", {
            name:
              locale === "en"
                ? "Pause after current command"
                : "Dừng sau lệnh hiện tại",
            exact: true,
          })
          .click();
        assert(await page.evaluate(() => window.__canaryFixture.stopped()));
        await page
          .getByRole("button", { name: "Fixture finish", exact: true })
          .click();
        await expect(canary).toBeEnabled();
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
        assert.deepEqual(errors, []);
        results.push({
          locale,
          width,
          actor,
          status: "PASS",
          dispatch: "INERT",
          checks: [
            "preflight and confirmation gating",
            "first-pair scope despite another preview selection",
            "keyboard",
            "pending disabled",
            "pause preserved",
            "no overflow",
          ],
        });
        await context.close();
      }
  await writeFile(
    path.join(out, "results.json"),
    JSON.stringify(
      { status: "PASS", production: "NOT_RUN", results },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify({ out, results }));
} finally {
  await browser?.close();
  await server.close();
}
