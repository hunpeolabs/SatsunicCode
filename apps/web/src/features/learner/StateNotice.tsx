import { LoadingState } from "../../components/LoadingRegion";
import { text, useLanguage } from "../../i18n";
import { accountReadDenied, accountReadMessage } from "./account-read";
import {
  learnerError,
  learnerActivationBlocked,
  learnerPendingCapacity,
} from "./api";
export function StateNotice({
  loading,
  error,
  retry,
  read = false,
  stale = false,
}: {
  loading?: boolean;
  error?: unknown;
  retry?: () => void;
  read?: boolean;
  stale?: boolean;
}) {
  const { t, locale } = useLanguage();
  return (
    <>
      {loading && !error && (
        <LoadingState
          className="loading-state--compact"
          label={text("Đang đồng bộ…", "Syncing…")}
        />
      )}
      {!!error && (
        <div className="learner-notice" role="alert">
          <p>
            {read && !learnerActivationBlocked(error)
              ? accountReadMessage(error, locale === "vi")
              : learnerError(error, locale === "vi")}
          </p>
          {stale && (
            <p>
              {t(
                text(
                  "Đang hiển thị dữ liệu đã tải trước đó; có thể chưa cập nhật.",
                  "Showing previously loaded data; it may be out of date.",
                ),
              )}
            </p>
          )}
          {retry &&
            !(read && accountReadDenied(error)) &&
            !learnerActivationBlocked(error) &&
            !learnerPendingCapacity(error) && (
              <button disabled={loading} onClick={retry}>
                {t(text("Thử lại", "Retry"))}
              </button>
            )}
        </div>
      )}
    </>
  );
}
