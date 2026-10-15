import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const {
  blankStudioInput,
} = require("../../functions/lib/packages/domain/src/studio.js");
const base = "http://127.0.0.1:15320";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18319";
const app = initializeApp(
  { projectId: "demo-feedcode-seo" },
  "seo-http-fixtures",
);
const db = getFirestore(app),
  evidence = [];
async function get(path, status = 200, method = "GET") {
  const start = performance.now();
  const response = await fetch(base + path, { method });
  const body = await response.text();
  assert.equal(response.status, status, `${path}: ${body.slice(0, 80)}`);
  evidence.push({
    path,
    status,
    method,
    contentType: response.headers.get("content-type"),
    cache: response.headers.get("cache-control"),
    ms: Math.round(performance.now() - start),
    bytes: body.length,
  });
  return { body, response };
}
try {
  const pub = (lang) => ({
    kind: "lesson",
    locale: lang,
    id: "seo-local-fixture",
    revision: 1,
    input: {
      ...blankStudioInput("lesson"),
      slug: "seo-local-fixture",
      locale: lang,
      title: lang === "vi" ? "Bài đọc kiểm thử" : "Integration guide",
      outcome: "Public integration fixture",
      body: "Public teaching text.\n\nNo private material.",
      rights: "Original synthetic fixture",
    },
    publishedAtMs: 1791936000000,
    dependencies: [],
  });
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--en")
    .set(pub("en"));
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--vi")
    .set(pub("vi"));
  await db
    .collection("companies")
    .doc("seo-public")
    .set({
      publicationState: "PUBLISHED",
      name: "Synthetic Public Company",
      industry: "Software",
      country: "US",
      authorUid: "DO_NOT_EXPORT_OWNER",
      phone: "DO_NOT_EXPORT_PHONE",
    });
  await db
    .collection("companies")
    .doc("seo-draft")
    .set({
      publicationState: "DRAFT",
      name: "DO_NOT_EXPORT_DRAFT",
      industry: "Software",
      country: "US",
    });
  await db
    .collection("users")
    .doc("seo-user")
    .set({ secret: "DO_NOT_EXPORT_PRIVATE" });
  const home = await get("/");
  assert.match(home.body, /rel="canonical" href="https:\/\/feedcode.me\/"/);
  assert.match(home.body, /Start learning/);
  const localized = await get("/projects?lang=vi&utm_source=test");
  assert.match(localized.body, /<html lang="vi">/);
  assert.doesNotMatch(localized.body, /utm_source/);
  const guide = await get("/guides/ai-builder/foundations");
  assert.match(guide.body, /Instructions and actual permissions/);
  const live = await get("/learn/seo-local-fixture");
  assert.match(live.body, /hreflang="vi"/);
  assert.match(live.body, /Public teaching text/);
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--en")
    .update({ "input.title": "Revised integration guide", revision: 2 });
  assert.match(
    (await get("/learn/seo-local-fixture")).body,
    /Revised integration guide/,
  );
  assert.match((await get("/sitemap.xml")).body, /sitemapindex/);
  const leaf = await get("/sitemaps/publicStudioContent/first.xml");
  assert.match(leaf.body, /seo-local-fixture\?lang=vi/);
  const company = await get("/companies/seo-public");
  assert.doesNotMatch(company.body, /DO_NOT_EXPORT/);
  await get("/companies/seo-draft", 404);
  await get("/unknown-route", 404);
  for (const path of [
    "/account",
    "/studio",
    "/admin",
    "/community/moderation",
    "/practice/contains-duplicate",
  ]) {
    const r = await get(path);
    assert.match(r.body, /noindex/);
    assert.doesNotMatch(r.body, /DO_NOT_EXPORT/);
  }
  const metadata = await get("/_discovery?path=%2Fprojects&lang=vi");
  assert.equal(JSON.parse(metadata.body).document.locale, "vi");
  const robots = await get("/robots.txt");
  assert.match(robots.response.headers.get("content-type"), /text\/plain/);
  assert.equal((await get("/projects", 200, "HEAD")).body, "");
  await get("/projects", 405, "POST");
  // Hosting emulator serves ignored files from disk; production upload excludes this public-only shell.
  const manifest = await get("/discovery-shell.json");
  assert.match(manifest.response.headers.get("x-robots-tag"), /noindex/);
  const asset = /src="(\/assets\/[^"]+\.js)"/.exec(home.body)?.[1];
  assert.ok(asset);
  assert.match(
    (await get(asset)).response.headers.get("cache-control"),
    /immutable/,
  );
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--en")
    .delete();
  await get("/learn/seo-local-fixture", 404);
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--en")
    .set({ invalid: true });
  await get("/learn/seo-local-fixture", 503);
  await db
    .collection("publicStudioContent")
    .doc("lesson--seo-local-fixture--en")
    .set(pub("en"));
  await writeFile(
    "docs/evidence/seo-geo-aeo-2026-10-14/hosting-integration.json",
    JSON.stringify(
      {
        environment:
          "isolated Firebase Hosting/Functions/Firestore emulators; demo-feedcode-seo",
        status: "PASSED",
        observations: evidence,
      },
      null,
      2,
    ),
  );
  console.log(
    `SEO_HOSTING_PASSED: ${evidence.length} HTTP checks; publish/revise/withdraw and private-field negative fixtures`,
  );
} finally {
  await db.terminate();
  await deleteApp(app);
}
