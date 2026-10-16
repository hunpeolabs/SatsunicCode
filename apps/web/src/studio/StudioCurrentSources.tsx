import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { currentStudioSources } from "./current-sources";
import { Field, useWords } from "./ui";
import { DataTable } from "./components/Management";
export default function StudioCurrentSources({
  allowedTracks,
}: {
  allowedTracks: string[];
}) {
  const { w, locale } = useWords();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () => currentStudioSources(allowedTracks),
    [allowedTracks],
  );
  const needle = query.trim().toLocaleLowerCase(locale);
  const filtered = rows.filter(
    (row) =>
      (!kind || row.type === kind) &&
      `${row.title.vi} ${row.title.en} ${row.detail[locale]}`
        .toLocaleLowerCase(locale)
        .includes(needle),
  );
  const size = 20;
  const labels = {
    roadmap: w("Lộ trình", "Roadmap"),
    stage: w("Chặng AI Builder", "AI Builder stage"),
    reference: w("Đề tham khảo", "Reference problem"),
  };
  return (
    <>
      <p className="studio-info">
        {w(
          "Nội dung đi kèm phiên bản ứng dụng này. Đề tham khảo chưa xác nhận khả năng chấm; kiểm tra tại Biên tập DSA.",
          "Content bundled with this app version. Reference entries do not confirm grading readiness; check DSA publishing.",
        )}
      </p>
      <form
        className="studio-toolbar"
        onSubmit={(event) => event.preventDefault()}
      >
        <Field label={w("Tìm nội dung hiện tại", "Search current content")}>
          <input
            value={query}
            maxLength={120}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
          />
        </Field>
        <Field label={w("Loại nội dung", "Content type")}>
          <select
            value={kind}
            onChange={(event) => {
              setKind(event.target.value);
              setPage(0);
            }}
          >
            <option value="">{w("Tất cả", "All types")}</option>
            {Object.entries(labels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </form>
      <p role="status">
        {filtered.length} {w("mục phù hợp", "matching entries")}
      </p>
      <DataTable
        rows={filtered.slice(page * size, (page + 1) * size)}
        empty={w(
          "Không có mục phù hợp. Thử từ khóa hoặc bộ lọc khác.",
          "No matching entries. Try another search or filter.",
        )}
        columns={[
          {
            label: w("Nội dung", "Content"),
            render: (row) => (
              <>
                <strong>{row.title[locale]}</strong>
                <small>{row.detail[locale]}</small>
              </>
            ),
          },
          {
            label: w("Loại", "Type"),
            render: (row) => (
              <>
                {labels[row.type]}
                {row.type === "reference" && <small>REFERENCE_ONLY</small>}
              </>
            ),
          },
          {
            label: w("Thao tác", "Action"),
            render: (row) => (
              <>
                <Link to={row.path}>
                  {w("Xem trong ứng dụng", "Open in app")}
                </Link>
                {row.external && (
                  <small>
                    <a href={row.external} target="_blank" rel="noreferrer">
                      {w("Nguồn gốc ↗", "Original source ↗")}
                    </a>
                  </small>
                )}
              </>
            ),
          },
        ]}
      />
      <div className="studio-pagination">
        <span>
          {filtered.length
            ? `${page * size + 1}–${Math.min((page + 1) * size, filtered.length)} / ${filtered.length}`
            : "0"}
        </span>
        <button
          type="button"
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          {w("Trang trước", "Previous page")}
        </button>
        <button
          type="button"
          disabled={(page + 1) * size >= filtered.length}
          onClick={() => setPage(page + 1)}
        >
          {w("Trang sau", "Next page")}
        </button>
      </div>
    </>
  );
}
