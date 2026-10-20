import { featureLabel } from "../../growth/labels";
import { useEffect, useRef, useState } from "react";
import type {
  FeedbackCase,
  FeedbackStatus,
} from "../../../../../packages/contracts/src/feedback";
import { transitionAllowed } from "../../../../../packages/contracts/src/feedback";
import { callGrowth, useGrowth, growthError } from "../../growth/api";
import { useWords } from "../ui";
import { Panel, DataTable, Bars, Stat, styles } from "../growth/GrowthCharts";
const names: Record<FeedbackStatus, [string, string]> = {
  new: ["Mới", "New"],
  reviewing: ["Đang xem xét", "Reviewing"],
  planned: ["Đã lên kế hoạch", "Planned"],
  resolved: ["Đã xử lý", "Resolved"],
  declined: ["Chưa thực hiện", "Declined"],
};
interface Detail {
  nextHistoryCursor?: string | null;
  case: FeedbackCase;
  history: {
    status: FeedbackStatus;
    note: string;
    at: number;
    revision: number;
  }[];
}
export default function FeedbackInbox({
  scope = "global",
}: {
  scope?: string;
}) {
  const detailRef = useRef<HTMLElement>(null);
  const { w, en } = useWords(),
    [statsOpen, setStatsOpen] = useState(false),
    [status, setStatus] = useState(""),
    [cursor, setCursor] = useState<string>(),
    [selected, setSelected] = useState<string>(),
    [historyCursor, setHistoryCursor] = useState<string>(),
    [note, setNote] = useState(""),
    [next, setNext] = useState<FeedbackStatus>(),
    [assignee, setAssignee] = useState<string | null>(),
    [pending, setPending] = useState<Record<string, unknown>>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const list = useGrowth<{ items: FeedbackCase[]; nextCursor: string | null }>(
      "listFeedback",
      { scope, ...(status ? { status } : {}), ...(cursor ? { cursor } : {}) },
    ),
    detail = useGrowth<Detail>(
      "getFeedback",
      { caseRef: selected, ...(historyCursor ? { historyCursor } : {}) },
      !!selected,
    ),
    staff = useGrowth<{ items: { uid: string; name: string }[] }>(
      "listFeedbackAssignees",
      { scope: detail.value?.case.feature },
      !!detail.value,
    );
  useEffect(() => {
    if (selected && detail.value?.case.caseRef === selected)
      detailRef.current?.focus();
  }, [selected, detail.value?.case.caseRef]);
  const stats = useGrowth<{
    statuses: { status: FeedbackStatus; count: number }[];
    ratings: { rating: number; count: number }[];
    rated: number;
    average: number | null;
    asOf: number;
  }>("getFeedbackStats", { scope, days: 30 }, statsOpen);
  const dirty =
    !!note || next !== undefined || assignee !== undefined || !!pending;
  useEffect(() => {
    window.dispatchEvent(new Event(dirty ? "studio:changed" : "studio:saved"));
  }, [dirty]);
  useEffect(() => {
    const guard = (event: Event) => {
      if (
        busy ||
        (dirty && !confirm(w("Rời góp ý đang sửa?", "Leave this draft?")))
      )
        event.preventDefault();
    };
    window.addEventListener("growth:before-scope-change", guard);
    return () =>
      window.removeEventListener("growth:before-scope-change", guard);
  }, [dirty, busy, en]);
  const label = (s: FeedbackStatus) => w(...names[s]);
  async function save() {
    const c = detail.value?.case;
    if (!c || busy || detail.loading) return;
    const to = next ?? c.status;
    if (!transitionAllowed(c.status, to, note)) {
      setError(
        w(
          "Thêm ghi chú trước khi đổi trạng thái nhé.",
          "Add a note before changing the status.",
        ),
      );
      return;
    }
    const cmd = pending ?? {
      requestId: crypto.randomUUID(),
      caseRef: c.caseRef,
      expectedRevision: c.revision,
      status: to,
      note,
      assignee: assignee === undefined ? c.assignee : assignee,
    };
    setPending(cmd);
    setBusy(true);
    setError("");
    try {
      await callGrowth("changeFeedback", cmd);
      setPending(undefined);
      setNote("");
      setNext(undefined);
      setAssignee(undefined);
      setSaved(true);
      detail.reload();
      list.reload();
      stats.reload();
      window.dispatchEvent(new Event("studio:saved"));
    } catch (e) {
      setError(growthError(e, en));
      if (
        /aborted|permission-denied|unauthenticated|invalid-argument|failed-precondition|resource-exhausted/.test(
          String((e as { code?: string }).code),
        )
      )
        setPending(undefined);
    } finally {
      setBusy(false);
    }
  }
  const mark = () => {
    setSaved(false);
    window.dispatchEvent(new Event("studio:changed"));
  };
  const denied = [list.error, detail.error, stats.error, staff.error].find(
    (e) =>
      /permission-denied|unauthenticated/.test(
        String((e as { code?: string })?.code ?? ""),
      ),
  );
  if (denied)
    return (
      <p role="alert">
        {growthError(denied, en)}{" "}
        <button
          onClick={() => {
            list.reload();
            detail.reload();
            stats.reload();
            staff.reload();
          }}
        >
          {w("Thử lại", "Retry")}
        </button>
      </p>
    );
  return (
    <div className={styles.root}>
      <details
        className="studio-insights"
        onToggle={(e) => setStatsOpen(e.currentTarget.open)}
      >
        <summary>{w("Thống kê 30 ngày", "30-day summary")}</summary>
        {stats.value && (
          <div className={styles.grid}>
            <Panel title={w("Góp ý trong 30 ngày", "Feedback · 30 days")}>
              <Bars
                items={stats.value.statuses.map((s) => ({
                  label: label(s.status),
                  value: s.count,
                }))}
              />
            </Panel>
            <Panel
              title={w("Trải nghiệm", "Experience")}
              note={w(
                "Đánh giá tự nguyện · không đại diện cho mọi người dùng",
                "Optional ratings · not representative of all users",
              )}
            >
              <Stat
                label={w("Điểm trung bình", "Average rating")}
                value={
                  stats.value.average === null
                    ? w("Chưa đủ đánh giá", "Not enough ratings")
                    : `${stats.value.average.toFixed(1)} / 5`
                }
              />
              <p>
                {stats.value.rated} {w("đánh giá", "ratings")}
              </p>
              {stats.value.rated >= 5 && (
                <Bars
                  items={stats.value.ratings.map((r) => ({
                    label: `${r.rating} / 5`,
                    value: r.count,
                  }))}
                />
              )}
            </Panel>
          </div>
        )}
        {!!stats.error && <p role="alert">{growthError(stats.error, en)}</p>}
      </details>
      <div className="studio-queue-layout">
        <section aria-label={w("Danh sách góp ý", "Feedback list")}>
          <div className={styles.filters}>
            <label>
              {w("Trạng thái", "Status")}
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setCursor(undefined);
                }}
              >
                <option value="">{w("Tất cả", "All")}</option>
                {(Object.keys(names) as FeedbackStatus[]).map((s) => (
                  <option value={s} key={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={list.reload}>{w("Làm mới", "Refresh")}</button>
          </div>
          {!!list.error && <p role="alert">{growthError(list.error, en)}</p>}
          {list.loading && <p role="status">{w("Đang tải…", "Loading…")}</p>}
          {!list.loading && !list.error && (
            <DataTable
              headers={[
                w("Nội dung", "Message"),
                w("Tính năng", "Feature"),
                w("Trạng thái", "Status"),
                w("Đánh giá", "Rating"),
                "",
              ]}
              rows={(list.value?.items ?? []).map((c) => [
                c.body.slice(0, 90),
                featureLabel(c.feature, en),
                label(c.status),
                c.rating ? `${c.rating}/5` : "—",
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      dirty &&
                      !confirm(w("Rời góp ý đang sửa?", "Leave this draft?"))
                    )
                      return;
                    setSelected(c.caseRef);
                    setHistoryCursor(undefined);
                    setNote("");
                    setNext(undefined);
                    setAssignee(undefined);
                    setPending(undefined);
                    setError("");
                    setSaved(false);
                  }}
                >
                  {w("Xem", "View")}
                </button>,
              ])}
            />
          )}
          <div className={styles.filters}>
            <button disabled={!cursor} onClick={() => setCursor(undefined)}>
              {w("Về đầu", "First page")}
            </button>
            <button
              disabled={!list.value?.nextCursor || list.loading}
              onClick={() => setCursor(list.value!.nextCursor!)}
            >
              {w("Tiếp", "Next")}
            </button>
          </div>
        </section>
        <section
          ref={detailRef}
          tabIndex={-1}
          aria-label={w("Góp ý đang chọn", "Selected feedback")}
        >
          {!selected && (
            <div className="studio-empty">
              {w(
                "Chọn góp ý để xem và xử lý.",
                "Select feedback to view and triage.",
              )}
            </div>
          )}
          {detail.loading && <p role="status">{w("Đang tải…", "Loading…")}</p>}
          {!!detail.error && (
            <p role="alert">
              {growthError(detail.error, en)}{" "}
              <button onClick={detail.reload}>{w("Thử lại", "Retry")}</button>
            </p>
          )}
          {detail.value && (
            <Panel title={w("Chi tiết góp ý", "Feedback detail")}>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {detail.value.case.body}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save();
                }}
              >
                <fieldset disabled={busy || !!pending || detail.loading}>
                  <div className={styles.filters}>
                    <label>
                      {w("Trạng thái", "Status")}
                      <select
                        value={next ?? detail.value.case.status}
                        onChange={(e) => {
                          setNext(e.target.value as FeedbackStatus);
                          mark();
                        }}
                      >
                        {(Object.keys(names) as FeedbackStatus[]).map((s) => (
                          <option
                            key={s}
                            value={s}
                            disabled={
                              !transitionAllowed(
                                detail.value!.case.status,
                                s,
                                "reason",
                              )
                            }
                          >
                            {label(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {w("Người xử lý", "Assignee")}
                      <select
                        value={
                          assignee === undefined
                            ? (detail.value.case.assignee ?? "")
                            : (assignee ?? "")
                        }
                        onChange={(e) => {
                          setAssignee(e.target.value || null);
                          mark();
                        }}
                      >
                        <option value="">
                          {w("Chưa phân công", "Unassigned")}
                        </option>
                        {(staff.value?.items ?? []).map((s) => (
                          <option key={s.uid} value={s.uid}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    {w("Ghi chú nội bộ", "Internal note")}
                    <textarea
                      value={note}
                      maxLength={1000}
                      onChange={(e) => {
                        setNote(e.target.value);
                        mark();
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        minHeight: 100,
                      }}
                    />
                  </label>
                </fieldset>
                {!!error && (
                  <p role="alert">
                    {error}{" "}
                    <button type="button" onClick={detail.reload}>
                      {w("Tải bản mới", "Reload latest")}
                    </button>
                  </p>
                )}
                {saved && (
                  <p role="status">{w("Đã lưu thay đổi.", "Changes saved.")}</p>
                )}
                <button disabled={busy || detail.loading}>
                  {busy
                    ? w("Đang lưu…", "Saving…")
                    : pending
                      ? w("Kiểm tra lại", "Check again")
                      : w("Lưu thay đổi", "Save changes")}
                </button>
              </form>
              <h3>{w("Lịch sử xử lý", "History")}</h3>
              <ul>
                {detail.value.history.map((h) => (
                  <li key={h.revision}>
                    {label(h.status)} · {new Date(h.at).toLocaleString()}{" "}
                    {h.note && <p>{h.note}</p>}
                  </li>
                ))}
              </ul>
              {historyCursor && (
                <button onClick={() => setHistoryCursor(undefined)}>
                  {w("Mới nhất", "Latest")}
                </button>
              )}{" "}
              {detail.value.nextHistoryCursor && (
                <button
                  onClick={() =>
                    setHistoryCursor(detail.value!.nextHistoryCursor!)
                  }
                >
                  {w("Xem trước đó", "Older updates")}
                </button>
              )}
            </Panel>
          )}
        </section>
      </div>
    </div>
  );
}
