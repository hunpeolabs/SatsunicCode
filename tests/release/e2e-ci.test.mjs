import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  boundedResponse,
  beginAttempt,
  writeFailure,
  context,
  failureCode,
  canonical,
  outputSeal,
  buildManifest,
  packet,
  runKey,
  pairs,
  artifactName,
  validateArtifactIndex,
  verifyPairPackets,
} from "../../scripts/release/e2e-ci.mjs";
const c = context({
  GITHUB_REPOSITORY: "hunpeolabs/SatsunicCode",
  GITHUB_SHA: "a".repeat(40),
  GITHUB_RUN_ID: "123",
  GITHUB_RUN_ATTEMPT: "2",
});
const outputs = {
    "apps/web/dist/discovery-shell.json": "1".repeat(64),
    "functions/lib/functions/src/index.js": "2".repeat(64),
  },
  inputs = {
    harness: "x",
    workflow: "y",
    ciHelper: "z",
    discoveryValidator: "validator-v1",
  },
  versions = { node: "v22.22.2", npm: "11.12.1" };
const manifest = buildManifest(c, outputs, inputs, versions);
const makePacket = (
  ctx = c,
  id = "42",
  digest = "a".repeat(64),
  seal = outputs,
  source = inputs,
) => packet(manifest, ctx, id, digest, seal, source);
test("complete explicit engine matrix contains exactly39 unique required pairs", () => {
  assert.equal(pairs().length, 39);
  assert.equal(
    pairs().filter((x) => x.lane === "native-observers")[0].browser,
    "chromium",
  );
  assert.equal(
    pairs().filter((x) => x.lane === "ai-native")[0].browser,
    "firefox",
  );
});
test("context rejects missing run/attempt or foreign repository", () => {
  for (const env of [{}, { GITHUB_REPOSITORY: "other/repo" }])
    assert.throws(() => context(env));
});
test("current CI binds the transferred repository and rejects old identity and forks", () => {
  const valid = {
    GITHUB_REPOSITORY: "hunpeolabs/SatsunicCode",
    GITHUB_SHA: "a".repeat(40),
    GITHUB_RUN_ID: "123",
    GITHUB_RUN_ATTEMPT: "1",
  };
  assert.equal(context(valid).repository, valid.GITHUB_REPOSITORY);
  for (const repository of [
    "phamhungptithcm/SatsunicCode",
    "attacker/SatsunicCode",
    "hunpeolabs/Other",
    "hunpeolabs/SatsunicCode-fork",
  ]) {
    assert.throws(
      () => context({ ...valid, GITHUB_REPOSITORY: repository }),
      /CURRENT_WORKFLOW_CONTEXT_REQUIRED/,
    );
  }
  assert.equal(
    failureCode(new Error("CURRENT_WORKFLOW_CONTEXT_REQUIRED")),
    "CURRENT_WORKFLOW_CONTEXT_REQUIRED",
  );
  assert.equal(
    failureCode(new Error("untrusted arbitrary provider diagnostic")),
    "E2E_CI_PROVENANCE_OR_EXECUTION_FAILED",
  );
});
test("canonical provenance key binds artifact ID/digest, run and attempt", () => {
  assert.equal(canonical({ b: 2, a: 1 }), canonical({ a: 1, b: 2 }));
  assert.notEqual(runKey(makePacket()), runKey(makePacket(c, "43")));
  assert.notEqual(
    runKey(makePacket()),
    runKey(makePacket(c, "42", "b".repeat(64))),
  );
  for (const key of ["sha", "runId", "runAttempt"])
    assert.throws(() => makePacket({ ...c, [key]: "wrong" }));
});
test("rejects modified build/source and absent artifact metadata", () => {
  assert.throws(() => makePacket(c, "", "a".repeat(64)));
  assert.throws(() => makePacket(c, "42", "bad"));
  assert.throws(() =>
    makePacket(c, "42", "a".repeat(64), { ...outputs, extra: "x" }),
  );
  assert.throws(() =>
    makePacket(c, "42", "a".repeat(64), outputs, {
      ...inputs,
      harness: "wrong",
    }),
  );
  assert.throws(() =>
    buildManifest(c, outputs, inputs, { node: "v25", npm: "11.12.1" }),
  );
});
test("output closure requires both entries and rejects symlinks and changed/unlisted bytes", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-output-test-"));
  try {
    fs.mkdirSync(path.join(dir, "apps/web/dist"), { recursive: true });
    fs.mkdirSync(path.join(dir, "functions/lib/functions/src"), {
      recursive: true,
    });
    assert.throws(() => outputSeal(dir));
    fs.writeFileSync(
      path.join(dir, "apps/web/dist/discovery-shell.json"),
      "web",
    );
    fs.writeFileSync(
      path.join(dir, "functions/lib/functions/src/index.js"),
      "fn",
    );
    const seal = outputSeal(dir);
    fs.writeFileSync(
      path.join(dir, "apps/web/dist/index.html"),
      "forbidden static bypass",
    );
    assert.throws(() => outputSeal(dir), /DISCOVERY_STATIC_BYPASS/);
    fs.unlinkSync(path.join(dir, "apps/web/dist/index.html"));
    fs.writeFileSync(path.join(dir, "functions/lib/new.js"), "extra");
    assert.notEqual(canonical(seal), canonical(outputSeal(dir)));
    fs.symlinkSync("/etc/hosts", path.join(dir, "apps/web/dist/link"));
    assert.throws(() => outputSeal(dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
const artifacts = () =>
  pairs().map((p, i) => ({
    id: i + 1,
    name: artifactName(c, p.lane, p.browser),
    digest: "sha256:" + "a".repeat(64),
    expired: false,
    workflow_run: { id: 123, head_sha: c.sha },
  }));
test("artifact index rejects missing duplicate expired wrong-run and wrong-SHA pairs", () => {
  assert.equal(validateArtifactIndex(artifacts(), c).length, 39);
  const variants = [
    artifacts().slice(1),
    [...artifacts(), artifacts()[0]],
    artifacts().map((x, i) => (i ? x : { ...x, expired: true })),
    artifacts().map((x, i) =>
      i ? x : { ...x, workflow_run: { id: 124, head_sha: c.sha } },
    ),
    artifacts().map((x, i) =>
      i ? x : { ...x, workflow_run: { id: 123, head_sha: "b".repeat(40) } },
    ),
  ];
  for (const rows of variants)
    assert.throws(() => validateArtifactIndex(rows, c));
});
test("learning lane artifact is required and cannot be substituted by a general result", () => {
  const name = artifactName(c, "general-learning", "chromium");
  const rows = artifacts().filter((row) => row.name !== name);
  assert.equal(rows.length, 38);
  assert.throws(() => validateArtifactIndex(rows, c));
  const general = artifacts().find(
    (row) => row.name === artifactName(c, "general", "chromium"),
  );
  assert.throws(() => validateArtifactIndex([...rows, general], c));
});
test("Studio identity lane artifact is required and cannot be substituted by a general result", () => {
  const name = artifactName(c, "general-studio-identity", "chromium");
  const rows = artifacts().filter((row) => row.name !== name);
  assert.equal(rows.length, 38);
  assert.throws(() => validateArtifactIndex(rows, c));
  const general = artifacts().find(
    (row) => row.name === artifactName(c, "general", "chromium"),
  );
  assert.throws(() => validateArtifactIndex([...rows, general], c));
});
test("pair provenance rejects stale run key missing and extra pair records", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-pair-test-")),
    p = makePacket(),
    pair = [{ lane: "general", browser: "chromium" }],
    file = path.join(dir, "general-chromium-provenance.json");
  try {
    assert.throws(() => verifyPairPackets(dir, p, pair));
    fs.writeFileSync(file, JSON.stringify(p));
    verifyPairPackets(dir, p, pair);
    fs.writeFileSync(file, JSON.stringify({ ...p, artifactId: "99" }));
    assert.throws(() => verifyPairPackets(dir, p, pair));
    fs.writeFileSync(file, JSON.stringify(p));
    fs.writeFileSync(path.join(dir, "unknown-chromium-provenance.json"), "{}");
    assert.throws(() => verifyPairPackets(dir, p, pair));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("PR build merge SHA and API source head SHA are independently bound", () => {
  const pr = context({
    GITHUB_REPOSITORY: c.repository,
    GITHUB_SHA: c.sha,
    GITHUB_RUN_ID: c.runId,
    GITHUB_RUN_ATTEMPT: c.runAttempt,
    GITHUB_EVENT_NAME: "pull_request",
    E2E_WORKFLOW_HEAD_SHA: "b".repeat(40),
  });
  assert.equal(pr.sha, c.sha);
  assert.equal(pr.headSha, "b".repeat(40));
  const rows = artifacts().map((x) => ({
    ...x,
    workflow_run: { ...x.workflow_run, head_sha: pr.headSha },
  }));
  assert.equal(validateArtifactIndex(rows, pr).length, 39);
  assert.throws(() => validateArtifactIndex(artifacts(), pr));
  assert.throws(() =>
    context({
      GITHUB_REPOSITORY: c.repository,
      GITHUB_SHA: c.sha,
      GITHUB_RUN_ID: c.runId,
      GITHUB_RUN_ATTEMPT: c.runAttempt,
      GITHUB_EVENT_NAME: "pull_request",
    }),
  );
});

test("real repository PR API fixture associates artifact with PR source head", () => {
  const fixture = JSON.parse(
    fs.readFileSync(
      new URL("./fixtures/e2e-pr-artifact-metadata.json", import.meta.url),
    ),
  );
  assert.equal(fixture.run.event, "pull_request");
  assert.equal(fixture.artifact.workflow_run.id, fixture.run.id);
  assert.equal(
    fixture.artifact.workflow_run.head_sha,
    fixture.run.pull_requests[0].head.sha,
  );
  assert.equal(fixture.run.head_sha, fixture.run.pull_requests[0].head.sha);
  assert.notEqual(fixture.run.head_sha, fixture.run.pull_requests[0].base.sha);
});

test("artifact response bound cancels streaming before oversized body is buffered", async () => {
  let cancelled = false;
  const response = {
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(1048576));
        controller.enqueue(new Uint8Array(1048577));
      },
      cancel() {
        cancelled = true;
      },
    }),
  };
  await assert.rejects(
    boundedResponse(response),
    /ARTIFACT_RESPONSE_TOO_LARGE/,
  );
  assert.equal(cancelled, true);
  assert.equal(
    await boundedResponse(new Response('{"ok":true}')),
    '{"ok":true}',
  );
});

test("changed discovery validator cannot reuse a prior build manifest", () => {
  assert.throws(
    () =>
      makePacket(c, "42", "a".repeat(64), outputs, {
        ...inputs,
        discoveryValidator: "validator-v2",
      }),
    /BUILD_PROVENANCE_MISMATCH/,
  );
});

test("early attempt survives missing build without providing passing evidence", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-early-attempt-"));
  try {
    beginAttempt(dir, "general", "chromium", c);
    const record = JSON.parse(
      fs.readFileSync(path.join(dir, "general-chromium-attempt.json")),
    );
    assert.equal(record.status, "ATTEMPT_STARTED_NOT_ACCEPTANCE");
    assert.equal(record.qualification, "NOT_VERIFIED");
    assert.equal(record.runId, undefined);
    assert.throws(() =>
      verifyPairPackets(dir, makePacket(), [
        { lane: "general", browser: "chromium" },
      ]),
    );
    assert.throws(() => beginAttempt(dir, "general", "chromium", c));
    assert.throws(() => beginAttempt(dir, "general", "firefox", c));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("early failures keep fixed-code run-bound evidence without raw error data", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-failure-record-"));
  try {
    writeFailure(
      dir,
      "general",
      "chromium",
      Error("private arbitrary path or token"),
      c,
    );
    const raw = fs.readFileSync(
      path.join(dir, "general-chromium-failure.json"),
      "utf8",
    );
    const failure = JSON.parse(raw);
    assert.equal(failure.status, "FAILED_NOT_ACCEPTANCE");
    assert.deepEqual(failure.context, c);
    assert.equal(failure.code, "E2E_CI_PROVENANCE_OR_EXECUTION_FAILED");
    assert.ok(!raw.includes("private arbitrary"));
    assert.equal(failure.counts, undefined);
    assert.throws(() =>
      verifyPairPackets(dir, makePacket(), [
        { lane: "general", browser: "chromium" },
      ]),
    );
    assert.throws(() =>
      writeFailure(
        dir,
        "general",
        "chromium",
        Error("REQUIRED_LANE_FAILED"),
        c,
      ),
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
