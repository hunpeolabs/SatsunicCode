import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import {
  successorDirectory,
  verifySuccessorAdmissionHandoff,
  readSuccessorJson,
} from "../../scripts/release/successor-cli.mjs";
import { successorPublicSmoke } from "../../scripts/release/successor-smoke.mjs";
const workflow = parse(
    await fs.readFile(".github/workflows/release.yml", "utf8"),
  ),
  action = parse(
    await fs.readFile(".github/actions/successor-step/action.yml", "utf8"),
  );
test("new stage reuses completed producer before credentials without ordinary build/test fanout", () => {
  const job = workflow.jobs["reviewed-successor"];
  assert.deepEqual(job.needs, ["successor-admission"]);
  assert.match(job.if, /needs.successor-admission.result == 'success'/);
  const admission = workflow.jobs["successor-admission"];
  assert.deepEqual(admission.permissions, {
    contents: "read",
    actions: "read",
  });
  assert.equal(admission.environment, undefined);
  assert(
    !admission.steps.some((s) =>
      s.uses?.startsWith("google-github-actions/auth@"),
    ),
  );
  assert.equal(
    job.env.SUCCESSOR_ADMISSION_HASH,
    "${{ needs.successor-admission.outputs.admission-hash }}",
  );
  assert.equal(
    job.env.SUCCESSOR_AUTHORITY_HASH,
    "${{ needs.successor-admission.outputs.authority-hash }}",
  );
  assert.equal(job.environment, "production");
  assert.equal(job.permissions.actions, "read");
  for (const id of ["policy", "verify"])
    for (const stage of [
      "release-reviewed-successor",
      "recover-reviewed-successor",
    ])
      assert(workflow.jobs[id].if.includes(`inputs.stage != '${stage}'`));
  const admit = job.steps.findIndex(
      (s) => s.run === "node scripts/release/successor-cli.mjs admit",
    ),
    auth = job.steps.findIndex((s) =>
      s.uses?.startsWith("google-github-actions/auth@"),
    );
  assert(admit >= 0 && admit < auth);
  assert(!job.strategy);
  assert(
    !job.steps.some((s) =>
      /npm run (build|test)|e2e-ci.mjs (build|run)/.test(s.run ?? ""),
    ),
  );
  assert.equal(
    job.env.SUCCESSOR_REFERENCE_JSON,
    "${{ inputs.successor_reference }}",
  );
  assert(!job.steps.some((s) => (s.run ?? "").includes("${{")));
});
test("every provider mutation entrypoint uses one noncancelling production lock", () => {
  for (const id of [
    "production",
    "reconcile",
    "component-rollout",
    "scoped-public-app",
    "reviewed-successor",
  ])
    assert.deepEqual(workflow.jobs[id].concurrency, {
      group: "satsuniccode-production",
      "cancel-in-progress": false,
    });
  const recovery = workflow.jobs["successor-recovery"];
  assert.equal(recovery.permissions["id-token"], undefined);
  assert(
    !recovery.steps.some((s) =>
      s.uses?.startsWith("google-github-actions/auth@"),
    ),
  );
  assert.equal(
    recovery.steps.at(-1).run,
    "node scripts/release/successor-cli.mjs recover",
  );
});
test("fixed eight forward and two rollback operations cannot continue after missing checkpoint", () => {
  const job = workflow.jobs["reviewed-successor"],
    ops = job.steps.filter(
      (s) => s.uses === "./.github/actions/successor-step",
    );
  assert.deepEqual(
    ops.filter((s) => s.with.mode === "forward").map((s) => s.with.index),
    ["0", "1", "2", "3", "4", "5", "6", "7"],
  );
  assert.deepEqual(
    ops.filter((s) => s.with.mode === "rollback").map((s) => s.with.index),
    ["0", "1"],
  );
  const server = job.steps.find((s) => s.id === "rollback-server"),
    hosting = job.steps.find((s) => s.id === "rollback-hosting");
  assert.match(server.if, /rollback-init.outcome == 'success'/);
  assert.match(hosting.if, /rollback-server.outcome == 'success'/);
  const byId = Object.fromEntries(action.runs.steps.map((s) => [s.id, s]));
  assert.match(byId.dispatch.if, /armed.outcome == 'success'/);
  assert.match(byId.verify.if, /returned.outcome == 'success'/);
  assert.match(byId.seal.if, /verified.outcome == 'success'/);
  for (const step of action.runs.steps) {
    assert.match(step.if, /!cancelled\(\)/);
    assert.equal(step["continue-on-error"], undefined);
    if (step.uses) {
      assert.equal(
        step.uses,
        "actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02",
      );
      assert.equal(step.with.overwrite, false);
      assert.equal(step.with["retention-days"], 30);
      assert.equal(step.with["if-no-files-found"], "error");
      assert.equal(step.with.path.trim().split("\n").length, 3);
      assert(!/[?*]/.test(step.with.path));
    }
  }
});
test("CLI denies ordinary shell, untrusted run and symlink/oversized local JSON", async (t) => {
  assert.throws(
    () => successorDirectory({ RUNNER_TEMP: "/tmp" }),
    /TRUSTED_WORKFLOW/,
  );
  assert.throws(
    () =>
      execFileSync(
        process.execPath,
        ["scripts/release/successor-cli.mjs", "dispatch"],
        { env: { PATH: process.env.PATH }, stdio: "pipe" },
      ),
    (error) =>
      error.status === 1 &&
      error.stderr.toString().split("\n")[0] === "SUCCESSOR_STAGE_REQUIRED",
  );
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "successor-json-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, "file"), "{}");
  await fs.symlink(path.join(dir, "file"), path.join(dir, "link"));
  await assert.rejects(readSuccessorJson(path.join(dir, "link")));
  await assert.rejects(
    readSuccessorJson(path.join(dir, "file"), 1),
    /LOCAL_FILE/,
  );
});
async function smokeFixture({
  denied = true,
  locale = true,
  pageError = false,
  providerDrift = false,
  ready = true,
} = {}) {
  let url,
    closed = 0,
    reads = 0;
  const events = {};
  const page = {
    on: (k, v) => (events[k] = v),
    goto: async (value) => {
      url = value;
      events.request({
        url: () => `https://feedcode.me/assets/app-abcdefgh.js`,
      });
      if (pageError) events.pageerror();
      return { ok: () => true };
    },
    url: () => (locale ? url : url.replace("lang=vi", "lang=en")),
    getByRole: (_role, options) => {
      const waitFor = async () => {
        assert(ready, "route loading shell");
        const parsed = new URL(url),
          lang = parsed.searchParams.get("lang");
        const heading =
          options.level === 2
            ? lang === "en"
              ? "Preferences"
              : "Tùy chọn cá nhân"
            : {
                "/": lang === "en" ? "Choose your path." : "Chọn lộ trình.",
                "/roadmaps/dsa": lang === "en" ? "DSA Roadmap" : "Lộ trình DSA",
                "/projects":
                  lang === "en" ? "AI Builder Roadmap" : "Lộ trình AI Builder",
                "/settings": lang === "en" ? "Settings" : "Cài đặt",
              }[parsed.pathname];
        assert(options.name.test(heading));
      };
      return { first: () => ({ waitFor }), waitFor };
    },
    locator: () => ({
      waitFor: async () => {},
      innerText: async () => "Real visible fixture route content",
      allTextContents: async () => ["Fixture heading"],
    }),
  };
  const args = {
    prepared: {
      intent: {},
      composition: { files: { "/assets/app-abcdefgh.js": "fixture" } },
    },
    state: {
      complete: true,
      mode: "forward",
      phase: "IDLE",
      index: 8,
      snapshot: {},
    },
    verifyProvider: async () => {
      reads++;
      if (providerDrift && reads === 2) throw Error("provider drift");
    },
    browserPort: async () => ({
      newContext: async () => ({ newPage: async () => page }),
      close: async () => {
        closed++;
      },
    }),
    fetchPort: async () =>
      new Response(
        JSON.stringify({
          error: { status: denied ? "UNAUTHENTICATED" : "OK" },
        }),
        { status: denied ? 401 : 200 },
      ),
  };
  return { args, closed: () => closed, reads: () => reads };
}
test("public smoke checks both locales and denial yet never attests authenticated/full acceptance", async () => {
  const f = await smokeFixture(),
    r = await successorPublicSmoke(f.args);
  assert.equal(r.routes.length, 8);
  assert.equal(r.authenticatedAcceptance, "NOT_VERIFIED");
  assert.equal(r.fullRelease, "NOT_VERIFIED");
  assert.equal(f.closed(), 1);
  assert.equal(f.reads(), 2);
});
for (const option of ["denied", "locale", "pageError", "providerDrift"])
  test(`public smoke fails closed for ${option} and closes browser`, async () => {
    const f = await smokeFixture({
      [option]: ["denied", "locale"].includes(option) ? false : true,
    });
    await assert.rejects(successorPublicSmoke(f.args));
    assert.equal(f.closed(), 1);
  });

