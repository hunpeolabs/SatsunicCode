import { test, expect, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { tmpdir } from "node:os";
import { join } from "node:path";
const evidence =
  process.env.EDITOR_EVIDENCE_DIR ?? join(tmpdir(), "dsa-editor-v4");
const origin = process.env.VISUALIZER_APP_ORIGIN ?? "http://127.0.0.1:28861";
const source = `function containsDuplicate(a) {
    for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length; j++) {
            if (a[i] === a[j]) return true;
        }
    }
    return false;
}`;
test.beforeEach(async ({ page }) => {
  await mkdir(evidence, { recursive: true });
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
async function open(page: Page, code = source, language = "javascript", locale: "en" | "vi" = "en") {
  await page.goto(`${origin}/practice/contains-duplicate?lang=${locale}`);
  await page.bringToFront();
  await expect
    .poll(() => page.evaluate(() => document.visibilityState))
    .toBe("visible");
  if ((page.viewportSize()?.width ?? 1440) < 760)
    await page.getByRole("button", { name: locale === "en" ? "Code" : "Viết mã", exact: true }).click();
  const decline = page.getByRole("button", {
    name: locale === "en" ? "Turn off analytics" : "Tắt phân tích",
    exact: true,
  });
  if (await decline.isVisible()) await decline.click();
  await page
    .getByLabel(locale === "en" ? "Programming language" : "Ngôn ngữ lập trình", { exact: true })
    .selectOption(language);
  await page
    .getByRole("textbox", { name: locale === "en" ? "Your source code" : "Mã của bạn", exact: true })
    .fill(code);
  await page.getByRole("button", { name: locale === "en" ? "Open editor" : "Bật màu cú pháp", exact: true }).click();
  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText(
    code.split("\n")[0]!,
  );
}
async function editorShortcut(page: Page, key: "A" | "Z") {
  // Monaco uses the browser user agent, while Playwright ControlOrMeta uses
  // the runner OS. Linux WebKit can report Macintosh, so bind to Monaco's rule.
  const modifier = await page.evaluate(() => navigator.userAgent.includes("Macintosh") ? "Meta" : "Control");
  await page.keyboard.press(`${modifier}+${key}`);
}
async function draft(page: Page) {
  return page.evaluate(() => {
    const key = Object.keys(sessionStorage).find(
      (k) => k.includes("contains-duplicate-v1") && k.endsWith(":recovery"),
    );
    return key
      ? (JSON.parse(sessionStorage.getItem(key)!).source as string)
      : "";
  });
}
test("rich editor colors, formatting and undo", async ({ page }) => {
  const formatterRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("format-code.worker-"))
      formatterRequests.push(request.url());
  });
  const unformatted =
    'function containsDuplicate(a){const message="hello";return a.length>2;}';
  await open(page, unformatted);
  await expect
    .poll(() =>
      page
        .locator(".view-lines span[class*=mtk]")
        .evaluateAll(
          (elements) =>
            new Set(elements.map((e) => getComputedStyle(e).color)).size,
        ),
    )
    .toBeGreaterThan(3);
  expect(formatterRequests).toHaveLength(0);
  await page.getByRole("button", { name: "Format code", exact: true }).click();
  await expect.poll(() => draft(page)).toContain("\n");
  expect(formatterRequests.length).toBeGreaterThan(0);
  await editorShortcut(page, "Z");
  await expect.poll(() => draft(page)).toBe(unformatted);
});
test("Python Enter and selection indentation preserve source and undo", async ({
  page,
}) => {
  await open(page, "def solve(a):", "python");
  const editor = page.getByRole("textbox", {
    name: "Source code editor",
    exact: true,
  });
  await editor.focus();
  await editorShortcut(page, "A");
  await page.keyboard.insertText("def solve(a):");
  await expect.poll(() => draft(page)).toBe("def solve(a):");
  await page.keyboard.press("Enter");
  await page.keyboard.type("return a");
  await expect.poll(() => draft(page)).toBe("def solve(a):\n    return a");
  await page
    .getByRole("button", { name: "Indent selection", exact: true })
    .click();
  await expect.poll(() => draft(page)).toBe("def solve(a):\n        return a");
  await page
    .getByRole("button", { name: "Outdent selection", exact: true })
    .click();
  await expect.poll(() => draft(page)).toBe("def solve(a):\n    return a");
  await expect(
    page.getByRole("button", { name: "Format code", exact: true }),
  ).toBeDisabled();
});
test("JavaScript braces auto-indent and Tab reverses selected indentation", async ({
  page,
}) => {
  await open(page, "function containsDuplicate(a) {");
  // Language grammars load asynchronously. Exercise editing once the opening
  // line has tokens, rather than racing the lazy grammar's first registration.
  await expect
    .poll(() =>
      page
        .locator(".view-lines span[class*=mtk]")
        .evaluateAll(
          (elements) =>
            new Set(elements.map((e) => getComputedStyle(e).color)).size,
        ),
    )
    .toBeGreaterThan(1);
  const editor = page.getByRole("textbox", {
    name: "Source code editor",
    exact: true,
  });
  await editor.focus();
  await editorShortcut(page, "A");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.type("return a;");
  // Wait for the edited line to render before typing into the next line.
  // Monaco deliberately defers on-type indentation for untokenized new lines.
  await expect(page.locator(".view-lines > .view-line").nth(1)).toContainText(
    "return a;",
  );
  await page.keyboard.press("Enter");
  await expect(page.locator(".view-lines > .view-line")).toHaveCount(3);
  await page.keyboard.type("}");
  const formatted = "function containsDuplicate(a) {\n    return a;\n}";
  await expect.poll(() => draft(page)).toBe(formatted);
  await editorShortcut(page, "A");
  await page.keyboard.press("Tab");
  await expect
    .poll(() => draft(page))
    .toBe(
      formatted
        .split("\n")
        .map((line) => "    " + line)
        .join("\n"),
    );
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => draft(page)).toBe(formatted);
});
test("typing and paint measurements", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const largeSource = source + "\n" + "// padding\n".repeat(1800);
  await open(page, largeSource);
  const samples: Record<string, unknown> = {};
  for (const live of [false, true]) {
    if (live) {
      await page
        .getByRole("button", { name: "Visualizer", exact: true })
        .click();
      await expect(page.locator(".viz-status")).toHaveAttribute(
        "data-status",
        /playing|completed/,
      );
    }
    const editor = page.getByRole("textbox", {
      name: "Source code editor",
      exact: true,
    });
    await editor.focus();
    await editorShortcut(page, "A");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.insertText("// ");
    await page.evaluate(() => {
      const latencies: number[] = [],
        longTasks: number[] = [];
      Object.assign(window, { editorPerf: { latencies, longTasks } });
      document.addEventListener(
        "keydown",
        () => {
          const start = performance.now();
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              latencies.push(performance.now() - start),
            ),
          );
        },
        {
          capture: true,
          signal: (() => {
            const abort = new AbortController();
            setTimeout(() => abort.abort(), 8000);
            return abort.signal;
          })(),
        },
      );
      if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
        const observer = new PerformanceObserver((list) =>
          longTasks.push(...list.getEntries().map((e) => e.duration)),
        );
        observer.observe({ type: "longtask" });
        setTimeout(() => observer.disconnect(), 8000);
      }
    });
    await page.keyboard.type("typing stays responsive while editing", {
      delay: 35,
    });
    await page.keyboard.press("Enter");
    await expect
      .poll(() => draft(page))
      .toContain("// typing stays responsive while editing\n");
    await page.waitForTimeout(100);
    samples[live ? "live" : "closed"] = await page.evaluate(() => {
      const { latencies, longTasks } = (
        window as unknown as {
          editorPerf: { latencies: number[]; longTasks: number[] };
        }
      ).editorPerf;
      const sorted = [...latencies].sort((a, b) => a - b);
      return {
        count: sorted.length,
        p50: sorted[Math.floor(sorted.length * 0.5)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        longTasksSupported:
          PerformanceObserver.supportedEntryTypes.includes("longtask"),
        maxLongTask: PerformanceObserver.supportedEntryTypes.includes(
          "longtask",
        )
          ? Math.max(0, ...longTasks)
          : null,
      };
    });
  }
  await writeFile(
    `${evidence}/${process.env.EDITOR_MEASURE_PHASE ?? "after"}-${info.project.name}.json`,
    JSON.stringify(samples, null, 2),
  );
});

