// Inert provider boundary; actual session, button, locale and toast components.
// No Firebase/GIS request, credential or production identity is used.
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, expect } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
const root = process.cwd();
const out = process.env.AUTH_UI_EVIDENCE
  ? path.resolve(process.env.AUTH_UI_EVIDENCE)
  : await mkdtemp(path.join(tmpdir(), "feedcode-google-auth-ui-"));
if (process.env.AUTH_UI_EVIDENCE) await mkdir(out, { recursive: false });
const stub = `
let observer;export const state={count:0,settle:null};
export class GoogleAuthProvider {setCustomParameters(p){state.parameters=p;}static credential(){throw Error('GIS exchange forbidden in this fixture');}}
export function onAuthStateChanged(auth,fn){observer=fn;fn(null);return()=>{observer=null;};}
export function signInWithPopup(){state.count++;return new Promise((yes,no)=>{state.settle=(kind)=>kind==='cancel'?no({code:'auth/popup-closed-by-user'}):kind==='blocked'?no({code:'auth/popup-blocked'}):kind==='error'?no({code:'auth/network-request-failed'}):yes({user:{uid:'not-yet-observed'}});});}
export function signInWithCredential(){throw Error('No GIS calls allowed');}
export async function signOut(){observer?.(null);}
export function observe(){observer?.({uid:'synthetic-local-only',isAnonymous:false,providerData:[{providerId:'google.com'}]});}
`;
const entry = `import React from 'react';import{createRoot}from'react-dom/client';
import{LanguageProvider,useLanguage,text}from'/apps/web/src/i18n';
import{SessionProvider,useAccountControls,useSession}from'/apps/web/src/session';
import{ToastProvider}from'/apps/web/src/hooks/useToastNotice';
import GoogleAction from'/apps/web/src/components/GoogleAction';
import OneTapController from'/apps/web/src/components/OneTapController';
import{state,observe}from'auth-fixture';import'/apps/web/src/styles.css';
function View(){const{t}=useLanguage(),u=useSession(),c=useAccountControls();return <main style={{maxWidth:480,padding:24}}><h1>{t(text('Mở Studio','Open Studio'))}</h1><div><textarea aria-label="Retained draft" defaultValue="keep this draft"/></div><section aria-label="Sign-in component"><GoogleAction>{t(text('Đăng nhập bằng Google','Sign in with Google'))}</GoogleAction></section><aside style={{marginTop:24}}><output aria-label="Session state">{u?'authenticated':'guest'}</output><button onClick={()=>state.settle?.('cancel')}>Fixture cancel</button><button onClick={()=>state.settle?.('blocked')}>Fixture blocked</button><button onClick={()=>state.settle?.('error')}>Fixture error</button><button onClick={()=>state.settle?.('success')}>Fixture popup resolves</button><button onClick={observe}>Fixture auth observer</button><button onClick={()=>c.logout()}>Fixture logout</button><output aria-label="Popup count">{state.count}</output></aside></main>}
createRoot(document.getElementById('root')).render(<LanguageProvider><ToastProvider><SessionProvider><OneTapController/><View/></SessionProvider></ToastProvider></LanguageProvider>);`;
const server = await createServer({
  configFile: false,
  root,
  publicDir: path.join(root, "apps/web/public"),
  plugins: [
    react(),
    {
      name: "inert-auth-boundary",
      enforce: "pre",
      resolveId(id, importer) {
        if (id === "firebase/auth" || id === "auth-fixture")
          return "\0auth-fixture";
        if (
          importer?.includes("/apps/web/src/") &&
          /^(\.\/|\.\.\/)firebase$/.test(id)
        )
          return "\0firebase-fixture";
        if (
          importer?.includes("/apps/web/src/") &&
          /^(\.\/|\.\.\/)analytics$/.test(id)
        )
          return "\0analytics-fixture";
      },
      load(id) {
        if (id === "\0auth-fixture") return stub;
        if (id === "\0firebase-fixture")
          return `export const auth={app:{options:{projectId:'satsuniccode'}},emulatorConfig:null};export const authReady=Promise.resolve();export const googleClientId='';export const googleOneTapReady=true;`;
        if (id === "\0analytics-fixture")
          return "export const trackAction=()=>{};export const trackOutcome=()=>{};";
      },
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/auth-fixture")) {
            res.setHeader("Content-Type", "text/html");
            res.end(
              '<html><body data-theme="' +
                (req.url?.includes("theme=dark") ? "dark" : "light") +
                '"><div id="root"></div><script type="module" src="/@vite/client"></script><script type="module" src="/auth-entry.tsx"></script></body></html>',
            );
          } else next();
        });
      },
      transformIndexHtml() {},
    },
    {
      name: "entry",
      resolveId(id) {
        if (id === "/auth-entry.tsx" || id === root + "/auth-entry.tsx")
          return root + "/auth-entry.tsx";
      },
      load(id) {
        if (id === root + "/auth-entry.tsx") return entry;
      },
    },
  ],
  server: { host: "127.0.0.1", port: 0, hmr: false },
  cacheDir: path.join(out, "vite-cache"),
});
let browser;
const results = [];
try {
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true });
  for (const locale of ["en", "vi"])
    for (const width of [390, 1280])
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          serviceWorkers: "block",
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.route("**/*", (route) =>
          new URL(route.request().url()).origin === new URL(origin).origin
            ? route.continue()
            : route.abort(),
        );
        await page.addInitScript((locale) => {
          localStorage.setItem("satsuniccode.locale", locale);
          if (location.search.includes("auto=1"))
            sessionStorage.removeItem("satsuniccode.one-tap-suppressed");
          else
            sessionStorage.setItem("satsuniccode.one-tap-suppressed", "true");
        }, locale);
        await page.goto(origin + "auth-fixture?theme=" + theme);
        const button = page.getByRole("button", {
          name:
            locale === "en" ? "Sign in with Google" : "Đăng nhập bằng Google",
          exact: true,
        });
        await button.waitFor();
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${theme}-idle.png`),
        });
        await page.getByLabel("Retained draft").fill("edited local draft");
        await button.focus();
        await page.keyboard.press("Enter");
        assert(
          await page
            .getByRole("button", {
              name: locale === "en" ? "Signing in…" : "Đang đăng nhập…",
              exact: true,
            })
            .isDisabled(),
        );
        await page.locator("span[role=status]").waitFor();
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${theme}-pending.png`),
        });
        await page
          .getByRole("button", { name: "Fixture cancel", exact: true })
          .click();
        await button.waitFor();
        assert(await button.isEnabled());
        assert.equal(await page.getByRole("alert").count(), 0);
        assert.equal(
          await page.getByLabel("Retained draft").inputValue(),
          "edited local draft",
        );
        await button.click();
        await page
          .getByRole("button", { name: "Fixture blocked", exact: true })
          .click();
        await page.getByRole("alert").waitFor();
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${theme}-blocked.png`),
        });
        await button.click();
        await page
          .getByRole("button", { name: "Fixture error", exact: true })
          .click();
        await page.getByRole("alert").waitFor();
        await page.screenshot({
          path: path.join(out, `${locale}-${width}-${theme}-error.png`),
        });
        assert.deepEqual(
          (
            await new AxeBuilder({ page })
              .include('[aria-label="Sign-in component"]')
              .analyze()
          ).violations,
          [],
        );
        await button.click();
        await page
          .getByRole("button", { name: "Fixture popup resolves", exact: true })
          .click();
        await button.waitFor();
        assert.equal(
          await page.getByLabel("Session state").textContent(),
          "guest",
        );
        await page
          .getByRole("button", { name: "Fixture auth observer", exact: true })
          .click();
        await page
          .getByLabel("Session state")
          .filter({ hasText: "authenticated" })
          .waitFor();
        await page
          .getByRole("button", { name: "Fixture logout", exact: true })
          .click();
        await page
          .getByLabel("Session state")
          .filter({ hasText: "guest" })
          .waitFor();
        assert.equal(
          await page.getByLabel("Retained draft").inputValue(),
          "keep this draft",
        );
        assert.equal(
          await page.evaluate(() =>
            sessionStorage.getItem("satsuniccode.one-tap-suppressed"),
          ),
          "true",
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
        assert.deepEqual(errors, []);
        await page.goto(origin + "auth-fixture?auto=1&theme=" + theme);
        await page
          .getByText(
            locale === "en"
              ? "Google sign-in suggestion did not complete. Use the sign-in button to try again."
              : "Chưa đăng nhập được bằng gợi ý Google. Dùng nút đăng nhập để thử lại.",
            { exact: true },
          )
          .waitFor();
        await expect(page.locator(".satsunic-toast")).toHaveCSS("opacity", "1");
        assert.deepEqual(
          (await new AxeBuilder({ page }).include(".satsunic-toast").analyze())
            .violations,
          [],
        );
        await page.screenshot({
          path: path.join(
            out,
            `${locale}-${width}-${theme}-automatic-fallback.png`,
          ),
        });
        await page
          .getByRole("button", {
            name:
              locale === "en" ? "Sign in with Google" : "Đăng nhập bằng Google",
            exact: true,
          })
          .click();
        await page
          .getByRole("button", { name: "Fixture cancel", exact: true })
          .click();
        assert.deepEqual(errors, []);
        results.push({
          locale,
          width,
          theme,
          status: "PASS",
          checks: [
            "actual click popup",
            "pending disabled",
            "cancel retry",
            "blocked retry",
            "error retry",
            "observer-only success",
            "logout suppression",
            "draft retained",
            "no overflow",
            "automatic One Tap failure retains explicit popup path",
            "scoped axe scan",
            "keyboard activation",
          ],
          errors,
        });
        await context.close();
      }
  await writeFile(
    path.join(out, "results.json"),
    JSON.stringify(
      {
        status: "PASS",
        provider: "INERT_LOCAL_BOUNDARY_NOT_REAL_OAUTH",
        results,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify({ out, results }));
} finally {
  await browser?.close();
  await server.close();
}
