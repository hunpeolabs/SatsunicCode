import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import { bundledCurriculum } from "../../../../content/original/ai-builder/cms";
import {
  curriculumInput,
  type CurriculumDetail,
  type CurriculumInput,
  type CurriculumPublication,
  type CurriculumCommand,
} from "../../../../packages/domain/src/studio-curriculum";
import type { StudioGrant } from "../../../../packages/domain/src/studio";
import { auth } from "../firebase";
import { call } from "./api";
import { useWords } from "./ui";
import {
  CurriculumFields,
  CurriculumValidation,
  curriculumIssueText,
} from "./components/CurriculumFields";
import {
  ResourceState,
  Tabs,
  useCommand,
  useResource,
  commandId,
  confirmLeave,
} from "./components/Management";
const Preview = lazy(() =>
  import("../features/AiBuilderRoadmap").then((m) => ({
    default: m.BuilderCurriculumView,
  })),
);
export default function StudioCurriculum({ access }: { access: StudioGrant }) {
  const resource = useResource<CurriculumDetail>("getStudioCurriculum", {});
  const [loaded, setLoaded] = useState<CurriculumDetail>();
  const [generation, setGeneration] = useState(0);
  const acceptLoaded = (value: CurriculumDetail) => {
    setLoaded(value);
    setGeneration((n) => n + 1);
  };
  const detail = loaded ?? resource.value;
  const { w, locale } = useWords();
  const [view, setView] = useState({
    selected: "foundations",
    pane: "overview",
    language: locale,
  });
  return (
    <section aria-label={w("Chương trình AI Builder", "AI Builder curriculum")}>
      <ResourceState
        error={resource.error}
        loading={!detail}
        refreshing={resource.refreshing}
        reload={resource.reload}
      />
      {detail && (
        <CurriculumEditor
          key={`${detail.record?.revision ?? 0}:${generation}`}
          detail={detail}
          access={access}
          onLoaded={acceptLoaded}
          view={view}
          setView={setView}
        />
      )}
    </section>
  );
}
type EditorView = { selected: string; pane: string; language: "vi" | "en" };
function CurriculumEditor({
  detail,
  access,
  onLoaded,
  view,
  setView,
}: {
  detail: CurriculumDetail;
  access: StudioGrant;
  onLoaded: (d: CurriculumDetail) => void;
  view: EditorView;
  setView: (v: EditorView) => void;
}) {
  const { w, locale } = useWords();
  const record = detail.record;
  const [input, setInput] = useState<CurriculumInput>(() =>
    structuredClone(record?.input ?? bundledCurriculum),
  );
  const { selected, pane, language } = view;
  const setSelected = (selected: string) => setView({ ...view, selected });
  const setPane = (pane: string) => setView({ ...view, pane });
  const setLanguage = (language: "vi" | "en") => setView({ ...view, language });
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState(false);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [focusPath, setFocusPath] = useState("");
  const [focusAttempt, setFocusAttempt] = useState(0);
  useEffect(() => {
    if (!focusPath) return;
    const target = document.getElementById(`curriculum-${focusPath}`);
    if (!target) return;
    let parent = target.parentElement;
    while (parent) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
      parent = parent.parentElement;
    }
    target.focus();
  }, [focusPath, focusAttempt, view]);
  const [issues, setIssues] = useState<string[]>([]);
  const [versions, setVersions] = useState(detail.versions);
  const [cursor, setCursor] = useState(detail.cursor);
  const [historical, setHistorical] = useState<CurriculumPublication>();
  const cmd = useCommand(),
    reads = useCommand(),
    reloads = useCommand();
  const busy = cmd.busy || reloads.busy;
  const serializedInput = useMemo(() => JSON.stringify(input), [input]);
  const baseline = useMemo(
    () => JSON.stringify(record?.input ?? bundledCurriculum),
    [record?.input],
  );
  const dirty = serializedInput !== baseline || !!reason.trim();
  useEffect(() => {
    if (dirty) window.dispatchEvent(new Event("studio:changed"));
  }, [dirty, input, reason]);
  const editable =
    access.roles.includes("editor") && record?.status !== "review";
  const author = record?.authorUid === auth.currentUser?.uid;
  const stage = input.stages.find((s) => s.id === selected)!;
  const status =
    record?.status === "review"
      ? w("Chờ duyệt", "In review")
      : record?.status === "approved"
        ? w("Đã duyệt", "Approved")
        : w("Bản nháp", "Draft");
  const refresh = async () =>
    onLoaded(await call<CurriculumDetail>("getStudioCurriculum", {}));
  function validate() {
    const parsed = curriculumInput.safeParse(input);
    setIssues(
      parsed.success
        ? []
        : parsed.error.issues.map((e) =>
            curriculumIssueText(e, locale === "en"),
          ),
    );
    if (!parsed.success) {
      setFieldErrors(
        Object.fromEntries(
          parsed.error.issues.map((e) => [
            e.path.join("."),
            curriculumIssueText(e, locale === "en"),
          ]),
        ),
      );
      const path = parsed.error.issues[0]!.path;
      const index =
        path[0] === "stages" && typeof path[1] === "number"
          ? path[1]
          : undefined;
      const key = path[2];
      const nextPane =
        index === undefined || key === "sources"
          ? "sources"
          : key === "pilot"
            ? path[3] === "lessons"
              ? "lessons"
              : "practice"
            : key === "workshops" || key === "checks"
              ? "practice"
              : key === "prompt"
                ? "lessons"
                : "overview";
      setView({
        selected: index === undefined ? selected : input.stages[index]!.id,
        pane: nextPane,
        language: path.includes("vi")
          ? "vi"
          : path.includes("en")
            ? "en"
            : language,
      });
      setPreview(false);
      setFocusPath(path.join("."));
      setFocusAttempt((n) => n + 1);
    } else setFieldErrors({});
    return parsed.success;
  }
  function run(action: CurriculumCommand["action"], restoreRevision?: number) {
    if (action === "save" && !validate()) return;
    setIssues([]);
    void cmd.execute(
      "changeStudioCurriculum",
      {
        requestId: commandId(),
        expectedRevision: record?.revision ?? 0,
        action,
        ...(action === "save" ? { input } : {}),
        ...(action === "return" ? { reason } : {}),
        ...(restoreRevision ? { restoreRevision } : {}),
      },
      refresh,
    );
  }
  function exportDraft() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(input, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-builder-draft.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const updateStage = (next: typeof stage) =>
    setInput((previous) => ({
      ...previous,
      stages: previous.stages.map((s) => (s.id === stage.id ? next : s)),
    }));
  const filtered = input.stages.filter((s) =>
    `${s.n} ${s.title.vi} ${s.title.en}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <div className="studio-curriculum">
      <header className="studio-cms-toolbar">
        <div>
          <h2>{w("Chương trình học", "Curriculum")}</h2>
          <p>
            {status} · {w("Phiên bản", "Revision")} {record?.revision ?? 0} ·{" "}
            {record?.liveRevision
              ? w(
                  `Đang phát hành: ${record.liveRevision}`,
                  `Live: ${record.liveRevision}`,
                )
              : w("Chưa có bản CMS được phát hành", "No CMS version published")}
          </p>
        </div>
        <div className="studio-actions">
          <button
            type="button"
            onClick={() => {
              if (preview || validate()) {
                setHistorical(undefined);
                setPreview((v) => !v);
              }
            }}
          >
            {preview ? w("Sửa tiếp", "Edit") : w("Xem trước", "Preview")}
          </button>
          {editable && (
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => run("save")}
            >
              {w("Lưu nháp", "Save draft")}
            </button>
          )}
        </div>
        {dirty && (
          <p role="status">{w("Chưa lưu thay đổi.", "Unsaved changes.")}</p>
        )}
        {record?.reason && (
          <p role="status">
            {w("Cần sửa: ", "Changes requested: ")}
            {record.reason}
          </p>
        )}
        {cmd.messages}
        {reads.messages}
        {reloads.messages}
        {!!issues.length && (
          <div className="studio-alert" role="alert">
            <strong>
              {w(
                "Kiểm tra các mục sau ở cả hai ngôn ngữ:",
                "Check these fields in both languages:",
              )}
            </strong>
            <ul>
              {issues.slice(0, 20).map((issue, i) => (
                <li key={i}>{issue}</li>
              ))}
            </ul>
          </div>
        )}
      </header>
      <div className="studio-editor-layout">
        <div className="studio-editor-main">
          {preview ? (
            <div className="studio-panel">
              <p>{w("Xem trước bản nháp", "Draft preview")}</p>
              <Suspense fallback={<p>{w("Đang mở…", "Opening…")}</p>}>
                <Preview curriculum={input} preview />
              </Suspense>
            </div>
          ) : (
            <div className="studio-cms-layout">
              <aside className="studio-panel">
                <label className="studio-cms-field">
                  {w("Tìm chặng", "Find stage")}
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <nav aria-label={w("Chặng học", "Learning stages")}>
                  {filtered.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      aria-current={selected === s.id ? "true" : undefined}
                      onClick={() => setSelected(s.id)}
                    >
                      {s.n} · {s.title[locale]}
                    </button>
                  ))}
                </nav>
                {!filtered.length && (
                  <p>
                    {w(
                      "Không có chặng phù hợp. Thử từ khóa khác.",
                      "No matching stage. Try another keyword.",
                    )}
                  </p>
                )}
              </aside>
              <section className="studio-cms-content">
                <h3>
                  {stage.n} · {stage.title[locale]}
                </h3>
                <label className="studio-cms-field">
                  {w("Ngôn ngữ", "Language")}
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as "vi" | "en")}
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                  </select>
                </label>
                <Tabs
                  value={pane}
                  onChange={setPane}
                  tabs={[
                    ["overview", w("Tổng quan", "Overview")],
                    ["lessons", w("Nội dung", "Content")],
                    ["practice", w("Thực hành", "Practice")],
                    ["sources", w("Nguồn", "Sources")],
                  ]}
                />
                <CurriculumValidation.Provider value={fieldErrors}>
                  <fieldset
                    disabled={!editable || busy}
                    data-studio-dirty
                    className="studio-cms-editor"
                  >
                    <legend className="sr-only">
                      {w("Nội dung chương trình", "Curriculum content")}
                    </legend>
                    {pane === "overview" && (
                      <CurriculumFields
                        locale={language}
                        path={`stages.${input.stages.indexOf(stage)}`}
                        value={{
                          title: stage.title,
                          outcome: stage.outcome,
                          lessons: stage.lessons,
                          lab: stage.lab,
                        }}
                        onChange={(v) =>
                          updateStage({
                            ...stage,
                            ...(v as Pick<
                              typeof stage,
                              "title" | "outcome" | "lessons" | "lab"
                            >),
                          })
                        }
                      />
                    )}
                    {pane === "lessons" && (
                      <CurriculumFields
                        name="lessons"
                        locale={language}
                        path={`stages.${input.stages.indexOf(stage)}.pilot.lessons`}
                        value={stage.pilot.lessons}
                        onChange={(v) =>
                          updateStage({
                            ...stage,
                            pilot: {
                              ...stage.pilot,
                              lessons: v as typeof stage.pilot.lessons,
                            },
                          })
                        }
                      />
                    )}
                    {pane === "practice" && (
                      <CurriculumFields
                        locale={language}
                        path={`stages.${input.stages.indexOf(stage)}.pilot.lab`}
                        value={stage.pilot.lab}
                        onChange={(v) =>
                          updateStage({
                            ...stage,
                            pilot: {
                              ...stage.pilot,
                              lab: v as typeof stage.pilot.lab,
                            },
                          })
                        }
                      />
                    )}
                    {pane === "practice" && (
                      <details className="studio-form-section">
                        <summary>{w("Bài tập", "Exercises")}</summary>
                        <CurriculumFields
                          name="workshops"
                          locale={language}
                          path={`stages.${input.stages.indexOf(stage)}.workshops`}
                          value={stage.workshops}
                          onChange={(v) =>
                            updateStage({
                              ...stage,
                              workshops: v as typeof stage.workshops,
                            })
                          }
                        />
                      </details>
                    )}
                    {pane === "lessons" && (
                      <details className="studio-form-section">
                        <summary>{w("Prompt", "Prompt")}</summary>
                        <CurriculumFields
                          name="prompt"
                          locale={language}
                          path={`stages.${input.stages.indexOf(stage)}.prompt`}
                          value={stage.prompt}
                          onChange={(v) =>
                            updateStage({
                              ...stage,
                              prompt: v as typeof stage.prompt,
                            })
                          }
                        />
                      </details>
                    )}
                    {pane === "practice" && (
                      <details className="studio-form-section">
                        <summary>{w("Tự kiểm tra", "Self-check")}</summary>
                        <CurriculumFields
                          name="checks"
                          locale={language}
                          path={`stages.${input.stages.indexOf(stage)}.checks`}
                          value={stage.checks}
                          onChange={(v) =>
                            updateStage({
                              ...stage,
                              checks: v as typeof stage.checks,
                            })
                          }
                        />
                      </details>
                    )}
                    {pane === "sources" && (
                      <>
                        <CurriculumFields
                          name="sources"
                          locale={language}
                          path={`stages.${input.stages.indexOf(stage)}.sources`}
                          value={stage.sources}
                          onChange={(v) =>
                            updateStage({ ...stage, sources: v as string[] })
                          }
                        />
                        <CurriculumFields
                          name="checkedAt"
                          locale={language}
                          path="checkedAt"
                          value={input.checkedAt}
                          onChange={(v) =>
                            setInput({ ...input, checkedAt: v as string })
                          }
                        />
                        {Object.entries(input.sources).map(([id, source]) => (
                          <details key={id}>
                            <summary>
                              {id} · {source.title}
                            </summary>
                            <CurriculumFields
                              locale={language}
                              path={`sources.${id}`}
                              value={source}
                              onChange={(v) =>
                                setInput({
                                  ...input,
                                  sources: {
                                    ...input.sources,
                                    [id]: v as typeof source,
                                  },
                                })
                              }
                            />
                          </details>
                        ))}
                      </>
                    )}
                  </fieldset>
                </CurriculumValidation.Provider>
              </section>
            </div>
          )}
          {historical && (
            <>
              <h3>
                {w("Bản đã xuất bản", "Published version")}{" "}
                {historical.revision}
              </h3>
              <button onClick={() => setHistorical(undefined)}>
                {w("Đóng xem trước", "Close preview")}
              </button>
              <Suspense fallback={<p>{w("Đang tải…", "Loading…")}</p>}>
                <Preview curriculum={historical.input} preview />
              </Suspense>
            </>
          )}
        </div>
        <aside
          className="studio-panel studio-context"
          aria-label={w("Xuất bản", "Publication")}
        >
          <h2>{w("Xuất bản", "Publication")}</h2>
          <dl className="studio-context-data">
            <dt>{w("Trạng thái", "Status")}</dt>
            <dd>{status}</dd>
            <dt>{w("Bản đang hiển thị", "Live version")}</dt>
            <dd>{record?.liveRevision ?? w("Chưa có", "None")}</dd>
          </dl>
          <p className="studio-muted">
            {w(
              "Lưu nháp không thay đổi trang học.",
              "Saving a draft does not change the learning page.",
            )}
          </p>
          <div className="studio-actions">
            {" "}
            {author && record?.status === "draft" && (
              <button
                type="button"
                disabled={busy || dirty}
                onClick={() => run("submit")}
              >
                {w("Gửi duyệt", "Request review")}
              </button>
            )}
            {!author &&
              access.roles.includes("reviewer") &&
              record?.status === "review" && (
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() => run("approve")}
                >
                  {w("Duyệt", "Approve")}
                </button>
              )}
            {!author &&
              access.roles.includes("publisher") &&
              record?.status === "approved" &&
              record.liveRevision !== record.revision && (
                <button
                  type="button"
                  className="primary"
                  disabled={busy || dirty}
                  onClick={() => run("publish")}
                >
                  {w("Xuất bản", "Publish")}
                </button>
              )}
          </div>{" "}
          {!author &&
            access.roles.includes("reviewer") &&
            record?.status === "review" && (
              <div>
                <label className="studio-cms-field">
                  {w("Lý do cần sửa", "Reason for changes")}
                  <textarea
                    maxLength={1000}
                    disabled={busy}
                    data-studio-dirty
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                <button
                  disabled={busy || !reason.trim()}
                  onClick={() => run("return")}
                >
                  {w("Yêu cầu sửa", "Request changes")}
                </button>
              </div>
            )}
          <details>
            <summary>{w("Tùy chọn", "Options")}</summary>
            <div className="studio-actions">
              {" "}
              <button type="button" onClick={exportDraft}>
                {w("Tải bản nháp", "Download draft")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!confirmLeave()) return;
                  void reloads.execute("getStudioCurriculum", {}, onLoaded);
                }}
              >
                {w("Mở bản đã lưu", "Reload saved draft")}
              </button>
            </div>
          </details>
          <details className="studio-panel">
            <summary>{w("Lịch sử xuất bản", "Publication history")}</summary>
            <p>
              {w(
                "Khôi phục tạo bản nháp mới; bản công khai chưa thay đổi.",
                "Restore creates a draft. The published version stays unchanged.",
              )}
            </p>
            {!versions.length && (
              <p>{w("Chưa có bản xuất bản.", "No published versions yet.")}</p>
            )}
            {versions.map((v) => (
              <div className="studio-actions" key={v.revision}>
                <span>
                  {w("Phiên bản", "Revision")} {v.revision} ·{" "}
                  {new Date(v.publishedAtMs).toLocaleString(locale)}
                </span>
                <button
                  disabled={reads.busy}
                  onClick={() =>
                    void reads.execute<{ publication: CurriculumPublication }>(
                      "getStudioCurriculum",
                      { revision: v.revision },
                      (result) => {
                        setPreview(false);
                        setHistorical(result.publication);
                      },
                    )
                  }
                >
                  {w("Xem", "View")}
                </button>
                {editable && (
                  <button
                    disabled={busy || dirty}
                    onClick={() => run("restore", v.revision)}
                  >
                    {w("Khôi phục bản nháp", "Restore draft")}
                  </button>
                )}
              </div>
            ))}
            {cursor && (
              <button
                disabled={reads.busy}
                onClick={() =>
                  void reads.execute<CurriculumDetail>(
                    "getStudioCurriculum",
                    { beforeRevision: cursor },
                    (result) => {
                      setVersions((prev) => [...prev, ...result.versions]);
                      setCursor(result.cursor);
                    },
                  )
                }
              >
                {w("Xem thêm", "More")}
              </button>
            )}
          </details>
        </aside>
      </div>
    </div>
  );
}