for (const [language, code] of [
  [
    "typescript",
    'function solve(a: number[]): number { const label: string = "value"; return 2; }',
  ],
  [
    "java",
    'class Solution { public int solve(int[] a) { String label = "value"; return 2; } }',
  ],
  ["python", 'def solve(a):\n    label = "value"\n    return 2'],
] as const)
  test(`syntax colors ${language}`, async ({ page }) => {
    await open(page, code, language);
    await expect
      .poll(() =>
        page
          .locator(".view-lines span[class*=mtk]")
          .evaluateAll(
            (els) => new Set(els.map((e) => getComputedStyle(e).color)).size,
          ),
      )
      .toBeGreaterThan(3);
    if (language === "typescript") {
      await page
        .getByRole("button", { name: "Format code", exact: true })
        .click();
      await expect.poll(() => draft(page)).toContain("\n");
    }
  });
for (const mobile of [false, true])
  test(`code surface and keyboard ${mobile ? "mobile" : "desktop"}`, async ({
    page,
  }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1000 });
    await open(page);
    if (mobile)
      await page.evaluate(() => {
        document.body.dataset.theme = "light";
        document.querySelector(".app")?.classList.remove("dark");
      });
    await page.getByRole("button", { name: "Visualizer", exact: true }).click();
    await expect(page.locator(".viz-status")).toHaveAttribute(
      "data-status",
      /playing|completed/,
    );
    const pause = page.getByRole("button", { name: "Pause", exact: true });
    if (await pause.isVisible()) await pause.click();
    await expect(
      page.locator(".monaco-editor .visualizer-source-line").first(),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Tab moves focus", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Tab moves focus", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Tab");
    expect(
      await page
        .getByRole("textbox", { name: "Source code editor", exact: true })
        .evaluate((el) => el === document.activeElement),
    ).toBe(false);
    await page
      .getByRole("button", { name: "Tab moves focus", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Tab moves focus", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    const toolbar = await page.locator(".workspace-code-tools").boundingBox();
    expect(toolbar!.x + toolbar!.width).toBeLessThanOrEqual(
      mobile ? 390 : 1440,
    );
    expect(toolbar!.height).toBeLessThanOrEqual(40);
    await page.screenshot({
      path: `${evidence}/${info.project.name}-${mobile ? "mobile" : "desktop"}.png`,
      fullPage: true,
    });
    expect(
      (
        await new AxeBuilder({ page })
          .include(".workspace-code-tools")
          .analyze()
      ).violations,
    ).toEqual([]);
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(() => !!document.querySelector("vite-error-overlay")),
    ).toBe(false);
  });
