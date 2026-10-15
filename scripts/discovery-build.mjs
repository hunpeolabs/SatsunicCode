import { readFileSync } from "node:fs";
const crawlerPolicy = JSON.parse(
  readFileSync(
    new URL("../packages/domain/src/discovery/robots.json", import.meta.url),
    "utf8",
  ),
);
import { createHash } from "node:crypto";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

export function discoveryBuild() {
  return {
    name: "feedcode-public-discovery-shell",
    apply: "build",
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const index = bundle["index.html"];
        if (!index || typeof index.source !== "string")
          throw Error("DISCOVERY_INDEX_MISSING");
        const template = index.source
          .replace(/<title>[\s\S]*?<\/title>/g, "")
          .replace(
            /<meta\s+(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,
            "",
          )
          .replace(/<link\b(?=[^>]*\brel=["'](?:canonical|alternate)["'])[^>]*>/g, "")
          .replace(/<script\b(?=[^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "")
          .replace("</head>", "<!--discovery-head--></head>")
          .replace(
            /<!--discovery-root-start-->[\s\S]*?<!--discovery-root-end-->/,
            "<!--discovery-root-->",
          );
        if (!template.includes("<!--discovery-root-->"))
          throw Error("DISCOVERY_ROOT_MISSING");
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source: crawlerPolicy.content,
        });
        delete bundle["index.html"]; // Hosting static-file precedence must not bypass the renderer.
        this.emitFile({
          type: "asset",
          fileName: "discovery-shell.json",
          source: JSON.stringify({
            version: 1,
            template,
            sha256: createHash("sha256").update(template).digest("hex"),
          }),
        });
      },
    },
  };
}
export async function verifyDiscoveryArtifact(hosting, functions) {
  const raw = await readFile(join(hosting, "discovery-shell.json"), "utf8");
  const shell = JSON.parse(raw);
  if (
    shell.version !== 1 ||
    createHash("sha256").update(shell.template).digest("hex") !==
      shell.sha256 ||
    !shell.template.includes("<!--discovery-root-->") ||
    !shell.template.includes("<!--discovery-head-->")
  )
    throw Error("DISCOVERY_SHELL_INVALID");
  if (
    await access(join(hosting, "index.html")).then(
      () => true,
      () => false,
    )
  )
    throw Error("DISCOVERY_STATIC_BYPASS");
  if (await readFile(join(hosting, "robots.txt"), "utf8") !== crawlerPolicy.content) throw Error("DISCOVERY_ROBOTS_DRIFT");
  const assets = [
    ...shell.template.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g),
  ].map((m) => m[1]);
  if (
    !assets.some((p) => p.endsWith(".js")) ||
    !assets.some((p) => p.endsWith(".css"))
  )
    throw Error("DISCOVERY_ASSETS_MISSING");
  for (const asset of assets) await access(join(hosting, asset.slice(1)));
  if (
    functions &&
    raw !== (await readFile(join(functions, "discovery-shell.json"), "utf8"))
  )
    throw Error("DISCOVERY_PACKAGE_MISMATCH");
  return { sha256: shell.sha256, assets: assets.length };
}
