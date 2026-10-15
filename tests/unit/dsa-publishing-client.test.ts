import { describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({
  owner: { uid: "author", isAnonymous: false },
  transport: vi.fn(),
}));
vi.mock("../../apps/web/src/firebase", () => ({
  auth: {
    get currentUser() {
      return state.owner;
    },
  },
}));
vi.mock("../../apps/web/src/studio/api", () => ({ call: state.transport }));
import {
  changeBound,
  editorialDetail,
  parseBoundDetail,
} from "../../apps/web/src/studio/dsa-publishing-client";
import { readFileSync } from "node:fs";
const input = JSON.parse(
  readFileSync(
    "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
    "utf8",
  ),
).records[0].input;
const bound = () => ({
  record: {
    id: "record",
    input,
    revision: 1,
    status: "draft",
    createdBy: "author",
    changedBy: "author",
    createdAtMs: 1,
    changedAtMs: 1,
  },
  previewDependencies: [],
  publications: [],
  publicationsCursor: null,
  dsaPublication: { binding: input.binding, pending: null, current: null },
});
describe("bound existing callable parser and owner fence", () => {
  it.each([
    {
      action: "publish",
      expectedRevision: 3,
      result: { id: "record", revision: 4, status: "approved" },
      code: "CHANGE_PUBLICATION_MISMATCH",
    },
    {
      action: "publish",
      expectedRevision: 3,
      result: {
        id: "record",
        revision: 4,
        status: "approved",
        publication: {
          phase: "ROLLED_BACK",
          pairKey: "contains-duplicate--dsa-001-v1",
          promotionRevision: 1,
        },
      },
      code: "CHANGE_PUBLICATION_MISMATCH",
    },
    {
      action: "submit",
      expectedRevision: 1,
      result: { id: "record", revision: 2, status: "draft" },
      code: "CHANGE_STATUS_MISMATCH",
    },
    {
      action: "publish",
      expectedRevision: 3,
      result: {
        id: "record",
        revision: 4,
        status: "approved",
        publication: {
          phase: "PROMOTED",
          pairKey: "contains-duplicate--dsa-001-v1",
          promotionRevision: 2,
        },
      },
      code: "CHANGE_PUBLICATION_MISMATCH",
    },
  ])(
    "rejects schema-valid wrong action/status/publication context $code",
    async (entry) => {
      state.owner.uid = "author";
      state.transport.mockResolvedValue(entry.result);
      const command = {
        requestId: "12345678-1234-4234-8234-123456789abc",
        id: "record",
        action: entry.action as "publish" | "submit",
        expectedRevision: entry.expectedRevision,
        ...(entry.action === "publish" ? { expectedPromotionRevision: 0 } : {}),
      };
      await expect(changeBound(command, "author")).rejects.toThrow(entry.code);
    },
  );
  it("opens bound record as bound and rejects mismatched identity", async () => {
    state.owner.uid = "author";
    state.transport.mockResolvedValue(bound());
    expect((await editorialDetail("record", "author")).kind).toBe("bound");
    expect(() => parseBoundDetail(bound(), "other")).toThrow(
      "DETAIL_ID_MISMATCH",
    );
  });
  it("never downgrades malformed bound data to legacy", async () => {
    const d = bound();
    d.record.input = { ...input, title: "" };
    state.transport.mockResolvedValue(d);
    await expect(editorialDetail("record", "author")).rejects.toThrow();
  });
  it("forwards promotion CAS and retains STAGED rather than Published", async () => {
    state.transport.mockResolvedValue({
      id: "record",
      revision: 4,
      status: "approved",
      publication: {
        phase: "STAGED",
        pairKey: "contains-duplicate--dsa-001-v1",
        promotionRevision: 0,
      },
    });
    const command = {
      requestId: "12345678-1234-4234-8234-123456789abc",
      id: "record",
      expectedRevision: 3,
      action: "publish" as const,
      expectedPromotionRevision: 0,
    };
    expect((await changeBound(command, "author")).publication?.phase).toBe(
      "STAGED",
    );
    expect(state.transport.mock.lastCall?.[1]).toHaveProperty(
      "expectedPromotionRevision",
      0,
    );
  });
  it("rejects late result after actual owner changes", async () => {
    state.transport.mockImplementationOnce(async () => {
      state.owner.uid = "other";
      return bound();
    });
    await expect(editorialDetail("record", "author")).rejects.toThrow(
      "EDITORIAL_SESSION_CHANGED",
    );
    state.owner.uid = "author";
  });
});
