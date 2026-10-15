import test from "node:test";
import strict from "node:assert/strict";
import {
  renderRunnerDockerfile,
  prepareRunnerBuildContext,
} from "../../scripts/release/runner-build-context.mjs";
import {
  mkdtemp,
  mkdir,
  writeFile,
  symlink,
  rm,
  lstat,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { sha256 } from "../../scripts/release/core.mjs";
const recipe = (commands) => ({
  format: "feedcode-vercel-image-recipe-v1",
  platform: "linux/amd64",
  baseImage: "python@sha256:" + "a".repeat(64),
  commands,
});
test("long Python RUN retains exact program bytes while every Dockerfile line stays bounded", () => {
  const program = "payload = " + JSON.stringify("x".repeat(100000));
  const encoded = Buffer.from(program).toString("base64");
  const line = `RUN /usr/local/bin/python3.13 -I -c 'import base64;exec(base64.b64decode("${encoded}"))'`;
  const output = renderRunnerDockerfile(recipe([line]));
  strict.ok(output.split("\n").every((l) => Buffer.byteLength(l) <= 60000));
  const chunks = output
    .split("\n")
    .filter((l) => l.startsWith('"'))
    .map((l) => JSON.parse(l));
  strict.equal(Buffer.from(chunks.join(""), "base64").toString(), program);
  strict.match(output, /python3\.13 -I - <<'FEEDCODE_IMAGE_PROGRAM_0'/);
});
test("short source commands are preserved exactly", () => {
  const command = "RUN chmod 0555 /opt/satscode/entrypoint";
  strict.ok(renderRunnerDockerfile(recipe([command])).includes(command + "\n"));
});
test("unrecognized long commands and injected Dockerfile directives fail closed", () => {
  strict.throws(
    () => renderRunnerDockerfile(recipe(["RUN " + "x".repeat(70000)])),
    /RUNNER_LONG_COMMAND_UNSUPPORTED/,
  );
  strict.throws(
    () => renderRunnerDockerfile(recipe(["RUN true\nADD remote /tmp"])),
    /RUNNER_BUILD_COMMAND_REQUIRED/,
  );
});
test("heredoc preserves source build program argv, absent __file__ and empty stdin", () => {
  const program =
    "import sys,json\nprint(json.dumps([sys.argv,'__file__' in globals(),sys.stdin.read()]))\n#" +
    "x".repeat(80000);
  const line = `RUN /usr/local/bin/python3.13 -I -c 'import base64;exec(base64.b64decode("${Buffer.from(program).toString("base64")}"))'`;
  const rendered = renderRunnerDockerfile(recipe([line]));
  const lines = rendered.split("\n");
  const start = lines.findIndex((l) => l.startsWith("RUN "));
  const body = lines
    .slice(start + 1, lines.indexOf("FEEDCODE_IMAGE_PROGRAM_0"))
    .join("\n");
  const output = execFileSync("python3", ["-I", "-"], {
    input: body,
    encoding: "utf8",
  });
  strict.deepEqual(JSON.parse(output), [["-c"], false, ""]);
});
for (const kind of ["asset-link", "directory-link", "regular"])
  test(`native build context ${kind}`, async () => {
    const temp = await mkdtemp(path.join(os.tmpdir(), "runner-context-test-"));
    try {
      const source = path.join(temp, "source");
      await mkdir(source);
      const assets = path.join(source, "native-assets");
      const external = path.join(temp, "external");
      await mkdir(path.join(external, "native"), { recursive: true });
      await writeFile(path.join(external, "native/main.py"), "pass\n");
      if (kind === "directory-link") await symlink(external, assets);
      else {
        await mkdir(path.join(assets, "native"), { recursive: true });
        if (kind === "asset-link")
          await symlink(
            path.join(external, "native/main.py"),
            path.join(assets, "native/main.py"),
          );
        else await writeFile(path.join(assets, "native/main.py"), "pass\n");
      }
      const r = {
        ...recipe(["RUN true"]),
        format: "feedcode-vercel-native-image-recipe-v1",
        assets: [{ name: "native/main.py", sha256: sha256("pass\n") }],
      };
      const p = path.join(source, "recipe.json");
      await writeFile(p, JSON.stringify(r));
      const out = path.join(temp, "output");
      if (kind === "regular") {
        const result = await prepareRunnerBuildContext(p, out);
        strict.equal(result.assets[0].sha256, r.assets[0].sha256);
        strict.match(result.assetInventorySha256, /^[a-f0-9]{64}$/);
      } else {
        await strict.rejects(
          prepareRunnerBuildContext(p, out),
          kind === "asset-link"
            ? /ARTIFACT_SYMLINK/
            : /RUNNER_NATIVE_ASSET_DIRECTORY_REQUIRED/,
        );
        await strict.rejects(lstat(out), { code: "ENOENT" });
      }
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
