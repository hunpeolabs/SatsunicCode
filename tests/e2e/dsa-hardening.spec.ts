import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { blankStudioInput } from "../../packages/domain/src/studio";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
  throw Error("Explicit demo emulator required");
const db = getFirestore(
  initializeApp(
    { projectId: "demo-satsuniccode" },
    `dsa-browser-${Date.now()}`,
  ),
);
async function identity(page: Page) {
  return page.evaluate(
    async ({ repoRoot, argument: email }) => {
      const path = repoRoot + "/tests/e2e/fixtures/emulator-identity.ts";
      await (
        await import(/* @vite-ignore */ path)
      ).createSyntheticIdentity(email);
      const firebasePath = "/src/firebase.ts";
      return (await import(/* @vite-ignore */ firebasePath)).auth.currentUser
        .uid as string;
    },
    {
      repoRoot: repoViteRoot,
      argument: `dsa-hardening-${crypto.randomUUID()}@example.test`,
    },
  );
}
async function signOut(page: Page) {
  await page.evaluate(async () => {
    const p = "/src/firebase.ts";
    const { auth } = await import(/* @vite-ignore */ p);
    await auth.signOut();
  });
}
const code = (page: Page) =>
  page.getByRole("textbox", { name: "Your source code", exact: true });
function publicFixture(slug: string, title: string) {
  return {
    id: slug,
    revision: 1,
    input: {
      ...blankStudioInput("challenge"),
      slug,
      locale: "en",
      title,
      body: "Determine whether this synthetic integer batch has a repeated value.",
      rights: "Independently authored disposable DSA test fixture",
      outcome: "Choose a set",
      constraints: "0 to 100 integers",
      examples: [
        { input: "[3,3]", output: "true", explanation: "The value repeats." },
      ],
      starters: [{ language: "python", source: "# synthetic starter" }],
    },
    publishedAtMs: Date.now(),
    dependencies: [],
    kind: "challenge",
    locale: "en",
  };
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("satsuniccode.locale"))
      localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.editor", "textarea");
  });
  // Exercise the real privacy choice before unrelated workspace controls.
  // Consent behavior itself is covered by the separate analytics suite.
  await page.goto("/");
  await page.getByRole("button", { name: "Turn off analytics", exact: true }).click();
});
test("public catalog preserves valid pages and hides malformed or mismatched records", async ({
  page,
}) => {
  const prefix = `000-dsa-e2e-${crypto.randomUUID().slice(0, 8)}`;
  const refs = Array.from({ length: 23 }, (_, i) =>
    db.doc(
      `publicStudioContent/challenge--${prefix}-${String(i).padStart(2, "0")}--en`,
    ),
  );
  const batch = db.batch();
  for (let i = 0; i < refs.length; i++) {
    const slug = `${prefix}-${String(i).padStart(2, "0")}`;
    const value = publicFixture(slug, `DSA catalog ${prefix} item ${i}`);
    if (i === 0 || i === 22)
      batch.set(refs[i]!, { kind: "challenge", locale: "en" });
    else if (i === 1)
      batch.set(refs[i]!, {
        ...value,
        input: { ...value.input, slug: `${slug}-wrong` },
      });
    else batch.set(refs[i]!, value);
  }
  await batch.commit();
  try {
    await page.goto("/practice");
    const catalog = page.locator(".studio-public").filter({
      has: page.getByRole("heading", { name: "New content", exact: true }),
    });
    await expect(
      catalog.getByText("Some content is invalid and has been hidden.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      catalog.getByText(`DSA catalog ${prefix} item 19`, { exact: true }),
    ).toBeVisible();
    await expect(
      catalog.getByText(`DSA catalog ${prefix} item 1`, { exact: true }),
    ).toHaveCount(0);
    await expect(
      catalog.getByText(`DSA catalog ${prefix} item 20`, { exact: true }),
    ).toHaveCount(0);
    await catalog
      .getByRole("button", { name: "Show more", exact: true })
      .click();
    await expect(
      catalog.getByText(`DSA catalog ${prefix} item 20`, { exact: true }),
    ).toBeVisible();
    await expect(
      catalog.getByText(`DSA catalog ${prefix} item 21`, { exact: true }),
    ).toBeVisible();
    await expect(
      catalog.getByRole("button", { name: "Retry", exact: true }),
    ).toHaveCount(0);
    // Practice titles remain visible metadata, without navigation actions.
    await expect(catalog.locator('a[href^="/practice"]')).toHaveCount(0);
    await page.screenshot({
      path: "docs/evidence/dsa-hardening-v1-catalog-invalid.png",
      fullPage: true,
    });
  } finally {
    const cleanup = db.batch();
    for (const ref of refs) cleanup.delete(ref);
    await cleanup.commit();
  }
});
test("public alias refuses incoherent content with terminal recovery instead of blind retry", async ({
  page,
}) => {
  const slug = `dsa-e2e-alias-${crypto.randomUUID().slice(0, 8)}`;
  const ref = db.doc(`publicStudioContent/challenge--${slug}--en`);
  const value = publicFixture(slug, "A mismatched public record");
  try {
    await ref.set({
      ...value,
      input: { ...value.input, slug: `${slug}-wrong` },
    });
    await page.goto(`/practice/${slug}`);
    await expect(
      page.getByRole("heading", { name: "Content is invalid", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Retry", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Back to home", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: value.input.title, exact: true }),
    ).toHaveCount(0);
    await page.screenshot({
      path: "docs/evidence/dsa-hardening-v1-alias-invalid.png",
      fullPage: true,
    });
  } finally {
    await ref.delete();
  }
});
test("storage preference denial leaves editable reference workspace", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === "satsuniccode.editor")
        throw new DOMException("Blocked", "SecurityError");
      return get.call(this, key);
    };
  });
  await page.goto("/practice/contains-duplicate");
  await code(page).fill("# still editable");
  await expect(code(page)).toHaveValue("# still editable");
});
test("session-storage denial preserves valid device draft and edit buffer", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "satsuniccode.draft.v1:guest:contains-duplicate-v1:python",
      JSON.stringify({
        source: "# existing device draft",
        revision: 0,
        updatedAt: 1,
      }),
    );
    const get = Storage.prototype.getItem,
      set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      if (this === sessionStorage) throw Error("blocked");
      return get.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage) throw Error("blocked");
      return set.call(this, key, value);
    };
  });
  await page.goto("/practice/contains-duplicate");
  await expect(code(page)).toHaveValue("# existing device draft");
  await code(page).fill("# keep editable despite failure");
  await expect(code(page)).toHaveValue("# keep editable despite failure");
});
test("account switch separates authored drafts and guest recovery requires explicit action", async ({
  page,
}) => {
  await page.goto("/practice/peak-requests");
  await code(page).fill("// guest-only");
  const a = await identity(page);
  await expect(code(page)).not.toHaveValue("// guest-only");
  page.once("dialog", (d) => void d.accept());
  await page
    .getByRole("button", { name: "Load guest draft", exact: true })
    .click();
  await expect(code(page)).toHaveValue("// guest-only");
  await expect(
    page.getByRole("button", { name: "Undo code replacement" }),
  ).toBeVisible();
  expect(
    (
      await db
        .doc(`users/${a}/drafts/peak-requests-v1-javascript-learning`)
        .get()
    ).exists,
  ).toBe(false);
  await code(page).fill("// account A private buffer");
  await signOut(page);
  await expect(code(page)).toHaveValue("// guest-only");
  await identity(page);
  await expect(code(page)).not.toHaveValue("// account A private buffer");
  await expect(code(page)).not.toHaveValue("// guest-only");
});
test("cloud conflict checks latest without overwriting editor, loads explicitly and undoes", async ({
  page,
}) => {
  await page.goto("/practice/contains-duplicate");
  const uid = await identity(page);
  await code(page).fill("# local first");
  const sync = page.getByRole("button", { name: "Sync draft", exact: true });
  await expect(sync).toBeEnabled();
  await sync.click();
  await expect(
    page.getByText("The code snapshot was synced.", { exact: true }),
  ).toBeVisible();
  const ref = db.doc(`users/${uid}/drafts/duplicate-check-v1-python-learning`);
  await ref.update({ revision: 1, source: "# remote newer" });
  await code(page).fill("# local preserved");
  await sync.click();
  await expect(page.getByText(/The account draft changed/)).toBeVisible();
  await expect(sync).toBeDisabled();
  await page.getByRole("button", { name: "Check latest draft" }).click();
  await expect(sync).toBeEnabled();
  await expect(code(page)).toHaveValue("# local preserved");
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Load synced draft" }).click();
  await expect(code(page)).toHaveValue("# remote newer");
  await page.getByRole("button", { name: "Undo reset", exact: true }).click();
  await expect(code(page)).toHaveValue("# local preserved");
  expect((await ref.get()).data()?.source).toBe("# remote newer");
  await page.screenshot({
    path: "docs/evidence/dsa-hardening-v1-cloud-desktop.png",
    fullPage: true,
  });
});
test("invalid cloud payload blocks sync without replacing local code or offering blind retry", async ({
  page,
}) => {
  await page.goto("/practice/contains-duplicate");
  const uid = await identity(page);
  await code(page).fill("# keep local");
  await db
    .doc(`users/${uid}/drafts/duplicate-check-v1-python-learning`)
    .set({ source: 42, revision: -1 });
  await page.reload();
  await expect(code(page)).toHaveValue("# keep local");
  await expect(page.getByText(/The account draft is invalid/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sync draft", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Check latest draft" }),
  ).toHaveCount(0);
});
test("unknown topic has recovery and preserves unrelated URL parameters", async ({
  page,
}) => {
  await page.goto("/roadmaps/dsa?topic=does-not-exist&list=blind75");
  await expect(page.getByText("This topic could not be found.")).toBeVisible();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "View roadmap", exact: true }).click();
  await expect(page).toHaveURL(/list=blind75/);
  expect(new URL(page.url()).searchParams.has("topic")).toBe(false);
});
test("published DSA editor pins revisions and separates local drafts across versions", async ({
  page,
}) => {
  const id = `dsa-e2e-${crypto.randomUUID().slice(0, 8)}`;
  const input = {
    ...blankStudioInput("challenge"),
    locale: "en",
    slug: id,
    title: "Independently authored batch exercise",
    body: "Determine whether an integer batch contains a repeated value.",
    rights: "Independently authored test fixture",
    outcome: "Choose a set",
    constraints: "0 to 100 values",
    examples: [
      { input: "[3,3]", output: "true", explanation: "The value repeats." },
    ],
    starters: [{ language: "python", source: "# starter one" }],
  };
  const first = {
    id,
    revision: 1,
    input,
    publishedAtMs: Date.now(),
    dependencies: [],
  };
  const alias = db.doc(`publicStudioContent/challenge--${id}--en`);
  await db.doc(`publicStudioVersions/${id}--1`).set(first);
  await alias.set({ ...first, kind: "challenge", locale: "en" });
  await page.goto(`/practice/${id}`);
  await expect(code(page)).toHaveValue("# starter one");
  await code(page).fill("# v1 preserved");
  const second = {
    ...first,
    revision: 2,
    input: {
      ...input,
      starters: [{ language: "python", source: "# starter two" }],
    },
  };
  await db.doc(`publicStudioVersions/${id}--2`).set(second);
  await alias.set({ ...second, kind: "challenge", locale: "en" });
  await expect(code(page)).toHaveValue("# v1 preserved");
  await page.getByRole("link", { name: "Link to this version" }).click();
  await expect(page).toHaveURL(new RegExp(`${id}--1`));
  await expect(code(page)).toHaveValue("# v1 preserved");
  await page.goto(`/published/${id}--2`);
  await expect(code(page)).toHaveValue("# starter two");
  await expect(
    page.getByText(
      /Execution, grading and account sync are unavailable for this version/,
    ),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).include(".studio-public").analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/dsa-hardening-v1-publication-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    localStorage.setItem("satsuniccode.locale", "vi");
    localStorage.setItem("satsuniccode.theme", "dark");
  });
  await page.goto(`/published/${id}--2?lang=vi`);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(
    page.getByRole("textbox", { name: "Mã của bạn", exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({
    path: "docs/evidence/dsa-hardening-v1-publication-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("editor chunk failure falls back to editable textarea without losing stored draft", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.editor", "monaco");
    localStorage.setItem(
      "satsuniccode.draft.v1:guest:contains-duplicate-v1:python",
      JSON.stringify({
        source: "# survives editor failure",
        revision: 0,
        updatedAt: 1,
      }),
    );
  });
  await page.route("**/src/features/CodeEditor.tsx*", (route) =>
    route.abort("failed"),
  );
  await page.goto("/practice/contains-duplicate");
  await expect(
    page.getByText(
      "The editor could not load. Continue in the code textarea; your draft is preserved.",
    ),
  ).toBeVisible();
  await expect(code(page)).toHaveValue("# survives editor failure");
  await code(page).fill("# continued in fallback");
  await expect(code(page)).toHaveValue("# continued in fallback");
});

