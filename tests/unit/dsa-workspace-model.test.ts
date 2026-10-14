import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import catalog from "../../content/reference/neetcode-catalog.json";
import stableIds from "../../content/original/dsa/ids.json";
import { arraysA } from "../../content/original/dsa/arrays-a";
import { javascript } from "../../content/original/js/public";
import {
  PUBLIC_ARTIFACT_HASH_FORMAT, hashPublicArtifact,
  parseDsaPublicArtifact, type DsaPublicArtifact, type DsaReaderBinding,
  type PublicDigest,
} from "../../content/original/dsa/public-index-contract";
import { draftKey } from "../../apps/web/src/features/workspace/drafts";
import {
  DSA_REVIEW_ACTIONS, clampDsaPane, dsaExecutionShortcut, dsaPaneKey,
  dsaStarter, isCurrentDsaLoad, isSupportedDsaLanguage, nextDsaTab,
  readerBindingKey, resolveDsaReviewArtifact, reviewDraftIdentity, supportedDsaLanguages,
} from "../../apps/web/src/features/workspace/dsa-workspace-model";

const digest: PublicDigest = async bytes => createHash("sha256").update(bytes).digest("hex");
const parsedOriginal = parseDsaPublicArtifact(arraysA[0]);
if (parsedOriginal.interface !== "json-solve-v1") throw new Error("Expected the real algorithm fixture");
const original = parsedOriginal;
const bilingual = (value: string) => ({ en: value, vi: value });
const native = parseDsaPublicArtifact(javascript[0]);
async function binding(artifact: DsaPublicArtifact = original): Promise<DsaReaderBinding> {
  return { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
    hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT, publicArtifactHash: await hashPublicArtifact(artifact, digest) };
}
const success = (artifact: DsaPublicArtifact, b: DsaReaderBinding) => ({
  ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED", binding: b, artifact,
});

describe("authored DSA preview integrity", () => {
  it("accepts current data only after hashing the whole public artifact", async () => {
    const b = await binding();
    const result = await resolveDsaReviewArtifact(b, async requested => success(original, requested), digest);
    expect(result.status).toBe("ready");
    if (result.status === "ready") {
      expect(Object.isFrozen(result.artifact)).toBe(true);
      expect(result.artifact.examples[1]).toEqual({ input: { values: [-1, 0, 2] }, output: false });
      expect(result.artifact.examples[2]).toEqual({ input: { values: [] }, output: false });
    }
  });
  it("rejects changed statements, examples and starters even with the original claimed binding", async () => {
    const b = await binding();
    const variants = [
      { ...original, statement: bilingual("Changed contract") },
      { ...original, examples: original.examples.map((example, i) => i ? example : { ...example, output: false }) },
      { ...original, starters: { ...original.starters, javascript: "export function solve() { return true; }" } },
    ];
    for (const artifact of variants) {
      expect(await resolveDsaReviewArtifact(b, async () => success(artifact, b), digest)).toEqual({ status: "error", retryable: false });
    }
  });
  it("rejects publication promotion, different identities, forged availability and extra result fields", async () => {
    const b = await binding();
    for (const raw of [
      { ...success(original, b), stage: "PUBLISHED" },
      { ...success(original, b), publicationState: "PUBLISHED" },
      success({ ...original, gradingAvailable: true } as unknown as DsaPublicArtifact, b),
      success({ ...original, revision: "dsa-001-v2" }, b),
      success(original, { ...b, publicArtifactHash: "f".repeat(64) }),
      { ...success(original, b), runEnabled: true },
    ]) expect(await resolveDsaReviewArtifact(b, async () => raw, digest)).toEqual({ status: "error", retryable: false });
  });
  it("does not load an invalid binding, execute a getter, or mount corrupt data", async () => {
    const load = vi.fn(async () => ({}));
    expect(await resolveDsaReviewArtifact({ revision: "latest" }, load, digest)).toEqual({ status: "error", retryable: false });
    expect(load).not.toHaveBeenCalled();
    const b = await binding();
    const getter = vi.fn(() => original);
    const poisoned = Object.defineProperty({ ...success(original, b) }, "artifact", { get: getter, enumerable: true });
    expect(await resolveDsaReviewArtifact(b, async () => poisoned, digest)).toEqual({ status: "error", retryable: false });
    expect(getter).not.toHaveBeenCalled();
    expect(await resolveDsaReviewArtifact(b, async () => null, digest)).toEqual({ status: "error", retryable: false });
  });
  it("offers only read-only retry for a failed import/hash service and keeps unknown versions closed", async () => {
    const b = await binding();
    for (const error of ["IMPORT_FAILED", "HASH_VERIFICATION_UNAVAILABLE"]) {
      expect(await resolveDsaReviewArtifact(b, async () => ({ ok: false, error }), digest)).toEqual({ status: "error", retryable: true });
    }
    expect(await resolveDsaReviewArtifact(b, async () => { throw new Error("network"); }, digest)).toEqual({ status: "error", retryable: true });
    expect(await resolveDsaReviewArtifact(b, async () => success(original, b), async () => { throw new Error("crypto unavailable"); })).toEqual({ status: "error", retryable: true });
    expect(await resolveDsaReviewArtifact(b, async () => ({ ok: false, error: "UNKNOWN_REVISION" }), digest)).toEqual({ status: "error", retryable: false });
  });
  it("keys every binding field and prevents the preceding owner or revision from appearing as current", async () => {
    const b = await binding();
    const key = readerBindingKey(b)!;
    for (const changed of [ { ...b, revision: "dsa-001-v2" }, { ...b, publicArtifactHash: "f".repeat(64) }, { ...b, slug: "another-problem" } ]) {
      expect(readerBindingKey(changed)).not.toBe(key);
      expect(isCurrentDsaLoad(JSON.stringify(["owner-a", key]), JSON.stringify(["owner-a", readerBindingKey(changed)]))).toBe(false);
    }
    expect(isCurrentDsaLoad(JSON.stringify(["owner-a", key]), JSON.stringify(["owner-b", key]))).toBe(false);
    expect(isCurrentDsaLoad(key, key)).toBe(true);
  });
});

