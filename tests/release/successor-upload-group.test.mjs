import test from "node:test";
import assert from "node:assert/strict";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import {
  validateUploadGroup,
  inspectUploadGroup,
  executeUploadGroup,
} from "../../scripts/release/successor-upload-group.mjs";
import { planSuccessorMutationCheckpoints } from "../../scripts/release/successor-mutations.mjs";
const digest = (v) => sha256(canonical(v)),
  H = "a".repeat(64);
function fixture() {
  const intent = {
    previousHosting: "sites/satsuniccode/versions/old123",
    payloadHash: H,
  };
  const config = { rewrites: [] },
    bytes = [Buffer.from("new-one"), Buffer.from("new-two")],
    objects = Object.fromEntries(bytes.map((b) => [sha256(b), b]));
  const group = {
    schemaVersion: 1,
    kind: "feedcode-hosting-staged-upload-group-v1",
    version: "sites/satsuniccode/versions/new123",
    previousHosting: intent.previousHosting,
    configHash: digest(config),
    populateHash: H,
    intentHash: digest(intent),
    sourceHash: H,
    payloadHash: H,
    concurrency: 1,
    files: [
      { path: "/a.js", hash: sha256(bytes[0]) },
      { path: "/b.js", hash: sha256(bytes[1]) },
      { path: "/robots.txt", hash: H },
    ],
    uploads: Object.entries(objects)
      .map(([sha256, b]) => ({ sha256, size: b.length }))
      .sort((a, b) => (a.sha256 < b.sha256 ? -1 : 1)),
    maxRequests: 2,
    maxBytes: bytes.reduce((n, b) => n + b.length, 0),
  };
  const active = { "/robots.txt": H },
    pending = { "/a.js": sha256(bytes[0]), "/b.js": sha256(bytes[1]) },
    calls = [],
    state = { versionStatus: "CREATED", live: intent.previousHosting, config };
  const http = async (url, options = {}) => {
    calls.push({ url, options });
    const u = new URL(url);
    if (options.method === "POST") {
      const h = u.pathname.split("/").at(-1);
      assert.equal(sha256(options.body), h);
      for (const [p, wanted] of Object.entries(pending))
        if (wanted === h) {
          active[p] = h;
          delete pending[p];
        }
      return {};
    }
    if (u.pathname.endsWith("/releases"))
      return { releases: [{ version: { name: state.live } }] };
    if (u.pathname.endsWith("/files")) {
      const status = u.searchParams.get("status");
      assert.ok(["ACTIVE", "EXPECTED"].includes(status));
      const source = status === "ACTIVE" ? active : pending;
      return {
        files: Object.entries(source).map(([path, hash]) => ({
          path,
          hash,
          status,
        })),
      };
    }
    return {
      name: group.version,
      status: state.versionStatus,
      config: state.config,
    };
  };
  return { intent, group, objects, active, pending, calls, state, http };
}
test("staged upload group dispatches each sealed object once then verifies full ACTIVE inventory", async () => {
  const f = fixture();
  const result = await executeUploadGroup(
    f.group,
    f.intent,
    f.objects,
    f.http,
    async () => {},
  );
  assert.equal(result.state, "GROUP_READBACK_COMPLETE_PENDING_CHECKPOINT");
  assert.equal(result.operationId, null);
  assert.equal(f.calls.filter((c) => c.options.method === "POST").length, 2);
  assert.ok(
    f.calls.every(
      (c) =>
        c.options.method === undefined ||
        c.url.startsWith(
          "https://upload-firebasehosting.googleapis.com/upload/sites/satsuniccode/versions/new123/files/",
        ),
    ),
  );
});
for (const [name, change] of Object.entries({
  liveVersion: (f) => (f.state.live = f.group.version),
  finalized: (f) => (f.state.versionStatus = "FINALIZED"),
  config: (f) => (f.state.config = { changed: true }),
  bytes: (f) => (f.objects[f.group.uploads[0].sha256] = Buffer.from("wrong")),
  injectedHash: (f) => (f.pending["/injected.js"] = H),
  missingPath: (f) => delete f.pending["/a.js"],
  wrongHash: (f) => (f.pending["/a.js"] = H),
  wrongStatus: (f) => {
    const old = f.http;
    f.http = async (u, o) => {
      const r = await old(u, o);
      if (r.files?.length) r.files[0].status = "STATUS_UNSPECIFIED";
      return r;
    };
  },
}))
  test(`group rejects ${name} before writes`, async () => {
    const f = fixture();
    change(f);
    await assert.rejects(
      executeUploadGroup(f.group, f.intent, f.objects, f.http, async () => {}),
    );
    assert.equal(f.calls.filter((c) => c.options.method).length, 0);
  });
