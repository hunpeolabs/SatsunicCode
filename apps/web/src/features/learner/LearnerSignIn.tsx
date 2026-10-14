import GoogleAction from "../../components/GoogleAction";
import { text, useLanguage } from "../../i18n";

export default function LearnerSignIn({ kind }: { kind: string }) {
  const { t } = useLanguage();
  const title =
    kind === "progress"
      ? text("Lưu tiến độ của bạn", "Save your progress")
      : kind === "saved"
        ? text("Mở bài đã lưu", "Open your saved problems")
        : kind === "submissions"
          ? text("Xem bài đã nộp", "View your submissions")
          : text("Hồ sơ của bạn", "Your profile");
  const description =
    kind === "progress"
      ? text("Đăng nhập để đồng bộ việc học.", "Sign in to sync your learning.")
      : kind === "saved"
        ? text(
            "Đăng nhập để xem bài bạn đã lưu.",
            "Sign in to see your saved problems.",
          )
        : kind === "submissions"
          ? text(
              "Đăng nhập để xem bài bạn đã nộp.",
              "Sign in to see your submissions.",
            )
          : text(
              "Đăng nhập để xem và sửa hồ sơ.",
              "Sign in to view and edit your profile.",
            );
  return (
    <div className="learner-signin-area">
      <div className="learner-signin-card">
        <h2>{t(title)}</h2>
        <p className="muted">{t(description)}</p>
        <GoogleAction>
          {t(text("Tiếp tục với Google", "Continue with Google"))}
        </GoogleAction>
      </div>
    </div>
  );
}
