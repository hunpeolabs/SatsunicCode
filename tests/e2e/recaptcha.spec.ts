import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
if (
  process.env.RECAPTCHA_S1_COMPONENT_TEST === "true" &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST !==
    "127.0.0.1:9099"
)
  throw new Error(
    "Named UI fixtures require explicit local Auth emulator; no production browser test.",
  );
const emails = new WeakMap<Page, string>();
type Mode =
  | "silent"
  | "risk"
  | "gateway"
  | "unknown"
  | "unavailable"
  | "rejected"
  | "limited";
type Fixture = {
  mode: Mode;
  calls: Record<string, any>[];
  scripts: number;
  committed: boolean;
  defer: boolean;
};
const fixtures = new WeakMap<Page, Fixture>();
const fakeSdk = `(()=>{const globals=window;globals.__recaptchaFixture??={callbacks:[],manual:false,readyDelay:0,scoreError:false};const state=globals.__recaptchaFixture;globals.grecaptcha={enterprise:{ready:callback=>setTimeout(callback,state.readyDelay),execute:async(key,{action})=>{if(state.scoreError)throw Error('fixture SDK unavailable');return 'fixture-score-'+action+'-'+crypto.randomUUID();}}};document.querySelectorAll('button.g-recaptcha:not([data-fixture-bound])').forEach(button=>{button.dataset.fixtureBound='true';button.disabled=false;const callback=window[button.dataset.callback],failure=window[button.dataset.errorCallback],expiry=window[button.dataset.expiredCallback];button.addEventListener('click',()=>{const run=()=>callback?.('fixture-challenge-'+crypto.randomUUID());state.callbacks.push({run,failure,expiry});if(!state.manual)queueMicrotask(run);});});})();`;
async function openFinal(page: Page, vi = false) {
  await page
    .getByRole("button", {
      name: vi ? "Mở đánh giá" : "Open review",
      exact: true,
    })
    .click();
  const form = page.locator("dialog.community-dialog");
  await expect(form).toBeVisible();
  await form
    .getByRole("button", { name: vi ? "Tiếp tục" : "Continue", exact: true })
    .click();
  await form
    .getByRole("button", { name: vi ? "Xem trước" : "Preview", exact: true })
    .click();
  await form.getByRole("checkbox").check();
  return form;
}
if (process.env.RECAPTCHA_S1_COMPONENT_TEST === "true") {
  test.beforeEach(async ({ page }) => {
    const f: Fixture = {
      mode: "silent",
      calls: [],
      scripts: 0,
      committed: false,
      defer: false,
    };
    fixtures.set(page, f);
    const email = `recaptcha-s1-ui-${randomUUID()}@example.test`;
    emails.set(page, email);
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (
        url.hostname === "www.google.com" &&
        url.pathname === "/recaptcha/enterprise.js"
      ) {
        f.scripts++;
        await route.fulfill({
          contentType: "application/javascript",
          body: fakeSdk,
        });
        return;
      }
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
        await route.abort("blockedbyclient");
        return;
      }
      if (url.pathname.endsWith("/src/security/recaptcha.ts")) {
        // Only this browser fixture enables the real component's client config.
        // Keep its implementation intact; the Google SDK and callable are intercepted.
        const response = await route.fetch();
        const body = await response.text();
        const env = /^import\.meta\.env = [^\n]+;$/m;
        if (!response.ok() || !env.test(body))
          throw new Error("Expected Vite development environment injection");
        await route.fulfill({ response, body: body.replace(env, (line) =>
          line + '\nObject.assign(import.meta.env, { VITE_RECAPTCHA_ENABLED: "true", VITE_RECAPTCHA_SCORE_SITE_KEY: "local-fixture-score", VITE_RECAPTCHA_CHALLENGE_SITE_KEY: "local-fixture-policy" });'),
        });
        return;
      }
      if (url.pathname.endsWith("/changeCommunity")) {
        const headers = {
          "Access-Control-Allow-Origin": "http://127.0.0.1:5173",
          "Access-Control-Allow-Headers":
            "authorization,content-type,firebase-instance-id-token,x-firebase-appcheck",
          "Access-Control-Allow-Methods": "POST,OPTIONS",
        };
        if (route.request().method() === "OPTIONS") {
          await route.fulfill({ status: 204, headers });
          return;
        }
        const d = route.request().postDataJSON().data;
        f.calls.push(d);
        const reply = async (body: unknown) =>
          route.fulfill({
            status: 200,
            headers,
            contentType: "application/json",
            body: JSON.stringify(body),
          });
        const fail = async (status: string, reason: string) =>
          reply({
            error: {
              status,
              message: "Synthetic result",
              details: {
                kind: "recaptcha",
                reason,
                ...(reason === "challenge_required"
                  ? { attemptId: "11111111-1111-4111-8111-111111111111" }
                  : {}),
              },
            },
          });
        if (d.protection?.stage === "receipt") {
          if (f.committed)
            await reply({
              result: {
                id: "synthetic-receipt",
                status: "PENDING_MODERATION",
                revision: 1,
              },
            });
          else await fail("ABORTED", "pending");
          return;
        }
        if (f.mode === "gateway") {
          await reply({
            error: {
              status: "UNAUTHENTICATED",
              message: "Synthetic App Check gateway rejection",
            },
          });
          return;
        }
        if (f.mode === "limited") {
          await fail("RESOURCE_EXHAUSTED", "limited");
          return;
        }
        if (f.mode === "unavailable") {
          await fail("UNAVAILABLE", "unavailable");
          return;
        }
        if (
          ["risk", "rejected"].includes(f.mode) &&
          d.protection?.stage !== "challenge"
        ) {
          await fail("FAILED_PRECONDITION", "challenge_required");
          return;
        }
        if (f.mode === "rejected") {
          await fail("FAILED_PRECONDITION", "rejected");
          return;
        }
        if (f.mode === "unknown") {
          f.committed = true;
          await reply({
            error: {
              status: "INTERNAL",
              message: "Synthetic response lost after commit",
            },
          });
          return;
        }
        if (f.defer) await new Promise((resolve) => setTimeout(resolve, 180));
        f.committed = true;
        await reply({
          result: {
            id: "synthetic-receipt",
            status: "PENDING_MODERATION",
            revision: 1,
          },
        });
        return;
      }
      await route.continue();
    });
    await page.goto(
      `${repoViteRoot}/tests/e2e/fixtures/recaptcha/ui.html?fixtureEmail=${email}`,
    );
    await expect(
      page.getByRole("button", { name: "Open review", exact: true }),
    ).toBeEnabled();
  });
  test.afterEach(async ({ page }) => {
    const email = emails.get(page);
    if (!email) return;
    await page.evaluate(async ({ email, repoViteRoot }) => {
      const fixture = await import(
        /* @vite-ignore */ String(repoViteRoot + "/tests/e2e/fixtures/recaptcha/ui-controls.ts")
      );
      await fixture.removeFixture(email);
    }, { email, repoViteRoot });
  });
  test("S1-01 ordinary editing and preview load no Google; silent final send has no verification popup", async ({
    page,
  }) => {
    const form = await openFinal(page);
    expect(fixtures.get(page)!.scripts).toBe(0);
    await expect(
      page.getByRole("dialog", { name: "Verify before sending" }),
    ).toHaveCount(0);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form).not.toBeVisible();
    expect(fixtures.get(page)!.calls).toHaveLength(1);
    expect(fixtures.get(page)!.calls[0]!.protection.stage).toBe("score");
    await expect(page.getByLabel("Committed receipt count")).toHaveText("1");
  });
  test("S1-02 risk suspends native form, preserves draft and sends same requestId after verification", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    await page.evaluate(() => {
      (window as any).__recaptchaFixture = {
        callbacks: [],
        manual: true,
        readyDelay: 0,
      };
    });
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await expect(host).toBeVisible();
    await expect(form).toHaveClass(/verification-suspended/);
    await expect(page.locator("#root")).toHaveAttribute("inert", "");
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).run();
    });
    await expect(host).toHaveCount(0);
    await expect(form).not.toBeVisible();
    const calls = fixtures.get(page)!.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]!.requestId).toBe(calls[1]!.requestId);
    expect(calls[0]!.input).toEqual(calls[1]!.input);
    expect(calls[1]!.protection.stage).toBe("challenge");
  });
  test("S1-03 Back cancels without business close/success; draft and acknowledgement retained", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await host.getByRole("button", { name: "Back", exact: true }).click();
    await expect(form).toBeVisible();
    await expect(form).not.toHaveClass(/verification-suspended/);
    await expect(form.getByRole("checkbox")).toBeChecked();
    await expect(form.locator(".community-preview")).toContainText(
      "Synthetic draft is preserved",
    );
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
    expect(fixtures.get(page)!.calls).toHaveLength(1);
    await expect(form.getByRole("alert")).toHaveCount(0);
  });
  test("S1-04 late callback after cancel cannot finish new verification intent", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    await page.evaluate(() => {
      (window as any).__recaptchaFixture = {
        callbacks: [],
        manual: true,
        readyDelay: 0,
      };
    });
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    let host = page.getByRole("dialog", { name: "Verify before sending" });
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await host.getByRole("button", { name: "Back", exact: true }).click();
    await expect(form).toBeVisible();
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    host = page.getByRole("dialog", { name: "Verify before sending" });
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks[0].run();
    });
    await expect(host).toBeVisible();
    expect(fixtures.get(page)!.calls).toHaveLength(2);
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).run();
    });
    await expect(host).toHaveCount(0);
    await expect(page.getByLabel("Committed receipt count")).toHaveText("1");
  });
  test("S1-05 SDK re-enables disabled policy button but capture guard blocks before readiness", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    await page.evaluate(() => {
      (window as any).__recaptchaFixture = {
        callbacks: [],
        manual: true,
        readyDelay: 1500,
      };
    });
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await expect(host).toBeVisible();
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    expect(fixtures.get(page)!.calls).toHaveLength(1);
    await expect(host.getByRole("status")).toHaveText("");
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).run();
    });
    await expect(host).toHaveCount(0);
  });
  test("S1-06 unknown response lookup uses original receipt and no second score/write", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "unknown";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form.getByRole("alert")).toBeVisible();
    await form.getByRole("checkbox").uncheck();
    await form
      .getByRole("button", { name: "Check result", exact: true })
      .click();
    await expect(form).not.toBeVisible();
    const calls = fixtures.get(page)!.calls;
    expect(calls).toHaveLength(2);
    expect(calls[1]!.protection).toEqual({ stage: "receipt" });
    expect(calls[1]!.requestId).toBe(calls[0]!.requestId);
    expect(fixtures.get(page)!.scripts).toBe(1);
  });
  test("S1-07 unresolved lookup retains edits and never acknowledges fake success", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "unknown";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form.getByRole("alert")).toBeVisible();
    fixtures.get(page)!.committed = false;
    await form
      .getByRole("button", { name: "Check result", exact: true })
      .click();
    await expect(form).toBeVisible();
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
    expect(fixtures.get(page)!.calls[1]!.protection).toEqual({
      stage: "receipt",
    });
  });
  test("S1-08 App Check/auth gateway rejection cannot be repaired by action popup", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "gateway";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form.getByRole("alert")).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Verify before sending" }),
    ).toHaveCount(0);
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
  });
  test("S1-09 provider outage preserves input and never displays success", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "unavailable";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form.getByRole("alert")).toBeVisible();
    await expect(form.getByRole("checkbox")).toBeChecked();
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
    await expect(
      page.getByRole("dialog", { name: "Verify before sending" }),
    ).toHaveCount(0);
    fixtures.get(page)!.mode = "limited";
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await expect(form.getByRole("alert")).toContainText(
      "Verification is temporarily limited",
    );
    await expect(form.getByRole("alert")).not.toContainText("many changes");
    await expect(
      page.getByRole("dialog", { name: "Verify before sending" }),
    ).toHaveCount(0);
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
  });
  test("S1-10 final-send double click is one dispatch", async ({ page }) => {
    fixtures.get(page)!.defer = true;
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .dblclick();
    await expect(form).not.toBeVisible();
    expect(fixtures.get(page)!.calls).toHaveLength(1);
  });
  test("S1-11 locale/theme/responsive/reduced-motion and current Feedcode host", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Change language" }).click();
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.setViewportSize({ width: 390, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    fixtures.get(page)!.mode = "risk";
    const form = await openFinal(page, true);
    await form
      .getByRole("button", { name: "Gửi đánh giá", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Xác minh để gửi" });
    await expect(host).toBeVisible();
    const box = await host.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    const colors = await host.evaluate((el) => ({
      radius: getComputedStyle(el).borderRadius,
      bg: getComputedStyle(el).backgroundColor,
      fg: getComputedStyle(el.querySelector(".verification-primary")!).color,
    }));
    expect(colors).toEqual({
      radius: "14px",
      bg: "rgb(17, 30, 32)",
      fg: "rgb(12, 21, 23)",
    });
    await page.screenshot({
      path: `docs/evidence/recaptcha-risk-v1-s1-${test.info().project.name}-vi-dark.png`,
    });
    await host.getByRole("button", { name: "Quay lại", exact: true }).click();
    await expect(form).toBeVisible();
    fixtures.get(page)!.mode = "limited";
    await form
      .getByRole("button", { name: "Gửi đánh giá", exact: true })
      .click();
    await expect(form.getByRole("alert")).toContainText(
      "Chưa thể xác minh lúc này",
    );
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
  });
  test("S1-12 keyboard Escape restores native dialog and usable focus", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await expect(host).toBeVisible();
    await expect(host.locator("h2")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(form).toBeVisible();
    await expect(host).toHaveCount(0);
    await expect(page.locator("#root")).not.toHaveAttribute("inert", "");
  });
  test("S1-13 scoped axe on actual product host; Google iframe/real AT excluded", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await expect(host).toBeVisible();
    const audit = await new AxeBuilder({ page })
      .include(".verification-card")
      .analyze();
    expect(audit.violations).toEqual([]);
    const denied = await page.evaluate(async (repoViteRoot) => {
      const fixture = await import(
        /* @vite-ignore */ String(repoViteRoot + "/tests/e2e/fixtures/recaptcha/ui-controls.ts")
      );
      return fixture.checkProtectionDenied();
    }, repoViteRoot);
    expect(Object.keys(denied)).toHaveLength(8);
    expect(
      Object.values(denied).every((code) => code === "permission-denied"),
    ).toBe(true);
  });
  test("S1-14 Google expiry/error state has useful heading and Back; never success", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    await page.evaluate(() => {
      (window as any).__recaptchaFixture = {
        callbacks: [],
        manual: true,
        readyDelay: 0,
      };
    });
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).expiry();
    });
    const expired = page.getByRole("dialog", { name: "Verification expired" });
    await expect(expired).toBeVisible();
    await expect(
      expired.getByRole("button", { name: "Verify and send", exact: true }),
    ).toHaveCount(0);
    await expired.getByRole("button", { name: "Back", exact: true }).click();
    await expect(form).toBeVisible();
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
    fixtures.get(page)!.mode = "rejected";
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const retryHost = page.getByRole("dialog", {
      name: "Verify before sending",
    });
    await retryHost
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).run();
    });
    await expect(retryHost).toHaveCount(0);
    await expect(form.getByRole("alert")).toContainText(
      "Verification did not finish",
    );
    await expect(form.getByRole("alert")).not.toContainText("expired");
    await expect(page.getByLabel("Committed receipt count")).toHaveText("0");
  });
  test("S1-15 logout cancels challenge and rejects late completion under another session", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    await page.evaluate(() => {
      (window as any).__recaptchaFixture = {
        callbacks: [],
        manual: true,
        readyDelay: 0,
      };
    });
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    const host = page.getByRole("dialog", { name: "Verify before sending" });
    await host
      .getByRole("button", { name: "Verify and send", exact: true })
      .click();
    await page.evaluate(async (repoViteRoot) => {
      const control = await import(
        /* @vite-ignore */ String(repoViteRoot + "/tests/e2e/fixtures/recaptcha/ui-controls.ts")
      );
      await control.logoutFixture();
    }, repoViteRoot);
    await expect(host).toHaveCount(0);
    await page.evaluate(() => {
      (window as any).__recaptchaFixture.callbacks.at(-1).run();
    });
    expect(fixtures.get(page)!.calls).toHaveLength(1);
    await expect(page.locator("#root")).not.toHaveAttribute("inert", "");
  });
  test("S1-16 after cancel, editing does not reopen verification or erase input", async ({
    page,
  }) => {
    fixtures.get(page)!.mode = "risk";
    const form = await openFinal(page);
    await form
      .getByRole("button", { name: "Send review", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Verify before sending" })
      .getByRole("button", { name: "Back", exact: true })
      .click();
    await form
      .getByRole("button", { name: "Previous step", exact: true })
      .click();
    await form
      .getByLabel("Headline", { exact: true })
      .fill("Edited after cancelling verification");
    await expect(form.getByLabel("Headline", { exact: true })).toHaveValue(
      "Edited after cancelling verification",
    );
    await expect(
      page.getByRole("dialog", { name: "Verify before sending" }),
    ).toHaveCount(0);
    expect(fixtures.get(page)!.calls).toHaveLength(1);
  });
}
