import {
  parseDsaMetadata,
  studioDsaCommand,
} from "../../packages/domain/src/studio-dsa";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import type { EditorialManifest } from "../../apps/web/src/studio/dsa-publishing-manifest";
import { selectEditorialBatchActions } from "../../apps/web/src/studio/dsa-publishing-batch";
const mocks = vi.hoisted(() => ({
  owner: vi.fn(),
  change: vi.fn(),
  journal: vi.fn(),
  actor: "",
}));
vi.mock("../../apps/web/src/studio/dsa-publishing-client", () => ({
  assertEditorialOwner: mocks.owner,
  changeBound: mocks.change,
  editorialDetail: vi.fn(),
}));
vi.mock("../../apps/web/src/firebase", () => ({
  auth: { app: { options: { projectId: "demo-canary-local" } } },
}));
vi.mock("../../apps/web/src/studio/dsa-publishing-journal", () => ({
  readEditorialJournal: mocks.journal,
  acknowledgeEditorialCommand: vi.fn(),
  beginEditorialCommand: vi.fn(),
  fenceEditorialRetry: vi.fn(),
}));
vi.mock("../../apps/web/src/studio/dsa-publishing-preflight", () => ({
  assertEditorialPreflight: vi.fn(),
}));
vi.mock("../../apps/web/src/features/workspace/dsa-public-loader", () => ({
  loadDsaPublicArtifact: vi.fn(),
}));
vi.mock("../../apps/web/src/studio/dsa-publishing-readback", () => ({
  verifyEditorialPublicPair: vi.fn(),
}));
vi.mock(
  "../../apps/web/src/studio/dsa-publishing-manifest",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../apps/web/src/studio/dsa-publishing-manifest")
      >();
    return {
      ...actual,
      sha256: (value: string | Uint8Array) =>
        value === "unit-owner"
          ? Promise.resolve(mocks.actor)
          : actual.sha256(value),
    };
  },
);
import { sha256 } from "../../apps/web/src/studio/dsa-publishing-manifest";
import { runEditorialBatch } from "../../apps/web/src/studio/dsa-publishing-session";
const bytes = readFileSync(
  "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
  "utf8",
);
const manifest = () => JSON.parse(bytes) as EditorialManifest;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.owner.mockImplementation((uid: string) => {
    if (uid !== "unit-owner") throw Error("EDITORIAL_SESSION_CHANGED");
  });
  vi.stubGlobal("document", { visibilityState: "visible" });
  vi.stubGlobal("navigator", {
    locks: {
      request: async (
        _key: string,
        _options: unknown,
        run: (lock: object) => unknown,
      ) => run({}),
    },
  });
});
for (const role of [
  "author-editor",
  "independent-reviewer-publisher",
] as const) {
  test(`${role}: exact four original commands for first VI/EN pair, stable order and UUID`, () => {
    const m = manifest(),
      before = JSON.stringify(m),
      actor = m.actorMapping.find((a) => a.role === role)!.uidSha256;
    const selected = selectEditorialBatchActions(m, actor, "first-pair");
    expect(selected).toHaveLength(4);
    const first = m.records[0]!.input.slug,
      pair = m.records.filter((r) => r.input.slug === first);
    expect(new Set(pair.map((r) => r.input.locale))).toEqual(
      new Set(["en", "vi"]),
    );
    expect(
      selected.every(
        (a) => a.actorRole === role && pair.some((r) => r.id === a.command.id),
      ),
    ).toBe(true);
    for (const a of selected)
      expect(
        m.actions.find((x) => x.command.requestId === a.command.requestId),
      ).toBe(a);
    expect(selected.map((a) => a.sequence)).toEqual(
      [...selected.map((a) => a.sequence)].sort((a, b) => a - b),
    );
    expect(JSON.stringify(m)).toBe(before);
    expect(selectEditorialBatchActions(m, actor)).toHaveLength(1800);
  });
  test(`${role}: resume all skips acknowledged originals without new dispatch`, async () => {
    const m = manifest();
    mocks.actor = m.actorMapping.find((a) => a.role === role)!.uidSha256;
    const fingerprints = new Map(
      await Promise.all(
        m.actions.map(
          async (a) =>
            [
              a.command.requestId,
              await sha256(
                JSON.stringify(parseDsaMetadata(studioDsaCommand, a.command)),
              ),
            ] as const,
        ),
      ),
    );
    mocks.journal.mockImplementation(async (_actor: string, id: string) => ({
      state: "acknowledged",
      fingerprint: fingerprints.get(id),
    }));
    const progress = vi.fn();
    await runEditorialBatch(
      "unit-owner",
      m,
      {} as never,
      () => false,
      progress,
    );
    expect(mocks.change).not.toHaveBeenCalled();
    expect(progress).toHaveBeenLastCalledWith(1800, 1800);
    const canaryProgress = vi.fn();
    await runEditorialBatch(
      "unit-owner",
      m,
      {} as never,
      () => false,
      canaryProgress,
      "first-pair",
    );
    expect(canaryProgress).toHaveBeenLastCalledWith(4, 4);
    expect(mocks.change).not.toHaveBeenCalled();
  });
}
test("unknown actor, incomplete pair, duplicate command and invalid scope fail closed", () => {
  const m = manifest(),
    actor = m.actorMapping[0]!.uidSha256;
  expect(() => selectEditorialBatchActions(m, "foreign", "first-pair")).toThrow(
    "EDITORIAL_ACTOR_MISMATCH",
  );
  expect(() =>
    selectEditorialBatchActions(m, actor, "foreign" as never),
  ).toThrow("EDITORIAL_BATCH_SCOPE");
  const missing = manifest();
  missing.records = missing.records.slice(1);
  expect(() =>
    selectEditorialBatchActions(missing, actor, "first-pair"),
  ).toThrow("EDITORIAL_CANARY_PAIR");
  const duplicate = manifest();
  duplicate.actions.push(duplicate.actions[0]!);
  expect(() =>
    selectEditorialBatchActions(duplicate, actor, "first-pair"),
  ).toThrow("EDITORIAL_CANARY_COMMANDS");
});
test("changed session is rejected before lock or dispatch", async () => {
  await expect(
    runEditorialBatch(
      "foreign",
      manifest(),
      {} as never,
      () => false,
      vi.fn(),
      "first-pair",
    ),
  ).rejects.toThrow("EDITORIAL_SESSION_CHANGED");
  expect(mocks.change).not.toHaveBeenCalled();
});

afterEach(() => {
  vi.unstubAllGlobals();
});
