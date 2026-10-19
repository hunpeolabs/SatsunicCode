import { createRequire as createRuntimeRequire } from "node:module";
const { assertAllocation, artifactDirectory } = createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
/** Actual App/Studio/SDK + real onCall exports, synthetic isolated demo actors/pins only. */
import { test, expect } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import AxeBuilder from "@axe-core/playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
const root = process.cwd(),
  runtime = process.env.DSA_EDITORIAL_SDK_RUNTIME;
if (process.env.DSA_EDITORIAL_SDK_RUN !== "1") throw Error("OWNED_EDITORIAL_DEMO_REQUIRED");
assertAllocation(runtime, "editorial");
const origin = "http://127.0.0.1:28714",
  evidence = artifactDirectory(join(
    root,
    "docs/evidence/dsa-execution-ui-v1/studio-publishing",
    process.env.DSA_EDITORIAL_BROWSER ?? "chromium",
  ));
let server: ViteDevServer;
test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      (url.hostname === "127.0.0.1" &&
        ["28711", "28712", "28713", "28714"].includes(url.port)) ||
      (url.protocol === "https:" &&
        url.hostname === "apis.google.com" &&
        route.request().method() === "GET" &&
        (url.pathname === "/js/api.js" ||
          url.pathname.startsWith("/_/scs/abc-static/")))
    )
      await route.continue();
    else await route.abort("blockedbyclient");
  });
});
test.beforeAll(async () => {
  const snapshot = join(runtime!, "app-source-snapshot"),
    m = JSON.parse(
      await readFile(join(runtime!, "app-input-manifest.json"), "utf8"),
    );
  const composition = JSON.parse(
    await readFile(join(runtime!, "synthetic-composition.json"), "utf8"),
  );
  for (const [file, hash] of Object.entries(m.sourceHashes)) {
    const replacement = file.startsWith("apps/web/src/studio/")
      ? composition.modifiedSourceHashes[file.split("/").at(-1)!]
      : undefined;
    expect(
      createHash("sha256")
        .update(await readFile(join(snapshot, file)))
        .digest("hex"),
    ).toBe(replacement ?? hash);
  }
  const backend = JSON.parse(
    await readFile(join(runtime!, "backend-input-manifest.json"), "utf8"),
  );
  expect(
    createHash("sha256")
      .update(await readFile(join(runtime!, "functions/handlers.cjs")))
      .digest("hex"),
  ).toBe(backend.compiledSha256);
  await mkdir(evidence, { recursive: true });
  server = await createServer({
    root: join(snapshot, "apps/web"),
    configFile: false,
    envDir: join(runtime!, "web-env"),
    cacheDir: join(runtime!, "vite-cache"),
    plugins: [
      react(),
      {
        name: "owned-editorial-auth-controls",
        configureServer(vite) {
          vite.middlewares.use((request, response, next) => {
            if (request.url !== "/__owned-auth-entry") return next();
            response.setHeader("Content-Type", "text/html; charset=utf-8");
            response.end("<!doctype html><html><head><title>Owned demo auth bootstrap</title></head><body></body></html>");
          });
        },
        resolveId(id) {
          if (id === "/__owned-auth.ts") return "\0owned-editorial-auth";
        },
        load(id) {
          if (id !== "\0owned-editorial-auth") return;
          return `
      import {auth,authReady,app,isEmulator,functions} from '/src/firebase.ts';import{signInWithEmailAndPassword,signOut}from'firebase/auth';import{httpsCallable}from'firebase/functions';
      const guard=()=>{if(!isEmulator||app.options.projectId!=='demo-editorial-ui'||auth.emulatorConfig?.port!==28711)throw Error('OWNED_DEMO_ONLY');};
      export async function signInRole(role){guard();await authReady;await signInWithEmailAndPassword(auth,'editorial-'+role+'@example.test','local-editorial-test-123');}
      export async function endRole(){guard();await signOut(auth);}
      export async function callable(name,data){guard();return(await httpsCallable(functions,name)(data)).data;}
    `;
        },
      },
    ],
    server: {
      host: "127.0.0.1",
      port: 28714,
      strictPort: true,
      fs: { strict: true, allow: [snapshot, join(root, "node_modules")] },
    },
  });
  await server.listen();
});
test.afterAll(async () => {
  await server?.close();
});
async function openPage(page: import("@playwright/test").Page, url: string) {
  // Navigation does not depend on unrelated discovery traffic. Callers await destination UI.
  await page.goto(url);
}
async function login(
  page: import("@playwright/test").Page,
  role: "author" | "reviewer" | "foreign",
) {
  // Authenticate without mounting Home effects that a document navigation would cancel.
  await openPage(page, origin + "/__owned-auth-entry");
  await page.evaluate(async (role) => {
    const modulePath = "/__owned-auth.ts";
    const m = await import(/* @vite-ignore */ modulePath);
    await m.signInRole(role);
  }, role);
  await openPage(page, origin + "/studio?view=dsa-publishing");
  await expect(
    page.getByRole("heading", { name: "DSA publishing", exact: true }),
  ).toBeVisible();
}
async function admit(page: import("@playwright/test").Page) {
  await page
    .getByLabel("Approved manifest", { exact: true })
    .setInputFiles(join(runtime!, "synthetic-manifest.json"));
  await expect(
    page.getByRole("combobox", { name: "Record", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("CI reconciliation packet", { exact: true })
    .setInputFiles(join(runtime!, "synthetic-preflight.json"));
  await expect(page.getByText(/Reconciliation is a baseline/)).toBeVisible();
}
test("genuine twoactor StudioSDK lostACK/reload/exactretry then STAGED/PROMOTED and bound entrylinks", async ({
  page,
}) => {
  const errors: string[] = [],
    commands: {
      requestId: string;
      action: string;
      ms: number;
      seconds: number;
      phase?: string;
      publicStateAtStage?: string;
    }[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  await login(page, "author");
  await admit(page);
  let lose = true,
    losePublish = true;
  await page.route("**/changeStudioContent", async (route) => {
    const command = route.request().postDataJSON().data,
      started = performance.now();
    const response = await route.fetch();
    const ms = performance.now() - started;
    const payload = await response.json(),
      phase = payload.result?.publication?.phase;
    let publicStateAtStage: string | undefined;
    if (phase === "STAGED") {
      publicStateAtStage = await page.evaluate(async () => {
        const path = "/__owned-auth.ts",
          m = await import(/* @vite-ignore */ path);
        return (
          await m.callable("getPublishedDsaV1", { slug: "contains-duplicate" })
        ).state;
      });
      expect(publicStateAtStage).toBe("ABSENT");
    }
    commands.push({
      requestId: command.requestId,
      action: command.action,
      ms,
      seconds: ms / 1000,
      phase,
      publicStateAtStage,
    });
    if (lose || (phase === "PROMOTED" && losePublish)) {
      if (phase === "PROMOTED") losePublish = false;
      lose = false;
      await route.abort("failed");
    } else await route.fulfill({ response });
  });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start / resume package" }).click();
  await expect(
    page.getByText(/A command has an unknown outcome/),
  ).toBeVisible();
  await page.getByText("Review unresolved command", { exact: true }).click();
  await expect(
    page
      .locator("details pre code")
      .filter({ hasText: commands[0]!.requestId }),
  ).toBeVisible();
  await page.screenshot({
    path: join(evidence, "unknown-command-recovery.png"),
    fullPage: true,
  });
  const first = commands[0]!.requestId;
  await page.waitForLoadState("networkidle");
  await page.reload();
  await admit(page);
  await expect(
    page.getByText(/A command has an unknown outcome/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Resend exact unresolved command" })
    .click();
  await expect(
    page.getByRole("button", { name: "Resend exact unresolved command" }),
  ).toHaveCount(0);
  expect(commands[1]!.requestId).toBe(first);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start / resume package" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "4 / 1800 commands acknowledged" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Pause after current command" })
    .click();
  await expect(
    page.getByRole("button", { name: "Start / resume package" }),
  ).toBeEnabled();
  await openPage(page, origin + "/studio?view=content");
  await page
    .getByRole("row")
    .filter({ hasText: "Contains Duplicate" })
    .getByRole("button", { name: "Review", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "DSA publishing", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Approved manifest", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Body", { exact: true })).toHaveCount(0);
  await page.evaluate(async () => {
    const modulePath = "/__owned-auth.ts";
    const m = await import(/* @vite-ignore */ modulePath);
    await m.endRole();
  });
  await login(page, "reviewer");
  await admit(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start / resume package" }).click();
  await expect(
    page.getByText(/A command has an unknown outcome/),
  ).toBeVisible();
  const publishUuid = commands.at(-1)!.requestId;
  await page.waitForLoadState("networkidle");
  await page.reload();
  await admit(page);
  let denyReadback = true;
  await page.route("**/documents:batchGet*", async (route) => {
    if (
      denyReadback &&
      route.request().postData()?.includes("publicStudioVersions")
    ) {
      denyReadback = false;
      await route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: 403,
            status: "PERMISSION_DENIED",
            message: "Owned demo readback denial",
          },
        }),
      });
    } else await route.fallback();
  });
  await page
    .getByRole("button", { name: "Resend exact unresolved command" })
    .click();
  await expect(
    page.getByText(
      /The server acknowledged the command, but public readback is not verified/,
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Resend exact unresolved command" }),
  ).toHaveCount(0);
  expect(commands.at(-1)!.requestId).toBe(publishUuid);
  await page.screenshot({
    path: join(evidence, "publish-ack-readback-pending.png"),
    fullPage: true,
  });
  const synthetic = JSON.parse(
    await readFile(join(runtime!, "synthetic-manifest.json"), "utf8"),
  );
  const readback = await page.evaluate(
    async (manifest) => {
      const path = "/src/studio/dsa-publishing-readback.ts",
        m = await import(/* @vite-ignore */ path);
      return m.verifyEditorialPublicPair(manifest, "contains-duplicate");
    },
    {
      records: synthetic.records.filter(
        (r: { input: { slug: string } }) =>
          r.input.slug === "contains-duplicate",
      ),
      actions: synthetic.actions.filter((a: { command: { id: string } }) =>
        a.command.id.startsWith("release-dsa-001-"),
      ),
    },
  );
  expect(readback.promotionRevision).toBe(1);
  const publicResult = await page.evaluate(async () => {
    const modulePath = "/__owned-auth.ts";
    const m = await import(/* @vite-ignore */ modulePath);
    return m.callable("getPublishedDsaV1", { slug: "contains-duplicate" });
  });
  expect(publicResult.state).toBe("PUBLISHED");
  expect(publicResult.en.input.rights).toBe(
    "Rights to use and publish this content have been confirmed.",
  );
  expect(publicResult.vi.input.rights).toBe(
    "Đã xác nhận quyền sử dụng và xuất bản nội dung.",
  );
  expect(publicResult.en.revision).toBe(4);
  expect(publicResult.vi.revision).toBe(4);
  expect(commands.filter((c) => c.phase).map((c) => c.phase)).toEqual([
    "STAGED",
    "PROMOTED",
    "PROMOTED",
  ]);
  await openPage(page, origin + "/studio?view=review&id=release-dsa-001-v1-en");
  await expect(
    page.getByRole("heading", { name: "DSA publishing", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/A public revision exists/)).toBeVisible();
  await page.screenshot({
    path: join(evidence, "bound-entry-en-desktop.png"),
    fullPage: true,
  });
  expect(errors).toEqual([]);
  await writeFile(
    join(evidence, "sdk-twoactor-result.json"),
    JSON.stringify(
      {
        scope: "ACTUAL_APP_STUDIO_SDK_REAL_ONCALL_DEMO_ACTORS_SYNTHETIC_PINS",
        runtime,
        commands,
        publicPair: publicResult.pair,
        errors,
        productionAuth: "NOT_RUN",
        provider: "NOT_RUN",
      },
      null,
      2,
    ),
  );
});
test("mobileVI keyboard/zoom/Axe and invalid localmanifest failclosed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "vi"),
  );
  await openPage(page, origin + "/");
  await page.evaluate(async () => {
    const modulePath = "/__owned-auth.ts";
    const m = await import(/* @vite-ignore */ modulePath);
    await m.signInRole("reviewer");
  });
  await openPage(
    page,
    origin + "/studio?view=content&id=release-dsa-001-v1-vi",
  );
  await expect(
    page.getByRole("heading", { name: "Biên tập DSA", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Manifest đã duyệt", { exact: true }).setInputFiles({
    name: "foreign.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "Không thể xác minh dữ liệu" }),
  ).toBeVisible();
  await page
    .getByLabel("Manifest đã duyệt", { exact: true })
    .setInputFiles(join(runtime!, "synthetic-manifest.json"));
  const manifest = JSON.parse(
    await readFile(join(runtime!, "synthetic-manifest.json"), "utf8"),
  );
  const native = manifest.records.find(
    (r: { input: { locale: string; binding: { interface: string } } }) =>
      r.input.locale === "vi" &&
      r.input.binding.interface === "js-semantics-v1",
  );
  await page
    .getByRole("combobox", { name: "Bản ghi", exact: true })
    .selectOption(native.id);
  await expect(
    page.getByRole("heading", { name: native.input.title, exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".dsa-review-content pre code").first(),
  ).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => document.activeElement !== document.body),
  ).toBe(true);
  const axe = await new AxeBuilder({ page })
    .include(".studio-canvas")
    .analyze();
  expect(axe.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: join(evidence, "bound-entry-vi-mobile-zoom.png"),
    fullPage: true,
  });
});
test("actorproject cross-tab lease and storagefailure block writes; SDK role enforcement", async ({
  page,
  context,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  await login(page, "author");
  await admit(page);
  await page.getByRole("checkbox").check();
  await page.getByLabel("Approved manifest", { exact: true }).setInputFiles({
    name: "foreign.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(
    page.getByRole("combobox", { name: "Record", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Start / resume package" }),
  ).toHaveCount(0);
  await admit(page);
  const composition = JSON.parse(
    await readFile(join(runtime!, "synthetic-composition.json"), "utf8"),
  );
  const holder = await context.newPage();
  await openPage(holder, origin + "/");
  const lockName = `feedcode-editorial:demo-editorial-ui:${composition.users[0].uidSha256}`;
  await holder.evaluate(async (name) => {
    let started!: () => void;
    const ready = new Promise<void>((resolve) => {
      started = resolve;
    });
    void navigator.locks.request(name, async () => {
      started();
      await new Promise<void>((resolve) => {
        (
          window as unknown as { releaseEditorialLease: () => void }
        ).releaseEditorialLease = resolve;
      });
    });
    await ready;
  }, lockName);
  await page.bringToFront();
  const busy = await page.evaluate(async () => {
    const path = "/src/studio/dsa-publishing-session.ts",
      firebasePath = "/src/firebase.ts";
    const s = await import(/* @vite-ignore */ path),
      f = await import(/* @vite-ignore */ firebasePath);
    try {
      await s.dispatchEditorialCommand(
        f.auth.currentUser.uid,
        {
          requestId: crypto.randomUUID(),
          id: "fixture",
          action: "save",
          expectedRevision: 0,
        },
        undefined,
      );
      return "SENT";
    } catch (e) {
      return (e as Error).message;
    }
  });
  expect(busy).toBe("EDITORIAL_OTHER_TAB_BUSY");
  await holder.evaluate(() =>
    (
      window as unknown as { releaseEditorialLease: () => void }
    ).releaseEditorialLease(),
  );
  await holder.close();
  const roleCode = await page.evaluate(async () => {
    const path = "/__owned-auth.ts",
      m = await import(/* @vite-ignore */ path);
    try {
      await m.callable("changeStudioContent", {
        requestId: crypto.randomUUID(),
        id: "release-dsa-001-v1-en",
        action: "approve",
        expectedRevision: 4,
        expectedDependencyKeys: [],
      });
      return "ALLOWED";
    } catch (e) {
      return (e as { code: string }).code;
    }
  });
  expect(roleCode).toBe("functions/permission-denied");
  let writes = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/changeStudioContent"))
      writes++;
  });
  await page.evaluate(() =>
    Object.defineProperty(indexedDB, "open", {
      configurable: true,
      value: () => {
        throw Error("OWNED_TEST_STORAGE_FAILURE");
      },
    }),
  );
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start / resume package" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Could not verify the data" }),
  ).toBeVisible();
  expect(writes).toBe(0);
  await writeFile(
    join(evidence, "failure-fences.json"),
    JSON.stringify(
      {
        crossTabLease: busy,
        actualSdkWrongRole: roleCode,
        writesAfterStorageFailure: writes,
        scope: "LOCAL_SYNTHETIC_DEMO_ONLY",
      },
      null,
      2,
    ),
  );
});
test("overview activity and content ID entry reopen bound records without legacy editor", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  await login(page, "reviewer");
  await openPage(page, origin + "/studio?view=overview");
  await page
    .getByRole("button", { name: "Open content", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "DSA publishing", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Approved manifest", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveCount(0);
});
test("current rendered mismatched actor and expired grant states remain read only", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  let writes = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/changeStudioContent"))
      writes++;
  });
  await login(page, "foreign");
  await admit(page);
  await expect(
    page.getByText(
      "This account does not match the manifest author or reviewer.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start / resume package" }),
  ).toHaveCount(0);
  await page.screenshot({
    path: join(evidence, "manifest-actor-mismatch.png"),
    fullPage: true,
  });
  // Visual expiry state only. Real backend grants remain unchanged; no mutation is attempted.
  await page.route("**/getStudioCapabilities", async (route) => {
    const response = await route.fetch(),
      body = await response.json();
    if (body.result?.editorial)
      body.result.editorial.expiresAtMs = 1;
    await route.fulfill({ response, json: body });
  });
  await login(page, "author");
  await admit(page);
  await expect(
    page.getByText("Editorial access has expired.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("checkbox").check();
  await expect(
    page.getByRole("button", { name: "Start / resume package" }),
  ).toBeDisabled();
  await page.screenshot({
    path: join(evidence, "expired-grant-rendered-state.png"),
    fullPage: true,
  });
  expect(writes).toBe(0);
  await writeFile(
    join(evidence, "actor-expiry-states.json"),
    JSON.stringify(
      {
        scope: "ACTUAL_APP_RENDERED_STATES_LOCAL_DEMO",
        unmatchedActorActualSdk: true,
        expiryResponseInjectionVisualOnly: true,
        mutationPosts: writes,
        productionAuth: "NOT_RUN",
      },
      null,
      2,
    ),
  );
});
