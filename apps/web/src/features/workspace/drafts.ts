export type LocalDraft = {
  source: string;
  revision: number;
  updatedAt: number;
};

// Preferences must never prevent an editable draft when browser storage is denied.
export function prefersTextarea(): boolean {
  try {
    return localStorage.getItem("satsuniccode.editor") === "textarea";
  } catch {
    return true;
  }
}
export function storeEditorPreference(textarea: boolean): void {
  try {
    localStorage.setItem(
      "satsuniccode.editor",
      textarea ? "textarea" : "monaco",
    );
  } catch {
    // The choice remains effective for this mounted workspace.
  }
}
export function draftKey(owner: string, problem: string, language: string) {
  return `satsuniccode.draft.v1:${encodeURIComponent(owner)}:${encodeURIComponent(problem)}:${encodeURIComponent(language)}`;
}
export function parseDraft(raw: string | null): LocalDraft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    return typeof draft.source === "string" &&
      draft.source.length <= 100000 &&
      Number.isSafeInteger(draft.revision) &&
      draft.revision >= 0 &&
      typeof draft.updatedAt === "number" &&
      Number.isFinite(draft.updatedAt)
      ? draft
      : null;
  } catch {
    return null;
  }
}

// Page-session recovery is isolated by the same full owner/problem/language key.
// Never evict an unsaved buffer. At capacity, reject a new edit instead of losing earlier code.
const pageDrafts = new Map<string, { draft: LocalDraft; durable: boolean }>();
export function rememberDeviceDraft(
  key: string,
  draft: LocalDraft,
  durable = false,
): boolean {
  if (draft.source.length > 100000) return false;
  if (!pageDrafts.has(key) && pageDrafts.size >= 32) {
    const evictable = [...pageDrafts].find(([candidate, value]) => {
      if (!value.durable) return false;
      try {
        if (
          parseDraft(localStorage.getItem(candidate))?.source ===
          value.draft.source
        )
          return true;
      } catch {
        // A previously saved key may no longer be readable or still contain this code.
      }
      value.durable = false;
      return false;
    })?.[0];
    if (!evictable) return false;
    pageDrafts.delete(evictable);
  }
  pageDrafts.set(key, { draft, durable });
  return true;
}
export function invalidateDeviceDraft(key: string) {
  const entry = pageDrafts.get(key);
  if (entry) entry.durable = false;
}
export function readDeviceDraft(key: string) {
  let saved: LocalDraft | null = null,
    recovery: LocalDraft | null = null;
  let blocked = false;
  try {
    saved = parseDraft(localStorage.getItem(key));
  } catch {
    blocked = true;
  }
  try {
    recovery = parseDraft(sessionStorage.getItem(`${key}:recovery`));
  } catch {
    blocked = true;
  }
  const memory = pageDrafts.get(key);
  if (memory && (!saved || saved.source !== memory.draft.source))
    memory.durable = false;
  return { saved, recovery: memory?.draft ?? recovery, blocked };
}
export function parseCloudDraft(
  data: unknown,
  problemRevision: string,
  language: string,
) {
  if (data === undefined) return { revision: null, source: "" };
  if (!data || typeof data !== "object") throw Error("INVALID_DRAFT");
  const value = data as Record<string, unknown>;
  if (
    typeof value.source !== "string" ||
    value.source.length > 100000 ||
    !Number.isSafeInteger(value.revision) ||
    (value.revision as number) < 0 ||
    value.language !== language ||
    value.challengeRevision !== problemRevision ||
    value.context !== "learning"
  )
    throw Error("INVALID_DRAFT");
  return { revision: value.revision as number, source: value.source };
}
