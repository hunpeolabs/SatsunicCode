import { commandOutcomeUncertain } from "./components/command-state";
import { LoadingRegion, LoadingState } from "../components/LoadingRegion";
import { useEffect, useState, useRef } from "react";
import { useLanguage } from "../i18n";
import { Field, kinds, statuses, useWords } from "./ui";
import {
  blankStudioInput,
  type StudioGrant,
  type StudioInput,
} from "../../../../packages/domain/src/studio";
import {
  studioApi,
  studioError,
  type StudioChange,
  type StudioList,
} from "./api";
export default function StudioLibrary({
  access,
  embedded = false,
  reviewOnly,
  onOpen,
  initialKind = "",
}: {
  access: StudioGrant;
  embedded?: boolean;
  reviewOnly: boolean;
  onOpen: (id: string) => void;
  initialKind?: StudioInput["kind"] | "";
}) {
  const { w, en } = useWords(),
    { t } = useLanguage();
  const [kind, setKind] = useState<StudioInput["kind"] | "">(initialKind),
    [search, setSearch] = useState(""),
    [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState<StudioList>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(0),
    [cursor, setCursor] = useState<StudioList["cursor"]>(null),
    [stack, setStack] = useState<StudioList["cursor"][]>([]);
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    setPage(undefined);
    void studioApi
      .list({
        ...(kind ? { kind } : {}),
        search: appliedSearch,
        reviewOnly,
        ...(cursor ? { cursor } : {}),
      })
      .then((r) => {
        if (alive) setPage(r);
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [kind, appliedSearch, cursor, retry, reviewOnly]);
  const items = page?.items ?? [],
    pendingCreate = useRef<StudioChange | null>(null),
    createInFlight = useRef(false);
  async function create(kind: StudioInput["kind"]) {
    if (createInFlight.current) return;
    createInFlight.current = true;
    setBusy(true);
    setError("");
    const previouslyUnconfirmed = !!pendingCreate.current;
    if (!pendingCreate.current) {
      const input = blankStudioInput(kind);
      input.track = access.tracks.includes("*") ? "dsa" : access.tracks[0]!;
      pendingCreate.current = {
        action: "save",
        id: crypto.randomUUID(),
        input,
        expectedRevision: 0,
        requestId: crypto.randomUUID(),
      };
    }
    const c = pendingCreate.current;
    try {
      await studioApi.change(c);
      pendingCreate.current = null;
      onOpen(c.id);
    } catch (e) {
      if (!commandOutcomeUncertain(e, previouslyUnconfirmed))
        pendingCreate.current = null;
      setError(studioError(e, en));
    } finally {
      createInFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="studio-heading">
        <div>
          {embedded ? (
            <h2>{w("Dự án", "Projects")}</h2>
          ) : (
            <h1>
              {reviewOnly ? w("Duyệt bài", "Review") : w("Nội dung", "Content")}
            </h1>
          )}
          <p>
            {reviewOnly
              ? w(
                  "Xem nội dung trước khi quyết định.",
                  "Read the content before deciding.",
                )
              : w(
                  "Soạn bài, đăng đề và xây lộ trình học.",
                  "Write lessons, publish problems and build roadmaps.",
                )}
          </p>
        </div>
        {access.roles.includes("editor") && (
          <details className="studio-create-menu">
            <summary className="button primary">
              {w("Tạo nội dung", "Create content")}
            </summary>
            <div className="studio-create-options">
              {Object.entries(kinds).map(([key, name]) => (
                <button
                  key={key}
                  disabled={busy || !!pendingCreate.current}
                  onClick={() => void create(key as StudioInput["kind"])}
                >
                  + {t(name)}
                </button>
              ))}
            </div>
          </details>
        )}
      </div>
      <form
        className="studio-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setCursor(null);
          setStack([]);
          setAppliedSearch(search);
        }}
      >
        <Field label={w("Tìm theo tên", "Search by title")}>
          <input
            value={search}
            maxLength={80}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
        <button disabled={busy}>{w("Tìm", "Search")}</button>
        <Field label={w("Loại nội dung", "Content type")}>
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as typeof kind);
              setCursor(null);
              setStack([]);
            }}
          >
            <option value="">{w("Tất cả", "All types")}</option>
            {Object.entries(kinds).map(([key, name]) => (
              <option key={key} value={key}>
                {t(name)}
              </option>
            ))}
          </select>
        </Field>
      </form>
      {error && (
        <div role="alert" className="studio-alert">
          {error}{" "}
          {pendingCreate.current ? (
            <button
              disabled={busy}
              onClick={() => void create(pendingCreate.current!.input!.kind)}
            >
              {w("Kiểm tra lại yêu cầu", "Check request again")}
            </button>
          ) : (
            <button onClick={() => setRetry((x) => x + 1)}>
              {w("Thử lại", "Retry")}
            </button>
          )}
        </div>
      )}
      {busy && !page && !error && (
        <LoadingState label={w("Đang tải nội dung…", "Loading content…")} />
      )}
      {page && (
        <>
          <LoadingRegion loading={busy && !error}>
            <div className="studio-panel studio-table-wrap">
              <table className="studio-table">
                <thead>
                  <tr>
                    <th>{w("Tên nội dung", "Title")}</th>
                    <th>{w("Loại / track", "Type / track")}</th>
                    <th>{w("Trạng thái", "Status")}</th>
                    <th>{w("Cập nhật", "Updated")}</th>
                    <th>{w("Thao tác", "Action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td data-label={w("Tên nội dung", "Title")}>
                        <strong>
                          {r.title || w("Chưa đặt tên", "Untitled")}
                        </strong>
                        <small>{r.locale.toUpperCase()}</small>
                      </td>
                      <td data-label={w("Loại / track", "Type / track")}>
                        {t(kinds[r.kind])}
                        <small>{r.track}</small>
                      </td>
                      <td data-label={w("Trạng thái", "Status")}>
                        <span className={`studio-badge ${r.status}`}>
                          {t(statuses[r.status])}
                        </span>
                        {r.liveRevision && (
                          <small>
                            {w("Có bản công khai", "Has a public version")}
                          </small>
                        )}
                      </td>
                      <td data-label={w("Cập nhật", "Updated")}>
                        {new Date(r.changedAtMs).toLocaleDateString(
                          en ? "en-US" : "vi-VN",
                        )}
                      </td>
                      <td data-label={w("Thao tác", "Action")}>
                        <button onClick={() => onOpen(r.id)}>
                          {r.status === "review"
                            ? w("Xem & duyệt", "Review")
                            : w("Mở nội dung", "Open")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!items.length && (
                <div className="studio-empty">
                  <h2>
                    {w("Chưa có nội dung phù hợp", "No matching content")}
                  </h2>
                  <p>
                    {w(
                      "Đổi bộ lọc hoặc tạo nội dung mới.",
                      "Change filters or create new content.",
                    )}
                  </p>
                </div>
              )}
            </div>
          </LoadingRegion>
          <div className="studio-pagination">
            <span>
              {w(
                "Tìm theo phần đầu tên. Mỗi trang tối đa 20 mục.",
                "Search matches the beginning of a title. Up to 20 items per page.",
              )}
            </span>
            <button
              disabled={!stack.length || busy}
              onClick={() => {
                setCursor(stack.at(-1) ?? null);
                setStack((s) => s.slice(0, -1));
              }}
            >
              {w("Trang trước", "Previous page")}
            </button>
            <button
              disabled={!page.cursor || busy}
              onClick={() => {
                setStack((s) => [...s, cursor]);
                setCursor(page.cursor);
              }}
            >
              {w("Trang sau", "Next page")}
            </button>
          </div>
        </>
      )}
    </>
  );
}
