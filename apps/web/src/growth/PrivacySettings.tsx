import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  analytics,
  analyticsConfigured,
  consentKey,
  type Consent,
} from "../analytics";
import { growthEnabled } from "./api";
import { useWords } from "../studio/ui";
import styles from "../features/feedback/feedback.module.css";

export function chooseMeasurement(value: Consent) {
  try {
    if (value) localStorage.setItem(consentKey, value);
    else localStorage.removeItem(consentKey);
    analytics.setConsent(value);
    return true;
  } catch {
    analytics.setConsent("denied");
    return false;
  }
}
export default function GrowthPrivacySettings() {
  const { w } = useWords(),
    [open, setOpen] = useState(false),
    [failed, setFailed] = useState(false),
    consent = useSyncExternalStore(
      analytics.subscribe,
      analytics.getConsent,
      () => null,
    ),
    dialog = useRef<HTMLDialogElement>(null),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    return () => dialog.current?.close();
  }, [open]);
  if (!analyticsConfigured && !growthEnabled("growth")) return null;
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  };
  const choose = (value: Consent) => {
    if (chooseMeasurement(value)) {
      setFailed(false);
      close();
    } else setFailed(true);
  };
  return (
    <>
      <button ref={button} onClick={() => setOpen(true)}>
        {w("Quyền riêng tư", "Privacy")}
      </button>
      {open && (
        <dialog
          ref={dialog}
          className={styles.dialog}
          aria-labelledby="measurement-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
        >
          <div className={styles.heading}>
            <h2 id="measurement-title">
              {w("Phân tích sử dụng", "Usage analytics")}
            </h2>
            <button
              className={styles.close}
              aria-label={w("Đóng", "Close")}
              onClick={close}
            >
              ×
            </button>
          </div>
          <p>
            {w(
              "Cho phép đo lượt truy cập và hoạt động học, liên kết với tài khoản khi đăng nhập. Không thu nội dung mã hay chat.",
              "Allow visit and learning activity measurement, linked to your account when signed in. Code and chat contents are excluded.",
            )}
          </p>
          {analyticsConfigured && (
            <p>
              {w(
                "Google Analytics cũng dùng cookie và vị trí gần đúng.",
                "Google Analytics also uses cookies and approximate location.",
              )}
            </p>
          )}
          <p role="status">
            {consent === "granted" ? w("Đang bật", "On") : w("Đang tắt", "Off")}
          </p>
          {failed && (
            <p role="alert">
              {w(
                "Chưa lưu được lựa chọn. Phân tích vẫn tắt.",
                "Could not save your choice. Analytics stays off.",
              )}
            </p>
          )}
          <div className={styles.actions}>
            <button onClick={() => choose("denied")}>
              {w("Tắt phân tích", "Turn off analytics")}
            </button>
            <button className={styles.submit} onClick={() => choose("granted")}>
              {w("Cho phép", "Allow analytics")}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
