import { describe, it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import {
  blankStudioInput,
  studioInput,
  validatePublication,
} from "../../packages/domain/src/studio";
import {
  canonicalProjectWorkId,
  legacyProjectWorkId,
  resolveProjectWorkIdentity,
  studioId,
  emptyProject,
  projectDefinition,
  projectIssues,
  attainedOutcomes,
  projectSubmission,
} from "../../packages/domain/src/studio-projects";
import {
  managementGrant,
  grantAllows,
  canDelegate,
} from "../../packages/domain/src/studio-management";
import {
  siteConfig,
  defaultSiteConfig,
} from "../../packages/domain/src/studio-site";
import {
  emptyInterview,
  interviewReady,
} from "../../packages/domain/src/studio-interviews";
import { validAssetBytes } from "../../functions/src/studio-assets";
const definition = () => ({
  ...emptyProject(),
  environment: "Node22",
  milestones: [{ id: "m1", title: "Milestone", instructions: "Build" }],
  criteria: [
    { id: "c1", title: "Correctness", description: "Works" },
    { id: "c2", title: "Optional observation", description: "Explain" },
  ],
  outcomes: [
    {
      id: "o1",
      milestoneId: "m1",
      skill: "testing",
      requiredCriteria: ["c1"],
      requiresArtifact: true,
    },
  ],
});
describe("phase2 policy contracts", () => {
  it("preserves legacy authored input without requiring project fields", () => {
    expect(studioInput.safeParse(blankStudioInput("lesson")).success).toBe(
      true,
    );
    expect(
      validatePublication(blankStudioInput("project")).some(
        (i) => i.field === "project",
      ),
    ).toBe(true);
  });
  it("validates completion mappings and duplicate keys", () => {
    const p = definition();
    expect(projectDefinition.safeParse(p).success).toBe(true);
    expect(projectIssues(p)).toEqual([]);
    p.outcomes[0]!.requiredCriteria = ["missing"];
    expect(projectIssues(p)).toContain("mapping");
    p.criteria.push(p.criteria[0]!);
    expect(projectIssues(p)).toContain("duplicate");
  });
  it("requires every criterion exactly once and mandatory met plus artifact", () => {
    const p = definition(),
      results = [
        { id: "c1", result: "met" as const, feedback: "" },
        { id: "c2", result: "not-observed" as const, feedback: "" },
      ];
    expect(attainedOutcomes(p, results, true)).toHaveLength(1);
    expect(attainedOutcomes(p, results, false)).toEqual([]);
    for (const result of ["partial", "not-met", "not-observed"] as const)
      expect(
        attainedOutcomes(p, [{ ...results[0]!, result }, results[1]!], true),
      ).toEqual([]);
    expect(attainedOutcomes(p, [results[0]!, results[0]!], true)).toEqual([]);
    expect(
      attainedOutcomes(
        p,
        [...results, { id: "extra", result: "met", feedback: "" }],
        true,
      ),
    ).toEqual([]);
  });
  it("pins full commit IDs and rejects extra submission properties", () => {
    const base = {
      repository: "https://example.test/repo",
      commit: "a".repeat(40),
      milestones: [{ id: "m1", evidence: "Explain" }],
      assetIds: [],
    };
    expect(projectSubmission.safeParse(base).success).toBe(true);
    expect(
      projectSubmission.safeParse({ ...base, commit: "abcd123" }).success,
    ).toBe(false);
    expect(
      projectSubmission.safeParse({ ...base, ownerUid: "other" }).success,
    ).toBe(false);
  });
  it("denies expired and wrong scope grants and bounded delegation", () => {
    const g = {
      active: true,
      permissions: ["project-review"] as ["project-review"],
      tracks: ["dsa"],
      orgs: ["org-one"],
      expiresAtMs: 10000,
      revision: 1,
    };
    expect(managementGrant.safeParse(g).success).toBe(true);
    expect(grantAllows(g, "project-review", "dsa", undefined, 9999)).toBe(true);
    expect(grantAllows(g, "project-review", "other", undefined, 9999)).toBe(
      false,
    );
    expect(grantAllows(g, "project-review", "dsa", undefined, 10000)).toBe(
      false,
    );
    expect(canDelegate(g, { ...g, tracks: ["*"] })).toBe(false);
    expect(canDelegate(g, { ...g, expiresAtMs: 10001 })).toBe(false);
  });
  it("does not accept public arbitrary destinations or duplicate navigation", () => {
    expect(siteConfig.safeParse(defaultSiteConfig).success).toBe(true);
    expect(
      siteConfig.safeParse({
        ...defaultSiteConfig,
        navigation: [
          { label: { vi: "X", en: "X" }, path: "javascript:alert(1)" },
        ],
      }).success,
    ).toBe(false);
    expect(
      siteConfig.safeParse({
        ...defaultSiteConfig,
        navigation: [
          defaultSiteConfig.navigation[0],
          defaultSiteConfig.navigation[0],
        ],
      }).success,
    ).toBe(false);
  });
  it("requires private template questions and truthful total duration", () => {
    const q = {
      ...emptyInterview("template"),
      title: "Template",
      role: "Engineer",
      instructions: "Explain",
      allowedTools: "Notes",
      aiPolicy: "No AI",
      rights: "Original",
      criteria: [{ id: "c1", title: "Reasoning", description: "Explain" }],
      rounds: [
        {
          id: "r1",
          title: "Round",
          durationMinutes: 50,
          questionKeys: ["q--1"],
        },
      ],
    };
    expect(interviewReady(q)).toBe(false);
    q.durationMinutes = 60;
    expect(interviewReady(q)).toBe(true);
    q.rounds[0]!.questionKeys = [];
    expect(interviewReady(q)).toBe(false);
  });
  it("checks bounded file bytes and rejects active markup or fake MIME", () => {
    expect(validAssetBytes(Buffer.from("Original text"), "text/plain")).toBe(
      true,
    );
    for (const s of ["<html><script>bad</script>", "<svg/>", "a\0b"])
      expect(validAssetBytes(Buffer.from(s), "text/plain")).toBe(false);
    expect(validAssetBytes(Buffer.from("not a PNG"), "image/png")).toBe(false);
    expect(
      validAssetBytes(Buffer.alloc(2 * 1024 * 1024 + 1), "text/plain"),
    ).toBe(false);
    expect(validAssetBytes(Buffer.from("%PDF-1.7\n"), "application/pdf")).toBe(
      true,
    );
  });
});

import {
  selectCommand,
  refreshConfirmed,
} from "../../apps/web/src/studio/components/command-state";
it("retries the original uncertain request and applies its original view callback", async () => {
  const calls: string[] = [],
    old = {
      name: "saveOld",
      data: { requestId: "unchanged", title: "Original" },
      success: () => {
        calls.push("old");
      },
    },
    next = {
      name: "saveNew",
      data: { requestId: "new" },
      success: () => {
        calls.push("new");
      },
    };
  const retry = selectCommand(old, true, next);
  expect(retry).toBe(old);
  expect(retry.data.requestId).toBe("unchanged");
  expect(await refreshConfirmed(retry, {})).toBe(true);
  expect(calls).toEqual(["old"]);
  expect(selectCommand(null, false, next)).toBe(next);
});
it("keeps confirmed transport separate from a failing refresh callback", async () => {
  let attempts = 0;
  const command = {
    name: "save",
    data: { requestId: "once" },
    success: () => {
      throw Error("view failure");
    },
  };
  attempts++;
  expect(await refreshConfirmed(command, { revision: 2 })).toBe(false);
  expect(attempts).toBe(1);
});

describe("project work identity compatibility", () => {
  const longA = { id: `${"p".repeat(60)}A`, revision: 1 };
  const longB = { ...longA, id: `${"p".repeat(60)}B` };
  const record = (id: string, p = longA) => ({
    work: { id, versionKey: `${p.id}--${p.revision}` },
    items: [{ id: "preserved-attempt" }],
  });
  it("preserves short keys through the60-character boundary and largest safe revision", async () => {
    for (const id of ["a", "p".repeat(60)]) {
      const p = { id, revision: Number.MAX_SAFE_INTEGER };
      expect(await canonicalProjectWorkId(p)).toBe(`${id}-v${p.revision}`);
      expect(studioId.safeParse(await canonicalProjectWorkId(p)).success).toBe(
        true,
      );
    }
  });
  it("hashes the complete long publication and version into bounded distinct IDs", async () => {
    const key = await canonicalProjectWorkId(longA);
    expect(key).toBe(
      `p-${createHash("sha256")
        .update(JSON.stringify([longA.id, 1]))
        .digest("hex")}`,
    );
    expect(key).toHaveLength(66);
    expect(studioId.safeParse(key).success).toBe(true);
    expect(await canonicalProjectWorkId(longA)).toBe(key);
    expect(await canonicalProjectWorkId(longB)).not.toBe(key);
    expect(await canonicalProjectWorkId({ ...longA, revision: 2 })).not.toBe(
      key,
    );
    expect(legacyProjectWorkId(longA)).toBe(legacyProjectWorkId(longB));
  });
  it("rejects invalid publication IDs and unsafe or nonpositive revisions before reading", async () => {
    for (const p of [
      { id: "", revision: 1 },
      { id: "x".repeat(81), revision: 1 },
      { id: "a/b", revision: 1 },
      { id: "x", revision: 0 },
      { id: "x", revision: -1 },
      { id: "x", revision: 1.5 },
      { id: "x", revision: Number.MAX_SAFE_INTEGER + 1 },
      { id: "x", revision: Infinity },
    ]) {
      const read = vi.fn();
      await expect(resolveProjectWorkIdentity(p, read)).rejects.toThrow();
      expect(read).not.toHaveBeenCalled();
    }
  });
  it("chooses verified canonical work before any legacy work", async () => {
    const id = await canonicalProjectWorkId(longA),
      detail = record(id);
    const read = vi.fn().mockResolvedValue(detail);
    expect(await resolveProjectWorkIdentity(longA, read)).toEqual({
      id,
      detail,
    });
    expect(read.mock.calls).toEqual([[id]]);
  });
  it("reuses matching legacy work without copying or losing its history", async () => {
    const canonical = await canonicalProjectWorkId(longA),
      id = legacyProjectWorkId(longA),
      detail = record(id);
    const read = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(detail);
    const resolved = await resolveProjectWorkIdentity(longA, read);
    expect(resolved.id).toBe(id);
    expect(resolved.detail).toBe(detail);
    expect(read.mock.calls).toEqual([[canonical], [id]]);
  });
  it("separates a legacy record belonging to another full publication or revision", async () => {
    const id = await canonicalProjectWorkId(longB),
      legacy = legacyProjectWorkId(longB);
    for (const other of [longA, { ...longB, revision: 2 }]) {
      const read = vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(record(legacy, other));
      expect(await resolveProjectWorkIdentity(longB, read)).toEqual({
        id,
        detail: null,
      });
      expect(read).toHaveBeenCalledTimes(2);
    }
  });
  it("fails closed on wrong canonical version or returned key and never falls back", async () => {
    const id = await canonicalProjectWorkId(longB);
    for (const detail of [record(id), record("different-key", longB)]) {
      const read = vi.fn().mockResolvedValue(detail);
      await expect(resolveProjectWorkIdentity(longB, read)).rejects.toThrow(
        "identity mismatch",
      );
      expect(read).toHaveBeenCalledTimes(1);
    }
  });
  it("propagates permission and transport errors from either lookup", async () => {
    for (const code of [
      "functions/permission-denied",
      "functions/unavailable",
      "functions/unauthenticated",
    ]) {
      const error = Object.assign(new Error("Unavailable test reader"), {
        code,
      });
      const first = vi.fn().mockRejectedValue(error);
      await expect(resolveProjectWorkIdentity(longA, first)).rejects.toBe(
        error,
      );
      expect(first).toHaveBeenCalledTimes(1);
      const second = vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockRejectedValueOnce(error);
      await expect(resolveProjectWorkIdentity(longA, second)).rejects.toBe(
        error,
      );
      expect(second).toHaveBeenCalledTimes(2);
    }
  });
  it("treats authoritative missing records as a fresh canonical selection", async () => {
    const read = vi.fn().mockResolvedValue(null),
      id = await canonicalProjectWorkId(longA);
    expect(await resolveProjectWorkIdentity(longA, read)).toEqual({
      id,
      detail: null,
    });
    expect(read).toHaveBeenCalledTimes(2);
  });
  it("reads short identities once", async () => {
    const p = { id: "project-a", revision: 1 },
      id = legacyProjectWorkId(p),
      detail = record(id, p);
    const read = vi.fn().mockResolvedValue(detail);
    expect(await resolveProjectWorkIdentity(p, read)).toEqual({ id, detail });
    expect(read.mock.calls).toEqual([[id]]);
  });
  it("does not fall back to a colliding key when WebCrypto is unavailable", async () => {
    const read = vi.fn();
    vi.stubGlobal("crypto", undefined);
    try {
      await expect(resolveProjectWorkIdentity(longA, read)).rejects.toThrow();
      expect(read).not.toHaveBeenCalled();
      expect(await canonicalProjectWorkId({ id: "short", revision: 1 })).toBe(
        "short-v1",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
