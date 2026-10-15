import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { openStore } from "./store.mjs";
import { summarize } from "./health.mjs";
const folder = dirname(fileURLToPath(import.meta.url));
const labels = {
  LAB_QUOTA: "The local lab reached its 100-ticket limit.",
  UNAUTHENTICATED: "Sign in to continue.",
  SESSION_CHANGED: "Account changed. Sign in to the original account.",
  INVALID_TITLE: "Use a title of 1–80 characters.",
  INVALID_REQUEST: "The request key is invalid.",
  REQUEST_CONFLICT: "This request key was used for different content.",
  NOT_FOUND: "Ticket not available.",
  FORBIDDEN: "This request is not allowed.",
  TOO_LARGE: "Request too large.",
  INVALID_JSON: "Could not read this request.",
  RATE_LIMITED: "Too many requests. Wait a moment.",
  UNAVAILABLE: "Could not complete the request.",
};
const equal = (a, b) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export function createCapstone({
  dbPath,
  rateLimit = 120,
  now = () => Date.now(),
  faults = false,
} = {}) {
  if (!dbPath) throw new Error("dbPath required");
  const store = openStore(dbPath),
    sessions = new Map(),
    rates = new Map(),
    events = [];
  let origin;
  const log = (status) => {
    events.push({ event: "http_request", result: status });
    if (events.length > 1000) events.shift();
  };
  const fail = (code, status) => {
    throw Object.assign(new Error(code), { status });
  };
  const decode = (value) => {
    try {
      return decodeURIComponent(value);
    } catch {
      fail("INVALID_REQUEST", 400);
    }
  };
  const server = createServer(async (req, res) => {
    let recorded = false;
    const json = (status, value) => {
      if (!recorded) {
        log(status < 400 ? "ok" : "error");
        recorded = true;
      }
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(value));
    };
    try {
      if (
        req.headers.host !== new URL(origin).host ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        fail("FORBIDDEN", 403);
      const url = new URL(req.url, origin),
        path = url.pathname;
      if (
        req.method === "GET" &&
        ["/", "/app.mjs", "/style.css"].includes(path)
      ) {
        const name = path === "/" ? "index.html" : path.slice(1);
        res.writeHead(200, {
          "Content-Type": name.endsWith(".html")
            ? "text/html; charset=utf-8"
            : name.endsWith(".css")
              ? "text/css"
              : "text/javascript",
          "Cache-Control": "no-store",
          "Content-Security-Policy":
            "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(readFileSync(join(folder, name)));
        return;
      }
      if (!path.startsWith("/api/")) fail("NOT_FOUND", 404);
      if (!["GET", "POST"].includes(req.method)) fail("FORBIDDEN", 405);
      if (
        req.method === "POST" &&
        (req.headers.origin !== origin ||
          req.headers["content-type"] !== "application/json")
      )
        fail("FORBIDDEN", 403);
      const raw = (req.headers.cookie || "")
          .split(";")
          .find((x) => x.trim().startsWith("lab_session="))
          ?.trim()
          .slice(12),
        session = sessions.get(raw);
      const actor = session && session.expires > now() ? session.owner : null;
      if (session && !actor) sessions.delete(raw);
      const bucketKey = actor || "anonymous",
        bucket = rates.get(bucketKey),
        window = Math.floor(now() / 60000);
      const active = bucket?.window === window ? bucket : { window, count: 0 };
      active.count++;
      rates.set(bucketKey, active);
      if (active.count > rateLimit) fail("RATE_LIMITED", 429);
      let input = {};
      if (req.method === "POST") {
        let text = "";
        req.setEncoding("utf8");
        for await (const part of req) {
          text += part.toString("utf8");
          if (Buffer.byteLength(text) > 8192) fail("TOO_LARGE", 413);
        }
        try {
          input = JSON.parse(text);
        } catch {
          fail("INVALID_JSON", 400);
        }
      }
      if (path === "/api/login" && req.method === "POST") {
        if (
          !input ||
          !["mai", "nam"].includes(input.owner) ||
          typeof input.password !== "string" ||
          !equal(input.password, "lab-only")
        )
          fail("UNAUTHENTICATED", 401);
        for (const [key, s] of sessions)
          if (s.expires <= now()) sessions.delete(key);
        if (sessions.size >= 100) fail("RATE_LIMITED", 429);
        const token = randomBytes(32).toString("hex");
        sessions.set(token, {
          owner: input.owner,
          expires: now() + 15 * 60000,
        });
        res.setHeader(
          "Set-Cookie",
          `lab_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900`,
        );
        json(200, { owner: input.owner, faults });
        return;
      }
      if (!actor) fail("UNAUTHENTICATED", 401);
      // An intent assertion for stale tabs, never a source of authorization.
      if (req.headers["x-lab-owner"] && req.headers["x-lab-owner"] !== actor)
        fail("SESSION_CHANGED", 409);
      if (path === "/api/logout" && req.method === "POST") {
        sessions.delete(raw);
        res.setHeader(
          "Set-Cookie",
          "lab_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
        );
        json(200, {});
        return;
      }
      if (path === "/api/me" && req.method === "GET") {
        json(200, { owner: actor, faults });
        return;
      }
      if (path === "/api/tickets" && req.method === "GET") {
        json(200, { tickets: store.list(actor) });
        return;
      }
      if (path === "/api/tickets" && req.method === "POST") {
        if (
          !input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Object.keys(input).length !== 2 ||
          !Object.hasOwn(input, "requestId") ||
          !Object.hasOwn(input, "input")
        )
          fail("INVALID_REQUEST", 400);
        const result = store.submit(actor, input.requestId, input.input);
        // Deliberate, lab-only response loss AFTER durable commit. Never enabled by default.
        if (faults && req.headers["x-lab-fault"] === "lost-response") {
          recorded = true;
          log("unknown");
          res.destroy();
          return;
        }
        json(result.replayed ? 200 : 201, result);
        return;
      }
      if (path.startsWith("/api/receipts/") && req.method === "GET") {
        const ticket = store.receipt(actor, decode(path.slice(14)));
        json(200, { ticket });
        return;
      }
      if (path.startsWith("/api/tickets/") && req.method === "GET") {
        json(200, {
          ticket: store.read(actor, decode(path.slice(13))),
        });
        return;
      }
      if (path === "/api/health" && req.method === "GET") {
        json(200, summarize(events));
        return;
      }
      fail("NOT_FOUND", 404);
    } catch (e) {
      json(e.status || 503, {
        error: labels[e.message] ? e.message : "UNAVAILABLE",
        message: labels[e.message] || labels.UNAVAILABLE,
      });
    }
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  server.maxHeadersCount = 30;
  return {
    store,
    events,
    server,
    async start(port = 0) {
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      origin = `http://127.0.0.1:${server.address().port}`;
      return origin;
    },
    async close() {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
      store.close();
    },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = mkdtempSync(join(tmpdir(), "helpdesk-capstone-"));
  const app = createCapstone({
    dbPath: join(dir, "lab.sqlite"),
    faults: process.argv.includes("--faults"),
  });
  const port = Number(process.env.CAPSTONE_PORT || 5198);
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error("Invalid local port");
  console.log(
    `Local lab: ${await app.start(port)}\nSynthetic database: ${dir}\nStop with Ctrl+C. No deploy or AI requests.`,
  );
  process.once("SIGINT", async () => {
    await app.close();
    process.exit(0);
  });
  process.once("SIGTERM", async () => {
    await app.close();
    process.exit(0);
  });
}
