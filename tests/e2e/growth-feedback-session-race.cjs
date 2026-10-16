// Real local app and callable responses; only response timing is controlled.
const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ headless: true });
  let release;
  let issued = 0,
    submitted = 0;
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1000 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(15000);
    await page.goto("http://127.0.0.1:6428/?lang=en", {
      waitUntil: "networkidle",
    });
    await page
      .getByRole("button", { name: "Turn off analytics", exact: true })
      .click();
    await page.evaluate(async () => {
      const m =
        await import("/@fs/Users/hunpeo97/Desktop/Workspace/Coder/SatsunicCode/tests/e2e/growth-feedback-identity.ts");
      await m.browserAnonymous();
    });
    await page
      .getByRole("button", { name: "Hide Ask Feedcode", exact: true })
      .click();
    const ready = new Promise((resolve) => {
      page.route("**/issueFeedbackCapability", async (route) => {
        if (route.request().method() !== "POST") return route.continue();
        issued++;
        const response = await route.fetch();
        if (issued === 1) {
          await new Promise((res) => {
            release = res;
            resolve();
          });
        }
        await route.fulfill({ response });
      });
    });
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().endsWith("/submitFeedback"))
        submitted++;
    });
    await page
      .getByRole("button", { name: "Send feedback", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .fill("Old guest session draft.");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Send feedback", exact: true })
      .click();
    await ready;
    await page.evaluate(async () => {
      const m =
        await import("/@fs/Users/hunpeo97/Desktop/Workspace/Coder/SatsunicCode/tests/e2e/growth-feedback-identity.ts");
      await m.browserLogout();
    });
    await page.getByRole("dialog").waitFor({ state: "detached" });
    const delivered = page.waitForResponse(
      (r) =>
        r.url().endsWith("/issueFeedbackCapability") &&
        r.request().method() === "POST",
    );
    release();
    await delivered;
    await page
      .getByRole("button", { name: "Send feedback", exact: true })
      .click();
    assert.equal(
      await page
        .getByRole("textbox", { name: "Message", exact: true })
        .inputValue(),
      "",
    );
    assert.equal(submitted, 0);
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .fill("New guest session feedback.");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Send feedback", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Feedback received", exact: true })
      .waitFor();
    assert.equal(
      issued,
      2,
      "Stale capability must not be reused after session reset",
    );
    assert.equal(submitted, 1);
    console.log(
      "PASS stale capability discarded; draft reset; new capability; one committed submission",
    );
    fs.writeFileSync(
      "docs/evidence/feedcode-growth-engagement-v2/readiness-followup/session-race.json",
      JSON.stringify(
        {
          status: "PASS",
          issued,
          submitted,
          realBackend: true,
          controlled: "response delay only",
        },
        null,
        2,
      ),
    );
  } finally {
    release?.();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
