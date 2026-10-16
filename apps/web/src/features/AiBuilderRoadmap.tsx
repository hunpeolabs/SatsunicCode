import { useEffect, useRef, useState } from "react";
import { useSearchParams, type NavigateOptions } from "react-router-dom";
import { useLanguage, text } from "../i18n";
import { useBuilderViewport } from "./AiBuilderViewport";
import {
  availableBuilderStages,
  builderLabDownload,
  builderPhases,
  builderVersion,
  type BuilderClient,
  type BuilderStage,
} from "../../../../packages/domain/src/ai-builder-catalog";
import {
  builderClientGuidance,
  builderTaskPrompt,
} from "../../../../content/original/ai-builder/pilot";
import "./AiBuilderRoadmap.css";
import { useBuilderCurriculum } from "./useBuilderCurriculum";
import type { CurriculumInput } from "../../../../packages/domain/src/studio-curriculum";
const tabs = [
  text("Học", "Learn"),
  text("Thực hành", "Practice"),
  text("Prompt", "Prompt"),
  text("Tự kiểm tra", "Self-check"),
  text("Nguồn", "Sources"),
];
export default function AiBuilderRoadmap() {
  const [params] = useSearchParams();
  const { t } = useLanguage();
  const resource = useBuilderCurriculum(!!params.get("stage"));
  if (resource.initialLoading) return <section className="ab-note" aria-busy="true"><p role="status">{t(text("Đang tải chương trình học…", "Loading the curriculum…"))}</p><button onClick={resource.useBundled}>{t(text("Học ngay với bản trong ứng dụng", "Start with the bundled curriculum"))}</button></section>;
  return (
    <>
      <p className="ab-note" role="status">
        {resource.revision
          ? t(
              text(
                `Chương trình đã xuất bản · phiên bản ${resource.revision}`,
                `Published curriculum · revision ${resource.revision}`,
              ),
            )
          : t(
              text(
                "Đang dùng nội dung đi kèm ứng dụng.",
                "Using the curriculum bundled with this app.",
              ),
            )}
        {resource.status === "unavailable" && (
          <>
            {" "}
            {t(
              text(
                "Chưa tải được bản cập nhật. Bạn vẫn có thể học tiếp.",
                "Updates could not load. You can keep learning.",
              ),
            )}{" "}
            <button onClick={resource.retry}>
              {t(text("Thử tải lại", "Retry update"))}
            </button>
          </>
        )}
        {resource.updatePending &&
          t(
            text(
              " Bản cập nhật sẽ áp dụng khi đóng bài học.",
              " Updates apply when you close the lesson.",
            ),
          )}
      </p>
      <BuilderCurriculumView
        key={resource.revision}
        curriculum={resource.curriculum}
      />
    </>
  );
}
export function BuilderCurriculumView({
  curriculum,
  preview = false,
}: {
  curriculum: CurriculumInput;
  preview?: boolean;
}) {
  const builderStages = curriculum.stages;
  const findBuilderStage = (id: string | null) =>
    builderStages.find((s) => s.id === id);
  const { t, locale } = useLanguage();
  const [routeParams, setRouteParams] = useSearchParams();
  const [previewParams, setPreviewParams] = useState(
    () => new URLSearchParams(),
  );
  const params = preview ? previewParams : routeParams;
  const setParams = (next: URLSearchParams, options?: NavigateOptions) => {
    if (preview) setPreviewParams(next);
    else setRouteParams(next, options);
  };
  const rawStage = params.get("stage");
  const selected = findBuilderStage(rawStage);
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState("all");
  const [client, setClient] = useState<BuilderClient>("claude");
  const [tab, setTab] = useState(0);
  const [checks, setChecks] = useState<Set<string>>(new Set());
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const copyAttempt = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const restoreFocusFrame = useRef<number | null>(null);
  const pushed = useRef(false);
  const scrollTop = useRef(0);
  const visible = builderStages
    .filter((s) =>
      JSON.stringify([s.n, s.title, s.outcome, s.pilot.lessons])
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
    )
    .filter((s) => phase === "all" || s.phase === Number(phase));
  const pilot = selected?.pilot;
  function open(stage: BuilderStage, trigger: HTMLElement) {
    opener.current = trigger;
    scrollTop.current = window.scrollY;
    pushed.current = !preview;
    setTab(0);
    setCopyState("idle");
    const next = new URLSearchParams(params);
    next.set("stage", stage.id);
    setParams(next, { preventScrollReset: true });
  }
  function close() {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      const next = new URLSearchParams(params);
      next.delete("stage");
      setParams(next, { replace: true, preventScrollReset: true });
    }
  }
  useEffect(() => {
    const el = dialog.current;
    if (!selected || !el) return;
    if (restoreFocusFrame.current !== null)
      cancelAnimationFrame(restoreFocusFrame.current);
    const previousOverflow = document.body.style.overflow;
    if (!el.open) el.showModal();
    document.body.style.overflow = "hidden";
    heading.current?.focus();
    return () => {
      el.close();
      document.body.style.overflow = previousOverflow;
      window.scrollTo({ top: scrollTop.current, behavior: "instant" });
      const target = opener.current;
      target?.focus({ preventScroll: true });
      // WebKit may finish native history/dialog focus restoration after this cleanup.
      restoreFocusFrame.current = requestAnimationFrame(() => {
        restoreFocusFrame.current = null;
        const active = document.activeElement;
        if (
          !el.open &&
          target?.isConnected &&
          (active === document.body || el.contains(active))
        )
          target.focus({ preventScroll: true });
      });
    };
  }, [selected?.id]);
  useEffect(
    () => () => {
      if (restoreFocusFrame.current !== null)
        cancelAnimationFrame(restoreFocusFrame.current);
    },
    [],
  );
  useEffect(() => {
    setTab(0);
    setCopyState("idle");
  }, [selected?.id, client, locale]);
  useEffect(() => {
    copyAttempt.current += 1;
    setCopyState("idle");
    return () => {
      copyAttempt.current += 1;
    };
  }, [selected?.id, client, locale, tab]);
  async function copyPrompt(value: string) {
    const attempt = ++copyAttempt.current;
    try {
      await navigator.clipboard.writeText(value);
      if (attempt === copyAttempt.current) setCopyState("copied");
    } catch {
      if (attempt === copyAttempt.current) setCopyState("failed");
    }
  }
  const status = (s: BuilderStage) =>
    availableBuilderStages.has(s.id)
      ? t(text("Có bài học", "Lessons available"))
      : t(text("Đang biên soạn", "In development"));
  const stageButton = (s: BuilderStage) => (
    <button
      key={s.id}
      type="button"
      className={`ab-node ab-graph-node${availableBuilderStages.has(s.id) ? " ab-available" : ""}`}
      style={{ left: s.x, top: s.y }}
      onClick={(event) => open(s, event.currentTarget)}
    >
      <span className="ab-number">{s.n}</span>
      <span>
        <strong>{t(s.title)}</strong>
        <small className="ab-sr">
          {status(s)}
          {Number(s.n) > 12 ? ` · ${t(text("Tùy chọn", "Optional"))}` : ""}
        </small>
      </span>
      <span aria-hidden="true">↗</span>
    </button>
  );
  return (
    <section className="ai-builder" aria-label="AI Builder">
      <div className="ab-workspace">
        <aside
          className="ab-sidebar"
          aria-label={t(text("Tùy chọn học", "Learning options"))}
        >
          <button
            className="ab-primary"
            onClick={(event) => open(builderStages[0]!, event.currentTarget)}
          >
            {t(text("Bắt đầu chặng 01", "Start stage 01"))}
            <span aria-hidden="true">→</span>
          </button>
          <div className="ab-toolbar">
            <label className="ab-search" htmlFor="ab-search">
              <span className="ab-sr">
                {t(text("Tìm chặng", "Find a stage"))}
              </span>
              <input
                id="ab-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(text("Tìm chặng…", "Find a stage…"))}
              />
            </label>
            <label className="ab-sr" htmlFor="ab-phase">
              {t(text("Giai đoạn", "Phase"))}
            </label>
            <select
              id="ab-phase"
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
            >
              <option value="all">
                {t(text("Mọi giai đoạn", "All phases"))}
              </option>
              {[
                ...builderPhases,
                text("Nhánh mở rộng", "Optional branches"),
              ].map((p, i) => (
                <option value={i} key={i}>
                  {i + 1}. {t(p)}
                </option>
              ))}
            </select>
          </div>
          <span className="ab-tool-label" id="ab-tool-label">
            {t(text("Công cụ", "Tool"))}
          </span>
          <div
            className="ab-tools"
            role="group"
            aria-labelledby="ab-tool-label"
          >
            {(["claude", "codex"] as const).map((tool) => (
              <button
                key={tool}
                type="button"
                aria-pressed={client === tool}
                onClick={() => setClient(tool)}
              >
                {tool === "claude" ? "Claude Code" : "Codex"}
              </button>
            ))}
          </div>
          <div
            className="ab-legend"
            aria-label={t(text("Nội dung hiện có", "Available content"))}
          >
            <span>
              <i aria-hidden="true" />
              01–14 · {t(text("Bài học & thực hành", "Lessons & practice"))}
            </span>
            <span>
              <i aria-hidden="true" />
              13–14 · {t(text("Tùy chọn", "Optional"))}
            </span>
          </div>
          <a className="ab-project-link" href="#existing-projects">
            {t(text("Dự án & bài thực hành", "Projects & labs"))}
            <span aria-hidden="true">↓</span>
          </a>
        </aside>
        <div className="ab-main">
          <p className="ab-sr" role="status">
            {t(
              visible.length === 1
                ? text("1 chặng", "1 stage")
                : text(`${visible.length} chặng`, `${visible.length} stages`),
            )}
          </p>
          {rawStage && !selected && (
            <p className="ab-message" role="status">
              {t(
                text(
                  "Không tìm thấy chặng trong liên kết. Chọn một chặng bên dưới.",
                  "This link does not match a stage. Choose a stage below.",
                ),
              )}
              <button
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete("stage");
                  setParams(next, { replace: true });
                }}
              >
                {t(text("Bỏ liên kết lỗi", "Clear invalid link"))}
              </button>
            </p>
          )}
          <BuilderMap
            stages={builderStages}
            visible={visible}
            renderStage={stageButton}
            clearFilters={() => {
              setQuery("");
              setPhase("all");
            }}
          />
        </div>
      </div>
      <dialog
        ref={dialog}
        className="ab-dialog"
        aria-labelledby="ab-stage-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              close();
          }
        }}
      >
        {selected && (
          <>
            <header className="ab-dialog-head">
              <div>
                <p className="ab-eyebrow">
                  {t(
                    text(
                      `Chặng ${selected.n} · ${status(selected)}`,
                      `Stage ${selected.n} · ${status(selected)}`,
                    ),
                  )}
                </p>
                <h2 ref={heading} tabIndex={-1} id="ab-stage-title">
                  {t(selected.title)}
                </h2>
                <p>{t(selected.outcome)}</p>
              </div>
              <button
                className="ab-close"
                onClick={close}
                aria-label={t(text("Đóng chặng", "Close stage"))}
              >
                ×
              </button>
            </header>
            <div className="ab-dialog-scroll">
              {selected.parents.length > 0 && (
                <p className="ab-prerequisite">
                  {t(text("Nên đọc trước:", "Suggested first:"))}{" "}
                  {selected.parents.map((id) => {
                    const s = findBuilderStage(id)!;
                    return (
                      <button
                        key={id}
                        onClick={() => {
                          const next = new URLSearchParams(params);
                          next.set("stage", id);
                          setParams(next, {
                            replace: true,
                            preventScrollReset: true,
                          });
                        }}
                      >
                        {s.n} · {t(s.title)}
                      </button>
                    );
                  })}
                </p>
              )}
              {!pilot ? (
                <div className="ab-outline">
                  <h3>{t(text("Đề cương chặng học", "Stage outline"))}</h3>
                  <p>
                    {t(
                      text(
                        "Bài học và thực hành đang được biên soạn. Bạn có thể xem mục tiêu và tài liệu tham khảo trước.",
                        "Lessons and exercises are in development. Preview the goals and references in the meantime.",
                      ),
                    )}
                  </p>
                  <ul>
                    {selected.lessons[locale].map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                  <h3>{t(text("Đầu ra dự kiến", "Planned artifact"))}</h3>
                  <p>{t(selected.lab)}</p>
                  <code>{selected.artifact}</code>
                  <Sources
                    stage={selected}
                    client={client}
                    curriculum={curriculum}
                  />
                </div>
              ) : (
                <>
                  <div
                    className="ab-tabs"
                    role="tablist"
                    aria-label={t(text("Nội dung chặng", "Stage content"))}
                  >
                    {tabs.map((label, i) => (
                      <button
                        key={i}
                        id={`ab-tab-${i}`}
                        role="tab"
                        aria-selected={tab === i}
                        tabIndex={tab === i ? 0 : -1}
                        aria-controls="ab-panel"
                        onClick={() => {
                          setTab(i);
                          setCopyState("idle");
                        }}
                        onKeyDown={(e) => {
                          let next = i;
                          if (e.key === "ArrowRight")
                            next = (i + 1) % tabs.length;
                          else if (e.key === "ArrowLeft")
                            next = (i + tabs.length - 1) % tabs.length;
                          else if (e.key === "Home") next = 0;
                          else if (e.key === "End") next = tabs.length - 1;
                          else return;
                          e.preventDefault();
                          setTab(next);
                          document.getElementById(`ab-tab-${next}`)?.focus();
                        }}
                      >
                        {t(label)}
                      </button>
                    ))}
                  </div>
                  <div
                    role="tabpanel"
                    tabIndex={0}
                    id="ab-panel"
                    aria-labelledby={`ab-tab-${tab}`}
                    className="ab-panel"
                  >
                    {tab === 0 && (
                      <>
                        {pilot.lessons.map((lesson, i) => (
                          <article className="ab-lesson" key={i}>
                            <h3>
                              {i + 1}. {t(lesson.title)}
                            </h3>
                            {lesson.body.map((p, n) => (
                              <p key={n}>{t(p)}</p>
                            ))}
                            <div className="ab-example">
                              <strong>{t(text("Ví dụ", "Example"))}</strong>
                              <p>{t(lesson.example)}</p>
                            </div>
                          </article>
                        ))}
                        <button
                          onClick={() => {
                            setTab(1);
                            document.getElementById("ab-tab-1")?.focus();
                          }}
                        >
                          {t(text("Làm bài thực hành", "Go to practice"))} →
                        </button>
                      </>
                    )}
                    {tab === 1 && (
                      <>
                        <h3>{t(selected.lab)}</h3>
                        <p>{t(pilot.lab.start)}</p>
                        <a
                          className="ab-lab-download"
                          href={`${builderLabDownload}?v=${builderVersion}`}
                          download="mini-helpdesk-starter.zip"
                        >
                          {t(
                            text("Tải bộ thực hành", "Download practice files"),
                          )}
                        </a>
                        <h3>{t(text("Làm từng bước", "Step by step"))}</h3>
                        <ol className="ab-steps">
                          {pilot.lab.steps.map((step, i) => (
                            <li key={i}>{t(step)}</li>
                          ))}
                        </ol>
                        {pilot.lab.command && (
                          <pre data-testid="ab-lab-command">
                            {pilot.lab.command}
                          </pre>
                        )}
                        <h3>
                          {t(text("Kết quả đối chiếu", "Compare the result"))}
                        </h3>
                        <p>{t(pilot.lab.expected)}</p>
                        <details>
                          <summary>
                            {t(text("Xem gợi ý", "Show a hint"))}
                          </summary>
                          <p>{t(pilot.lab.hint)}</p>
                        </details>
                        <h3>{t(text("Thử thêm", "Try another case"))}</h3>
                        <p>{t(pilot.lab.challenge)}</p>
                        <details>
                          <summary>
                            {t(text("Xem cách xử lý", "Show the approach"))}
                          </summary>
                          <p>{t(pilot.lab.answer)}</p>
                        </details>
                        <h3>{t(text("Bài làm", "Your artifact"))}</h3>
                        <code>{selected.artifact}</code>
                        <WorkshopPractice
                          stage={selected}
                          workshops={selected.workshops}
                        />
                        <p className="ab-note">
                          {t(
                            text(
                              "Làm trong bản lab riêng trên máy. Trang này chưa nhận bài hay lưu tiến độ.",
                              "Use a separate local lab copy. This page does not accept submissions or save progress.",
                            ),
                          )}
                        </p>
                      </>
                    )}
                    {tab === 2 && (
                      <>
                        <h3>{client === "claude" ? "Claude Code" : "Codex"}</h3>
                        {builderClientGuidance[client].map((p, i) => (
                          <p key={i}>{t(p)}</p>
                        ))}
                        <p className="ab-note">
                          {t(
                            text(
                              "Thay phần trong ngoặc và kiểm tra quyền trước khi chạy. Sao chép chỉ đưa văn bản vào clipboard.",
                              "Replace bracketed placeholders and check permissions before running. Copying only puts text on your clipboard.",
                            ),
                          )}
                        </p>
                        <pre tabIndex={0} data-testid="ab-prompt">
                          {t(
                            builderTaskPrompt(
                              selected,
                              client,
                              selected.pilot.lab,
                            ),
                          )}
                        </pre>
                        <button
                          onClick={() =>
                            void copyPrompt(
                              t(
                                builderTaskPrompt(
                                  selected,
                                  client,
                                  selected.pilot.lab,
                                ),
                              ),
                            )
                          }
                        >
                          {t(text("Sao chép prompt", "Copy prompt"))}
                        </button>
                        <p role="status">
                          {copyState === "copied"
                            ? t(text("Đã sao chép prompt.", "Prompt copied."))
                            : copyState === "failed"
                              ? t(
                                  text(
                                    "Chưa sao chép được. Chọn văn bản trong khung để sao chép thủ công.",
                                    "Could not copy. Select the text in the box and copy it manually.",
                                  ),
                                )
                              : ""}
                        </p>
                      </>
                    )}
                    {tab === 3 && (
                      <>
                        <h3>
                          {t(text("Kiểm tra bài làm", "Check your artifact"))}
                        </h3>
                        <p>
                          {t(
                            text(
                              "Đánh dấu sau khi đối chiếu với file bài làm. Các dấu chọn chỉ ở phiên trang này, mất khi tải lại; chưa được người khác đánh giá.",
                              "Check each item against your artifact. Selections last only on this page and reset on reload; they have not been assessed by a reviewer.",
                            ),
                          )}
                        </p>
                        <fieldset className="ab-checks">
                          <legend>
                            {t(
                              text(
                                "Tiêu chí tự kiểm tra",
                                "Self-check criteria",
                              ),
                            )}
                          </legend>
                          {selected.checks[locale].map((check, i) => {
                            const key = `${selected.id}-${i}`;
                            return (
                              <label key={key}>
                                <input
                                  type="checkbox"
                                  checked={checks.has(key)}
                                  onChange={() =>
                                    setChecks((previous) => {
                                      const next = new Set(previous);
                                      if (next.has(key)) next.delete(key);
                                      else next.add(key);
                                      return next;
                                    })
                                  }
                                />
                                <span>{check}</span>
                              </label>
                            );
                          })}
                        </fieldset>
                        <p className="ab-note">
                          {t(
                            text(
                              "Mục nào chưa đạt, hãy xem lại bài học và thử thêm. Đánh dấu đủ chưa có nghĩa sản phẩm đã sẵn sàng phát hành.",
                              "If a criterion is not met, revisit the lesson or add evidence. Checking every box does not make a product production-ready.",
                            ),
                          )}
                        </p>
                      </>
                    )}
                    {tab === 4 && (
                      <Sources
                        stage={selected}
                        client={client}
                        curriculum={curriculum}
                      />
                    )}
                  </div>
                </>
              )}
              <nav
                className="ab-stage-nav"
                aria-label={t(text("Chuyển chặng", "Stage navigation"))}
              >
                {[Number(selected.n) - 2, Number(selected.n)].map(
                  (index, i) => {
                    const s = builderStages[index];
                    return s && Number(s.n) <= 12 ? (
                      <button
                        key={i}
                        onClick={() => {
                          setTab(0);
                          setCopyState("idle");
                          const next = new URLSearchParams(params);
                          next.set("stage", s.id);
                          setParams(next, {
                            replace: true,
                            preventScrollReset: true,
                          });
                          dialog.current
                            ?.querySelector(".ab-dialog-scroll")
                            ?.scrollTo(0, 0);
                        }}
                      >
                        {i === 0 ? "←" : "→"} {s.n} · {t(s.title)}
                      </button>
                    ) : null;
                  },
                )}
              </nav>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
function WorkshopPractice({
  stage,
  workshops,
}: {
  stage: BuilderStage;
  workshops: CurriculumInput["stages"][number]["workshops"];
}) {
  const { t } = useLanguage();
  return (
    <section
      className="ab-workshops"
      aria-label={t(text("Bài tập mở rộng", "Workshop exercises"))}
    >
      <h3>{t(text("Thử sâu hơn", "Go further"))}</h3>
      {workshops
        .filter((workshop) => workshop.nodeId === stage.id)
        .map((workshop) => (
          <details key={workshop.id} data-testid={`ab-workshop-${workshop.id}`}>
            <summary>
              {workshop.id} · {t(workshop.title)}
              {workshop.optional ? ` · ${t(text("Tùy chọn", "Optional"))}` : ""}
            </summary>
            <p>
              <code>{workshop.guide}</code>
            </p>
            <ol className="ab-steps">
              {workshop.steps.map((step, i) => (
                <li key={i}>{t(step)}</li>
              ))}
            </ol>
            {workshop.command && <pre>{workshop.command}</pre>}
            <details>
              <summary>
                {t(text("Đối chiếu ba ca thử", "Compare three cases"))}
              </summary>
              <ul>
                {workshop.cases.map((item, i) => (
                  <li key={i}>
                    <strong>{t(item.input)}</strong>
                    <p>{t(item.expected)}</p>
                  </li>
                ))}
              </ul>
            </details>
            <h4>{t(text("Bài làm", "Your artifact"))}</h4>
            <p>{t(workshop.artifact)}</p>
            <ul>
              {workshop.rubric.map((item, i) => (
                <li key={i}>{t(item)}</li>
              ))}
            </ul>
            <h4>{t(text("Áp dụng lại", "Apply it again"))}</h4>
            <p>{t(workshop.transfer)}</p>
            <p className="ab-note">{t(workshop.recovery)}</p>
            {workshop.optional && (
              <p className="ab-note">
                {t(
                  text(
                    "Test mẫu kiểm tra bộ thực hành local. Muốn biết Claude/Codex làm thật ra sao, cần thử riêng trên công cụ và ghi phiên bản, quyền, kết quả. Có thể tốn lượt dùng theo tài khoản.",
                    "Harness tests check the local exercise. Observe Claude/Codex separately and record the version, permissions and outcome. Your account’s usage costs may apply.",
                  ),
                )}
              </p>
            )}
          </details>
        ))}
      {Number(stage.n) >= 6 && Number(stage.n) <= 12 && (
        <details data-testid="ab-capstone">
          <summary>
            {t(
              text(
                "Bài tổng hợp · Từ giao diện đến dữ liệu",
                "Capstone · From UI to stored data",
              ),
            )}
          </summary>
          <p>
            {t(
              text(
                "Trong bộ tải về, mở capstone/README.md. Bài mẫu có đăng nhập giả lập, API và SQLite riêng; không dùng backend của Feedcode. Làm lần lượt tám bài về quyền, gửi lại, hồi phục và phát hành local.",
                "Open capstone/README.md in the download. The worked example has lab sign-in, an API and its own SQLite database. Complete eight exercises covering access, retries, recovery and local release.",
              ),
            )}
          </p>
          <pre>node capstone/server.mjs --faults</pre>
          <p>
            {t(
              text(
                "Mở http://127.0.0.1:5198. Dùng Node 22.22.2; không cần cài thêm thư viện. Đây là bài học local, chưa phải sản phẩm để deploy.",
                "Open http://127.0.0.1:5198. Use Node 22.22.2; no additional packages needed. This is a local learning exercise, not a deployment package.",
              ),
            )}
          </p>
        </details>
      )}
    </section>
  );
}
function Sources({
  stage,
  client,
  curriculum,
}: {
  stage: BuilderStage;
  client: BuilderClient;
  curriculum: CurriculumInput;
}) {
  const builderSources = curriculum.sources,
    builderCheckedAt = curriculum.checkedAt;
  const { t } = useLanguage();
  return (
    <section className="ab-sources">
      <h3>
        {t(
          text(
            "Đọc thêm từ nguồn chính thức",
            "Further reading from official sources",
          ),
        )}
      </h3>
      <p>
        {t(
          text(
            "Bài học trên trang được biên soạn riêng. Liên kết mở tài liệu bên ngoài, có thể thay đổi; một số khóa học cần tài khoản của nhà cung cấp.",
            "The lessons here are original material. Links open external resources that may change; some courses require a provider account.",
          ),
        )}
      </p>
      <ul>
        {[
          ...new Set([
            ...stage.sources,
            ...(client === "claude" ? ["C101", "CS"] : ["OB", "OA", "OS"]),
          ]),
        ]
          .filter(
            (id, index, ids) =>
              ids.findIndex(
                (other) =>
                  builderSources[other]?.url === builderSources[id]?.url,
              ) === index,
          )
          .map((id) => {
            const s = builderSources[id]!;
            return (
              <li key={id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.title} <span aria-hidden="true">↗</span>
                  <span className="ab-sr">
                    {t(text("(mở tab mới)", "(opens a new tab)"))}
                  </span>
                </a>
                <small>{s.publisher}</small>
              </li>
            );
          })}
      </ul>
      <p className="ab-note">
        {t(
          text(
            `Nguồn được đối chiếu ngày ${new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC" }).format(new Date(`${builderCheckedAt}T00:00:00Z`))}. Bài tập được biên soạn riêng; không cấp chứng chỉ của Anthropic hay OpenAI.`,
            `References checked on ${new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${builderCheckedAt}T00:00:00Z`))}. Exercises are original; no Anthropic or OpenAI certificates are awarded.`,
          ),
        )}
      </p>
      <p className="ab-note">
        {t(text("Tham khảo cộng đồng: ", "Community reference: "))}
        <a
          href="https://github.com/luongnv89/claude-howto/tree/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a"
          target="_blank"
          rel="noopener noreferrer"
        >
          claude-howto (MIT)
          <span className="ab-sr">
            {t(text(" (mở tab mới)", " (opens a new tab)"))}
          </span>
        </a>
        .
        {t(
          text(
            " Bài tập được viết lại và đối chiếu với nguồn chính thức ở trên.",
            " Exercises are rewritten and checked against the official sources above.",
          ),
        )}
      </p>
    </section>
  );
}
function BuilderMap({
  stages: builderStages,
  visible,
  renderStage,
  clearFilters,
}: {
  stages: BuilderStage[];
  visible: BuilderStage[];
  renderStage: (s: BuilderStage) => React.ReactNode;
  clearFilters: () => void;
}) {
  const { t } = useLanguage();
  const { canvas, viewport, zoom, panBy, reset } = useBuilderViewport();
  return (
    <div className="ab-map-shell">
      <div
        ref={canvas}
        className="ab-map"
        tabIndex={0}
        role="region"
        aria-label={t(text("Sơ đồ AI Builder", "AI Builder map"))}
        aria-describedby="ab-map-help"
        onFocusCapture={(event) => {
          const target = event.target;
          if (
            !(target instanceof HTMLElement) ||
            !target.closest(".ab-node") ||
            !target.matches(":focus-visible")
          )
            return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const node = target.getBoundingClientRect();
          const left = bounds.left + 12,
            right = bounds.right - 12;
          const top = bounds.top + 50,
            bottom = bounds.bottom - 70;
          const x =
            node.left < left
              ? left - node.left
              : node.right > right
                ? right - node.right
                : 0;
          const y =
            node.top < top
              ? top - node.top
              : node.bottom > bottom
                ? bottom - node.bottom
                : 0;
          if (x || y) panBy(x, y);
        }}
      >
        <h1 className="ab-map-title">
          {t(text("Lộ trình AI Builder", "AI Builder Roadmap"))}
        </h1>
        {!visible.length && (
          <div className="ab-empty canvas-controls">
            <h2>{t(text("Chưa có chặng phù hợp", "No matching stages"))}</h2>
            <p>
              {t(
                text(
                  "Thử từ khóa khác hoặc bỏ bộ lọc.",
                  "Try another keyword or clear the filters.",
                ),
              )}
            </p>
            <button onClick={clearFilters}>
              {t(text("Xóa bộ lọc", "Clear filters"))}
            </button>
          </div>
        )}
        <p id="ab-map-help" className="ab-sr">
          {t(
            text(
              "Kéo chuột hoặc dùng hai ngón để di chuyển, chụm ngón hoặc Ctrl/Command và cuộn để thu phóng. Khi sơ đồ được chọn, dùng mũi tên, dấu cộng hoặc trừ và 0 để đặt lại.",
              "Drag or use two fingers to pan; pinch or Ctrl/Command and scroll to zoom. With the map focused, use arrow keys, plus or minus, and 0 to reset.",
            ),
          )}
        </p>
        <div
          className="ab-map-world"
          style={{
            transform: `translate(${viewport.x}px,${viewport.y}px) scale(${viewport.scale})`,
          }}
        >
          {builderPhases.map(
            (phase, i) =>
              visible.some((s) => s.phase === i) && (
                <div
                  className="ab-map-phase"
                  key={i}
                  style={{ top: i === 0 ? 90 : builderStages[i * 2]!.y - 50 }}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {t(phase)}
                </div>
              ),
          )}
          <svg width="1060" height="1100" aria-hidden="true">
            {builderStages.flatMap((stage) =>
              stage.parents
                .filter(
                  (id) =>
                    visible.some((s) => s.id === stage.id) &&
                    visible.some((s) => s.id === id),
                )
                .map((id) => {
                  const parent = builderStages.find((s) => s.id === id)!;
                  const horizontal = parent.y === stage.y;
                  const fromX = horizontal ? parent.x + 180 : parent.x + 90,
                    fromY = horizontal ? parent.y + 35 : parent.y + 70;
                  const toX = horizontal ? stage.x : stage.x + 90,
                    toY = horizontal ? stage.y + 35 : stage.y;
                  return (
                    <path
                      key={`${id}-${stage.id}`}
                      d={
                        horizontal
                          ? `M${fromX} ${fromY} C${fromX + 60} ${fromY},${toX - 60} ${toY},${toX} ${toY}`
                          : `M${fromX} ${fromY} C${fromX} ${fromY + 55},${toX} ${toY - 55},${toX} ${toY}`
                      }
                    />
                  );
                }),
            )}
          </svg>
          {visible.map(renderStage)}
        </div>
        <div
          className="ab-map-controls canvas-controls"
          role="group"
          aria-label={t(text("Điều khiển sơ đồ", "Map controls"))}
        >
          <button
            onClick={() => zoom(1.2)}
            aria-label={t(text("Phóng to", "Zoom in"))}
          >
            +
          </button>
          <button
            onClick={() => zoom(1 / 1.2)}
            aria-label={t(text("Thu nhỏ", "Zoom out"))}
          >
            −
          </button>
          <button
            onClick={reset}
            aria-label={t(text("Đặt lại sơ đồ", "Reset graph"))}
          >
            ⛶
          </button>
          <output
            className="ab-sr"
            aria-label={t(text("Tỷ lệ sơ đồ", "Map scale"))}
          >
            {Math.round(viewport.scale * 100)}%
          </output>
        </div>
      </div>
    </div>
  );
}
