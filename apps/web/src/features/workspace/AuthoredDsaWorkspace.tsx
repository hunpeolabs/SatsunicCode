import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ClipboardEvent } from "react";
import { parseDsaReaderBinding, type DsaLanguage, type DsaPublicArtifact, type DsaReaderBinding } from "../../../../../content/original/dsa/public-index-contract";
import { text, useLanguage } from "../../i18n";
import { prefersTextarea, storeEditorPreference } from "./drafts";
import { useLocalDraft } from "./useLocalDraft";
import Editor from "./RecoverableCodeEditor";
import DsaProblemContent, { DsaSolutionContent } from "./DsaProblemContent";
import {
  DSA_READER_TABS, DSA_REVIEW_ACTIONS, DSA_REVIEW_LOAD_TIMEOUT_MS, clampDsaPane, dsaExecutionShortcut,
  dsaPaneKey, dsaStarter, isCurrentDsaLoad, isSupportedDsaLanguage, nextDsaTab,
  readerBindingKey, resolveDsaReviewArtifact, reviewDraftIdentity, supportedDsaLanguages,
  type DsaReaderTab, type DsaReviewLoad, type DsaReviewLoader,
} from "./dsa-workspace-model";
import "./dsa-workspace.css";

type Props = {
  binding: DsaReaderBinding;
  loadArtifact: DsaReviewLoader;
  /** Current caller-owned local identity. Never derive it from a URL or treat it as authorization. */
  owner: string;
  initialLanguage?: string;
};
type LoadState = { key: string; value: DsaReviewLoad | null };

/** Review-only composition. There is deliberately no dispatch, cloud or publication prop. */
export default function AuthoredDsaWorkspace({ binding, loadArtifact, owner, initialLanguage }: Props) {
  const { t } = useLanguage();
  const bindingKey = readerBindingKey(binding);
  const bindingSnapshot = useMemo(() => bindingKey === null ? null : parseDsaReaderBinding(JSON.parse(bindingKey)), [bindingKey]);
  const requestKey = JSON.stringify([owner, bindingKey]);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<LoadState>({ key: "", value: null });
  useEffect(() => {
    let live = true;
    setLoaded({ key: requestKey, value: null });
    if (bindingSnapshot === null) {
      setLoaded({ key: requestKey, value: { status: "error", retryable: false } });
      return () => { live = false; };
    }
    const timer = window.setTimeout(() => {
      if (live) {
        live = false;
        setLoaded({ key: requestKey, value: { status: "error", retryable: true } });
      }
    }, DSA_REVIEW_LOAD_TIMEOUT_MS);
    void resolveDsaReviewArtifact(bindingSnapshot, loadArtifact).then(value => {
      if (live) {
        window.clearTimeout(timer);
        setLoaded({ key: requestKey, value });
      }
    });
    return () => { live = false; window.clearTimeout(timer); };
  }, [requestKey, bindingSnapshot, loadArtifact, attempt]);
  const state = isCurrentDsaLoad(loaded.key, requestKey) ? loaded.value : null;
  return <section className="dsa-review-workspace" aria-label={t(text("Xem để duyệt bài DSA", "DSA review workspace"))}>
    <p className="dsa-review-banner">{t(text("Bản nháp chưa xuất bản · Xem để duyệt", "Unpublished draft · Review preview"))}</p>
    {!state ? <LoadingState label={t(text("Đang tải đề…", "Loading problem…"))} /> : state.status === "error" ? <div role="alert">
      <p>{t(state.retryable
        ? text("Chưa tải hoặc xác minh được đề. Bạn có thể thử tải lại.", "The problem could not load or be verified. You can retry loading it.")
        : text("Chưa xác minh được phiên bản này nên chưa thể mở trình soạn mã.", "This version could not be verified. Its editor is unavailable."))}</p>
      {state.retryable && <button type="button" onClick={() => setAttempt(value => value + 1)}>{t(text("Tải lại đề", "Retry loading problem"))}</button>}
    </div> : <ReadyReview key={requestKey} artifact={state.artifact} owner={owner} initialLanguage={initialLanguage} />}
  </section>;
}

