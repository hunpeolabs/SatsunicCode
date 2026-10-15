import { readFile, copyFile, mkdir } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { assert, canonical, sha256 } from "./core.mjs";
import { APP_REVISION, PAYLOAD } from "./component-preflight.mjs";
const immutable =
  /^hosting\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(?:js|css)$/;
export function hostingRetention(prior, current) {
  assert(
    prior.revision === APP_REVISION && prior.payloadHash === PAYLOAD,
    "RETENTION_PRIOR_BINDING_REQUIRED",
  );
  const publicFiles = (m) =>
    m.files
      .filter(
        (f) =>
          f.path.startsWith("hosting/") &&
          f.path !== "hosting/discovery-shell.json",
      )
      .map(({ path, sha256 }) => ({ path, sha256 }))
      .sort((a, b) => a.path.localeCompare(b.path));
  const old = publicFiles(prior),
    next = publicFiles(current);
  for (const list of [old, next])
    assert(
      list.length > 0 &&
        list.length <= 1000 &&
        new Set(list.map((f) => f.path)).size === list.length &&
        list.every(
          (f) =>
            /^hosting\/(?!\.)(?!.*(?:\/\.|\\))[A-Za-z0-9_./-]+$/.test(f.path) &&
            !f.path.split("/").includes("..") &&
            /^[a-f0-9]{64}$/.test(f.sha256),
        ),
      "RETENTION_PUBLIC_INVENTORY_INVALID",
    );
  const byPath = new Map(next.map((f) => [f.path, f])),
    retained = [];
  for (const f of old) {
    const n = byPath.get(f.path);
    if (n) assert(n.sha256 === f.sha256, "RETENTION_PUBLIC_CONTENT_CONFLICT");
    else {
      assert(immutable.test(f.path), "RETENTION_NONIMMUTABLE_FILE_DENIED");
      retained.push(f);
    }
  }
  const files = [...next, ...retained].sort((a, b) =>
    a.path.localeCompare(b.path),
  );
  return {
    files,
    retained,
    contract: {
      schemaVersion: 1,
      priorApplicationRevision: APP_REVISION,
      priorPayloadHash: PAYLOAD,
      currentPayloadHash: current.payloadHash,
      applicationAssets: files.length,
      retainedAssets: retained.length,
      unionSha256: sha256(canonical(files)),
      retainedSha256: sha256(canonical(retained)),
    },
  };
}
export function validateRetentionContract(c, payload) {
  const keys = [
    "schemaVersion",
    "priorApplicationRevision",
    "priorPayloadHash",
    "currentPayloadHash",
    "applicationAssets",
    "retainedAssets",
    "unionSha256",
    "retainedSha256",
  ];
  assert(
    c?.schemaVersion === 1 &&
      canonical(Object.keys(c).sort()) === canonical(keys.sort()) &&
      c.priorApplicationRevision === APP_REVISION &&
      c.priorPayloadHash === PAYLOAD &&
      c.currentPayloadHash === payload &&
      Number.isSafeInteger(c.applicationAssets) &&
      c.applicationAssets > 0 &&
      c.applicationAssets <= 1000 &&
      Number.isSafeInteger(c.retainedAssets) &&
      c.retainedAssets >= 0 &&
      c.retainedAssets < c.applicationAssets &&
      /^[a-f0-9]{64}$/.test(c.unionSha256 ?? "") &&
      /^[a-f0-9]{64}$/.test(c.retainedSha256 ?? ""),
    "RETENTION_CONTRACT_INVALID",
  );
  return c;
}
export function validateRetentionHostingConfig(old, next) {
  assert(
    canonical(old.hosting) === canonical(next.hosting) &&
      next.hosting?.public === "hosting" &&
      next.hosting.ignore?.includes("discovery-shell.json") &&
      next.hosting.rewrites?.length === 1 &&
      next.hosting.rewrites[0].source === "**" &&
      next.hosting.rewrites[0].function?.functionId === "publicDiscovery" &&
      next.hosting.rewrites[0].function.region === "us-central1" &&
      !next.hosting.rewrites[0].function.pinTag,
    "RETENTION_HOSTING_CONFIG_DRIFT",
  );
  return true;
}
export async function copyRetainedAssets(priorRoot, workspace, retention) {
  assert(
    retention.contract.unionSha256 === sha256(canonical(retention.files)) &&
      retention.contract.retainedSha256 ===
        sha256(canonical(retention.retained)),
    "RETENTION_CONTRACT_DRIFT",
  );
  for (const f of retention.retained) {
    assert(immutable.test(f.path), "RETENTION_PATH_DENIED");
    const source = path.join(priorRoot, f.path),
      target = path.join(workspace, f.path);
    assert(
      sha256(await readFile(source)) === f.sha256,
      "RETENTION_SOURCE_BYTES_DRIFT",
    );
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target, constants.COPYFILE_EXCL); // COPYFILE_EXCL: never overwrite candidate files.
    assert(
      sha256(await readFile(target)) === f.sha256,
      "RETENTION_COPIED_BYTES_DRIFT",
    );
  }
}
export async function executeAssetCompatibleRollout(
  intent,
  ports,
  state,
  persist,
  now = () => Date.now(),
) {
  const deadline = () =>
    assert(now() < Date.parse(intent.expiresAt), "PUBLIC_APP_INTENT_EXPIRED");
  const run = async (component, fn) => {
    state.steps.push({
      component,
      status: "INTENT",
      at: new Date(now()).toISOString(),
    });
    await persist();
    const step = state.steps.at(-1);
    try {
      deadline();
      step.result = await fn();
      step.status = "VERIFIED";
      await persist();
      return step.result;
    } catch (error) {
      step.status = "UNKNOWN_OR_FAILED";
      step.code = /^[A-Z][A-Z0-9_]{1,100}$/.test(error?.message ?? "")
        ? error.message
        : "RELEASE_OPERATION_FAILED";
      state.status = "FAILED";
      await persist();
      throw error;
    }
  };
  const warm = await run("hosting-assets", async () => {
    assert(
      (await ports.currentHosting()) === intent.previousHosting,
      "PUBLIC_APP_HOSTING_BASELINE_DRIFT",
    );
    deadline();
    await ports.deploy("hosting");
    state.hostingAttemptVersion = await ports.currentHosting();
    assert(
      state.hostingAttemptVersion !== intent.previousHosting,
      "RETENTION_UNION_VERSION_REQUIRED",
    );
    await persist();
    const verified = await ports.verifyHosting();
    assert(
      verified.version !== intent.previousHosting,
      "RETENTION_UNION_VERSION_REQUIRED",
    );
    assert(
      verified.version === state.hostingAttemptVersion,
      "RETENTION_WARM_VERSION_DRIFT",
    );
    state.stagedHostingVersion = verified.version;
    await persist();
    await ports.verifyBackendUnchanged();
    return verified;
  });
  await run("functions", async () => {
    assert(
      (await ports.currentHosting()) === warm.version,
      "RETENTION_WARM_VERSION_DRIFT",
    );
    deadline();
    await ports.deploy("functions");
    return ports.verifyFunctions();
  });
  await run("unchanged-rules-and-indexes", () => ports.verifyRules());
  await run("hosting", async () => {
    assert(
      (await ports.currentHosting()) === warm.version,
      "RETENTION_FINAL_VERSION_DRIFT",
    );
    const result = await ports.verifyHosting();
    assert(
      result.version === warm.version &&
        (await ports.currentHosting()) === warm.version,
      "RETENTION_FINAL_VERSION_DRIFT",
    );
    return result;
  });
  return state;
}
