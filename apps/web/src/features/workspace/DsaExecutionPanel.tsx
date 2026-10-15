import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { text, useLanguage } from "../../i18n";
import {
  createDsaExecutionSession,
  type DsaExecutionSession,
  type DsaExecutionClientPort,
  type ExecutionView,
} from "./dsa-execution-session";
import type { DsaCapabilitiesInput } from "../../../../../packages/contracts/src/execution";
import "./dsa-execution.css";

const EMPTY: ExecutionView = Object.freeze({ status: "checking", busy: false });
const subscribeEmpty = () => () => {};
const emptySnapshot = () => EMPTY;
/** Exact-version execution controls. Supply this only from a published workspace, never review preview.
 * Port is mandatory; this component cannot activate a provider or grant execution authority. */
export default function DsaExecutionPanel({
  owner,
  context,
  source,
  port,
}: {
  owner: string | null;
  context: DsaCapabilitiesInput;
  source: string;
  port: DsaExecutionClientPort;
}) {
  const { t, locale } = useLanguage(),
    id = useId(),
    scope = JSON.stringify([owner, context]);
  const [holder, setHolder] = useState<{
    scope: string;
    port: DsaExecutionClientPort;
    model: DsaExecutionSession;
  } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const model =
    holder?.scope === scope && holder.port === port ? holder.model : undefined;
  const view = useSyncExternalStore(
    model?.subscribe ?? subscribeEmpty,
    model?.snapshot ?? emptySnapshot,
    emptySnapshot,
  );
  useEffect(() => {
    let live = true,
      created: DsaExecutionSession | undefined;
    if (!owner) return;
    void (async () => {
      try {
        const value = await createDsaExecutionSession(
          owner,
          context,
          port,
          sessionStorage,
        );
        created = value;
        if (!live) {
          value.dispose();
          return;
        }
        setHolder({ scope, port, model: value });
        await value.refresh();
      } catch {
        if (live) setFailed(scope);
      }
    })();
    return () => {
      live = false;
      created?.dispose();
    };
  }, [scope, port]);
  const descriptions = {
    "auth-required": text(
      "Cần đăng nhập lại để tiếp tục. Nếu đã gửi yêu cầu, hãy kiểm tra kết quả sau khi đăng nhập.",
      "Sign in again to continue. If you sent a request, check its result after signing in.",
    ),
    empty: text(
      "Chạy mã kiểm tra ví dụ đang chọn. Nộp bài chấm phiên bản này.",
      "Run checks the selected example. Submit grades this version.",
    ),
    checking: text(
      "Đang kiểm tra khả năng chạy…",
      "Checking execution availability…",
    ),
    unavailable: text(
      "Lựa chọn hiện tại chưa hỗ trợ chạy và chấm bài.",
      "Execution and grading are unavailable for this selection.",
    ),
    pending: text(
      "Đã gửi yêu cầu. Đang chờ kết quả.",
      "Request sent. Waiting for the result.",
    ),
    unknown: text(
      "Chưa xác nhận được kết quả. Kiểm tra lại yêu cầu đã gửi; mã của bạn vẫn được giữ.",
      "The result is not confirmed. Check the existing request; your code is preserved.",
    ),
    terminal: text("Đã nhận kết quả.", "Result received."),
    error: text(
      "Chưa lưu được thông tin khôi phục yêu cầu. Sao chép mã trước khi rời trang.",
      "Request recovery could not be saved. Copy your code before leaving.",
    ),
    invalid: text(
      "Mã chưa hợp lệ hoặc vượt giới hạn 100 KB. Kiểm tra mã rồi thử lại.",
      "Code is invalid or exceeds the 100 KB limit. Check your code and try again.",
    ),
  };
  const verdicts = {
    ACCEPTED:
      view.job?.mode === "run"
        ? text("Ví dụ đã đạt", "Example passed")
        : text("Bài nộp được chấp nhận", "Submission accepted"),
    WRONG_ANSWER: text("Kết quả chưa đúng", "Wrong answer"),
    COMPILE_ERROR: text("Lỗi biên dịch", "Compile error"),
    RUNTIME_ERROR: text("Lỗi khi chạy", "Runtime error"),
    TIME_LIMIT: text("Vượt giới hạn thời gian", "Time limit exceeded"),
    MEMORY_LIMIT: text("Vượt giới hạn bộ nhớ", "Memory limit exceeded"),
  };
  const stale =
    view.status === "empty" &&
    model &&
    !model.canStart("run") &&
    !model.canStart("submit");
  const message = !owner
    ? t(
        text(
          "Đăng nhập để chạy mã và nộp bài.",
          "Sign in to run code and submit.",
        ),
      )
    : view.status === "auth-required"
      ? t(descriptions["auth-required"])
      : failed === scope
        ? t(descriptions.unavailable)
        : view.job?.state === "CANCELLED"
          ? t(
              text(
                "Yêu cầu đã được hủy trước khi chạy.",
                "The request was cancelled before execution.",
              ),
            )
          : view.job?.state === "FAILED_INFRA"
            ? t(
                text(
                  "Hệ thống chưa hoàn tất lần chạy này. Không có kết quả chấm bài.",
                  "This execution could not be completed. No graded result is available.",
                ),
              )
            : view.job?.result
              ? t(verdicts[view.job.result.verdict])
              : stale
                ? t(
                    text(
                      "Kiểm tra lại khả năng chạy để tiếp tục.",
                      "Check execution availability again to continue.",
                    ),
                  )
                : t(descriptions[view.status]);
  const pending =
    view.status === "pending" ||
    view.status === "unknown" ||
    (view.status === "auth-required" && model?.hasRequest());
  const duration =
    view.elapsedMs === undefined
      ? null
      : view.elapsedMs >= 1000
        ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(view.elapsedMs / 1000)} ${t(text("giây", "s"))}`
        : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(view.elapsedMs)} ms`;
  return (
    <section
      className="dsa-execution-panel"
      aria-label={t(text("Chạy và nộp bài", "Run and submit"))}
    >
      <div className="dsa-execution-actions">
        <button
          type="button"
          disabled={!model?.canStart("run") || !source.trim()}
          aria-describedby={`${id}-status`}
          onClick={() => void model?.start("run", source)}
        >
          {t(text("Chạy mã", "Run"))}
        </button>
        <button
          type="button"
          disabled={!model?.canStart("submit") || !source.trim()}
          aria-describedby={`${id}-status`}
          onClick={() => void model?.start("submit", source)}
        >
          {t(text("Nộp bài", "Submit"))}
        </button>
        {pending && (
          <button
            type="button"
            disabled={view.busy}
            onClick={() => void model?.observe()}
          >
            {t(text("Kiểm tra kết quả", "Check result"))}
          </button>
        )}
        {view.job?.state === "PREPARED" && (
          <button
            type="button"
            disabled={view.busy}
            onClick={() => void model?.cancel()}
          >
            {t(text("Hủy yêu cầu", "Cancel request"))}
          </button>
        )}
        {!pending && owner && (
          <button
            type="button"
            disabled={!model || view.busy}
            onClick={() => void model?.refresh()}
          >
            {t(text("Kiểm tra khả năng chạy", "Check availability"))}
          </button>
        )}
      </div>
      {owner && failed !== scope && (view.status === "checking" || view.status === "pending") ? (
        <LoadingState id={`${id}-status`} label={message} className="loading-state--compact" />
      ) : <p
        id={`${id}-status`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {message}
      </p>}
      {view.job?.result && (
        <p>
          {t(
            text(
              "Kết quả này dành cho mã đã gửi trong yêu cầu trên.",
              "This result applies to the code sent in this request.",
            ),
          )}
        </p>
      )}
      {duration && view.status === "terminal" && (
        <p className="dsa-execution-duration">
          {t(
            text(
              "Từ lúc gửi đến khi nhận kết quả:",
              "From sending to receiving the result:",
            ),
          )}{" "}
          {duration}
        </p>
      )}
    </section>
  );
}
