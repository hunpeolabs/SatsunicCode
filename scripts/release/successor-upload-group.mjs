// Bounded staging-only exception to one-request WAL. Never publishes a version.
import { assert, canonical, sha256 } from "./core.mjs";
import { readSuccessorHostingFiles } from "./successor-mutations.mjs";
const HOST = "https://firebasehosting.googleapis.com/v1beta1/",
  digest = (v) => sha256(canonical(v)),
  same = (a, b) => canonical(a) === canonical(b),
  hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const version = (v) =>
  typeof v === "string" && /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(v);
export function validateUploadGroup(group, intent) {
  assert(
    group &&
      same(
        Object.keys(group).sort(),
        [
          "schemaVersion",
          "kind",
          "version",
          "previousHosting",
          "configHash",
          "populateHash",
          "files",
          "uploads",
          "maxRequests",
          "maxBytes",
          "concurrency",
          "intentHash",
          "sourceHash",
          "payloadHash",
        ].sort(),
      ),
    "SUCCESSOR_UPLOAD_GROUP_FIELDS_INVALID",
  );
  assert(
    group.schemaVersion === 1 &&
      group.kind === "feedcode-hosting-staged-upload-group-v1" &&
      version(group.version) &&
      group.version !== intent.previousHosting &&
      group.previousHosting === intent.previousHosting &&
      group.intentHash === digest(intent) &&
      group.payloadHash === intent.payloadHash &&
      hash(group.sourceHash) &&
      hash(group.configHash) &&
      hash(group.populateHash) &&
      group.concurrency === 1 &&
      Array.isArray(group.files) &&
      group.files.length > 0 &&
      group.files.length <= 10000 &&
      Array.isArray(group.uploads) &&
      group.uploads.length > 0 &&
      group.uploads.length <= 10000,
    "SUCCESSOR_UPLOAD_GROUP_BINDING_INVALID",
  );
  for (const f of group.files)
    assert(
      f &&
        same(Object.keys(f).sort(), ["hash", "path"]) &&
        typeof f.path === "string" &&
        /^\/[A-Za-z0-9_./-]+$/.test(f.path) &&
        !f.path
          .slice(1)
          .split("/")
          .some((p) => !p || p.startsWith(".")) &&
        hash(f.hash),
      "SUCCESSOR_UPLOAD_GROUP_FILE_INVALID",
    );
  assert(
    new Set(group.files.map((f) => f.path)).size === group.files.length &&
      same(
        [...group.files].sort((a, b) => (a.path < b.path ? -1 : 1)),
        group.files,
      ),
    "SUCCESSOR_UPLOAD_GROUP_FILES_UNSORTED",
  );
  for (const u of group.uploads)
    assert(
      u &&
        same(Object.keys(u).sort(), ["sha256", "size"]) &&
        hash(u.sha256) &&
        Number.isSafeInteger(u.size) &&
        u.size > 0 &&
        u.size <= 16 * 1024 * 1024 &&
        group.files.some((f) => f.hash === u.sha256),
      "SUCCESSOR_UPLOAD_GROUP_OBJECT_INVALID",
    );
  assert(
    new Set(group.uploads.map((u) => u.sha256)).size === group.uploads.length &&
      same(
        [...group.uploads].sort((a, b) => (a.sha256 < b.sha256 ? -1 : 1)),
        group.uploads,
      ) &&
      group.maxRequests === group.uploads.length &&
      group.maxBytes === group.uploads.reduce((n, u) => n + u.size, 0) &&
      group.maxBytes <= 128 * 1024 * 1024,
    "SUCCESSOR_UPLOAD_GROUP_LIMIT_INVALID",
  );
  return group;
}
export async function inspectUploadGroup(group, intent, http) {
  validateUploadGroup(group, intent);
  const release = () => http(`${HOST}sites/satsuniccode/releases?pageSize=1`),
    read = () => http(HOST + group.version);
  const before = await read(),
    live = await release();
  assert(
    before.name === group.version &&
      before.status === "CREATED" &&
      digest(before.config) === group.configHash &&
      live.releases?.[0]?.version?.name === group.previousHosting,
    "SUCCESSOR_UPLOAD_GROUP_STAGE_DRIFT",
  );
  const active = await readSuccessorHostingFiles(http, group.version, "ACTIVE"),
    pending = await readSuccessorHostingFiles(http, group.version, "EXPECTED");
  assert(
    !Object.keys(active).some((p) => Object.hasOwn(pending, p)) &&
      same(
        { ...active, ...pending },
        Object.fromEntries(group.files.map((f) => [f.path, f.hash])),
      ),
    "SUCCESSOR_UPLOAD_GROUP_INVENTORY_DRIFT",
  );
  const after = await read(),
    latest = await release();
  assert(
    same(before, after) &&
      latest.releases?.[0]?.version?.name === group.previousHosting,
    "SUCCESSOR_UPLOAD_GROUP_STAGE_DRIFT",
  );
  return {
    version: group.version,
    configHash: group.configHash,
    filesHash: digest(group.files),
    active,
    pending,
    state: Object.keys(pending).length
      ? "INCOMPLETE_READONLY"
      : "ALL_ACTIVE_READONLY",
    mutation: "NOT_RUN",
  };
}
export async function executeUploadGroup(group, intent, objects, http, guard) {
  validateUploadGroup(group, intent);
  assert(
    same(
      Object.keys(objects).sort(),
      group.uploads.map((u) => u.sha256),
    ),
    "SUCCESSOR_UPLOAD_GROUP_OBJECT_SET_INVALID",
  );
  const bytes = new Map(
    group.uploads.map((u) => {
      const b = objects[u.sha256];
      assert(
        Buffer.isBuffer(b) && b.length === u.size && sha256(b) === u.sha256,
        "SUCCESSOR_UPLOAD_GROUP_BYTES_DRIFT",
      );
      return [u.sha256, Buffer.from(b)];
    }),
  );
  await guard();
  const initial = await inspectUploadGroup(group, intent, http);
  assert(
    same(
      [...new Set(Object.values(initial.pending))].sort(),
      group.uploads.map((u) => u.sha256),
    ),
    "SUCCESSOR_UPLOAD_GROUP_REQUIRED_SET_DRIFT",
  );
  // Sequential exactly once, first uncertainty rejects the entire group. No
  // retry/finalize/release path exists here, including read-only reconciliation.
  try {
    for (const [h, b] of bytes) {
      await guard();
      await http(
        `https://upload-firebasehosting.googleapis.com/upload/${group.version}/files/${h}`,
        {
          method: "POST",
          body: b,
          authenticated: true,
          contentType: "application/octet-stream",
        },
      );
    }
    const result = await inspectUploadGroup(group, intent, http);
    assert(
      result.state === "ALL_ACTIVE_READONLY",
      "SUCCESSOR_UPLOAD_GROUP_PENDING",
    );
    return {
      ...result,
      state: "GROUP_READBACK_COMPLETE_PENDING_CHECKPOINT",
      groupHash: digest(group),
      operationId: null,
    };
  } catch {
    throw Error("SUCCESSOR_UPLOAD_GROUP_MAY_HAVE_EXECUTED");
  }
}
