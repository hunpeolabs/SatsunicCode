import type { ReactNode } from "react";
import { useLanguage, text } from "../i18n";
export const kinds = {
  lesson: text("Bài học", "Lesson"),
  challenge: text("Đề lập trình", "Coding problem"),
  project: text("Dự án", "Project"),
  lab: text("Bài thực hành", "Lab"),
  roadmap: text("Roadmap", "Roadmap"),
};
export const statuses = {
  draft: text("Bản nháp", "Draft"),
  review: text("Chờ duyệt", "In review"),
  approved: text("Đã duyệt", "Approved"),
};
export function useWords() {
  const { t, locale } = useLanguage();
  return {
    w: (vi: string, en: string) => t(text(vi, en)),
    en: locale === "en",
    locale,
  };
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="studio-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="studio-actions">{actions}</div>}
    </header>
  );
}
export function WorkflowProgress({
  labels,
  current,
}: {
  labels: string[];
  current: number;
}) {
  const { w } = useWords();
  return (
    <ol
      className="studio-workflow-progress"
      aria-label={w("Tiến trình", "Progress")}
    >
      {labels.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          data-complete={i < current}
        >
          <span aria-hidden="true">{i < current ? "✓" : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