describe("review languages and retained drafts", () => {
  it("supports four JSON starters and only real JS/TS entrypoints for native display", () => {
    expect(supportedDsaLanguages(original)).toEqual(["python", "javascript", "typescript", "java"]);
    expect(supportedDsaLanguages(native)).toEqual(["javascript", "typescript"]);
    expect(dsaStarter(native, "python")).toBeNull();
    expect(dsaStarter(native, "java")).toBeNull();
    expect(isSupportedDsaLanguage(native, "javascript")).toBe(true);
    expect(isSupportedDsaLanguage(native, "python")).toBe(false);
    expect(dsaStarter(native, "typescript")).toContain("createHelloWorld");
  });
  it("accepts every real native public entry without replacing its actual starter signature", () => {
    expect(javascript).toHaveLength(30);
    for (const entry of javascript) {
      const artifact = parseDsaPublicArtifact(entry);
      expect(artifact.interface).toBe("js-semantics-v1");
      for (const language of ["javascript", "typescript"] as const) expect(dsaStarter(artifact, language)).toBe(entry.starters[language]);
      expect(artifact.examples).toHaveLength(3);
      expect(dsaStarter(artifact, "python")).toBeNull();
    }
  });
  it("isolates review keys from every450 reference scope, including JS-topic Python/Java", () => {
    expect(catalog).toHaveLength(450);
    for (const problem of catalog) {
      const revision = stableIds[problem.slug as keyof typeof stableIds];
      expect(revision).toBeTruthy();
      for (const language of ["python", "javascript", "typescript", "java"] as const) {
        const preview = reviewDraftIdentity("guest", revision, language);
        expect(preview.key).not.toBe(draftKey("guest", `${problem.slug}-v1`, language));
        expect(preview.revision).toBe(`review-${revision}`);
      }
    }
  });
  it("keeps owner/revision/language boundaries and all special legacy keys without a locale key", () => {
    const identity = reviewDraftIdentity("owner/a:b", "dsa-001-v1", "python");
    expect(identity.key).not.toBe(reviewDraftIdentity("owner-b", "dsa-001-v1", "python").key);
    expect(identity.key).not.toBe(reviewDraftIdentity("owner/a:b", "dsa-001-v2", "python").key);
    expect(identity.key).not.toBe(reviewDraftIdentity("owner/a:b", "dsa-001-v1", "java").key);
    expect(identity.editorPath).toBe("owner%2Fa%3Ab/review-dsa-001-v1/python");
    for (const legacy of ["contains-duplicate-v1", "duplicate-check-v1", "peak-requests-v1", "studio-id--revision", "dsa-001-v1"]) {
      expect(identity.key).not.toBe(draftKey("owner/a:b", legacy, "python"));
    }
    expect(Object.keys(identity).sort()).toEqual(["editorPath", "key", "revision"]);
  });
});

describe("keyboard and preview action boundary", () => {
  it("keeps every side effect closed and immutable", () => {
    expect(DSA_REVIEW_ACTIONS).toEqual({ run: false, submit: false, cloudSync: false, historyQuery: false });
    expect(Object.isFrozen(DSA_REVIEW_ACTIONS)).toBe(true);
  });
  it("recognizes disabled shortcuts without swallowing composition, ordinary Enter or Alt variants", () => {
    const event = { key: "Enter", ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, isComposing: false };
    expect(dsaExecutionShortcut(event)).toBe("run");
    expect(dsaExecutionShortcut({ ...event, shiftKey: true })).toBe("submit");
    expect(dsaExecutionShortcut({ ...event, ctrlKey: false, metaKey: true })).toBe("run");
    for (const change of [{ isComposing: true }, { altKey: true }, { ctrlKey: false }, { key: "a" }]) expect(dsaExecutionShortcut({ ...event, ...change })).toBeNull();
  });
  it("wraps tabs, supports endpoints and bounds pointer/keyboard pane sizes", () => {
    expect(nextDsaTab("question", "ArrowLeft")).toBe("submissions");
    expect(nextDsaTab("submissions", "ArrowRight")).toBe("question");
    expect(nextDsaTab("solution", "Home")).toBe("question");
    expect(nextDsaTab("question", "End")).toBe("submissions");
    expect(nextDsaTab("question", "Enter")).toBeNull();
    expect(dsaPaneKey(30, "ArrowLeft")).toBe(30);
    expect(dsaPaneKey(70, "ArrowRight")).toBe(70);
    expect(dsaPaneKey(50, "Home")).toBe(30);
    expect(dsaPaneKey(50, "End")).toBe(70);
    expect(dsaPaneKey(50, "Tab")).toBeNull();
    expect(clampDsaPane(-1)).toBe(30);
    expect(clampDsaPane(1000)).toBe(70);
    expect(clampDsaPane(Number.NaN)).toBe(50);
  });
});
