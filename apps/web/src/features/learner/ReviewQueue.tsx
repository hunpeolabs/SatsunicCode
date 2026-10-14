import { useState } from "react";
import { NavigationLink as Link } from "../../components/NavigationLink";
import { text, useLanguage } from "../../i18n";
import {
  problemsFor,
  type DsaSet,
} from "../../../../../packages/domain/src/dsa-catalog";
import type { PracticeEntry } from "../../../../../packages/contracts/src/progress";
export default function ReviewQueue({
  statuses,
  set,
}: {
  statuses: Record<string, PracticeEntry>;
  set: DsaSet;
}) {
  const { t } = useLanguage(),
    [limit, setLimit] = useState(10),
    rows = problemsFor(set).filter(
      (p) => statuses[p.slug]?.status === "NEEDS_REVIEW",
    );
  return (
    <section className="learner-panel">
      <h2>
        {t(text("Cần ôn lại", "Review queue"))} <small>({rows.length})</small>
      </h2>
      <p className="muted">
        {t(
          text(
            "Các bài bạn đánh dấu cần ôn trong bộ đang chọn.",
            "Problems you marked for review in this collection.",
          ),
        )}
      </p>
      {rows.length ? (
        <ul className="learner-links">
          {rows.slice(0, limit).map((p) => (
            <li key={p.slug}>
              <Link to={`/practice/${p.slug}`}>{p.title}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {t(text("Chưa có bài cần ôn.", "No problems marked for review."))}
        </p>
      )}
      {rows.length > limit && (
        <button onClick={() => setLimit((n) => n + 10)}>
          {t(text("Xem thêm bài cần ôn", "Show more review problems"))}
        </button>
      )}
    </section>
  );
}
