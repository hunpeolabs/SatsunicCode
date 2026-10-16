import AchievementPanel from "../achievements/AchievementPanel";
import { LoadingRegion } from "../../components/LoadingRegion";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "../../components/AccountMenu";
import { useSession } from "../../session";
import { text, useLanguage } from "../../i18n";
import { practiceCounts } from "../../../../../packages/domain/src/progress";
import { getLearnerDashboard } from "./api";
import { useLearnerData } from "./useLearnerData";
import { StateNotice } from "./StateNotice";
import ProfileForm from "./ProfileForm";
export default function Profile() {
  const user = useSession(),
    { t } = useLanguage(),
    resource = useLearnerData(getLearnerDashboard, true),
    [editing, setEditing] = useState(false),
    [saved, setSaved] = useState(false),
    trigger = useRef<HTMLButtonElement>(null);
  if (!user || user.isAnonymous) return null;
  const data = resource.data,
    profile = data?.profile,
    count = data ? practiceCounts(data.statuses, "all") : null;
  return (
    <div className="learner-profile">
      <StateNotice
        read
        stale={!!data}
        loading={resource.loading && !!data}
        error={resource.error}
        retry={() => void resource.reload()}
      />
      <LoadingRegion loading={resource.loading && !resource.error && !data}>
        <div className="learner-grid account-profile-grid">
          <section className="learner-panel">
            <div className="google-profile">
              <Avatar large />
              <div>
                <p className="learner-kicker">
                  {t(text("HỒ SƠ RIÊNG TƯ", "PRIVATE PROFILE"))}
                </p>
                <h2>
                  {profile?.displayName ||
                    user.displayName ||
                    t(text("Người học", "Learner"))}
                </h2>
                {profile?.targetRole && <p>{profile.targetRole}</p>}
              </div>
            </div>
            {profile?.bio && <p className="learner-bio">{profile.bio}</p>}
            {profile && (
              <button
                ref={trigger}
                onClick={() => {
                  setSaved(false);
                  setEditing(true);
                }}
              >
                {t(text("Chỉnh sửa hồ sơ", "Edit profile"))}
              </button>
            )}
            {saved && (
              <p role="status">{t(text("Đã lưu hồ sơ.", "Profile saved."))}</p>
            )}
            <hr />
            <h3>{t(text("Tài khoản đăng nhập", "Sign-in account"))}</h3>
            {user.email && <p className="learner-wrap">{user.email}</p>}
            <p className="muted">
              {user.providerData.some((p) => p.providerId === "google.com")
                ? "Google"
                : user.providerData.some((p) => p.providerId === "password")
                  ? t(text("Email và mật khẩu", "Email and password"))
                  : t(text("Nhà cung cấp tài khoản", "Account provider"))}
            </p>
            <p className="muted">
              {t(
                text(
                  "Tên học tập chỉ dùng trong hồ sơ này. Tên và ảnh ở thanh tài khoản lấy từ tài khoản đăng nhập.",
                  "Your learning name applies to this profile. The account menu uses your sign-in name and photo.",
                ),
              )}
            </p>
          </section>
          {data && (
            <aside className="learner-stack">
              <section className="learner-panel">
                <h2>{t(text("Nhịp học của bạn", "Your learning rhythm"))}</h2>
                {profile && (
                  <>
                    <p>{profile.timezone}</p>
                    <p>
                      {profile.weeklyDayGoal
                        ? t(
                            text(
                              `Mục tiêu ${profile.weeklyDayGoal} ngày học / tuần`,
                              `Goal: ${profile.weeklyDayGoal} learning days / week`,
                            ),
                          )
                        : t(
                            text(
                              "Chưa đặt mục tiêu tuần.",
                              "No weekly goal set.",
                            ),
                          )}
                    </p>
                  </>
                )}
                {count && (
                  <dl className="learner-stats">
                    <div>
                      <dt>
                        {t(
                          text(
                            "Bài tự ghi nhận đã luyện",
                            "Self-reported practiced",
                          ),
                        )}
                      </dt>
                      <dd>
                        {count.practiced} / {count.total}
                      </dd>
                    </div>
                    <div>
                      <dt>{t(text("Bài cần ôn", "Problems to review"))}</dt>
                      <dd>{count.review}</dd>
                    </div>
                  </dl>
                )}
                <Link className="button primary" to="/progress">
                  {t(text("Xem tiến độ học", "View my progress"))}
                </Link>
              </section>
              <section className="learner-panel">
                <h2>{t(text("Kết quả được chấm", "Graded results"))}</h2>
                <p>
                  {t(
                    text(
                      "Tiến độ tự ghi nhận không phải kết quả được chấm. Xem các kết quả đã lưu trong Bài đã nộp.",
                      "Self-reported progress is separate from graded results. View stored results in Submissions.",
                    ),
                  )}
                </p>
                <Link to="/account/submissions">
                  {t(text("Xem bài đã nộp", "View submissions"))}
                </Link>
              </section>
            </aside>
          )}
        </div>
      </LoadingRegion>
      <AchievementPanel key={user.uid} />
      {editing && profile && (
        <ProfileForm
          profile={profile}
          close={(didSave) => {
            setEditing(false);
            setSaved(!!didSave);
            requestAnimationFrame(() => trigger.current?.focus());
            if (didSave) void resource.reload();
          }}
        />
      )}
    </div>
  );
}