test("formatter errors and cancelled results preserve current edits", async ({
  page,
}) => {
  await open(page, "function containsDuplicate(a) {");
  await page.getByRole("button", { name: "Format code", exact: true }).click();
  await expect(
    page.getByText("Formatting is unavailable. Try again.", { exact: true }),
  ).toBeVisible();
  await expect.poll(() => draft(page)).toBe("function containsDuplicate(a) {");
  let release: (() => void) | undefined;
  await page.route("**/format-code.worker-*.js", async (route) => {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.continue().catch(() => {});
  });
  await page.getByRole("button", { name: "Format code", exact: true }).click();
  await expect.poll(() => !!release).toBe(true);
  await editorShortcut(page, "A");
  await page.keyboard.insertText(
    "function containsDuplicate(a) { return true; }",
  );
  release!();
  await expect(
    page.getByRole("button", { name: "Format code", exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(300);
  await expect
    .poll(() => draft(page))
    .toBe("function containsDuplicate(a) { return true; }");
});

test("large source and clipboard paste guard preserve the draft", async ({
  page,
}, info) => {
  const pasted = source + "\n" + "// paste fixture\n".repeat(1200);
  // Synthetic valid paste reaches Monaco in Chromium only. Other engines seed
  // the same large draft; all engines exercise our oversized-paste capture guard.
  const syntheticPasteSupported = info.project.name === "chromium";
  await open(page, syntheticPasteSupported ? "// seed" : pasted);
  const editor = page.getByRole("textbox", {
    name: "Source code editor",
    exact: true,
  });
  await editor.focus();
  await editorShortcut(page, "A");
  const elapsed = syntheticPasteSupported
    ? await editor.evaluate((el, value) => {
        const start = performance.now(),
          transfer = new DataTransfer();
        transfer.setData("text/plain", value);
        el.dispatchEvent(
          new ClipboardEvent("paste", {
            clipboardData: transfer,
            bubbles: true,
            cancelable: true,
          }),
        );
        return performance.now() - start;
      }, pasted)
    : null;
  await expect.poll(() => draft(page)).toBe(pasted);
  await editor.evaluate((el) => {
    // Explicit test clipboard data: Firefox strips synthetic ClipboardEvent
    // payloads. This verifies the React capture guard, not the OS clipboard.
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", {
      value: { getData: () => "x".repeat(100001) },
    });
    el.dispatchEvent(event);
  });
  await expect(
    page.locator(".workspace-code-surface > [role=alert]"),
  ).toContainText("100,000");
  await expect.poll(() => draft(page)).toBe(pasted);
  await writeFile(
    `${evidence}/paste-${info.project.name}.json`,
    JSON.stringify({
      characters: pasted.length,
      syntheticPasteSupported,
      synchronousPasteMs: elapsed,
      nativeClipboard: "NOT_RUN",
    }),
  );
});
test("editor load failure retains editable draft and plain text upgrade", async ({
  page,
}) => {
  await page.route("**/CodeEditor-*.js", (route) => route.abort());
  await page.goto(`${origin}/practice/contains-duplicate?lang=en`);
  const code = page.getByRole("textbox", {
    name: "Your source code",
    exact: true,
  });
  await code.fill("# keep this draft");
  await page
    .getByRole("button", { name: "Enable syntax colors", exact: true })
    .click();
  await expect(
    page.getByText(
      "The editor could not load. Continue in the code textarea; your draft is preserved.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(code).toHaveValue("# keep this draft");
  await code.fill("# still editable");
  await expect.poll(() => draft(page)).toBe("# still editable");
});

test("Vietnamese mobile editor labels fit and keep formatting reversible", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await open(page, "function containsDuplicate(a){return a.length>2;}", "javascript", "vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(
    page.getByRole("group", { name: "Công cụ soạn mã" }),
  ).toBeVisible();
  const original = await draft(page);
  await page.getByRole("button", { name: "Định dạng", exact: true }).click();
  await expect.poll(() => draft(page)).toContain("\n");
  await editorShortcut(page, "Z");
  await expect.poll(() => draft(page)).toBe(original);
  const toolbar = await page.locator(".workspace-code-tools").boundingBox();
  expect(toolbar!.x + toolbar!.width).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: `${evidence}/${info.project.name}-mobile-vi.png`,
    fullPage: true,
  });
});

