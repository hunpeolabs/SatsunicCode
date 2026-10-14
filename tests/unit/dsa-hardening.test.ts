import { afterEach, describe, expect, it, vi } from "vitest";
import { executionIdentity } from "../../functions/src/execution/ledger";
import {
  applyTrustedEvaluation,
  earnsVerifiedSolve,
  publicJob,
  transitionJob,
} from "../../packages/domain/src/execution-job";
import { executionJobQuerySchema } from "../../packages/contracts/src/execution";
import {
  blankStudioInput,
  parseStudioPublication,
  parseStudioPublicationPage,
  publicationKey,
  reservedStudioSlugs,
} from "../../packages/domain/src/studio";
import {
  dsaContentIdentity,
  dsaProblems,
} from "../../packages/domain/src/dsa-catalog";
import {
  draftKey,
  parseCloudDraft,
  prefersTextarea,
  readDeviceDraft,
  storeEditorPreference,
} from "../../apps/web/src/features/workspace/drafts";
const request = {
  source: "pass",
  mode: "submit",
  language: "python",
  problemRevision: "duplicate-check-v1",
  requestId: "550e8400-e29b-41d4-a716-446655440000",
};
const policy = {
  problemRevision: "duplicate-check-v1" as const,
  language: "python" as const,
  testRevision: "tests-v1",
  runtimeRevision: "python-v1",
};
const job = () => executionIdentity("learner-a", request, policy, 1000);
afterEach(() => vi.unstubAllGlobals());
describe("DSA execution foundation (no candidate code executed)", () => {
  it("computes source identity server-side and binds idempotency to every effective field", () => {
    const a = job();
    expect(a.binding.sourceHash).toMatch(/^[a-f0-9]{64}$/);
    for (const delta of [
      { source: "fail" },
      { mode: "run" },
      { mode: "run", customInput: "[]" },
    ]) {
      expect(
        executionIdentity("learner-a", { ...request, ...delta }, policy, 1000)
          .payloadHash,
      ).not.toBe(a.payloadHash);
    }
    expect(
      executionIdentity("learner-b", request, policy, 1000).payloadHash,
    ).not.toBe(a.payloadHash);
    expect(
      executionIdentity(
        "learner-a",
        request,
        { ...policy, testRevision: "tests-v2" },
        1000,
      ).payloadHash,
    ).not.toBe(a.payloadHash);
    expect(
      executionIdentity(
        "learner-a",
        request,
        { ...policy, runtimeRevision: "python-v2" },
        1000,
      ).payloadHash,
    ).not.toBe(a.payloadHash);
    expect(
      executionIdentity("learner-a", request, policy, 2000).payloadHash,
    ).toBe(a.payloadHash);
  });
  it("rejects forged fields, unsupported policy and path injection", () => {
    expect(() =>
      executionIdentity("../owner", request, policy, 1000),
    ).toThrow();
    expect(() =>
      executionIdentity("a", { ...request, verdict: "ACCEPTED" }, policy, 1000),
    ).toThrow();
    expect(() =>
      executionIdentity("a", request, { ...policy, language: "java" }, 1000),
    ).toThrow("POLICY_MISMATCH");
    expect(
      executionJobQuerySchema.safeParse({
        requestId: request.requestId,
        ownerUid: "b",
      }).success,
    ).toBe(false);
  });
  it("permits skipped intermediate callbacks but rejects regressions and redispatch after uncertainty", () => {
    const claimed = transitionJob(job(), "DISPATCHING", 1001);
    const unknown = transitionJob(claimed, "UNKNOWN", 1002);
    expect(() => transitionJob(unknown, "DISPATCHING", 1003)).toThrow();
    const queued = transitionJob(unknown, "QUEUED", 1003);
    expect(() => transitionJob(queued, "CANCELLED", 1004)).toThrow();
    const result = applyTrustedEvaluation(
      queued,
      {
        ownerUid: queued.ownerUid,
        requestId: queued.requestId,
        binding: queued.binding,
        verdict: "ACCEPTED",
      },
      1004,
    );
    expect(earnsVerifiedSolve(result)).toBe(true);
    expect(
      applyTrustedEvaluation(
        result,
        {
          ownerUid: result.ownerUid,
          requestId: result.requestId,
          binding: result.binding,
          verdict: "ACCEPTED",
        },
        1005,
      ),
    ).toBe(result);
    expect(() => transitionJob(result, "RUNNING", 1005)).toThrow();
    expect(() =>
      applyTrustedEvaluation(
        result,
        {
          ownerUid: result.ownerUid,
          requestId: result.requestId,
          binding: result.binding,
          verdict: "WRONG_ANSWER",
        },
        1005,
      ),
    ).toThrow("CONFLICTING_EVALUATION");
  });
  it.each([
    "sourceHash",
    "problemRevision",
    "testRevision",
    "runtimeRevision",
  ] as const)("rejects stale %s binding", (field) => {
    const claimed = transitionJob(job(), "DISPATCHING", 1001);
    expect(() =>
      applyTrustedEvaluation(
        claimed,
        {
          ownerUid: claimed.ownerUid,
          requestId: claimed.requestId,
          binding: { ...claimed.binding, [field]: "changed" },
          verdict: "ACCEPTED",
        },
        1002,
      ),
    ).toThrow("STALE_EVALUATION");
  });
  it.each([
    "WRONG_ANSWER",
    "COMPILE_ERROR",
    "RUNTIME_ERROR",
    "TIME_LIMIT",
    "MEMORY_LIMIT",
  ] as const)("never mints solve for %s", (verdict) => {
    const claimed = transitionJob(job(), "DISPATCHING", 1001);
    expect(
      earnsVerifiedSolve(
        applyTrustedEvaluation(
          claimed,
          {
            ownerUid: claimed.ownerUid,
            requestId: claimed.requestId,
            binding: claimed.binding,
            verdict,
          },
          1002,
        ),
      ),
    ).toBe(false);
  });
  it("Run Accepted, prepared and infrastructure failure do not mint solve", () => {
    const run = transitionJob(
      executionIdentity("a", { ...request, mode: "run" }, policy, 1000),
      "DISPATCHING",
      1001,
    );
    expect(
      earnsVerifiedSolve(
        applyTrustedEvaluation(
          run,
          {
            ownerUid: run.ownerUid,
            requestId: run.requestId,
            binding: run.binding,
            verdict: "ACCEPTED",
          },
          1002,
        ),
      ),
    ).toBe(false);
    expect(earnsVerifiedSolve(job())).toBe(false);
    expect(earnsVerifiedSolve(transitionJob(job(), "FAILED_INFRA", 1001))).toBe(
      false,
    );
    expect(() => transitionJob(job(), "DISPATCHING", 999)).toThrow(
      "INVALID_TIME",
    );
  });
  it("pre-dispatch cancellation is absorbing and sanitized status hides internal identity", () => {
    const cancelled = transitionJob(job(), "CANCELLED", 1001);
    expect(() =>
      applyTrustedEvaluation(
        cancelled,
        {
          ownerUid: cancelled.ownerUid,
          requestId: cancelled.requestId,
          binding: cancelled.binding,
          verdict: "ACCEPTED",
        },
        1002,
      ),
    ).toThrow();
    expect(publicJob(job())).not.toHaveProperty("ownerUid");
    expect(publicJob(job())).not.toHaveProperty("payloadHash");
    expect(publicJob(job())).not.toHaveProperty("binding");
  });
});
describe("storage and public-content failure boundaries", () => {
  it("recovers the available copy when either browser storage is blocked", () => {
    const raw = JSON.stringify({ source: "keep", revision: 0, updatedAt: 1 });
    vi.stubGlobal("localStorage", { getItem: () => raw });
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw Error("denied");
      },
    });
    expect(readDeviceDraft("x")).toMatchObject({
      saved: { source: "keep" },
      blocked: true,
    });
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw Error("denied");
      },
    });
    vi.stubGlobal("sessionStorage", { getItem: () => raw });
    expect(readDeviceDraft("x")).toMatchObject({
      recovery: { source: "keep" },
      blocked: true,
    });
    expect(prefersTextarea()).toBe(true);
    expect(() => storeEditorPreference(false)).not.toThrow();
  });
  it("cloud parsing rejects oversized, mismatched and corrupt drafts without changing local code", () => {
    const valid = {
      source: "keep",
      revision: 0,
      language: "python",
      challengeRevision: "duplicate-check-v1",
      context: "learning",
    };
    expect(
      parseCloudDraft(undefined, valid.challengeRevision, valid.language),
    ).toEqual({ source: "", revision: null });
    expect(
      parseCloudDraft(valid, valid.challengeRevision, valid.language),
    ).toEqual({ source: "keep", revision: 0 });
    for (const delta of [
      { revision: -1 },
      { revision: 1.5 },
      { source: "x".repeat(100001) },
      { language: "java" },
      { context: "assessment" },
    ])
      expect(() =>
        parseCloudDraft(
          { ...valid, ...delta },
          valid.challengeRevision,
          valid.language,
        ),
      ).toThrow("INVALID_DRAFT");
    expect(draftKey("guest", "studio-x--1", "python")).not.toBe(
      draftKey("guest", "studio-x--2", "python"),
    );
  });
  it("validates publication envelope and pins exact revisions; content does not grant runtime", () => {
    const input = {
      ...blankStudioInput("challenge"),
      title: "Batch codes",
      body: "Find repeated codes in the batch.",
      outcome: "Use a set",
      rights: "Independently authored",
      constraints: "0 to 10 codes",
      examples: [
        { input: "[1,1]", output: "true", explanation: "A repeated code" },
      ],
      starters: [{ language: "python" as const, source: "pass" }],
    };
    const publication = {
      id: "test-task",
      revision: 1,
      input,
      publishedAtMs: 1,
      dependencies: [],
    };
    expect(parseStudioPublication(publication, "test-task--1").revision).toBe(
      1,
    );
    expect(
      parseStudioPublication(publication, undefined, publicationKey(input)).id,
    ).toBe("test-task");
    expect(() =>
      parseStudioPublication(
        publication,
        undefined,
        "challenge--different--vi",
      ),
    ).toThrow("INVALID_PUBLICATION");
    const row = { id: publicationKey(input), data: publication };
    const parsedPage = parseStudioPublicationPage(
      [
        row,
        { id: "challenge--malformed--vi", data: {} },
        { ...row, id: "challenge--different--vi" },
      ],
      input.kind,
      input.locale,
    );
    expect(parsedPage).toMatchObject({
      items: [{ id: "test-task" }],
      invalid: true,
    });
    expect(parsedPage.items).toHaveLength(1);
    expect(parseStudioPublicationPage([row], "lesson", input.locale)).toEqual({
      items: [],
      invalid: true,
    });
    expect(
      parseStudioPublicationPage(
        [row],
        input.kind,
        input.locale === "vi" ? "en" : "vi",
      ),
    ).toEqual({ items: [], invalid: true });
    expect(() =>
      parseStudioPublicationPage(Array(21).fill(row), input.kind, input.locale),
    ).toThrow("INVALID_PUBLICATION_PAGE");
    expect(() => parseStudioPublication(publication, "test-task--2")).toThrow(
      "INVALID_PUBLICATION",
    );
    expect(() =>
      parseStudioPublication({
        ...publication,
        input: { ...input, hiddenTests: [] },
      }),
    ).toThrow();
    expect(() =>
      parseStudioPublication({
        ...publication,
        dependencies: [{ id: "a", revision: 1, key: "a--2" }],
      }),
    ).toThrow();
    expect(dsaProblems).toHaveLength(450);
    expect(dsaProblems.every((p) => reservedStudioSlugs.has(p.slug))).toBe(
      true,
    );
    expect(dsaContentIdentity("contains-duplicate")).toMatchObject({
      revision: "duplicate-check-v1",
      gradingAvailable: false,
    });
    expect(dsaContentIdentity("two-sum")).toEqual({
      state: "REFERENCE_ONLY",
      gradingAvailable: false,
    });
  });
});

