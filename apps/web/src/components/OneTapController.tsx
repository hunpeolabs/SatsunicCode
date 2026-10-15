import { useToastNotice } from "../hooks/useToastNotice";
import { useEffect, useState } from "react";
import { auth, googleClientId, googleOneTapReady } from "../firebase";
import { startGoogleOneTap } from "../google-one-tap";
import { useAccountControls, useSession } from "../session";
import { text, useLanguage } from "../i18n";
export default function OneTapController() {
  const user = useSession(),
    { ready, failed, promptVersion, suppressed, googlePending } =
      useAccountControls(),
    { t } = useLanguage();
  const [error, setError] = useState(false);
  const { notify } = useToastNotice();
  useEffect(() => {
    setError(false);
    if (
      !ready ||
      suppressed ||
      googlePending ||
      !googleOneTapReady ||
      (user && !user.isAnonymous)
    )
      return;
    const controller = new AbortController();
    let cleanup: (() => void) | undefined;
    void startGoogleOneTap(
      auth,
      googleClientId,
      () => {
        if (!controller.signal.aborted) setError(true);
      },
      controller.signal,
    )
      .then((stop) => {
        if (controller.signal.aborted) stop();
        else cleanup = stop;
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => {
      controller.abort();
      cleanup?.();
    };
  }, [ready, suppressed, googlePending, user?.uid, promptVersion]);
  useEffect(() => {
    if (error || failed)
      notify(
        t(
          text(
            "Chưa đăng nhập được bằng gợi ý Google. Dùng nút đăng nhập để thử lại.",
            "Google sign-in suggestion did not complete. Use the sign-in button to try again.",
          ),
        ),
        "warning",
      );
  }, [error, failed, notify, t]);
  return null;
}
