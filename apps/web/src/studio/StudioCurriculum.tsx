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
    pane: "lessons",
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
  const [issues, setIssues] = useState<string[]>([]);
  const [versions, setVersions] = useState(detail.versions);
  const [cursor, setCursor] = useState(detail.cursor);
  const [historical, setHistorical] = useState<CurriculumPublication>();
  const cmd = useCommand(),
    reads = useCommand();
  const serializedInput = useMemo(() => JSON.stringify(input), [input]);
  const baseline = useMemo(
    () => JSON.stringify(record?.input ?? bundledCurriculum),
    [record?.input],
  );
  const dirty = serializedInput !== baseline;
  useEffect(() => {
    if (dirty) window.dispatchEvent(new Event("studio:changed"));
  }, [dirty, input]);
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
      <header className="studio-panel studio-cms-toolbar">
        <div>
          <h2>{w("Biên soạn chương trình", "Curriculum publishing")}</h2>
          <p>
            {status} · {w("Phiên bản", "Revision")} {record?.revision ?? 0} ·{" "}
            {record?.liveRevision
              ? w(
                  `Đang phát hành: ${record.liveRevision}`,
                  `Live: ${record.liveRevision}`,
                )
              : w("Chưa có bản CMS được phát hành", "No CMS version published")}
          </p>
          <p className="studio-muted">
            {w(
              "14 chặng từ nội dung mới nhất. Lưu nháp không thay đổi trang học; xuất bản cần người duyệt độc lập.",
              "14 stages from the current curriculum. Draft saves do not change the learning page; publication requires independent review.",
            )}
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
            {preview
              ? w("Tiếp tục sửa", "Back to editing")
              : w("Xem trước", "Preview")}
          </button>
          <button type="button" onClick={exportDraft}>
            {w("Tải bản đang sửa", "Download working copy")}
          </button>
          <button
            type="button"
            disabled={cmd.busy || reads.busy}
            onClick={() => {
              if (!confirmLeave()) return;
              void reads.execute("getStudioCurriculum", {}, onLoaded);
            }}
          >
            {w("Tải bản trên server", "Reload server copy")}
          </button>
          {editable && (
            <button
              type="button"
              className="primary"
              disabled={cmd.busy}
              onClick={() => run("save")}
            >
              {w("Lưu bản nháp", "Save draft")}
            </button>
          )}
          {author && record?.status === "draft" && (
            <button
              type="button"
              disabled={cmd.busy || dirty}
              onClick={() => run("submit")}
            >
              {w("Gửi duyệt", "Submit for review")}
            </button>
          )}
          {!author &&
            access.roles.includes("reviewer") &&
            record?.status === "review" && (
              <button
                type="button"
                className="primary"
                disabled={cmd.busy}
                onClick={() => run("approve")}
              >
                {w("Duyệt bản này", "Approve version")}
              </button>
            )}
          {!author &&
            access.roles.includes("publisher") &&
            record?.status === "approved" &&
            record.liveRevision !== record.revision && (
              <button
                type="button"
                className="primary"
                disabled={cmd.busy || dirty}
                onClick={() => run("publish")}
              >
                {w("Xuất bản chương trình", "Publish curriculum")}
              </button>
            )}
        </div>
        {dirty && (
          <p role="status">
            {w(
              "Có thay đổi chưa lưu. Lưu trước khi gửi duyệt.",
              "You have unsaved edits. Save before submitting for review.",
            )}
          </p>
        )}
        {record?.reason && (
          <p role="status">
            {w("Cần sửa: ", "Changes requested: ")}
            {record.reason}
          </p>
        )}
        {!author &&
          access.roles.includes("reviewer") &&
          record?.status === "review" && (
            <div>
              <label className="studio-cms-field">
                {w("Lý do trả lại", "Reason for returning")}
                <textarea
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <button
                disabled={cmd.busy || !reason.trim()}
                onClick={() => run("return")}
              >
                {w("Trả về bản nháp", "Return to draft")}
              </button>
            </div>
          )}
        {cmd.messages}
        {reads.messages}
        {!!issues.length && (
          <div className="studio-alert" role="alert">
            <strong>
              {w(
                "Chưa lưu được. Kiểm tra các mục sau, gồm cả hai ngôn ngữ:",
                "Not saved. Check these fields in both languages:",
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
      {preview ? (
        <div className="studio-panel">
          <p>
            {w(
              "Xem trước bản đang sửa · chưa phát hành",
              "Working copy preview · unpublished",
            )}
          </p>
          <Suspense
            fallback={<p>{w("Đang mở bản xem trước…", "Opening preview…")}</p>}
          >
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
          <section className="studio-panel">
            <h3>
              {stage.n} · {stage.title[locale]}
            </h3>
            <label className="studio-cms-field">
              {w("Ngôn ngữ biên soạn", "Editing language")}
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
                ["overview", w("Thông tin", "Overview")],
                ["lessons", w("Bài học", "Lessons")],
                ["practice", w("Thực hành", "Practice")],
                ["workshops", "Workshops"],
                ["prompt", "Prompt"],
                ["checks", w("Tự kiểm tra", "Self-check")],
                ["sources", w("Nguồn", "Sources")],
              ]}
            />
            <fieldset
              disabled={!editable || cmd.busy}
              data-studio-dirty
              className="studio-cms-editor"
            >
              <legend className="sr-only">
                {w("Nội dung chương trình", "Curriculum content")}
              </legend>
              {pane === "overview" && (
                <CurriculumFields
                  locale={language}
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
              {pane === "workshops" && (
                <CurriculumFields
                  name="workshops"
                  locale={language}
                  value={stage.workshops}
                  onChange={(v) =>
                    updateStage({
                      ...stage,
                      workshops: v as typeof stage.workshops,
                    })
                  }
                />
              )}
              {pane === "prompt" && (
                <CurriculumFields
                  name="prompt"
                  locale={language}
                  value={stage.prompt}
                  onChange={(v) =>
                    updateStage({ ...stage, prompt: v as typeof stage.prompt })
                  }
                />
              )}
              {pane === "checks" && (
                <CurriculumFields
                  name="checks"
                  locale={language}
                  value={stage.checks}
                  onChange={(v) =>
                    updateStage({ ...stage, checks: v as typeof stage.checks })
                  }
                />
              )}
              {pane === "sources" && (
                <>
                  <CurriculumFields
                    name="sources"
                    locale={language}
                    value={stage.sources}
                    onChange={(v) =>
                      updateStage({ ...stage, sources: v as string[] })
                    }
                  />
                  <CurriculumFields
                    name="checkedAt"
                    locale={language}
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
          </section>
        </div>
      )}
      <details className="studio-panel">
        <summary>
          {w("Lịch sử xuất bản & khôi phục", "Publication history & restore")}
        </summary>
        <p>
          {w(
            "Khôi phục tạo bản nháp mới. Trang học chỉ thay đổi sau khi bản nháp được duyệt và xuất bản lại.",
            "Restore creates a new draft. Learners see it only after another review and publication.",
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
              {w("Xem bản này", "View version")}
            </button>
            {editable && (
              <button
                disabled={cmd.busy || dirty}
                onClick={() => run("restore", v.revision)}
              >
                {w("Khôi phục thành bản nháp", "Restore as draft")}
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
            {w("Xem thêm phiên bản", "More versions")}
          </button>
        )}
        {historical && (
          <>
            <h3>
              {w("Bản đã xuất bản", "Published version")} {historical.revision}
            </h3>
            <button onClick={() => setHistorical(undefined)}>
              {w("Đóng bản lịch sử", "Close history preview")}
            </button>
            <Suspense fallback={<p>{w("Đang tải…", "Loading…")}</p>}>
              <Preview curriculum={historical.input} preview />
            </Suspense>
          </>
        )}
      </details>
    </div>
  );
}
