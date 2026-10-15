import { useLanguage, text } from "../i18n";
import type {
  StudioInput,
  StudioPublication,
} from "../../../../packages/domain/src/studio";
import { Link } from "react-router-dom";
export function contentPath(
  input: Pick<StudioInput, "kind" | "slug" | "locale">,
) {
  return `/${input.kind === "lesson" ? "learn" : input.kind === "challenge" ? "practice" : ["project", "lab"].includes(input.kind) ? "projects" : "roadmaps"}/${input.slug}${input.locale === "vi" ? "?lang=vi" : ""}`;
}
/** A shared, text-only safe renderer for author preview and published content. */
export default function ContentView({
  input,
  publication,
  dependencies,
  workspace = false,
}: {
  input: StudioInput;
  publication?: StudioPublication;
  dependencies?: StudioPublication["dependencies"];
  workspace?: boolean;
}) {
  const { t } = useLanguage();
  const links = dependencies ?? publication?.dependencies;
  return (
    <article className="studio-content-view">
      <p className="eyebrow">
        {input.track} · {input.locale.toUpperCase()}
      </p>
      <h1 lang={input.locale}>{input.title}</h1>
      {input.outcome && (
        <p className="studio-outcome" lang={input.locale}>
          {input.outcome}
        </p>
      )}
      <div className="studio-prose" lang={input.locale}>
        {input.body.split(/\n\s*\n/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {input.kind === "challenge" && (
        <>
          <h2>{t(text("Ví dụ", "Examples"))}</h2>
          {input.examples.map((e, i) => (
            <section key={i}>
              <h3>
                {t(text("Ví dụ", "Example"))} {i + 1}
              </h3>
              <pre>
                Input: {e.input}
                {"\n"}Output: {e.output}
              </pre>
              <p lang={input.locale}>{e.explanation}</p>
            </section>
          ))}
          <h2>{t(text("Ràng buộc", "Constraints"))}</h2>
          <p className="studio-prose" lang={input.locale}>
            {input.constraints}
          </p>
          {!workspace &&
            input.starters.map((s) => (
              <details key={s.language}>
                <summary>{s.language}</summary>
                <pre>{s.source}</pre>
              </details>
            ))}
          <p className="notice">
            {t(
              text(
                "Bạn có thể đọc đề và tự luyện. Chạy mã và chấm bài chưa khả dụng.",
                "Read the problem and practice independently. Execution and grading are unavailable.",
              ),
            )}
          </p>
        </>
      )}
      {input.project && (
        <section>
          <h2>{t(text("Môi trường", "Environment"))}</h2>
          <p className="studio-prose">{input.project.environment}</p>
          {input.project.repository && (
            <a href={input.project.repository} target="_blank" rel="noreferrer">
              {t(text("Repo tham khảo", "Reference repository"))}
            </a>
          )}
          <h2>{t(text("Mốc hoàn thành", "Milestones"))}</h2>
          <ol>
            {input.project.milestones.map((m) => (
              <li key={m.id}>
                <h3>{m.title}</h3>
                <p>{m.instructions}</p>
              </li>
            ))}
          </ol>
          {input.project.files.length > 0 && (
            <h2>{t(text("Tệp khởi đầu", "Starter files"))}</h2>
          )}
          {input.project.files.map((f) => (
            <details key={f.name}>
              <summary>{f.name}</summary>
              <pre>{f.source}</pre>
            </details>
          ))}
          <h2>{t(text("Tiêu chí chấm", "Review criteria"))}</h2>
          {input.project.criteria.map((c) => (
            <section key={c.id}>
              <h3>{c.title}</h3>
              <p>{c.description}</p>
            </section>
          ))}
        </section>
      )}
      {input.kind === "roadmap" && (
        <>
          <h2>{t(text("Các bước học", "Learning steps"))}</h2>
          <ol className="studio-roadmap">
            {input.nodes.map((n) => (
              <li key={n.id}>
                <h3>
                  {n.title}{" "}
                  {n.optional && (
                    <small>({t(text("tùy chọn", "optional"))})</small>
                  )}
                </h3>
                <p>{n.outcome}</p>
                {n.prerequisites.length > 0 && (
                  <p>
                    {t(text("Học sau", "Prerequisites"))}:{" "}
                    {n.prerequisites
                      .map(
                        (p) => input.nodes.find((x) => x.id === p)?.title ?? p,
                      )
                      .join(", ")}
                  </p>
                )}
                {n.contentIds.map((id) => {
                  const d = links?.find((x) => x.id === id);
                  return d ? (
                    <DependencyLink
                      key={id}
                      versionKey={d.key}
                      title={d.title}
                    />
                  ) : (
                    <p key={id}>
                      {t(text("Nội dung đã liên kết", "Linked content"))}
                    </p>
                  );
                })}
              </li>
            ))}
          </ol>
        </>
      )}
      {input.relatedIds.length > 0 && (
        <section>
          <h2>{t(text("Nội dung liên quan", "Related content"))}</h2>
          <div className="studio-actions">
            {input.relatedIds.map((id) => {
              const dep = links?.find((d) => d.id === id);
              return dep ? (
                <DependencyLink
                  key={id}
                  versionKey={dep.key}
                  title={dep.title}
                />
              ) : (
                <p key={id}>
                  {t(text("Nội dung đã liên kết", "Linked content"))}
                </p>
              );
            })}
          </div>
        </section>
      )}
      {input.rights && (
        <details>
          <summary>
            {t(text("Nguồn & quyền sử dụng", "Source & rights"))}
          </summary>
          <p>{input.rights}</p>
        </details>
      )}
    </article>
  );
}
function DependencyLink({
  versionKey,
  title,
}: {
  versionKey: string;
  title?: string;
}) {
  const { t } = useLanguage();
  return (
    <Link className="button" to={`/published/${versionKey}`}>
      {title || t(text("Mở nội dung", "Open content"))}
    </Link>
  );
}
