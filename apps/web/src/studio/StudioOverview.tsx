import { LoadingState } from "../components/LoadingRegion";
import type { StudioInput } from "../../../../packages/domain/src/studio";
import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "../i18n";
import { kinds, useWords } from "./ui";
import { studioApi, studioError, type Overview } from "./api";
export default function StudioOverview({
  auditOnly,
  onOpen,
  queues,
}: {
  auditOnly: boolean;
  queues?: ReactNode;
  onOpen: (id: string) => void;
}) {
  const { w, en } = useWords(),
    { t } = useLanguage();
  const [data, setData] = useState<Overview>(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [days, setDays] = useState(7),
    [showAllEvents, setShowAllEvents] = useState(false);
  useEffect(() => {
    let alive = true;
    setError("");
    setData(undefined);
    void studioApi
      .overview()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      });
    return () => {
      alive = false;
    };
  }, [retry]);
  const actionLabels: Record<string, string> = {
    save: w("Lưu nháp", "Saved draft"),
    submit: w("Gửi duyệt", "Requested review"),
    approve: w("Duyệt nội dung", "Approved content"),
    return: w("Yêu cầu sửa", "Requested changes"),
    publish: w("Xuất bản", "Published"),
    restore: w("Phục hồi bản nháp", "Restored draft"),
  };
  const total = (k: "draft" | "review" | "published") =>
    data?.complete ? data.groups.reduce((sum, g) => sum + g[k], 0) : "—";
  return (
    <>
      <div className="studio-heading">
        <div>
          <p className="eyebrow">STUDIO</p>
          <h1>
            {auditOnly ? w("Nhật ký", "Activity") : w("Tổng quan", "Overview")}
          </h1>
          <p>
            {w(
              "Nội dung và hoạt động trong phạm vi bạn quản lý.",
              "Content and activity within your access scope.",
            )}
          </p>
        </div>
        <button onClick={() => setRetry((x) => x + 1)}>
          {w("Cập nhật", "Refresh")}
        </button>
      </div>
      {queues}
      {error && (
        <p role="alert" className="studio-alert">
          {error}
        </p>
      )}
      {!data && !error && <LoadingState label={w("Đang tải…", "Loading…")} />}
      {data && (
        <>
          {!auditOnly && (
            <>
              {!data.complete && (
                <p className="studio-alert">
                  {w(
                    "Danh mục vượt giới hạn tổng hợp. Chưa đủ dữ liệu để hiển thị số tổng.",
                    "The catalog exceeds the aggregation limit. Totals are unavailable.",
                  )}
                </p>
              )}
              <div className="studio-metrics">
                {[
                  [w("Nội dung", "Content"), data.total ?? "—"],
                  [w("Bản nháp", "Drafts"), total("draft")],
                  [w("Chờ duyệt", "In review"), total("review")],
                  [w("Đã xuất bản", "Published"), total("published")],
                ].map(([label, value]) => (
                  <section className="studio-panel" key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </section>
                ))}
              </div>
              <div className="studio-grid">
                <details className="studio-panel studio-publication-details">
                  <summary>
                    {w("Nhịp xuất bản", "Publication activity")}
                  </summary>
                  <div className="studio-section-head">
                    <label>
                      <span className="studio-sr">
                        {w("Khoảng thời gian", "Time range")}
                      </span>
                      <select
                        value={days}
                        onChange={(e) => setDays(Number(e.target.value))}
                      >
                        <option value={7}>{w("7 ngày", "7 days")}</option>
                        <option value={30}>{w("30 ngày", "30 days")}</option>
                      </select>
                    </label>
                  </div>
                  {data.historyComplete ? (
                    <HistoryChart rows={data.history.slice(-days)} />
                  ) : (
                    <p>
                      {w(
                        "Lịch sử vượt giới hạn đọc. Chưa đủ dữ liệu để vẽ biểu đồ.",
                        "The history exceeds the read limit. A complete chart is unavailable.",
                      )}
                    </p>
                  )}
                  <small>
                    {w(
                      "Phiên bản xuất bản / ngày · UTC",
                      "Published versions per day · UTC",
                    )}
                  </small>
                </details>
                <section className="studio-panel">
                  <h2>{w("Trạng thái nội dung", "Content status")}</h2>
                  {data.groups.map((g) => {
                    const n = g.draft + g.review + g.approved;
                    return (
                      <div className="studio-bar-group" key={g.kind}>
                        <strong>
                          {t(kinds[g.kind as StudioInput["kind"]])} · {n}
                        </strong>
                        <div className="studio-stack" aria-hidden="true">
                          {[g.draft, g.review, g.approved].map((v, i) => (
                            <i
                              key={i}
                              style={{ width: `${n ? (v / n) * 100 : 0}%` }}
                            />
                          ))}
                        </div>
                        <small>
                          {w("Nháp", "Draft")}: {g.draft} ·{" "}
                          {w("Chờ duyệt", "In review")}: {g.review} ·{" "}
                          {w("Đã duyệt", "Approved")}: {g.approved}
                        </small>
                      </div>
                    );
                  })}
                  <p className="studio-muted">
                    {w(
                      "Sửa bản nháp không thay đổi bản đang công khai.",
                      "Draft edits do not change the public version.",
                    )}
                  </p>
                </section>
              </div>
              <section className="studio-panel">
                <h2>{w("Luồng xuất bản", "Publication flow")}</h2>
                <ol className="studio-flow">
                  {[
                    w("Soạn nội dung", "Write"),
                    w("Kiểm tra", "Validate"),
                    w("Duyệt", "Review"),
                    w("Xuất bản", "Publish"),
                    w("Người học đọc", "Learners read"),
                  ].map((label, i) => (
                    <li key={label}>
                      <span>{i + 1}</span>
                      {label}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
          <section className="studio-panel">
            <div className="studio-section-head">
              <h2>{w("Hoạt động gần đây", "Recent activity")}</h2>
              {!auditOnly && data.events.length > 5 && (
                <button
                  aria-expanded={showAllEvents}
                  onClick={() => setShowAllEvents((v) => !v)}
                >
                  {showAllEvents
                    ? w("Thu gọn", "Show less")
                    : w("Xem tất cả", "View all")}
                </button>
              )}
            </div>
            {data.events.length ? (
              <ul className="studio-events">
                {(showAllEvents || auditOnly
                  ? data.events
                  : data.events.slice(0, 5)
                ).map((e, i) => (
                  <li key={i}>
                    <div>
                      <strong>
                        {actionLabels[e.action] ??
                          w("Cập nhật nội dung", "Content updated")}
                      </strong>
                      <small>
                        {new Date(e.atMs).toLocaleString(
                          en ? "en-US" : "vi-VN",
                        )}
                      </small>
                    </div>
                    <button onClick={() => onOpen(e.contentId)}>
                      {w("Mở nội dung", "Open content")}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{w("Chưa có hoạt động.", "No activity yet.")}</p>
            )}
          </section>
          <p className="studio-muted">
            {w("Cập nhật lúc", "Updated at")}{" "}
            {new Date(data.computedAtMs).toLocaleString(en ? "en-US" : "vi-VN")}
          </p>
        </>
      )}
    </>
  );
}
function HistoryChart({ rows }: { rows: Overview["history"] }) {
  const { w } = useWords();
  const max = Math.max(1, ...rows.map((r) => r.count)),
    width = 420,
    x = (i: number) => 32 + (i * 360) / Math.max(1, rows.length - 1),
    y = (n: number) => 155 - (n / max) * 125;
  return (
    <>
      <svg
        className="studio-chart"
        viewBox={`0 0 ${width} 190`}
        role="img"
        aria-label={w(
          "Số phiên bản xuất bản từng ngày; dữ liệu trong bảng bên dưới.",
          "Published versions by day; values are in the table below.",
        )}
      >
        {[0, max].map((v) => (
          <g key={v}>
            <line x1="32" y1={y(v)} x2="392" y2={y(v)} stroke="var(--line)" />
            <text x="4" y={y(v) + 4}>
              {v}
            </text>
          </g>
        ))}
        <path
          d={`M${rows.map((r, i) => `${x(i)},${y(r.count)}`).join(" L")}`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
        />
        {rows.map((r, i) => (
          <circle
            key={r.day}
            cx={x(i)}
            cy={y(r.count)}
            r="3"
            fill="var(--accent)"
          />
        ))}
        <text x="32" y="180">
          {rows[0]?.day.slice(5)}
        </text>
        <text x="350" y="180">
          {rows.at(-1)?.day.slice(5)}
        </text>
      </svg>
      <details>
        <summary>{w("Xem số liệu", "View data")}</summary>
        <table className="studio-table">
          <thead>
            <tr>
              <th>{w("Ngày · UTC", "Date · UTC")}</th>
              <th>{w("Phiên bản", "Versions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day}>
                <td>{r.day}</td>
                <td>{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
