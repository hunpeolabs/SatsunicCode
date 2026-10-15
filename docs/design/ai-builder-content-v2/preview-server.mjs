import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const files = new Map([
  ["/", ["preview.html", "text/html; charset=utf-8"]],
  ["/preview.css", ["preview.css", "text/css; charset=utf-8"]],
  ["/preview.mjs", ["preview.mjs", "text/javascript; charset=utf-8"]],
  ["/curriculum.mjs", ["curriculum.mjs", "text/javascript; charset=utf-8"]],
  [
    "/mini-helpdesk-starter.zip",
    ["mini-helpdesk-starter.zip", "application/zip"],
  ],
]);
const server = createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const file = files.get(req.url);
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { "Content-Type": file[1] });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(500).end("Preview file unavailable");
  }
});
server.on("error", () => {
  console.error("Preview port unavailable.");
  process.exitCode = 1;
});
server.listen(5193, "127.0.0.1", () =>
  console.log("AI Builder content draft: http://127.0.0.1:5193"),
);
