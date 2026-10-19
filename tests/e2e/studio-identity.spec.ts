import { test, expect, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { type StudioPublication } from "../../packages/domain/src/studio";
import {
  registerStudioHooks,
  db,
  stamp,
  authorToken,
  uid,
  project,
} from "./studio-hardening-fixture";
registerStudioHooks();

const canonicalWorkId = (p: StudioPublication) =>
  `p-${createHash("sha256")
    .update(JSON.stringify([p.id, p.revision]))
    .digest("hex")}`;
async function identityProjects(label: string) {
  const prefix = `${stamp}-${label}-`.padEnd(60, "x");
  const pair = ["A", "B"].map((suffix) => ({
    ...project,
    id: `${prefix}${suffix}`,
    input: {
      ...project.input,
      title: `Identity ${label} ${suffix}`,
      slug: `${stamp}-${label}-${suffix.toLowerCase()}`,
      project: {
        ...project.input.project!,
        milestones: [
          {
            id: "m1",
            title: `Milestone ${suffix}`,
            instructions: "Synthetic identity check",
          },
        ],
      },
    },
  }));
  const batch = db.batch();
  for (const p of pair) {
    batch.create(db.doc(`publicStudioVersions/${p.id}--1`), p);
    batch.create(db.doc(`publicStudioContent/project--${p.input.slug}--vi`), p);
  }
  await batch.commit();
  return pair as [StudioPublication, StudioPublication];
}
async function identityCommand(data: Record<string, unknown>) {
  const response = await fetch(
    "http://127.0.0.1:5001/demo-satsuniccode/us-central1/changeOwnProjectWork",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authorToken}`,
      },
      body: JSON.stringify({ data }),
    },
  );
  expect(response.ok).toBe(true);
  const body = await response.json();
  expect(body.error).toBeUndefined();
  return body.result;
}
async function seedIdentityWork(
  p: StudioPublication,
  id: string,
  withHistory = false,
) {
  await identityCommand({
    requestId: crypto.randomUUID(),
    id,
    action: "begin",
    versionKey: `${p.id}--1`,
    expectedRevision: 0,
  });
  await identityCommand({
    requestId: crypto.randomUUID(),
    id,
    action: "save",
    milestoneIds: ["m1"],
    expectedRevision: 1,
  });
  if (withHistory)
    await identityCommand({
      requestId: crypto.randomUUID(),
      id,
      action: "submit",
      expectedRevision: 2,
      submission: {
        repository: "https://example.test/identity",
        commit: "a".repeat(40),
        milestones: [{ id: "m1", evidence: "Synthetic legacy evidence" }],
        assetIds: [],
      },
    });
}
async function openIdentity(
  page: Page,
  p: StudioPublication,
  locale: "vi" | "en" = "vi",
) {
  await page.goto(`/published/${p.id}--1?lang=${locale}`);
  await expect(
    page.getByRole("heading", { name: p.input.title, exact: true }),
  ).toBeVisible();
}
async function switchIdentityRoute(page: Page, p: StudioPublication) {
  await page.evaluate((url) => {
    history.pushState({}, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/published/${p.id}--1?lang=vi`);
  await expect(
    page.getByRole("heading", { name: p.input.title, exact: true }),
  ).toBeVisible();
}
async function switchToIdentityReviewer(page: Page) {
  await page.evaluate(async () => {
    const modulePath = "/src/firebase.ts",
      source = await fetch(modulePath).then((r) => r.text());
    const sdk = source.match(/from\s+["']([^"']*firebase_auth[^"']+)["']/)?.[1];
    if (!sdk) throw Error("Local Vite Auth module required");
    const { auth, isEmulator } = await import(modulePath);
    if (!isEmulator || auth.app.options.projectId !== "demo-satsuniccode")
      throw Error("Emulator required");
    const { signInWithEmailAndPassword } = await import(sdk);
    await signInWithEmailAndPassword(
      auth,
      "studio-reviewer@example.test",
      "local-studio-test-123",
    );
  });
}

test("identity long publication keys keep both projects separate through begin save and reload", async ({
  page,
}) => {
  const [a, b] = await identityProjects("separate");
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/changeOwnProjectWork"))
      writes.push(r.postDataJSON().data.id);
  });
  for (const [p, checked] of [
    [a, true],
    [b, false],
  ] as const) {
    await openIdentity(page, p);
    await page
      .getByRole("button", { name: "Bắt đầu dự án", exact: true })
      .click();
    const box = page.getByRole("checkbox", {
      name: `Milestone ${p.id.slice(-1)}`,
      exact: true,
    });
    await expect(box).toBeVisible();
    await box.setChecked(checked);
    await page
      .getByRole("button", { name: "Lưu tiến độ", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await db.doc(`users/${uid}/projectWork/${canonicalWorkId(p)}`).get()
          ).data()?.revision,
      )
      .toBe(2);
    await page.reload();
    await expect(box).toBeChecked({ checked });
    expect(
      (
        await db.doc(`users/${uid}/projectWork/${canonicalWorkId(p)}`).get()
      ).data()?.versionKey,
    ).toBe(`${p.id}--1`);
  }
  expect(new Set(writes)).toEqual(
    new Set([canonicalWorkId(a), canonicalWorkId(b)]),
  );
  expect(
    (await db.doc(`users/${uid}/projectWork/${a.id.slice(0, 60)}-v1`).get())
      .exists,
  ).toBe(false);
});

