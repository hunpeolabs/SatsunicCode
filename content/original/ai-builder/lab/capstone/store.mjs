import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { copyFileSync, constants, existsSync, lstatSync } from "node:fs";
const fail = (code, status = 400) => {
  throw Object.assign(new Error(code), { status });
};
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
export function validateInput(input) {
  if (
    !plain(input) ||
    Object.keys(input).some((k) => !["title"].includes(k)) ||
    typeof input.title !== "string"
  )
    fail("INVALID_TITLE");
  const title = input.title.trim();
  if (!title || [...title].length > 80) fail("INVALID_TITLE");
  return { title };
}
export function validateKey(key) {
  if (typeof key !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(key))
    fail("INVALID_REQUEST");
  return key;
}
export function openStore(path) {
  if (
    existsSync(path) &&
    (!lstatSync(path).isFile() || lstatSync(path).isSymbolicLink())
  )
    fail("INVALID_DB_PATH");
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=2000; PRAGMA journal_mode=DELETE;
    CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,owner TEXT NOT NULL,title TEXT NOT NULL,status TEXT,version INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS requests(owner TEXT NOT NULL,key TEXT NOT NULL,payload TEXT NOT NULL,ticket_id TEXT NOT NULL REFERENCES tickets(id),PRIMARY KEY(owner,key));
    PRAGMA foreign_keys=ON;`);
  const transaction = (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  const read = (owner, id) => {
    const row = db
      .prepare(
        "SELECT id,owner,title,status,version FROM tickets WHERE id=? AND owner=?",
      )
      .get(id, owner);
    if (!row) fail("NOT_FOUND", 404);
    return { ...row };
  };
  const receipt = (owner, key) => {
    validateKey(key);
    const row = db
      .prepare("SELECT ticket_id FROM requests WHERE owner=? AND key=?")
      .get(owner, key);
    return row ? read(owner, row.ticket_id) : null;
  };
  const snapshot = () =>
    db
      .prepare("SELECT id,owner,title,status,version FROM tickets ORDER BY id")
      .all()
      .map((x) => ({ ...x }));
  return {
    close: () => {
      if (db.isOpen) db.close();
    },
    read,
    receipt,
    snapshot,
    list: (owner) =>
      db
        .prepare(
          "SELECT id,owner,title,status,version FROM tickets WHERE owner=? ORDER BY id LIMIT 100",
        )
        .all(owner)
        .map((x) => ({ ...x })),
    submit(owner, key, input) {
      if (!["mai", "nam"].includes(owner)) fail("UNAUTHENTICATED", 401);
      validateKey(key);
      const payload = JSON.stringify(validateInput(input));
      return transaction(() => {
        const old = db
          .prepare(
            "SELECT payload,ticket_id FROM requests WHERE owner=? AND key=?",
          )
          .get(owner, key);
        if (old) {
          if (old.payload !== payload) fail("REQUEST_CONFLICT", 409);
          return { ticket: read(owner, old.ticket_id), replayed: true };
        }
        if (
          Number(
            db
              .prepare("SELECT count(*) AS n FROM tickets WHERE owner=?")
              .get(owner).n,
          ) >= 100
        )
          fail("LAB_QUOTA", 429);
        const id = randomUUID();
        db.prepare("INSERT INTO tickets VALUES(?,?,?,?,?)").run(
          id,
          owner,
          JSON.parse(payload).title,
          "open",
          2,
        );
        db.prepare("INSERT INTO requests VALUES(?,?,?,?)").run(
          owner,
          key,
          payload,
          id,
        );
        return { ticket: read(owner, id), replayed: false };
      });
    },
    seedLegacy() {
      // Explicit synthetic fixture, never connected to application data.
      return transaction(() => {
        for (const [id, owner, title] of [
          ["old-1", "mai", "Máy in cũ"],
          ["old-2", "nam", "Phiếu cũ"],
        ])
          db.prepare("INSERT OR IGNORE INTO tickets VALUES(?,?,?,?,?)").run(
            id,
            owner,
            title,
            null,
            1,
          );
      });
    },
    migrate({ dryRun = true, limit = 20, simulateFailure = false } = {}) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        fail("INVALID_BATCH");
      const pending = Number(
        db.prepare("SELECT count(*) AS n FROM tickets WHERE version=1").get().n,
      );
      if (dryRun) return { pending, changed: 0 };
      const changed = transaction(() => {
        const r = db
          .prepare(
            "UPDATE tickets SET status='open',version=2 WHERE id IN (SELECT id FROM tickets WHERE version=1 ORDER BY id LIMIT ?)",
          )
          .run(limit);
        if (simulateFailure) fail("SIMULATED_FAILURE", 503);
        return Number(r.changes);
      });
      return { pending: pending - changed, changed };
    },
    backup(target) {
      if (existsSync(target)) fail("BACKUP_EXISTS", 409);
      db.prepare("VACUUM INTO ?").run(target);
      const backup = new DatabaseSync(target, { readOnly: true });
      let rows;
      try {
        rows = backup
          .prepare(
            "SELECT id,owner,title,status,version FROM tickets ORDER BY id",
          )
          .all()
          .map((row) => ({ ...row }));
      } finally {
        backup.close();
      }
      return {
        rows: rows.length,
        checksum: createHash("sha256")
          .update(JSON.stringify(rows))
          .digest("hex"),
      };
    },
  };
}
export function restoreBackup(source, target) {
  if (!lstatSync(source).isFile() || lstatSync(source).isSymbolicLink())
    fail("INVALID_BACKUP");
  copyFileSync(source, target, constants.COPYFILE_EXCL);
  return openStore(target);
}
