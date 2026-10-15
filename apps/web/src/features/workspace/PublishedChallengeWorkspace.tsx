import { LoadingState } from "../../components/LoadingRegion";
import { Suspense, useState } from "react";
import { Link } from "react-router-dom";
import type { StudioPublication } from "../../../../../packages/domain/src/studio";
import { text, useLanguage } from "../../i18n";
import { useSession } from "../../session";
import { draftKey, prefersTextarea, storeEditorPreference } from "./drafts";
import { useLocalDraft } from "./useLocalDraft";
import GuestDraftRecovery from "./GuestDraftRecovery";
import Editor from "./RecoverableCodeEditor";
export default function PublishedChallengeWorkspace({
  publication,
}: {
  publication: StudioPublication;
}) {
  const user = useSession(),
    { t } = useLanguage();
  const [language, setLanguage] = useState(
    publication.input.starters[0]!.language,
  );
  const version = `${publication.id}--${publication.revision}`;
  return (
    <section aria-label={t(text("Viết mã", "Code workspace"))}>
      <p>
        <Link to={`/published/${version}`}>
          {t(text("Liên kết đến phiên bản này", "Link to this version"))}
        </Link>
      </p>
      <label>
        {t(text("Ngôn ngữ lập trình", "Programming language"))}
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as typeof language)}
        >
          {publication.input.starters.map((s) => (
            <option key={s.language}>{s.language}</option>
          ))}
        </select>
      </label>
      <VersionEditor
        key={`${user?.uid ?? "guest"}:${version}:${language}`}
        owner={user?.uid ?? "guest"}
        revision={`studio-${version}`}
        language={language}
        starter={
          publication.input.starters.find((s) => s.language === language)!
            .source
        }
      />
    </section>
  );
}
function VersionEditor({
  owner,
  revision,
  language,
  starter,
}: {
  owner: string;
  revision: string;
  language: string;
  starter: string;
}) {
  const { t } = useLanguage(),
    draft = useLocalDraft(draftKey(owner, revision, language), starter);
  const [plain, setPlain] = useState(prefersTextarea);
  const statuses = {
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
      "Bản nháp ở thẻ khác đã thay đổi. Giữ mã hiện tại hoặc đọc bản trên thiết bị.",
      "Another tab changed the draft. Keep your current code or load the device draft.",
    ),
  };
  return (
    <div className="editor-pane">
      <GuestDraftRecovery
        revision={revision}
        language={language}
        restore={draft.replace}
      />
      <label htmlFor="published-source">
        {t(text("Mã của bạn", "Your source code"))}
      </label>
      <button
        onClick={() => {
          storeEditorPreference(!plain);
          setPlain(!plain);
        }}
      >
        {t(
          plain
            ? text("Mở editor", "Open editor")
            : text("Ô nhập mã", "Code textarea"),
        )}
      </button>
      {plain ? (
        <textarea
          id="published-source"
          className="code-input"
          spellCheck={false}
          maxLength={100000}
          value={draft.source}
          onChange={(e) => draft.edit(e.target.value)}
        />
      ) : (
        <Suspense
          fallback={
            <LoadingState label={t(text("Đang tải trình soạn thảo…", "Loading editor…"))} />
          }
        >
          <Editor
            path={`${owner}/${revision}/${language}`}
            language={language}
            value={draft.source}
            readOnly={false}
            onChange={(v) => draft.edit(v ?? "")}
          />
        </Suspense>
      )}
      <p role="status">{t(statuses[draft.state])}</p>
      {draft.state === "conflict" && (
        <button onClick={draft.reload}>
          {t(text("Đọc bản trên thiết bị", "Load device draft"))}
        </button>
      )}
      <button
        onClick={() => {
          if (
            window.confirm(
              t(
                text(
                  "Thay mã hiện tại bằng mã khởi đầu? Bạn có thể hoàn tác.",
                  "Replace current code with the starter? You can undo.",
                ),
              ),
            )
          )
            draft.reset();
        }}
      >
        {t(text("Đặt lại mã", "Reset code"))}
      </button>
      {draft.canUndo && (
        <button onClick={draft.undo}>
          {t(text("Hoàn tác thay mã", "Undo code replacement"))}
        </button>
      )}
      <p className="notice">
        {t(
          text(
            "Bản nháp của bài này chỉ lưu trên thiết bị. Chạy mã, chấm bài và đồng bộ tài khoản chưa khả dụng cho phiên bản này.",
            "Drafts for this problem are stored only on this device. Execution, grading and account sync are unavailable for this version.",
          ),
        )}
      </p>
    </div>
  );
}
