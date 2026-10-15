import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { once } from "node:events";
import { openStore, restoreBackup } from "../store.mjs";
import { recoveryDrill, releaseIdentity } from "../drills.mjs";
test("migration dry-run, partial failure/resume, idempotence and restore count/hash/access", () => {
  const r = recoveryDrill();
  assert.equal(r.rows, 2);
  assert.equal(r.status, "PASSED_LOCAL_DRILL");
});
test("database persists and restore never overwrites an existing destination", () => {
  const dir = mkdtempSync(join(tmpdir(), "capstone-store-"));
  let db;
  try {
    db = openStore(join(dir, "db"));
    const ticket = db.submit("mai", "persist", { title: "Máy in" }).ticket;
    db.close();
    db = openStore(join(dir, "db"));
    assert.equal(db.read("mai", ticket.id).title, "Máy in");
    db.backup(join(dir, "backup"));
    assert.throws(() => db.backup(join(dir, "backup")), /BACKUP_EXISTS/);
    assert.throws(() => restoreBackup(join(dir, "backup"), join(dir, "db")));
    assert.throws(() => db.migrate({ limit: 101 }), /INVALID_BATCH/);
  } finally {
    db?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("competing SQLite connections preserve one request receipt", async () => {
  const dir = mkdtempSync(join(tmpdir(), "capstone-race-")),
    path = join(dir, "db");
  const first = openStore(path);
  first.close();
  const shared = new SharedArrayBuffer(4),
    flag = new Int32Array(shared),
    workers = [];
  try {
    for (let i = 0; i < 4; i++) {
      workers.push(
        new Worker(new URL("./worker.mjs", import.meta.url), {
          workerData: { path, shared },
        }),
      );
    }
    const results = workers.map((w) => once(w, "message"));
    Atomics.store(flag, 0, 1);
    Atomics.notify(flag, 0, 4);
    const messages = await Promise.all(results);
    assert.equal(messages.filter(([m]) => m.replayed === false).length, 1);
    assert.equal(new Set(messages.map(([m]) => m.id)).size, 1);
    const db = openStore(path);
    assert.equal(db.list("mai").length, 1);
    db.close();
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
    rmSync(dir, { recursive: true, force: true });
  }
});
test("release identity detects a candidate and never claims deployment", () => {
  const h = releaseIdentity();
  assert.equal(h["server.mjs"].length, 64);
  assert.equal(h["app.mjs"].length, 64);
});

test("row budget limits new writes but permits existing replay", () => {
  const dir = mkdtempSync(join(tmpdir(), "lab-budget-"));
  const db = openStore(join(dir, "db"));
  try {
    for (let i = 0; i < 100; i++)
      db.submit("mai", "k" + i, { title: "Sample" });
    assert.throws(
      () => db.submit("mai", "over", { title: "Extra" }),
      /LAB_QUOTA/,
    );
    assert.equal(db.submit("mai", "k1", { title: "Sample" }).replayed, true);
    assert.equal(db.list("mai").length, 100);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
