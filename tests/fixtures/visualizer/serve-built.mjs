// Loopback-only acceptance server. Production Hosting still uses its discovery renderer.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, sep, extname } from "node:path";
const dist = fileURLToPath(new URL("../../../apps/web/dist/", import.meta.url));
const shell = JSON.parse(
  await readFile(resolve(dist, "discovery-shell.json"), "utf8"),
);
const html = shell.template
  .replace("<!--discovery-head-->", "<title>Visualizer acceptance</title>")
  .replace("<!--discovery-root-->", '<div id="root"></div>');
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://127.0.0.1").pathname,
    );
    if (path === "/" || path.startsWith("/practice/")) {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }
    const file = resolve(dist, `.${path}`);
    if (!file.startsWith(resolve(dist) + sep)) throw Error("Invalid path");
    const bytes = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(28861, "127.0.0.1");
