import { trackAction, trackOutcome } from "../../analytics";
import { useRef, useState } from "react";
import { text, useLanguage } from "../../i18n";
import { useSession } from "../../session";
import { changeProgress, getLearnerDashboard } from "./api";
import { useLearnerData } from "./useLearnerData";
import { canonicalPracticeSlug } from "../../../../../packages/domain/src/progress";
import type {
  PracticeEntry,
  PracticeStatus,
} from "../../../../../packages/contracts/src/progress";
import { StateNotice } from "./StateNotice";
import "./learner.css";
export const practiceLabels = {
  NOT_STARTED: text("Chưa bắt đầu", "Not started"),
  LEARNING: text("Đang học", "Learning"),
  PRACTICED: text("Đã luyện · Tự ghi nhận", "Practiced · Self-reported"),
  NEEDS_REVIEW: text("Cần ôn", "Needs review"),
};
export function PracticeSelect({
  slug,
  title,
  entry,
  refresh,
}: {
  slug: string;
  title: string;
  entry?: PracticeEntry;
  refresh: () => Promise<boolean>;
}) {
  const { t } = useLanguage(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [success, setSuccess] = useState(false),
    [reloadRequired, setReloadRequired] = useState(false),
    lock = useRef(false),
    intent = useRef<{ status: PracticeStatus; revision: number } | null>(null),
    [pending, setPending] = useState<PracticeStatus | null>(null);
  async function save(status: PracticeStatus) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setSuccess(false);
    setPending(status);
    trackAction("progress_intent");
    intent.current ??= { status, revision: entry?.revision ?? 0 };
    try {
      const result = await changeProgress({
        action: "practice",
        catalogVersion: "dsa-v1",
        slug: canonicalPracticeSlug(slug),
        status: intent.current.status,
        expectedRevision: intent.current.revision,
      });
      if (result.saved && result.changed) trackOutcome("progress_saved", intent.current.status);
      setSuccess(true);
      setReloadRequired(true);
      if (await refresh()) {
        intent.current = null;
        setPending(null);
        setReloadRequired(false);
      }
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function latest() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setReloadRequired(true);
    try {
      if (await refresh()) {
        setPending(null);
        intent.current = null;
        setError(null);
        setReloadRequired(false);
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="learner-status-control">
      <label>
        <span className="sr-only">
          {t(text("Tiến độ tự ghi nhận", "Self-reported progress"))} · {title}
        </span>
        <select
          aria-label={`${t(text("Tiến độ tự ghi nhận", "Self-reported progress"))} · ${title}`}
          disabled={busy || !!pending || reloadRequired}
          value={entry?.status ?? "NOT_STARTED"}
          onChange={(e) => void save(e.target.value as PracticeStatus)}
        >
          {Object.entries(practiceLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
        </select>
      </label>
      <StateNotice
        loading={busy}
        error={error}
        retry={
          pending &&
          !reloadRequired &&
          ![
            "functions/aborted",
            "functions/invalid-argument",
            "functions/permission-denied",
            "functions/unauthenticated",
            "functions/already-exists",
          ].includes((error as { code?: string })?.code ?? "")
            ? () => void save(pending)
            : undefined
        }
      />
      {(reloadRequired ||
        (error as { code?: string })?.code === "functions/aborted") && (
        <button disabled={busy} onClick={() => void latest()}>
          {t(text("Tải tiến độ mới", "Load latest progress"))}
        </button>
      )}
      {success && (
        <span className="sr-only" role="status">
          {t(text("Đã lưu thay đổi.", "Changes saved."))}
        </span>
      )}
    </div>
  );
}
export default function PracticeStatusControl({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const user = useSession(),
    resource = useLearnerData(getLearnerDashboard);
  if (!user || user.isAnonymous) return null;
  return (
    <div className="learner-inline">
      <StateNotice
        loading={resource.loading && !resource.data}
        error={resource.error}
        retry={() => void resource.reload()}
      />
      {resource.data && (
        <PracticeSelect
          slug={slug}
          title={title}
          entry={resource.data.statuses[canonicalPracticeSlug(slug)]}
          refresh={resource.reload}
        />
      )}
    </div>
  );
}
