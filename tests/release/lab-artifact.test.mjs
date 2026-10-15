import test from "node:test";
import strict from "node:assert/strict";
import { readFile, mkdir, mkdtemp, cp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  LAB_PATH,
  verifyLabArchive,
  verifyLabResponse,
  verifyLabEntryTypes,
} from "../../scripts/release/lab-artifact.mjs";
import { sha256 } from "../../scripts/release/core.mjs";
const root = path.resolve(new URL("../..", import.meta.url).pathname);
test("existing curriculum ZIP matches complete source inventory and every entry byte", async () => {
  const result = await verifyLabArchive(
    root,
    path.join(root, "apps/web/public"),
  );
  strict.ok(result.entries.length > 12);
  strict.equal(result.path, LAB_PATH);
});
test("HTTP200 SPA fallback, incorrect MIME and corrupted bytes cannot pass download readback", () => {
  const bytes = Buffer.from([80, 75, 3, 4, ...Array(30).fill(0)]),
    h = sha256(bytes);
  strict.throws(
    () => verifyLabResponse(Buffer.from("<!doctype html>"), "text/html", h),
    /LAB_DOWNLOAD_MIME_MISMATCH/,
  );
  strict.throws(
    () => verifyLabResponse(bytes, "text/plain", h),
    /LAB_DOWNLOAD_MIME_MISMATCH/,
  );
  strict.throws(
    () => verifyLabResponse(bytes, "application/zip", "f".repeat(64)),
    /LAB_DOWNLOAD_BYTES_MISMATCH/,
  );
  verifyLabResponse(bytes, "application/zip", h);
});
test("archive contents must match source even when inventory is identical", async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "lab-artifact-test-"));
  try {
    await mkdir(path.join(temp, "content/original/ai-builder"), {
      recursive: true,
    });
    await cp(
      path.join(root, "content/original/ai-builder/lab"),
      path.join(temp, "content/original/ai-builder/lab"),
      { recursive: true },
    );
    await writeFile(
      path.join(temp, "content/original/ai-builder/lab/README.md"),
      "changed source",
    );
    await strict.rejects(
      verifyLabArchive(temp, path.join(root, "apps/web/public")),
      /LAB_ARCHIVE_SOURCE_MISMATCH/,
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
test("identical ZIP names and bytes with symlink or special-file attributes are denied", async () => {
  const original = await readFile(path.join(root, "apps/web/public", LAB_PATH));
  const at = original.readUInt32LE(original.length - 6);
  for (const mode of [0o120777, 0o060644, 0o040755]) {
    const altered = Buffer.from(original);
    altered.writeUInt32LE((mode << 16) >>> 0, at + 38);
    strict.throws(
      () => verifyLabEntryTypes(altered),
      /LAB_ARCHIVE_ENTRY_TYPE_MISMATCH/,
    );
  }
  verifyLabEntryTypes(original);
});
