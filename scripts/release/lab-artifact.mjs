import { readFile, lstat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { assert, canonical, inventory, sha256 } from "./core.mjs";
const exec = promisify(execFile);
export const LAB_PATH = "downloads/ai-builder-lab.zip";
export function verifyLabEntryTypes(bytes) {
  // The source-owned generator emits one-disk ZIP_STORED, no extra fields or
  // archive comments, UTF-8 names and regular Unix0644 entries. Restrict to that
  // format rather than accepting alternate extraction semantics or ZIP64.
  const end = bytes.length - 22;
  assert(
    end >= 0 &&
      bytes.readUInt32LE(end) === 0x06054b50 &&
      bytes.readUInt16LE(end + 4) === 0 &&
      bytes.readUInt16LE(end + 6) === 0 &&
      bytes.readUInt16LE(end + 20) === 0,
    "LAB_ARCHIVE_STRUCTURE_MISMATCH",
  );
  const count = bytes.readUInt16LE(end + 10),
    size = bytes.readUInt32LE(end + 12),
    start = bytes.readUInt32LE(end + 16);
  assert(
    count > 0 &&
      count <= 500 &&
      bytes.readUInt16LE(end + 8) === count &&
      start + size === end,
    "LAB_ARCHIVE_STRUCTURE_MISMATCH",
  );
  let at = start;
  for (let i = 0; i < count; i++) {
    assert(
      at + 46 <= end && bytes.readUInt32LE(at) === 0x02014b50,
      "LAB_ARCHIVE_STRUCTURE_MISMATCH",
    );
    const nameLength = bytes.readUInt16LE(at + 28),
      extra = bytes.readUInt16LE(at + 30),
      comment = bytes.readUInt16LE(at + 32);
    assert(
      bytes.readUInt16LE(at + 4) === 0x314 &&
        bytes.readUInt32LE(at + 38) === (0o100644 << 16) >>> 0,
      "LAB_ARCHIVE_ENTRY_TYPE_MISMATCH",
    );
    assert(
      bytes.readUInt16LE(at + 8) === 0x800 &&
        bytes.readUInt16LE(at + 10) === 0 &&
        extra === 0 &&
        comment === 0 &&
        nameLength > 0 &&
        at + 46 + nameLength <= end,
      "LAB_ARCHIVE_STRUCTURE_MISMATCH",
    );
    at += 46 + nameLength;
  }
  assert(at === end, "LAB_ARCHIVE_STRUCTURE_MISMATCH");
}
export function verifyLabResponse(bytes, contentType, expectedHash) {
  assert(
    ["application/zip", "application/x-zip-compressed"].includes(
      contentType?.split(";")[0].trim().toLowerCase(),
    ),
    "LAB_DOWNLOAD_MIME_MISMATCH",
  );
  assert(
    bytes.length >= 22 &&
      bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4])) &&
      sha256(bytes) === expectedHash,
    "LAB_DOWNLOAD_BYTES_MISMATCH",
  );
}
/** Inspect without extraction. The source inventory includes the explicitly
 * shipped hidden skill/plugin files, and rejects symlinks. Never regenerates
 * or modifies the archive/source owned by the curriculum implementation. */
export async function verifyLabArchive(root, hostingRoot) {
  const zip = path.join(hostingRoot, LAB_PATH);
  const stat = await lstat(zip);
  assert(
    stat.isFile() && !stat.isSymbolicLink() && stat.size <= 5 * 1024 * 1024,
    "LAB_ARCHIVE_REGULAR_BOUNDED_FILE_REQUIRED",
  );
  const bytes = await readFile(zip);
  assert(bytes.length <= 5 * 1024 * 1024, "LAB_ARCHIVE_TOO_LARGE");
  verifyLabResponse(bytes, "application/zip", sha256(bytes));
  verifyLabEntryTypes(bytes);
  const source = await inventory(
    path.join(root, "content/original/ai-builder/lab"),
  );
  assert(
    source.length > 0 && source.length <= 500,
    "LAB_SOURCE_INVENTORY_REQUIRED",
  );
  const expected = source.map((r) => `mini-helpdesk/${r.path}`).sort();
  assert(
    expected.every(
      (n) => /^[A-Za-z0-9._/-]+$/.test(n) && !n.split("/").includes(".."),
    ),
    "LAB_UNSAFE_ENTRY_PATH",
  );
  const { stdout } = await exec("unzip", ["-Z1", zip], {
    timeout: 10000,
    maxBuffer: 65536,
    encoding: "utf8",
  });
  const names = stdout.split("\n").filter(Boolean).sort();
  assert(
    canonical(names) === canonical(expected),
    "LAB_ARCHIVE_INVENTORY_MISMATCH",
  );
  for (const row of source) {
    const { stdout: data } = await exec(
      "unzip",
      ["-p", zip, `mini-helpdesk/${row.path}`],
      { timeout: 10000, maxBuffer: 5 * 1024 * 1024, encoding: "buffer" },
    );
    assert(sha256(data) === row.sha256, "LAB_ARCHIVE_SOURCE_MISMATCH");
  }
  return {
    format: "ai-builder-lab-artifact-v1",
    path: LAB_PATH,
    sha256: sha256(bytes),
    bytes: bytes.length,
    entries: expected,
    sourceInventorySha256: sha256(canonical(source)),
  };
}
