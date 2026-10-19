import { test, expect, type Page, type Route } from "@playwright/test";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import {
  blankStudioInput,
  parseStudioPublication,
  type StudioPublication,
} from "../../packages/domain/src/studio";

if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw Error("Explicit localhost emulators required");
const admin = initializeApp(
  { projectId: "demo-satsuniccode" },
  `studio-browser-${Date.now()}`,
);
const db = getFirestore(admin),
  stamp = `qa-${Date.now()}`;
let authorToken: string;
let uid: string, project: StudioPublication, roadmap: StudioPublication;
const navItems = [
  "Tổng quan",
  "Nội dung",
  "Thư viện nguồn",
  "Duyệt & xuất bản",
  "Biên tập DSA",
  "AI Builder",
  "Phỏng vấn",
  "Công ty & đánh giá",
  "Thu nhập",
  "Hỗ trợ học viên",
  "Trang chủ",
  "Tệp & nhập dữ liệu",
  "Đội ngũ",
  "Nhật ký & vận hành",
];
async function signIn(page: Page) {
  await page.goto("/studio-test.html");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Signed in as author");
  await page.goto("/studio?view=overview");
  await expect(
    page.getByRole("heading", { name: /^(Overview|Tổng quan)$/, exact: true }),
  ).toBeVisible();
  if (await page.getByRole("button", { name: "VI", exact: true }).isVisible())
    await page.getByRole("button", { name: "VI", exact: true }).click();
}
async function studioNavigation(page: Page) {
  const menu = page.getByRole("button", {
    name: /^(Mở menu Studio|Open Studio menu)$/,
  });
  if (await menu.isVisible()) {
    const dialog = page.getByRole("dialog", {
      name: /^(Menu Studio|Studio menu)$/,
    });
    if (!(await dialog.isVisible())) await menu.click();
    await expect(dialog).toBeVisible();
    return dialog.getByRole("navigation");
  }
  return page.locator(".studio-sidebar").getByRole("navigation");
}
async function navVisible(page: Page) {
  const nav = await studioNavigation(page);
  await expect(nav).toBeVisible();
  const active = nav.locator('[aria-current="page"]');
  await expect(active).toBeVisible();
  await expect
    .poll(() =>
      active.evaluate((a) => {
        const ar = a.getBoundingClientRect();
        return {
          visible: ar.left >= 0 && ar.right <= innerWidth,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      }),
    )
    .toEqual({ visible: true, overflow: false });
}
async function navigateStudio(page: Page, name: string) {
  const nav = await studioNavigation(page);
  await nav.getByRole("button", { name, exact: true }).click();
}
async function projectWork(page: Page) {
  await page.goto(`/published/${project.id}--${project.revision}?lang=vi`);
  await expect(
    page.getByRole("heading", { name: project.input.title, exact: true }),
  ).toBeVisible();
  const start = page.getByRole("button", {
    name: "Bắt đầu dự án",
    exact: true,
  });
  await expect(
    start.or(page.getByRole("checkbox", { name: "Mốc QA", exact: true })),
  ).toBeVisible();
  if (await start.isVisible()) await start.click();
  await expect(
    page.getByRole("checkbox", { name: "Mốc QA", exact: true }),
  ).toBeVisible();
}
const workId = () => `${project.id}-v${project.revision}`;
async function work() {
  return (await db.doc(`users/${uid}/projectWork/${workId()}`).get()).data()!;
}
async function responseLost(route: Route) {
  const response = await route.fetch();
  expect(response.ok()).toBe(true);
  await route.abort("failed");
}
async function assertManagementReceipt(requestId: string, revision: number) {
  const id = `${uid}-${requestId}`;
  expect(
    (await db.doc(`studioManagementReceipts/${id}`).get()).data()?.result
      .revision,
  ).toBe(revision);
  expect(
    (
      await db
        .doc(
          `studioManagementAudit/${createHash("sha256").update(JSON.stringify(id)).digest("hex")}`,
        )
        .get()
    ).exists,
  ).toBe(true);
}
export function registerStudioHooks() {
  test.beforeAll(async () => {
    const identity = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-not-a-secret",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "studio-author@example.test",
          password: "local-studio-test-123",
          returnSecureToken: true,
        }),
      },
    );
    if (!identity.ok) throw Error("Existing synthetic author account required");
    const identityBody = await identity.json();
    uid = identityBody.localId;
    authorToken = identityBody.idToken;
    const access = (await db.doc(`studioAccess/${uid}`).get()).data();
    if (!access?.active || access.expiresAtMs <= Date.now())
      throw Error(
        "Existing synthetic author grant must be active; tests do not grant privileges",
      );
    const template = await db
      .collection("publicStudioVersions")
      .where("input.kind", "==", "project")
      .limit(1)
      .get();
    if (template.empty)
      throw Error("Existing published synthetic project fixture required");
    project = {
      ...(template.docs[0]!.data() as StudioPublication),
      id: `${stamp}-project`,
      revision: 1,
      publishedAtMs: Date.now(),
      dependencies: [],
    };
    project.input = {
      ...project.input,
      title: `Kiểm thử Studio ${stamp}`,
      slug: `${stamp}-project`,
      locale: "vi",
      project: {
        ...project.input.project!,
        milestones: [
          {
            id: "m1",
            title: "Mốc QA",
            instructions: "Kiểm tra bằng dữ liệu giả",
          },
        ],
        criteria: [
          { id: "c1", title: "Kết quả QA", description: "Hoạt động đúng" },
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
    const input = blankStudioInput("roadmap");
    Object.assign(input, {
      title: `Lộ trình ${stamp}`,
      slug: `${stamp}-roadmap`,
      locale: "vi",
      outcome: "Kiểm thử tiến độ",
      body: "Nội dung kiểm thử tự tạo",
      rights: "Dữ liệu giả dùng cho kiểm thử localhost",
      nodes: [
        {
          id: "n1",
          title: "Bước QA",
          outcome: "Hoàn thành kiểm tra",
          contentIds: [project.id],
          prerequisites: [],
          optional: false,
        },
      ],
    });
    roadmap = {
      id: `${stamp}-roadmap`,
      revision: 1,
      input,
      publishedAtMs: Date.now(),
      dependencies: [{ id: project.id, revision: 1, key: `${project.id}--1` }],
    };
    // Additive, named synthetic publications only. No reset, grants or production I/O.
    const batch = db.batch();
    for (const p of [project, roadmap]) {
      parseStudioPublication(p, `${p.id}--1`);
      batch.create(db.doc(`publicStudioVersions/${p.id}--1`), p);
      batch.create(
        db.doc(`publicStudioContent/${p.input.kind}--${p.input.slug}--vi`),
        p,
      );
    }
    await batch.commit();
  });
  test.beforeEach(async ({ page }) => {
    await page.route(
      /^https?:\/\/(?!127\.0\.0\.1(?::|\/)|localhost(?::|\/))/,
      (route) => route.abort("blockedbyclient"),
    );
    await signIn(page);
  });
}
export {
  db,
  stamp,
  authorToken,
  uid,
  project,
  roadmap,
  navItems,
  signIn,
  studioNavigation,
  navVisible,
  navigateStudio,
  projectWork,
  workId,
  work,
  responseLost,
  assertManagementReceipt,
};
