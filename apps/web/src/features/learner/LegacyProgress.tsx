import { trackAction, trackOutcome } from "../../analytics";
import { useRef, useState } from "react";
import { NavigationLink as Link } from "../../components/NavigationLink";
import { text, useLanguage } from "../../i18n";
import {
  learningTopics,
  learningDestination,
} from "../../../../../packages/domain/src/progress";
import { topicLabels } from "../../../../../packages/domain/src/dsa-catalog";
import type {
  LearningStatus,
  ProgressSummary,
} from "../../../../../packages/contracts/src/progress";
import { changeProgress } from "./api";
import { StateNotice } from "./StateNotice";
const labels = {
  NOT_STARTED: text("Chưa bắt đầu", "Not started"),
  LEARNING: text("Đang học", "Learning"),
  REVIEWED: text("Đã xem lại", "Reviewed"),
  NEEDS_REVIEW: text("Cần ôn lại", "Needs review"),
};
export function TopicStatus({
  topicId,
  data,
  refresh,
}: {
  topicId: string;
  data: ProgressSummary;
  refresh: () => Promise<boolean>;
}) {
  const { t } = useLanguage(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    lock = useRef(false),
    intent = useRef<{ status: LearningStatus; revision: number } | null>(null),
    [success, setSuccess] = useState(false),
    [reloadRequired, setReloadRequired] = useState(false),
    [pending, setPending] = useState<LearningStatus | null>(null);
  const topic = learningTopics.find((t) => t.id === topicId)!;
  async function save(status: LearningStatus) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setSuccess(false);
    setPending(status);
    trackAction("progress_intent");
    intent.current ??= {
      status,
      revision: data.topicRevisions?.[topicId] ?? 0,
    };
    try {
      const result = await changeProgress({
        action: "status",
        topicId,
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
    <div>
      <label>
        <span className="sr-only">
          {t(text("Trạng thái tự ghi nhận", "Self-reported status"))} ·{" "}
          {topic.topic}
        </span>
        <select
          aria-label={`${t(text("Trạng thái tự ghi nhận", "Self-reported status"))} · ${topic.topic}`}
          disabled={busy || !!pending || reloadRequired}
          value={data.statuses[topicId] ?? "NOT_STARTED"}
          onChange={(e) => void save(e.target.value as LearningStatus)}
        >
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {t(l)}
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
        <p role="status">{t(text("Đã lưu thay đổi.", "Changes saved."))}</p>
      )}
    </div>
  );
}
export default function LegacyProgress({
  data,
  refresh,
}: {
  data: ProgressSummary;
  refresh: () => Promise<boolean>;
}) {
  const { t } = useLanguage();
  return (
    <>
      <section className="learner-panel">
        <details>
          <summary>
            {t(text("Tiến độ chủ đề đã lưu", "Saved topic progress"))}
          </summary>
          <p className="muted">
            {t(
              text(
                "Giữ nguyên tiến độ chủ đề của bạn. Các trạng thái này tách biệt với số bài đã luyện.",
                "Your existing topic progress is preserved. These statuses are separate from practiced problem counts.",
              ),
            )}
          </p>
          {learningTopics.map((topic) => (
            <div className="community-topic-row" key={topic.id}>
              <Link
                to={`/roadmaps/dsa?topic=${encodeURIComponent(topic.topic)}`}
              >
                {t(topicLabels[topic.topic]!)}
              </Link>
              <TopicStatus topicId={topic.id} data={data} refresh={refresh} />
            </div>
          ))}
        </details>
      </section>
      <section className="learner-panel">
        <h2>{t(text("Mở lại nhanh", "Quick access"))}</h2>
        <p className="muted">
          {t(
            text(
              "Tối đa 10 bản nháp trên tài khoản và 10 bài đã lưu. Bản nháp chỉ trên trình duyệt nằm tại bài đang mở.",
              "Up to 10 account drafts and 10 saved problems. Browser-only drafts stay in their workspace.",
            ),
          )}
        </p>
        <ul className="learner-links">
          {data.drafts.map((d) => {
            const path =
                d.challengeRevision === "peak-requests-v1"
                  ? "/practice/peak-requests"
                  : d.challengeRevision === "duplicate-check-v1"
                    ? "/practice/duplicate-check"
                    : null,
              destination = learningDestination(path);
            return (
              <li key={d.id}>
                {destination ? (
                  <Link to={destination.path}>
                    {t(destination.title)} · {d.language} ·{" "}
                    {t(text("Bản nháp", "Draft"))}
                  </Link>
                ) : (
                  t(
                    text(
                      "Bản nháp thuộc phiên bản hiện không có trang thực hành.",
                      "This draft belongs to a version without an available workspace.",
                    ),
                  )
                )}
              </li>
            );
          })}
          {data.saved.map((s) => {
            const destination = learningDestination(`/practice/${s.id}`);
            return destination ? (
              <li key={s.id}>
                <Link to={destination.path}>{t(destination.title)}</Link>
              </li>
            ) : null;
          })}
        </ul>
        {!data.drafts.length && !data.saved.length && (
          <p>
            {t(
              text(
                "Chưa có bản nháp hoặc bài đã lưu.",
                "No drafts or saved problems yet.",
              ),
            )}
          </p>
        )}
        <Link to="/account/saved">
          {t(text("Tất cả bài đã lưu", "All saved problems"))}
        </Link>
      </section>
    </>
  );
}
