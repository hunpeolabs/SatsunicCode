import { assert, canonical, sha256 } from "./core.mjs";
export const MANAGED_HOSTING_PATHS = [
  "__/firebase/init.js",
  "__/firebase/init.json",
];
export function validateHostingInventory(files, expected) {
  const actual = files.map((f) => f.path.replace(/^\//, ""));
  const required = expected.map((f) => f.path.slice("hosting/".length));
  assert(
    new Set(actual).size === actual.length &&
      canonical([...actual].sort()) ===
        canonical([...required, ...MANAGED_HOSTING_PATHS].sort()),
    "HOSTING_FILE_INVENTORY_MISMATCH",
  );
  return { applicationFiles: required.length, managedFiles: 2 };
}
export function validateManagedHosting(jsonBytes, jsBytes) {
  const c = JSON.parse(jsonBytes.toString());
  assert(
    c &&
      !Array.isArray(c) &&
      canonical(Object.keys(c).sort()) ===
        canonical(
          [
            "apiKey",
            "appId",
            "authDomain",
            "databaseURL",
            "measurementId",
            "messagingSenderId",
            "projectId",
            "storageBucket",
          ].sort(),
        ),
    "HOSTING_MANAGED_CONFIG_SHAPE_INVALID",
  );
  assert(
    c.projectId === "satsuniccode" &&
      c.messagingSenderId === "295420145391" &&
      /^1:295420145391:web:[a-f0-9]+$/.test(c.appId) &&
      c.authDomain === "satsuniccode.firebaseapp.com" &&
      c.storageBucket === "satsuniccode.firebasestorage.app" &&
      c.databaseURL ===
        "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app" &&
      /^G-[A-Z0-9]+$/.test(c.measurementId) &&
      /^AIza[A-Za-z0-9_-]{20,100}$/.test(c.apiKey),
    "HOSTING_MANAGED_CONFIG_TARGET_INVALID",
  );
  const prefix =
    "if (typeof firebase === 'undefined') throw new Error('hosting/init-error: Firebase SDK not detected. You must include it before /__/firebase/init.js');\nfirebase.initializeApp(";
  const raw = jsBytes.toString(),
    script = raw.endsWith("\n") ? raw.slice(0, -1) : raw;
  assert(
    jsBytes.length > 0 &&
      jsBytes.length <= 16384 &&
      script.startsWith(prefix) &&
      script.endsWith(");"),
    "HOSTING_MANAGED_SCRIPT_INVALID",
  );
  let embedded;
  try {
    embedded = JSON.parse(script.slice(prefix.length, -2));
  } catch {
    throw Error("HOSTING_MANAGED_SCRIPT_INVALID");
  }
  assert(
    canonical(embedded) === canonical(c),
    "HOSTING_MANAGED_SCRIPT_CONFIG_MISMATCH",
  );
  return {
    project: "satsuniccode",
    jsonSha256: sha256(jsonBytes),
    scriptSha256: sha256(jsBytes),
  };
}
