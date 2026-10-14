import { useState } from "react";
import { text, useLanguage } from "../../i18n";
import {
  localDay,
  shiftDay,
} from "../../../../../packages/domain/src/progress";
import type { LearnerDashboard } from "../../../../../packages/contracts/src/progress";
export default function ActivityCalendar({
  data,
  retry,
}: {
  data: LearnerDashboard;
  retry: () => void;
}) {
  const { t, locale } = useLanguage(),
    [selected, setSelected] = useState<string | null>(null);
  const first = Math.max(
    data.historyStartMs ?? Infinity,
    data.profile.timezoneSinceMs ?? 0,
  );
  const start = Number.isFinite(first)
    ? localDay(first, data.profile.timezone)
    : null;
  const countFor = (day: string) =>
    data.days.find((d) => d.day === day)?.count ?? 0;
  const dateLabel = (day: string) =>
    new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(`${day}T12:00:00Z`));
  const label = (day: string) =>
    !start || day < start
      ? t(text("Chưa ghi nhận lịch sử", "History not recorded"))
      : countFor(day)
        ? t(
            text(
              `${countFor(day)} nội dung có mốc học mới`,
              `${countFor(day)} resources with new learning milestones`,
            ),
          )
        : t(text("Không có mốc học mới", "No new learning milestones"));
  return (
    <section className="learner-panel">
      <h2>
        {t(
          text(
            "Lịch học · 12 tuần gần đây",
            "Learning calendar · Last 12 weeks",
          ),
        )}
      </h2>
      <p className="muted">
        {data.profile.timezone} ·{" "}
        {t(text("Tuần từ thứ Hai", "Weeks start on Monday"))}
      </p>
      {!data.daysAvailable ? (
        <div role="alert">
          <p>
            {t(
              text(
                "Chưa tải được lịch học. Số ngày tuần này chưa xác định.",
                "The calendar could not be loaded. This week's active days are unknown.",
              ),
            )}
          </p>
          <button onClick={retry}>
            {t(text("Tải lại lịch", "Reload calendar"))}
          </button>
        </div>
      ) : (
        <>
          <div
            className="learner-calendar"
            aria-label={t(
              text("Lịch học theo ngày", "Daily learning calendar"),
            )}
          >
            {Array.from({ length: 84 }, (_, i) =>
              shiftDay(data.calendarFrom, i),
            ).map((day) => (
              <button
                key={day}
                className={
                  countFor(day)
                    ? "active"
                    : !start || day < start
                      ? "unrecorded"
                      : ""
                }
                aria-pressed={selected === day}
                aria-label={`${dateLabel(day)}: ${label(day)}`}
                title={`${dateLabel(day)}: ${label(day)}`}
                onClick={() => setSelected(day)}
              >
                <span className="sr-only">{dateLabel(day)}</span>
              </button>
            ))}
          </div>
          <p role="status">
            {selected
              ? `${dateLabel(selected)}: ${label(selected)}`
              : t(
                  text(
                    "Chọn một ngày để xem chi tiết.",
                    "Select a day for details.",
                  ),
                )}
          </p>
          <dl className="learner-stats">
            <div>
              <dt>{t(text("Chuỗi hiện tại", "Current streak"))}</dt>
              <dd>
                {data.currentStreak} {t(text("ngày", "days"))}
              </dd>
            </div>
            <div>
              <dt>
                {t(
                  text(
                    "Chuỗi dài nhất trong kỳ múi giờ này",
                    "Best streak in this timezone period",
                  ),
                )}
              </dt>
              <dd>
                {data.bestStreak} {t(text("ngày", "days"))}
              </dd>
            </div>
          </dl>
          <details>
            <summary>
              {t(text("Xem lịch dạng danh sách", "View calendar as a list"))}
            </summary>
            {data.days.length ? (
              <ul>
                {data.days.map((d) => (
                  <li key={d.day}>
                    {dateLabel(d.day)}: {label(d.day)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                {t(
                  text(
                    "Chưa có ngày ghi nhận mốc học trong kỳ này.",
                    "No days with recorded milestones in this period.",
                  ),
                )}
              </p>
            )}
          </details>
        </>
      )}
      <p className="muted">
        {t(
          text(
            "Một nội dung chỉ tính một lần mỗi ngày. Lịch ghi lần đầu bạn đánh dấu một mốc học; đổi qua lại không thêm hoạt động. Mở bài và lưu nháp không tính ngày học.",
            "Each resource counts once per day. The calendar records the first time you mark a learning milestone; toggling does not add activity. Opening pages and saving drafts do not count.",
          ),
        )}
      </p>
      {data.profile.timezoneSinceMs && (
        <p className="muted">
          {t(text("Kỳ múi giờ bắt đầu", "Timezone period starts"))}:{" "}
          {new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
            timeZone: data.profile.timezone,
          }).format(data.profile.timezoneSinceMs)}
          .{" "}
          {t(
            text(
              "Hoạt động trước kỳ này giữ múi giờ cũ trong lịch sử bên dưới.",
              "Earlier activity keeps its original timezone in the history below.",
            ),
          )}
        </p>
      )}
    </section>
  );
}
