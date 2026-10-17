// Provider reads and local immutable preparation. No provider writes/signing.
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  assert,
  canonical,
  sha256,
  inventory,
  verifyCandidate,
} from "./core.mjs";
import { acquireSuccessorBaseline } from "./successor-provider.mjs";
import { publicDiscoveryPartition } from "./successor-contract.mjs";
import { successorWorkflowContext } from "./successor-rollout.mjs";
import {
  readSuccessorHosting,
  composeSuccessorHosting,
  planSuccessorMutationCheckpoints,
  verifySuccessorRollbackSource,
  successorHttp,
} from "./successor-mutations.mjs";
import {
  validateManagedHosting,
  MANAGED_HOSTING_PATHS,
} from "./hosting-inventory.mjs";
const execute = promisify(execFile),
  digest = (v) => sha256(canonical(v));
async function save(file, value) {
  await fs.writeFile(file, canonical(value) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
}
export async function readSuccessorAuthority(
  reference,
  reader,
  env = process.env,
) {
  const context = successorWorkflowContext(env),
    actor = env.GITHUB_ACTOR;
  assert(
    /^[A-Za-z0-9-]{1,39}$/.test(actor ?? "") &&
      env.GITHUB_TRIGGERING_ACTOR === actor &&
      context.runAttempt === "1",
    "SUCCESSOR_FRESH_MANUAL_ADMIN_RUN_REQUIRED",
  );
  const permission = await reader.json(
      `/collaborators/${encodeURIComponent(actor)}/permission`,
    ),
    main = await reader.json("/git/ref/heads/main"),
    run = await reader.json(`/actions/runs/${context.runId}`);
  assert(
    permission.permission === "admin" &&
      main.object?.sha === context.revision &&
      run.id === Number(context.runId) &&
      run.run_attempt === 1 &&
      run.head_sha === context.revision &&
      run.head_branch === "main" &&
      run.path === ".github/workflows/release.yml" &&
      run.event === "workflow_dispatch" &&
      run.status === "in_progress" &&
      run.repository?.id === 1403508327 &&
      run.repository?.private === true &&
      run.triggering_actor?.login === actor &&
      reference.revision === context.revision,
    "SUCCESSOR_ADMIN_AUTHORITY_NOT_VERIFIED",
  );
  return {
    actorRef: `github:${actor}`,
    approvalRef: `github-run:${context.runId}:attempt:${context.runAttempt}`,
    approvalArtifactHash: digest({
      runId: run.id,
      attempt: run.run_attempt,
      actor,
      permission: permission.permission,
      main: main.object.sha,
      reference,
    }),
  };
}
export async function prepareSuccessorExecution(
  directory,
  authority,
  env = process.env,
  {
    http = successorHttp({ env }),
    clock = Date.now,
    verify = verifyCandidate,
    baselinePort = acquireSuccessorBaseline,
  } = {},
) {
  const context = successorWorkflowContext(env),
    candidateRoot = path.join(directory, "admission/candidate");
  const existing = JSON.parse(
    await fs.readFile(path.join(directory, "admission/admission.json"), "utf8"),
  );
  const manifest = await verify(candidateRoot, context.revision);
  assert(
    existing.status === "PRODUCER_BUNDLES_VERIFIED_NOT_DEPLOYMENT_AUTHORITY" &&
      existing.candidateManifestHash === digest(manifest) &&
      existing.reference.revision === context.revision &&
      existing.reference.payloadHash === manifest.payloadHash &&
      String(existing.execution.runId) === context.runId &&
      String(existing.execution.runAttempt) === context.runAttempt,
    "SUCCESSOR_PREPARATION_ADMISSION_DRIFT",
  );
  const privateDir = path.join(directory, "private");
  await fs.mkdir(privateDir, { mode: 0o700 });
  const baseline = await baselinePort(path.join(privateDir, "baseline"), {
    request: http,
    download: (url) => http(url, { authenticated: false, binary: true }),
    clock,
  });
  const snapshot = await readSuccessorHosting(http),
    oldBytes = {};
  let total = 0;
  // Reads are bounded; no upload or deployment follows from preparation alone.
  for (const p of Object.keys(snapshot.files).sort()) {
    const b = await http(`https://feedcode.me${p}`, {
      authenticated: false,
      binary: true,
      maxBytes: 16 * 1024 * 1024,
    });
    assert(Buffer.isBuffer(b), "SUCCESSOR_HOSTING_BODY_REQUIRED");
    total += b.length;
    assert(total <= 128 * 1024 * 1024, "SUCCESSOR_HOSTING_TOTAL_SIZE_LIMIT");
    oldBytes[p] = b;
  }
  const hostingAgain = await readSuccessorHosting(http);
  assert(
    canonical(hostingAgain) === canonical(snapshot),
    "SUCCESSOR_HOSTING_CHANGED_DURING_READ",
  );
  validateManagedHosting(
    oldBytes["/__/firebase/init.json"],
    oldBytes["/__/firebase/init.js"],
  );
  const candidateBytes = {};
  for (const row of manifest.files.filter(
    (f) =>
      f.path.startsWith("hosting/") &&
      f.path !== "hosting/discovery-shell.json",
  ))
    candidateBytes[row.path.slice("hosting".length)] = await fs.readFile(
      path.join(candidateRoot, row.path),
    );
  for (const p of MANAGED_HOSTING_PATHS)
    candidateBytes[`/${p}`] = oldBytes[`/${p}`];
  const composition = composeSuccessorHosting(
    snapshot,
    oldBytes,
    candidateBytes,
  );
  const objectsDir = path.join(privateDir, "objects"),
    rawDir = path.join(privateDir, "raw");
  await fs.mkdir(objectsDir, { mode: 0o700 });
  await fs.mkdir(rawDir, { mode: 0o700 });
  for (const [h, b] of Object.entries(composition.objects))
    await fs.writeFile(path.join(objectsDir, h), b, {
      flag: "wx",
      mode: 0o600,
    });
  for (const row of composition.retention.files) {
    const p = row.path.slice("hosting".length),
      file = path.join(rawDir, row.sha256);
    try {
      await fs.writeFile(file, composition.raw[p], { flag: "wx", mode: 0o600 });
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      assert(
        sha256(await fs.readFile(file)) === row.sha256,
        "SUCCESSOR_PREPARED_ASSET_COLLISION",
      );
    }
  }
  const sourceRoot = path.join(candidateRoot, "functions"),
    members = await inventory(sourceRoot),
    sourceHash = digest(members.sort((a, b) => (a.path < b.path ? -1 : 1)));
  const sourceZip = path.join(privateDir, "candidate-functions.zip");
  await execute(
    "python3",
    [
      "-c",
      "import pathlib,sys,zipfile; root=pathlib.Path(sys.argv[1]); out=zipfile.ZipFile(sys.argv[2],'x',compression=zipfile.ZIP_DEFLATED,compresslevel=9); files=sorted(p for p in root.rglob('*') if p.is_file()); [(out.writestr(zipfile.ZipInfo(p.relative_to(root).as_posix(),date_time=(1980,1,1,0,0,0)),p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)) for p in files]; out.close()",
      sourceRoot,
      sourceZip,
    ],
    { timeout: 60000, maxBuffer: 65536 },
  );
  await fs.chmod(sourceZip, 0o600);
  const zipBytes = await fs.readFile(sourceZip);
  assert(
    zipBytes.length > 0 && zipBytes.length <= 32 * 1024 * 1024,
    "SUCCESSOR_FUNCTION_ZIP_SIZE_INVALID",
  );
  const prior = baseline.functions.find(
      (f) => f.id === "publicDiscovery" && f.region === "us-central1",
    ),
    priorVersion = baseline.versions.find((f) => f.id === "publicDiscovery");
  assert(
    prior && priorVersion?.platform === "gcfv2",
    "SUCCESSOR_GEN2_DISCOVERY_BASELINE_REQUIRED",
  );
  const rollbackSource = {
    source: priorVersion.source,
    archiveHash: priorVersion.archiveHash,
    sourceHash: prior.sourceHash,
  };
  await verifySuccessorRollbackSource(rollbackSource, prior.sourceHash, http);
  const candidate = structuredClone(baseline.functions);
  candidate.find((f) => f.id === "publicDiscovery").sourceHash = sourceHash;
  const partition = publicDiscoveryPartition(baseline.functions, candidate, [
    "publicDiscovery",
  ]);
  const plan = planSuccessorMutationCheckpoints(composition, {
    groupUploads: true,
    rollbackRequests: 2,
  });
  assert(
    plan.status === "WITHIN_CAP",
    "SUCCESSOR_CHECKPOINT_CAPACITY_EXCEEDED",
  );
  const admission = {
    ...existing,
    rollbackSource,
    hostingBaselineHash: digest(snapshot),
    checkpointPlan: plan,
  };
  const issued = clock(),
    intent = {
      schemaVersion: 1,
      project: "satsuniccode",
      kind: "reviewed-successor-intent-v1",
      scope: "hosting-publicDiscovery-only",
      targets: ["hosting", "functions:publicDiscovery"],
      admissionHash: digest(admission),
      baselineHash: digest(baseline.functions),
      partitionHash: digest(partition),
      retentionHash: digest(composition.retention),
      authorityHash: digest(authority),
      payloadHash: manifest.payloadHash,
      revision: context.revision,
      executionRunId: Number(context.runId),
      executionRunAttempt: Number(context.runAttempt),
      previousHosting: snapshot.name,
      issuedAt: new Date(issued).toISOString(),
      expiresAt: new Date(issued + 3600000).toISOString(),
    };
  const prepared = {
    schemaVersion: 1,
    manifest,
    baseline,
    candidate,
    composition: {
      snapshot,
      retention: composition.retention,
      files: composition.files,
      objectHashes: Object.keys(composition.objects).sort(),
    },
    sourceHash,
    sourceZipHash: sha256(zipBytes),
    authority,
    admission,
    intent,
    plan,
  };
  await save(path.join(directory, "prepared.json"), prepared);
  return prepared;
}