test("submission history has bounded pages and clears rows on account switch", async ({
  page,
}) => {
  await page.goto("/practice/contains-duplicate");
  const uid = await identity(page);
  const batch = db.batch();
  for (let i = 0; i < 21; i++)
    batch.create(db.doc(`users/${uid}/submissions/dsa-history-${i}`), {
      problemRevision: "duplicate-check-v1",
      language: "owner-A",
      verdict: "ACCEPTED",
      createdDate: new Date(1700000000000 + i),
    });
  await batch.commit();
  await page.getByRole("tab", { name: "Submissions", exact: true }).click();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("listitem")).toHaveCount(20);
  await page.getByRole("button", { name: "Load more history" }).click();
  await expect(panel.getByRole("listitem")).toHaveCount(21);
  await expect(
    page.getByRole("button", { name: "Load more history" }),
  ).toHaveCount(0);
  await signOut(page);
  await identity(page);
  await page.getByRole("tab", { name: "Submissions", exact: true }).click();
  await expect(panel).toContainText("No submissions yet.");
  await expect(panel.getByText(/owner-A/)).toHaveCount(0);
});

test("both draft stores denied retain language and guest buffers within page session", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem,
      set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      if (key.startsWith("satsuniccode.draft.")) throw Error("blocked");
      return get.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("satsuniccode.draft.")) throw Error("blocked");
      return set.call(this, key, value);
    };
  });
  await page.goto("/practice/contains-duplicate");
  await code(page).fill("# python in memory");
  await page.getByLabel("Programming language").selectOption("javascript");
  await code(page).fill("// javascript in memory");
  await page.getByLabel("Programming language").selectOption("python");
  await expect(code(page)).toHaveValue("# python in memory");
  await identity(page);
  await expect(code(page)).not.toHaveValue("# python in memory");
  page.once("dialog", (d) => void d.accept());
  await page
    .getByRole("button", { name: "Load guest draft", exact: true })
    .click();
  await expect(code(page)).toHaveValue("# python in memory");
  await code(page).fill("# account A in memory");
  await signOut(page);
  await expect(code(page)).toHaveValue("# python in memory");
  await identity(page);
  await expect(code(page)).not.toHaveValue("# account A in memory");
});

