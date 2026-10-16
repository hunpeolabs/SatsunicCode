import SourceLine from "./workspace/visualizer/SourceLine";
import VisualizerDock from "./workspace/visualizer/VisualizerDock";
import { authoredSelection } from "./workspace/visualizer/workspace-adapter";
import { LoadingState } from "../components/LoadingRegion";
import ComingSoon from "../components/ComingSoon";
import PracticeStatusControl from "./learner/PracticeStatusControl";
import { useLearningActivity } from "../hooks/useLearningActivity";
import { useActionNotice } from "../hooks/useToastNotice";
import WorkspaceIcon from "./workspace/WorkspaceIcon";
import GoogleAction from "../components/GoogleAction";
import AccountMenu from "../components/AccountMenu";
import BookmarkButton from "../components/BookmarkButton";
import { useState, Suspense, useEffect } from "react";
import { NavigationLink as Link } from "../components/NavigationLink";
import { type DsaProblem } from "../../../../packages/domain/src/dsa-catalog";
import { duplicateCheck } from "../../../../content/original/duplicate-check";
import { useLanguage, text } from "../i18n";
import { useSession, useAccountControls } from "../session";
import {
  draftKey,
  prefersTextarea,
  storeEditorPreference,
} from "./workspace/drafts";
import { useLocalDraft } from "./workspace/useLocalDraft";
import SubmissionHistory from "./workspace/SubmissionHistory";
import GuestDraftRecovery from "./workspace/GuestDraftRecovery";
import CloudDraftControls from "./workspace/CloudDraftControls";
import Editor from "./workspace/RecoverableCodeEditor";
export default function ReferenceProblem({ problem }: { problem: DsaProblem }) {
  useLearningActivity(`/practice/${problem.slug}`);
  const user = useSession();
  const [language, setLanguage] = useState("python");
  const [mobileView, setMobileView] = useState("question");
  return (
    <ReferenceWorkspace
      key={`${user?.uid ?? "guest"}:${problem.slug}:${language}`}
      problem={problem}
      language={language}
      setLanguage={setLanguage}
      mobileView={mobileView}
      setMobileView={setMobileView}
      owner={user?.uid ?? "guest"}
    />
  );
}
function ReferenceWorkspace({
  problem,
  language,
  setLanguage,
  mobileView,
  setMobileView,
  owner,
}: {
  problem: DsaProblem;
  language: string;
  setLanguage: (language: string) => void;
  mobileView: string;
  setMobileView: (view: string) => void;
  owner: string;
}) {
  const { t, locale } = useLanguage();
  const { status, transient, setStatus } = useActionNotice();
  const { ready } = useAccountControls();
  const user = useSession();
  const userAuthenticated = !!user && !user.isAnonymous;
  const authored = problem.slug === "contains-duplicate";
  const draft = useLocalDraft(
    draftKey(owner, `${problem.slug}-v1`, language),
    authored ? (duplicateCheck.starters[language] ?? "") : "",
  );
  const source = draft.source,
    setSource = draft.edit;
  const [tab, setTab] = useState("question"),
    [consoleOpen, setConsole] = useState(false),
    [wide, setWide] = useState(false);
  const [hint, setHint] = useState(0),
    [caseIndex, setCaseIndex] = useState(0),
    [custom, setCustom] = useState("[]"),
    [split, setSplit] = useState(45);
  const [plain, setPlain] = useState(prefersTextarea);
  let visualInput: unknown = duplicateCheck.examples[caseIndex]?.input;
  if (caseIndex === -1) {
    try {
      visualInput = JSON.parse(custom);
    } catch {
      visualInput = null;
    }
  }
  const visualSelection = authoredSelection(
    visualInput ?? null,
    problem.slug,
    authored &&
      Array.isArray(visualInput) &&
      visualInput.length <= 100000 &&
      visualInput.every(
        (v) => Number.isInteger(v) && v >= -2147483648 && v <= 2147483647,
      ),
  );
  useEffect(() => {
    setStatus("");
  }, [locale]);
  // Reference problems have no verified execution adapter. The published
  // workspace owns the runnable path; a capability probe alone cannot enable it.
  const executionUnavailable = t(
    text(
      "Bài này chưa hỗ trợ chạy hoặc nộp mã.",
      "Running and submitting code is not available for this problem yet.",
    ),
  );
  return (
    <section
      className={`reference-workspace ${wide ? "expanded" : ""}`}
      data-mobile-view={mobileView}
    >
      <GuestDraftRecovery
        revision={`${problem.slug}-v1`}
        language={language}
        restore={draft.replace}
      />
      <header className="workspace-topbar">
        <Link to="/roadmaps/dsa">
          <WorkspaceIcon name="back" />
          DSA
        </Link>
        <strong>{problem.title}</strong>
        <BookmarkButton slug={problem.slug} workspace />

        {ready &&
          (userAuthenticated ? (
            <AccountMenu />
          ) : (
            <GoogleAction>
              <span className="workspace-signin-full">
                {t(text("Đăng nhập bằng Google", "Sign in with Google"))}
              </span>
              <span className="workspace-signin-short" aria-hidden="true">
                {t(text("Đăng nhập", "Sign in"))}
              </span>
            </GoogleAction>
          ))}
      </header>
      <nav
        className="workspace-mobile-views"
        aria-label={t(text("Khung làm bài", "Workspace view"))}
      >
        <button
          aria-controls="workspace-question"
          aria-pressed={mobileView === "question"}
          onClick={() => setMobileView("question")}
        >
          {t(text("Đề bài", "Question"))}
        </button>
        <button
          aria-controls="workspace-editor"
          aria-pressed={mobileView === "code"}
          onClick={() => setMobileView("code")}
        >
          {t(text("Viết mã", "Code"))}
        </button>
      </nav>
      <div
        className="reference-split"
        style={{ gridTemplateColumns: `${split}% minmax(0, 1fr)` }}
      >
        <article className="reference-question" id="workspace-question">
          <PracticeStatusControl slug={problem.slug} title={problem.title} />
          <div
            className="workspace-tabs"
            role="tablist"
            aria-label={t(text("Nội dung bài", "Problem content"))}
          >
            {["question", "solution", "submissions"].map((x, i) => (
              <button
                key={x}
                role="tab"
                id={`workspace-tab-${x}`}
                tabIndex={tab === x ? 0 : -1}
                onKeyDown={(e) => {
                  const tabs = ["question", "solution", "submissions"];
                  const index = tabs.indexOf(x);
                  const next =
                    e.key === "ArrowRight"
                      ? (index + 1) % 3
                      : e.key === "ArrowLeft"
                        ? (index + 2) % 3
                        : e.key === "Home"
                          ? 0
                          : e.key === "End"
                            ? 2
                            : -1;
                  if (next >= 0) {
                    e.preventDefault();
                    setTab(tabs[next]!);
                    document
                      .getElementById(`workspace-tab-${tabs[next]}`)
                      ?.focus();
                  }
                }}
                aria-selected={tab === x}
                aria-controls="reference-panel"
                onClick={() => setTab(x)}
              >
                {t(
                  text(
                    ["Đề bài", "Lời giải", "Bài nộp", "Thảo luận"][i]!,
                    ["Question", "Solution", "Submissions", "Discuss"][i]!,
                  ),
                )}
              </button>
            ))}
            <span
              className="difficulty workspace-difficulty"
              data-difficulty={problem.difficulty}
            >
              {t(
                text(
                  problem.difficulty === "Easy"
                    ? "Dễ"
                    : problem.difficulty === "Medium"
                      ? "Trung bình"
                      : "Khó",
                  problem.difficulty,
                ),
              )}
            </span>
          </div>
          <div
            className="reference-body"
            id="reference-panel"
            role="tabpanel"
            aria-labelledby={`workspace-tab-${tab}`}
            tabIndex={0}
          >
            <h1>{authored ? t(duplicateCheck.title) : problem.title}</h1>

            {!authored && (
              <p>
                {t(
                  text(
                    "Danh mục tham chiếu NeetCode, chưa phải bài Feedcode đã xuất bản.",
                    "NeetCode reference entry, not a published Feedcode assignment.",
                  ),
                )}
              </p>
            )}
            {tab === "question" && authored ? (
              <>
                <p className="notice">
                  {t(
                    text(
                      "Đề Feedcode tự biên soạn · Đang phát triển",
                      "Authored by Feedcode · Work in progress",
                    ),
                  )}
                </p>
                <p>{t(duplicateCheck.statement)}</p>
                <h2>{t(text("Ví dụ", "Examples"))}</h2>
                {duplicateCheck.examples.map((e, i) => (
                  <pre key={i}>
                    {t(text("Đầu vào", "Input"))}: {JSON.stringify(e.input)}
                    {"\n\n"}
                    {t(text("Đầu ra", "Output"))}: {String(e.output)}
                  </pre>
                ))}
                <h2>{t(text("Giới hạn", "Constraints"))}</h2>
                <p>{t(duplicateCheck.constraints)}</p>
                {duplicateCheck.hints.slice(0, hint).map((value, i) => (
                  <p key={i}>{value[locale]}</p>
                ))}
              </>
            ) : tab === "question" ? (
              <>
                <p>
                  {t(
                    text(
                      "Tên bài được đối chiếu từ metadata MIT. Đề, ví dụ, giới hạn và bộ kiểm thử cần được biên soạn hoặc cấp phép trước khi luyện và chấm trên Feedcode.",
                      "Title is referenced from MIT metadata. Statements, examples, constraints and test suites must be authored or licensed before Feedcode practice and grading.",
                    ),
                  )}
                </p>
                <a
                  className="button"
                  href={problem.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t(text("Đọc đề tại nguồn", "Read the source problem"))} ↗
                </a>
              </>
            ) : tab === "submissions" && authored ? (
              <SubmissionHistory problemRevision="duplicate-check-v1" />
            ) : tab === "solution" && authored ? (
              <>
                <h2>
                  {t(
                    text(
                      "Cách tiếp cận · bản thử nghiệm",
                      "Approach · content preview",
                    ),
                  )}
                </h2>
                <p>
                  {t(
                    text(
                      "Duyệt các mã một lần, lưu mã đã thấy trong tập hợp. Nếu mã đã có trong tập hợp, trả về true; nếu duyệt hết mà không gặp mã lặp, trả về false.",
                      "Scan the codes once, storing previously seen values in a set. Return true when a value is already in the set; return false if the scan completes without a repeat.",
                    ),
                  )}
                </p>
                <p>
                  {t(
                    text(
                      "Thời gian kỳ vọng O(n), bộ nhớ O(n). Giữ nguyên mảng đầu vào.",
                      "Expected O(n) time and O(n) space. Preserve the input array.",
                    ),
                  )}
                </p>
              </>
            ) : (
              <ComingSoon variant="panel" />
            )}
          </div>
        </article>
        <div
          className="workspace-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label={t(text("Chia hai khung", "Resize panes"))}
          aria-valuemin={30}
          aria-valuemax={65}
          aria-valuenow={split}
          tabIndex={0}
          style={{ left: `calc(${split}% - 6px)` }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              setSplit((value) =>
                Math.min(
                  65,
                  Math.max(30, value + (e.key === "ArrowLeft" ? -1 : 1)),
                ),
              );
            }
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const bounds =
              e.currentTarget.parentElement!.getBoundingClientRect();
            setSplit(
              Math.min(
                65,
                Math.max(
                  30,
                  Math.round(((e.clientX - bounds.left) / bounds.width) * 100),
                ),
              ),
            );
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId);
          }}
        />
        <section className="reference-editor" id="workspace-editor">
          <div className="editor-toolbar">
            <label className="sr-only" htmlFor="reference-language">
              {t(text("Ngôn ngữ lập trình", "Programming language"))}
            </label>
            <select
              id="reference-language"
              value={language}
              onChange={(e) => {
                draft.persist();
                setLanguage(e.target.value);
              }}
            >
              {["python", "javascript", "typescript", "java"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <span className="workspace-save-state">
              {t(
                text(
                  draft.state === "saved"
                    ? "Lưu trên thiết bị này"
                    : draft.state === "conflict"
                      ? "Xung đột bản nháp"
                      : draft.state === "error" || draft.state === "limit"
                        ? "Chưa lưu được bản nháp"
                        : "Đang chờ lưu…",
                  draft.state === "saved"
                    ? "Stored on this device"
                    : draft.state === "conflict"
                      ? "Draft conflict"
                      : draft.state === "error" || draft.state === "limit"
                        ? "Draft could not be saved"
                        : "Waiting to save…",
                ),
              )}
            </span>
            <div className="workspace-editor-actions">
              <button
                className="workspace-icon-control"
                aria-label={t(text("Gợi ý", "Hint"))}
                title={t(text("Gợi ý", "Hint"))}
                data-tooltip={t(text("Gợi ý", "Hint"))}
                disabled={!authored || hint >= duplicateCheck.hints.length}
                onClick={() => {
                  setTab("question");
                  setMobileView("question");
                  setHint((value) =>
                    Math.min(value + 1, duplicateCheck.hints.length),
                  );
                }}
              >
                <WorkspaceIcon name="hint" />
                <span className="sr-only">{t(text("Gợi ý", "Hint"))}</span>
              </button>
              <button
                className="workspace-icon-control"
                aria-label={t(text("Đặt lại mã", "Reset code"))}
                title={t(text("Đặt lại mã", "Reset code"))}
                data-tooltip={t(text("Đặt lại mã", "Reset code"))}
                onClick={() => draft.reset()}
              >
                <WorkspaceIcon name="reset" />
                <span className="sr-only">
                  {t(text("Đặt lại mã", "Reset code"))}
                </span>
              </button>
              <button
                className="workspace-icon-control"
                aria-label={t(text("Khôi phục mã", "Undo reset"))}
                title={t(text("Khôi phục mã", "Undo reset"))}
                data-tooltip={t(text("Khôi phục mã", "Undo reset"))}
                disabled={!draft.canUndo}
                onClick={() => draft.undo()}
              >
                <WorkspaceIcon name="undo" />
                <span className="sr-only">
                  {t(text("Khôi phục mã", "Undo reset"))}
                </span>
              </button>
              <button
                className="workspace-icon-control"
                aria-label={t(
                  text(
                    plain ? "Mở editor" : "Ô nhập mã",
                    plain ? "Open editor" : "Code textarea",
                  ),
                )}
                title={t(
                  text(
                    plain ? "Mở editor" : "Ô nhập mã",
                    plain ? "Open editor" : "Code textarea",
                  ),
                )}
                data-tooltip={t(
                  text(
                    plain ? "Mở editor" : "Ô nhập mã",
                    plain ? "Open editor" : "Code textarea",
                  ),
                )}
                onClick={() => {
                  storeEditorPreference(!plain);
                  setPlain(!plain);
                }}
              >
                <WorkspaceIcon name="code" />
                <span className="sr-only">
                  {" "}
                  {t(
                    text(
                      plain ? "Mở editor" : "Ô nhập mã",
                      plain ? "Open editor" : "Code textarea",
                    ),
                  )}
                </span>
              </button>
              {authored && (
                <CloudDraftControls
                  compact
                  revision="duplicate-check-v1"
                  language={language}
                  source={source}
                  restore={draft.replace}
                />
              )}
              <button
                className="workspace-icon-control"
                data-tooltip={t(
                  text(
                    wide ? "Thu gọn workspace" : "Mở rộng workspace",
                    wide ? "Restore workspace" : "Expand workspace",
                  ),
                )}
                aria-pressed={wide}
                aria-label={t(
                  text(
                    wide ? "Thu gọn workspace" : "Mở rộng workspace",
                    wide ? "Restore workspace" : "Expand workspace",
                  ),
                )}
                title={t(
                  text(
                    wide ? "Thu gọn workspace" : "Mở rộng workspace",
                    wide ? "Restore workspace" : "Expand workspace",
                  ),
                )}
                onClick={() => setWide(!wide)}
              >
                <WorkspaceIcon name={wide ? "restore" : "expand"} />
              </button>
            </div>
          </div>
          <VisualizerDock
            source={source}
            language={language}
            selection={visualSelection}
            cases={
              authored ? (
                <label>
                  {t(text("Test case", "Test case"))}
                  <select
                    aria-label="Visualizer test case"
                    value={caseIndex}
                    onChange={(e) => setCaseIndex(Number(e.target.value))}
                  >
                    {duplicateCheck.examples.map((_, i) => (
                      <option key={i} value={i}>
                        Case {i + 1}
                      </option>
                    ))}
                    <option value={-1}>
                      {t(
                        text(
                          "Tự nhập trong console",
                          "Custom input in console",
                        ),
                      )}
                    </option>
                  </select>
                </label>
              ) : undefined
            }
            renderEditor={(highlight) => (
              <>
                <div className="reference-code">
                  {plain && <SourceLine channel={highlight} />}
                  {plain && (
                    <div className="workspace-plain-help">
                      <span>{t(text("Mã thuần", "Plain text"))}</span>
                      <button
                        type="button"
                        onClick={() => {
                          storeEditorPreference(false);
                          setPlain(false);
                        }}
                      >
                        {t(text("Bật màu cú pháp", "Enable syntax colors"))}
                      </button>
                    </div>
                  )}
                  {plain ? (
                    <textarea
                      className="code-input"
                      aria-label={t(text("Mã của bạn", "Your source code"))}
                      spellCheck={false}
                      autoCapitalize="off"
                      autoCorrect="off"
                      wrap="off"
                      maxLength={100000}
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                    />
                  ) : (
                    <Suspense
                      fallback={
                        <LoadingState
                          label={t(
                            text(
                              "Đang tải trình soạn thảo…",
                              "Loading editor…",
                            ),
                          )}
                        />
                      }
                    >
                      <Editor
                        workspace
                        traceChannel={highlight}
                        height="100%"
                        path={`${owner}/${problem.slug}/${language}`}
                        value={source}
                        language={language}
                        onChange={(v) => setSource(v ?? "")}
                        readOnly={false}
                      />
                    </Suspense>
                  )}
                </div>
              </>
            )}
          />
          {draft.state === "limit" && (
            <p role="alert">
              {t(
                text(
                  "Đã đầy bộ nhớ khôi phục của trang. Mã mới chưa được nhận. Sao chép các bản nháp trước khi tải lại trang.",
                  "Page recovery memory is full. The new edit was not applied. Copy your drafts before reloading.",
                ),
              )}
            </p>
          )}
          {(draft.state === "error" ||
            draft.state === "limit" ||
            draft.state === "conflict") && (
            <div className="workspace-draft-alert" role="status">
              <p>
                {t(
                  text(
                    "Mã hiện tại vẫn được giữ trong editor. Sao chép trước khi đọc bản mới; có thể khôi phục mã sau khi đọc.",
                    "Your code remains in the editor. Copy it before loading the latest draft; you can restore it afterward.",
                  ),
                )}
              </p>
              <button onClick={draft.reload}>
                {t(text("Đọc bản nháp mới", "Load latest draft"))}
              </button>
            </div>
          )}
          <div className="workspace-console">
            <button
              aria-expanded={consoleOpen}
              onClick={() => setConsole(!consoleOpen)}
            >
              {t(text("Bảng kết quả", "Console"))}
              <WorkspaceIcon name="chevron" />
            </button>
            {consoleOpen && authored && (
              <div className="workspace-testcases">
                <label>
                  {t(text("Test case", "Test case"))}
                  <select
                    aria-label={t(text("Test case", "Test case"))}
                    value={caseIndex}
                    onChange={(e) => setCaseIndex(Number(e.target.value))}
                  >
                    {duplicateCheck.examples.map((_, i) => (
                      <option key={i} value={i}>
                        Case {i + 1}
                      </option>
                    ))}
                    <option value={-1}>{t(text("Tự nhập", "Custom"))}</option>
                  </select>
                </label>
                {caseIndex === -1 ? (
                  <textarea
                    aria-label={t(text("Dữ liệu test", "Test input"))}
                    value={custom}
                    maxLength={1000000}
                    onChange={(e) => setCustom(e.target.value)}
                  />
                ) : (
                  <pre>
                    {JSON.stringify(duplicateCheck.examples[caseIndex]?.input)}
                    {t(text("Kết quả mong đợi", "Expected output"))}:{" "}
                    {String(duplicateCheck.examples[caseIndex]?.output)}
                  </pre>
                )}
              </div>
            )}
            {consoleOpen && (
              <p role={transient ? undefined : "status"}>
                {status || t(text("Chưa có lần chạy.", "No execution yet."))}
              </p>
            )}
            <div className="execution-actions" title={executionUnavailable}>
              <span id="reference-execution-unavailable" className="sr-only">
                {executionUnavailable}
              </span>
              <button
                disabled
                aria-describedby="reference-execution-unavailable"
                title={executionUnavailable}
              >
                <WorkspaceIcon name="play" />
                {t(text("Chạy", "Run"))}
              </button>
              <button
                className="primary"
                disabled
                aria-describedby="reference-execution-unavailable"
                title={executionUnavailable}
              >
                <WorkspaceIcon name="send" />
                {t(text("Nộp bài", "Submit"))}
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
