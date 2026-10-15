// Source-owned serialization adapter; never modify generated Firebase CLI files.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { BUILD_SERVICE_ACCOUNT } = require("./runtime.mjs");
const EXPECTED_SHA =
  "c9fd8ed8e6faf0cad70051cdec048a7a222760384a14b45f5f01d38418d22752";
function bindBuildIdentity(value) {
  if (
    !/^projects\/satsuniccode\/locations\/us-central1\/functions\/[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(
      value?.name,
    ) ||
    value.buildConfig?.runtime !== "nodejs22"
  )
    throw new Error("UNTRUSTED_FUNCTION_BUILD_TARGET");
  if (
    value.buildConfig.serviceAccount &&
    value.buildConfig.serviceAccount !== BUILD_SERVICE_ACCOUNT
  )
    throw new Error("UNREVIEWED_EXISTING_BUILD_IDENTITY");
  return {
    ...value,
    buildConfig: {
      ...value.buildConfig,
      serviceAccount: BUILD_SERVICE_ACCOUNT,
    },
  };
}
function validateUpstream() {
  if (require("firebase-tools/package.json").version !== "15.33.0")
    throw new Error("UNREVIEWED_FIREBASE_CLI_VERSION");
  const file = require.resolve("firebase-tools/lib/gcp/cloudfunctionsv2.js");
  if (
    createHash("sha256").update(fs.readFileSync(file)).digest("hex") !==
    EXPECTED_SHA
  )
    throw new Error("UNREVIEWED_FUNCTION_SERIALIZER_BYTES");
  return file;
}
function install() {
  const api = require(validateUpstream());
  const original = api.functionFromEndpoint;
  if (typeof original !== "function")
    throw new Error("FUNCTION_SERIALIZER_UNAVAILABLE");
  api.functionFromEndpoint = (...args) => bindBuildIdentity(original(...args));
}
module.exports = { bindBuildIdentity, validateUpstream, install };
if (module.parent?.id === "internal/preload") install();
