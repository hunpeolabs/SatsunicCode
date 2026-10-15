// Isolated demo-only integration environment. Never touches the shared runtime or real project.
import { cp, mkdir, readFile, writeFile, symlink } from "node:fs/promises";
import { resolve, join } from "node:path";
const root = resolve(process.argv[2] ?? "/private/tmp/feedcode-seo-hosting");
const hosting = resolve(
  process.argv[3] ?? "/private/tmp/feedcode-discovery-final-build",
);
if (!root.startsWith("/private/tmp/feedcode-seo-"))
  throw Error("ISOLATED_DEMO_PATH_REQUIRED");
await mkdir(root, { recursive: true });
await cp("functions/lib", join(root, "functions/lib"), { recursive: true });
await cp(hosting, join(root, "hosting"), { recursive: true });
await cp(
  join(hosting, "discovery-shell.json"),
  join(root, "functions/discovery-shell.json"),
);
await symlink(
  resolve("node_modules"),
  join(root, "functions/node_modules"),
).catch((e) => {
  if (e.code !== "EEXIST") throw e;
});
await writeFile(
  join(root, "functions/package.json"),
  JSON.stringify({
    main: "index.cjs",
    engines: { node: "22" },
    dependencies: { "firebase-admin": "14.5.0", "firebase-functions": "7.4.0" },
  }),
);
await writeFile(
  join(root, "functions/index.cjs"),
  'require("firebase-admin/app").initializeApp(); exports.publicDiscovery = require("./lib/functions/src/discovery/http.js").publicDiscovery;',
);
await cp("firestore.rules", join(root, "firestore.rules"));
const original = JSON.parse(await readFile("firebase.json", "utf8"));
await writeFile(
  join(root, "firebase.json"),
  JSON.stringify(
    {
      functions: [{ source: "functions", codebase: "discovery-test" }],
      hosting: { ...original.hosting, public: "hosting" },
      firestore: { rules: "firestore.rules" },
      emulators: {
        functions: { host: "127.0.0.1", port: 15319 },
        hosting: { host: "127.0.0.1", port: 15320 },
        firestore: { host: "127.0.0.1", port: 18319 },
        hub: { host: "127.0.0.1", port: 14419 },
        logging: { host: "127.0.0.1", port: 14519 },
        ui: { enabled: false },
        singleProjectMode: true,
      },
    },
    null,
    2,
  ),
);
console.log(`Demo Hosting configuration: ${root}/firebase.json`);
