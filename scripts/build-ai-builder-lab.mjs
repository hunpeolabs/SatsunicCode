// Deterministic starter ZIP. Run explicitly before the web build; no dependency or provider calls.
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "content/original/ai-builder/lab");
const output = resolve(root, "apps/web/public/downloads/ai-builder-lab.zip");
const files = [
  "README.md",
  "app.mjs",
  "capstone/README.md",
  "capstone/app.mjs",
  "capstone/drills.mjs",
  "capstone/health.mjs",
  "capstone/index.html",
  "capstone/release.mjs",
  "capstone/server.mjs",
  "capstone/store.mjs",
  "capstone/style.css",
  "capstone/tests/api.test.mjs",
  "capstone/tests/health.test.mjs",
  "capstone/tests/release.test.mjs",
  "capstone/tests/store.test.mjs",
  "capstone/tests/worker.mjs",
  "index.html",
  "model.mjs",
  "server.mjs",
  "style.css",
  "tests/access.test.mjs",
  "tests/build.test.mjs",
  "tests/operate.test.mjs",
  "tests/quality.test.mjs",
  "tests/search.test.mjs",
  "tests/tools.test.mjs",
  "workshops/A01.md",
  "workshops/A02.md",
  "workshops/A03.md",
  "workshops/A04.md",
  "workshops/A05.md",
  "workshops/L01.md",
  "workshops/L02.md",
  "workshops/L03.md",
  "workshops/L04.md",
  "workshops/L05.md",
  "workshops/L06.md",
  "workshops/L07.md",
  "workshops/L08.md",
  "workshops/L09.md",
  "workshops/L10.md",
  "workshops/L11.md",
  "workshops/L12.md",
  "workshops/L13.md",
  "workshops/L14.md",
  "workshops/README.md",
  "workshops/bundle/.claude-plugin/plugin.json",
  "workshops/bundle/hooks/hooks.json",
  "workshops/bundle/hooks/pretool.mjs",
  "workshops/bundle/skills/bounded-review/SKILL.md",
  "workshops/codex/.agents/skills/bounded-review/SKILL.md",
  "workshops/contracts.mjs",
  "workshops/fixtures.json",
  "workshops/hooks.mjs",
  "workshops/mcp.mjs",
  "workshops/scenarios.json",
  "workshops/tests/bundle.test.mjs",
  "workshops/tests/headless.test.mjs",
  "workshops/tests/hooks.test.mjs",
  "workshops/tests/mcp.test.mjs",
  "workshops/tests/silent-peer.mjs",
  "workshops/tests/skills.test.mjs",
].sort();
const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};
function regularFile(path) {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink())
    throw new Error("Expected a regular lab file");
}
function noSymlinkPath(path) {
  for (let current = path; current !== root; current = dirname(current)) {
    try {
      if (lstatSync(current).isSymbolicLink())
        throw new Error("Lab/archive path must not contain symlinks");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
const local = [],
  central = [];
let offset = 0;
// Fixed DOS timestamp: 2026-10-13 00:00, independent of host time zone.
const date = ((2026 - 1980) << 9) | (10 << 5) | 13;
for (const file of files) {
  noSymlinkPath(resolve(source, file));
  regularFile(resolve(source, file));
  // Stored entries avoid zlib-version-dependent bytes across supported Node releases.
  const data = readFileSync(resolve(source, file));
  const name = Buffer.from(`mini-helpdesk/${file}`),
    crc = crc32(data);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x800, 6);
  header.writeUInt16LE(0, 8);
  header.writeUInt16LE(date, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(data.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(name.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(0x314, 4);
  entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(0x800, 8);
  entry.writeUInt16LE(0, 10);
  entry.writeUInt16LE(date, 14);
  entry.writeUInt32LE(crc, 16);
  entry.writeUInt32LE(data.length, 20);
  entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(name.length, 28);
  entry.writeUInt32LE((0o100644 << 16) >>> 0, 38);
  entry.writeUInt32LE(offset, 42);
  local.push(header, name, data);
  central.push(entry, name);
  offset += header.length + name.length + data.length;
}
const directory = Buffer.concat(central),
  end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);
const archive = Buffer.concat([...local, directory, end]);
const directoryPath = dirname(output);
noSymlinkPath(output);
try {
  regularFile(output);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (process.argv.includes("--check")) {
  if (!readFileSync(output).equals(archive))
    throw new Error("Starter archive is stale; rebuild it from source");
} else {
  mkdirSync(directoryPath, { recursive: true });
  writeFileSync(output, archive);
}
console.log(
  JSON.stringify({
    file: "apps/web/public/downloads/ai-builder-lab.zip",
    entries: files.length,
    bytes: archive.length,
    sha256: createHash("sha256").update(archive).digest("hex"),
  }),
);
