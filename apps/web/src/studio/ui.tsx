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
