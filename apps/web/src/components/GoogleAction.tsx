import { trackAction } from "../analytics";
import { useId, type ReactNode } from "react";
import { useAccountControls } from "../session";
import { googleOneTapReady } from "../firebase";
import { useToastNotice } from "../hooks/useToastNotice";
import { useLanguage, text } from "../i18n";
export default function GoogleAction({
  children,
  className = "button",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { requestGoogle, ready, failed, googlePending, googleError } =
      useAccountControls(),
    { t } = useLanguage();
  const { notify } = useToastNotice();
  const statusId = useId();
  return (
    <>
      <button
        type="button"
        className={`${className} google-signin`}
        disabled={googlePending || (googleOneTapReady && (!ready || failed))}
        aria-busy={googlePending}
        aria-describedby={googlePending || googleError ? statusId : undefined}
        onClick={() => {
          if (!googleOneTapReady) trackAction("login_intent");
          if (googleOneTapReady) requestGoogle();
          else
            notify(
              t(
                text(
                  "Đăng nhập Google chưa khả dụng ở môi trường này.",
                  "Google sign-in is unavailable in this environment.",
                ),
              ),
              "warning",
            );
        }}
      >
        <img
          src="/brand/google-g.png"
          width="20"
          height="20"
          alt=""
          aria-hidden="true"
        />
        <span>
          {googlePending ? t(text("Đang đăng nhập…", "Signing in…")) : children}
        </span>
      </button>
      {googlePending && (
        <span
          id={statusId}
          role="status"
          style={{
            display: "block",
            maxWidth: "40ch",
            marginTop: 8,
            lineHeight: 1.5,
          }}
        >
          {t(
            text(
              "Hoàn tất đăng nhập trong cửa sổ Google.",
              "Complete sign-in in the Google window.",
            ),
          )}
        </span>
      )}
      {googleError && !googlePending && (
        <span
          id={statusId}
          role="alert"
          style={{
            display: "block",
            maxWidth: "40ch",
            marginTop: 8,
            lineHeight: 1.5,
          }}
        >
          {googleError === "blocked"
            ? t(
                text(
                  "Cửa sổ đăng nhập bị chặn. Cho phép cửa sổ bật lên rồi thử lại.",
                  "The sign-in window was blocked. Allow pop-ups, then try again.",
                ),
              )
            : t(
                text(
                  "Chưa đăng nhập được. Bạn có thể thử lại.",
                  "Sign-in did not complete. You can try again.",
                ),
              )}
        </span>
      )}
    </>
  );
}
