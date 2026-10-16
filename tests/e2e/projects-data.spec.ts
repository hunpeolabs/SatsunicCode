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
      for (let n = 1; n <= (kind === "project" ? 21 : 1); n++) {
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
  await page.goto(`${empty ? emptyOrigin : ""}/projects?lang=${locale}`);
}
for (const locale of ["vi", "en"])
  for (const width of [1280, 320]) {
    test(`${locale} ${width} actual Firestore: denied -> retry -> rows`, async ({
      page,
      browserName,
    }) => {
      await setRules(
        'rules_version = "2"; service cloud.firestore { match /databases/{database}/documents { match /{doc=**} { allow read, write: if false; } } }',
      );
      await setup(page, locale, width);
      const cards = page.locator(".projects-library-card");
      await expect(cards).toHaveCount(2);
      await expect(cards.first()).toContainText(
        locale === "vi"
          ? "Danh sách hiện chưa truy cập được."
          : "This list is currently unavailable.",
      );
      await setRules(rules);
      for (const card of [cards.first(), cards.nth(1)]) {
        const retry = card.getByRole("button", {
          name: locale === "vi" ? "Thử lại" : "Retry",
          exact: true,
        });
        await retry.focus();
        await expect(retry).toBeFocused();
        await page.keyboard.press("Enter");
      }
      await expect(cards.first().locator(".studio-panel")).toHaveCount(20);
      await expect(cards.nth(1).locator(".studio-panel")).toHaveCount(1);
      await expect(cards.first()).not.toContainText(
        locale === "vi" ? "Chưa tải" : "Could not load",
      );
      await page
        .locator("#existing-projects")
        .evaluate((e) => e.scrollIntoView({ block: "start" }));
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      // Audit the settled route, after its normal 150ms opacity transition.
      // A mounted list can become readable before its ancestor finishes fading.
      await expect.poll(() => page.locator("#existing-projects").evaluate(element => {
        for (let node: Element | null = element; node; node = node.parentElement)
          if (Number(getComputedStyle(node).opacity) < 1) return false;
        return true;
      })).toBe(true);
      const scan = await new AxeBuilder({ page })
        .include("#existing-projects")
        .analyze();
      expect(scan.violations).toEqual([]);
      await page.screenshot({
        path: `${out}/recovered-${locale}-${width}-${browserName}.png`,
      });
      await cards
        .first()
        .getByRole("button", {
          name: locale === "vi" ? "Xem thêm" : "Show more",
        })
        .click();
      await expect(cards.first().locator(".studio-panel")).toHaveCount(21);
      const expectedLinks = Array.from(
        { length: 21 },
        (_, i) =>
          `/projects/layout-${String(i + 1).padStart(2, "0")}${locale === "vi" ? "?lang=vi" : ""}`,
      );
      expect(
        await cards
          .first()
          .locator("a")
          .evaluateAll((es) => es.map((e) => e.getAttribute("href"))),
      ).toEqual(expectedLinks);
      await cards.first().locator("a").first().click();
      await expect(page).toHaveURL(`http://127.0.0.1:5344${expectedLinks[0]}`);
      const heading = page.getByRole("heading", {
        level: 1,
        name: `${locale === "vi" ? "Thực hành" : "Practice"} project 1`,
        exact: true,
      });
      await expect(heading).toBeVisible();
      await expect(heading).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(
        page.locator(".studio-content-view > div.studio-prose"),
      ).toHaveText("Synthetic local exercise.");
      await expect(page.locator(".studio-outcome")).toHaveText(
        "Check a saved result.",
      );
    });
    test(`${locale} ${width} authoritative empty`, async ({
      page,
      browserName,
    }) => {
      await setup(page, locale, width, true);
      await expect(
        page.locator(".projects-library-card").first(),
      ).toContainText(
        locale === "vi"
          ? "Chưa có dự án được đăng."
          : "No projects published yet.",
      );
      await expect(page.locator(".projects-library-card").nth(1)).toContainText(
        locale === "vi"
          ? "Chưa có bài thực hành được đăng."
          : "No labs published yet.",
      );
      await page.locator("#existing-projects").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${out}/empty-${locale}-${width}-${browserName}.png`,
      });
    });
  }
test("pagination denial retries same page and retains existing rows", async ({
  page,
}) => {
  await setup(page);
  const card = page.locator(".projects-library-card").first();
  await expect(card.locator(".studio-panel")).toHaveCount(20);
  await setRules(
    'rules_version = "2"; service cloud.firestore { match /databases/{database}/documents { match /{doc=**} { allow read, write: if false; } } }',
  );
  await card.getByRole("button", { name: "Show more" }).click();
  await expect(
    card.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible();
  await expect(card.locator(".studio-panel")).toHaveCount(20);
  await setRules(rules);
  await card.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(card.locator(".studio-panel")).toHaveCount(21);
  expect(
    new Set(
      await card
        .locator("a")
        .evaluateAll((es) => es.map((e) => e.getAttribute("href"))),
    ).size,
  ).toBe(21);
});
test("network failure has a deadline and can recover", async ({ page }) => {
  await page.route("http://127.0.0.1:18084/**", (r) => r.abort());
  await setup(page);
  const card = page.locator(".projects-library-card").first();
  await expect(
    card.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible({ timeout: 20000 });
  await expect(card).not.toContainText("No projects published");
  await page.unroute("http://127.0.0.1:18084/**");
  await card.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(card.locator(".studio-panel")).toHaveCount(20, {
    timeout: 20000,
  });
});
test("switch language while first load is delayed; stale rows never replace new locale", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route("http://127.0.0.1:18084/**", async (r) => {
    await gate;
    await r.continue().catch(() => {});
  });
  await setup(page, "vi");
  await expect(page.locator(".projects-library-card").first()).toContainText(
    "Đang tải danh sách…",
  );
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  release();
  const card = page.locator(".projects-library-card").first();
  await expect(card.locator(".studio-panel")).toHaveCount(20);
  await expect(card.locator(".studio-panel").first()).toContainText("Practice");
  const expectedLinks = Array.from(
    { length: 20 },
    (_, i) => `/projects/layout-${String(i + 1).padStart(2, "0")}`,
  );
  expect(
    await card
      .locator("a")
      .evaluateAll((es) => es.map((e) => e.getAttribute("href"))),
  ).toEqual(expectedLinks);
  await card.locator("a").first().click();
  await expect(page).toHaveURL("http://127.0.0.1:5344/projects/layout-01");
  const heading = page.getByRole("heading", {
    level: 1,
    name: "Practice project 1",
    exact: true,
  });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.locator(".studio-content-view > div.studio-prose"),
  ).toHaveText("Synthetic local exercise.");
});
