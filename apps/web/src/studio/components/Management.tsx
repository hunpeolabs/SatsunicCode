import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  selectCommand,
  commandOutcomeUncertain,
  refreshConfirmed,
  type CommandRequest,
} from "./command-state";
import { call, studioError, studioReadError } from "../api";
import { useWords } from "../ui";
export interface Page<T> {
  items: T[];
  cursor: string | null;
}
export function DataTable<T>({
  rows,
  columns,
  empty,
}: {
  rows: T[];
  columns: { label: string; render: (row: T) => ReactNode }[];
  empty?: string;
}) {
  const { w } = useWords();
  return (
    <div
      className="studio-panel studio-table-wrap"
      tabIndex={0}
      role="region"
      aria-label={w("Bảng dữ liệu", "Data table")}
      onKeyDown={(e) => {
        if (
          e.target !== e.currentTarget ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          !["ArrowLeft", "ArrowRight"].includes(e.key) ||
          e.currentTarget.scrollWidth <= e.currentTarget.clientWidth
        )
          return;
        e.preventDefault();
        e.currentTarget.scrollBy({ left: e.key === "ArrowRight" ? 80 : -80 });
      }}
    >
      <table className="studio-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th scope="col" key={c.label}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.label} data-label={c.label}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="studio-empty">
          {empty ?? w("Chưa có mục nào.", "No items yet.")}
        </p>
      )}
    </div>
  );
}
export function Tabs({
  value,
  onChange,
  tabs,
}: {
  value: string;
  onChange: (value: string) => void;
  tabs: [string, string][];
}) {
  return (
    <div className="studio-tabs" role="group">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
export function Stepper({
  step,
  onChange,
  labels,
  disabled = false,
}: {
  step: number;
  onChange: (n: number) => void;
  labels: string[];
  disabled?: boolean;
}) {
  return (
    <nav className="studio-stepper" aria-label={labels.join(", ")}>
      <ol>
        {labels.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              aria-current={i === step ? "step" : undefined}
              disabled={disabled}
              onClick={() => onChange(i)}
            >
              <span>{i + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
export function useCommand() {
  const { en, w } = useWords(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [uncertain, setUncertain] = useState(false),
    [refreshNeeded, setRefreshNeeded] = useState(false);
  const pending = useRef<CommandRequest | null>(null),
    alive = useRef(true),
    inFlight = useRef(false),
    confirmed = useRef<{ request: CommandRequest; result: unknown } | null>(
      null,
    );
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function execute<T>(
    name: string,
    data: Record<string, unknown>,
    success?: (value: T) => void | Promise<void>,
  ) {
    if (inFlight.current || confirmed.current) return;
    inFlight.current = true;
    const request = selectCommand(pending.current, uncertain, {
      name,
      data,
      success: success ? (value: unknown) => success(value as T) : undefined,
    });
    pending.current = request;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await call<T>(request.name, request.data);
      if (!alive.current) return;
      pending.current = null;
      setUncertain(false);
      const messages: Record<string, [string, string]> = {
        reviewProjectAttempt: ["Đã lưu kết quả chấm.", "Review saved."],
        dryRunStudioImport: ["Đã kiểm tra tệp.", "File checked."],
        revalidateStudioImport: [
          "Đã kiểm tra lại các mục còn lại.",
          "Remaining rows checked.",
        ],
        applyStudioImportBatch: [
          "Đã xử lý lượt nhập.",
          "Import batch processed.",
        ],
        proposeStudioAccess: ["Đã gửi đề xuất.", "Proposal submitted."],
        redeemStudioAccessLink: [
          "Đã nhận quyền Studio.",
          "Studio access granted.",
        ],
      };
      const message = messages[request.name];
      setNotice(
        /^(?:get|list|lookup)/.test(request.name)
          ? ""
          : message
            ? w(message[0], message[1])
            : w("Đã lưu.", "Saved."),
      );
      if (!/^(?:get|list|lookup)/.test(request.name))
        window.dispatchEvent(new Event("studio:saved"));
      if (!(await refreshConfirmed(request, result))) {
        confirmed.current = { request, result };
        setRefreshNeeded(true);
        setError(
          w(
            "Đã lưu nhưng chưa tải lại được. Thử tải lại kết quả; không cần gửi lại thay đổi.",
            "Saved, but the view could not refresh. Refresh the result without submitting again.",
          ),
        );
      }
    } catch (e) {
      if (!alive.current) return;
      setError(studioError(e, en));
      const unknown = commandOutcomeUncertain(e, uncertain);
      setUncertain(unknown);
      if (!unknown) pending.current = null;
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function retryRefresh() {
    const saved = confirmed.current;
    if (!saved || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      if (await refreshConfirmed(saved.request, saved.result)) {
        confirmed.current = null;
        if (alive.current) {
          setRefreshNeeded(false);
          setError("");
        }
      }
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return {
    busy: busy || uncertain || refreshNeeded,
    error,
    notice,
    uncertain,
    execute,
    messages: (
      <>
        {busy && !error && <LoadingState className="loading-state--compact" />}
        {error && (
          <p className="studio-alert" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        {refreshNeeded && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void retryRefresh()}
          >
            {w("Tải lại kết quả", "Refresh result")}
          </button>
        )}
        {uncertain && (
          <p role="status">
            {w(
              "Chưa xác nhận được kết quả. Kiểm tra lại trước khi tiếp tục.",
              "Result unconfirmed. Check again before continuing.",
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                const request = pending.current;
                if (request) void execute(request.name, request.data);
              }}
            >
              {w("Kiểm tra lại", "Check again")}
            </button>
          </p>
        )}
      </>
    ),
  };
}
export function useResource<T>(
  name: string,
  data: Record<string, unknown>,
  key = "",
  enabled = true,
) {
  const { en } = useWords();
  const [value, setValue] = useState<T>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const serialized = JSON.stringify(data);
  // Refresh may retain data only for the exact same authorized resource/scope.
  const requestKey = JSON.stringify([name, serialized, key, enabled]);
  const [loadedKey, setLoadedKey] = useState("");
  useEffect(() => {
    let alive = true;
    setError("");
    setValue((previous) => (loadedKey === requestKey ? previous : undefined));
    setRefreshing(enabled);
    if (!enabled) {
      setValue(undefined);
      setLoadedKey("");
      return;
    }
    // A replaced or unmounted effect must not start an obsolete request.
    void Promise.resolve()
      .then(() => (alive ? call<T>(name, JSON.parse(serialized)) : undefined))
      .then((result) => {
        if (alive) {
          setValue(result);
          setLoadedKey(requestKey);
        }
      })
      .catch((failure) => {
        if (!alive) return;
        const code = String((failure as { code?: string })?.code ?? "");
        // Authorization/resource failures must never retain a previously visible record.
        if (
          !/(?:unavailable|deadline-exceeded|network-request-failed|studio\/offline)$/.test(
            code,
          )
        )
          setValue(undefined);
        setError(studioReadError(failure, en));
        setLoadedKey(requestKey);
      })
      .finally(() => {
        if (alive) setRefreshing(false);
      });
    return () => {
      alive = false;
    };
  }, [name, serialized, retry, key, enabled]);
  return {
    value: enabled && loadedKey === requestKey ? value : undefined,
    error: enabled && loadedKey === requestKey ? error : "",
    refreshing,
    reload: () => setRetry((n) => n + 1),
  };
}
export function ResourceState({
  error,
  loading,
  refreshing = false,
  reload,
}: {
  error: string;
  loading: boolean;
  refreshing?: boolean;
  reload: () => void;
}) {
  const { w } = useWords();
  return error ? (
    <p role="alert" className="studio-alert">
      {error}{" "}
      <button type="button" onClick={reload}>
        {w("Thử lại", "Retry")}
      </button>
    </p>
  ) : loading ? (
    <LoadingState label={w("Đang tải…", "Loading…")} />
  ) : refreshing ? (
    <p role="status" className="studio-muted">
      {w("Đang cập nhật…", "Updating…")}
    </p>
  ) : null;
}
export function Pager({
  cursor,
  onNext,
  onBack,
  canBack,
  disabled = false,
}: {
  cursor: string | null;
  onNext: () => void;
  onBack: () => void;
  canBack: boolean;
  disabled?: boolean;
}) {
  const { w } = useWords();
  return (
    <div className="studio-pagination" aria-busy={disabled || undefined}>
      <button type="button" disabled={disabled || !canBack} onClick={onBack}>
        {w("Trang trước", "Previous page")}
      </button>
      <button type="button" disabled={disabled || !cursor} onClick={onNext}>
        {w("Trang sau", "Next page")}
      </button>
    </div>
  );
}
export function useCursor() {
  const [cursor, setCursor] = useState<string | null>(null),
    [stack, setStack] = useState<(string | null)[]>([]);
  return {
    cursor,
    canBack: !!stack.length,
    next: (next: string | null) => {
      if (next) {
        setStack((s) => [...s, cursor]);
        setCursor(next);
      }
    },
    back: () => {
      setCursor(stack.at(-1) ?? null);
      setStack((s) => s.slice(0, -1));
    },
    reset: () => {
      setCursor(null);
      setStack([]);
    },
  };
}
export const commandId = () => crypto.randomUUID();

export function confirmLeave(
  vi = "Phần đang sửa chưa được lưu. Rời trang?",
  en = "Your edits have not been saved. Leave this page?",
) {
  if (document.body.dataset.studioDirty !== "true") return true;
  const leave = window.confirm(
    document.documentElement.lang === "en" ? en : vi,
  );
  if (leave) window.dispatchEvent(new Event("studio:saved"));
  return leave;
}
