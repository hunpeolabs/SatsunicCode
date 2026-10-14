import {
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  beginVerification,
  cancelVerification,
  challengeSiteKey,
  completeVerification,
  failVerification,
  loadRecaptcha,
  subscribeVerification,
  verificationReady,
  verificationSnapshot,
} from "./recaptcha";
import "./VerificationHost.css";

let root: Root | null = null;
export function mountVerificationHost() {
  if (root) return;
  const container = document.createElement("div");
  container.dataset.feedcodeVerificationRoot = "true";
  document.body.append(container);
  root = createRoot(container);
  root.render(<VerificationHost />);
}
const COPY = {
  vi: {
    title: "Xác minh để gửi",
    errorTitle: "Chưa hoàn tất xác minh",
    expiredTitle: "Xác minh đã hết hạn",
    note: "Hoàn thành bước xác minh để gửi nội dung. Phần đang nhập vẫn được giữ.",
    loading: "Đang chuẩn bị xác minh…",
    ready: "",
    verifying: "Đang xác minh…",
    error:
      "Chưa hoàn tất xác minh. Quay lại để thử lại, phần đang nhập vẫn còn.",
    expired: "Lần xác minh đã hết hạn. Quay lại để bắt đầu lần mới.",
    verify: "Xác minh và gửi",
    back: "Quay lại",
    close: "Đóng xác minh",
    disclosure: "Được bảo vệ bằng reCAPTCHA.",
    privacy: "Quyền riêng tư",
    terms: "Điều khoản",
  },
  en: {
    title: "Verify before sending",
    errorTitle: "Verification incomplete",
    expiredTitle: "Verification expired",
    note: "Complete verification to send your content. Your edits are still here.",
    loading: "Preparing verification…",
    ready: "",
    verifying: "Verifying…",
    error:
      "Verification did not finish. Go back to try again. Your edits are still here.",
    expired: "Verification expired. Go back to start a new attempt.",
    verify: "Verify and send",
    back: "Back",
    close: "Close verification",
    disclosure: "Protected by reCAPTCHA.",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
  },
};
export default function VerificationHost() {
  const view = useSyncExternalStore(
      subscribeVerification,
      verificationSnapshot,
    ),
    heading = useRef<HTMLHeadingElement>(null);
  const id = view?.id,
    locale = view?.locale ?? "vi",
    copy = COPY[locale];
  const callback = id === undefined ? "" : `feedcodeVerificationToken${id}`;
  const failure = id === undefined ? "" : `feedcodeVerificationError${id}`;
  const expiry = id === undefined ? "" : `feedcodeVerificationExpired${id}`;
  useLayoutEffect(() => {
    if (id === undefined) return;
    const appRoot = document.getElementById("root"),
      previousInert = appRoot?.inert;
    const prior = document.activeElement;
    if (appRoot) appRoot.inert = true;
    heading.current?.focus();
    return () => {
      if (appRoot) appRoot.inert = previousInert ?? false;
      if (
        prior instanceof HTMLElement &&
        prior.isConnected &&
        !prior.closest("[inert]") &&
        !prior.matches(":disabled")
      )
        prior.focus();
    };
  }, [id]);
  useEffect(() => {
    if (id === undefined) return;
    const loader = new AbortController();
    const names = [callback, failure, expiry],
      globals = window as unknown as Record<string, unknown>;
    globals[callback] = (token: string) => completeVerification(id, token);
    globals[failure] = () => failVerification(id);
    globals[expiry] = () => failVerification(id, true);
    // Each intent gets a new immutable callback and button. Old callbacks cannot authorize a later intent.
    void loadRecaptcha(challengeSiteKey(), locale, id, loader.signal).then(
      () => verificationReady(id),
      () => failVerification(id),
    );
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelVerification();
      }
    };
    window.addEventListener("keydown", escape);
    return () => {
      loader.abort();
      window.removeEventListener("keydown", escape);
      for (const name of names) globals[name] = () => {};
      setTimeout(() => {
        for (const name of names) delete globals[name];
      }, 120000);
    };
  }, [id, callback, failure, expiry, locale]);
  if (!view) return null;
  const terminal = view.phase === "error" || view.phase === "expired";
  return (
    <div className="verification-shield">
      <section
        className="verification-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="verification-title"
        aria-describedby="verification-note"
        lang={locale}
      >
        <header>
          <h2 id="verification-title" tabIndex={-1} ref={heading}>
            {view.phase === "error"
              ? copy.errorTitle
              : view.phase === "expired"
                ? copy.expiredTitle
                : copy.title}
          </h2>
          <button
            type="button"
            className="verification-close"
            onClick={() => cancelVerification()}
            aria-label={copy.close}
          >
            ×
          </button>
        </header>
        <p id="verification-note">{copy.note}</p>
        <p className="verification-status" role="status" aria-live="polite">
          {copy[view.phase]}
        </p>
        <button
          key={view.id}
          id={`feedcode-policy-${view.id}`}
          type="button"
          className="verification-primary g-recaptcha"
          data-sitekey={challengeSiteKey()}
          data-action={view.action}
          data-callback={callback}
          data-error-callback={failure}
          data-expired-callback={expiry}
          hidden={terminal || view.phase === "verifying"}
          disabled={view.phase !== "ready"}
          onClickCapture={(event) => {
            if (
              verificationSnapshot()?.id !== view.id ||
              verificationSnapshot()?.phase !== "ready"
            ) {
              event.preventDefault();
              event.stopPropagation();
              return;
            }
            beginVerification(view.id);
          }}
        >
          {copy.verify}
        </button>
        <button
          type="button"
          className="verification-back"
          onClick={() => cancelVerification()}
        >
          {copy.back}
        </button>
        <p className="verification-disclosure">
          {copy.disclosure}
          <br />
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.privacy}
          </a>{" "}
          ·{" "}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.terms}
          </a>
        </p>
      </section>
    </div>
  );
}
