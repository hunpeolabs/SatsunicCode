import { createRequire as createRuntimeRequire } from "node:module";
const { artifactDirectory } = createRuntimeRequire(import.meta.url)(
  "../release/e2e/runtime.cjs",
);
import { test, expect, type Page } from "@playwright/test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync, mkdirSync } from "node:fs";
import {
  blankStudioInput,
  parseStudioPublication,
  publicationKey,
} from "../../packages/domain/src/studio";
import { emptyProject } from "../../packages/domain/src/studio-projects";
import AxeBuilder from "@axe-core/playwright";

const host = "127.0.0.1:18084";
if (process.env.FIRESTORE_EMULATOR_HOST !== host)
  throw Error("Dedicated emulator 18084 required");
const project = "demo-projects-data-v1";
const emptyProjectId = "demo-projects-data-empty",
  emptyOrigin = "http://127.0.0.1:5345";
if (process.env.FEEDCODE_PROJECTS_EMPTY_ORIGIN !== emptyOrigin)
  throw Error("Dedicated empty demo app 5345 required");
const app = initializeApp({ projectId: project }, "projects-data-v1");
const db = getFirestore(app);
const rules = readFileSync("firestore.rules", "utf8");
const out = artifactDirectory("docs/evidence/ai-builder/projects-data-v1");
mkdirSync(out, { recursive: true });
async function setRules(content: string, namespace = project) {
  if (![project, emptyProjectId].includes(namespace))
    throw Error("Dedicated demo Rules only");
  const r = await fetch(
    `http://${host}/emulator/v1/projects/${namespace}:securityRules`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rules: { files: [{ name: "firestore.rules", content }] },
      }),
    },
  );
  expect(r.ok).toBe(true);
}
test.beforeAll(async () => {
  await setRules(rules);
  await setRules(rules, emptyProjectId);
  const batch = db.batch();
  for (const locale of ["vi", "en"] as const)
    for (const kind of ["project", "lab"] as const)
      for (let n = 1; n <= 1; n++) {
        const input = {
          ...blankStudioInput(kind),
          locale,
          slug: `layout-${String(n).padStart(2, "0")}`,
          title: `${locale === "vi" ? "Thực hành" : "Practice"} ${kind} ${n}`,
          body: "Synthetic local exercise.",
          rights: "Local QA fixture",
          outcome: "Check a saved result.",
          project: {
            ...emptyProject(),
            environment: "Node22",
            milestones: [
              { id: "m1", title: "Run", instructions: "Run locally" },
            ],
            criteria: [
              { id: "c1", title: "Pass", description: "Check output" },
            ],
            outcomes: [
              {
                id: "o1",
                milestoneId: "m1",
                skill: "testing",
                requiredCriteria: ["c1"],
                requiresArtifact: false,
              },
            ],
          },
        };
        const p = {
          id: `${kind}-${locale}-${n}`,
          revision: 1,
          input,
          publishedAtMs: Date.now(),
          dependencies: [],
        };
        parseStudioPublication(p, undefined, publicationKey(input));
        batch.set(db.doc(`publicStudioContent/${publicationKey(input)}`), {
          ...p,
          kind,
          locale,
        });
      }
  await batch.commit();
});
test.afterEach(async () => {
  await setRules(rules);
});
test.afterAll(async () => {
  await db.terminate();
  await deleteApp(app);
});
async function setup(page: Page, locale = "en", width = 1280, empty = false) {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript((locale) => {
    localStorage.setItem("satsuniccode.locale", locale);
    localStorage.setItem("satsuniccode.theme", "dark");
  }, locale);
  await page.route(/https:\/\/.*/, (r) => r.abort());
  await page.goto(`${empty ? emptyOrigin : ""}/projects/layout-01?lang=${locale}`);
}
// The homepage catalog was deliberately removed. Exercise the retained direct
// publication route against the same dedicated Firestore fixture instead.
for (const locale of ["vi", "en"])
  for (const width of [1280, 320]) {
    test(`${locale} ${width} direct project: denied -> retry -> publication`, async ({ page, browserName }) => {
      await setRules('rules_version = "2"; service cloud.firestore { match /databases/{database}/documents { match /{doc=**} { allow read, write: if false; } } }');
      await setup(page, locale, width);
      const content = page.locator(".studio-public");
      const retry = content.getByRole("button", { name: locale === "vi" ? "Thử lại" : "Retry", exact: true });
      await expect(content.getByRole("alert")).toBeVisible();
      await expect(retry).toBeVisible();
      await setRules(rules);
      await retry.focus();
      await page.keyboard.press("Enter");
      const heading = page.getByRole("heading", { level: 1, name: `${locale === "vi" ? "Thực hành" : "Practice"} project 1`, exact: true });
      await expect(heading).toBeVisible();
      await expect(heading).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator(".studio-content-view > div.studio-prose")).toHaveText("Synthetic local exercise.");
      await expect(page.locator(".studio-outcome")).toHaveText("Check a saved result.");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).include(".studio-public").analyze()).violations).toEqual([]);
      await page.screenshot({ path: `${out}/direct-project-${locale}-${width}-${browserName}.png` });
      await content.getByRole("link", { name: locale === "vi" ? "← Dự án" : "← Projects", exact: true }).click();
      await expect(page.locator(".ai-builder")).toBeVisible();
      await expect(page.locator("#existing-projects")).toHaveCount(0);
    });
    test(`${locale} ${width} direct project: missing publication`, async ({ page, browserName }) => {
      await setup(page, locale, width, true);
      await expect(page.getByRole("heading", { level: 1, name: locale === "vi" ? "Không tìm thấy dự án" : "Project not found", exact: true })).toBeVisible();
      await expect(page.locator(".studio-content-view")).toHaveCount(0);
      await page.screenshot({ path: `${out}/missing-project-${locale}-${width}-${browserName}.png` });
    });
  }