test("Monaco oversized paste is visibly rejected and draft stays equal to the editor", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.editor", "monaco");
    localStorage.setItem(
      "satsuniccode.draft.v1:guest:contains-duplicate-v1:python",
      JSON.stringify({ source: "# short safe", revision: 0, updatedAt: 1 }),
    );
  });
  await page.goto("/practice/contains-duplicate");
  await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 30000 });
  await page.locator(".monaco-editor").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.locator(".monaco-editor").getByRole("textbox", { name: "Source code editor", exact: true }).evaluate((element) => {
    const data = new DataTransfer();
    data.setData("text/plain", "x".repeat(100001));
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(
    page.getByText(
      "Code is limited to 100,000 characters. The oversized edit was not applied.",
    ),
  ).toBeVisible();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText(
    "# short safe",
  );
  await page
    .getByRole("button", { name: "Code textarea", exact: true })
    .click();
  await expect(code(page)).toHaveValue("# short safe");
});

test("Monaco restores its model when draft recovery capacity rejects an edit", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.editor", "monaco");
    localStorage.setItem(
      "satsuniccode.draft.v1:guest:contains-duplicate-v1:python",
      JSON.stringify({ source: "# safe capacity", revision: 0, updatedAt: 1 }),
    );
  });
  await page.goto("/practice/contains-duplicate");
  await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 30000 });
  await page.evaluate(async () => {
    const path = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter(
        (url) => new URL(url).pathname === "/src/features/workspace/drafts.ts",
      )
      .at(-1);
    if (!path) throw Error("Active drafts module URL missing");
    const { rememberDeviceDraft } = await import(/* @vite-ignore */ path);
    for (let i = 0; i < 32; i++)
      rememberDeviceDraft(`dsa-capacity:${i}`, {
        source: `dirty${i}`,
        revision: 0,
        updatedAt: 1,
      });
  });
  await page.locator(".monaco-editor").getByRole("textbox", { name: "Source code editor", exact: true }).focus();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText("rejected edit");
  await expect(page.locator(".monaco-editor .view-lines")).toContainText(
    "# safe capacity",
  );
  await page
    .getByRole("button", { name: "Code textarea", exact: true })
    .click();
  await expect(code(page)).toHaveValue("# safe capacity");
});

