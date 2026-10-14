import { request as httpRequest } from "node:http";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCapstone } from "../server.mjs";
async function fixture(options = {}) {
  const dir = mkdtempSync(join(tmpdir(), "capstone-api-")),
    app = createCapstone({
      dbPath: join(dir, "db.sqlite"),
      faults: true,
      ...options,
    }),
    origin = await app.start();
  const call = (path, { body, cookie, headers = {}, method } = {}) =>
    fetch(origin + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        ...(body ? { "Content-Type": "application/json", Origin: origin } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const login = async (owner) => {
    const response = await call("/api/login", {
      body: { owner, password: "lab-only" },
    });
    assert.equal(response.status, 200);
    assert.match(
      response.headers.get("set-cookie"),
      /HttpOnly; SameSite=Strict/,
    );
    return response.headers.get("set-cookie").split(";")[0];
  };
  return {
    app,
    origin,
    call,
    login,
    async close() {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
test("stale page identity cannot read, write or sign out another sample account", async () => {
  const f = await fixture();
  try {
    const nam = await f.login("nam");
    const headers = { "x-lab-owner": "mai" };
    for (const [path, body] of [
      ["/api/tickets", undefined],
      [
        "/api/tickets",
        { requestId: "stale-tab", input: { title: "Mai draft" } },
      ],
      ["/api/receipts/stale-tab", undefined],
      ["/api/logout", {}],
    ]) {
      const response = await f.call(path, { cookie: nam, headers, body });
      assert.equal(response.status, 409);
      assert.equal((await response.json()).error, "SESSION_CHANGED");
    }
    assert.equal(f.app.store.list("mai").length, 0);
    assert.equal(f.app.store.list("nam").length, 0);
    assert.equal((await f.call("/api/me", { cookie: nam })).status, 200);
    assert.equal((await f.call("/api/tickets", { headers })).status, 401);
    // The assertion grants nothing; the authenticated session remains authoritative.
    const allowed = await f.call("/api/tickets", {
      cookie: nam,
      headers: { "x-lab-owner": "nam" },
      body: { requestId: "nam-own", input: { title: "Nam ticket" } },
    });
    assert.equal(allowed.status, 201);
    assert.equal((await allowed.json()).ticket.owner, "nam");
  } finally {
    await f.close();
  }
});
test("unauthenticated, forged/expired session, wrong password and exact origin/host", async () => {
  let now = 1000;
  const f = await fixture({ now: () => now });
  try {
    assert.equal((await f.call("/api/tickets")).status, 401);
    assert.equal(
      (await f.call("/api/tickets", { cookie: "lab_session=forged" })).status,
      401,
    );
    assert.equal(
      (
        await f.call("/api/login", {
          body: { owner: "mai", password: "wrong" },
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await f.call("/api/login", {
          body: { owner: "mai", password: "lab-only" },
          headers: { Origin: "https://untrusted.invalid" },
        })
      ).status,
      403,
    );
    assert.equal(
      await new Promise((resolve, reject) => {
        const req = httpRequest(
          f.origin + "/api/tickets",
          { headers: { Host: "evil.invalid" } },
          (r) => {
            r.resume();
            resolve(r.statusCode);
          },
        );
        req.on("error", reject);
        req.end();
      }),
      403,
    );
    const cookie = await f.login("mai");
    now += 16 * 60000;
    assert.equal((await f.call("/api/tickets", { cookie })).status, 401);
  } finally {
    await f.close();
  }
});
test("commit/readback, direct cross-owner denial and no private log content", async () => {
  const f = await fixture();
  try {
    const mai = await f.login("mai"),
      nam = await f.login("nam");
    const res = await f.call("/api/tickets", {
      cookie: mai,
      body: { requestId: "one", input: { title: " PRIVATE_SAMPLE " } },
    });
    assert.equal(res.status, 201);
    const saved = (await res.json()).ticket;
    assert.equal(saved.title, "PRIVATE_SAMPLE");
    assert.equal(
      (await f.call("/api/tickets/" + saved.id, { cookie: nam })).status,
      404,
    );
    assert.deepEqual(
      (await (await f.call("/api/tickets", { cookie: nam })).json()).tickets,
      [],
    );
    assert.equal(
      (await (await f.call("/api/receipts/one", { cookie: nam })).json())
        .ticket,
      null,
    );
    assert.equal(
      (await (await f.call("/api/tickets/" + saved.id, { cookie: mai })).json())
        .ticket.id,
      saved.id,
    );
    assert.ok(!JSON.stringify(f.app.events).includes("PRIVATE_SAMPLE"));
    assert.ok(!JSON.stringify(f.app.events).includes(mai));
  } finally {
    await f.close().catch(() => {});
  }
});
test("canonical replay, changed-payload conflict and concurrent same-key HTTP calls", async () => {
  const f = await fixture();
  try {
    const cookie = await f.login("mai");
    const replies = await Promise.all(
      Array.from({ length: 12 }, () =>
        f.call("/api/tickets", {
          cookie,
          body: { requestId: "same", input: { title: "  Máy in  " } },
        }),
      ),
    );
    assert.equal(replies.filter((x) => x.status === 201).length, 1);
    assert.equal(replies.filter((x) => x.status === 200).length, 11);
    assert.equal(f.app.store.list("mai").length, 1);
    assert.equal(
      (
        await f.call("/api/tickets", {
          cookie,
          body: { requestId: "same", input: { title: "Changed" } },
        })
      ).status,
      409,
    );
    assert.equal(f.app.store.list("mai").length, 1);
  } finally {
    await f.close();
  }
});
test("lost response after commit is reconciled without a new ticket", async () => {
  const f = await fixture();
  try {
    const cookie = await f.login("mai"),
      body = { requestId: "lost", input: { title: "Lost reply" } };
    await assert.rejects(
      f.call("/api/tickets", {
        cookie,
        body,
        headers: { "x-lab-fault": "lost-response" },
      }),
    );
    const receipt = await (
      await f.call("/api/receipts/lost", { cookie })
    ).json();
    assert.ok(receipt.ticket.id);
    assert.equal(
      (await (await f.call("/api/tickets", { cookie, body })).json()).replayed,
      true,
    );
    assert.equal(f.app.store.list("mai").length, 1);
    assert.equal(f.app.events.filter((x) => x.result === "unknown").length, 1);
  } finally {
    await f.close();
  }
});
test("invalid input, oversized body, unsupported method, safe error and logout", async () => {
  const f = await fixture();
  try {
    const cookie = await f.login("mai");
    for (const input of [
      { title: "" },
      { title: 12 },
      { title: "x".repeat(81) },
      { title: "ok", owner: "nam" },
    ])
      assert.equal(
        (
          await f.call("/api/tickets", {
            cookie,
            body: { requestId: "bad", input },
          })
        ).status,
        400,
      );
    assert.equal(
      (
        await f.call("/api/tickets", {
          cookie,
          body: { requestId: "bad", input: { title: "x".repeat(9000) } },
        })
      ).status,
      413,
    );
    assert.equal(
      (await f.call("/api/tickets", { cookie, method: "DELETE" })).status,
      405,
    );
    const malformed = await fetch(f.origin + "/api/tickets", {
      method: "POST",
      headers: {
        Origin: f.origin,
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    assert.equal(f.app.store.list("mai").length, 0);
    assert.equal(
      (await f.call("/api/logout", { cookie, body: {} })).status,
      200,
    );
    assert.equal((await f.call("/api/tickets", { cookie })).status, 401);
  } finally {
    await f.close();
  }
});
test("rate limiting is bounded and recovers next window", async () => {
  let now = 1000;
  const f = await fixture({ rateLimit: 2, now: () => now });
  try {
    assert.equal((await f.call("/api/tickets")).status, 401);
    assert.equal((await f.call("/api/tickets")).status, 401);
    assert.equal((await f.call("/api/tickets")).status, 429);
    now += 60000;
    assert.equal((await f.call("/api/tickets")).status, 401);
  } finally {
    await f.close();
  }
});

test("DB dependency failure returns a safe 503 without private error details", async () => {
  const f = await fixture();
  try {
    const cookie = await f.login("mai");
    f.app.store.close();
    const r = await f.call("/api/tickets", { cookie });
    assert.equal(r.status, 503);
    const body = await r.text();
    assert.ok(!body.includes("sqlite"));
    assert.ok(!body.includes("SELECT"));
  } finally {
    await f.close();
  }
});

test("malformed encoded IDs are invalid input, not dependency failure", async () => {
  const f = await fixture();
  try {
    const cookie = await f.login("mai");
    for (const path of ["/api/receipts/%", "/api/tickets/%"])
      assert.equal((await f.call(path, { cookie })).status, 400);
  } finally {
    await f.close();
  }
});
