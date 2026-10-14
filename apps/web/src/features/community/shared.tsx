import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  beginProtectionJob,
  bindProtectionWork,
  cancelProtectionJobs,
  cancelVerification,
  subscribeVerification,
  verificationSnapshot,
  VerificationError,
} from "../../security/recaptcha";
import { useLanguage, text } from "../../i18n";
import { useSession } from "../../session";
import GoogleAction from "../../components/GoogleAction";
import Icon from "./Icon";
import "./community.css";
export function Hero({
  label,
  title,
  description,
  icon = "building",
}: {
  label: string;
  title: ReactNode;
  description: string;
  icon?: string;
}) {
  return (
    <div className="community-hero">
      <div>
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <span className="community-hero-icon">
        <Icon name={icon} />
      </span>
    </div>
  );
}
export function AccountRequired({ children }: { children: ReactNode }) {
  const user = useSession(),
    { t } = useLanguage();
  return user && !user.isAnonymous ? (
    <>{children}</>
  ) : (
    <div className="community-panel">
      <h2>{t(text("Đăng nhập để đóng góp", "Sign in to contribute"))}</h2>
      <p>
        {t(
          text(
            "Đọc nội dung công khai không cần đăng nhập.",
            "You can browse public content without signing in.",
          ),
        )}
      </p>
      <GoogleAction className="button primary">
        {t(text("Đăng nhập bằng Google", "Sign in with Google"))}
      </GoogleAction>
    </div>
  );
}
export function Dialog({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    frame = useRef<number | null>(null),
    internalClose = useRef(0),
    savedFocus = useRef<HTMLElement | null>(null),
    restoreFrame = useRef<number | null>(null),
    suspended = useRef(false),
    wasOpen = useRef(open),
    verification = useSyncExternalStore(
      subscribeVerification,
      verificationSnapshot,
    ),
    { t } = useLanguage();
  function revealControl() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const dialog = ref.current,
        control = document.activeElement;
      if (
        !dialog?.open ||
        !(control instanceof HTMLElement) ||
        !dialog.contains(control) ||
        !control.matches("input,select,textarea")
      )
        return;
      const bounds = control.getBoundingClientRect(),
        head = dialog
          .querySelector(".community-dialog-head")
          ?.getBoundingClientRect(),
        footer = dialog
          .querySelector(".community-form-footer")
          ?.getBoundingClientRect();
      if (footer && bounds.bottom > footer.top - 10)
        dialog.scrollTop += bounds.bottom - footer.top + 10;
      else if (head && bounds.top < head.bottom + 10)
        dialog.scrollTop -= head.bottom - bounds.top + 10;
    });
  }
  useLayoutEffect(() => {
    if (wasOpen.current && !open) cancelProtectionJobs();
    wasOpen.current = open;
    const dialog = ref.current;
    if (!dialog) return;
    if (open && verification) {
      if (dialog.open) {
        savedFocus.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        internalClose.current++;
        dialog.close();
      }
      suspended.current = true;
      dialog.classList.add("verification-suspended");
    } else {
      dialog.classList.remove("verification-suspended");
      if (open && !dialog.open) dialog.showModal();
      else if (!open && dialog.open) dialog.close();
      if (suspended.current && !open) cancelVerification();
      if (open && suspended.current) {
        const restore = () => {
          if (!dialog.open) return;
          if (dialog.closest("[inert]")) {
            restoreFrame.current = requestAnimationFrame(() => {
              restoreFrame.current = null;
              if (dialog.open && !dialog.closest("[inert]")) focus();
            });
            return;
          }
          focus();
        };
        const focus = () => {
          const control = savedFocus.current;
          if (control?.isConnected && !control.matches(":disabled"))
            control.focus();
          else {
            const heading = dialog.querySelector<HTMLElement>(
              ".community-dialog-head h2",
            );
            if (heading) {
              heading.tabIndex = -1;
              heading.focus();
            }
          }
          savedFocus.current = null;
        };
        restoreFrame.current = requestAnimationFrame(() => {
          restoreFrame.current = null;
          restore();
        });
      }
      suspended.current = false;
    }
  }, [open, !!verification]);
  useEffect(
    () => () => {
      if (restoreFrame.current !== null)
        cancelAnimationFrame(restoreFrame.current);
      if (suspended.current) cancelVerification();
      if (wasOpen.current) cancelProtectionJobs();
    },
    [],
  );
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", revealControl);
    window.visualViewport?.addEventListener("resize", revealControl);
    const observer = new ResizeObserver(revealControl),
      form = ref.current?.querySelector("form");
    if (form) observer.observe(form);
    return () => {
      window.removeEventListener("resize", revealControl);
      window.visualViewport?.removeEventListener("resize", revealControl);
      observer.disconnect();
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="community-dialog"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onFocusCapture={revealControl}
      onClose={() => {
        if (internalClose.current > 0) {
          internalClose.current--;
          return;
        }
        onClose();
      }}
    >
      <div className="community-dialog-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="community-icon-button"
          onClick={onClose}
          aria-label={t(text("Đóng form", "Close form"))}
          title={t(text("Đóng form", "Close form"))}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Field({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={wide ? "community-field wide" : "community-field"}>
      <span>{label}</span>
      {children}
    </label>
  );
}
export function ErrorNotice({
  error,
  retry,
}: {
  error: string | null;
  retry?: () => void;
}) {
  const { t } = useLanguage();
  return error ? (
    <div className="community-error" role="alert">
      <p>{error}</p>
      {retry && (
        <button onClick={retry}>{t(text("Thử lại", "Try again"))}</button>
      )}
    </div>
  ) : null;
}
export function errorText(error: unknown, vi: boolean) {
  if (error instanceof VerificationError) {
    if (error.reason === "limited")
      return vi
        ? "Chưa thể xác minh lúc này. Thử lại sau; nội dung vẫn được giữ."
        : "Verification is temporarily limited. Try again later; your edits are still here.";
    if (error.reason === "session_changed")
      return vi
        ? "Phiên đăng nhập đã thay đổi. Đăng nhập lại để tiếp tục."
        : "Your session changed. Sign in again to continue.";
    if (error.reason === "not_sent")
      return vi
        ? "Logo đã được lưu. Hồ sơ công ty chưa gửi. Kiểm tra thông tin rồi gửi duyệt."
        : "Your logo is saved. The company profile has not been sent. Review the details and send it.";
    if (error.reason === "incomplete")
      return vi
        ? "Chưa hoàn tất xác minh. Nội dung vẫn được giữ. Thử lại để xác minh lần mới."
        : "Verification did not finish. Your edits are still here. Try again for a new verification.";
    if (error.reason === "expired")
      return vi
        ? "Lần xác minh đã hết hạn. Nội dung vẫn được giữ. Thử lại để xác minh lần mới."
        : "Verification expired. Your edits are still here. Try again for a new verification.";
    if (error.reason === "pending")
      return vi
        ? "Chưa xác nhận được kết quả. Kiểm tra lại lượt gửi trước; nội dung vẫn được giữ."
        : "The result is not confirmed. Check the previous submission again. Your edits are still here.";
    return vi
      ? "Chưa hoàn tất xác minh. Nội dung vẫn được giữ. Kiểm tra kết nối và thử lại."
      : "Verification did not finish. Your edits are still here. Check your connection and try again.";
  }
  const code = (error as { code?: string })?.code;
  if (code?.includes("unauthenticated"))
    return vi
      ? "Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục."
      : "Your session expired. Sign in again to continue.";
  if (code?.includes("permission-denied"))
    return vi
      ? "Tài khoản không có quyền thực hiện thao tác này."
      : "Your account does not have permission for this action.";
  if (code?.includes("aborted"))
    return vi
      ? "Nội dung đã thay đổi. Tải lại trước khi sửa."
      : "This item changed. Reload before editing.";
  if (code?.includes("resource-exhausted"))
    return vi
      ? "Bạn đã thực hiện nhiều thao tác. Hãy thử lại sau."
      : "You have made many changes. Try again later.";
  if (code?.includes("already-exists"))
    return vi
      ? "Thông tin đã tồn tại hoặc đang chờ duyệt."
      : "This item already exists or is awaiting review.";
  if (code?.includes("unavailable") || code?.includes("not-found"))
    return vi
      ? "Dịch vụ chưa khả dụng. Nội dung chưa được lưu."
      : "This service is unavailable. Your changes were not saved.";
  return vi
    ? "Thao tác chưa hoàn tất. Kiểm tra kết nối và thử lại."
    : "The action did not complete. Check your connection and try again.";
}
export function useAction() {
  const { locale, t } = useLanguage(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null),
    [success, setSuccess] = useState<string | null>(null),
    [uncertain, setUncertain] = useState(false),
    lock = useRef(false);
  type Work = (
    lookupOnly?: boolean,
    signal?: AbortSignal,
    requestId?: string,
  ) => Promise<unknown>;
  const activeJob = useRef<ReturnType<typeof beginProtectionJob> | null>(null);
  useEffect(() => () => activeJob.current?.cancel(), []);
  const previous = useRef<{
    work: Work;
    message?: string;
    requestId: string;
  } | null>(null);
  async function run(
    work: Work,
    message?: string,
    options: {
      recoverable?: boolean;
      lookupOnly?: boolean;
      requestId?: string;
    } = {},
  ) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    const operationId = options.recoverable
      ? (options.requestId ?? crypto.randomUUID())
      : undefined;
    const ownedWork =
      options.recoverable && !options.lookupOnly
        ? bindProtectionWork(work)
        : work;
    if (options.recoverable && !options.lookupOnly)
      previous.current = { work: ownedWork, message, requestId: operationId! };
    let job: ReturnType<typeof beginProtectionJob> | undefined;
    try {
      if (options.recoverable) {
        job = beginProtectionJob();
        activeJob.current = job;
      }
      await ownedWork(options.lookupOnly, job?.signal, operationId);
      previous.current = null;
      setUncertain(false);
      setSuccess(
        options.lookupOnly
          ? t(
              text(
                "Đã xác nhận lượt gửi trước.",
                "Previous submission confirmed.",
              ),
            )
          : (message ?? t(text("Đã lưu thay đổi.", "Changes saved."))),
      );
      return true;
    } catch (e) {
      if (e instanceof VerificationError && e.reason === "cancelled") {
        previous.current = null;
        setUncertain(false);
        setError(null);
        return false;
      }
      const code = (e as { code?: string })?.code ?? "";
      const wrongRecoveryAccount =
        options.lookupOnly === true &&
        e instanceof VerificationError &&
        e.reason === "session_changed";
      const unknown =
        options.recoverable === true &&
        (wrongRecoveryAccount ||
          (e instanceof VerificationError && e.reason === "pending") ||
          [
            "internal",
            "deadline-exceeded",
            "unknown",
            "unavailable",
            "network-request-failed",
          ].some((value) => code.includes(value)));
      if (!unknown) previous.current = null;
      setUncertain(unknown);
      setError(
        wrongRecoveryAccount
          ? t(
              text(
                "Đăng nhập lại bằng tài khoản vừa gửi để kiểm tra kết quả. Nội dung vẫn được giữ.",
                "Sign in to the original account to check the result. Your edits are still here.",
              ),
            )
          : unknown
            ? t(
                text(
                  "Chưa xác nhận được kết quả. Kiểm tra lượt gửi trước; nội dung vẫn được giữ.",
                  "The result is not confirmed. Check the previous submission. Your edits are still here.",
                ),
              )
            : errorText(e, locale === "vi"),
      );
      return false;
    } finally {
      job?.finish();
      if (activeJob.current === job) activeJob.current = null;
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    run,
    busy,
    error,
    success,
    uncertain,
    retry: async () =>
      previous.current
        ? run(previous.current.work, previous.current.message, {
            recoverable: true,
            lookupOnly: true,
            requestId: previous.current.requestId,
          })
        : false,
    clear: () => {
      setError(null);
      setSuccess(null);
      setUncertain(false);
      previous.current = null;
    },
  };
}
export const statusLabel: Record<string, { vi: string; en: string }> = {
  DRAFT: text("Bản nháp", "Draft"),
  PENDING_MODERATION: text("Đang chờ duyệt", "Pending review"),
  PUBLISHED: text("Đã duyệt", "Published"),
  REJECTED: text("Không được duyệt", "Rejected"),
  CHANGES_REQUESTED: text("Cần chỉnh sửa", "Changes requested"),
  REMOVED: text("Đã rút", "Withdrawn"),
  APPEALED: text("Đang xem xét lại", "Appeal pending"),
};

/** Provenance refers to company metadata, never to contributed reviews or salary. */
export function CompanySource({
  company,
}: {
  company: import("../../../../../packages/contracts/src/community").Company;
}) {
  const { t } = useLanguage();
  if (company.source === "OFFICIAL_DIRECTORY") {
    let url: URL | null = null;
    try {
      url = new URL(company.sourceUrl ?? "");
    } catch {
      /* Missing provenance remains plain text. */
    }
    return url?.protocol === "https:" ? (
      <a
        href={url.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
      >
        {t(text("Nguồn chính thức", "Official source"))} ↗
      </a>
    ) : (
      <>
        {t(
          text("Thông tin từ nguồn chính thức", "Official company information"),
        )}
      </>
    );
  }
  return (
    <>
      {t(
        text(
          "Thông tin từ đề xuất cộng đồng",
          "Community-suggested information",
        ),
      )}
    </>
  );
}

export function companyIndustryLabel(industry: string) {
  const labels: Record<string, ReturnType<typeof text>> = {
    "Software services": text("Dịch vụ phần mềm", "Software services"),
    "Digital platforms": text("Nền tảng số", "Digital platforms"),
    "Business software": text("Phần mềm doanh nghiệp", "Business software"),
    "Software engineering": text("Phát triển phần mềm", "Software engineering"),
    "Digital transformation": text("Chuyển đổi số", "Digital transformation"),
    "Financial technology": text("Công nghệ tài chính", "Financial technology"),
  };
  return labels[industry] ?? text(industry, industry);
}
