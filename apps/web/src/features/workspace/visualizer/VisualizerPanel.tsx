import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { text, useLanguage } from "../../../i18n";
import { eventExplanation } from "./messages";
import { useVisualizer } from "./useVisualizer";
import { replay } from "./replay";
import { emptyState, display } from "./trace";
import { ExecutionView, Variables } from "./renderers";
import ComplexityChart from "./ComplexityChart";
import type { Selection } from "./workspace-adapter";
import type { HighlightChannel } from "./editor-integration";
const statuses: Record<string, { en: string; vi: string }> = {
  idle: text("Chưa chạy", "Idle"),
  analyzing: text("Đang phân tích", "Analyzing"),
  running: text("Đang chạy", "Running"),
  ready: text("Sẵn sàng", "Ready"),
  playing: text("Đang phát", "Playing"),
  paused: text("Tạm dừng", "Paused"),
  completed: text("Đã phát hết", "Completed"),
  outdated: text(
    "Trace đã cũ — mã hoặc đầu vào đã đổi",
    "Outdated — code or input changed",
  ),
  "syntax error": text("Lỗi cú pháp", "Syntax error"),
  "runtime error": text("Lỗi thực thi", "Runtime error"),
  "execution limit reached": text(
    "Đã chạm giới hạn thực thi",
    "Execution limit reached",
  ),
  unsupported: text("Chưa hỗ trợ", "Unsupported"),
};
export default function VisualizerPanel({
  source,
  language,
  selection,
  channel,
  collapsed,
  maximize,
  close,
  collapse,
  expand,
  cases,
}: {
  source: string;
  language: string;
  selection: Selection;
  channel: HighlightChannel;
  collapsed: boolean;
  maximize: boolean;
  close(): void;
  collapse(): void;
  expand(): void;
  cases?: ReactNode;
}) {
  const { t, locale } = useLanguage(),
    v = useVisualizer(source, language, selection, !collapsed);
  const panelId = useId();
  const [details, setDetails] = useState(false);
  const [tab, setTab] = useState("execution"),
    [selected, select] = useState("");
  const activeTab = details ? tab : "execution";
  const state = useMemo(
    () => (v.trace ? replay(v.trace, v.index) : emptyState()),
    [v.trace, v.index],
  );
  useEffect(() => {
    channel.set(
      !collapsed && !v.outdated ? (v.selected?.location.line ?? null) : null,
    );
    return () => channel.set(null);
  }, [channel, collapsed, v.outdated, v.selected]);
  const unknown = t(
    text("Không thể xác định đáng tin cậy", "Unable to determine reliably"),
  );
  return (
    <section
      className="viz-panel"
      data-details={details}
      data-expanded={maximize}
      aria-label="Visualizer"
      onKeyDown={(e) => {
        if (
          e.target instanceof HTMLElement &&
          e.target.closest(
            "input, select, textarea, button, summary, a, [role='button']",
          )
        )
          return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          v.seek(v.index + 1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          v.seek(v.index - 1);
        }
        if (e.key === " " && v.total && !v.outdated) {
          e.preventDefault();
          v.setPlaying((p) => !p);
        }
      }}
    >
      <header className="viz-header">
        <h2>Visualizer</h2>
        {!collapsed && (
          <>
            <button
              type="button"
              onClick={v.run}
              title={t(text("Chạy và trực quan hóa", "Run & Visualize"))}
              disabled={
                language !== "javascript" ||
                !!selection.unavailable ||
                !source.trim()
              }
            >
              <span aria-hidden="true">▷</span>
              <span className="sr-only">
                {t(text("Chạy và trực quan hóa", "Run & Visualize"))}
              </span>
            </button>
            <label>
              <input
                type="checkbox"
                checked={v.live}
                onChange={(e) => v.setLive(e.target.checked)}
              />{" "}
              Live
            </label>
            <button
              type="button"
              aria-expanded={details}
              onClick={() => setDetails((value) => !value)}
            >
              {t(text("Chi tiết", "Details"))}
            </button>
          </>
        )}
        <span className="viz-spacer" />
        <button
          type="button"
          onClick={collapse}
          aria-label={t(
            collapsed
              ? text("Mở lại Visualizer", "Restore Visualizer")
              : text("Thu gọn Visualizer", "Collapse Visualizer"),
          )}
        >
          {collapsed ? "▴" : "▾"}
        </button>
        <button
          type="button"
          onClick={expand}
          aria-label={t(
            maximize
              ? text(
                  "Khôi phục kích thước Visualizer",
                  "Restore Visualizer size",
                )
              : text("Mở rộng Visualizer", "Expand Visualizer"),
          )}
        >
          {maximize ? "↙" : "↗"}
        </button>
        <button
          type="button"
          onClick={close}
          aria-label={t(text("Đóng Visualizer", "Close Visualizer"))}
        >
          ×
        </button>
      </header>
      {!collapsed && (
        <>
          {details && (
            <div className="viz-controls viz-options">
              {cases}{" "}
              <small>
                {t(
                  text(
                    "Chạy cục bộ · không tính phí thực thi",
                    "Local execution · no execution charges",
                  ),
                )}
              </small>
            </div>
          )}
          <p
            className={`viz-status${["idle", "ready", "playing", "paused", "completed"].includes(v.status) ? " sr-only" : ""}`}
            role="status"
            data-status={v.status}
          >
            {t(statuses[v.status] ?? statuses.idle!)}
          </p>
          {selection.unavailable && (
            <p>
              {t(
                text(
                  "Bài hoặc đầu vào này chưa có adapter trực quan hóa phù hợp.",
                  selection.unavailable,
                ),
              )}
            </p>
          )}
          {v.trace && !v.outdated && v.trace.outcome !== "ready" && (
            <p className="viz-error">
              {locale === "vi" ? "Chi tiết (English): " : ""}
              {v.trace.message}
              {v.trace.partial
                ? t(text(" Trace chỉ có một phần.", " Trace is partial."))
                : ""}
            </p>
          )}
          {details && (
            <div
              className="viz-tabs"
              role="tablist"
              aria-label={t(text("Nội dung Visualizer", "Visualizer content"))}
            >
              {["execution", "complexity", "variables"].map((value, i) => (
                <button
                  key={value}
                  id={`${panelId}-tab-${value}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  aria-controls={`${panelId}-content`}
                  tabIndex={tab === value ? 0 : -1}
                  onClick={() => setTab(value)}
                  onKeyDown={(e) => {
                    const tabs = ["execution", "complexity", "variables"];
                    const next =
                      e.key === "ArrowRight"
                        ? (i + 1) % 3
                        : e.key === "ArrowLeft"
                          ? (i + 2) % 3
                          : e.key === "Home"
                            ? 0
                            : e.key === "End"
                              ? 2
                              : -1;
                    if (next >= 0) {
                      e.preventDefault();
                      setTab(tabs[next]!);
                      document
                        .getElementById(`${panelId}-tab-${tabs[next]}`)
                        ?.focus();
                    }
                  }}
                >
                  {t(
                    [
                      text("Thực thi", "Execution"),
                      text("Độ phức tạp", "Complexity"),
                      text("Biến và ngăn xếp", "Variables & Call Stack"),
                    ][i]!,
                  )}
                </button>
              ))}
            </div>
          )}
          <div
            id={`${panelId}-content`}
            className="viz-content"
            role={details ? "tabpanel" : "region"}
            aria-label={
              !details
                ? t(text("Minh họa thuật toán", "Algorithm visualization"))
                : undefined
            }
            aria-labelledby={details ? `${panelId}-tab-${tab}` : undefined}
            tabIndex={0}
          >
            {v.outdated && (
              <p>
                {t(
                  v.live && language === "javascript" && !selection.unavailable
                    ? text(
                        "Đây là lần chạy trước. Visualizer sẽ tự cập nhật theo mã và đầu vào mới.",
                        "This is a previous run. Visualizer will refresh with the new code and input.",
                      )
                    : text(
                        "Đây là lần chạy trước. Chạy lại để đồng bộ với mã và đầu vào hiện tại.",
                        "This is a previous run. Run again to match the current code and input.",
                      ),
                )}
              </p>
            )}
            {activeTab === "execution" && (
              <>
                <p className="viz-explanation">
                  {eventExplanation(v.selected, locale) ??
                    t(
                      v.live
                        ? text(
                            "Visualizer tự chạy mã JavaScript hiện tại khi đầu vào hợp lệ.",
                            "Visualizer automatically runs your current JavaScript when the input is valid.",
                          )
                        : text(
                            "Chọn JavaScript rồi chạy mã hiện tại để bắt đầu.",
                            "Choose JavaScript and run your current code to begin.",
                          ),
                    )}
                </p>
                <ExecutionView
                  compact={!details}
                  playing={v.playing && !v.outdated}
                  speed={v.speed}
                  state={state}
                  event={v.selected}
                  selected={selected}
                  onSelect={select}
                />
              </>
            )}
            {activeTab === "variables" && <Variables state={state} />}
            {activeTab === "complexity" && (
              <>
                <h3>
                  {t(text("Ước tính độ phức tạp", "Estimated complexity"))}
                </h3>
                <dl className="viz-metrics">
                  <div>
                    <dt>{t(text("Thời gian", "Time"))}</dt>
                    <dd>{v.trace?.estimate.time ?? unknown}</dd>
                  </div>
                  <div>
                    <dt>{t(text("Bộ nhớ phụ trợ", "Auxiliary space"))}</dt>
                    <dd>{v.trace?.estimate.space ?? unknown}</dd>
                  </div>
                </dl>
                <p>
                  {t(
                    text(
                      "Cận trên trường hợp xấu nhất; không đổi khi phát từng bước.",
                      "Worst-case upper bound; unchanged by playback.",
                    ),
                  )}
                </p>
                <p>
                  {locale === "vi" && v.trace
                    ? "Cơ sở phân tích (English): "
                    : ""}
                  {v.trace?.estimate.reason ??
                    t(
                      text(
                        "Cần phân tích mã được hỗ trợ.",
                        "A supported code analysis is required.",
                      ),
                    )}
                </p>
                {!!v.trace?.estimate.variables.length && (
                  <p>n = max({v.trace.estimate.variables.join(", ")})</p>
                )}
                {!!v.trace?.estimate.lines.length && (
                  <p>
                    {t(text("Dòng nguồn", "Source lines"))}:{" "}
                    {v.trace.estimate.lines.join(", ")}
                  </p>
                )}
                <h3>{t(text("Quan sát lần chạy", "Observed execution"))}</h3>
                {v.trace ? (
                  <>
                    <dl className="viz-metrics">
                      {[
                        [
                          t(text("Nút dữ liệu đầu vào", "Input value nodes")),
                          v.trace.metrics.inputSize,
                        ],
                        [
                          t(
                            text(
                              "Thao tác thông dịch",
                              "Interpreter operations",
                            ),
                          ),
                          v.trace.metrics.instructions,
                        ],
                        [
                          t(text("So sánh", "Comparisons")),
                          v.trace.metrics.comparisons,
                        ],
                        [t(text("Ghi", "Writes")), v.trace.metrics.writes],
                        [
                          t(
                            text(
                              "Độ sâu lời gọi lớn nhất",
                              "Maximum call depth",
                            ),
                          ),
                          v.trace.metrics.maxDepth,
                        ],
                        [
                          t(
                            text(
                              "Kích thước tập hợp lớn nhất",
                              "Largest observed collection",
                            ),
                          ),
                          v.trace.metrics.peakCollectionSize,
                        ],
                        [
                          t(
                            text(
                              "Ô đã cấp phát, cộng dồn",
                              "Allocated slots, cumulative",
                            ),
                          ),
                          v.trace.metrics.peakSlots,
                        ],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p>
                      {t(
                        text(
                          "Đếm nút AST được xử lý và lượt lặp; so sánh và ghi được đếm riêng. Không phải số lệnh CPU hay lượng RAM chính xác. Thời gian phát không phải thời gian chạy thuật toán.",
                          "Counts evaluated AST nodes and loop iterations; comparisons and writes are counted separately. These are not exact CPU work or RAM usage. Playback duration is not algorithm runtime.",
                        ),
                      )}
                    </p>
                    {v.trace.result !== undefined && (
                      <p>
                        {t(text("Kết quả cục bộ", "Local result"))}:{" "}
                        {display(v.trace.result)}
                      </p>
                    )}
                  </>
                ) : (
                  <p>{t(text("Chưa có lần chạy.", "No execution yet."))}</p>
                )}
                <ComplexityChart estimate={v.trace?.estimate.time ?? null} />
              </>
            )}
            {details && (
              <details className="viz-capabilities">
                <summary>
                  {t(text("Phạm vi hỗ trợ", "Supported capabilities"))}
                </summary>
                <table>
                  <thead>
                    <tr>
                      <th>
                        {t(text("Ngôn ngữ / dữ liệu", "Language / data"))}
                      </th>
                      <th>{t(text("Khả năng", "Capability"))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>JavaScript</td>
                      <td>
                        {t(
                          text(
                            "Tập cú pháp giới hạn: hàm cấp ngoài cùng, vòng lặp, đệ quy, mảng, đối tượng thuần. Gọi trực tiếp push/pop; Math.floor/ceil/abs/min/max. Chưa hỗ trợ tách phương thức thành biến.",
                            "Restricted subset: top-level functions, loops, recursion, arrays and plain records. Direct calls to push/pop and Math.floor/ceil/abs/min/max; method extraction is unsupported.",
                          ),
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td>Python / TypeScript / Java</td>
                      <td>
                        {t(
                          text(
                            "Chưa hỗ trợ tracing hoặc phân tích.",
                            "Tracing and analysis unavailable.",
                          ),
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td>Native JS / async / DOM</td>
                      <td>{t(text("Chưa hỗ trợ.", "Unsupported."))}</td>
                    </tr>
                  </tbody>
                </table>
                <p>
                  {t(
                    text(
                      "Giới hạn: 2 giây thực thi, 100.000 thao tác, 20.000 sự kiện, 4 MiB trace, sâu 128 lời gọi. Trace cục bộ không phải kết quả chấm bài. Cấu trúc chưa có renderer riêng được hiển thị dưới dạng biến/đối tượng.",
                      "Limits: 2 seconds of execution, 100,000 operations, 20,000 events, 4 MiB trace, 128 call levels. Local traces are not grading results. Structures without specialized renderers appear as variables/objects.",
                    ),
                  )}
                </p>
              </details>
            )}
          </div>
          <footer className="viz-controls viz-playback">
            <button
              type="button"
              aria-label={t(text("Về đầu", "Reset"))}
              title={t(text("Về đầu", "Reset"))}
              disabled={!v.total}
              onClick={() => v.seek(0)}
            >
              ↺
            </button>
            <button
              type="button"
              aria-label={t(text("Lùi", "Back"))}
              title={t(text("Lùi", "Back"))}
              disabled={!v.index}
              onClick={() => v.seek(v.index - 1)}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label={t(
                v.playing ? text("Tạm dừng", "Pause") : text("Phát", "Play"),
              )}
              title={t(
                v.playing ? text("Tạm dừng", "Pause") : text("Phát", "Play"),
              )}
              disabled={!v.total || v.outdated || v.index === v.total - 1}
              onClick={() => v.setPlaying((p) => !p)}
            >
              {v.playing ? "Ⅱ" : "▶"}
            </button>
            <button
              type="button"
              aria-label={t(text("Tiếp", "Next"))}
              title={t(text("Tiếp", "Next"))}
              disabled={!v.total || v.index >= v.total - 1}
              onClick={() => v.seek(v.index + 1)}
            >
              ›
            </button>
            <label>
              <span className="sr-only">{t(text("Tốc độ", "Speed"))}</span>
              <select
                aria-label={t(text("Tốc độ", "Speed"))}
                value={v.speed}
                onChange={(e) => v.setSpeed(Number(e.target.value))}
              >
                {[0.5, 1, 2, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
            </label>
            <input
              aria-label={t(text("Dòng thời gian", "Timeline"))}
              type="range"
              min="0"
              max={Math.max(0, v.total - 1)}
              value={v.index}
              disabled={!v.total}
              onChange={(e) => v.seek(Number(e.target.value))}
            />
            <output aria-label={t(text("Bước", "Step"))}>
              {v.total ? v.index + 1 : 0}/{v.total}
            </output>
          </footer>
        </>
      )}
    </section>
  );
}
