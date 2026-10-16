import SourceLine from "./visualizer/SourceLine";
import VisualizerDock from "./visualizer/VisualizerDock";
import { publishedSelection } from "./visualizer/workspace-adapter";
import { useMemo, useState } from "react";
import type { DsaPublishedReaderResult } from "../../../../../packages/contracts/src/dsa-published-reader";
import type { DsaCapabilitiesInput } from "../../../../../packages/contracts/src/execution";
import { text, useLanguage } from "../../i18n";
import { useSession } from "../../session";
import { auth, functions } from "../../firebase";
import GoogleAction from "../../components/GoogleAction";
import Brand from "../../components/Brand";
import { NavigationLink as Link } from "../../components/NavigationLink";
import { draftKey, prefersTextarea, storeEditorPreference } from "./drafts";
import { useLocalDraft } from "./useLocalDraft";
import { dsaStarter, supportedDsaLanguages } from "./dsa-workspace-model";
import DsaExecutionPanel from "./DsaExecutionPanel";
import {
  firebaseDsaCallablePort,
  DsaSessionRequired,
} from "./dsa-callable-port";
import type { DsaExecutionClientPort } from "./dsa-execution-session";
import RecoverableCodeEditor from "./RecoverableCodeEditor";
import GuestDraftRecovery from "./GuestDraftRecovery";

