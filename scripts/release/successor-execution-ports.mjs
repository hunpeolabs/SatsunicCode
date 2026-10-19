// Concrete ports for the split WAL engine. This module never calls a write API:
// request descriptors are dispatched exclusively by confirmed checkpoints.
import fs from "node:fs/promises";
import path from "node:path";
import {
  assert,
  canonical,
  sha256,
  verifyCandidate,
  inventory,
} from "./core.mjs";
import { publicDiscoveryPartition } from "./successor-contract.mjs";
import { acquireSuccessorBaseline } from "./successor-provider.mjs";
import {
  appendSuccessorJournal,
  readSuccessorJournal,
} from "./successor-lifecycle.mjs";
import {
  readSuccessorHosting,
  readSuccessorHostingFiles,
  composeSuccessorHosting,
  planSuccessorMutationCheckpoints,
  verifySuccessorPublicAssets,
  verifySuccessorSourceArchive,
  verifySuccessorRollbackSource,
  prepareSuccessorRollbackRequests,
} from "./successor-mutations.mjs";
import {
  validateUploadGroup,
  inspectUploadGroup,
} from "./successor-upload-group.mjs";
import { waitFor } from "./provider.mjs";
const digest = (v) => sha256(canonical(v)),
  same = (a, b) => canonical(a) === canonical(b);
const HOST = "https://firebasehosting.googleapis.com/v1beta1/",
  SITE = "sites/satsuniccode",
  CF = "https://cloudfunctions.googleapis.com/v2/",
  ROOT = "projects/satsuniccode/locations/us-central1",
  FN = `${ROOT}/functions/publicDiscovery`;
const version = (v) =>
  typeof v === "string" && /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(v);
const operation = (v) =>
  typeof v === "string" &&
  new RegExp(`^${ROOT}/operations/[A-Za-z0-9_-]+$`).test(v);
