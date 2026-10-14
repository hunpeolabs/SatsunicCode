import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const sourcePaths = [
  "../content/reference/neetcode-catalog.json",
  "../apps/web/src/features/Lesson.tsx",
  "../packages/domain/src/catalog.ts",
];
const sourceSignature = () =>
  createHash("sha256")
    .update(
      sourcePaths
        .map((path) => readFileSync(new URL(path, import.meta.url), "utf8"))
        .join("\n"),
    )
    .digest("hex");
const beforeBuild = sourceSignature();
execFileSync("npm", ["run", "build", "-w", "functions"], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  stdio: "pipe",
});
if (sourceSignature() !== beforeBuild)
  throw Error("Source changed while building; retry from a stable checkout.");
const require = createRequire(import.meta.url);
const {
  challenge,
} = require("../functions/lib/packages/domain/src/catalog.js");
const metadata = JSON.parse(
  readFileSync(
    new URL("../content/reference/neetcode-catalog.json", import.meta.url),
    "utf8",
  ),
);
const lessonSource = readFileSync(
  new URL("../apps/web/src/features/Lesson.tsx", import.meta.url),
  "utf8",
);
const article = lessonSource.slice(
  lessonSource.indexOf('<article className="narrow">'),
);
const titleBlock = article.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? "";
const lessonTitles = [...titleBlock.matchAll(/"(?:[^"\\]|\\.)*"/g)].map(
  (match) => JSON.parse(match[0]),
);
if (lessonTitles.length !== 2)
  throw Error(
    "Lesson title extraction changed; review source before importing.",
  );
const sourceHash = beforeBuild;
const records = [
  {
    id: "bundled-lesson-request-window",
    title: { vi: lessonTitles[0], en: lessonTitles[1] },
    kind: "lesson",
    path: "/learn/request-window",
    source: "bundled",
  },
  {
    id: "bundled-challenge-peak-requests",
    title: challenge.title,
    kind: "challenge",
    path: "/practice/peak-requests",
    source: "bundled",
  },
  {
    id: "bundled-roadmap-dsa",
    title: { vi: "DSA", en: "DSA" },
    kind: "roadmap",
    path: "/roadmaps/dsa",
    source: "bundled",
  },
  ...metadata.map((item) => ({
    id: `reference-${item.slug}`,
    title: { vi: item.title, en: item.title },
    kind: "challenge",
    path: `/practice/${item.slug}`,
    source: "reference",
    sourceUrl: item.externalUrl,
    topic: item.topic,
    difficulty: item.difficulty,
    contentState: item.contentState,
  })),
].map((r) => ({
  ...r,
  track: "dsa",
  titleKey: r.title.en.toLocaleLowerCase("vi"),
  sourceHash,
}));
for (const r of records) {
  if (!/^\/((learn|practice|roadmaps)\/[a-z0-9-]+)$/.test(r.path))
    throw Error("Invalid catalog route");
  if (r.sourceUrl) {
    const u = new URL(r.sourceUrl);
    if (
      u.protocol !== "https:" ||
      !["leetcode.com", "neetcode.io"].includes(u.hostname)
    )
      throw Error("Unexpected reference origin");
  }
}
if (new Set(records.map((r) => r.id)).size !== records.length)
  throw Error("Duplicate catalog IDs");
if (process.argv.includes("--apply-local")) {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
    throw Error("Only explicit local emulator imports are permitted");
  const { initializeApp } = await import("firebase-admin/app"),
    { getFirestore } = await import("firebase-admin/firestore");
  const db = getFirestore(initializeApp({ projectId: "demo-satsuniccode" }));
  for (let start = 0; start < records.length; start += 400) {
    const batch = db.batch();
    for (const r of records.slice(start, start + 400))
      batch.set(db.doc(`studioCatalog/${r.id}`), r);
    await batch.commit();
  }
  const readback = await Promise.all(
    records.map((r) => db.doc(`studioCatalog/${r.id}`).get()),
  );
  const stable = (value) =>
    Array.isArray(value)
      ? value.map(stable)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, stable(value[key])]),
          )
        : value;
  if (
    readback.some(
      (d, i) =>
        JSON.stringify(stable(d.data())) !== JSON.stringify(stable(records[i])),
    )
  )
    throw Error("Catalog readback mismatch");
}
console.log(
  JSON.stringify(
    {
      mode: process.argv.includes("--apply-local")
        ? "LOCAL_APPLIED_VERIFIED"
        : "DRY_RUN",
      total: records.length,
      bundled: records.filter((r) => r.source === "bundled").length,
      reference: records.filter((r) => r.source === "reference").length,
      sourceHash,
    },
    null,
    2,
  ),
);
