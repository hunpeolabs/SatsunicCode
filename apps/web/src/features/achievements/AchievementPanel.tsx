import { countryCodes } from "../../../../../packages/contracts/src/growth";
import { countryLabel } from "../../growth/labels";
import { useEffect, useRef, useState } from "react";
import { useSession } from "../../session";
import { useWords } from "../../studio/ui";
import {
  callGrowth,
  growthError,
  growthEnabled,
  useGrowth,
} from "../../growth/api";
import {
  Panel,
  Stat,
  DataTable,
  styles,
} from "../../studio/growth/GrowthCharts";
interface Preferences {
  publicParticipation: boolean;
  publicName: string | null;
  country: string | null;
  displayCountry: boolean;
  revision: number;
}
interface Own {
  adjustments: { deltaXP: number; at: number }[];
  xp: number;
  solves: number;
  pending: boolean;
  badges: {
    id: string;
    vi: string;
    en: string;
    target: number;
    kind: string;
    earned: boolean;
    progress: number;
  }[];
  preferences: Preferences;
  asOf: number;
}
interface Ranking {
  state: string;
  asOf: number | null;
  entries: {
    publicKey: string;
    name: string;
    country: string | null;
    score: number;
    rank: number;
  }[];
  nextCursor: string | null;
}
export default function AchievementPanel() {
  const user = useSession(),
    { w, en } = useWords(),
    [period, setPeriod] = useState("week"),
    [country, setCountry] = useState(""),
    [cursor, setCursor] = useState<string>(),
    [draft, setDraft] = useState<Preferences>(),
    [command, setCommand] = useState<{
      requestId: string;
      expectedRevision: number;
      input: Omit<Preferences, "revision">;
    }>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false),
    [savedRevision, setSavedRevision] = useState(0);
  const own = useGrowth<Own>(
      "getOwnAchievements",
      {},
      !!user && !user.isAnonymous && growthEnabled("achievements"),
    ),
    ranking = useGrowth<Ranking>(
      "getLeaderboard",
      {
        track: "dsa",
        period,
        ...(country ? { country } : {}),
        ...(cursor ? { cursor } : {}),
      },
      growthEnabled("achievements"),
    );
  const liveUid = useRef(user?.uid);
  liveUid.current = user?.uid;
  useEffect(() => {
    setDraft(undefined);
    setCommand(undefined);
    setError("");
    setBusy(false);
    setSaved(false);
    setSavedRevision(0);
    setCursor(undefined);
  }, [user?.uid]);
  async function save() {
    if (!draft || busy) return;
    const uid = user?.uid;
    setBusy(true);
    setError("");
    const revision = draft.revision,
      input = {
        publicParticipation: draft.publicParticipation,
        publicName: draft.publicName,
        country: draft.country,
        displayCountry: draft.displayCountry,
      },
      cmd = command ?? {
        requestId: crypto.randomUUID(),
        expectedRevision: revision,
        input,
      };
    setCommand(cmd);
    try {
      await callGrowth("changeAchievementPreferences", cmd);
      if (liveUid.current !== uid) return;
      setDraft(undefined);
      setCommand(undefined);
      window.dispatchEvent(new Event("studio:saved"));
      setSaved(true);
      setSavedRevision(cmd.expectedRevision + 1);
      own.reload();
      ranking.reload();
    } catch (e) {
      if (liveUid.current !== uid) return;
      setError(growthError(e, en));
      if (
        String((e as { code?: string }).code).match(
          /aborted|invalid-argument|permission-denied|unauthenticated|failed-precondition|resource-exhausted/,
        )
      )
        setCommand(undefined);
    } finally {
      if (liveUid.current === uid) setBusy(false);
    }
  }
  if (!growthEnabled("achievements")) return null;
  return (
    <div className={styles.root}>
      {!!own.error && (
        <p role="alert">
          {growthError(own.error, en)}{" "}
          <button onClick={own.reload}>{w("Thử lại", "Retry")}</button>
        </p>
      )}
      {own.value && (
        <>
          <div className={styles.stats}>
            <Stat label="XP DSA" value={own.value.xp} />
            <Stat label={w("Bài đúng", "Solved")} value={own.value.solves} />
            <Stat
              label="Badge"
              value={own.value.badges.filter((b) => b.earned).length}
            />
            <Stat
              label={w("Trạng thái", "Status")}
              value={
                own.value.pending
                  ? w("Đang cập nhật", "Updating")
                  : own.value.asOf
                    ? w("Đã cập nhật", "Updated")
                    : w("Chưa có bài đúng", "No solves yet")
              }
            />
          </div>
          <div className={styles.grid}>
            {own.value.badges.map((b) => (
              <Panel
                key={b.id}
                title={en ? b.en : b.vi}
                note={
                  b.earned ? w("Đã đạt", "Earned") : w("Chưa đạt", "Not earned")
                }
              >
                <p>
                  {b.progress} / {b.target}{" "}
                  {b.kind === "solves"
                    ? w(
                        "bài khác nhau được chấm đúng",
                        "different accepted problems",
                      )
                    : b.kind === "topics"
                      ? w("chủ đề có bài đúng", "topics with accepted problems")
                      : w(
                          "ngày có bài đúng trong tuần UTC",
                          "days with accepted problems in a UTC week",
                        )}
                </p>
                <progress
                  value={b.progress}
                  max={b.target}
                  aria-label={en ? b.en : b.vi}
                />
              </Panel>
            ))}
          </div>
          {own.value.adjustments?.length > 0 && (
            <Panel
              title={w("Điều chỉnh XP", "XP adjustments")}
              note={w(
                "Kết quả chấm trước đã thay đổi.",
                "An earlier evaluation changed.",
              )}
            >
              <ul>
                {own.value.adjustments.map((a, i) => (
                  <li key={i}>
                    {a.deltaXP} XP ·{" "}
                    {new Date(a.at).toLocaleDateString(en ? "en" : "vi")}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <button
            disabled={
              !!command ||
              busy ||
              own.loading ||
              own.value.preferences.revision < savedRevision
            }
            onClick={() => {
              setDraft({ ...own.value!.preferences });
              setSaved(false);
              setError("");
            }}
          >
            {w("Cài đặt hiển thị", "Visibility settings")}
          </button>
          {saved && (
            <p role="status">{w("Đã lưu lựa chọn.", "Preferences saved.")}</p>
          )}
          {draft && (
            <Panel title={w("Tham gia bảng xếp hạng", "Join the leaderboard")}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save();
                }}
              >
                <fieldset disabled={busy || !!command}>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.publicParticipation}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          publicParticipation: e.target.checked,
                        })
                      }
                    />
                    {w("Hiển thị tên và XP của tôi", "Show my name and XP")}
                  </label>
                  <div className={styles.filters}>
                    <label>
                      {w("Tên công khai", "Public name")}
                      <input
                        value={draft.publicName ?? ""}
                        maxLength={40}
                        required={draft.publicParticipation}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            publicName: e.target.value || null,
                          })
                        }
                      />
                    </label>
                    <label>
                      {w("Quốc gia · tùy chọn", "Country · optional")}
                      <select
                        value={draft.country ?? ""}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            country: e.target.value || null,
                          })
                        }
                      >
                        <option value="">
                          {w("Chưa chọn", "Not selected")}
                        </option>
                        {countryCodes.map((c) => (
                          <option key={c} value={c}>
                            {countryLabel(c, en)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.displayCountry}
                      onChange={(e) =>
                        setDraft({ ...draft, displayCountry: e.target.checked })
                      }
                    />
                    {w("Hiển thị quốc gia", "Show country")}
                  </label>
                </fieldset>
                <p>
                  {w(
                    "Email luôn riêng tư. Rời bảng xếp hạng vẫn giữ XP.",
                    "Your email stays private. Leaving the leaderboard keeps your XP.",
                  )}
                </p>
                {!!error && (
                  <p role="alert">
                    {error}{" "}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        const uid = user?.uid;
                        setBusy(true);
                        try {
                          const fresh = await callGrowth<Own>(
                            "getOwnAchievements",
                            {},
                          );
                          if (liveUid.current === user?.uid) {
                            setDraft((d) =>
                              d
                                ? { ...d, revision: fresh.preferences.revision }
                                : d,
                            );
                            setCommand(undefined);
                            setError("");
                            own.reload();
                          }
                        } catch (e) {
                          setError(growthError(e, en));
                        } finally {
                          if (liveUid.current === uid) setBusy(false);
                        }
                      }}
                    >
                      {w("Tải bản mới", "Reload latest")}
                    </button>
                  </p>
                )}
                <button type="submit" disabled={busy}>
                  {busy
                    ? w("Đang lưu…", "Saving…")
                    : command
                      ? w("Kiểm tra lại", "Check again")
                      : w("Lưu lựa chọn", "Save preferences")}
                </button>{" "}
                <button
                  type="button"
                  disabled={busy || !!command}
                  onClick={() => {
                    setDraft(undefined);
                    setCommand(undefined);
                    window.dispatchEvent(new Event("studio:saved"));
                  }}
                >
                  {w("Đóng", "Close")}
                </button>
              </form>
            </Panel>
          )}
        </>
      )}
      <Panel
        title={w("Bảng xếp hạng DSA", "DSA leaderboard")}
        note={w(
          "Mỗi bài nhận XP một lần. Đồng điểm, đồng hạng.",
          "Each problem earns XP once. Equal scores share a rank.",
        )}
      >
        {country && (
          <p>
            {w(
              "Giữ thứ hạng toàn cầu khi lọc quốc gia.",
              "Country filters retain global ranks.",
            )}
          </p>
        )}
        <div className={styles.filters}>
          {[
            ["week", "Tuần", "Week"],
            ["month", "Tháng", "Month"],
            ["all", "Tất cả", "All time"],
          ].map(([v, vi, en]) => (
            <button
              key={v}
              aria-pressed={period === v}
              onClick={() => {
                setPeriod(v!);
                setCursor(undefined);
              }}
            >
              {w(vi!, en!)}
            </button>
          ))}
          <label>
            {w("Quốc gia", "Country")}
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCursor(undefined);
              }}
            >
              <option value="">{w("Toàn cầu", "Global")}</option>
              {countryCodes.map((c) => (
                <option key={c} value={c}>
                  {countryLabel(c, en)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!!ranking.error && (
          <p role="alert">
            {growthError(ranking.error, en)}{" "}
            <button onClick={ranking.reload}>{w("Thử lại", "Retry")}</button>
          </p>
        )}
        {ranking.loading && !ranking.value ? (
          <p role="status">{w("Đang tải…", "Loading…")}</p>
        ) : (
          <DataTable
            headers={[
              w("Hạng", "Rank"),
              w("Tên công khai", "Public name"),
              w("Quốc gia", "Country"),
              "XP",
            ]}
            rows={(ranking.value?.entries ?? []).map((e) => [
              e.rank,
              e.name,
              e.country ?? "—",
              e.score,
            ])}
          />
        )}
        <p className={styles.muted}>
          {ranking.value?.asOf
            ? `${w("Cập nhật", "Updated")}: ${new Date(ranking.value.asOf).toLocaleString()}`
            : w(
                "Đang tổng hợp bảng xếp hạng.",
                "The leaderboard is being prepared.",
              )}
        </p>
        <button disabled={!cursor} onClick={() => setCursor(undefined)}>
          {w("Về đầu", "First page")}
        </button>{" "}
        <button
          disabled={!ranking.value?.nextCursor || ranking.loading}
          onClick={() => setCursor(ranking.value!.nextCursor!)}
        >
          {w("Tiếp", "Next")}
        </button>
      </Panel>
    </div>
  );
}
