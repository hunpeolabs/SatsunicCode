import { readFile, writeFile } from "node:fs/promises";
const source = new URL(
  "../../reference/neetcode-catalog.json",
  import.meta.url,
);
const target = new URL("./ids.json", import.meta.url);
const catalog = JSON.parse(await readFile(source, "utf8"));
let previous = {};
try {
  previous = JSON.parse(await readFile(target, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const entries = new Map(Object.entries(previous));
const used = new Set();
let next = 1;
for (const [slug, revision] of entries) {
  if (
    !/^[a-z0-9-]+$/.test(slug) ||
    typeof revision !== "string" ||
    !/^dsa-\d{3,6}-v1$/.test(revision) ||
    used.has(revision)
  )
    throw Error("INVALID_STABLE_ID_MAP");
  used.add(revision);
  next = Math.max(next, Number(revision.split("-")[1]) + 1);
}
for (const row of catalog) {
  if (!/^[a-z0-9-]+$/.test(row.slug)) throw Error("INVALID_CATALOG_ID");
  if (!entries.has(row.slug))
    entries.set(row.slug, `dsa-${String(next++).padStart(3, "0")}-v1`);
}
// Preserve retired assignments too. Reordering/inserting catalog rows never reuses an old ID.
await writeFile(
  target,
  JSON.stringify(
    Object.fromEntries(
      [...entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    ),
    null,
    2,
  ) + "\n",
);
