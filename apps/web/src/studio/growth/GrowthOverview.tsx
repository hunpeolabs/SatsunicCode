import {
  featureLabel,
  verdictLabel,
  sourceLabel,
  countryLabel,
} from "../../growth/labels";
import { useEffect, useRef, useState } from "react";
import type { GrowthSnapshot } from "../../../../../packages/contracts/src/growth";
import { callGrowth, growthError, useGrowth } from "../../growth/api";
import { useWords } from "../ui";
import {
  Panel,
  Stat,
  LineChart,
  Bars,
  DataTable,
  styles,
} from "./GrowthCharts";
import UserDirectory from "./UserDirectory";
import AchievementPanel from "../../features/achievements/AchievementPanel";
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const features = [
  "dsa",
  "ai-builder",
  "roadmaps",
  "projects",
  "interviews",
  "ask",
] as const;
interface Report {
  state: string;
  snapshot?: GrowthSnapshot;
  reportJobRef?: string;
}
export default function GrowthOverview({
  scope = "global",
  canReadLearners = false,
}: {
  scope?: string;
  canReadLearners?: boolean;
}) {
  const { w, en } = useWords(),
    [tab, setTab] = useState("overview"),
    [period, setPeriod] = useState(30),
    [until, setUntil] = useState(day(Date.now())),
    [from, setFrom] = useState(day(Date.now() - 29 * 86400000)),
    [feature, setFeature] = useState<(typeof features)[number]>(
      features.includes(scope as (typeof features)[number])
        ? (scope as (typeof features)[number])
        : "dsa",
    ),
    [resolved, setResolved] = useState<{
      key: string;
      value: GrowthSnapshot;
    }>(),
    [pollError, setPollError] = useState<unknown>(),
    version = useRef(0);
  const section = [
      "overview",
      "acquisition",
      "dsa",
      "features",
      "retention",
    ].includes(tab)
      ? tab
      : "overview",
    query = {
      fromDay: from,
      untilDayInclusive: until,
      timezone: "UTC",
      scope,
      section,
      ...(tab === "features" ? { feature } : {}),
    },
    key = JSON.stringify(query),
    valid =
      from <= until && (Date.parse(until) - Date.parse(from)) / 86400000 < 90;
  const r = useGrowth<Report>(
      "getGrowthSnapshot",
      query,
      valid && !["users", "badges", "health"].includes(tab),
    ),
    health = useGrowth<{
      coverageStartedAt: number;
      projectionLagMs: number | null;
      reconciledThrough: number | null;
      baselineState: string;
      pendingReports: number;
      failedReports: number;
      failedProjections: number;
    }>("getGrowthHealth", { scope }, tab === "health");
  useEffect(() => {
    const current = ++version.current;
    setPollError(undefined);
    if (!r.value?.reportJobRef) return;
    let timer: ReturnType<typeof setTimeout>;
    let n = 0;
    const poll = async () => {
      try {
        const result = await callGrowth<Report>("getGrowthReportStatus", {
          reportJobRef: r.value!.reportJobRef,
        });
        if (version.current !== current) return;
        if (result.state === "complete" && result.snapshot) {
          setResolved({ key, value: result.snapshot });
          return;
        }
        if (result.state === "failed") throw Error("Report budget");
        if (++n < 60) timer = setTimeout(() => void poll(), 3000);
        else throw Error("Report timeout");
      } catch (e) {
        if (version.current === current) setPollError(e);
      }
    };
    void poll();
    return () => {
      version.current++;
      clearTimeout(timer);
    };
  }, [r.value, key]);
  useEffect(() => {
    if (
      [r.error, pollError].some((e) =>
        /permission-denied|unauthenticated/.test(
          String((e as { code?: string })?.code ?? ""),
        ),
      )
    )
      setResolved(undefined);
  }, [r.error, pollError]);
  const s = /permission-denied|unauthenticated/.test(
      String(
        (r.error as { code?: string })?.code ??
          (pollError as { code?: string })?.code ??
          "",
      ),
    )
      ? undefined
      : resolved?.key === key
        ? resolved.value
        : r.value?.snapshot,
    error = r.error ?? pollError,
    pct = (a: number, b: number) =>
      b
        ? `${((a / b) * 100).toFixed(1)}%`
        : w("Chưa đủ dữ liệu", "Not enough data");
  const tabs = [
    ["overview", "Tổng quan", "Overview"],
    ["acquisition", "Chuyển đổi", "Conversion"],
    ["dsa", "DSA", "DSA"],
    ["features", "Tính năng", "Features"],
    ["retention", "Quay lại", "Retention"],
    ["users", "Người dùng", "Users"],
    ["badges", "Badge & xếp hạng", "Badges & ranking"],
    ["health", "Dữ liệu", "Data"],
  ];
  const globalCohort = scope === "global" && !query.feature;
  return (
    <div className={styles.root}>
      <nav className={styles.tabs} aria-label={w("Thống kê", "Analytics")}>
        {tabs
          .filter(([id]) => id !== "users" || canReadLearners)
          .map(([id, vi, en]) => (
            <button
              key={id}
              aria-pressed={tab === id}
              onClick={() => setTab(id!)}
            >
              {w(vi!, en!)}
            </button>
          ))}
      </nav>
      {tab === "users" ? (
        <UserDirectory scope={scope} />
      ) : tab === "badges" ? (
        <AchievementPanel />
      ) : tab === "health" ? (
        <Panel title={w("Nguồn dữ liệu", "Data sources")}>
          <p>
            {w(
              "Khách truy cập đồng ý đo lường. Quốc gia do người dùng tự chọn.",
              "Visitors consent to measurement. Country is self-reported.",
            )}
          </p>
          {!!health.error && (
            <p role="alert">{growthError(health.error, en)}</p>
          )}
          {health.value && (
            <p>
              {w("Bắt đầu đo", "Collection started")}:{" "}
              {new Date(health.value.coverageStartedAt).toLocaleString(
                en ? "en" : "vi",
              )}
            </p>
          )}
          {health.value && (
            <DataTable
              headers={[w("Kiểm tra", "Check"), w("Kết quả", "Result")]}
              rows={[
                [
                  w("Kiểm kê tài khoản", "Account baseline"),
                  health.value.baselineState === "complete"
                    ? w("Hoàn tất", "Complete")
                    : w("Đang chờ", "Pending"),
                ],
                [
                  w("Báo cáo đang xử lý", "Pending reports"),
                  health.value.pendingReports,
                ],
                [
                  w("Sự kiện chưa xử lý", "Unprocessed events"),
                  health.value.failedProjections,
                ],
                [
                  w("Báo cáo lỗi", "Failed reports"),
                  health.value.failedReports,
                ],
                [
                  w("Độ trễ xử lý gần nhất", "Last event processing lag"),
                  health.value.projectionLagMs === null
                    ? "—"
                    : `${health.value.projectionLagMs} ms`,
                ],
                [
                  w("Đã đối soát đến", "Reconciled through"),
                  health.value.reconciledThrough
                    ? new Date(health.value.reconciledThrough).toLocaleString(
                        en ? "en" : "vi",
                      )
                    : w("Chưa đối soát", "Not reconciled"),
                ],
              ]}
            />
          )}
          <button onClick={health.reload}>{w("Làm mới", "Refresh")}</button>
        </Panel>
      ) : (
        <>
          <div className={styles.filters}>
            {[7, 30, 90].map((n) => (
              <button
                key={n}
                aria-pressed={period === n}
                onClick={() => {
                  setPeriod(n);
                  setUntil(day(Date.now()));
                  setFrom(day(Date.now() - (n - 1) * 86400000));
                }}
              >
                {n} {w("ngày", "days")}
              </button>
            ))}
            <label>
              {w("Từ ngày", "From")}
              <input
                type="date"
                value={from}
                max={until}
                onChange={(e) => {
                  setPeriod(0);
                  setFrom(e.target.value);
                }}
              />
            </label>
            <label>
              {w("Đến ngày", "Until")}
              <input
                type="date"
                value={until}
                min={from}
                max={day(Date.now())}
                onChange={(e) => {
                  setPeriod(0);
                  setUntil(e.target.value);
                }}
              />
            </label>
            <button onClick={r.reload}>{w("Làm mới", "Refresh")}</button>
            <small>UTC</small>
          </div>
          {!valid && (
            <p role="alert">
              {w("Chọn khoảng tối đa 90 ngày.", "Choose up to 90 days.")}
            </p>
          )}
          {!!error && (
            <p role="alert">
              {growthError(error, en)}{" "}
              <button onClick={r.reload}>{w("Thử lại", "Retry")}</button>
            </p>
          )}
          {!s && !error && valid && (
            <p role="status">
              {r.loading
                ? w("Đang tải thống kê…", "Loading statistics…")
                : w("Đang tổng hợp dữ liệu…", "Preparing the report…")}
            </p>
          )}
          {s && (
            <>
              <p className={styles.muted}>
                {w("Cập nhật", "Updated")}:{" "}
                {new Date(s.asOf).toLocaleString(en ? "en" : "vi", {
                  timeZone: "UTC",
                })}{" "}
                · UTC
                {s.asOf < Date.now() - 900000
                  ? ` · ${w("Dữ liệu cũ", "Out of date")}`
                  : ""}
              </p>
              <p className={styles.muted}>
                {w(
                  "Số liệu có thể thay đổi khi xử lý các sự kiện đến muộn.",
                  "Figures may change as delayed events are processed.",
                )}
              </p>
              {s.warnings.includes("PROJECTION_ERRORS") && (
                <p role="alert">
                  {w(
                    "Một số sự kiện chưa xử lý được. Xem mục Dữ liệu.",
                    "Some events could not be processed. Check Data.",
                  )}
                </p>
              )}
              {s.warnings.includes("SMALL_GROUPS_HIDDEN") && (
                <p>
                  {w(
                    "Ẩn phân nhóm nhỏ để bảo vệ người dùng.",
                    "Small-group breakdowns are hidden for privacy.",
                  )}
                </p>
              )}
              {s.warnings.includes("PARTIAL_COVERAGE") && (
                <p>
                  {w(
                    "Một phần khoảng ngày chưa được đo.",
                    "Collection does not cover the full date range.",
                  )}
                </p>
              )}
              {tab === "overview" && (
                <>
                  <div className={styles.stats}>
                    <Stat
                      label={w("Khách truy cập", "Visitors")}
                      value={s.metrics.visitors}
                    />
                    <Stat
                      label={w("Đăng ký mới", "New accounts")}
                      value={scope === "global" ? s.metrics.registrations : "—"}
                    />
                    <Stat
                      label={w("Người học hoạt động", "Active learners")}
                      value={s.metrics.active}
                    />
                    <Stat
                      label={w("Người giải đúng", "Learners with a solve")}
                      value={s.metrics.solvers}
                    />
                  </div>
                  <div className={styles.grid}>
                    <Panel title={w("Khách truy cập", "Visitors")}>
                      <LineChart
                        title={w("Khách truy cập", "Visitors")}
                        values={s.days.map((d) => ({
                          label: d.day,
                          value: d.visitors,
                        }))}
                      />
                    </Panel>
                    <Panel
                      title={w("Hành trình người học", "Learner journey")}
                      note={w(
                        "Cùng nhóm khách · số mới còn tạm tính",
                        "Same visitor cohort · recent cohorts are provisional",
                      )}
                    >
                      {globalCohort ? (
                        <Bars
                          items={[
                            [w("Ghé thăm", "Visit"), s.funnel.visitors],
                            [w("Đăng ký", "Register"), s.funnel.registered],
                            [
                              w("Bắt đầu học", "Start learning"),
                              s.funnel.activated,
                            ],
                            [
                              w("Giải đúng bài", "Solve a problem"),
                              s.funnel.solved,
                            ],
                          ].map(([label, value]) => ({
                            label: String(label),
                            value: Number(value),
                          }))}
                        />
                      ) : (
                        <p>
                          {w(
                            "Chọn Tất cả để xem chuyển đổi.",
                            "Choose All to view conversion.",
                          )}
                        </p>
                      )}
                    </Panel>
                    <Panel title={w("Đăng ký mới", "New accounts")}>
                      {globalCohort ? (
                        <LineChart
                          title={w("Đăng ký", "Registrations")}
                          values={s.days.map((d) => ({
                            label: d.day,
                            value: d.registrations,
                          }))}
                        />
                      ) : (
                        <p>
                          {w(
                            "Đăng ký được tính cho toàn bộ Feedcode.",
                            "Registrations cover all of Feedcode.",
                          )}
                        </p>
                      )}
                    </Panel>
                    <Panel
                      title={w("Tổng tài khoản", "Total accounts")}
                      note={w(
                        "Tài khoản hiện có theo ngày đăng ký",
                        "Current accounts by registration date",
                      )}
                    >
                      {globalCohort &&
                      !s.warnings.includes("BASELINE_PENDING") ? (
                        <LineChart
                          title={w("Tài khoản", "Accounts")}
                          values={s.days.map((d) => ({
                            label: d.day,
                            value: d.accounts,
                          }))}
                        />
                      ) : (
                        <p>
                          {globalCohort
                            ? w(
                                "Đang kiểm kê tài khoản.",
                                "Account baseline is pending.",
                              )
                            : w(
                                "Chọn Tất cả để xem tổng tài khoản.",
                                "Choose All to view total accounts.",
                              )}
                        </p>
                      )}
                    </Panel>
                    <Panel
                      title={w("Quốc gia", "Countries")}
                      note={w(
                        "Tài khoản hiện có · tự chọn · nhóm dưới 5 người được ẩn",
                        "Current accounts · self-reported · groups below 5 are hidden",
                      )}
                    >
                      <DataTable
                        headers={[
                          w("Quốc gia", "Country"),
                          w("Tài khoản", "Accounts"),
                        ]}
                        rows={s.countries.map((c) => [
                          countryLabel(c.country, en),
                          c.count === null ? w("Dưới 5", "Below 5") : c.count,
                        ])}
                      />
                    </Panel>
                  </div>
                </>
              )}
              {tab === "acquisition" && !globalCohort && (
                <p>
                  {w(
                    "Chuyển đổi được tính cho toàn bộ Feedcode.",
                    "Conversion covers all of Feedcode.",
                  )}
                </p>
              )}
              {tab === "acquisition" && globalCohort && (
                <div className={styles.grid}>
                  <Panel title={w("Nguồn truy cập", "Acquisition sources")}>
                    <Bars
                      items={s.sources.map((d) => ({
                        label: sourceLabel(d.source, en),
                        value: d.visitors,
                      }))}
                    />
                  </Panel>
                  <Panel
                    title={w("Chuyển đổi", "Conversion")}
                    note={w(
                      "Chỉ nhóm khách có liên kết tài khoản",
                      "Only visitors with consented account links",
                    )}
                  >
                    <DataTable
                      headers={[
                        w("Bước", "Step"),
                        w("Số lượng", "Count"),
                        w("Tỷ lệ bước trước", "Previous step"),
                      ]}
                      rows={[
                        [
                          w("Khách mới", "New visitors"),
                          s.funnel.visitors,
                          "—",
                        ],
                        [
                          w("Đăng ký", "Register"),
                          s.funnel.registered,
                          pct(s.funnel.registered, s.funnel.visitors),
                        ],
                        [
                          w("Bắt đầu học", "Start learning"),
                          s.funnel.activated,
                          pct(s.funnel.activated, s.funnel.registered),
                        ],
                        [
                          w("Giải đúng", "Solve"),
                          s.funnel.solved,
                          pct(s.funnel.solved, s.funnel.activated),
                        ],
                      ]}
                    />
                  </Panel>
                </div>
              )}
              {tab === "dsa" && (
                <div className={styles.grid}>
                  <Panel
                    title={w(
                      "Người giải đúng mỗi ngày",
                      "Daily learners with a solve",
                    )}
                  >
                    <LineChart
                      title={w("Người giải đúng", "Learners with a solve")}
                      values={s.days.map((d) => ({
                        label: d.day,
                        value: d.solves,
                      }))}
                    />
                  </Panel>
                  <Panel
                    title={w("Kết quả chấm", "Evaluation results")}
                    note={w(
                      "Lỗi hệ thống không tính vào tỷ lệ đúng",
                      "Infrastructure failures are excluded from correctness",
                    )}
                  >
                    <Bars
                      items={s.verdicts
                        .filter((d) => d.verdict !== "FAILED_INFRA")
                        .map((d) => ({
                          label: verdictLabel(d.verdict, en),
                          value: d.count,
                        }))}
                    />
                    <Stat
                      label={w("Lỗi hệ thống", "Infrastructure failures")}
                      value={
                        s.verdicts.find((v) => v.verdict === "FAILED_INFRA")
                          ?.count ?? 0
                      }
                    />
                    {!s.verdicts.length && (
                      <p>
                        {w(
                          "Chưa có kết quả chấm trong kỳ.",
                          "No evaluations in this period.",
                        )}
                      </p>
                    )}
                  </Panel>
                </div>
              )}
              {tab === "features" && (
                <>
                  <div className={styles.tabs}>
                    {features
                      .filter((f) => scope === "global" || f === scope)
                      .map((f) => (
                        <button
                          key={f}
                          aria-pressed={feature === f}
                          onClick={() => setFeature(f)}
                        >
                          {featureLabel(f, en)}
                        </button>
                      ))}
                  </div>
                  <div className={styles.stats}>
                    <Stat
                      label={w("Người truy cập", "Visitors")}
                      value={s.metrics.visitors}
                    />
                    <Stat
                      label={w("Người hoạt động", "Active learners")}
                      value={s.metrics.active}
                    />
                    <Stat
                      label={w("Kết quả hoàn thành", "Completion")}
                      value={
                        feature === "dsa"
                          ? s.metrics.solvers
                          : w("Chưa đo", "Not measured")
                      }
                    />
                  </div>
                  <Panel
                    title={w("Lượt sử dụng", "Usage")}
                    note={w(
                      "Lượt mở và bấm nút · chưa phải kết quả chấm",
                      "Opens and button clicks · not grading results",
                    )}
                  >
                    <Bars
                      items={s.features
                        .filter((f) => f.feature === feature)
                        .flatMap((f) => [
                          { label: w("Mở", "Opens"), value: f.opens },
                          {
                            label: w("Bấm Chạy", "Run clicks"),
                            value: f.runIntent,
                          },
                          {
                            label: w("Bấm Nộp", "Submit clicks"),
                            value: f.submitIntent,
                          },
                        ])}
                    />
                  </Panel>
                  <Panel title={w("Hoạt động mỗi ngày", "Daily activity")}>
                    <LineChart
                      title={w("Người hoạt động", "Active learners")}
                      values={s.days.map((d) => ({
                        label: d.day,
                        value: d.active,
                      }))}
                    />
                  </Panel>
                </>
              )}
              {tab === "retention" && !globalCohort && (
                <p>
                  {w(
                    "Nhóm quay lại được tính theo đăng ký trên toàn bộ Feedcode.",
                    "Retention cohorts use registrations across Feedcode.",
                  )}
                </p>
              )}
              {tab === "retention" && globalCohort && (
                <>
                  <div className={styles.stats}>
                    <Stat
                      label={w("Hoạt động ngày cuối kỳ", "Active on final day")}
                      value={s.metrics.dau}
                      note="DAU"
                    />
                    <Stat
                      label={w("Học trong 7 ngày", "Active in 7 days")}
                      value={s.metrics.wau}
                      note="WAU"
                    />
                    <Stat
                      label={w("Học trong 30 ngày", "Active in 30 days")}
                      value={s.metrics.mau}
                      note="MAU"
                    />
                    <Stat
                      label={w("Tỷ lệ hằng ngày", "Daily ratio")}
                      value={pct(s.metrics.dau, s.metrics.mau)}
                      note="DAU / MAU"
                    />
                  </div>
                  <Panel
                    title={w("Tỷ lệ quay lại", "Retention")}
                    note={w(
                      "Quay lại đúng ngày thứ 1, 7 hoặc 30",
                      "Return on exactly day 1, 7 or 30",
                    )}
                  >
                    <DataTable
                      headers={[
                        w("Ngày đăng ký", "Registration day"),
                        w("Đăng ký", "Accounts"),
                        "D1",
                        "D7",
                        "D30",
                      ]}
                      rows={s.retention.map((c) => [
                        c.day,
                        c.registered,
                        ...[c.d1, c.d7, c.d30].map((v) =>
                          v.eligible
                            ? `${pct(v.returned, v.eligible)} (${v.returned}/${v.eligible})`
                            : w("Chưa đủ ngày", "Not yet eligible"),
                        ),
                      ])}
                    />
                  </Panel>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
