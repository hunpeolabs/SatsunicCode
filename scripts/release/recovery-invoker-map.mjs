import { createRequire } from "node:module";
import path from "node:path";
import { assert, canonical, sha256 } from "./core.mjs";
import { runtimeContractFor } from "./runtime.mjs";
export function expectedInvokerMapping(exports, manifest) {
  const rows = Object.entries(exports)
    .filter(([, v]) => v?.__endpoint)
    .map(([id, value]) => {
      const e = value.__endpoint;
      assert(
        e.platform === "gcfv2" &&
          canonical(e.region) === canonical(["us-central1"]),
        "RECOVERY_TRIGGER_REGION_INVALID",
      );
      const types = [
        "callableTrigger",
        "httpsTrigger",
        "eventTrigger",
        "scheduleTrigger",
      ].filter((k) => Object.hasOwn(e, k));
      assert(types.length === 1, "RECOVERY_TRIGGER_KIND_INVALID");
      const kind = types[0];
      let principals;
      if (kind === "callableTrigger" || kind === "httpsTrigger") {
        const declared = e[kind].invoker;
        assert(
          declared === undefined ||
            declared === null ||
            canonical(declared) === canonical(["public"]),
          "RECOVERY_UNSUPPORTED_INVOKER",
        );
        principals = ["allUsers"];
      } else {
        assert(
          (kind === "eventTrigger" && id === "dispatchDsaExecutionV1") ||
            (kind === "scheduleTrigger" && id === "recoverDsaExecutionsV1"),
          "RECOVERY_UNREVIEWED_WORKER",
        );
        assert(
          e.serviceAccountEmail === runtimeContractFor(id).serviceAccount,
          "RECOVERY_WORKER_IDENTITY_INVALID",
        );
        principals = ["serviceAccount:" + e.serviceAccountEmail];
      }
      return { id, kind, principals, declarationHash: sha256(canonical(e)) };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  assert(
    canonical(rows.map((x) => x.id).sort()) ===
      canonical(manifest.functions.map((x) => x.id).sort()),
    "RECOVERY_TRIGGER_INVENTORY_MISMATCH",
  );
  return rows;
}
export function discoverInvokerMapping(root, manifest) {
  root = path.resolve(root);
  const require = createRequire(path.join(root, "package.json"));
  return expectedInvokerMapping(
    require(path.join(root, "functions/lib/functions/src/index.js")),
    manifest,
  );
}
