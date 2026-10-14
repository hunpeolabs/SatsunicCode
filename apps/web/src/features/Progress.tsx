import { VersionedProgress } from "../studio/LearnerStudio";
import { useAccountControls, useSession } from "../session";
import { text, useLanguage } from "../i18n";
import LearnerSignIn from "./learner/LearnerSignIn";
import ProgressDashboard from "./learner/ProgressDashboard";
export default function Progress() {
  const user = useSession(),
    { ready, failed } = useAccountControls(),
    { t } = useLanguage();
  return (
    <>
      {!ready ? (
        <p role="status">
          {t(
            failed
              ? text(
                  "Chưa khôi phục được phiên đăng nhập. Tải lại trang để thử lại.",
                  "Your session could not be restored. Reload to retry.",
                )
              : text(
                  "Đang khôi phục phiên đăng nhập…",
                  "Restoring your session…",
                ),
          )}
        </p>
      ) : !user || user.isAnonymous ? (
        <LearnerSignIn kind="progress" />
      ) : (
        <>
          <ProgressDashboard key={user.uid} />
          <VersionedProgress />
        </>
      )}
    </>
  );
}