test("first uncertainty at either member stops scheduling and read-only recovery never retries", async () => {
  for (const index of [1, 2]) {
    const f = fixture();
    let writes = 0;
    const http = async (u, o) => {
      const r = await f.http(u, o);
      if (o?.method && ++writes === index)
        throw Error("response lost after acceptance");
      return r;
    };
    await assert.rejects(
      executeUploadGroup(f.group, f.intent, f.objects, http, async () => {}),
      /MAY_HAVE_EXECUTED/,
    );
    assert.equal(writes, index);
    const observed = await inspectUploadGroup(f.group, f.intent, f.http);
    assert.equal(observed.mutation, "NOT_RUN");
    assert.equal(f.calls.filter((c) => c.options.method).length, index);
  }
});
test("missing ACTIVE confirmation, changed live release and expired guard block group completion", async () => {
  for (const kind of ["pending", "live", "expiry"]) {
    const f = fixture();
    let guards = 0;
    const http = async (u, o) => {
      if (kind === "pending" && o?.method) {
        f.calls.push({ url: u, options: o });
        return {};
      }
      const r = await f.http(u, o);
      if (kind === "live" && o?.method) f.state.live = f.group.version;
      return r;
    };
    const guard = async () => {
      if (kind === "expiry" && ++guards === 3) throw Error("expired");
    };
    await assert.rejects(
      executeUploadGroup(f.group, f.intent, f.objects, http, guard),
      /MAY_HAVE_EXECUTED/,
    );
    assert.equal(
      f.calls.filter((c) => c.options.method).length,
      kind === "expiry" ? 1 : 2,
    );
  }
});
test("full pagination is read for ACTIVE and EXPECTED without reusing page tokens", async () => {
  const f = fixture(),
    pages = [];
  const http = async (u, o) => {
    const url = new URL(u);
    if (url.pathname.endsWith("/files")) {
      const status = url.searchParams.get("status"),
        token = url.searchParams.get("pageToken");
      pages.push(`${status}:${token}`);
      const rows = Object.entries(
        status === "ACTIVE" ? f.active : f.pending,
      ).map(([path, hash]) => ({ path, hash, status }));
      return token
        ? { files: rows.slice(1) }
        : {
            files: rows.slice(0, 1),
            ...(rows.length > 1 ? { nextPageToken: "next" } : {}),
          };
    }
    return f.http(u, o);
  };
  const r = await inspectUploadGroup(f.group, f.intent, http);
  assert.equal(r.state, "INCOMPLETE_READONLY");
  assert.deepEqual(pages, ["ACTIVE:null", "EXPECTED:null", "EXPECTED:next"]);
});
test("group schema rejects duplicate/mismatched limits and injected success fields", () => {
  for (const change of [
    (g) => g.uploads.push(g.uploads[0]),
    (g) => g.maxBytes++,
    (g) => g.maxRequests++,
    (g) => (g.concurrency = 2),
    (g) => (g.passed = true),
    (g) => (g.version = g.previousHosting),
    (g) => g.files.reverse(),
  ]) {
    const f = fixture();
    change(f.group);
    assert.throws(() => validateUploadGroup(f.group, f.intent));
  }
});
test("strict sizing includes unique gzip hashes, populate boundaries and rollback/failure reserves", () => {
  assert.throws(() => planSuccessorMutationCheckpoints({ files: {} }));
  for (const count of [1, 1000, 1001]) {
    const files = Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`/fixture-${i}`, H]),
    );
    const p = planSuccessorMutationCheckpoints({ files });
    assert.equal(p.maximumUploads, 1);
    assert.equal(p.populateRequests, Math.ceil(count / 1000));
    assert.equal(p.checkpoints, (p.forwardRequests + 4) * 3 + 3);
    assert.equal(p.status, "BLOCKED_CHECKPOINT_CAP");
  }
  assert.throws(() =>
    planSuccessorMutationCheckpoints(
      { files: { "/a": H } },
      { rollbackRequests: 0 },
    ),
  );
});
test("group planning fits32 only with exact-generation two-request rollback and up to1000 paths", () => {
  const files = Object.fromEntries(
    Array.from({ length: 1000 }, (_, i) => [
      `/fixture-${i}`,
      sha256(String(i)),
    ]),
  );
  const allowed = planSuccessorMutationCheckpoints(
    { files },
    { groupUploads: true, rollbackRequests: 2 },
  );
  assert.equal(allowed.checkpoints, 32);
  assert.equal(allowed.status, "WITHIN_CAP");
  const missingRollback = planSuccessorMutationCheckpoints(
    { files },
    { groupUploads: true },
  );
  assert.equal(missingRollback.checkpoints, 38);
  assert.equal(missingRollback.status, "BLOCKED_CHECKPOINT_CAP");
  const extra = planSuccessorMutationCheckpoints(
    { files: { ...files, "/extra": H } },
    { groupUploads: true, rollbackRequests: 2 },
  );
  assert.equal(extra.checkpoints, 35);
  assert.equal(extra.status, "BLOCKED_CHECKPOINT_CAP");
});
test("checkpoint byte budget is checked from the real map before any staging write", () => {
  const files = Object.fromEntries(
    Array.from({ length: 1000 }, (_, i) => [
      `/${"a".repeat(1000)}${i}`,
      sha256(String(i)),
    ]),
  );
  const plan = planSuccessorMutationCheckpoints(
    { files },
    { groupUploads: true, rollbackRequests: 2 },
  );
  assert.equal(plan.checkpoints, 32);
  assert.equal(plan.status, "BLOCKED_CHECKPOINT_BYTES");
  assert(plan.maximumCheckpointBytes > 1536 * 1024);
});
