import StudioCurrentSources from "./StudioCurrentSources";
import { Tabs } from "./components/Management";
import { LoadingState } from "../components/LoadingRegion";
import { useEffect, useState } from "react";
import { NavigationLink as Link } from "../components/NavigationLink";
import { useLanguage } from "../i18n";
import type {
  StudioInput,
  StudioSource,
} from "../../../../packages/domain/src/studio";
import { studioApi, studioError, type StudioList } from "./api";
import { Field, kinds, useWords } from "./ui";
export default function StudioCatalog({
  allowedTracks,
}: {
  allowedTracks: string[];
}) {
  const { w } = useWords();
  const [view, setView] = useState("current");
  return (
    <>
      <div className="studio-heading">
        <div>
          <p className="eyebrow">STUDIO</p>
          <h1>{w("Thư viện nguồn", "Source library")}</h1>
          <p>
            {w(
              "Tra cứu nội dung ứng dụng và thư viện đã đồng bộ.",
              "Browse app content and the synced library.",
            )}
          </p>
        </div>
      </div>
      <Tabs
        value={view}
        onChange={setView}
        tabs={[
          ["current", w("Phiên bản ứng dụng", "App version")],
          ["synced", w("Thư viện đã đồng bộ", "Synced library")],
        ]}
      />
      {view === "current" ? (
        <StudioCurrentSources allowedTracks={allowedTracks} />
      ) : (
        <SyncedCatalog />
      )}
    </>
  );
}
function SyncedCatalog() {
  const { w, en, locale } = useWords(),
    { t } = useLanguage();
  const [kind, setKind] = useState<StudioInput["kind"] | "">(""),
    [search, setSearch] = useState(""),
    [applied, setApplied] = useState(""),
    [cursor, setCursor] = useState<StudioList["cursor"]>(null),
    [stack, setStack] = useState<StudioList["cursor"][]>([]),
    [retry, setRetry] = useState(0),
    [error, setError] = useState(""),
    [page, setPage] = useState<{
      items: StudioSource[];
      cursor: StudioList["cursor"];
    }>();
  useEffect(() => {
    let alive = true;
    setPage(undefined);
    setError("");
    void studioApi
      .catalog({
        ...(kind ? { kind } : {}),
        search: applied,
        ...(cursor ? { cursor } : {}),
      })
      .then((d) => {
        if (alive) setPage(d);
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      });
    return () => {
      alive = false;
    };
  }, [kind, applied, cursor, retry]);
  return (
    <>
      <p className="studio-muted">
        {w(
          "Dữ liệu từ lần đồng bộ thư viện. Các mục chỉ xem; tạo bài mới ở Nội dung.",
          "Data from the library sync. Entries are read-only; create new material in Content.",
        )}
      </p>
      <form
        className="studio-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(search);
          setCursor(null);
          setStack([]);
          setRetry((x) => x + 1);
        }}
      >
        <Field label={w("Tìm theo tên gốc", "Search original title")}>
          <input
            maxLength={80}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
        <button>{w("Tìm", "Search")}</button>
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
            {Object.entries(kinds).map(([key, label]) => (
              <option key={key} value={key}>
                {t(label)}
              </option>
            ))}
          </select>
        </Field>
      </form>
      {error ? (
        <p role="alert">
          {error}{" "}
          <button onClick={() => setRetry((x) => x + 1)}>
            {w("Thử lại", "Retry")}
          </button>
        </p>
      ) : !page ? (
        <LoadingState label={w("Đang tải thư viện…", "Loading library…")} />
      ) : (
        <>
          <div className="studio-panel studio-table-wrap">
            <table className="studio-table">
              <thead>
                <tr>
                  <th>{w("Tên nội dung", "Title")}</th>
                  <th>{w("Loại", "Type")}</th>
                  <th>{w("Nguồn", "Source")}</th>
                  <th>{w("Thao tác", "Action")}</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.title[locale]}</strong>
                      <small>{r.topic || r.track}</small>
                    </td>
                    <td>{t(kinds[r.kind])}</td>
                    <td>
                      {r.source === "reference"
                        ? w("Đề tham khảo", "Reference problem")
                        : w("Có sẵn trong ứng dụng", "Bundled with app")}
                      {r.source === "reference" && (
                        <small>
                          {w(
                            "Chưa có nội dung đề tại đây.",
                            "Problem statement is hosted by the source.",
                          )}
                        </small>
                      )}
                    </td>
                    <td>
                      <Link className="button" to={r.path}>
                        {w("Xem trong ứng dụng", "Open in app")}
                      </Link>
                      {r.sourceUrl && (
                        <a
                          className="button"
                          href={r.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {w("Nguồn gốc ↗", "Original source ↗")}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!page.items.length && (
              <p className="studio-empty">
                {w("Chưa có mục phù hợp.", "No matching entries.")}
              </p>
            )}
          </div>
          <div className="studio-pagination">
            <span>
              {w(
                "Tìm theo phần đầu tên gốc.",
                "Search matches the beginning of the original title.",
              )}
            </span>
            <button
              disabled={!stack.length}
              onClick={() => {
                setCursor(stack.at(-1) ?? null);
                setStack((s) => s.slice(0, -1));
              }}
            >
              {w("Trang trước", "Previous page")}
            </button>
            <button
              disabled={!page.cursor}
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
