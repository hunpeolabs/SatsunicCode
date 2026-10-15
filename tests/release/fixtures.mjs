import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  RUNTIME_CONTRACT,
  BUILD_SERVICE_ACCOUNT,
} from "../../scripts/release/runtime.mjs";
import {
  canonical,
  payloadDigest,
  inventory,
  REQUIRED_CHECKS,
  saveJson,
  sha256,
} from "../../scripts/release/core.mjs";

export async function syntheticCandidate(root) {
  const names = [
    "firebase.json",
    "firestore.rules",
    "firestore.indexes.json",
    "database.rules.json",
    "storage.rules",
    "hosting/index.html",
    "functions/package.json",
    "functions/package-lock.json",
    "functions/lib/functions/src/index.js",
    "runner/supervisor.py",
  ];
  for (const name of names) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), name);
  }
  const files = await inventory(root);
  const m = {
    schemaVersion: 1,
    project: "satsuniccode",
    revision: "a".repeat(40),
    files,
    functions: [
      {
        id: "getLearnerDashboard",
        region: "us-central1",
        runtime: { ...RUNTIME_CONTRACT },
        buildServiceAccount: BUILD_SERVICE_ACCOUNT,
      },
    ],
    payloadHash: payloadDigest({
      files,
      functions: [
        {
          id: "getLearnerDashboard",
          region: "us-central1",
          runtime: { ...RUNTIME_CONTRACT },
          buildServiceAccount: BUILD_SERVICE_ACCOUNT,
        },
      ],
    }),
    runnerSourceHash: sha256(
      canonical(files.filter((row) => row.path.startsWith("runner/"))),
    ),
  };
  await saveJson(path.join(root, "manifest.json"), m);
  return m;
}
export function syntheticReadiness(m) {
  return {
    schemaVersion: 1,
    project: m.project,
    payloadHash: m.payloadHash,
    approvedBy: "synthetic-test-only",
    issuedAt: new Date(Date.now() - 60000).toISOString(),
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
    rollbackHostingCompatible: true,
    checks: Object.fromEntries(
      REQUIRED_CHECKS.map((name) => [
        name,
        { status: "PASSED", evidence: `https://example.invalid/${name}` },
      ]),
    ),
    runner: {
      sourceHash: m.runnerSourceHash,
      provider: "vercel-sandbox",
      sdkVersion: "3.8.0",
      teamId: "team_synthetic",
      projectId: "prj_synthetic",
      imageDigest: "a".repeat(64),
      qualifiedUntil: new Date(Date.now() + 7200000).toISOString(),
    },
    requiredServices: ["cloudfunctions.googleapis.com"],
    requiredSecrets: [],
    databaseUrl: "https://satsuniccode-default-rtdb.firebaseio.com",
    storageBucket: "satsuniccode.appspot.com",
  };
}
