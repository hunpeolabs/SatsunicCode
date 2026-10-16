import { growthEnabled } from "../growth/api";
import { chooseMeasurement } from "../growth/PrivacySettings";
import { useState, useSyncExternalStore } from "react";
import { analytics, analyticsConfigured, type Consent } from "../analytics";
import { text, useLanguage } from "../i18n";
export default function AnalyticsConsent() {
  const { t } = useLanguage();
  const consent = useSyncExternalStore(
    analytics.subscribe,
    analytics.getConsent,
    () => null,
  );
  const [temporary, setTemporary] = useState(false);
  if (
    (!analyticsConfigured && !growthEnabled("growth")) ||
    (consent !== null && !temporary)
  )
    return null;
  const choose = (value: Consent) => {
    setTemporary(!chooseMeasurement(value));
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
                "Feedcode đo lượt truy cập và hoạt động học để cải thiện sản phẩm. Khi đăng nhập, hoạt động được liên kết với tài khoản. Không thu nội dung mã hay chat.",
                "Feedcode measures visits and learning activity to improve the product. When you sign in, activity is linked to your account. Code and chat contents are excluded.",
              ),
            )}
          </p>
          {analyticsConfigured && (
            <p>
              {t(
                text(
                  "Google Analytics cũng dùng cookie và vị trí gần đúng.",
                  "Google Analytics also uses cookies and approximate location.",
                ),
              )}
            </p>
          )}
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
              "Trình duyệt chưa lưu được lựa chọn. Phân tích vẫn tắt.",
              "Your browser could not save the choice. Analytics stays off.",
            ),
          )}
        </p>
      )}
    </aside>
  );
}
