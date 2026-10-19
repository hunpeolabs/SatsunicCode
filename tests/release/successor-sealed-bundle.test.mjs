import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile),
  root = fileURLToPath(new URL("../../", import.meta.url));
test(
  "actual aggregate CLI rejects a missing lane and admits the complete matrix before candidate validation",
  { timeout: 60000 },
  async (t) => {
    const temp = await fs.mkdtemp(
      path.join(os.tmpdir(), "successor-sealed-fixture-"),
    );
    t.after(() => fs.rm(temp, { recursive: true, force: true }));
    const copy = path.join(temp, "repo");
    const git = async (args, cwd = root) =>
      exec(
        "git",
        [
          "-c",
          "core.hooksPath=/dev/null",
          "-c",
          "commit.gpgsign=false",
          ...args,
        ],
        { cwd, timeout: 30000, maxBuffer: 1024 * 1024 },
      );
    await git(["clone", "--shared", "--no-checkout", root, copy]);
    const { stdout: head } = await git(["rev-parse", "HEAD"]);
    await git(["checkout", "--detach", head.trim()], copy);
    const files = [
      "scripts/release/kms.mjs",
      "scripts/release/e2e-ci.mjs",
      "tests/e2e/studio-hardening.spec.ts",
      "tests/e2e/studio-identity.spec.ts",
      "tests/e2e/studio-hardening-fixture.ts",
      ...(await fs.readdir(path.join(root, "tests/release/e2e")))
        .filter((name) => /\.(?:cjs|json)$/.test(name))
        .map((name) => `tests/release/e2e/${name}`),
      ...(await fs.readdir(path.join(root, "scripts/release")))
        .filter((n) => /^successor-[a-z-]+\.(mjs|py)$/.test(n))
        .map((n) => `scripts/release/${n}`),
      "tests/release/successor-sealed-fixture.mjs",
    ];
    for (const file of files)
      await fs.copyFile(path.join(root, file), path.join(copy, file));
    await git(["add", "--", ...files], copy);
    await git(
      [
        "-c",
        "user.name=Synthetic verifier fixture",
        "-c",
        "user.email=fixture@example.invalid",
        "commit",
        "--allow-empty",
        "-m",
        "test(release): prepare isolated synthetic verifier fixture",
      ],
      copy,
    );
    await fs.symlink(
      await fs.realpath(path.join(root, "node_modules")),
      path.join(copy, "node_modules"),
    );
    const result = await exec(
      process.execPath,
      ["tests/release/successor-sealed-fixture.mjs", path.join(temp, "bundle")],
      { cwd: copy, timeout: 30000, maxBuffer: 1024 * 1024 },
    );
    assert.match(
      result.stdout,
      /SYNTHETIC_COMPLETE_BUNDLE_PASS_AND_SKIPPED_RECEIPT_REJECTED; NOT_E2E_OR_CI_EVIDENCE/,
    );
  },
);