test("public smoke cannot accept a visible root that only contains a loading shell", async () => {
  const f = await smokeFixture({ ready: false });
  await assert.rejects(successorPublicSmoke(f.args), /loading shell/);
  assert.equal(f.closed(), 1);
});

test("admission job has no OIDC and protected execution requires exact completed handoff", () => {
  const receipt = { admissionHash: "a".repeat(64) },
    authority = { actorRef: "github:fixture-admin" };
  const handoff = verifySuccessorAdmissionHandoff(
    { GITHUB_JOB: "successor-admission" },
    receipt,
    authority,
  );
  assert.throws(
    () =>
      verifySuccessorAdmissionHandoff(
        {
          GITHUB_JOB: "successor-admission",
          ACTIONS_ID_TOKEN_REQUEST_TOKEN: "fixture",
        },
        receipt,
        authority,
      ),
    /MUST_NOT_HAVE_OIDC/,
  );
  const execution = {
    GITHUB_JOB: "reviewed-successor",
    SUCCESSOR_ADMISSION_RESULT: "success",
    SUCCESSOR_ADMISSION_HASH: handoff["admission-hash"],
    SUCCESSOR_AUTHORITY_HASH: handoff["authority-hash"],
  };
  assert.deepEqual(
    verifySuccessorAdmissionHandoff(execution, receipt, authority),
    handoff,
  );
  for (const field of [
    "GITHUB_JOB",
    "SUCCESSOR_ADMISSION_RESULT",
    "SUCCESSOR_ADMISSION_HASH",
    "SUCCESSOR_AUTHORITY_HASH",
  ])
    assert.throws(
      () =>
        verifySuccessorAdmissionHandoff(
          { ...execution, [field]: "wrong" },
          receipt,
          authority,
        ),
      /HANDOFF_REQUIRED/,
    );
});
