import { readFile, mkdir, writeFile, cp, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assert, sha256, inventory, canonical } from "./core.mjs";

/** Preserve the recipe's exact decoded Python program. Docker's physical-line
 * limit applies before shell execution, so use bounded heredoc lines only for
 * the source generator's recognized isolated Python/base64 RUN form. */
export function renderRunnerDockerfile(recipe) {
  assert(
    [
      "feedcode-vercel-image-recipe-v1",
      "feedcode-vercel-native-image-recipe-v1",
    ].includes(recipe?.format) &&
      recipe.platform === "linux/amd64" &&
      /^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/.test(
        recipe.baseImage,
      ) &&
      Array.isArray(recipe.commands) &&
      recipe.commands.length > 0 &&
      recipe.commands.length <= 100,
    "RUNNER_BUILD_RECIPE_REQUIRED",
  );
  const rendered = [];
  for (const [i, command] of recipe.commands.entries()) {
    assert(
      typeof command === "string" &&
        /^(RUN|COPY) /.test(command) &&
        !/[\r\n\0]/.test(command) &&
        Buffer.byteLength(command) <= 2 * 1024 * 1024,
      "RUNNER_BUILD_COMMAND_REQUIRED",
    );
    if (Buffer.byteLength(command) <= 60000) {
      rendered.push(command);
      continue;
    }
    const match =
      /^RUN \/usr\/local\/bin\/python3\.13 -I -c 'import base64;exec\(base64\.b64decode\("([A-Za-z0-9+/=]+)"\)\)'$/.exec(
        command,
      );
    assert(
      match && Buffer.from(match[1], "base64").toString("base64") === match[1],
      "RUNNER_LONG_COMMAND_UNSUPPORTED",
    );
    const delimiter = `FEEDCODE_IMAGE_PROGRAM_${i}`;
    const chunks = match[1].match(/.{1,1024}/g);
    rendered.push(
      `RUN /usr/local/bin/python3.13 -I - <<'${delimiter}'\nimport base64,sys\nsys.argv = ['-c']\nglobals().pop('__file__', None)\nsys.stdin = open('/dev/null')\nexec(base64.b64decode(\n${chunks.map((c) => JSON.stringify(c)).join("\n")}\n))\n${delimiter}`,
    );
  }
  const dockerfile = `FROM ${recipe.baseImage}\n${rendered.join("\n")}\n`;
  assert(
    dockerfile.split("\n").every((l) => Buffer.byteLength(l) <= 60000),
    "RUNNER_DOCKERFILE_LINE_LIMIT",
  );
  return dockerfile;
}
export async function prepareRunnerBuildContext(recipePath, output) {
  const raw = await readFile(recipePath),
    recipe = JSON.parse(raw);
  const dockerfile = renderRunnerDockerfile(recipe);
  let assets = [];
  const nativeAssets = path.join(path.dirname(recipePath), "native-assets");
  if (recipe.format === "feedcode-vercel-native-image-recipe-v1") {
    const stat = await lstat(nativeAssets);
    assert(
      stat.isDirectory() && !stat.isSymbolicLink(),
      "RUNNER_NATIVE_ASSET_DIRECTORY_REQUIRED",
    );
    assets = await inventory(nativeAssets);
    const expected = recipe.assets
      .filter((a) => a.name.startsWith("native/"))
      .map((a) => ({ path: a.name, sha256: a.sha256 }))
      .sort((a, b) => a.path.localeCompare(b.path));
    assert(
      canonical(assets.slice().sort((a, b) => a.path.localeCompare(b.path))) ===
        canonical(expected),
      "RUNNER_NATIVE_ASSET_INVENTORY_MISMATCH",
    );
  }
  await mkdir(output, { recursive: false });
  await writeFile(path.join(output, "Dockerfile"), dockerfile, { mode: 0o600 });
  if (recipe.format === "feedcode-vercel-native-image-recipe-v1")
    await cp(nativeAssets, path.join(output, "native-assets"), {
      recursive: true,
    });
  if (assets.length)
    assert(
      canonical(await inventory(path.join(output, "native-assets"))) ===
        canonical(assets),
      "RUNNER_NATIVE_ASSET_COPY_DRIFT",
    );
  return {
    format: "feedcode-runner-build-context-v1",
    recipeSha256: sha256(raw),
    dockerfileSha256: sha256(dockerfile),
    assetInventorySha256: sha256(canonical(assets)),
    assets,
    sourceRecipeModified: false,
    providerPaidCalls: 0,
    registryUploads: 0,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(
      JSON.stringify(
        await prepareRunnerBuildContext(process.argv[2], process.argv[3]),
      ),
    );
  } catch {
    console.error("RUNNER_BUILD_CONTEXT_FAILED");
    process.exitCode = 1;
  }
}
