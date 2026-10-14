import {
  mkdtempSync,
  rmSync,
  readFileSync,
  readdirSync,
  lstatSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { openStore, restoreBackup } from "./store.mjs";
export function recoveryDrill() {
  const dir = mkdtempSync(join(tmpdir(), "capstone-drill-"));
  const db = openStore(join(dir, "source.sqlite"));
  let restored;
  try {
    db.seedLegacy();
    assert.equal(db.migrate().pending, 2);
    assert.equal(db.migrate({ dryRun: false, limit: 1 }).changed, 1);
    assert.throws(() => db.migrate({ dryRun: false, simulateFailure: true }));
    assert.equal(db.migrate().pending, 1);
    db.migrate({ dryRun: false });
    assert.equal(db.migrate({ dryRun: false }).changed, 0);
    const report = db.backup(join(dir, "backup.sqlite"));
    restored = restoreBackup(
      join(dir, "backup.sqlite"),
      join(dir, "restored.sqlite"),
    );
    const checksum = createHash("sha256")
      .update(JSON.stringify(restored.snapshot()))
      .digest("hex");
    assert.equal(report.checksum, checksum);
    assert.equal(restored.list("mai").length, 1);
    assert.equal(restored.list("nam").length, 1);
    assert.throws(() => restored.read("nam", "old-1"), /NOT_FOUND/);
    assert.equal(restored.migrate().pending, 0);
    return {
      status: "PASSED_LOCAL_DRILL",
      rows: report.rows,
      checksum,
      migration:
        "dry-run, partial batch, failed batch rollback, resume and idempotence",
      restore: "fresh isolated file; checksum/count/access verified",
    };
  } finally {
    restored?.close();
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
export function releaseIdentity() {
  const root = dirname(fileURLToPath(import.meta.url));
  const files = [];
  function walk(path, prefix = "") {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const name = prefix + entry.name,
        full = join(path, entry.name);
      if (lstatSync(full).isSymbolicLink())
        throw new Error("SYMLINK_NOT_ALLOWED");
      if (entry.isDirectory()) walk(full, name + "/");
      else if (/\.(mjs|html|css|md)$/.test(name)) files.push(name);
    }
  }
  walk(root);
  return Object.fromEntries(
    files.sort().map((x) => [
      x,
      createHash("sha256")
        .update(readFileSync(join(root, x)))
        .digest("hex"),
    ]),
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(
    JSON.stringify(
      {
        candidate: releaseIdentity(),
        drill: recoveryDrill(),
        release: "LOCAL_ONLY_NO_DEPLOY",
      },
      null,
      2,
    ),
  );