function ReadyReview({ artifact, owner, initialLanguage }: {
  artifact: DsaPublicArtifact; owner: string; initialLanguage?: string;
}) {
  const { t, locale } = useLanguage();
  const id = useId();
  const [language, setLanguage] = useState(initialLanguage ?? supportedDsaLanguages(artifact)[0]!);
  const [tab, setTab] = useState<DsaReaderTab>("question");
  const [mobileView, setMobileView] = useState<"problem" | "code">("problem");
  const [pane, setPane] = useState(50);
  const split = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const tabButtons = useRef<Partial<Record<DsaReaderTab, HTMLButtonElement | null>>>({});
  const labels = {
    question: text("Đề bài", "Question"),
    solution: text("Lời giải", "Solution"),
    submissions: text("Bài đã nộp", "Submissions"),
  };
  const difficulty = artifact.difficulty === "Easy" ? text("Dễ", "Easy")
    : artifact.difficulty === "Medium" ? text("Trung bình", "Medium")
      : artifact.difficulty === "Hard" ? text("Khó", "Hard") : { en: artifact.difficulty, vi: artifact.difficulty };
  const supported = isSupportedDsaLanguage(artifact, language);
  const starter = supported ? dsaStarter(artifact, language) : null;
  const reasonId = `${id}-execution-reason`;
  const readerId = `${id}-reader`, editorId = `${id}-editor`;
  function tabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const next = nextDsaTab(tab, event.key);
    if (!next) return;
    event.preventDefault();
    setTab(next);
    tabButtons.current[next]?.focus();
  }
  return <div onKeyDownCapture={event => {
    const action = dsaExecutionShortcut({ key: event.key, ctrlKey: event.ctrlKey, metaKey: event.metaKey,
      shiftKey: event.shiftKey, altKey: event.altKey, isComposing: event.nativeEvent.isComposing });
    if (action && !DSA_REVIEW_ACTIONS[action]) { event.preventDefault(); event.stopPropagation(); }
  }}>
    <header className="dsa-review-header">
      <h1>{t(artifact.title)}</h1><span>{t(difficulty)}</span>
      <p>{t(text("Phiên bản này", "This version"))}: <code>{artifact.revision}</code></p>
    </header>
    <div role="group" className="dsa-review-mobile-switch" aria-label={t(text("Chế độ xem", "Workspace view"))}>
      <button type="button" aria-pressed={mobileView === "problem"} aria-controls={readerId} onClick={() => setMobileView("problem")}>{t(text("Đề bài", "Problem"))}</button>
      <button type="button" aria-pressed={mobileView === "code"} aria-controls={editorId} onClick={() => setMobileView("code")}>{t(text("Mã", "Code"))}</button>
    </div>
    <p id={reasonId} className="dsa-review-unavailable">{t(text("Phiên bản này chưa hỗ trợ chạy mã và chấm bài.", "Execution and grading are unavailable for this version."))}</p>
    <div ref={split} className="dsa-review-split" data-mobile-view={mobileView} style={{ "--dsa-reader-width": `${pane}%` } as CSSProperties}>
      <section id={readerId} className="dsa-review-reader">
        <div role="tablist" aria-label={t(text("Nội dung bài", "Problem content"))} className="dsa-review-tabs">
          {DSA_READER_TABS.map(value => <button key={value} type="button" role="tab" id={`${id}-tab-${value}`}
            ref={button => { tabButtons.current[value] = button; }} aria-controls={`${id}-panel-${value}`}
            aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => setTab(value)} onKeyDown={tabKey}>
            {t(labels[value])}
          </button>)}
        </div>
        <div role="tabpanel" id={`${id}-panel-question`} aria-labelledby={`${id}-tab-question`} hidden={tab !== "question"} tabIndex={0}>
          <DsaProblemContent artifact={artifact} />
        </div>
        <div role="tabpanel" id={`${id}-panel-solution`} aria-labelledby={`${id}-tab-solution`} hidden={tab !== "solution"} tabIndex={0}>
          {tab === "solution" && <DsaSolutionContent artifact={artifact} />}
        </div>
        <div role="tabpanel" id={`${id}-panel-submissions`} aria-labelledby={`${id}-tab-submissions`} hidden={tab !== "submissions"} tabIndex={0}>
          <p>{t(text("Bản xem để duyệt này không hiển thị lịch sử bài nộp.", "Submission history is unavailable in this review preview."))}</p>
        </div>
      </section>
      <div className="dsa-review-separator" role="separator" tabIndex={0} aria-orientation="vertical"
        aria-label={t(text("Điều chỉnh chiều rộng đề bài", "Resize problem pane"))} aria-controls={`${readerId} ${editorId}`}
        aria-valuemin={30} aria-valuemax={70} aria-valuenow={pane}
        aria-valuetext={new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(pane / 100)}
        onKeyDown={event => { const next = dsaPaneKey(pane, event.key); if (next !== null) { event.preventDefault(); setPane(next); } }}
        onPointerDown={event => { if (event.button === 0) { pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); event.preventDefault(); } }}
        onPointerMove={event => { if (pointer.current !== event.pointerId) return; const box = split.current?.getBoundingClientRect(); if (box && box.width > 0) setPane(clampDsaPane(100 * (event.clientX - box.left) / box.width)); }}
        onPointerUp={event => { pointer.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
        onPointerCancel={() => { pointer.current = null; }} onLostPointerCapture={() => { pointer.current = null; }} />
      <section id={editorId} className="dsa-review-editor" aria-label={t(text("Viết mã", "Code workspace"))}>
        <label htmlFor={`${id}-language`}>{t(text("Ngôn ngữ lập trình", "Programming language"))}</label>
        <select id={`${id}-language`} value={supported ? language : ""} onChange={event => {
          if (isSupportedDsaLanguage(artifact, event.target.value)) setLanguage(event.target.value);
        }}>
          {!supported && <option value="" disabled>{t(text("Chọn ngôn ngữ được hỗ trợ", "Choose a supported language"))}</option>}
          {supportedDsaLanguages(artifact).map(value => <option key={value} value={value}>{({ python: "Python", javascript: "JavaScript", typescript: "TypeScript", java: "Java" })[value]}</option>)}
        </select>
        {starter === null ? <p role="status">{t(artifact.interface === "js-semantics-v1"
          ? text("Phiên bản này hỗ trợ JavaScript và TypeScript. Bản nháp cũ không bị thay đổi.", "This version supports JavaScript and TypeScript. Earlier drafts are unchanged.")
          : text("Chọn một ngôn ngữ được hỗ trợ để viết mã.", "Choose a supported language to write code."))}</p>
          : <ReviewEditor key={reviewDraftIdentity(owner, artifact.revision, language as DsaLanguage).key}
            owner={owner} revision={artifact.revision} language={language as DsaLanguage} starter={starter} />}
        <div className="dsa-review-actions">
          <button type="button" disabled={!DSA_REVIEW_ACTIONS.run} aria-describedby={reasonId}>{t(text("Chạy mã", "Run"))}</button>
          <button type="button" disabled={!DSA_REVIEW_ACTIONS.submit} aria-describedby={reasonId}>{t(text("Nộp bài", "Submit"))}</button>
        </div>
      </section>
    </div>
  </div>;
}

function ReviewEditor({ owner, revision, language, starter }: { owner: string; revision: string; language: DsaLanguage; starter: string }) {
  const { t } = useLanguage();
  const id = useId();
  const identity = reviewDraftIdentity(owner, revision, language);
  const draft = useLocalDraft(identity.key, starter);
  const [plain, setPlain] = useState(prefersTextarea);
  const [oversized, setOversized] = useState(false);
  const statuses = {
    limit: text("Đã đầy bộ nhớ khôi phục của trang. Mã mới chưa được nhận. Sao chép các bản nháp trước khi tải lại trang.", "Page recovery memory is full. The new edit was not applied. Copy your drafts before reloading."),
    saved: text("Bản nháp đã lưu trên thiết bị này.", "Draft saved on this device."),
    changed: text("Đang chờ lưu trên thiết bị…", "Waiting to save on this device…"),
    error: text("Trình duyệt chưa lưu được bản nháp. Sao chép mã trước khi rời trang.", "The browser could not save this draft. Copy your code before leaving."),
    conflict: text("Bản nháp ở thẻ khác đã thay đổi. Giữ mã hiện tại hoặc đọc bản trên thiết bị.", "Another tab changed the draft. Keep your current code or load the device draft."),
  };
  function edit(value: string | undefined) {
    const accepted = draft.edit(value ?? "");
    if (accepted) setOversized(false);
    return accepted;
  }
  function guardPaste(event: ClipboardEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement) || !target.classList.contains("code-input")) return;
    const length = target.value.length - (target.selectionEnd - target.selectionStart) + event.clipboardData.getData("text/plain").length;
    if (length > 100000) { event.preventDefault(); event.stopPropagation(); setOversized(true); }
  }
  return <div className="dsa-review-source" onPasteCapture={guardPaste}>
    <div className="dsa-review-toolbar">{plain ? <label htmlFor={`${id}-source`}>{t(text("Mã của bạn", "Your source code"))}</label> : <span>{t(text("Mã của bạn", "Your source code"))}</span>}
      <button type="button" onClick={() => { storeEditorPreference(!plain); setPlain(value => !value); }}>{t(plain ? text("Mở editor", "Open editor") : text("Ô nhập mã", "Code textarea"))}</button>
    </div>
    {plain ? <textarea id={`${id}-source`} className="code-input" spellCheck={false} maxLength={100000} value={draft.source} onChange={event => edit(event.target.value)} />
      : <Editor path={identity.editorPath} language={language} value={draft.source} readOnly={false} onChange={edit} height="min(60vh, 560px)" />}
    {oversized && <p role="alert">{t(text("Mã tối đa 100.000 ký tự. Thay đổi vượt giới hạn không được áp dụng.", "Code is limited to 100,000 characters. The oversized edit was not applied."))}</p>}
    <p role="status">{t(statuses[draft.state])}</p>
    <div className="dsa-review-toolbar">
      {draft.state === "error" && <button type="button" onClick={draft.persist}>{t(text("Thử lưu trên thiết bị", "Try saving on this device"))}</button>}
      {draft.state === "conflict" && <button type="button" onClick={() => {
        if (window.confirm(t(text("Thay mã hiện tại bằng bản trên thiết bị? Bạn có thể hoàn tác.", "Replace current code with the device draft? You can undo.")))) draft.reload();
      }}>{t(text("Đọc bản trên thiết bị", "Load device draft"))}</button>}
      <button type="button" onClick={() => {
        if (window.confirm(t(text("Thay mã hiện tại bằng mã khởi đầu? Bạn có thể hoàn tác.", "Replace current code with the starter? You can undo.")))) draft.reset();
      }}>{t(text("Đặt lại mã", "Reset code"))}</button>
      {draft.canUndo && <button type="button" onClick={draft.undo}>{t(text("Hoàn tác thay mã", "Undo code replacement"))}</button>}
    </div>
    <p className="dsa-review-local-only">{t(text("Bản nháp này tách biệt với bản nháp luyện tập và chưa đồng bộ với tài khoản.", "This review draft is separate from your practice drafts and is not synced to an account."))}</p>
  </div>;
}