describe("bounded page-session recovery", () => {
  it("retains failed-storage drafts by owner without evicting unsaved buffers at capacity", async () => {
    vi.resetModules();
    const { rememberDeviceDraft, readDeviceDraft } =
      await import("../../apps/web/src/features/workspace/drafts");
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw Error("blocked");
      },
    });
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw Error("blocked");
      },
    });
    for (let i = 0; i < 32; i++)
      expect(
        rememberDeviceDraft(`owner-a:${i}`, {
          source: `draft${i}`,
          revision: 0,
          updatedAt: 1,
        }),
      ).toBe(true);
    expect(
      rememberDeviceDraft("owner-b:new", {
        source: "would exceed bound",
        revision: 0,
        updatedAt: 1,
      }),
    ).toBe(false);
    expect(readDeviceDraft("owner-a:0").recovery?.source).toBe("draft0");
    expect(readDeviceDraft("owner-b:0").recovery).toBeNull();
    expect(
      rememberDeviceDraft("owner-a:0", {
        source: "updated",
        revision: 1,
        updatedAt: 2,
      }),
    ).toBe(true);
    expect(readDeviceDraft("owner-a:0").recovery?.source).toBe("updated");
    rememberDeviceDraft(
      "owner-a:1",
      { source: "durable", revision: 1, updatedAt: 2 },
      true,
    );
    vi.stubGlobal("localStorage", {
      getItem: (key: string) =>
        key === "owner-a:1"
          ? JSON.stringify({ source: "durable", revision: 1, updatedAt: 2 })
          : null,
    });
    expect(
      rememberDeviceDraft("owner-b:new", {
        source: "new",
        revision: 0,
        updatedAt: 3,
      }),
    ).toBe(true);
    expect(readDeviceDraft("owner-a:0").recovery?.source).toBe("updated");
  });
  it.each(["removed", "overwritten", "denied"])(
    "does not evict a formerly durable unmounted buffer when storage is %s",
    async (change) => {
      vi.resetModules();
      const { rememberDeviceDraft, readDeviceDraft } =
        await import("../../apps/web/src/features/workspace/drafts");
      vi.stubGlobal("localStorage", {
        getItem: () => {
          if (change === "denied") throw Error("denied");
          return change === "removed"
            ? null
            : JSON.stringify({
                source: "another tab",
                revision: 0,
                updatedAt: 1,
              });
        },
      });
      vi.stubGlobal("sessionStorage", {
        getItem: () => {
          throw Error("denied");
        },
      });
      for (let i = 0; i < 32; i++)
        rememberDeviceDraft(
          `scope:${i}`,
          { source: `code${i}`, revision: 0, updatedAt: 1 },
          i === 0,
        );
      expect(
        rememberDeviceDraft("new", {
          source: "new",
          revision: 0,
          updatedAt: 2,
        }),
      ).toBe(false);
      expect(readDeviceDraft("scope:0").recovery?.source).toBe("code0");
    },
  );
  it("rejects a result from a different owner/request even with identical code and policy", () => {
    const a = transitionJob(job(), "DISPATCHING", 1001);
    for (const delta of [
      { ownerUid: "other" },
      { requestId: crypto.randomUUID() },
    ])
      expect(() =>
        applyTrustedEvaluation(
          a,
          {
            ownerUid: a.ownerUid,
            requestId: a.requestId,
            binding: a.binding,
            verdict: "ACCEPTED",
            ...delta,
          },
          1002,
        ),
      ).toThrow("WRONG_EVALUATION_JOB");
  });
});

it("unknown and inherited object names never resolve to authored DSA content", () => {
  for (const slug of ["constructor", "toString", "__proto__", "not-a-problem"])
    expect(dsaContentIdentity(slug)).toBeNull();
});