test("identity matching legacy work retains progress submissions and key at320px in English", async ({
  page,
}) => {
  const [a] = await identityProjects("legacy");
  const id = `${a.id.slice(0, 60)}-v1`;
  await seedIdentityWork(a, id, true);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await openIdentity(page, a, "en");
  const box = page.getByRole("checkbox", { name: "Milestone A", exact: true });
  await expect(box).toBeChecked();
  await expect(
    page.getByText("Submitted", { exact: false }).first(),
  ).toBeVisible();
  await box.uncheck();
  await page
    .getByRole("button", { name: "Save progress", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await db.doc(`users/${uid}/projectWork/${id}`).get()).data()?.revision,
    )
    .toBe(4);
  await page.reload();
  await expect(box).not.toBeChecked();
  expect(
    (await db.doc(`users/${uid}/projectWork/${canonicalWorkId(a)}`).get())
      .exists,
  ).toBe(false);
  expect(
    (
      await db
        .collection("studioProjectAttempts")
        .where("ownerUid", "==", uid)
        .where("workId", "==", id)
        .get()
    ).size,
  ).toBe(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.screenshot({
    path: test.info().outputPath(`project-identity-legacy-en-320.png`),
    fullPage: true,
  });
});

test("identity mismatched legacy work remains untouched while selected project starts separately", async ({
  page,
}) => {
  const [a, b] = await identityProjects("collision");
  const legacy = `${a.id.slice(0, 60)}-v1`;
  await seedIdentityWork(a, legacy, true);
  const before = (
    await db.doc(`users/${uid}/projectWork/${legacy}`).get()
  ).data();
  await openIdentity(page, b);
  await expect(
    page.getByRole("checkbox", { name: "Milestone A", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Bắt đầu dự án", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Milestone B", exact: true }),
  ).not.toBeChecked();
  expect(
    (await db.doc(`users/${uid}/projectWork/${legacy}`).get()).data(),
  ).toEqual(before);
  expect(
    (
      await db.doc(`users/${uid}/projectWork/${canonicalWorkId(b)}`).get()
    ).data()?.versionKey,
  ).toBe(`${b.id}--1`);
  await openIdentity(page, a);
  await expect(
    page.getByRole("checkbox", { name: "Milestone A", exact: true }),
  ).toBeChecked();
});

test("identity wrong canonical version fails closed without a legacy fallback or editable work", async ({
  page,
}) => {
  const [a, b] = await identityProjects("wrongcanonical");
  await seedIdentityWork(a, canonicalWorkId(b));
  const reads: string[] = [];
  let writes = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/getOwnProjectWork"))
      reads.push(r.postDataJSON().data.id);
    if (r.url().endsWith("/changeOwnProjectWork")) writes++;
  });
  await openIdentity(page, b);
  await expect(page.getByRole("alert")).toContainText(
    "Chưa tải được dữ liệu. Thử lại.",
  );
  await expect(
    page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  const initialReads = reads.length;
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect.poll(() => reads.length).toBe(initialReads + 1);
  await expect(page.getByRole("alert")).toBeVisible();
  expect(new Set(reads)).toEqual(new Set([canonicalWorkId(b)]));
  expect(writes).toBe(0);
});

for (const lookup of ["canonical", "legacy"] as const) {
  test(`identity ${lookup} lookup failure offers keyboard retry without creating work`, async ({
    page,
  }) => {
    const [a] = await identityProjects(`read-${lookup}`);
    const id =
      lookup === "canonical" ? canonicalWorkId(a) : `${a.id.slice(0, 60)}-v1`;
    const permission = lookup === "canonical";
    let fail = true,
      writes = 0;
    page.on("request", (r) => {
      if (r.url().endsWith("/changeOwnProjectWork")) writes++;
    });
    await page.route("**/getOwnProjectWork", async (route) => {
      if (fail && route.request().postDataJSON().data.id === id)
        await route.fulfill({
          status: permission ? 403 : 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              status: permission ? "PERMISSION_DENIED" : "UNAVAILABLE",
              message: "Synthetic read failure",
            },
          }),
        });
      else await route.continue();
    });
    await openIdentity(page, a);
    await expect(page.getByRole("alert")).toContainText(
      permission
        ? "Bạn không có quyền thực hiện việc này."
        : "Chưa tải được dữ liệu. Thử lại.",
    );
    await expect(
      page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
    ).toHaveCount(0);
    expect(writes).toBe(0);
    await page.getByRole("alert").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: test.info().outputPath(`project-identity-${lookup}-error-vi.png`),
    });
    fail = false;
    const retry = page.getByRole("button", { name: "Thử lại", exact: true });
    await retry.focus();
    await retry.press("Enter");
    await expect(
      page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
    ).toBeVisible();
    expect(writes).toBe(0);
    await page.screenshot({
      path: test.info().outputPath(`project-identity-${lookup}-retry-vi.png`),
    });
  });
}

