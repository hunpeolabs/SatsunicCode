import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  discoveryBuild,
  verifyDiscoveryArtifact,
} from "../../scripts/discovery-build.mjs";

test("build removes static index so Hosting cannot bypass query-aware rendering", () => {
  const bundle = {
    "index.html": {
      source:
        '<html lang="en"><head><title>Old</title><meta name="description" content="old"><meta property="og:title" content="old"></head><body><!--discovery-root-start--><div id="root"><div>Loading</div></div><!--discovery-root-end--></body></html>',
    },
  };
  let asset;
  discoveryBuild().generateBundle.handler.call(
    {
      emitFile(value) {
        asset = value;
      },
    },
    {},
    bundle,
  );
  assert.equal(bundle["index.html"], undefined);
  const shell = JSON.parse(asset.source);
  assert.equal(
    shell.sha256,
    createHash("sha256").update(shell.template).digest("hex"),
  );
  assert.match(shell.template, /<!--discovery-root-->/);
  assert.doesNotMatch(shell.template, /Old|content="old"|Loading/);
});
test("artifact rejects missing assets, incompatible shells, static bypass and package drift", async () => {
  const root = await mkdtemp(join(tmpdir(), "discovery-package-"));
  try {
    const hosting = join(root, "hosting"),
      fn = join(root, "functions");
    await mkdir(join(hosting, "assets"), { recursive: true });
    await mkdir(fn);
    const template =
      '<head><!--discovery-head--><link href="/assets/app.css"></head><!--discovery-root--><script src="/assets/app.js"></script>';
    const raw = JSON.stringify({
      version: 1,
      template,
      sha256: createHash("sha256").update(template).digest("hex"),
    });
    await writeFile(join(hosting, "discovery-shell.json"), raw);
    await writeFile(join(fn, "discovery-shell.json"), raw);
    await writeFile(join(hosting, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: https://feedcode.me/sitemap.xml\n");
    await assert.rejects(verifyDiscoveryArtifact(hosting, fn));
    await writeFile(join(hosting, "assets/app.css"), "body{}");
    await writeFile(join(hosting, "assets/app.js"), "// fixture");
    assert.equal((await verifyDiscoveryArtifact(hosting, fn)).assets, 2);
    await writeFile(join(fn, "discovery-shell.json"), "{}");
    await assert.rejects(
      verifyDiscoveryArtifact(hosting, fn),
      /PACKAGE_MISMATCH/,
    );
    await writeFile(join(hosting, "index.html"), "bypass");
    await assert.rejects(verifyDiscoveryArtifact(hosting), /STATIC_BYPASS/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
