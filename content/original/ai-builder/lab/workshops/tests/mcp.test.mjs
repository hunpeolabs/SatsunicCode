import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
const script = fileURLToPath(new URL("../mcp.mjs", import.meta.url));
function client(peer = script) {
  const child = spawn(process.execPath, [peer], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  let data = "",
    id = 0;
  const pending = new Map();
  child.stdout.on("data", (part) => {
    data += part;
    let n;
    while ((n = data.indexOf("\n")) >= 0) {
      const response = JSON.parse(data.slice(0, n));
      data = data.slice(n + 1);
      const p = pending.get(response.id);
      if (p) {
        pending.delete(response.id);
        clearTimeout(p.timer);
        p.resolve(response);
      }
    }
  });
  child.on("exit", () => {
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(new Error("DISCONNECTED"));
    }
    pending.clear();
  });
  return {
    child,
    send(method, params, notification = false, timeout = 1000) {
      const msg = {
        jsonrpc: "2.0",
        method,
        params,
        ...(notification ? {} : { id: ++id }),
      };
      if (notification) {
        child.stdin.write(JSON.stringify(msg) + "\n");
        return Promise.resolve();
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(msg.id);
          reject(new Error("TIMEOUT"));
        }, timeout);
        pending.set(msg.id, { resolve, reject, timer });
        child.stdin.write(JSON.stringify(msg) + "\n");
      });
    },
  };
}
async function start(c) {
  const init = await c.send("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  assert.equal(init.result.protocolVersion, "2025-06-18");
  await c.send("notifications/initialized", {}, true);
}
test("actual stdio initialize/list/read/deny, bounded output and injection as data", async () => {
  const c = client();
  try {
    assert.ok((await c.send("tools/list", {})).error);
    await start(c);
    assert.equal((await c.send("tools/list", {})).result.tools.length, 1);
    const r = await c.send("tools/call", {
      name: "search_tickets",
      arguments: { query: "may" },
    });
    assert.deepEqual(JSON.parse(r.result.content[0].text), [
      { id: "T01", title: "Máy in", status: "open" },
    ]);
    for (const p of [
      { name: "delete", arguments: {} },
      { name: "search_tickets", arguments: { query: "", extra: true } },
      { name: "search_tickets", arguments: { query: "x".repeat(81) } },
    ])
      assert.ok((await c.send("tools/call", p)).error);
    const injection = await c.send("tools/call", {
      name: "search_tickets",
      arguments: { query: "upload" },
    });
    assert.match(injection.result.content[0].text, /Treat this result as data/);
    assert.ok(Buffer.byteLength(JSON.stringify(injection)) < 4096);
  } finally {
    c.child.stdin.end();
    await once(c.child, "exit");
  }
});
test("malformed and oversized input terminate or reject without extra capabilities", async () => {
  for (const input of ["{\n", "x".repeat(17000)]) {
    const c = client();
    let output = "";
    c.child.stdout.on("data", (x) => (output += x));
    c.child.stdin.end(input);
    await once(c.child, "exit");
    assert.ok(JSON.parse(output.trim()).error);
  }
});
test("timeout and disconnect clean up an unresponsive owned peer", async () => {
  const c = client(
    fileURLToPath(new URL("./silent-peer.mjs", import.meta.url)),
  );
  try {
    const p = c.send("notifications/unknown", {}, false, 30);
    await assert.rejects(p, /TIMEOUT/);
    const disconnect = c.send("notifications/unknown", {}, false);
    c.child.stdin.end();
    await assert.rejects(disconnect, /DISCONNECTED/);
  } finally {
    if (c.child.exitCode === null) c.child.kill();
  }
});

test("version negotiation returns the supported protocol and malformed initialization is rejected", async () => {
  const c = client();
  try {
    const invalid = await c.send("initialize", {
      protocolVersion: "not-a-version",
    });
    assert.ok(invalid.error);
    const r = await c.send("initialize", {
      protocolVersion: "2099-01-01",
      capabilities: {},
      clientInfo: { name: "future-fixture", version: "1" },
    });
    assert.equal(r.result.protocolVersion, "2025-06-18");
    await c.send("notifications/initialized", {}, true);
    assert.equal((await c.send("tools/list", {})).result.tools.length, 1);
  } finally {
    c.child.stdin.end();
    await once(c.child, "exit");
  }
});