const request = (
  url,
  method,
  body,
  authenticated = true,
  contentType = "application/json",
) => ({ url, method, body, authenticated, contentType });
export function validateSuccessorUpload(response) {
  const s = response?.storageSource,
    u = new URL(response?.uploadUrl);
  assert(
    s &&
      typeof s.bucket === "string" &&
      /^[a-z0-9][a-z0-9._-]{1,220}$/.test(s.bucket) &&
      typeof s.object === "string" &&
      s.object.length <= 1024 &&
      !s.object.split("/").some((p) => !p || p === "." || p === "..") &&
      u.protocol === "https:" &&
      u.hostname === "storage.googleapis.com" &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      decodeURIComponent(u.pathname) === `/${s.bucket}/${s.object}`,
    "SUCCESSOR_FUNCTION_UPLOAD_SOURCE_INVALID",
  );
  return { bucket: s.bucket, object: s.object };
}
export async function loadSuccessorComposition(directory, prepared) {
  const stored = prepared.composition,
    raw = {};
  for (const row of stored.retention.files) {
    assert(
      /^[a-f0-9]{64}$/.test(row.sha256),
      "SUCCESSOR_PREPARED_ASSET_HASH_INVALID",
    );
    const b = await fs.readFile(
      path.join(directory, "private/raw", row.sha256),
    );
    assert(sha256(b) === row.sha256, "SUCCESSOR_PREPARED_ASSET_DRIFT");
    raw[row.path.slice("hosting".length)] = b;
  }
  const old = Object.fromEntries(
      Object.keys(stored.snapshot.files).map((p) => [p, raw[p]]),
    ),
    next = Object.fromEntries(
      stored.retention.candidate.map((r) => [
        r.path.slice("hosting".length),
        raw[r.path.slice("hosting".length)],
      ]),
    );
  const rebuilt = composeSuccessorHosting(stored.snapshot, old, next);
  assert(
    same(rebuilt.retention, stored.retention) &&
      same(rebuilt.files, stored.files) &&
      same(Object.keys(rebuilt.objects).sort(), stored.objectHashes),
    "SUCCESSOR_PREPARED_COMPOSITION_DRIFT",
  );
  for (const h of stored.objectHashes)
    assert(
      sha256(await fs.readFile(path.join(directory, "private/objects", h))) ===
        h,
      "SUCCESSOR_PREPARED_OBJECT_DRIFT",
    );
  return rebuilt;
}
export async function successorExecutionPorts({
  directory,
  prepared,
  bindings,
  reader,
  http,
  env = process.env,
  clock = Date.now,
  baselinePort = acquireSuccessorBaseline,
  verify = verifyCandidate,
  poll = waitFor,
}) {
  let comp = await loadSuccessorComposition(directory, prepared);
  const journalDirectory = path.join(directory, "private/journal"),
    intentHash = digest(bindings.intent);
  const append = (event) =>
    appendSuccessorJournal(journalDirectory, { ...event, intentHash });
  const step = (s, index, mode = "forward") => {
    const row = s.locals.steps?.[`${mode}:${index}`];
    assert(
      row && row.verifiedOrdinal < s.snapshot.records.length,
      "SUCCESSOR_SEALED_STEP_REQUIRED",
    );
    const returned = s.snapshot.records[row.returnedOrdinal],
      verified = s.snapshot.records[row.verifiedOrdinal];
    assert(
      returned?.responseHash === digest(row.response) &&
        verified?.responseHash === digest(row.evidence) &&
        ["VERIFIED", "GROUP_VERIFIED"].includes(verified.state),
      "SUCCESSOR_SEALED_STEP_DRIFT",
    );
    return row;
  };
  const hostName = (s) => {
    const name = step(s, 0).response.name;
    assert(
      version(name) && name !== prepared.intent.previousHosting,
      "SUCCESSOR_HOSTING_NEW_VERSION_INVALID",
    );
    return name;
  };
  async function functionsAt(expected) {
    const temporary = await fs.mkdtemp(
      path.join(directory, "private/readback-"),
    );
    try {
      const observed = await baselinePort(path.join(temporary, "baseline"), {
        request: http,
        download: (url) => http(url, { authenticated: false, binary: true }),
        clock,
      });
      assert(
        same(observed.functions, expected),
        "SUCCESSOR_FUNCTION_PARTITION_DRIFT",
      );
      return digest(observed.functions);
    } finally {
      await fs.rm(temporary, { recursive: true, force: true });
    }
  }
  async function live(name, files) {
    const current = await readSuccessorHosting(http);
    assert(
      current.name === name &&
        same(current.config, comp.snapshot.config) &&
        same(current.files, files),
      "SUCCESSOR_HOSTING_DRIFT",
    );
    return current;
  }
  async function staged(s, status, { complete = false, initial = false } = {}) {
    const name = hostName(s),
      before = await http(HOST + name);
    assert(
      before.name === name &&
        before.status === status &&
        same(before.config, comp.snapshot.config),
      "SUCCESSOR_STAGED_VERSION_DRIFT",
    );
    const active = await readSuccessorHostingFiles(http, name, "ACTIVE"),
      pending = await readSuccessorHostingFiles(http, name, "EXPECTED");
    // Firebase creates its reserved init files with each version. Before populate,
    // accept only those exact baseline paths/hashes, already ACTIVE; no app files.
    const initialFiles = Object.fromEntries(
      ["/__/firebase/init.js", "/__/firebase/init.json"]
        .filter((p) => Object.hasOwn(comp.snapshot.files, p))
        .map((p) => [p, comp.snapshot.files[p]]),
    );
    assert(
      !Object.keys(active).some((p) => Object.hasOwn(pending, p)) &&
        same({ ...active, ...pending }, initial ? initialFiles : comp.files) &&
        (!(complete || initial) || Object.keys(pending).length === 0),
      "SUCCESSOR_STAGED_FILES_DRIFT",
    );
    assert(
      same(before, await http(HOST + name)),
      "SUCCESSOR_STAGED_VERSION_DRIFT",
    );
    await live(comp.snapshot.name, comp.snapshot.files);
    return { name, configHash: digest(before.config), active, pending };
  }
  async function rollbackPlan() {
    return prepareSuccessorRollbackRequests({
      ...bindings,
      admission: prepared.admission,
      baseline: prepared.baseline.functions,
      hostingSnapshot: comp.snapshot,
      http,
      now: clock(),
    });
  }
  async function uploadedSource(source) {
    await verifySuccessorRollbackSource(
      {
        source,
        archiveHash: prepared.sourceZipHash,
        sourceHash: prepared.sourceHash,
      },
      prepared.sourceHash,
      http,
    );
    return source;
  }
  async function sourceReceipt(s) {
    const src = validateSuccessorUpload(step(s, 5).response),
      base = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(src.bucket)}/o/${encodeURIComponent(src.object)}`;
    const m = await http(base);
    assert(
      typeof m.generation === "string" && /^[1-9]\d*$/.test(m.generation),
      "SUCCESSOR_FUNCTION_SOURCE_GENERATION_REQUIRED",
    );
    return uploadedSource({ ...src, generation: m.generation });
  }
  async function waitOperation(name) {
    assert(operation(name), "SUCCESSOR_FUNCTION_OPERATION_INVALID");
    const result = await poll(
      async () => {
        const value = await http(CF + name);
        assert(value.name === name, "SUCCESSOR_FUNCTION_OPERATION_MISMATCH");
        return value;
      },
      (v) => v.done === true,
    );
    assert(
      result.done === true && !result.error,
      "SUCCESSOR_FUNCTION_OPERATION_FAILED",
    );
    return { operationId: name, state: "SUCCEEDED" };
  }
  async function priorServer() {
    // The exact source archive is reverified before using its shell template.
    const prior = prepared.baseline.versions.find(
      (f) => f.id === "publicDiscovery",
    );
    const archive = await fs.readFile(
      path.join(directory, "private/baseline", `${prior.sourceKey}.zip`),
    );
    assert(
      sha256(archive) === prior.archiveHash,
      "SUCCESSOR_ROLLBACK_ARCHIVE_DRIFT",
    );
    await verifySuccessorSourceArchive(
      archive,
      prepared.admission.rollbackSource.sourceHash,
    );
    assert(
      digest(
        (
          await inventory(
            path.join(directory, "private/baseline", prior.sourceKey),
          )
        ).sort((a, b) => (a.path < b.path ? -1 : 1)),
      ) === prepared.admission.rollbackSource.sourceHash,
      "SUCCESSOR_ROLLBACK_EXTRACTED_SOURCE_DRIFT",
    );
    const shell = JSON.parse(
      await fs.readFile(
        path.join(
          directory,
          "private/baseline",
          prior.sourceKey,
          "discovery-shell.json",
        ),
        "utf8",
      ),
    );
    assert(
      shell.version === 1 &&
        typeof shell.template === "string" &&
        sha256(shell.template) === shell.sha256 &&
        shell.template.includes("<!--discovery-root-->") &&
        shell.template.includes("<!--discovery-head-->"),
      "SUCCESSOR_ROLLBACK_SHELL_INVALID",
    );
    const expected = [
      ...shell.template.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g),
    ]
      .map((m) => m[1])
      .sort();
    assert(
      expected.some((p) => p.endsWith(".js")) &&
        expected.some((p) => p.endsWith(".css")) &&
        expected.every((p) => Object.hasOwn(comp.snapshot.files, p)),
      "SUCCESSOR_ROLLBACK_SHELL_ASSETS_INVALID",
    );
    for (const lang of ["en", "vi"]) {
      const html = (
        await http(`https://feedcode.me/?lang=${lang}`, {
          authenticated: false,
          binary: true,
          maxBytes: 2 * 1024 * 1024,
        })
      ).toString("utf8");
      assert(
        same(
          [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)]
            .map((m) => m[1])
            .sort(),
          expected,
        ),
        "SUCCESSOR_ROLLBACK_PUBLIC_SHELL_DRIFT",
      );
    }
    await verifySuccessorPublicAssets(
      {
        raw: Object.fromEntries(
          Object.keys(comp.snapshot.files).map((p) => [p, comp.raw[p]]),
        ),
      },
      http,
    );
    return { shellHash: shell.sha256, assetsHash: digest(expected) };
  }
  async function verifyPrepared(s) {
    comp = await loadSuccessorComposition(directory, prepared);
    const prior = prepared.baseline.versions.find(
        (f) => f.id === "publicDiscovery",
      ),
      rollback = prepared.admission.rollbackSource;
    assert(
      prior &&
        prior.sourceKey === digest(rollback.source) &&
        same(prior.source, rollback.source) &&
        prior.archiveHash === rollback.archiveHash,
      "SUCCESSOR_RETAINED_SOURCE_BINDING_INVALID",
    );
    const manifest = await verify(
        path.join(directory, "admission/candidate"),
        bindings.intent.revision,
      ),
      partition = publicDiscoveryPartition(
        prepared.baseline.functions,
        prepared.candidate,
        ["publicDiscovery"],
      );
    const plan = planSuccessorMutationCheckpoints(comp, {
      groupUploads: true,
      rollbackRequests: 2,
    });
    assert(
      plan.status === "WITHIN_CAP" &&
        same(plan, s.plan) &&
        same(plan, prepared.plan) &&
        same(plan, prepared.admission.checkpointPlan) &&
        digest(manifest) === prepared.admission.candidateManifestHash &&
        digest(prepared.admission) === bindings.intent.admissionHash &&
        digest(prepared.baseline.functions) === bindings.intent.baselineHash &&
        digest(partition) === bindings.intent.partitionHash &&
        digest(comp.retention) === bindings.intent.retentionHash &&
        digest(prepared.authority) === bindings.intent.authorityHash &&
        digest(comp.snapshot) === prepared.admission.hostingBaselineHash &&
        prepared.sourceHash ===
          prepared.candidate.find((f) => f.id === "publicDiscovery")
            ?.sourceHash &&
        manifest.payloadHash === bindings.intent.payloadHash,
      "SUCCESSOR_PREPARED_BINDING_INVALID",
    );
    const zip = await fs.readFile(
      path.join(directory, "private/candidate-functions.zip"),
    );
    assert(
      sha256(zip) === prepared.sourceZipHash,
      "SUCCESSOR_PREPARED_SOURCE_DRIFT",
    );
    await verifySuccessorSourceArchive(zip, prepared.sourceHash);
    // Each dependency is checked against its previously confirmed transport record.
    for (let i = 0; i < s.index; i++)
      if (!(s.mode === "forward" && i === 2 && s.locals.emptyUpload === true))
        step(s, i, s.mode);
    if (s.mode === "forward" && s.index === 0 && s.phase === "IDLE") {
      assert(
        !s.snapshot && !Object.keys(s.locals.steps ?? {}).length,
        "SUCCESSOR_ENGINE_FORWARD_ALREADY_STARTED",
      );
      await rollbackPlan();
    }
  }
  async function nextOperation(s) {
    const phase =
      s.mode === "forward"
        ? "forward"
        : s.index === 0
          ? "rollback-discovery"
          : "rollback-hosting";
    if (s.mode === "rollback") {
      if (s.index === 2) return null;
      const planned = (await rollbackPlan()).requests[s.index];
      return { ...planned, selector: s.index === 0 ? FN : comp.snapshot.name };
    }
    const desc = (target, selector, req) => ({
      phase,
      target,
      selector,
      request: req,
    });
    switch (s.index) {
      case 0:
        return desc(
          "hosting",
          null,
          request(`${HOST}${SITE}/versions`, "POST", {
            config: comp.snapshot.config,
          }),
        );
      case 1:
        return desc(
          "hosting",
          hostName(s),
          request(`${HOST}${hostName(s)}:populateFiles`, "POST", {
            files: comp.files,
          }),
        );
      case 2: {
        const response = step(s, 1).response,
          hashes = response.uploadRequiredHashes ?? [];
        if (hashes.length === 0) {
          await staged(s, "CREATED", { complete: true });
          s.locals.emptyUpload = true;
          return { skip: "EMPTY_HOSTING_UPLOAD_SET" };
        }
        const uploads = hashes
          .map((h) => ({ sha256: h, size: comp.objects[h].length }))
          .sort((a, b) => (a.sha256 < b.sha256 ? -1 : 1));
        const group = {
          schemaVersion: 1,
          kind: "feedcode-hosting-staged-upload-group-v1",
          version: hostName(s),
          previousHosting: comp.snapshot.name,
          configHash: digest(comp.snapshot.config),
          populateHash: digest(response),
          files: Object.entries(comp.files)
            .map(([p, h]) => ({ path: p, hash: h }))
            .sort((a, b) => (a.path < b.path ? -1 : 1)),
          uploads,
          maxRequests: uploads.length,
          maxBytes: uploads.reduce((n, u) => n + u.size, 0),
          concurrency: 1,
          intentHash,
          sourceHash: prepared.sourceHash,
          payloadHash: bindings.intent.payloadHash,
        };
        validateUploadGroup(group, bindings.intent);
        return { phase, target: "hosting", selector: hostName(s), group };
      }
      case 3:
        return desc(
          "hosting",
          hostName(s),
          request(`${HOST}${hostName(s)}?updateMask=status`, "PATCH", {
            status: "FINALIZED",
          }),
        );
      case 4:
        return desc(
          "hosting",
          hostName(s),
          request(
            `${HOST}${SITE}/releases?versionName=${encodeURIComponent(hostName(s))}`,
            "POST",
            {},
          ),
        );
      case 5:
        return desc(
          "functions:publicDiscovery",
          FN,
          request(`${CF}${ROOT}/functions:generateUploadUrl`, "POST", {}),
        );
      case 6: {
        const upload = step(s, 5).response;
        validateSuccessorUpload(upload);
        return {
          ...desc(
            "functions:publicDiscovery",
            FN,
            request(upload.uploadUrl, "PUT", null, false, "application/zip"),
          ),
          bodyFile: "candidate-functions.zip",
        };
      }
      case 7:
        return desc(
          "functions:publicDiscovery",
          FN,
          request(`${CF}${FN}?updateMask=buildConfig.source`, "PATCH", {
            name: FN,
            buildConfig: {
              source: { storageSource: step(s, 6).evidence.source },
            },
          }),
        );
      case 8:
        return null;
      default:
        throw Error("SUCCESSOR_ENGINE_STEP_INVALID");
    }
  }
  async function verifyBeforeDispatch(s) {
    // Reconstruct the exact operation from source and sealed earlier responses.
    await verifyPrepared(s);
    const derived = await nextOperation(s),
      actual = { ...s.operation };
    delete actual.requestHash;
    assert(same(actual, derived), "SUCCESSOR_ENGINE_OPERATION_DRIFT");
    if (s.mode === "rollback") {
      await live(hostName(s), comp.files);
      await functionsAt(
        s.index === 0 ? prepared.candidate : prepared.baseline.functions,
      );
      if (s.index === 1) await priorServer();
      return;
    }
    if (s.index <= 4) await live(comp.snapshot.name, comp.snapshot.files);
    else await live(hostName(s), comp.files);
    if ([0, 4, 7].includes(s.index))
      await functionsAt(prepared.baseline.functions);
    if (s.index === 0) await rollbackPlan();
    if (s.index === 0)
      await verifySuccessorPublicAssets(
        {
          raw: Object.fromEntries(
            Object.keys(comp.snapshot.files).map((p) => [p, comp.raw[p]]),
          ),
        },
        http,
      );
    if (s.index === 1) await staged(s, "CREATED", { initial: true });
    if (s.index === 2) {
      const inspection = await inspectUploadGroup(
        s.operation.group,
        bindings.intent,
        http,
      );
      assert(
        same(
          [...new Set(Object.values(inspection.pending))].sort(),
          s.operation.group.uploads.map((u) => u.sha256),
        ),
        "SUCCESSOR_UPLOAD_REQUIRED_SET_DRIFT",
      );
    }
    if (s.index === 3) await staged(s, "CREATED", { complete: true });
    if (s.index === 4) await staged(s, "FINALIZED", { complete: true });
    if (s.index === 7) {
      await uploadedSource(step(s, 6).evidence.source);
      await rollbackPlan();
    }
  }
  async function recordResponse(s, response) {
    if (s.mode === "forward" && s.index === 4)
      await append({
        state: "DEPLOYING",
        target: "hosting",
        phase: "forward",
        operationId: hostName(s),
      });
    if (
      (s.mode === "forward" && s.index === 7) ||
      (s.mode === "rollback" && s.index === 0)
    ) {
      assert(operation(response.name), "SUCCESSOR_FUNCTION_OPERATION_INVALID");
      await append({
        state: s.mode === "forward" ? "DEPLOYING" : "ROLLBACK_INTENT",
        target: "functions:publicDiscovery",
        phase: s.mode === "forward" ? "forward" : "rollback-discovery",
        operationId: response.name,
      });
    }
    if (s.mode === "rollback" && s.index === 1)
      await append({
        state: "ROLLBACK_INTENT",
        target: "hosting",
        phase: "rollback-hosting",
        operationId: comp.snapshot.name,
      });
    s.locals.pending = { response, returnedOrdinal: s.snapshot.records.length };
  }
  async function verifyReturned(s) {
    let evidence;
    if (s.mode === "rollback") {
      if (s.index === 0) {
        await waitOperation(s.response.name);
        await functionsAt(prepared.baseline.functions);
        await live(hostName(s), comp.files);
        evidence = await priorServer();
        await append({ state: "ROLLBACK_SERVER_VERIFIED" });
      } else {
        await live(comp.snapshot.name, comp.snapshot.files);
        await functionsAt(prepared.baseline.functions);
        evidence = await priorServer();
        await append({ state: "ROLLED_BACK" });
      }
    } else
      switch (s.index) {
        case 0: {
          assert(
            version(s.response.name) && s.response.name !== comp.snapshot.name,
            "SUCCESSOR_HOSTING_NEW_VERSION_INVALID",
          );
          const v = await http(HOST + s.response.name);
          assert(
            v.name === s.response.name &&
              v.status === "CREATED" &&
              same(v.config, comp.snapshot.config),
            "SUCCESSOR_HOSTING_CREATE_READBACK_INVALID",
          );
          await live(comp.snapshot.name, comp.snapshot.files);
          evidence = { name: v.name, configHash: digest(v.config) };
          break;
        }
        case 1: {
          const required = s.response.uploadRequiredHashes ?? [];
          assert(
            Array.isArray(required) &&
              new Set(required).size === required.length &&
              required.every(
                (h) =>
                  Object.hasOwn(comp.objects, h) &&
                  Object.values(comp.files).includes(h),
              ) &&
              (!required.length ||
                s.response.uploadUrl ===
                  `https://upload-firebasehosting.googleapis.com/upload/${hostName(s)}/files`),
            "SUCCESSOR_HOSTING_UNKNOWN_UPLOAD_REQUIRED",
          );
          const inventory = await staged(s, "CREATED");
          assert(
            same(
              [...new Set(Object.values(inventory.pending))].sort(),
              [...required].sort(),
            ),
            "SUCCESSOR_POPULATE_REQUIRED_SET_DRIFT",
          );
          evidence = { ...inventory, populateHash: digest(s.response) };
          break;
        }
        case 3:
          evidence = await staged(s, "FINALIZED", { complete: true });
          break;
        case 4:
          await live(hostName(s), comp.files);
          await verifySuccessorPublicAssets(comp, http);
          await functionsAt(prepared.baseline.functions);
          await append({
            state: "STEP_VERIFIED",
            target: "hosting",
            phase: "forward",
            operationId: hostName(s),
          });
          evidence = { hosting: hostName(s), filesHash: digest(comp.files) };
          break;
        case 5:
          evidence = {
            source: validateSuccessorUpload(s.response),
            uploadHash: digest(s.response),
          };
          break;
        case 6:
          evidence = {
            source: await sourceReceipt(s),
            sourceHash: prepared.sourceHash,
            archiveHash: prepared.sourceZipHash,
          };
          break;
        case 7:
          evidence = await waitOperation(s.response.name);
          await functionsAt(prepared.candidate);
          await live(hostName(s), comp.files);
          await verifySuccessorPublicAssets(comp, http);
          await append({
            state: "STEP_VERIFIED",
            target: "functions:publicDiscovery",
            phase: "forward",
            operationId: s.response.name,
          });
          await append({ state: "DEPLOYED_PENDING_ACCEPTANCE" });
          break;
        default:
          throw Error("SUCCESSOR_ENGINE_VERIFY_STEP_INVALID");
      }
    s.locals.pending.evidence = evidence;
    s.locals.pending.verifiedOrdinal = s.snapshot.records.length;
    return evidence;
  }
  return {
    reader,
    http,
    env,
    clock,
    claimDirectory: path.join(directory, "private/claims"),
    verifyPrepared,
    nextOperation,
    verifyBeforeDispatch,
    recordResponse,
    verifyReturned,
    logicalJournal: () => readSuccessorJournal(journalDirectory),
    async beforeArm(s) {
      if (s.mode === "forward" && [0, 5].includes(s.index))
        await append({
          state: "DEPLOYING",
          target: s.index === 0 ? "hosting" : "functions:publicDiscovery",
          phase: "forward",
        });
      if (s.mode === "rollback")
        await append({
          state: "ROLLBACK_INTENT",
          target: s.index === 0 ? "functions:publicDiscovery" : "hosting",
          phase: s.index === 0 ? "rollback-discovery" : "rollback-hosting",
        });
    },
    async materializeRequest(s) {
      const req = structuredClone(s.operation.request);
      if (s.operation.bodyFile) {
        assert(
          s.operation.bodyFile === "candidate-functions.zip",
          "SUCCESSOR_ENGINE_BODY_FILE_DENIED",
        );
        req.body = await fs.readFile(
          path.join(directory, "private/candidate-functions.zip"),
        );
        assert(
          sha256(req.body) === prepared.sourceZipHash,
          "SUCCESSOR_PREPARED_SOURCE_DRIFT",
        );
      }
      return req;
    },
    async groupObjects(s) {
      return Object.fromEntries(
        s.operation.group.uploads.map((u) => [
          u.sha256,
          comp.objects[u.sha256],
        ]),
      );
    },
    async responseReferences(s, r) {
      if (s.operation.group) return { operationId: null, resourceId: null };
      if (
        (s.mode === "forward" && s.index === 7) ||
        (s.mode === "rollback" && s.index === 0)
      ) {
        assert(operation(r.name), "SUCCESSOR_FUNCTION_OPERATION_INVALID");
        return { operationId: r.name, resourceId: FN };
      }
      return {
        operationId: null,
        resourceId:
          s.mode === "forward" && s.index === 0 ? r.name : s.operation.selector,
      };
    },
    async afterSeal(s) {
      const pending = s.locals.pending;
      assert(
        pending &&
          digest(pending.response) ===
            s.snapshot.records[pending.returnedOrdinal].responseHash,
        "SUCCESSOR_ENGINE_PENDING_DRIFT",
      );
      if (s.operation.group) {
        pending.evidence = pending.response;
        pending.verifiedOrdinal = pending.returnedOrdinal;
      }
      assert(
        digest(pending.evidence) ===
          s.snapshot.records[pending.verifiedOrdinal].responseHash,
        "SUCCESSOR_ENGINE_PENDING_DRIFT",
      );
      s.locals.steps ??= {};
      const key = `${s.mode}:${s.index}`;
      assert(!s.locals.steps[key], "SUCCESSOR_ENGINE_STEP_REUSED");
      s.locals.steps[key] = pending;
      delete s.locals.pending;
    },
    async verifyRollbackReady(s) {
      await verifyPrepared(s);
      await rollbackPlan();
      await functionsAt(prepared.candidate);
      await live(hostName(s), comp.files);
    },
  };
}
