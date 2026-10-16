import { LoadingState } from "../../components/LoadingRegion";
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
      <header className="account-page-heading">
        <p className="learner-kicker">
          {t(text("TÀI KHOẢN CỦA BẠN", "YOUR ACCOUNT"))}
        </p>
        <h1>{t(heading)}</h1>
      </header>
      <LearnerNav />
      <Suspense fallback={<LoadingState className="learner-pending" />}>
        <div className="learner-content" key={pathname}>
          <Outlet />
        </div>
      </Suspense>
    </section>
  );
}
