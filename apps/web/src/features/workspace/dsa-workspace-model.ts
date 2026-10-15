import {
  ALGORITHM_LANGUAGES,
  SEMANTIC_LANGUAGES,
  canonicalPublicJson,
  hashPublicArtifact,
  parseDsaPublicArtifact,
  parseDsaReaderBinding,
  type DsaLanguage,
  type DsaPublicArtifact,
  type DsaReaderBinding,
  type PublicDigest,
} from "../../../../../content/original/dsa/public-index-contract";
import { draftKey } from "./drafts";

export const DSA_REVIEW_ACTIONS = Object.freeze({
  run: false,
  submit: false,
  cloudSync: false,
  historyQuery: false,
} as const);
export const DSA_READER_TABS = ["question", "solution", "submissions"] as const;
export const DSA_REVIEW_LOAD_TIMEOUT_MS = 15000;
export type DsaReaderTab = (typeof DSA_READER_TABS)[number];
export type DsaReviewLoader = (binding: DsaReaderBinding) => Promise<unknown>;
export type DsaReviewLoad =
  | Readonly<{ status: "ready"; artifact: DsaPublicArtifact }>
  | Readonly<{ status: "error"; retryable: boolean }>;

export function supportedDsaLanguages(artifact: DsaPublicArtifact): readonly DsaLanguage[] {
  return artifact.interface === "json-solve-v1" ? ALGORITHM_LANGUAGES : SEMANTIC_LANGUAGES;
}
export function isSupportedDsaLanguage(artifact: DsaPublicArtifact, value: string): value is DsaLanguage {
  return supportedDsaLanguages(artifact).some(language => language === value);
}
export function dsaStarter(artifact: DsaPublicArtifact, language: DsaLanguage): string | null {
  if (!isSupportedDsaLanguage(artifact, language)) return null;
  return artifact.interface === "json-solve-v1"
    ? artifact.starters[language]
    : artifact.starters[language as "javascript" | "typescript"];
}
export function readerBindingKey(raw: unknown): string | null {
  try {
    const b = parseDsaReaderBinding(raw);
    return canonicalPublicJson(b);
  } catch {
    return null;
  }
}
/** Local identity only. The caller supplies its current owner; this grants no account access. */
export function reviewDraftIdentity(owner: string, revision: string, language: DsaLanguage) {
  const previewRevision = `review-${revision}`;
  return Object.freeze({
    revision: previewRevision,
    key: draftKey(owner, previewRevision, language),
    editorPath: [owner, previewRevision, language].map(encodeURIComponent).join("/"),
  });
}
export function nextDsaTab(current: DsaReaderTab, key: string): DsaReaderTab | null {
  const index = DSA_READER_TABS.indexOf(current);
  if (key === "Home") return DSA_READER_TABS[0];
  if (key === "End") return DSA_READER_TABS[2];
  if (key !== "ArrowLeft" && key !== "ArrowRight") return null;
  const direction = key === "ArrowRight" ? 1 : -1;
  return DSA_READER_TABS[(index + direction + DSA_READER_TABS.length) % DSA_READER_TABS.length]!;
}
export function clampDsaPane(value: number): number {
  return Number.isFinite(value) ? Math.min(70, Math.max(30, value)) : 50;
}
export function dsaPaneKey(value: number, key: string): number | null {
  if (key === "Home") return 30;
  if (key === "End") return 70;
  if (key === "ArrowLeft") return clampDsaPane(value - 2);
  if (key === "ArrowRight") return clampDsaPane(value + 2);
  return null;
}
export function dsaExecutionShortcut(event: {
  key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean;
  altKey: boolean; isComposing: boolean;
}): "run" | "submit" | null {
  if (event.isComposing || event.altKey || event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return null;
  return event.shiftKey ? "submit" : "run";
}
/** Prevent an old successful load from mounting an editor before the next effect starts. */
export function isCurrentDsaLoad(loadedKey: string, requestedKey: string): boolean {
  return loadedKey === requestedKey;
}

/** The normal loader is already verified. Recheck the injected boundary before mounting an editor. */
export async function resolveDsaReviewArtifact(
  rawBinding: unknown,
  load: DsaReviewLoader,
  digest?: PublicDigest,
): Promise<DsaReviewLoad> {
  let binding: DsaReaderBinding;
  try { binding = parseDsaReaderBinding(rawBinding); }
  catch { return { status: "error", retryable: false }; }
  let raw: unknown;
  try { raw = await load(binding); }
  catch { return { status: "error", retryable: true }; }
  try {
    // Reject getters, non-data values and oversized results before reading fields.
    const result = JSON.parse(canonicalPublicJson(raw, 300000, 140000)) as Record<string, unknown>;
    if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "error", retryable: false };
    if (result.ok === false) {
      return { status: "error", retryable: result.error === "IMPORT_FAILED" || result.error === "HASH_VERIFICATION_UNAVAILABLE" };
    }
    if (result.ok !== true || result.stage !== "DRAFT" || result.publicationState !== "UNPUBLISHED" ||
      Object.keys(result).sort().join(",") !== "artifact,binding,ok,publicationState,stage" ||
      readerBindingKey(result.binding) !== readerBindingKey(binding)) return { status: "error", retryable: false };
    const artifact = parseDsaPublicArtifact(result.artifact);
    if (artifact.slug !== binding.slug || artifact.revision !== binding.revision || artifact.interface !== binding.interface) {
      return { status: "error", retryable: false };
    }
    let actualHash: string;
    try { actualHash = await hashPublicArtifact(artifact, digest); }
    catch { return { status: "error", retryable: true }; }
    return actualHash === binding.publicArtifactHash
      ? { status: "ready", artifact }
      : { status: "error", retryable: false };
  } catch {
    return { status: "error", retryable: false };
  }
}
