import { LoadingState } from "../components/LoadingRegion";
import ComingSoon from "../components/ComingSoon";
import { trackAction } from "../analytics";
import PracticeStatusControl from "./learner/PracticeStatusControl";
import { useLearningActivity } from "../hooks/useLearningActivity";
import { useActionNotice } from "../hooks/useToastNotice";
import GoogleAction from "../components/GoogleAction";
import { Suspense, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { httpsCallable } from "firebase/functions";
import { challenge } from "../../../../packages/domain/src/catalog";
import { functions } from "../firebase";
import { useSession } from "../session";
import { useLanguage, text } from "../i18n";
import type { Draft } from "../../../../packages/contracts/src";
import { dsaProblems } from "../../../../packages/domain/src/dsa-catalog";
import ReferenceProblem from "./ReferenceProblem";
import PracticeCatalog from "./PracticeCatalog";
import { useLocalDraft } from "./workspace/useLocalDraft";
import {
  draftKey,
  prefersTextarea,
  storeEditorPreference,
} from "./workspace/drafts";
import CloudDraftControls from "./workspace/CloudDraftControls";
import SubmissionHistory from "./workspace/SubmissionHistory";
import GuestDraftRecovery from "./workspace/GuestDraftRecovery";
import CodeEditor from "./workspace/RecoverableCodeEditor";
type Language = Draft["language"];
function Workspace({ language }: { language: Language }) {
  useLearningActivity("/practice/peak-requests");
  const user = useSession();
  const { t, locale } = useLanguage();
  const { status, transient, setStatus } = useActionNotice();
  const localDraft = useLocalDraft(
    draftKey(user?.uid ?? "guest", challenge.revision, language),
    challenge.starters[language],
  );
  const source = localDraft.source,
    setSource = localDraft.edit;
  const [executing, setExecuting] = useState(false),
    [editor, setEditor] = useState(() => !prefersTextarea()),
    [hint, setHint] = useState(0);
  useEffect(() => {
    setStatus("");
  }, [locale]);
  const [contentTab, setContentTab] = useState("question"),
    [consoleOpen, setConsoleOpen] = useState(true),
    [split, setSplit] = useState(45);
  async function submit(mode: "run" | "submit") {
    if (executing || !user || user.isAnonymous || !source.trim()) return;
    trackAction(mode === "run" ? "run_intent" : "submit_intent");
    setExecuting(true);
    setStatus(
      t(
        text(
          "Đang kiểm tra khả năng chấm…",
          "Checking execution availability…",
        ),
      ),
      "info",
      true,
    );
    try {
      await httpsCallable(
        functions,
        mode === "run" ? "createRun" : "createSubmission",
      )({
        problemRevision: challenge.revision,
        source,
        language,
        requestId: crypto.randomUUID(),
        mode,
      });
    } catch {
      setStatus(
        t(
          text(
            "Chưa có môi trường thực thi được duyệt. Mã chưa được chạy hoặc chấm; không có kết quả hoặc bằng chứng mới.",
            "No approved sandbox is configured. Code was not executed or graded; no verdict or evidence was created.",
          ),
        ),
        "warning",
      );
    } finally {
      setExecuting(false);
    }
  }
  return (
    <div
      className="workspace coding-workspace"
      style={{ gridTemplateColumns: `${split}% minmax(0,1fr)` }}
    >
      <article className="problem">
        <PracticeStatusControl
          slug="peak-requests"
          title={t(challenge.title)}
        />
        <div
          className="workspace-tabs"
          role="tablist"
          aria-label={t(text("Nội dung bài", "Problem content"))}
        >
          {["question", "solution", "submissions", "discussion"].map((x, i) => (
            <button
              key={x}
              role="tab"
              aria-selected={contentTab === x}
              aria-controls="authored-problem-panel"
              onClick={() => setContentTab(x)}
            >
              {t(
                text(
                  ["Đề bài", "Lời giải", "Bài nộp", "Thảo luận"][i]!,
                  ["Question", "Solution", "Submissions", "Discuss"][i]!,
                ),
              )}
            </button>
          ))}
        </div>
        <div
          id="authored-problem-panel"
          role="tabpanel"
          tabIndex={0}
          className="authored-problem-body"
        >
          {contentTab === "question" ? (
            <>
              <p className="eyebrow">DSA · {challenge.difficulty}</p>
              <h1>{t(challenge.title)}</h1>
              <p className="notice">
                {t(
                  text(
                    "Đang phát triển · Chưa thể chạy mã.",
                    "Work in progress · Code execution is unavailable.",
                  ),
                )}
              </p>
              <p>{t(challenge.statement)}</p>
              <h2>{t(text("Giới hạn", "Constraints"))}</h2>
              <p>
                <code>{challenge.constraints}</code>
              </p>
              <h2>{t(text("Ví dụ công khai", "Public examples"))}</h2>
              {challenge.examples.map((e, i) => (
                <pre key={i}>{JSON.stringify(e, null, 2)}</pre>
              ))}
              <button
                onClick={() => setHint((x) => Math.min(x + 1, 3))}
                disabled={hint === 3}
              >
                {t(text("Mở thêm gợi ý", "Show next hint"))}
              </button>
              {challenge.hints.vi.slice(0, hint).map((_, i) => (
                <p key={i}>{challenge.hints[locale][i]}</p>
              ))}
              <Link to="/learn/request-window">
                {t(text("Quay lại bài học", "Back to lesson"))}
              </Link>
            </>
          ) : contentTab === "submissions" ? (
            <SubmissionHistory problemRevision={challenge.revision} />
          ) : (
            <ComingSoon variant="panel" />
          )}
        </div>
      </article>
      <section className="editor-pane">
        <GuestDraftRecovery
          revision={challenge.revision}
          language={language}
          restore={localDraft.replace}
        />
        {localDraft.canUndo && (
          <button onClick={localDraft.undo}>
            {t(text("Hoàn tác thay mã", "Undo code replacement"))}
          </button>
        )}
        <div className="editor-header">
          <strong>{language}</strong>
          <label className="split-control">
            {t(text("Tỷ lệ hai khung", "Pane split"))}
            <input
              type="range"
              min="30"
              max="65"
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
            />
          </label>
          <button
            onClick={() =>
              setEditor((x) => {
                storeEditorPreference(x);
                return !x;
              })
            }
          >
            {editor
              ? t(text("Dùng ô nhập mã", "Use code textarea"))
              : t(text("Mở Monaco Editor", "Open Monaco Editor"))}
          </button>
        </div>
        <label htmlFor="source">
          {t(text("Mã của bạn", "Your source code"))}
        </label>
        {editor ? (
          <Suspense
            fallback={
              <LoadingState label={t(text("Đang tải trình soạn thảo…", "Loading editor…"))} />
            }
          >
            <CodeEditor
              value={source}
              language={language}
              readOnly={false}
              path={`${user?.uid ?? "guest"}/${challenge.revision}/${language}`}
              onChange={(v) => {
                const accepted = setSource(v ?? "");
                setStatus(
                  t(
                    text(
                      "Thay đổi trong tab này; chưa đồng bộ.",
                      "Changes in this tab; not synced.",
                    ),
                  ),
                );
                return accepted;
              }}
            />
          </Suspense>
        ) : (
          <textarea
            id="source"
            className="code-input"
            spellCheck={false}
            maxLength={100000}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setStatus(
                t(
                  text(
                    "Thay đổi trong tab này; chưa đồng bộ.",
                    "Changes in this tab; not synced.",
                  ),
                ),
              );
            }}
          />
        )}
        <div className="workspace-console authored-console">
          <button
            onClick={() => setConsoleOpen(!consoleOpen)}
            aria-expanded={consoleOpen}
          >
            {t(text("Bảng kết quả", "Console"))} {consoleOpen ? "⌄" : "⌃"}
          </button>
          <div className="actions">
            {user && !user.isAnonymous ? (
              <CloudDraftControls
                revision={challenge.revision}
                language={language}
                source={source}
                restore={localDraft.replace}
              />
            ) : (
              <GoogleAction className="button">
                {t(text("Đăng nhập để lưu", "Sign in to save"))}
              </GoogleAction>
            )}
            <button
              onClick={() => void submit("submit")}
              disabled={
                !user || user.isAnonymous || executing || !source.trim()
              }
            >
              {t(text("Kiểm tra khả năng chấm", "Check grading availability"))}
            </button>
          </div>
          <button
            onClick={() => void submit("run")}
            disabled={!user || user.isAnonymous || executing || !source.trim()}
          >
            {t(text("Chạy", "Run"))}
          </button>
          <button
            onClick={() => void submit("submit")}
            disabled={!user || user.isAnonymous || executing || !source.trim()}
          >
            {t(text("Nộp bài", "Submit"))}
          </button>
        </div>
        <p
          role={transient ? undefined : "status"}
          className="draft-status"
          hidden={!consoleOpen}
        >
          {status}
        </p>
        <p role="status" className="draft-status">
          {t(
            {
              limit: text(
                "Đã đầy bộ nhớ khôi phục của trang. Mã mới chưa được nhận. Sao chép các bản nháp trước khi tải lại trang.",
                "Page recovery memory is full. The new edit was not applied. Copy your drafts before reloading.",
              ),
              saved: text(
                "Bản nháp đã lưu trên thiết bị này.",
                "Draft saved on this device.",
              ),
              changed: text(
                "Đang chờ lưu trên thiết bị…",
                "Waiting to save on this device…",
              ),
              error: text(
                "Trình duyệt chưa lưu được bản nháp. Sao chép mã trước khi rời trang.",
                "The browser could not save this draft. Copy your code before leaving.",
              ),
              conflict: text(
                "Bản nháp ở thẻ khác đã thay đổi. Mã đang sửa vẫn được giữ.",
                "Another tab changed the draft. Your current code is preserved.",
              ),
            }[localDraft.state],
          )}
        </p>
        {localDraft.state === "conflict" && (
          <button onClick={localDraft.reload}>
            {t(text("Đọc bản trên thiết bị", "Load device draft"))}
          </button>
        )}
        <p className="muted">
          {t(
            text(
              "Bản nháp tự lưu trên thiết bị này. Đồng bộ tài khoản bằng Đồng bộ bản nháp. Môi trường thực thi chưa được xác minh.",
              "Drafts autosave on this device. Use Sync draft to sync your account. Execution runtimes are not verified.",
            ),
          )}
        </p>
      </section>
    </div>
  );
}
export default function Practice() {
  const { challengeSlug } = useParams();
  const user = useSession();
  const { t } = useLanguage();
  const [language, setLanguage] = useState<Language>("javascript");
  if (!challengeSlug) return <PracticeCatalog />;
  if (
    challengeSlug !== challenge.slug &&
    dsaProblems.some((p) => p.slug === challengeSlug)
  )
    return (
      <ReferenceProblem
        key={challengeSlug}
        problem={dsaProblems.find((p) => p.slug === challengeSlug)!}
      />
    );
  if (challengeSlug !== challenge.slug)
    return <h1>{t(text("Không tìm thấy bài tập", "Challenge not found"))}</h1>;
  return (
    <>
      <label className="language-select">
        {t(
          text(
            "Ngôn ngữ lập trình (chưa thể thực thi)",
            "Editing language (runtime unavailable)",
          ),
        )}
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
        >
          {Object.keys(challenge.starters).map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <Workspace
        key={`${user?.uid ?? "guest"}:${language}`}
        language={language}
      />
    </>
  );
}
