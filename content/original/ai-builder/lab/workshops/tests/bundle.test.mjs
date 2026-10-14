import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { mkdtempSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundleState } from "../contracts.mjs";
test("registration, invocation contract, disable and missing hook", () => {
  const root = mkdtempSync(join(tmpdir(), "lab-bundle-"));
  try {
    cpSync(fileURLToPath(new URL("../bundle/", import.meta.url)), root, {
      recursive: true,
    });
    assert.equal(bundleState(root), "registered");
    assert.equal(bundleState(root, false), "disabled");
    assert.equal(bundleState(root), "registered");
    rmSync(join(root, "hooks/hooks.json"));
    assert.equal(bundleState(root), "missing");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a registered command pointing to a missing script is not loaded", () => {
  const root = mkdtempSync(join(tmpdir(), "lab-bundle-missing-"));
  try {
    cpSync(fileURLToPath(new URL("../bundle/", import.meta.url)), root, {
      recursive: true,
    });
    rmSync(join(root, "hooks/pretool.mjs"));
    assert.equal(bundleState(root), "missing");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
