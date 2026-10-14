import { useState } from "react";
import { NavigationLink as Link } from "../../components/NavigationLink";
import BookmarkButton from "../../components/BookmarkButton";
import { text, useLanguage } from "../../i18n";
import {
  problemsFor,
  topicLabels,
  type DsaSet,
} from "../../../../../packages/domain/src/dsa-catalog";
import type { PracticeEntry } from "../../../../../packages/contracts/src/progress";
import { PracticeSelect, practiceLabels } from "./PracticeStatusControl";
export default function PracticeProgressList({
  statuses,
  set,
  refresh,
}: {
  statuses: Record<string, PracticeEntry>;
  set: DsaSet;
  refresh: () => Promise<boolean>;
}) {
  const { t } = useLanguage(),
    [query, setQuery] = useState(""),
    [difficulty, setDifficulty] = useState("all"),
    [status, setStatus] = useState("all"),
    [limit, setLimit] = useState(50),
    [open, setOpen] = useState("Arrays & Hashing");
  const collection = problemsFor(set),
    rows = collection.filter(
      (p) =>
        p.title.toLowerCase().includes(query.trim().toLowerCase()) &&
        (difficulty === "all" || p.difficulty === difficulty) &&
        (status === "all" ||
          (statuses[p.slug]?.status ?? "NOT_STARTED") === status),
    );
  return (
    <section className="learner-panel">
      <h2>{t(text("Tiến độ từng bài", "Problem progress"))}</h2>
      <div className="learner-filters">
        <label>
          {t(text("Tìm bài", "Find a problem"))}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(50);
            }}
          />
        </label>
        <label>
          {t(text("Độ khó", "Difficulty"))}
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setLimit(50);
            }}
          >
            <option value="all">{t(text("Tất cả", "All"))}</option>
            {["Easy", "Medium", "Hard"].map((v) => (
              <option key={v} value={v}>
                {t(
                  text(
                    v === "Easy" ? "Dễ" : v === "Medium" ? "Trung bình" : "Khó",
                    v,
                  ),
                )}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t(text("Tiến độ", "Progress"))}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setLimit(50);
            }}
          >
            <option value="all">{t(text("Tất cả", "All"))}</option>
            {Object.entries(practiceLabels).map(([v, label]) => (
              <option key={v} value={v}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="muted">
        {t(
          text(
            `${rows.length} / ${collection.length} bài khớp bộ lọc`,
            `${rows.length} / ${collection.length} problems match the filters`,
          ),
        )}
      </p>
      {!rows.length && (
        <p>
          {t(
            text(
              "Không có bài phù hợp. Thử đổi bộ lọc.",
              "No matching problems. Try changing the filters.",
            ),
          )}
        </p>
      )}
      {Object.keys(topicLabels).map((topic) => {
        const filtered = rows.slice(0, limit).filter((p) => p.topic === topic),
          all = collection.filter((p) => p.topic === topic);
        if (!filtered.length) return null;
        const expanded = open === topic || !!query || status !== "all";
        return (
          <div className="learner-topic" key={topic}>
            <h3>
              <button
                aria-expanded={expanded}
                aria-controls={`progress-${topic.replace(/[^a-z0-9]/gi, "-")}`}
                onClick={() => setOpen(expanded ? "" : topic)}
              >
                {t(topicLabels[topic]!)}
                <span>
                  {
                    all.filter((p) => statuses[p.slug]?.status === "PRACTICED")
                      .length
                  }{" "}
                  / {all.length} {t(text("đã luyện", "practiced"))}
                </span>
              </button>
            </h3>
            {expanded && (
              <div id={`progress-${topic.replace(/[^a-z0-9]/gi, "-")}`}>
                {filtered.map((p) => (
                  <div className="learner-problem" key={p.slug}>
                    <BookmarkButton slug={p.slug} />
                    <div>
                      <Link to={`/practice/${p.slug}`}>{p.title}</Link>
                      <small>
                        {t(
                          text(
                            p.difficulty === "Easy"
                              ? "Dễ"
                              : p.difficulty === "Medium"
                                ? "Trung bình"
                                : "Khó",
                            p.difficulty,
                          ),
                        )}{" "}
                        · {t(text("Tham chiếu", "Reference"))}
                      </small>
                    </div>
                    <PracticeSelect
                      slug={p.slug}
                      title={p.title}
                      entry={statuses[p.slug]}
                      refresh={refresh}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {rows.length > limit && (
        <button onClick={() => setLimit((old) => old + 50)}>
          {t(
            text(
              `Hiện thêm bài (${Math.min(limit, rows.length)} / ${rows.length})`,
              `Show more problems (${Math.min(limit, rows.length)} / ${rows.length})`,
            ),
          )}
        </button>
      )}
      <p className="muted">
        {t(
          text(
            "Trạng thái do bạn tự ghi nhận, không mở khóa điều kiện yêu cầu bằng chứng đã xác minh.",
            "Statuses are self-reported and do not unlock prerequisites that require verified evidence.",
          ),
        )}
      </p>
    </section>
  );
}
