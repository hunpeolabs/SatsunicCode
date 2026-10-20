import { countryCodes } from "../../../../../packages/contracts/src/growth";
import { countryLabel, featureLabel, activityLabel } from "../../growth/labels";
import { useEffect, useRef, useState } from "react";
import { useGrowth, growthError } from "../../growth/api";
import { useWords } from "../ui";
import { Panel, DataTable, styles } from "./GrowthCharts";
interface Learner {
  learnerRef: string;
  name: string;
  country: string | null;
  joinedAt: number;
  lastActiveAt: number | null;
  xp: number;
  solves: number;
  activityState: string;
}
export default function UserDirectory({ scope }: { scope: string }) {
  const profileRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { w, en } = useWords(),
    [name, setName] = useState(""),
    [country, setCountry] = useState(""),
    [activity, setActivity] = useState(""),
    [cursor, setCursor] = useState<string>(),
    [selected, setSelected] = useState<string>(),
    day = (ms: number) => new Date(ms).toISOString().slice(0, 10),
    q = {
      fromDay: day(Date.now() - 89 * 86400000),
      untilDayInclusive: day(Date.now()),
      timezone: "UTC",
      scope,
      ...(name ? { namePrefix: name } : {}),
      ...(country && !name ? { country } : {}),
      ...(activity && !name ? { activity } : {}),
      ...(cursor ? { cursor } : {}),
    };
  const r = useGrowth<{ items: Learner[]; nextCursor: string | null }>(
      "listGrowthLearners",
      q,
    ),
    detail = useGrowth<{
      learner: Learner;
      badges: string[];
      activity: { feature: string; kind: string; at: number }[];
    }>("getGrowthLearner", { learnerRef: selected, scope }, !!selected);
  useEffect(() => {
    if (selected) profileRef.current?.focus();
  }, [selected]);
  const denied = [r.error, detail.error].find((e) =>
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
            r.reload();
            detail.reload();
          }}
        >
          {w("Thử lại", "Retry")}
        </button>
      </p>
    );
  return (
    <Panel
      title={w("Danh sách", "Directory")}
      note={
        name
          ? w("Tìm trên toàn bộ tài khoản", "Search all accounts")
          : w(
              "Đăng ký trong 90 ngày · quốc gia tự chọn · hồ sơ riêng tư",
              "Joined in 90 days · self-reported country · private profiles",
            )
      }
    >
      <div hidden={!!selected} ref={listRef} tabIndex={-1}>
        <div className={styles.filters}>
          <label>
            {w("Tìm theo đầu tên", "Name starts with")}
            <input
              value={name}
              maxLength={40}
              onChange={(e) => {
                setName(e.target.value);
                setCursor(undefined);
              }}
            />
          </label>
          <label>
            {w("Quốc gia", "Country")}
            <select
              disabled={!!name}
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCursor(undefined);
              }}
            >
              <option value="">{w("Tất cả", "All")}</option>
              {countryCodes.map((c) => (
                <option key={c} value={c}>
                  {countryLabel(c, en)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {w("Hoạt động", "Activity")}
            <select
              disabled={!!name}
              value={activity}
              onChange={(e) => {
                setActivity(e.target.value);
                setCursor(undefined);
              }}
            >
              <option value="">{w("Tất cả", "All")}</option>
              <option value="active">
                {w("Hoạt động trong 30 ngày", "Active in 30 days")}
              </option>
              <option value="inactive">
                {w("Không hoạt động trong 30 ngày", "No activity in 30 days")}
              </option>
            </select>
          </label>
        </div>
        {!!r.error && (
          <p role="alert">
            {growthError(r.error, en)}{" "}
            <button onClick={r.reload}>{w("Thử lại", "Retry")}</button>
          </p>
        )}
        {r.loading && !r.value ? (
          <p role="status">{w("Đang tải…", "Loading…")}</p>
        ) : !r.error ? (
          <DataTable
            headers={[
              w("Người học", "Learner"),
              w("Quốc gia", "Country"),
              w("Tham gia", "Joined"),
              w("Bài đúng", "Solved"),
              "XP",
              "",
            ]}
            rows={(r.value?.items ?? []).map((p) => [
              p.name || w("Người học", "Learner"),
              p.country ?? w("Chưa cung cấp", "Not provided"),
              day(p.joinedAt),
              p.solves,
              p.xp,
              <button onClick={() => setSelected(p.learnerRef)}>
                {w("Xem", "View")}
              </button>,
            ])}
          />
        ) : null}
        <div className={styles.filters}>
          <button disabled={!cursor} onClick={() => setCursor(undefined)}>
            {w("Về đầu", "First page")}
          </button>
          <button
            disabled={!r.value?.nextCursor || r.loading}
            onClick={() => setCursor(r.value!.nextCursor!)}
          >
            {w("Tiếp", "Next")}
          </button>
        </div>
      </div>
      {selected && (
        <section
          ref={profileRef}
          tabIndex={-1}
          aria-label={w("Hồ sơ người học", "Learner profile")}
        >
          <button
            onClick={() => {
              setSelected(undefined);
              requestAnimationFrame(() => listRef.current?.focus());
            }}
          >
            {w("Đóng hồ sơ", "Close profile")}
          </button>
          {detail.loading && <p role="status">{w("Đang tải…", "Loading…")}</p>}
          {!!detail.error && (
            <p role="alert">
              {growthError(detail.error, en)}{" "}
              <button onClick={detail.reload}>{w("Thử lại", "Retry")}</button>
            </p>
          )}
          {detail.value && (
            <>
              <h3>{detail.value.learner.name || w("Người học", "Learner")}</h3>
              <p>
                {detail.value.learner.solves} {w("bài đúng", "solved")} ·{" "}
                {detail.value.learner.xp} XP
              </p>
              <p>
                {w("Hoạt động gần nhất", "Last activity")}:{" "}
                {detail.value.learner.lastActiveAt
                  ? new Date(detail.value.learner.lastActiveAt).toLocaleString()
                  : w("Chưa có", "None yet")}
              </p>
              <DataTable
                headers={[
                  w("Thời gian", "Time"),
                  w("Tính năng", "Feature"),
                  w("Hoạt động", "Activity"),
                ]}
                rows={detail.value.activity.map((a) => [
                  new Date(a.at).toLocaleString(en ? "en" : "vi"),
                  featureLabel(a.feature, en),
                  activityLabel(a.kind, en),
                ])}
              />
            </>
          )}
        </section>
      )}
    </Panel>
  );
}
