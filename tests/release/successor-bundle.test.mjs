import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { sha256 } from "../../scripts/release/core.mjs";
import { requiredSuccessorJobs } from "../../scripts/release/successor-contract.mjs";
import {
  githubSuccessorReader,
  extractSuccessorArchive,
  verifySuccessorBundles,
  retrieveSuccessorBundles,
} from "../../scripts/release/successor-bundle.mjs";

function zip(entries) {
  return execFileSync("python3", [
    "-c",
    'import io,json,sys,zipfile; b=io.BytesIO(); z=zipfile.ZipFile(b,"w",zipfile.ZIP_DEFLATED); [z.writestr(k,v) for k,v in json.loads(sys.argv[1]).items()]; z.close(); sys.stdout.buffer.write(b.getvalue())',
    JSON.stringify(entries),
  ]);
}
async function retrievalFixture(t) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "successor-retrieval-"));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const now = Date.parse("2026-10-17T12:00:00Z"),
    revision = "b".repeat(40);
  const build = zip({ ".e2e-ci-build.json": "{}" }),
    candidate = zip({ "manifest.json": "{}" });
  const aggregate = zip({
    "reports/ci-provenance.json": JSON.stringify({
      artifactId: "3",
      artifactDigest: sha256(build),
    }),
  });
  const reference = {
    runId: 100,
    runAttempt: 2,
    revision,
    payloadHash: "a".repeat(64),
    candidate: { id: 1, digest: sha256(candidate) },
    aggregate: { id: 2, digest: sha256(aggregate) },
  };
  const repo = { full_name: "phamhungptithcm/SatsunicCode", id: 1403508327 };
  const producer = {
    id: 100,
    run_attempt: 2,
    status: "completed",
    conclusion: "success",
    event: "push",
    head_branch: "main",
    head_sha: revision,
    path: ".github/workflows/release.yml",
    repository: repo,
    head_repository: repo,
    run_started_at: "2026-10-17T10:00:00Z",
    updated_at: "2026-10-17T11:00:00Z",
  };
  const jobs = requiredSuccessorJobs().map((name, i) => ({
    id: i + 1,
    name,
    run_id: 100,
    run_attempt: 2,
    head_sha: revision,
    status: "completed",
    conclusion: "success",
  }));
  const rows = [
    ["candidate", candidate],
    ["aggregate", aggregate],
    ["build", build],
  ].map(([kind, bytes], i) => ({
    id: i + 1,
    name:
      kind === "candidate"
        ? `candidate-${revision}-2`
        : `e2e-${kind}-${revision}-100-2`,
    digest: `sha256:${sha256(bytes)}`,
    expired: false,
    created_at: "2026-10-17T10:30:00Z",
    expires_at: "2026-10-18T12:00:00Z",
    workflow_run: {
      id: 100,
      head_sha: revision,
      head_branch: "main",
      repository_id: 1403508327,
      head_repository_id: 1403508327,
    },
  }));
  const reads = [],
    downloads = [];
  const reader = {
    json: async (route) => {
      reads.push(route);
      if (route === "/actions/runs/100") return producer;
      if (route.includes("/jobs?")) return { total_count: jobs.length, jobs };
      if (route.includes("/artifacts?"))
        return { total_count: rows.length, artifacts: rows };
      throw Error("unexpected route");
    },
    archive: async (id) => {
      downloads.push(id);
      return [candidate, aggregate, build][id - 1];
    },
  };
  return {
    reference,
    producer,
    jobs,
    rows,
    reader,
    reads,
    downloads,
    destination: path.join(temp, "bundle"),
    clock: () => now,
  };
}
test("retrieve three digest-bound archives, exact attempt jobs, then recheck producer", async (t) => {
  const f = await retrievalFixture(t);
  const result = await retrieveSuccessorBundles(
    f.reference,
    f.destination,
    f.reader,
    f.clock,
  );
  assert.deepEqual(f.downloads, [2, 1, 3]);
  assert.equal(result.context.runAttempt, "2");
  assert.equal(f.reads.filter((r) => r === "/actions/runs/100").length, 2);
  assert(
    f.reads.includes("/actions/runs/100/attempts/2/jobs?per_page=100&page=1"),
  );
  assert.equal(
    await fs.readFile(
      path.join(f.destination, "candidate/manifest.json"),
      "utf8",
    ),
    "{}",
  );
  // Retrieval is not admission: these fixtures intentionally have no real receipts.
  await assert.rejects(
    verifySuccessorBundles(f.reference, f.destination, result),
    /CHECKOUT_MISMATCH/,
  );
});
test("failed matrix rejects before archive read or directory creation", async (t) => {
  const f = await retrievalFixture(t);
  f.jobs[2].conclusion = "failure";
  await assert.rejects(
    retrieveSuccessorBundles(f.reference, f.destination, f.reader, f.clock),
    /REQUIRED_JOB_FAILED/,
  );
  assert.deepEqual(f.downloads, []);
  await assert.rejects(fs.stat(f.destination), { code: "ENOENT" });
});
test("attempt rollover during retrieval invalidates all acquired bytes", async (t) => {
  const f = await retrievalFixture(t),
    get = f.reader.json;
  let runs = 0;
  f.reader.json = async (route) => {
    const value = await get(route);
    return route === "/actions/runs/100" && ++runs > 1
      ? { ...value, run_attempt: 3 }
      : value;
  };
  await assert.rejects(
    retrieveSuccessorBundles(f.reference, f.destination, f.reader, f.clock),
    /UNTRUSTED_PRODUCER/,
  );
});
test("expiry during retrieval fails final admission precondition", async (t) => {
  const f = await retrievalFixture(t);
  let calls = 0;
  f.clock = () =>
    ++calls === 1
      ? Date.parse("2026-10-17T12:00:00Z")
      : Date.parse("2026-10-19T12:00:00Z");
  await assert.rejects(
    retrieveSuccessorBundles(f.reference, f.destination, f.reader, f.clock),
    /ARTIFACT_BINDING_INVALID/,
  );
});
test("build substitution rejected before build download", async (t) => {
  const f = await retrievalFixture(t);
  f.rows[2].workflow_run = {
    ...f.rows[2].workflow_run,
    head_repository_id: 999,
  };
  await assert.rejects(
    retrieveSuccessorBundles(f.reference, f.destination, f.reader, f.clock),
    /BUILD_ARTIFACT_MISMATCH/,
  );
  assert.deepEqual(f.downloads, [2, 1]);
});