test("another tab's same-revision overwrite and storage clear preserve code with explicit recovery", async ({
  page,
  context,
}) => {
  const key = "satsuniccode.draft.v1:guest:contains-duplicate-v1:python";
  await page.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({ source: "# tab A", revision: 0, updatedAt: 1 }),
    );
  }, key);
  await page.goto("/practice/contains-duplicate");
  await expect(code(page)).toHaveValue("# tab A");
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({ source: "# tab B", revision: 0, updatedAt: 2 }),
      ),
    key,
  );
  await expect(page.getByText("Draft conflict", { exact: true })).toBeVisible();
  await expect(code(page)).toHaveValue("# tab A");
  await code(page).fill("# A remains recoverable");
  await other.evaluate(() => localStorage.clear());
  await expect(code(page)).toHaveValue("# A remains recoverable");
  await page
    .getByRole("button", { name: "Load latest draft", exact: true })
    .click();
  await expect(code(page)).not.toHaveValue("# A remains recoverable");
  await expect(
    page.getByText("Stored on this device", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).source,
      key,
    ),
  ).toBe(await code(page).inputValue());
  await page.getByRole("button", { name: "Undo reset", exact: true }).click();
  await expect(code(page)).toHaveValue("# A remains recoverable");
  await other.evaluate(() => localStorage.clear());
  await page.evaluate((key) => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && name === key) throw Error("write denied");
      return set.call(this, name, value);
    };
  }, key);
  await page
    .getByRole("button", { name: "Load latest draft", exact: true })
    .click();
  await expect(
    page.getByText("Draft could not be saved", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Stored on this device", { exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), key),
  ).toBeNull();
  await page.getByRole("button", { name: "Undo reset", exact: true }).click();
  await expect(code(page)).toHaveValue("# A remains recoverable");
  await other.close();
});

