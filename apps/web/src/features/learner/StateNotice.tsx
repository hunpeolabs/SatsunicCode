import { text, useLanguage } from "../../i18n";
import {
  learnerError,
  learnerActivationBlocked,
  learnerPendingCapacity,
} from "./api";
export function StateNotice({
  loading,
  error,
  retry,
}: {
  loading?: boolean;
  error?: unknown;
  retry?: () => void;
}) {
  const { t, locale } = useLanguage();
  return (
    <>
      {loading && <p role="status">{t(text("Đang đồng bộ…", "Syncing…"))}</p>}
      {!!error && (
        <div className="learner-notice" role="alert">
          <p>{learnerError(error, locale === "vi")}</p>
          {retry &&
            !learnerActivationBlocked(error) &&
            !learnerPendingCapacity(error) && (
              <button onClick={retry}>{t(text("Thử lại", "Retry"))}</button>
            )}
        </div>
      )}
    </>
  );
}