test("reader sends token only to exact GitHub API and only GET", async () => {
  const calls = [];
  const transport = async (url, options) => {
    calls.push({ url, options });
    return url.endsWith("/zip")
      ? new Response(null, {
          status: 302,
          headers: {
            location:
              "https://artifact.blob.core.windows.net/container/artifact?sig=private",
          },
        })
      : new Response("zip bytes");
  };
  const reader = githubSuccessorReader("fixture-token", transport);
  assert.equal((await reader.archive(1)).toString(), "zip bytes");
  assert.equal(
    calls[0].url,
    "https://api.github.com/repos/phamhungptithcm/SatsunicCode/actions/artifacts/1/zip",
  );
  assert.equal(calls[0].options.headers.Authorization, "Bearer fixture-token");
  assert.deepEqual(calls[1].options.headers, {});
  assert(
    calls.every(
      (c) => c.options.method === "GET" && c.options.redirect === "manual",
    ),
  );
});
for (const url of [
  "http://artifact.blob.core.windows.net/a",
  "https://evil.example/a",
  "https://blob.core.windows.net.evil.example/a",
  "https://user@artifact.blob.core.windows.net/a",
  "https://artifact.blob.core.windows.net:444/a",
])
  test(`reject archive redirect ${url}`, async () => {
    let calls = 0;
    const reader = githubSuccessorReader("fixture-token", async () => {
      calls++;
      return new Response(null, { status: 302, headers: { location: url } });
    });
    await assert.rejects(reader.archive(1), /SUCCESSOR_ARCHIVE_HOST_DENIED/);
    assert.equal(calls, 1);
  });
test("reject second redirect and sanitize transport failure", async () => {
  let calls = 0;
  const reader = githubSuccessorReader("fixture-token", async () => {
    calls++;
    return new Response(null, {
      status: 302,
      headers: { location: "https://artifact.blob.core.windows.net/a" },
    });
  });
  await assert.rejects(reader.archive(1), /SUCCESSOR_ARCHIVE_READ_FAILED/);
  assert.equal(calls, 2);
  await assert.rejects(
    githubSuccessorReader("fixture-token", async () => {
      throw Error("SECRET");
    }).json("/actions/runs/1"),
    /^Error: SUCCESSOR_GITHUB_READ_FAILED$/,
  );
});
test("metadata is bounded and rejects redirects/malformed JSON", async () => {
  assert.deepEqual(
    await githubSuccessorReader("x", async () => new Response('{"id":1}')).json(
      "/actions/runs/1",
    ),
    { id: 1 },
  );
  for (const response of [
    new Response("bad"),
    new Response("{}", { status: 302 }),
    new Response("{}", {
      headers: { "content-length": String(3 * 1024 * 1024) },
    }),
  ])
    await assert.rejects(
      githubSuccessorReader("x", async () => response).json("/actions/runs/1"),
      /SUCCESSOR_/,
    );
});
test("arbitrary routes and missing token rejected before network", async () => {
  assert.throws(
    () => githubSuccessorReader(""),
    /SUCCESSOR_ACTIONS_TOKEN_REQUIRED/,
  );
  let calls = 0;
  const r = githubSuccessorReader("x", async () => {
    calls++;
  });
  for (const route of [
    "https://evil.test",
    "/actions/runs/1/cancel",
    "/actions/artifacts/1/zip",
    "/actions/runs/1?token=x",
    "/actions/runs/../1",
  ])
    await assert.rejects(r.json(route), /SUCCESSOR_GITHUB_ROUTE_DENIED/);
  assert.equal(calls, 0);
});
test("tampered archive fails before destination or ZIP file creation", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "successor-archive-"));
  try {
    await assert.rejects(
      extractSuccessorArchive(
        Buffer.from("tampered"),
        "a".repeat(64),
        path.join(dir, "out"),
      ),
      /SUCCESSOR_ARCHIVE_DIGEST_MISMATCH/,
    );
    assert.deepEqual(await fs.readdir(dir), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
test("bundle verifier rejects mismatched checkout before touching build outputs", async () => {
  const reference = {
    runId: 1,
    runAttempt: 1,
    revision: "0".repeat(40),
    payloadHash: "a".repeat(64),
    candidate: { id: 1, digest: "b".repeat(64) },
    aggregate: { id: 2, digest: "c".repeat(64) },
  };
  await assert.rejects(
    verifySuccessorBundles(reference, "/nonexistent", {}),
    /SUCCESSOR_SOURCE_CHECKOUT_MISMATCH/,
  );
});
