import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { text, useLanguage } from "../../i18n";
import LearnerNav from "./LearnerNav";

export default function LearnerLayout() {
  const { pathname } = useLocation(),
    { t } = useLanguage();
  const heading =
    pathname === "/progress"
      ? text("Tiến độ học của tôi", "My progress")
      : pathname === "/settings"
        ? text("Cài đặt", "Settings")
        : pathname.endsWith("/saved")
          ? text("Bài đã lưu", "Saved problems")
          : pathname.endsWith("/submissions")
            ? text("Bài đã nộp", "My submissions")
            : text("Hồ sơ của tôi", "My profile");
  return (
    <section className="learner-page learner-layout">
      <h1>{t(heading)}</h1>
      <LearnerNav />
      <Suspense
        fallback={
          <div className="learner-pending" role="status">
            {t(text("Đang tải…", "Loading…"))}
          </div>
        }
      >
        <div className="learner-content" key={pathname}>
          <Outlet />
        </div>
      </Suspense>
    </section>
  );
}
