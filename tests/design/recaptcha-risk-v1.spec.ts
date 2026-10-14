import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fileURLToPath } from "node:url";

const preview = (page: Page) => page.frameLocator("#preview");
const states = [
  "normal", "challenge", "checking", "verifying", "expired", "error",
  "offline", "limited", "unknown", "recovering", "success",
];
async function choose(page: Page, state: string) {
  await page.locator("#state").selectOption(state);
}
async function closeAndSend(page: Page) {
  await preview(page).locator("#back").click();
  await preview(page).locator("#send").click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/recaptcha-risk-v1.html");
  await expect(preview(page).locator("dialog")).toBeVisible();
  await choose(page, "normal");
});

test("RP01 low-risk illustrative acknowledgement needs no modal", async ({ page }) => {
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await preview(page).locator("#send").click();
  await expect(preview(page).locator("#outcome")).toHaveText("Đã gửi đánh giá, đang chờ duyệt.");
  await expect(preview(page).locator("dialog")).not.toBeVisible();
});
test("RP02 cancel cannot turn a risky intent into low risk", async ({ page }) => {
  await choose(page, "challenge");
  await closeAndSend(page);
  await expect(preview(page).locator("dialog")).toBeVisible();
  await expect(preview(page).locator("#provider")).toBeVisible();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP03 cancel while checking still requires verification", async ({ page }) => {
  await choose(page, "checking");
  await closeAndSend(page);
  await expect(preview(page).locator("#provider")).toBeVisible();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP04 cancel retains exact user-authored draft and acknowledgement", async ({ page }) => {
  const frame = preview(page);
  await frame.locator("#headline").fill("Bản đang nhập — giữ nguyên");
  await frame.locator("#body").fill("Dòng 1\nDòng 2 <chưa gửi>");
  await frame.getByRole("checkbox").uncheck();
  await choose(page, "challenge");
  await frame.locator(".close").click();
  await expect(frame.locator("#headline")).toHaveValue("Bản đang nhập — giữ nguyên");
  await expect(frame.locator("#body")).toHaveValue("Dòng 1\nDòng 2 <chưa gửi>");
  await expect(frame.getByRole("checkbox")).not.toBeChecked();
  await expect(frame.locator("#outcome")).not.toContainText("chờ duyệt");
});
test("RP05 check-result waits for an explicit simulated receipt outcome", async ({ page }) => {
  await choose(page, "unknown");
  await preview(page).locator("#verify").click();
  await expect(page.locator("#state")).toHaveValue("recovering");
  await expect(preview(page).locator("dialog")).toBeVisible();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
  await expect(preview(page).locator("#verify")).not.toBeVisible();
});
test("RP06 cancel an unknown result recovers it without a new submission", async ({ page }) => {
  await choose(page, "unknown");
  await closeAndSend(page);
  await expect(page.locator("#state")).toHaveValue("recovering");
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP07 dismiss an in-flight write recovers its unknown outcome", async ({ page }) => {
  await choose(page, "verifying");
  await closeAndSend(page);
  await expect(page.locator("#state")).toHaveValue("recovering");
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
for (const state of ["limited", "offline"]) {
  test(`RP${state === "limited" ? "08" : "09"} cancel preserves ${state} restriction`, async ({ page }) => {
    await choose(page, state);
    await closeAndSend(page);
    await expect(page.locator("#state")).toHaveValue(state);
    await expect(preview(page).locator("#verify")).not.toBeVisible();
    await expect(preview(page).locator("#outcome")).toBeEmpty();
  });
}
for (const state of ["error", "expired"]) {
  test(`RP${state === "error" ? "10" : "11"} ${state} retries verification only`, async ({ page }) => {
    await choose(page, state);
    await preview(page).locator("#verify").click();
    await expect(page.locator("#state")).toHaveValue("challenge");
    await expect(preview(page).locator("#outcome")).toBeEmpty();
  });
}
test("RP12 verification click is pending, never a contribution acknowledgement", async ({ page }) => {
  await choose(page, "challenge");
  await preview(page).locator("#verify").click();
  await expect(page.locator("#state")).toHaveValue("checking");
  await expect(preview(page).locator("#verify")).not.toBeVisible();
  await expect(preview(page).locator("#pending")).toBeVisible();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP13 contribution acknowledgement is required before send", async ({ page }) => {
  await preview(page).getByRole("checkbox").uncheck();
  await expect(preview(page).locator("#send")).toBeDisabled();
  await preview(page).getByRole("checkbox").check();
  await expect(preview(page).locator("#send")).toBeEnabled();
});
test("RP14 keyboard Escape restores send focus and preserves risky intent", async ({ page, browserName }) => {
  await choose(page, "challenge");
  await expect(preview(page).locator("#dialog-title")).toBeFocused();
  // macOS WebKit uses Option-Tab for clickable controls with its default keyboard settings.
  // https://support.apple.com/guide/safari/cpsh003/mac
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(preview(page).locator(".close")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await expect(preview(page).locator("#send")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(preview(page).locator("#provider")).toBeVisible();
});
test("RP15 typed markup stays literal across recovery and locale changes", async ({ page }) => {
  const value = '<img src=x onerror="window.injected=true">';
  await preview(page).locator("#headline").fill(value);
  await preview(page).locator("#body").fill(value);
  await choose(page, "error");
  await page.locator("#locale").selectOption("en");
  await preview(page).locator("#back").click();
  await expect(preview(page).locator("#headline")).toHaveValue(value);
  await expect(preview(page).locator("#body")).toHaveValue(value);
  await expect(preview(page).locator("img")).toHaveCount(0);
});
test("RP16 locale and theme changes retain the mounted form", async ({ page }) => {
  await preview(page).locator("#headline").fill("unchanged draft");
  await preview(page).locator("#headline").evaluate((el) => { el.dataset.mountWitness = "same"; });
  await choose(page, "challenge");
  await page.locator("#locale").selectOption("en");
  await page.locator("#theme").selectOption("dark");
  await preview(page).locator("#back").click();
  await expect(preview(page).locator("#headline")).toHaveValue("unchanged draft");
  await expect(preview(page).locator("#headline")).toHaveAttribute("data-mount-witness", "same");
  await expect(preview(page).locator("html")).toHaveAttribute("lang", "en");
});
test("RP17 preview makes no external requests and policy links are safe", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port === "4399")
      return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  await page.reload();
  await expect(preview(page).locator("dialog")).toBeVisible();
  await preview(page).locator("#verify").click();
  await expect(preview(page).locator("#pending")).toBeVisible();
  expect(external).toEqual([]);
  const links = preview(page).locator(".privacy a");
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(await link.getAttribute("href")).toMatch(/^https:\/\/policies\.google\.com\/(privacy|terms)$/);
  }
});
test("RP18 reduced motion stops the pending spinner", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await choose(page, "checking");
  const animation = await preview(page).locator(".spinner").evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe("none");
});
test("RP19 pending hides every submit/retry action", async ({ page }) => {
  for (const state of ["checking", "verifying", "recovering"]) {
    await choose(page, state);
    await expect(preview(page).locator("#verify")).not.toBeVisible();
    await expect(preview(page).locator("#pending")).toBeVisible();
    await expect(preview(page).locator("#back")).toBeVisible();
  }
});
test("RP20 short landscape viewport keeps the modal within the visible iframe", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 320 });
  await choose(page, "challenge");
  const outer = await page.locator("#preview").boundingBox();
  expect(outer).not.toBeNull();
  expect(outer!.y + outer!.height).toBeLessThanOrEqual(321);
  const bounds = await preview(page).locator("dialog").boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y).toBeGreaterThanOrEqual(outer!.y - 1);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(321);
  await preview(page).locator("#back").click();
  await expect(preview(page).locator("dialog")).not.toBeVisible();
});
test("RP21 axe checks every rendered modal state", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const summaries = [];
  for (const state of states.filter((s) => !["normal", "success"].includes(s))) {
    await choose(page, state);
    const result = await new AxeBuilder({ page }).include(["#preview", "dialog"]).analyze();
    expect(result.violations, state).toEqual([]);
    summaries.push({ state, passes: result.passes.length, incomplete: result.incomplete.map((r) => r.id) });
  }
  await testInfo.attach("axe-scope-dialog", { body: JSON.stringify(summaries), contentType: "application/json" });
});
test("RP22 a hidden verify button hands keyboard focus to the pending heading", async ({ page }) => {
  await choose(page, "challenge");
  await preview(page).locator("#verify").click();
  await expect(preview(page).locator("#dialog-title")).toBeFocused();
});
test("RP23 repeated cancel/reopen does not erase draft or create duplicate modal nodes", async ({ page }) => {
  await preview(page).locator("#body").fill("preserve through 12 interruptions");
  await choose(page, "challenge");
  for (let i = 0; i < 12; i++) await closeAndSend(page);
  await expect(preview(page).locator("dialog")).toHaveCount(1);
  await preview(page).locator("#back").click();
  await expect(preview(page).locator("#body")).toHaveValue("preserve through 12 interruptions");
});
test("RP24 explicit simulated committed receipt is the only recovery success", async ({ page }) => {
  await choose(page, "unknown");
  await preview(page).locator("#verify").click();
  await choose(page, "success"); // Reviewer-controlled illustration of authoritative receipt, not a backend assertion.
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await expect(preview(page).locator("#outcome")).toContainText("chờ duyệt");
});
test("RP25 responsive VI/EN light/dark states and viewport bounds", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  let combinations = 0;
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    for (const locale of ["vi", "en"]) {
      await page.locator("#locale").selectOption(locale);
      for (const theme of ["light", "dark"]) {
        await page.locator("#theme").selectOption(theme);
        for (const state of states) {
          await choose(page, state);
          const frame = preview(page);
          expect(await frame.locator("html").evaluate((el) => el.scrollWidth <= innerWidth + 1), `${width}/${locale}/${theme}/${state}`).toBe(true);
          const dialog = frame.locator("dialog");
          if (["normal", "success"].includes(state)) await expect(dialog).not.toBeVisible();
          else {
            await expect(dialog).toBeVisible();
            const size = await dialog.evaluate((el) => {
              const box = el.getBoundingClientRect();
              return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: innerWidth, height: innerHeight };
            });
            expect(size.left).toBeGreaterThanOrEqual(15);
            expect(size.right).toBeLessThanOrEqual(size.width - 15);
            expect(size.top).toBeGreaterThanOrEqual(0);
            expect(size.bottom).toBeLessThanOrEqual(size.height + 1);
            await expect(frame.locator(".close")).toHaveAttribute("aria-label", locale === "vi" ? "Đóng xác minh" : "Close verification");
          }
          if (testInfo.project.name === "chromium") {
            const name = width === 1280 && locale === "vi" && theme === "light" && state === "challenge" ? "desktop-vi-light"
              : width === 390 && state === "challenge" && locale === "vi" && theme === "light" ? "mobile-vi-light"
                : width === 390 && state === "challenge" && locale === "en" && theme === "dark" ? "mobile-en-dark"
                  : width === 390 && state === "error" && locale === "vi" && theme === "light" ? "error-vi-light" : null;
            if (name) await page.screenshot({ path: fileURLToPath(new URL(`../../output/playwright/recaptcha-risk-v1/${name}.png`, import.meta.url)) });
          }
          combinations++;
        }
      }
    }
  }
  expect(combinations).toBe(176);
  testInfo.annotations.push({ type: "layout_combinations", description: String(combinations) });
});
test("RP26 hidden verification activation cannot clear terminal or pending restrictions", async ({ page }) => {
  for (const state of ["limited", "offline", "checking", "verifying", "recovering"]) {
    await choose(page, state);
    await preview(page).locator("#verify").evaluate((el: HTMLButtonElement) => el.click());
    await expect(page.locator("#state")).toHaveValue(state);
    await expect(preview(page).locator("#outcome")).toBeEmpty();
  }
});
test("RP27 cancellation restores acknowledgement focus when send is disabled", async ({ page }) => {
  await preview(page).getByRole("checkbox").uncheck();
  await choose(page, "challenge");
  await preview(page).locator("#back").click();
  await expect(preview(page).getByRole("checkbox")).toBeFocused();
});
test("RP28 theme and locale changes never manufacture an acknowledgement", async ({ page }) => {
  await preview(page).getByRole("checkbox").uncheck();
  await page.locator("#theme").selectOption("dark");
  await page.locator("#locale").selectOption("en");
  await expect(preview(page).getByRole("checkbox")).not.toBeChecked();
  await expect(preview(page).locator("#send")).toBeDisabled();
});
test("RP29 reload starts the illustrative risk state consistently across engines", async ({ page }) => {
  await page.reload();
  await expect(page.locator("#state")).toHaveValue("challenge");
  await expect(preview(page).locator("dialog")).toBeVisible();
});
test("RP30 failure headings explain the actual state instead of demanding verification", async ({ page }) => {
  const headings = [
    ["offline", "Mất kết nối", "Offline"],
    ["limited", "Tạm giới hạn gửi", "Sending temporarily limited"],
    ["error", "Không tải được xác minh", "Verification unavailable"],
    ["expired", "Xác minh hết hạn", "Verification expired"],
    ["unknown", "Chưa rõ kết quả gửi", "Submission result unknown"],
  ] as const;
  for (const locale of ["vi", "en"]) {
    await page.locator("#locale").selectOption(locale);
    for (const [state, vi, en] of headings) {
      await choose(page, state);
      await expect(preview(page).locator("#dialog-title")).toHaveText(locale === "vi" ? vi : en);
    }
  }
});
test("RP31 returning to an unresolved result takes one explicit recovery click", async ({ page }) => {
  for (const state of ["unknown", "verifying"]) {
    await choose(page, state);
    await preview(page).locator("#back").click();
    await expect(preview(page).locator("#send")).toHaveText("Kiểm tra kết quả");
    await preview(page).locator("#send").click();
    await expect(page.locator("#state")).toHaveValue("recovering");
    await expect(preview(page).locator("#verify")).not.toBeVisible();
    await expect(preview(page).locator("#outcome")).toBeEmpty();
  }
});
test("RP32 passive editing and appearance changes never reopen a canceled challenge", async ({ page }) => {
  await choose(page, "challenge");
  await preview(page).locator("#back").click();
  await preview(page).locator("#headline").fill("Continue without interruption");
  await preview(page).locator("#body").fill("No unsolicited verification while typing.");
  await preview(page).getByRole("checkbox").uncheck();
  await preview(page).getByRole("checkbox").check();
  await page.locator("#locale").selectOption("en");
  await page.locator("#theme").selectOption("dark");
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await expect(preview(page).locator("#headline")).toHaveValue("Continue without interruption");
  await expect(preview(page).locator("#outcome")).toBeEmpty();
  await preview(page).locator("#send").click();
  await expect(preview(page).locator("#provider")).toBeVisible();
});
test("RP33 ordinary low-risk reading and input do not show verification", async ({ page }) => {
  await preview(page).locator("#headline").fill("A normal draft");
  await preview(page).locator("#body").fill("Typing and reviewing should stay uninterrupted.");
  await page.locator("#locale").selectOption("en");
  await page.locator("#theme").selectOption("dark");
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await expect(preview(page).locator("#send")).toHaveText("Send review");
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP34 repeated verification activation cannot restart a pending cycle", async ({ page }) => {
  for (const state of ["challenge", "unknown"]) {
    await choose(page, state);
    await preview(page).locator("#verify").click();
    const expected = state === "challenge" ? "checking" : "recovering";
    for (let i = 0; i < 4; i++) {
      await preview(page).locator("#verify").evaluate((el: HTMLButtonElement) => el.click());
      await expect(page.locator("#state")).toHaveValue(expected);
    }
    await expect(preview(page).locator("#outcome")).toBeEmpty();
    await expect(preview(page).locator("dialog")).toHaveCount(1);
  }
});
test("RP35 recovery CTA survives locale changes without losing the edited draft", async ({ page }) => {
  await preview(page).locator("#body").fill("My exact draft\nStill here <literal>");
  await choose(page, "unknown");
  await preview(page).locator("#back").click();
  await page.locator("#locale").selectOption("en");
  await expect(preview(page).locator("#send")).toHaveText("Check result");
  await expect(preview(page).locator("dialog")).not.toBeVisible();
  await preview(page).locator("#send").click();
  await expect(page.locator("#state")).toHaveValue("recovering");
  await expect(preview(page).locator("#body")).toHaveValue("My exact draft\nStill here <literal>");
  await expect(preview(page).locator("#provider")).not.toBeVisible();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
});
test("RP36 checking an old result does not require acknowledging a new contribution", async ({ page }) => {
  await preview(page).getByRole("checkbox").uncheck();
  await choose(page, "unknown");
  await preview(page).locator("#back").click();
  await expect(preview(page).locator("#send")).toHaveText("Kiểm tra kết quả");
  await expect(preview(page).locator("#send")).toBeEnabled();
  await expect(preview(page).locator("#send")).toBeFocused();
  await preview(page).locator("#send").click();
  await expect(page.locator("#state")).toHaveValue("recovering");
  await expect(preview(page).getByRole("checkbox")).not.toBeChecked();
  await expect(preview(page).locator("#outcome")).toBeEmpty();
  await choose(page, "normal");
  await expect(preview(page).locator("#send")).toHaveText("Gửi đánh giá");
  await expect(preview(page).locator("#send")).toBeDisabled();
});
test("RP37 latest Feedcode brand and theme colors preserve readable primary actions", async ({ page }) => {
  for (const locale of ["vi", "en"]) {
    await page.locator("#locale").selectOption(locale);
    for (const theme of ["light", "dark"]) {
      await page.locator("#theme").selectOption(theme);
      await choose(page, "challenge");
      await expect(preview(page).locator("nav strong")).toHaveText("Feedcode");
      await expect(preview(page).locator("body")).toHaveCSS("background-color", theme === "light" ? "rgb(242, 247, 245)" : "rgb(12, 21, 23)");
      await expect(preview(page).locator("dialog")).toHaveCSS("border-radius", "14px");
      await expect(preview(page).locator("#verify")).toHaveCSS("background-color", theme === "light" ? "rgb(8, 118, 93)" : "rgb(101, 231, 194)");
      await expect(preview(page).locator("#verify")).toHaveCSS("color", theme === "light" ? "rgb(255, 255, 255)" : "rgb(12, 21, 23)");
      await expect(preview(page).locator("#ack")).toHaveCSS("accent-color", theme === "light" ? "rgb(8, 118, 93)" : "rgb(101, 231, 194)");
      await expect(preview(page).locator("#dialog-title")).toHaveCSS("outline-color", theme === "light" ? "rgb(8, 118, 93)" : "rgb(101, 231, 194)");
    }
  }
});