test("learner SDK cannot read another owner's submissions or forge private jobs, verdicts and verified progress", async ({
  page,
}) => {
  await page.goto("/practice/contains-duplicate");
  const uid = await identity(page);
  const result = await page.evaluate(
    async ({ repoRoot, argument: { uid, other, requestId } }) => {
      const path = repoRoot + "/tests/e2e/fixtures/dsa-security.ts";
      const { checkDsaPermissions } = await import(/* @vite-ignore */ path);
      return checkDsaPermissions(uid, other, requestId);
    },
    {
      repoRoot: repoViteRoot,
      argument: {
        uid,
        other: `dsa-no-owner-${crypto.randomUUID()}`,
        requestId: crypto.randomUUID(),
      },
    },
  );
  expect(result).toEqual(Array(5).fill("permission-denied"));
});

test("Undo retains its backup after capacity refusal and succeeds when a durable slot is available", async ({
  page,
  context,
}) => {
  const key = "satsuniccode.draft.v1:guest:contains-duplicate-v1:python";
  await page.addInitScript(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          source: "# original backup",
          revision: 0,
          updatedAt: 1,
        }),
      ),
    key,
  );
  await page.goto("/practice/contains-duplicate");
  await expect(code(page)).toHaveValue("# original backup");
  await page.evaluate(async () => {
    const path = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter(
        (url) => new URL(url).pathname === "/src/features/workspace/drafts.ts",
      )
      .at(-1);
    if (!path) throw Error("Active drafts module URL missing");
    const { rememberDeviceDraft } = await import(/* @vite-ignore */ path);
    for (let i = 0; i < 32; i++)
      rememberDeviceDraft(`dsa-undo-capacity:${i}`, {
        source: `dirty${i}`,
        revision: 0,
        updatedAt: 1,
      });
  });
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({ source: "# latest saved", revision: 1, updatedAt: 2 }),
      ),
    key,
  );
  await expect(page.getByText("Draft conflict", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Load latest draft", exact: true })
    .click();
  await expect(code(page)).toHaveValue("# latest saved");
  const undo = page.getByRole("button", { name: "Undo reset", exact: true });
  await undo.click();
  await expect(code(page)).toHaveValue("# latest saved");
  await expect(undo).toBeVisible();
  await page.evaluate(async () => {
    const path = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter(
        (url) => new URL(url).pathname === "/src/features/workspace/drafts.ts",
      )
      .at(-1);
    if (!path) throw Error("Active drafts module URL missing");
    const { rememberDeviceDraft } = await import(/* @vite-ignore */ path);
    const durable = { source: "dirty0", revision: 0, updatedAt: 1 };
    localStorage.setItem("dsa-undo-capacity:0", JSON.stringify(durable));
    rememberDeviceDraft("dsa-undo-capacity:0", durable, true);
  });
  await undo.click();
  await expect(code(page)).toHaveValue("# original backup");
  await other.close();
});

