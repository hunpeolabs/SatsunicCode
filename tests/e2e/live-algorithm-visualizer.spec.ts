import { test, expect, type Page } from "@playwright/test";
import { interpret } from "../../apps/web/src/features/workspace/visualizer/interpreter";
import { fixtures } from "../fixtures/visualizer/programs";
import AxeBuilder from "@axe-core/playwright";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const origin = process.env.VISUALIZER_APP_ORIGIN ?? "http://127.0.0.1:5173";
const fixturePort = Number(process.env.VISUALIZER_FIXTURE_PORT ?? 28862);
const evidence =
  process.env.VISUALIZER_EVIDENCE_DIR ??
  join(root, "docs/evidence/live-algorithm-visualizer-motion-v3");
const code = `function containsDuplicate(a) {
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (a[i] === a[j]) return true;
    }
  }
  return false;
}`;
let server: ViteDevServer;
let ownedFixture: string | undefined;
test.beforeAll(async () => {
  await mkdir(evidence, { recursive: true });
  const fixture = await mkdtemp(join(tmpdir(), "feedcode-visualizer-"));
  ownedFixture = fixture;
  await writeFile(
    join(fixture, "index.html"),
    '<html lang="en"><head><title>Owned published workspace integration</title></head><body><div id="root"></div><script type="module" src="/entry.jsx"></script></body></html>',
  );
  await writeFile(
    join(fixture, "entry.jsx"),
    `
import React from 'react'; import {createRoot} from 'react-dom/client'; import {MemoryRouter} from 'react-router-dom';
import Published from ${JSON.stringify("/@fs" + join(root, "apps/web/src/features/workspace/PublishedDsaWorkspace.tsx"))};
import {ToastProvider} from ${JSON.stringify("/@fs" + join(root, "apps/web/src/hooks/useToastNotice.tsx"))};
import {LanguageProvider} from ${JSON.stringify("/@fs" + join(root, "apps/web/src/i18n.tsx"))};
import ${JSON.stringify("/@fs" + join(root, "apps/web/src/styles.css"))};
const pair={binding:{revision:'owned-visualizer-v1',publicArtifactHash:'a'.repeat(64),hashFormat:'dsa-public-artifact-v1',interface:'json-solve-v1'},versions:{en:'owned-en',vi:'owned-vi'}};
const publicArtifact={slug:'owned-visualizer',revision:'owned-visualizer-v1',interface:'json-solve-v1',title:{en:'Owned array fixture',vi:'Mảng kiểm thử'},statement:{en:'Test component integration only.',vi:'Kiểm thử tích hợp.'},constraints:{en:'Owned fixture.',vi:'Dữ liệu kiểm thử.'},examples:[{input:[4,7,3],output:14},{input:[1,2],output:3}],starters:{javascript:'export function solve(data) { let sum = 0; for(let i=0; i<data.length; i++) { sum += data[i]; } return sum; }',python:'',typescript:'',java:''}};
createRoot(document.getElementById('root')).render(<MemoryRouter><LanguageProvider><ToastProvider><Published publication={{state:'PUBLISHED',pair,publicArtifact}} /></ToastProvider></LanguageProvider></MemoryRouter>);
`,
  );
  server = await createServer({
    root: fixture,
    configFile: false,
    plugins: [react()],
    cacheDir: join(fixture, "cache"),
    resolve: {
      alias: {
        react: join(root, "node_modules/react"),
        "react-dom": join(root, "node_modules/react-dom"),
        "react-router-dom": join(root, "node_modules/react-router-dom"),
      },
    },
    server: {
      host: "127.0.0.1",
      port: fixturePort,
      strictPort: true,
      fs: { strict: true, allow: [fixture, root] },
    },
  });
  await server.listen();
});
test.afterAll(async () => {
  await server?.close();
  if (ownedFixture) await rm(ownedFixture, { recursive: true, force: true });
});
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["127.0.0.1", "localhost"].includes(url.hostname) ||
      !url.protocol.startsWith("http")
      ? route.continue()
      : route.abort();
  });
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.editor", "textarea");
  });
});
async function open(
  page: Page,
  mobile = false,
  details = true,
  automatic = false,
) {
  await page.goto(`${origin}/practice/contains-duplicate?lang=en`);
  if (mobile)
    await page.getByRole("button", { name: "Code", exact: true }).click();
  await page
    .getByLabel("Programming language", { exact: true })
    .selectOption("javascript");
  if (mobile)
    await page.getByRole("button", { name: "Code", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Your source code", exact: true })
    .fill(code);
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Run & Visualize", exact: true }),
  ).toBeVisible();
  await prepareScreenshot(page);
  if (!automatic) await page.getByLabel("Live", { exact: true }).uncheck();
  if (details)
    await page.getByRole("button", { name: "Details", exact: true }).click();
}
async function run(page: Page) {
  await page
    .getByRole("button", { name: "Run & Visualize", exact: true })
    .click();
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "ready",
  );
}
async function prepareScreenshot(page: Page) {
  // Dismiss existing app overlays through their controls in this owned test context.
  const decline = page.getByRole("button", {
    name: /^(Turn off analytics|Tắt phân tích)$/,
  });

  if (await decline.isVisible()) await decline.click();
  const toast = page.locator(".satsunic-toast-close").first();
  if (await toast.isVisible()) await toast.click();
  await page.locator(".viz-content").evaluate((element) => {
    element.scrollTop = 0;
  });
}
test("actual current code, replay, input invalidation, panel controls and console coexist", async ({
  page,
}) => {
  await open(page);
  await run(page);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  const step = await page.locator(".viz-explanation").textContent();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".viz-explanation")).toHaveText(step!);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByLabel("Speed", { exact: true }).selectOption("4");
  const slider = page.getByRole("slider", { name: "Timeline" });
  await slider.fill((await slider.getAttribute("max")) ?? "0");
  await expect(page.locator(".viz-explanation")).toContainText(
    "Completed: true",
  );
  await page.getByRole("tab", { name: "Complexity", exact: true }).click();
  await expect(page.getByText("Local result: true")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Normalized theoretical growth chart" }),
  ).toBeVisible();
  const recordedStep = await slider.inputValue();
  await page.getByLabel("Illustrative input size", { exact: true }).fill("64");
  await page.getByLabel("Log scale", { exact: true }).uncheck();
  await page.getByRole("checkbox", { name: "O(n!)", exact: true }).uncheck();
  await expect(page.locator(".viz-chart svg path.curve-6")).toHaveCount(0);
  await expect(slider).toHaveValue(recordedStep);
  await expect(page.getByText("Local result: true")).toBeVisible();
  await page.getByLabel("Visualizer test case").selectOption({ value: "1" });
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "outdated",
  );
  await run(page);
  await expect(page.getByText("Local result: false")).toBeVisible();
  const separator = page.getByRole("separator", { name: "Resize Visualizer" });
  await separator.focus();
  await page.keyboard.press("ArrowUp");
  await expect(separator).toHaveAttribute("aria-valuenow", "33");
  const box = await separator.boundingBox();
  await page.mouse.move(box!.x + 20, box!.y + 3);
  await page.mouse.down();
  await page.mouse.move(box!.x + 20, box!.y - 45);
  await page.mouse.up();
  expect(Number(await separator.getAttribute("aria-valuenow"))).toBeGreaterThan(
    33,
  );
  await page
    .getByRole("button", { name: "Expand Visualizer", exact: true })
    .click();
  await expect(separator).toHaveAttribute("aria-valuenow", "75");
  await page
    .getByRole("button", { name: "Collapse Visualizer", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Run & Visualize" }),
  ).toBeHidden();
  await page
    .getByRole("button", { name: "Restore Visualizer", exact: true })
    .click();
  await page.getByRole("button", { name: "Console", exact: false }).click();
  await expect(
    page.getByRole("button", { name: "Run", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close Visualizer", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Visualizer", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("textbox", { name: "Your source code", exact: true }),
  ).toHaveValue(code);
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(page.locator(".viz-panel")).toBeVisible();
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(page.locator(".viz-panel")).toHaveCount(0);
});
test("Live debounce, no seek execution, errors, limits, cancellation and unsupported language", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Live", { exact: true }).check();
  const editor = page.getByRole("textbox", {
    name: "Your source code",
    exact: true,
  });
  await editor.fill("function containsDuplicate(a) { return 17; }");
  await page.waitForTimeout(300);
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "idle",
  );
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "playing",
  );
  // Pause at a known position: a short automatic trace may advance before a click.
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.waitForTimeout(950);
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await editor.fill("function containsDuplicate(");
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "syntax error",
  );
  await editor.fill(
    'function containsDuplicate(a) { throw new Error("owned error"); }',
  );
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "runtime error",
  );
  await editor.fill("function containsDuplicate(a) { while(true) {} }");
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "execution limit reached",
  );
  await editor.fill(
    'function containsDuplicate(a) { return fetch("https://example.com"); }',
  );
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "unsupported",
  );
  await page.getByLabel("Live", { exact: true }).uncheck();
  await editor.fill(code);
  await page.waitForTimeout(950);
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "outdated",
  );
  await page
    .getByRole("button", { name: "Close Visualizer", exact: true })
    .click();
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "idle",
  );
  await page
    .getByLabel("Programming language", { exact: true })
    .selectOption("python");
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "unsupported",
  );
});
test("Monaco decorates original source and clears stale highlight", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Open editor", exact: true }).click();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await run(page);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".visualizer-source-line")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Code textarea", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your source code", exact: true })
    .fill(code + "\n// edited");
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "outdated",
  );
  await expect(page.locator(".visualizer-source-line")).toHaveCount(0);
});
test("published workspace uses the real selected example and keeps Run/Submit controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(`http://127.0.0.1:${fixturePort}`);
  await page.getByRole("combobox").first().selectOption("javascript");
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await page.getByLabel("Live", { exact: true }).uncheck();
  const editor = await page.locator(".viz-editor").boundingBox(),
    panel = await page.locator(".viz-bottom").boundingBox();
  expect(editor!.height).toBeGreaterThan(panel!.height);
  await page.getByRole("button", { name: "Details", exact: true }).click();
  await run(page);
  await page.getByRole("tab", { name: "Complexity", exact: true }).click();
  await expect(page.getByText("Local result: 14")).toBeVisible();
  await expect(page.getByText("O(n)", { exact: true }).first()).toBeVisible();
  await page.getByLabel("Visualizer test case").selectOption({ value: "1" });
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "outdated",
  );
  await run(page);
  await expect(page.getByText("Local result: 3")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Submit", exact: true }),
  ).toBeDisabled();
});
for (const mobile of [false, true])
  test(`responsive, keyboard and reduced motion ${mobile ? "mobile" : "desktop"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, mobile);
    await run(page);
    const content = page.getByRole("tabpanel", {
      name: "Execution",
      exact: true,
    });
    await content.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".viz-status")).toHaveAttribute(
      "data-status",
      "paused",
    );
    const capabilities = page.locator(".viz-capabilities summary");
    await capabilities.focus();
    await page.keyboard.press("Space");
    await expect(page.locator(".viz-capabilities")).toHaveAttribute("open", "");
    await expect(page.locator(".viz-status")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await page.keyboard.press("Space");
    await page
      .getByRole("button", { name: "Expand Visualizer", exact: true })
      .click();
    expect(
      await page
        .locator(".viz-bar-zone")
        .first()
        .evaluate((e) => e.getBoundingClientRect().height),
    ).toBeGreaterThan(28);
    expect(
      await page
        .locator(".viz-cell")
        .first()
        .evaluate((e) => getComputedStyle(e).transitionDuration),
    ).toBe("0s");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await prepareScreenshot(page);
    await page.screenshot({
      path: join(evidence, `${mobile ? "mobile" : "desktop"}-execution.png`),
      fullPage: true,
      animations: "disabled",
    });
    const violations = (
      await new AxeBuilder({ page }).include(".viz-dock").analyze()
    ).violations;
    expect(
      violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    await expect(page.locator(".viz-status")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await page.screenshot({
      path: join(evidence, `${mobile ? "mobile" : "desktop"}-execution.png`),
      fullPage: true,
      animations: "disabled",
    });
  });

for (const [i, fixture] of fixtures.entries())
  test(`real worker fixture: ${fixture.name}`, async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Console", exact: false }).click();
    await page.getByLabel("Visualizer test case").selectOption({ value: "-1" });
    const input =
      i === 0
        ? [4, 7, 3, 9]
        : i === 1
          ? [1, 3, 5, 7, 9, 11]
          : i === 4
            ? [5]
            : fixture.input;
    await page
      .getByRole("textbox", { name: "Test input", exact: true })
      .fill(JSON.stringify(input));
    const wrapper =
      i < 2
        ? "function containsDuplicate(a){return solve({arr:a,target:7});}"
        : i === 4
          ? "function containsDuplicate(a){return solve(a[0]);}"
          : "function containsDuplicate(a){return solve(a);}";
    await page
      .getByRole("textbox", { name: "Your source code", exact: true })
      .fill(fixture.source + "\n" + wrapper);
    await run(page);
    const slider = page.getByRole("slider", { name: "Timeline" });
    await slider.fill((await slider.getAttribute("max")) ?? "0");
    if (i === 2 || i === 3)
      expect(await page.locator(".viz-cell strong").allTextContents()).toEqual(
        (i === 2 ? [1, 2, 4, 5, 8] : [5, 4, 3, 2, 1]).map(String),
      );
    else
      await expect(page.locator(".viz-explanation")).toHaveText(
        `Completed: ${i === 0 ? 1 : i === 1 ? 3 : 120}.`,
      );
  });
test("Vietnamese light surface and saved preferences", async ({ page }) => {
  await open(page);
  await run(page);
  await page.getByLabel("Speed", { exact: true }).selectOption("2");
  const separator = page.getByRole("separator", { name: "Resize Visualizer" });
  await separator.focus();
  await page.keyboard.press("ArrowUp");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("feedcode.visualizer.height.compact.v2"),
    ),
  ).toBe("33");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("feedcode.visualizer.speed"),
    ),
  ).toBe("2");
  await page.goto(`${origin}/practice/contains-duplicate?lang=vi`);
  await page
    .getByLabel("Ngôn ngữ lập trình", { exact: true })
    .selectOption("javascript");
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(page.getByLabel("Tốc độ", { exact: true })).toHaveValue("2");
  await expect(
    page.getByRole("separator", { name: "Điều chỉnh chiều cao Visualizer" }),
  ).toHaveAttribute("aria-valuenow", "33");
  await page.getByLabel("Live", { exact: true }).uncheck();
  await page
    .getByRole("button", { name: "Chạy và trực quan hóa", exact: true })
    .click();
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "ready",
  );
  await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  await expect(page.locator(".viz-explanation")).toContainText("Gán");
  await page
    .getByRole("button", { name: "Mở rộng Visualizer", exact: true })
    .click();
  await page.evaluate(() => {
    document.body.dataset.theme = "light";
    document.querySelector(".app")?.classList.remove("dark");
  });
  await prepareScreenshot(page);
  await page.screenshot({
    path: join(evidence, "vietnamese-light.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(
    (
      await new AxeBuilder({ page }).include(".viz-dock").analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
});
test("range markers follow recorded variables rather than a guessed algorithm", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("textbox", { name: "Your source code", exact: true })
    .fill(
      "function containsDuplicate(a){ let left=0; let right=a.length-1; while(left<right){ left++; } return left; }",
    );
  await run(page);
  await page.getByText("Range markers (optional)", { exact: true }).click();
  const start = page.getByRole("combobox", {
      name: "Range start",
      exact: true,
    }),
    end = page.getByRole("combobox", { name: "Range end", exact: true });
  const slider = page.getByRole("slider", { name: "Timeline" });
  await slider.fill("3");
  const left = (await start.locator("option").allTextContents()).find((v) =>
    v.startsWith("left"),
  )!;
  const right = (await end.locator("option").allTextContents()).find((v) =>
    v.startsWith("right"),
  )!;
  expect(left).toBeTruthy();
  expect(right).toBeTruthy();
  await start.selectOption({ label: left });
  await end.selectOption({ label: right });
  await expect(
    page.getByText("Selected range: [0, 3]", { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.viz-cell[data-range="true"]')).toHaveCount(4);
  await slider.fill("7");
  await expect(
    page.getByText("Selected range: [1, 3]", { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.viz-cell[data-range="true"]')).toHaveCount(3);
});
test("a failed panel chunk preserves the editor and close control", async ({
  page,
}) => {
  await page.route("**/VisualizerPanel*", (route) => route.abort());
  await page.goto(`${origin}/practice/contains-duplicate?lang=en`);
  await page
    .getByLabel("Programming language", { exact: true })
    .selectOption("javascript");
  await page
    .getByRole("textbox", { name: "Your source code", exact: true })
    .fill(code);
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Visualizer could not load" }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your source code", exact: true }),
  ).toHaveValue(code);
  await page.getByRole("button", { name: "Visualizer", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Visualizer", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
});

for (const mobile of [false, true])
  test(`compact code-first dock ${mobile ? "mobile" : "desktop"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1000 });
    await open(page, mobile, false, true);
    await expect(page.getByLabel("Live", { exact: true })).toBeChecked();
    await expect(page.locator(".viz-status")).toHaveAttribute(
      "data-status",
      "playing",
    );
    const timeline = page.getByRole("slider", {
      name: "Timeline",
      exact: true,
    });
    await expect
      .poll(async () => Number(await timeline.inputValue()))
      .toBeGreaterThan(0);
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    const pausedStep = await timeline.inputValue();
    await page.waitForTimeout(950);
    await expect(timeline).toHaveValue(pausedStep);
    await expect(
      page.getByRole("tab", { name: "Complexity", exact: true }),
    ).toHaveCount(0);
    await expect(page.locator(".viz-frames")).toHaveCount(0);
    await expect(page.locator(".viz-capabilities")).toHaveCount(0);
    await expect(page.locator(".viz-cell")).toHaveCount(4);
    const markerBox = await page.locator(".viz-pointer").first().boundingBox();
    const contentBox = await page.locator(".viz-content").boundingBox();
    expect(markerBox!.y + markerBox!.height).toBeLessThanOrEqual(
      contentBox!.y + contentBox!.height,
    );
    const editor = await page.locator(".viz-editor").boundingBox(),
      panel = await page.locator(".viz-bottom").boundingBox();
    expect(editor!.height).toBeGreaterThan(panel!.height * 1.4);
    const step = await page
      .getByRole("slider", { name: "Timeline", exact: true })
      .inputValue();
    await page.getByRole("button", { name: "Details", exact: true }).click();
    await expect(
      page.getByRole("tab", { name: "Complexity", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Details", exact: true }).click();
    await expect(
      page.getByRole("slider", { name: "Timeline", exact: true }),
    ).toHaveValue(step);
    await prepareScreenshot(page);
    await page.screenshot({
      path: join(evidence, `compact-${mobile ? "mobile" : "desktop"}.png`),
      fullPage: true,
      animations: "disabled",
    });
    expect(
      (
        await new AxeBuilder({ page }).include(".viz-dock").analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

for (const locale of ["en", "vi"])
  test(`compact mobile header ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(`${origin}/practice/contains-duplicate?lang=${locale}`);
    if (locale === "vi")
      await page.evaluate(() => {
        document.body.dataset.theme = "light";
        document.querySelector(".app")?.classList.remove("dark");
      });
    const signin = page.getByRole("button", {
      name: locale === "vi" ? "Đăng nhập bằng Google" : "Sign in with Google",
      exact: true,
    });
    await expect(signin).toBeVisible();
    await expect(page.locator(".workspace-signin-short")).toHaveText(
      locale === "vi" ? "Đăng nhập" : "Sign in",
    );
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const header = await page.locator(".workspace-topbar").boundingBox();
      const login = await signin.boundingBox();
      expect(header!.height).toBeLessThanOrEqual(48);
      expect(login!.width).toBeLessThan(125);
      expect(login!.y + login!.height).toBeLessThanOrEqual(
        header!.y + header!.height,
      );
      expect(login!.x + login!.width).toBeLessThanOrEqual(width);
    }
    const codeTab = page.getByRole("button", {
      name: locale === "vi" ? "Viết mã" : "Code",
      exact: true,
    });
    await codeTab.focus();
    await page.keyboard.press("Enter");
    await expect(codeTab).toHaveAttribute("aria-pressed", "true");
    expect((await codeTab.boundingBox())!.height).toBeLessThanOrEqual(44);
    expect(
      await codeTab.evaluate((el) => getComputedStyle(el).backgroundColor),
    ).toBe("rgba(0, 0, 0, 0)");
    await expect(page.locator("#workspace-editor")).toBeVisible();
    const questionTab = page.getByRole("button", {
      name: locale === "vi" ? "Đề bài" : "Question",
      exact: true,
    });
    await questionTab.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#workspace-question")).toBeVisible();
    await codeTab.click();
    const decline = page.getByRole("button", {
      name: /^(Turn off analytics|Tắt phân tích)$/,
    });
    if (await decline.isVisible()) await decline.click();
    await page.screenshot({
      path: join(evidence, `mobile-header-${locale}.png`),
      fullPage: true,
    });
    expect(
      (
        await new AxeBuilder({ page })
          .include(".workspace-topbar")
          .include(".workspace-mobile-views")
          .analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

test("automatic playback refreshes edits and selected inputs, completes once, and stops while collapsed", async ({
  page,
}) => {
  await open(page, false, false, true);
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "playing",
  );
  const editor = page.getByRole("textbox", {
    name: "Your source code",
    exact: true,
  });
  await editor.fill("function containsDuplicate(a) { return a.length; }");
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "outdated",
  );
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "completed",
  );
  await expect(page.locator(".viz-explanation")).toHaveText("Completed: 4.");
  await page.waitForTimeout(950);
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "completed",
  );
  await page.getByRole("button", { name: "Details", exact: true }).click();
  await page.getByLabel("Visualizer test case").selectOption("2");
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "completed",
  );
  await expect(page.locator(".viz-explanation")).toHaveText("Completed: 0.");
  await page
    .getByRole("button", { name: "Collapse Visualizer", exact: true })
    .click();
  await editor.fill("function containsDuplicate(a) { return 42; }");
  await page.waitForTimeout(950);
  await expect(page.locator(".viz-content")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Restore Visualizer", exact: true })
    .click();
  await expect(page.locator(".viz-status")).toHaveAttribute(
    "data-status",
    "completed",
  );
  await expect(page.locator(".viz-explanation")).toHaveText("Completed: 42.");
});

const motionCode =
  "function containsDuplicate(a) { let i=0; i=2; a[1]=-9; return a[0]>a[1]; }";
const motionTrace = interpret({
  source: motionCode,
  input: [42, 7, 42, 19],
  entry: "containsDuplicate",
  language: "javascript",
  runId: "owned-motion",
  revision: "1",
  inputId: "owned",
});
const pointerStep = motionTrace.events.find(
  (e) => e.detail === "Set i to 0.",
)!.seq;
const writeStep = motionTrace.events.find((e) => e.kind === "write")!.seq;
const compareStep = motionTrace.events.find((e) => e.kind === "compare")!.seq;

test("recorded pointer and write motion, pause and seeking snap, reduced-motion", async ({
  page,
}) => {
  await open(page, false, false);
  await page
    .getByRole("textbox", { name: "Your source code", exact: true })
    .fill(motionCode);
  await run(page);
  const timeline = page.getByRole("slider", { name: "Timeline", exact: true });
  await timeline.fill(String(pointerStep));
  const pointer = page.locator('.viz-pointer[title="i = 0"]');
  await expect(pointer).toBeVisible();
  await page.getByLabel("Speed", { exact: true }).selectOption("0.5");
  // Sample in the browser before playback: driver polling can miss a short
  // transition on a busy browser even when the animation rendered correctly.
  await page.evaluate(() => {
    const samples: number[] = [];
    Object.assign(window, { __vizMotionSamples: samples });
    const until = performance.now() + 6000;
    function sample() {
      const marker = document.querySelector('.viz-pointer[title="i = 2"]');
      if (marker)
        samples.push(
          new DOMMatrixReadOnly(getComputedStyle(marker).transform).m41,
        );
      if (performance.now() < until) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const moved = page.locator('.viz-pointer[title="i = 2"]');
  await expect(moved).toBeVisible();
  await expect
    .poll(
      async () =>
        page.evaluate(() =>
          (
            window as unknown as { __vizMotionSamples: number[] }
          ).__vizMotionSamples.some((x) => x > 0 && x < 128),
        ),
      { intervals: [20] },
    )
    .toBe(true);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.locator(".viz-array-stage")).toHaveAttribute(
    "data-motion",
    "false",
  );
  expect(
    await moved.evaluate(
      (e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m41,
    ),
  ).toBe(128);
  await timeline.fill(String(pointerStep));
  expect(
    await pointer.evaluate(
      (e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m41,
    ),
  ).toBe(0);
  await timeline.fill(String(writeStep - 1));
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.locator('.viz-cell[data-active="write"] strong'),
  ).toHaveText("-9");
  await expect(page.locator(".viz-write-before")).toHaveText("7 →");
  expect(
    await page
      .locator(".viz-focus-ring")
      .evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("viz-focus");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await timeline.fill(String(pointerStep));
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(moved).toBeVisible();
  expect(
    await moved.evaluate((e) => getComputedStyle(e).transitionDuration),
  ).toBe("0s");
  expect(
    await moved.evaluate(
      (e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m41,
    ),
  ).toBe(128);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
});

for (const mobile of [false, true])
  test(`signed values and evidence-backed comparison ${mobile ? "mobile" : "desktop"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1000 });
    await open(page, mobile, false);
    await page
      .getByRole("textbox", { name: "Your source code", exact: true })
      .fill(motionCode);
    await run(page);
    const timeline = page.getByRole("slider", {
      name: "Timeline",
      exact: true,
    });
    await timeline.fill(String(compareStep));
    await expect(
      page.locator('.viz-cell[data-active="compare"] strong'),
    ).toHaveText(["42", "-9"]);
    await expect(page.locator(".viz-compare-link")).toHaveCount(1);
    await expect(
      page.locator('.viz-value-bar[data-negative="true"]'),
    ).toHaveCount(1);
    await expect(page.locator(".viz-cell strong")).toHaveText([
      "42",
      "-9",
      "42",
      "19",
    ]);
    await expect(page.locator(".viz-array-stage")).toHaveAttribute(
      "data-motion",
      "false",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await prepareScreenshot(page);
    await page.screenshot({
      path: join(evidence, `motion-${mobile ? "mobile" : "desktop"}.png`),
      fullPage: true,
      animations: "disabled",
    });
    expect(
      (
        await new AxeBuilder({ page }).include(".viz-dock").analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
    await page
      .getByRole("textbox", { name: "Your source code", exact: true })
      .fill('function containsDuplicate(a) { a[0]="word"; return a; }');
    await run(page);
    await timeline.fill((await timeline.getAttribute("max"))!);
    await expect(page.locator(".viz-cell strong").first()).toHaveText('"word"');
    await expect(page.locator(".viz-value-bar")).toHaveCount(0);
    await expect(page.locator(".viz-array-stage .sr-only").last()).toHaveText(
      "Cells show recorded values. Up to three index variables are marked. Inspect more in Details.",
    );
  });
