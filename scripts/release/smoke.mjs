import { verifySmokeInput } from "./smoke-input.mjs";
import { chromium } from "@playwright/test";
import path from "node:path";
import { readFile } from "node:fs/promises";
import {
  PROJECT,
  assert,
  candidateDir,
  evidenceDir,
  saveJson,
} from "./core.mjs";

const output = evidenceDir();
const journal = JSON.parse(
  await readFile(path.join(output, "journal.json"), "utf8"),
);
assert(
  [
    "DEPLOYED_PENDING_BROWSER",
    "BOOTSTRAP_DEPLOYED_PENDING_ACCEPTANCE",
  ].includes(journal.status),
  "DEPLOYMENT_VERIFICATION_REQUIRED",
);
const { manifest, origin } = await verifySmokeInput(journal, candidateDir());
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "en-US",
  });
  const page = await context.newPage(),
    errors = [],
    emulatorRequests = [];
  page.on("pageerror", () => errors.push("PAGE_ERROR"));
  page.on("request", (req) => {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(req.url()))
      emulatorRequests.push("EMULATOR_REQUEST");
  });
  const routes = ["/", "/roadmaps", "/projects", "/settings"];
  for (let i = 0; i < routes.length; i++) {
    const response = await page.goto(`${origin}${routes[i]}`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    assert(response?.ok(), "BROWSER_ROUTE_FAILED");
    await page.locator("#root").waitFor({ state: "visible" });
    assert(
      (await page.locator("#root").innerText()).trim().length > 20,
      "BROWSER_EMPTY_APP",
    );
    const titles = await page.locator("h1,h2").allTextContents();
    assert(
      !titles.some((t) =>
        /^(?:404|page not found|not found|không tìm thấy trang)$/i.test(
          t.trim(),
        ),
      ),
      "BROWSER_NOT_FOUND_ROUTE",
    );
    await page.screenshot({
      path: path.join(output, `route-${i}.png`),
      fullPage: true,
    });
  }
  assert(
    errors.length === 0 && emulatorRequests.length === 0,
    "BROWSER_RUNTIME_FAILED",
  );
  // Genuine backend rejection, with no token or production write.
  const denied = await fetch(
    `https://us-central1-${PROJECT}.cloudfunctions.net/getLearnerDashboard`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: {} }),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    },
  );
  const denial = await denied.json();
  assert(
    [401, 403].includes(denied.status) &&
      ["UNAUTHENTICATED", "PERMISSION_DENIED"].includes(denial.error?.status),
    "AUTH_DENIAL_NOT_VERIFIED",
  );
  journal.steps.push({
    component: "browser-and-auth-denial",
    status: "VERIFIED",
    routes: routes.length,
  });
  journal.status = "SMOKE_PASSED_PENDING_ACCEPTANCE";
  await saveJson(path.join(output, "journal.json"), journal);
  await saveJson(path.join(output, "verification.json"), {
    status: "ANONYMOUS_SMOKE_ONLY",
    project: PROJECT,
    revision: journal.revision,
    applicationRevision: manifest.revision,
    origin,
    payloadHash: manifest.payloadHash,
    routes: routes.length,
    anonymousDenied: true,
    authenticatedAcceptance: "POSTDEPLOY_SIGNED_ACCEPTANCE_REQUIRED",
  });
  console.log("PRODUCTION_ANONYMOUS_SMOKE_PASSED_ACCEPTANCE_PENDING");
} catch {
  journal.status = "BROWSER_FAILED";
  await saveJson(path.join(output, "journal.json"), journal);
  process.exitCode = 1;
  console.error("PRODUCTION_BROWSER_FAILED");
} finally {
  await browser.close();
}
