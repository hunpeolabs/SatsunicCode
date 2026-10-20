import { createContext, useContext } from "react";
export const CurriculumValidation = createContext<Record<string, string>>({});
import { useWords } from "../ui";
type Value =
  | string
  | number
  | boolean
  | null
  | Value[]
  | { [key: string]: Value | undefined };
const labels: Record<string, [string, string]> = {
  title: ["Tiêu đề", "Title"],
  outcome: ["Mục tiêu", "Outcome"],
  lessons: ["Bài học", "Lessons"],
  body: ["Nội dung", "Body"],
  example: ["Ví dụ", "Example"],
  lab: ["Thực hành", "Practice"],
  start: ["Chuẩn bị", "Getting started"],
  steps: ["Các bước", "Steps"],
  command: ["Lệnh mẫu (chỉ hiển thị)", "Example command (display only)"],
  expected: ["Kết quả mong đợi", "Expected result"],
  hint: ["Gợi ý", "Hint"],
  challenge: ["Câu hỏi", "Challenge"],
  answer: ["Đáp án tham khảo", "Reference answer"],
  edit: ["File được sửa trong lab", "Editable lab files"],
  prompt: ["Prompt", "Prompt"],
  checks: ["Tiêu chí tự kiểm tra", "Self-check criteria"],
  artifact: ["Bài làm", "Artifact"],
  workshops: ["Workshop", "Workshops"],
  cases: ["Ca thử", "Test cases"],
  input: ["Đầu vào", "Input"],
  sources: ["Nguồn tham khảo", "References"],
  rubric: ["Tiêu chí đối chiếu", "Rubric"],
  recovery: ["Khi gặp lỗi", "Recovery"],
  transfer: ["Áp dụng lại", "Apply again"],
  preparation: ["Chuẩn bị", "Preparation"],
  optional: ["Tùy chọn", "Optional"],
  providerObservation: [
    "Có bước quan sát trên công cụ",
    "Includes tool observation",
  ],
  publisher: ["Đơn vị phát hành", "Publisher"],
  url: ["Đường dẫn HTTPS", "HTTPS link"],
  checkedAt: ["Ngày đối chiếu nguồn", "References checked on"],
};
const immutable = new Set([
  "id",
  "nodeId",
  "guide",
  "n",
  "phase",
  "parents",
  "x",
  "y",
]);
function blank(value: Value): Value {
  if (typeof value === "string") return "";
  if (Array.isArray(value)) return value.length ? [blank(value[0]!)] : [];
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        v === undefined ? v : blank(v),
      ]),
    );
  return value;
}
export function CurriculumFields({
  value,
  onChange,
  name = "",
  locale,
  path = "curriculum",
}: {
  value: Value;
  onChange: (value: Value) => void;
  name?: string;
  locale: "vi" | "en";
  path?: string;
}) {
  const { w } = useWords();
  const errors = useContext(CurriculumValidation);
  const error = errors[path];
  const field = {
    id: `curriculum-${path}`,
    "data-curriculum-path": path,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `curriculum-error-${path}` : undefined,
  };
  const label = labels[name] ? w(...labels[name]) : name;
  if (value === null || typeof value === "string")
    return (
      <label className="studio-cms-field">
        {label}
        {["title", "publisher", "url", "checkedAt", "edit", "sources"].includes(
          name,
        ) ? (
          <input
            {...field}
            type={
              name === "url" ? "url" : name === "checkedAt" ? "date" : "text"
            }
            aria-label={label}
            value={value ?? ""}
            onChange={(e) =>
              onChange(e.target.value || (value === null ? null : ""))
            }
          />
        ) : (
          <textarea
            {...field}
            aria-label={label}
            rows={name === "prompt" ? 8 : 3}
            value={value ?? ""}
            onChange={(e) =>
              onChange(e.target.value || (value === null ? null : ""))
            }
          />
        )}
        {error && (
          <small id={`curriculum-error-${path}`} className="studio-field-error">
            {error}
          </small>
        )}
      </label>
    );
  if (typeof value === "boolean")
    return (
      <label className="studio-cms-field">
        <span>{label}</span>
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
    );
  if (typeof value === "number")
    return (
      <span>
        {label}: {value}
      </span>
    );
  if (Array.isArray(value))
    return (
      <div
        className="studio-cms-fields"
        id={`curriculum-${path}`}
        tabIndex={-1}
      >
        {error && <p className="studio-field-error">{error}</p>}
        <h4>{label}</h4>
        {value.map((item, i) => (
          <details key={`${path}-${i}`} open={typeof item === "string"}>
            <summary>
              {label} {i + 1}
              {item &&
              !Array.isArray(item) &&
              typeof item === "object" &&
              item.title &&
              typeof item.title === "object" &&
              !Array.isArray(item.title)
                ? ` · ${item.title[locale]}`
                : ""}
            </summary>
            <CurriculumFields
              value={item}
              name={name}
              path={`${path}.${i}`}
              locale={locale}
              onChange={(next) =>
                onChange(value.map((v, j) => (j === i ? next : v)))
              }
            />
            {name !== "workshops" && (
              <button
                type="button"
                disabled={value.length <= 1 && name !== "edit"}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                {w("Bỏ mục này", "Remove item")}
              </button>
            )}
          </details>
        ))}
        {name !== "workshops" && (
          <button
            type="button"
            onClick={() =>
              onChange([
                ...value,
                value[0] !== undefined ? blank(value[0]) : "",
              ])
            }
          >
            {w("Thêm mục", "Add item")} · {label}
          </button>
        )}
      </div>
    );
  if (typeof value.vi === "string" && typeof value.en === "string")
    return (
      <CurriculumFields
        name={name}
        path={`${path}.${locale}`}
        value={value[locale]!}
        locale={locale}
        onChange={(v) => onChange({ ...value, [locale]: v })}
      />
    );
  if (Array.isArray(value.vi) && Array.isArray(value.en))
    return (
      <CurriculumFields
        name={name}
        path={`${path}.${locale}`}
        value={value[locale]!}
        locale={locale}
        onChange={(v) => onChange({ ...value, [locale]: v })}
      />
    );
  return (
    <div className="studio-cms-fields">
      {Object.entries(value)
        .filter(([k, v]) => !immutable.has(k) && v !== undefined)
        .map(([key, item]) => (
          <CurriculumFields
            key={key}
            name={key}
            path={`${path}.${key}`}
            value={item!}
            locale={locale}
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        ))}
    </div>
  );
}

export function curriculumIssueText(
  issue: { path: PropertyKey[]; code: string },
  en: boolean,
) {
  const words: Record<string, [string, string]> = {
    ...labels,
    stages: ["Chặng", "Stage"],
    pilot: ["Bài học & thực hành", "Lessons & practice"],
    vi: ["Tiếng Việt", "Vietnamese"],
    en: ["Tiếng Anh", "English"],
  };
  const location = issue.path
    .map((key) =>
      typeof key === "number"
        ? String(key + 1)
        : (words[String(key)]?.[en ? 1 : 0] ?? String(key)),
    )
    .join(" › ");
  const message =
    issue.code === "too_small"
      ? en
        ? "Fill in this field and keep at least one item."
        : "Điền nội dung và giữ ít nhất một mục."
      : issue.code === "too_big"
        ? en
          ? "Shorten the content or reduce the number of items."
          : "Rút gọn nội dung hoặc giảm số mục."
        : en
          ? "Check the format and references. Keep the existing stage and workshop structure."
          : "Kiểm tra định dạng và nguồn tham khảo. Giữ cấu trúc chặng và workshop hiện có.";
  return `${location || (en ? "Curriculum" : "Chương trình")}: ${message}`;
}