test("guest restore notice remains when capacity refuses replacement", async ({
  page,
}) => {
  await page.goto("/");
  const uid = await identity(page);
  await page.evaluate((uid) => {
    localStorage.setItem(
      "satsuniccode.draft.v1:guest:contains-duplicate-v1:python",
      JSON.stringify({ source: "# guest restore", revision: 0, updatedAt: 1 }),
    );
    localStorage.setItem(
      `satsuniccode.draft.v1:${uid}:contains-duplicate-v1:python`,
      JSON.stringify({ source: "# signed in", revision: 0, updatedAt: 1 }),
    );
  }, uid);
  await page.goto("/practice/contains-duplicate");
  await expect(code(page)).toHaveValue("# signed in");
  await page.evaluate(async () => {
    const path = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter(
        (url) => new URL(url).pathname === "/src/features/workspace/drafts.ts",
      )
      .at(-1);
    if (!path) throw Error("Active drafts module URL missing");
    const { rememberDeviceDraft } = await import(/* @vite-ignore */ path);
    for (let i = 0; i < 32; i++)
      rememberDeviceDraft(`dsa-guest-capacity:${i}`, {
        source: `dirty${i}`,
        revision: 0,
        updatedAt: 1,
      });
  });
  page.once("dialog", (dialog) => void dialog.accept());
  const restore = page.getByRole("button", {
    name: "Load guest draft",
    exact: true,
  });
  await restore.click();
  await expect(code(page)).toHaveValue("# signed in");
  await expect(restore).toBeVisible();
});