test("identity late publication lookup cannot replace the selected project", async ({
  page,
}) => {
  const [a, b] = await identityProjects("navigation");
  await seedIdentityWork(a, canonicalWorkId(a));
  let requested!: () => void, release!: () => void, delivered!: () => void;
  const completed = new Promise<void>((resolve) => {
    delivered = resolve;
  });
  const waiting = new Promise<void>((resolve) => {
      requested = resolve;
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve;
    });
  await page.route("**/getOwnProjectWork", async (route) => {
    if (route.request().postDataJSON().data.id !== canonicalWorkId(a))
      return route.continue();
    const response = await route.fetch();
    requested();
    await gate;
    await route.fulfill({ response });
    delivered();
  });
  await openIdentity(page, a);
  await waiting;
  try {
    await expect(
      page
        .getByRole("status", { name: "" })
        .filter({ hasText: "Đang tải bài làm" }),
    ).toBeVisible();
    await switchIdentityRoute(page, b);
    await expect(
      page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
    ).toBeVisible();
  } finally {
    release();
  }
  await completed;
  await expect(
    page.getByRole("checkbox", { name: "Milestone A", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
  ).toBeVisible();
});

test("identity account change ignores the old owner's delayed work and reads only current own work", async ({
  page,
}) => {
  const [a] = await identityProjects("account");
  await seedIdentityWork(a, canonicalWorkId(a));
  let requested!: () => void, release!: () => void, delivered!: () => void;
  const completed = new Promise<void>((resolve) => {
    delivered = resolve;
  });
  const waiting = new Promise<void>((resolve) => {
      requested = resolve;
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve;
    });
  await page.route("**/getOwnProjectWork", async (route) => {
    const token = route.request().headers().authorization?.split(" ")[1];
    const requestUid = token
      ? JSON.parse(Buffer.from(token.split(".")[1]!, "base64url").toString())
          .sub
      : null;
    if (requestUid !== uid) return route.continue();
    const response = await route.fetch();
    requested();
    await gate;
    await route.fulfill({ response });
    delivered();
  });
  await openIdentity(page, a);
  await waiting;
  try {
    await switchToIdentityReviewer(page);
    await expect(
      page.getByRole("button", { name: "Bắt đầu dự án", exact: true }),
    ).toBeVisible();
  } finally {
    release();
  }
  await completed;
  await expect(
    page.getByRole("checkbox", { name: "Milestone A", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Bắt đầu dự án", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Milestone A", exact: true }),
  ).not.toBeChecked();
  const reviewer = await page.evaluate(async () => {
    const appModule = "/src/firebase.ts";
    const { auth } = await import(appModule);
    return auth.currentUser.uid;
  });
  expect(reviewer).not.toBe(uid);
  expect(
    (
      await db.doc(`users/${uid}/projectWork/${canonicalWorkId(a)}`).get()
    ).data()?.milestoneIds,
  ).toEqual(["m1"]);
  expect(
    (
      await db.doc(`users/${reviewer}/projectWork/${canonicalWorkId(a)}`).get()
    ).data()?.milestoneIds,
  ).toEqual([]);
});

test("identity mismatched refreshed work removes actions and retry restores verified data", async ({
  page,
}) => {
  const [a, b] = await identityProjects("refresh");
  await seedIdentityWork(a, canonicalWorkId(a));
  await openIdentity(page, a);
  const box = page.getByRole("checkbox", { name: "Milestone A", exact: true });
  await expect(box).toBeChecked();
  await box.uncheck();
  await page.route(
    "**/getOwnProjectWork",
    async (route) => {
      const response = await route.fetch(),
        body = await response.json();
      body.result.work.versionKey = `${b.id}--1`;
      await route.fulfill({ response, json: body });
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Lưu tiến độ", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Chưa tải được dữ liệu. Thử lại.",
  );
  await expect(box).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Lưu tiến độ", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "Đang tải bài làm" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect(box).not.toBeChecked();
  expect(
    (
      await db.doc(`users/${uid}/projectWork/${canonicalWorkId(a)}`).get()
    ).data()?.versionKey,
  ).toBe(`${a.id}--1`);
});

test("identity canceled language change keeps the draft without another lookup", async ({
  page,
}) => {
  const [a] = await identityProjects("locale");
  await seedIdentityWork(a, canonicalWorkId(a));
  let reads = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/getOwnProjectWork")) reads++;
  });
  await openIdentity(page, a);
  const box = page.getByRole("checkbox", { name: "Milestone A", exact: true });
  await expect(box).toBeChecked();
  await box.uncheck();
  const before = reads;
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  await expect(box).not.toBeChecked();
  expect(reads).toBe(before);
  expect(
    (
      await db.doc(`users/${uid}/projectWork/${canonicalWorkId(a)}`).get()
    ).data()?.milestoneIds,
  ).toEqual(["m1"]);
});
