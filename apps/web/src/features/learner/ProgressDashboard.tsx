import { LoadingRegion } from "../../components/LoadingRegion";
import { useEffect, useRef, useState } from "react";
import { NavigationLink as Link } from "../../components/NavigationLink";
import { useSession } from "../../session";
import { auth } from "../../firebase";
import { text, useLanguage } from "../../i18n";
import {
  practiceCounts,
  learningDestination,
  learningTopics,
  suggestedPractice,
} from "../../../../../packages/domain/src/progress";
import {
  topicLabels,
  type DsaSet,
} from "../../../../../packages/domain/src/dsa-catalog";
import type { LearningEvent } from "../../../../../packages/contracts/src/progress";
import { getLearnerDashboard, getProgress } from "./api";
import { useLearnerData } from "./useLearnerData";
import { accountRead, accountProgressSchema } from "./account-read";
import { StateNotice } from "./StateNotice";
import ActivityCalendar from "./ActivityCalendar";
import PracticeProgressList from "./PracticeProgressList";
import ReviewQueue from "./ReviewQueue";
import LegacyProgress from "./LegacyProgress";
import { practiceLabels } from "./PracticeStatusControl";
const loadAccountProgress = async () =>
  accountProgressSchema.parse(await getProgress());
export default function ProgressDashboard() {
  const { t, locale } = useLanguage(),
    user = useSession(),
    resource = useLearnerData(getLearnerDashboard, true),
    legacy = useLearnerData(loadAccountProgress, true),
    [set, setSet] = useState<DsaSet>("neetcode150");
  const [history, setHistory] = useState<LearningEvent[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [paging, setPaging] = useState(false),
    [pageError, setPageError] = useState<unknown>(null),
    live = useRef(true),
    historyGeneration = useRef(0);
  const data = resource.data;
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    if (data?.eventsAvailable) {
      historyGeneration.current++;
      setPaging(false);
      setHistory(data.events);
      setCursor(data.nextEventCursor);
    }
  }, [data]);
  async function more() {
    if (!cursor || paging || !user) return;
    setPaging(true);
    setPageError(null);
    const uid = user.uid,
      generation = historyGeneration.current;
    try {
      const page = await accountRead(() => getLearnerDashboard(cursor));
      if (!page.eventsAvailable)
        throw Object.assign(new Error("History unavailable"), {
          code: "functions/unavailable",
        });
      if (
        live.current &&
        auth.currentUser?.uid === uid &&
        generation === historyGeneration.current
      ) {
        setHistory((old) => [
          ...new Map([...old, ...page.events].map((e) => [e.id, e])).values(),
        ]);
        setCursor(page.nextEventCursor);
      }
    } catch (e) {
      if (
        live.current &&
        auth.currentUser?.uid === uid &&
        generation === historyGeneration.current
      )
        setPageError(e);
    } finally {
      if (
        live.current &&
        auth.currentUser?.uid === uid &&
        generation === historyGeneration.current
      )
        setPaging(false);
    }
  }
  const eventTitle = (event: LearningEvent) => {
    if (event.resource.startsWith("practice:"))
      return learningDestination(`/practice/${event.resource.slice(9)}`);
    const topic = learningTopics.find((p) => p.id === event.resource.slice(6));
    return topic
      ? {
          path: `/roadmaps/dsa?topic=${encodeURIComponent(topic.topic)}`,
          title: topicLabels[topic.topic]!,
        }
      : null;
  };
  const eventStatus = (status: string) =>
    status === "REVIEWED"
      ? t(text("Đã xem lại", "Reviewed"))
      : t(
          practiceLabels[status as keyof typeof practiceLabels] ??
            text("Mốc học tự ghi nhận", "Self-reported milestone"),
        );
  if (!user || user.isAnonymous) return null;
  const count = data ? practiceCounts(data.statuses, set) : null,
    suggestion = data
      ? suggestedPractice(data.statuses, set, legacy.data?.resume ?? null)
      : null;
  const week = data?.daysAvailable
    ? data.days.filter((d) => d.day >= data.weekStart && d.day <= data.today)
        .length
    : null;
  return (
    <>
      <StateNotice
        read
        stale={!!data}
        loading={resource.loading}
        error={resource.error}
        retry={() => void resource.reload()}
      />
      {data && count && (
        <>
          <LoadingRegion loading={resource.loading && !resource.error}>
            <div className="learner-overview">
              <div>
                <span>
                  {t(
                    text("Đã luyện · Tự ghi nhận", "Practiced · Self-reported"),
                  )}
                </span>
                <strong>
                  {count.practiced} <small>/ {count.total}</small>
                </strong>
              </div>
              <div>
                <span>
                  {t(text("Cần ôn trong bộ bài", "To review in collection"))}
                </span>
                <strong>{count.review}</strong>
              </div>
              <div>
                <span>
                  {t(text("Ngày học tuần này", "Learning days this week"))}
                </span>
                <strong>
                  {week === null ? "—" : week}{" "}
                  {data.profile.weeklyDayGoal && (
                    <small>/ {data.profile.weeklyDayGoal}</small>
                  )}
                </strong>
              </div>
            </div>
          </LoadingRegion>
          <div className="learner-grid">
            <div className="learner-stack">
              <section className="learner-panel learner-resume">
                <div>
                  <p className="learner-kicker">
                    {suggestion?.reason === "RESUME"
                      ? t(text("TIẾP TỤC HỌC", "RESUME LEARNING"))
                      : suggestion?.reason === "REVIEW"
                        ? t(text("ÔN LẠI", "REVIEW NEXT"))
                        : t(text("BƯỚC TIẾP THEO", "NEXT STEP"))}
                  </p>
                  <h2>
                    {suggestion
                      ? t(suggestion.title)
                      : t(
                          text(
                            "Bạn đã đánh dấu luyện hết bộ bài này.",
                            "You marked every problem in this collection as practiced.",
                          ),
                        )}
                  </h2>
                  <p>
                    {suggestion?.reason === "RESUME"
                      ? t(
                          text(
                            "Bài mở gần nhất. Mở bài chưa có nghĩa đã hoàn thành.",
                            "Your most recently opened destination. Opening it does not mark completion.",
                          ),
                        )
                      : t(
                          text(
                            "Gợi ý từ bài cần ôn, rồi bài chưa đánh dấu đã luyện. Bạn luôn có thể chọn bài khác.",
                            "Suggestions use review flags, then the first unpracticed problem. You can always choose another.",
                          ),
                        )}
                  </p>
                  {!!legacy.data?.resume &&
                    !learningDestination(legacy.data.resume) && (
                      <p>
                        {t(
                          text(
                            "Bài gần nhất hiện không còn trang học. Bạn có thể chọn bài bên dưới hoặc mở lộ trình đã lưu.",
                            "Your last destination is unavailable. Choose a problem below or open your saved roadmap.",
                          ),
                        )}
                      </p>
                    )}
                </div>
                {suggestion && (
                  <Link className="button primary" to={suggestion.path}>
                    {t(text("Tiếp tục học", "Continue learning"))}
                  </Link>
                )}
              </section>
              <div className="learner-collection">
                <label>
                  {t(text("Bộ bài", "Collection"))}
                  <select
                    aria-label={t(text("Bộ bài", "Collection"))}
                    value={set}
                    onChange={(e) => setSet(e.target.value as DsaSet)}
                  >
                    <option value="neetcode150">NeetCode 150</option>
                    <option value="blind75">Blind 75</option>
                    <option value="all">
                      {t(
                        text("Tất cả bài tham chiếu", "All reference problems"),
                      )}
                    </option>
                  </select>
                </label>
                <span className="muted">
                  {t(
                    text(
                      "Mỗi bài tính một lần trong bộ đang chọn.",
                      "Each problem counts once in the selected collection.",
                    ),
                  )}
                </span>
              </div>
              <PracticeProgressList
                key={set}
                statuses={data.statuses}
                set={set}
                refresh={resource.reload}
              />
              <StateNotice
                read
                stale={!!legacy.data}
                loading={legacy.loading}
                error={legacy.error}
                retry={() => void legacy.reload()}
              />
              {legacy.data && (
                <LegacyProgress data={legacy.data} refresh={legacy.reload} />
              )}
              <section className="learner-panel">
                <h2>{t(text("Hoạt động gần đây", "Recent activity"))}</h2>
                {!data.eventsAvailable && (
                  <div role="alert">
                    <p>
                      {t(
                        text(
                          "Chưa tải được lịch sử hoạt động.",
                          "Activity history could not be loaded.",
                        ),
                      )}
                    </p>
                    <button onClick={() => void resource.reload()}>
                      {t(text("Tải lại hoạt động", "Reload activity"))}
                    </button>
                  </div>
                )}
                {data.eventsAvailable &&
                  (history.length ? (
                    <ol className="learner-history">
                      {history.map((event) => {
                        const destination = eventTitle(event);
                        return (
                          <li key={event.id}>
                            <div>
                              {destination ? (
                                <Link to={destination.path}>
                                  {t(destination.title)}
                                </Link>
                              ) : (
                                t(
                                  text(
                                    "Nội dung hiện không khả dụng",
                                    "Content is currently unavailable",
                                  ),
                                )
                              )}
                              <small>{eventStatus(event.status)}</small>
                            </div>
                            <time dateTime={new Date(event.atMs).toISOString()}>
                              {new Intl.DateTimeFormat(locale, {
                                dateStyle: "medium",
                                timeStyle: "short",
                                timeZone: event.timezone,
                              }).format(event.atMs)}
                              <small>{event.timezone}</small>
                            </time>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p>
                      {t(
                        text(
                          "Chưa có mốc học mới. Lịch sử cũ không được suy đoán từ bản nháp hoặc bài đã mở.",
                          "No new learning milestones yet. Earlier history is not inferred from drafts or opened pages.",
                        ),
                      )}
                    </p>
                  ))}
                <StateNotice
                  read
                  loading={paging}
                  error={pageError}
                  retry={() => void more()}
                />
                {cursor && (
                  <button disabled={paging} onClick={() => void more()}>
                    {t(text("Xem hoạt động trước đó", "Load earlier activity"))}
                  </button>
                )}
              </section>
            </div>
            <aside className="learner-stack">
              <section className="learner-panel">
                <h2>{t(text("Mục tiêu tuần", "Weekly goal"))}</h2>
                <p>
                  {data.profile.weeklyDayGoal
                    ? week === null
                      ? t(
                          text(
                            "Chưa xác định số ngày đã học tuần này.",
                            "This week's active days are unknown.",
                          ),
                        )
                      : t(
                          text(
                            `${week} / ${data.profile.weeklyDayGoal} ngày có mốc học mới`,
                            `${week} / ${data.profile.weeklyDayGoal} days with new learning milestones`,
                          ),
                        )
                    : t(
                        text(
                          "Đặt số ngày bạn muốn dành cho việc học mỗi tuần.",
                          "Choose how many days you want to learn each week.",
                        ),
                      )}
                </p>
                <Link to="/account">
                  {t(
                    text("Chỉnh mục tiêu trong hồ sơ", "Edit goal in profile"),
                  )}
                </Link>
              </section>
              <ActivityCalendar
                data={data}
                retry={() => void resource.reload()}
              />
              <ReviewQueue key={set} statuses={data.statuses} set={set} />
              <section className="learner-panel">
                <h2>{t(text("Kết quả được chấm", "Graded results"))}</h2>
                <p>
                  {t(
                    text(
                      "Đánh dấu đã luyện không tạo kết quả được chấm. Xem kết quả đã lưu trong Bài đã nộp.",
                      "Marking a problem as practiced does not create a graded result. View stored results in Submissions.",
                    ),
                  )}
                </p>
                <Link to="/account/submissions">
                  {t(text("Xem bài đã nộp", "View submissions"))}
                </Link>
              </section>
            </aside>
          </div>
          <p className="learner-freshness muted">
            {t(text("Đồng bộ gần nhất", "Last synced"))}:{" "}
            {new Intl.DateTimeFormat(locale, {
              timeStyle: "short",
              timeZone: data.profile.timezone,
            }).format(data.fetchedAtMs)}{" "}
            · {data.profile.timezone}{" "}
            <button
              onClick={() => {
                void resource.reload();
                void legacy.reload();
              }}
            >
              {t(text("Làm mới", "Refresh"))}
            </button>
          </p>
        </>
      )}
    </>
  );
}
