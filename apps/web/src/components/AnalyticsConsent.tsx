import { useState, useSyncExternalStore } from "react";
import {
  analytics,
  analyticsConfigured,
  consentKey,
  type Consent,
} from "../analytics";
import { text, useLanguage } from "../i18n";
export default function AnalyticsConsent() {
  const { t } = useLanguage();
  const consent = useSyncExternalStore(
    analytics.subscribe,
    analytics.getConsent,
    () => null,
  );
  const [temporary, setTemporary] = useState(false);
  if (!analyticsConfigured || (consent !== null && !temporary)) return null;
  const choose = (value: Consent) => {
    analytics.setConsent(value);
    try {
      localStorage.setItem(consentKey, value!);
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  };
  return (
    <aside
      className="analytics-preferences"
      aria-label={t(text("Quyền riêng tư", "Privacy"))}
    >
      {consent === null && (
        <section
          id="analytics-choice"
          className="analytics-choice"
          aria-labelledby="analytics-title"
        >
          <h2 id="analytics-title">
            {t(text("Cho phép phân tích sử dụng?", "Allow usage analytics?"))}
          </h2>
          <p>
            {t(
              text(
                "Feedcode dùng cookie Google Analytics để hiểu lượt truy cập, thao tác và nguồn truy cập, gồm vị trí gần đúng. Không gửi mã bạn viết, nội dung chat hay thông tin hồ sơ.",
                "Feedcode uses Google Analytics cookies to understand visits, actions and traffic sources, including approximate location. Your code, chat and profile contents are excluded.",
              ),
            )}
          </p>
          <p>
            {t(
              consent === "granted"
                ? text("Hiện đang cho phép.", "Currently allowed.")
                : consent === "denied"
                  ? text("Hiện đang tắt.", "Currently off.")
                  : text(
                      "Phân tích đang tắt cho đến khi bạn đồng ý.",
                      "Analytics stays off until you allow it.",
                    ),
            )}
          </p>
          <div className="analytics-actions">
            <button type="button" onClick={() => choose("denied")}>
              {t(text("Tắt phân tích", "Turn off analytics"))}
            </button>
            <button type="button" onClick={() => choose("granted")}>
              {t(text("Cho phép phân tích", "Allow analytics"))}
            </button>
          </div>
        </section>
      )}
      {temporary && (
        <p role="status">
          {t(
            text(
              "Lựa chọn chỉ áp dụng đến khi tải lại trang vì trình duyệt không lưu được.",
              "Your choice applies until you reload because browser storage is unavailable.",
            ),
          )}
        </p>
      )}
    </aside>
  );
}