const guestPort: DsaExecutionClientPort = Object.freeze({
  capabilities: async () => {
    throw new DsaSessionRequired();
  },
  create: async () => {
    throw new DsaSessionRequired();
  },
  read: async () => {
    throw new DsaSessionRequired();
  },
  cancel: async () => {
    throw new DsaSessionRequired();
  },
});
/** Caller must first await verifyDsaPublishedReaderResult and check request binding. */
export default function PublishedDsaWorkspace({
  publication,
}: {
  publication: Extract<DsaPublishedReaderResult, { state: "PUBLISHED" }>;
}) {
  const user = useSession(),
    owner = user && !user.isAnonymous ? user.uid : null;
  const { t, locale } = useLanguage();
  const artifact = publication.publicArtifact,
    languages = supportedDsaLanguages(artifact);
  const [language, setLanguage] = useState(languages[0]!);
  const port = useMemo(
    () => (owner ? firebaseDsaCallablePort(owner, auth, functions) : guestPort),
    [owner],
  );
  return (
    <section className="narrow studio-public">
      <nav
        className="studio-reader-nav"
        aria-label={t(text("Điều hướng bài", "Problem navigation"))}
      >
        <Link className="brand" to="/">
          <Brand />
        </Link>
        <Link to="/roadmaps/dsa">{t(text("Lộ trình DSA", "DSA roadmap"))}</Link>
        <Link
          to={`/published/${encodeURIComponent(publication.pair.versions[locale])}`}
        >
          {t(text("Phiên bản này", "This version"))}
        </Link>
      </nav>
      <h1>{t(artifact.title)}</h1>
      <p>{t(artifact.statement)}</p>
      <h2>{t(text("Giới hạn", "Constraints"))}</h2>
      <p>{t(artifact.constraints)}</p>
      <label>
        {t(text("Ngôn ngữ lập trình", "Programming language"))}
        <select
          value={language}
          onChange={(e) => {
            const next = languages.find((value) => value === e.target.value);
            if (next) setLanguage(next);
          }}
        >
          {languages.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <GoogleAction>
        {t(text("Đăng nhập bằng Google", "Sign in with Google"))}
      </GoogleAction>
      <PublishedEditor
        key={JSON.stringify([owner, publication.pair.binding, language])}
        publication={publication}
        owner={owner}
        language={language}
        port={port}
      />
    </section>
  );
}
function PublishedEditor({
  publication,
  owner,
  language,
  port,
}: {
  publication: Extract<DsaPublishedReaderResult, { state: "PUBLISHED" }>;
  owner: string | null;
  language: ReturnType<typeof supportedDsaLanguages>[number];
  port: DsaExecutionClientPort;
}) {
  const { t } = useLanguage(),
    artifact = publication.publicArtifact,
    binding = publication.pair.binding;
  const revision = `published-${binding.revision}-${binding.publicArtifactHash}`;
  const draft = useLocalDraft(
    draftKey(owner ?? "guest", revision, language),
    dsaStarter(artifact, language)!,
  );
  const [ordinal, setOrdinal] = useState(0);
  const [plain, setPlain] = useState(prefersTextarea);
  const context: DsaCapabilitiesInput = {
    schemaVersion: "dsa-execution-v1",
    problemRevision: binding.revision,
    hashFormat: binding.hashFormat,
    publicArtifactHash: binding.publicArtifactHash,
    interface: binding.interface,
    language,
    publicExampleOrdinal: ordinal,
  };
  return (
    <div className="editor-pane">
      <GuestDraftRecovery
        revision={revision}
        language={language}
        restore={draft.replace}
      />
      <label>
        {t(text("Ví dụ để chạy", "Example to run"))}
        <select
          value={ordinal}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (
              Number.isInteger(next) &&
              next >= 0 &&
              next < artifact.examples.length
            )
              setOrdinal(next);
          }}
        >
          {artifact.examples.map((_, i) => (
            <option value={i} key={i}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      {artifact.interface === "json-solve-v1" ? (
        <pre>
          {t(text("Đầu vào", "Input"))}:{" "}
          {JSON.stringify(artifact.examples[ordinal]!.input)}
          {"\n"}
          {t(text("Đầu ra", "Output"))}:{" "}
          {JSON.stringify(artifact.examples[ordinal]!.output)}
        </pre>
      ) : (
        <div>
          <p>{t(artifact.examples[ordinal]!.setup)}</p>
          <pre>{t(artifact.examples[ordinal]!.calls)}</pre>
          <p>{t(artifact.examples[ordinal]!.observed)}</p>
        </div>
      )}
      <button
        type="button"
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
      <div style={{ height: "min(80vh, 720px)", minHeight: 520 }}>
        <VisualizerDock
          source={draft.source}
          language={language}
          selection={publishedSelection(artifact, ordinal)}
          cases={
            <label>
              {t(text("Ví dụ để chạy", "Example to run"))}
              <select
                aria-label="Visualizer test case"
                value={ordinal}
                onChange={(e) => setOrdinal(Number(e.target.value))}
              >
                {artifact.examples.map((_, i) => (
                  <option key={i} value={i}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          }
          renderEditor={(highlight) => (
            <>
              {plain && <SourceLine channel={highlight} />}
              {plain ? (
                <textarea
                  className="code-input"
                  aria-label={t(text("Mã của bạn", "Your source code"))}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap="off"
                  maxLength={100000}
                  value={draft.source}
                  onChange={(e) => draft.edit(e.target.value)}
                />
              ) : (
                <RecoverableCodeEditor
                  workspace
                  traceChannel={highlight}
                  value={draft.source}
                  language={language}
                  onChange={(value) =>
                    value === undefined ? false : draft.edit(value)
                  }
                  readOnly={false}
                  path={`feedcode-dsa://workspace/${encodeURIComponent(owner ?? "guest")}/${binding.revision}/${binding.publicArtifactHash}/${language}`}
                  height="100%"
                />
              )}
            </>
          )}
        />
      </div>
      <div className="dsa-execution-actions">
        <button type="button" onClick={draft.reset}>
          {t(text("Đặt lại mã", "Reset code"))}
        </button>
        <button type="button" onClick={draft.undo} disabled={!draft.canUndo}>
          {t(text("Khôi phục mã", "Undo reset"))}
        </button>
        {draft.state === "conflict" && (
          <button type="button" onClick={draft.reload}>
            {t(text("Đọc bản nháp trên thiết bị", "Load device draft"))}
          </button>
        )}
      </div>
      <p role="status">
        {t(
          draft.state === "saved"
            ? text(
                "Bản nháp đã lưu trên thiết bị này.",
                "Draft saved on this device.",
              )
            : draft.state === "changed"
              ? text("Đang chờ lưu bản nháp…", "Waiting to save the draft…")
              : text(
                  "Chưa lưu được bản nháp. Sao chép mã trước khi rời trang.",
                  "The draft could not be saved. Copy your code before leaving.",
                ),
        )}
      </p>
      <DsaExecutionPanel
        owner={owner}
        context={context}
        source={draft.source}
        port={port}
      />
    </div>
  );
}
