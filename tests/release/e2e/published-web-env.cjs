// Only these synthetic, non-secret demo inputs may be retained as evidence.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { assertAllocation } = require("./runtime.cjs");
const VALUES = Object.freeze({
  VITE_FIREBASE_ENV: "emulator",
  VITE_FIREBASE_EMULATOR_PROJECT_ID: "demo-dsa-ui-sdk",
  VITE_FIREBASE_AUTH_EMULATOR_PORT: "28611",
  VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT: "28612",
  VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: "28613",
  VITE_FIREBASE_STORAGE_EMULATOR_PORT: "28618",
});
const TEXT = Object.entries(VALUES)
  .map(([key, value]) => `${key}=${value}\n`)
  .join("");
function assertAmbient(env = process.env) {
  for (const [key, value] of Object.entries(VALUES))
    if (Object.hasOwn(env, key) && env[key] !== value)
      throw Error("OWNED_BROWSER_ENV_AMBIENT_CONFLICT");
}
function assertBytes(bytes) {
  if (!Buffer.isBuffer(bytes) || !bytes.equals(Buffer.from(TEXT)))
    throw Error("OWNED_BROWSER_ENV_BYTES_MISMATCH");
  return crypto.createHash("sha256").update(bytes).digest("hex");
}
function writePublishedWebEnv(directory, env = process.env) {
  assertAllocation(directory, "published");
  assertAmbient(env);
  const dir = path.join(directory, "web-env");
  fs.mkdirSync(dir, { mode: 0o700 });
  fs.writeFileSync(path.join(dir, ".env.local"), TEXT, {
    flag: "wx",
    mode: 0o600,
  });
  return verifyPublishedWebEnv(directory, env);
}
function verifyPublishedWebEnv(directory, env = process.env) {
  assertAllocation(directory, "published");
  assertAmbient(env);
  const dir = path.join(directory, "web-env"),
    file = path.join(dir, ".env.local");
  if (!fs.existsSync(dir) || !fs.existsSync(file))
    throw Error("OWNED_BROWSER_ENV_MISSING");
  const names = fs.readdirSync(dir);
  if (names.length !== 1 || names[0] !== ".env.local")
    throw Error("OWNED_BROWSER_ENV_EXTRA_FILE");
  if (
    fs.lstatSync(dir).isSymbolicLink() ||
    fs.realpathSync(dir) !== dir ||
    fs.lstatSync(file).isSymbolicLink() ||
    !fs.lstatSync(file).isFile() ||
    fs.statSync(file).size > 1024
  )
    throw Error("OWNED_BROWSER_ENV_PATH_INVALID");
  return {
    path: "web-env/.env.local",
    sha256: assertBytes(fs.readFileSync(file)),
  };
}
module.exports = {
  VALUES,
  TEXT,
  assertAmbient,
  assertBytes,
  writePublishedWebEnv,
  verifyPublishedWebEnv,
};