for (const locale of ["en", "vi"] as const) {
  test(`compact execution actions ${locale}`, async ({ page, browserName }) => {
    const output = join(evidence, "actions");
    await mkdir(output, { recursive: true });
    const executionRequests: string[] = [];
    page.on("request", (request) => {
      if (/getExecutionCapabilities|dispatchDsaExecution/.test(request.url()))
        executionRequests.push(request.url());
    });
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}/practice/contains-duplicate?lang=${locale}`);
      if (width < 760)
        await page
          .getByRole("button", {
            name: locale === "en" ? "Code" : "Viết mã",
            exact: true,
          })
          .click();
      const decline = page.getByRole("button", {
        name: locale === "en" ? "Turn off analytics" : "Tắt phân tích",
        exact: true,
      });
      // Fresh context chooses once; later full navigations restore the saved choice.
      // The observed lane exposes this choice. No opt-in or provider call.
      if (width === 320) {
        await expect(decline).toBeVisible();
        await decline.click();
      }
      await expect.poll(() => page.evaluate(() =>
        localStorage.getItem("feedcode.analytics-consent.v2"),
      )).toBe("denied");
      await expect(page.locator(".analytics-choice")).toHaveCount(0);
      const editor = page.getByRole("textbox", {
        name: locale === "en" ? "Your source code" : "Mã của bạn",
        exact: true,
      });
      await editor.fill("def solve(a):\n    return len(a)");
      const actions = page.locator(".execution-actions");
      const run = actions.getByRole("button", {
        name: locale === "en" ? "Run" : "Chạy",
        exact: true,
      });
      const submit = actions.getByRole("button", {
        name: locale === "en" ? "Submit" : "Nộp bài",
        exact: true,
      });
      await expect(run).toBeVisible();
      await expect(run).toBeDisabled();
      await expect(submit).toBeDisabled();
      const reason =
        locale === "en"
          ? "Running and submitting code is not available for this problem yet."
          : "Bài này chưa hỗ trợ chạy hoặc nộp mã.";
      await expect(run).toHaveAccessibleDescription(reason);
      await expect(submit).toHaveAttribute("title", reason);
      await expect(
        page.getByText(/Runner not connected|Runner chưa kết nối/),
      ).toHaveCount(0);
      const a = (await run.boundingBox())!;
      const b = (await submit.boundingBox())!;
      expect(a.width).toBe(b.width);
      expect(a.height).toBe(32);
      expect(b.height).toBe(32);
      expect(a.y).toBe(b.y);
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      await editor.focus();
      for (const modifier of ["Control", "Meta"]) {
        await page.keyboard.press(`${modifier}+Enter`);
        await page.keyboard.press(`${modifier}+Shift+Enter`);
      }
      const consoleButton = page.getByRole("button", {
        name: locale === "en" ? "Console" : "Bảng kết quả",
        exact: true,
      });
      await consoleButton.click();
      await expect(
        page.getByText(
          locale === "en" ? "No execution yet." : "Chưa có lần chạy.",
          { exact: true },
        ),
      ).toBeVisible();
      await consoleButton.click();
      expect(executionRequests).toEqual([]);
      await page.screenshot({
        path: `${output}/${browserName}-${locale}-${width}.png`,
      });
    }
    const accessibility = await new AxeBuilder({ page })
      .include(".execution-actions")
      .analyze();
    expect(accessibility.violations).toEqual([]);
  });
}
