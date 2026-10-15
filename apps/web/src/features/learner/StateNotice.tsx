import { LoadingState } from "../../components/LoadingRegion";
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
      {loading && !error && <LoadingState className="loading-state--compact" label={text("Đang đồng bộ…", "Syncing…")} />}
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
