import { Link, useLocation } from "react-router-dom";
import { text, useLanguage } from "../../i18n";
import "./learner.css";
export default function LearnerNav() {
  const { t } = useLanguage(),
    { pathname } = useLocation();
  return (
    <nav
      className="account-page-tabs"
      aria-label={t(text("Quản lý tài khoản", "Account pages"))}
    >
      {[
        ["/account", text("Hồ sơ", "Profile")],
        ["/progress", text("Tiến độ", "Progress")],
        ["/account/saved", text("Bài đã lưu", "Saved problems")],
        ["/account/submissions", text("Bài đã nộp", "Submissions")],
        ["/settings", text("Cài đặt", "Settings")],
      ].map(([href, label]) => (
        <Link
          key={href as string}
          to={href as string}
          aria-current={pathname === href ? "page" : undefined}
        >
          {t(label as { vi: string; en: string })}
        </Link>
      ))}
    </nav>
  );
}
