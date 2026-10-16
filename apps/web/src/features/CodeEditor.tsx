import type { HighlightChannel } from "./workspace/visualizer/editor-integration";
import "./workspace/code-editor.css";
import { formatCode } from "./workspace/format-code";
import Editor, { loader } from "@monaco-editor/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { text, useLanguage } from "../i18n";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js";
import "monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import "monaco-editor/esm/vs/basic-languages/java/java.contribution.js";
import "monaco-editor/esm/vs/editor/contrib/format/browser/formatActions.js";
import "monaco-editor/esm/vs/editor/contrib/linesOperations/browser/linesOperations.js";
import "monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching.js";
import "monaco-editor/esm/vs/editor/contrib/comment/browser/comment.js";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController.js";
import "monaco-editor/esm/vs/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import TsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
self.MonacoEnvironment = {
  getWorker(_id, label) {
    return label === "typescript" || label === "javascript"
      ? new TsWorker()
      : new EditorWorker();
  },
};
loader.config({ monaco });
// Basic Monaco grammars omit these brace-indentation rules. The editor applies
// them to token-aware line content, not as a whole-document formatter.
// JS/TS rules follow VS Code's javascript-language-configuration.json.
for (const language of ["javascript", "typescript", "java"])
  monaco.languages.setLanguageConfiguration(language, {
    indentationRules: {
      increaseIndentPattern: /^.*(\{[^}]*|\([^)]*|\[[^\]]*)$/,
      decreaseIndentPattern: /^\s*[}\])].*$/,
    },
  });
monaco.editor.defineTheme("satsunic-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [{ token: "comment", foreground: "8DBF82" }],
  colors: {},
});
for (const dark of [false, true])
  monaco.editor.defineTheme(`feedcode-workspace-${dark ? "dark" : "light"}`, {
    base: dark ? "vs-dark" : "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: dark ? "A4BEFF" : "344EB0" },
      { token: "string", foreground: dark ? "B3D9A3" : "326A30" },
      { token: "number", foreground: dark ? "EAC382" : "865219" },
      {
        token: "comment",
        foreground: dark ? "8EABA6" : "5A726D",
        fontStyle: "italic",
      },
      { token: "type.identifier", foreground: dark ? "D7B7F5" : "7944A3" },
      { token: "delimiter", foreground: dark ? "A4C5BF" : "41645C" },
    ],
    colors: {
      "editor.background": dark ? "#102022" : "#FFFFFF",
      "editor.foreground": dark ? "#DDEAE7" : "#1B302D",
      "editorLineNumber.foreground": dark ? "#6F918A" : "#617970",
      "editorLineNumber.activeForeground": dark ? "#8AE7CC" : "#006E58",
      "editorCursor.foreground": dark ? "#8AE7CC" : "#007F65",
      "editor.lineHighlightBackground": dark ? "#18302E" : "#F1F7F5",
      "editor.selectionBackground": dark ? "#31564E" : "#CDE9DF",
      "editor.inactiveSelectionBackground": dark ? "#233C38" : "#E3EFEA",
      "editorIndentGuide.background1": dark ? "#29413D" : "#E0EAE6",
      "editorIndentGuide.activeBackground1": dark ? "#568479" : "#8DB3A4",
    },
  });
export default function CodeEditor({
  value,
  language,
  onChange,
  readOnly,
  path,
  height = "420px",
  traceChannel,
  workspace = false,
}: {
  value: string;
  language: string;
  onChange: (value: string | undefined) => boolean | void;
  readOnly: boolean;
  path?: string;
  height?: string;
  traceChannel?: HighlightChannel;
  workspace?: boolean;
}) {
  const { t } = useLanguage();
  const instance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const decoration = useRef<monaco.editor.IEditorDecorationsCollection | null>(
    null,
  );
  const refreshHighlight = () => {
    const editor = instance.current,
      line = traceChannel?.get();
    if (!editor || editor.getModel()?.isDisposed()) return;
    decoration.current ??= editor.createDecorationsCollection();
    decoration.current.set(
      line && line <= (editor.getModel()?.getLineCount() ?? 0)
        ? [
            {
              range: new monaco.Range(line, 1, line, 1),
              options: {
                isWholeLine: true,
                className: "visualizer-source-line",
              },
            },
          ]
        : [],
    );
    if (line && !editor.hasTextFocus())
      editor.revealLineInCenterIfOutsideViewport(line);
  };
  useEffect(() => {
    refreshHighlight();
    const unsubscribe = traceChannel?.subscribe(refreshHighlight);
    return () => {
      unsubscribe?.();
      decoration.current?.clear();
    };
  }, [traceChannel, path]);
  const reverting = useRef(false),
    accepted = useRef(value);
  const [oversized, setOversized] = useState(false);
  const [ready, setReady] = useState(false),
    [tabNavigation, setTabNavigation] = useState(false),
    [formatting, setFormatting] = useState(false),
    [formatError, setFormatError] = useState(false);
  const formatJob = useRef<ReturnType<typeof formatCode> | null>(null);
  const runFormat = useRef<() => Promise<void>>(async () => {});
  useEffect(
    () => () => {
      instance.current = null;
      formatJob.current?.cancel();
      formatJob.current = null;
    },
    [],
  );
  const canFormat = language === "javascript" || language === "typescript";
  async function format() {
    const editor = instance.current,
      model = editor?.getModel();
    if (!editor || !model || formatJob.current || readOnly || !canFormat)
      return;
    const version = model.getVersionId();
    let job: ReturnType<typeof formatCode>;
    try {
      job = formatCode({
        source: model.getValue(),
        language,
        cursor: model.getOffsetAt(editor.getPosition()!),
        tabSize: model.getOptions().tabSize,
      });
    } catch {
      setFormatError(true);
      return;
    }
    formatJob.current = job;
    setFormatting(true);
    setFormatError(false);
    editor.focus();
    try {
      const result = await job.result;
      if (
        formatJob.current !== job ||
        instance.current !== editor ||
        model.isDisposed() ||
        editor.getOption(monaco.editor.EditorOption.readOnly) ||
        editor.getModel() !== model ||
        model.getVersionId() !== version
      )
        return;
      formatJob.current = null;
      setFormatting(false);
      if (result.formatted !== model.getValue()) {
        editor.pushUndoStop();
        editor.executeEdits("workspace.format", [
          {
            range: model.getFullModelRange(),
            text: result.formatted,
            forceMoveMarkers: true,
          },
        ]);
        editor.pushUndoStop();
        editor.setPosition(model.getPositionAt(result.cursorOffset));
      }
    } catch {
      if (formatJob.current === job && instance.current === editor)
        setFormatError(true);
    } finally {
      if (formatJob.current === job) {
        formatJob.current = null;
        if (instance.current === editor) setFormatting(false);
      }
    }
  }
  runFormat.current = format;
  function cancelFormat() {
    setFormatError(false);
    const job = formatJob.current;
    if (!job) return;
    formatJob.current = null;
    job.cancel();
    setFormatting(false);
  }
  function indent(outdent: boolean) {
    const editor = instance.current;
    if (!editor || readOnly) return;
    editor.trigger(
      "workspace",
      outdent ? "editor.action.outdentLines" : "editor.action.indentLines",
      undefined,
    );
    editor.focus();
  }
  useEffect(() => {
    accepted.current = value;
  }, [value]);
  function rollback() {
    // Wait until Monaco has completed this change event before restoring its model.
    queueMicrotask(() => {
      if (!instance.current || instance.current.getModel()?.isDisposed())
        return;
      reverting.current = true;
      try {
        instance.current.setValue(accepted.current);
      } finally {
        reverting.current = false;
      }
    });
  }
  const [theme, setTheme] = useState(
    document.body.dataset.theme === "dark" ? "satsunic-dark" : "vs",
  );
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setTheme(document.body.dataset.theme === "dark" ? "satsunic-dark" : "vs"),
    );
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  const options = useMemo<monaco.editor.IStandaloneEditorConstructionOptions>(
    () => ({
      readOnly,
      minimap: { enabled: false },
      fontSize: 15,
      accessibilitySupport: "on",
      ariaLabel: t(text("Trình soạn mã nguồn", "Source code editor")),
      automaticLayout: true,
      scrollBeyondLastLine: false,
      padding: { top: 16, bottom: 16 },
      ...(workspace
        ? {
            fontFamily:
              "'SFMono-Regular', Consolas, 'Liberation Mono', monospace",
            fontWeight: "400",
            fontLigatures: false,
            lineHeight: 24,
            tabSize: 4,
            insertSpaces: true,
            detectIndentation: true,
            // Keep Monaco on its established textarea/IME input path across
            // browsers; experimental EditContext dropped fast keystrokes in QA.
            editContext: false,
            autoIndent: "full" as const,
            formatOnType: false,
            formatOnPaste: false,
            wordWrap: "off" as const,
            lineNumbersMinChars: 3,
            lineDecorationsWidth: 12,
            renderLineHighlight: "line" as const,
            renderWhitespace: "selection" as const,
            guides: { indentation: true, bracketPairs: true },
            bracketPairColorization: { enabled: true },
            matchBrackets: "always" as const,
            smoothScrolling: false,
            cursorSmoothCaretAnimation: "off" as const,
            quickSuggestions: false,
            stickyScroll: { enabled: false },
          }
        : {}),
    }),
    [readOnly, t, workspace],
  );
  return (
    <div className="workspace-code-surface" style={{ height }}>
      <div className="workspace-code-canvas">
        <Editor
          height="100%"
          path={path}
          keepCurrentModel={false}
          saveViewState={false}
          theme={
            workspace
              ? `feedcode-workspace-${theme === "satsunic-dark" ? "dark" : "light"}`
              : theme
          }
          language={language}
          value={value}
          onMount={(editor) => {
            instance.current = editor;
            decoration.current = null;
            refreshHighlight();
            setReady(true);
            if (workspace) {
              const navigation = editor.addAction({
                id: "feedcode.tabNavigation",
                label: t(text("Tab di chuyển tiêu điểm", "Tab moves focus")),
                keybindings: [
                  /Mac|iPhone|iPad/.test(navigator.platform)
                    ? monaco.KeyMod.WinCtrl |
                      monaco.KeyMod.Shift |
                      monaco.KeyCode.KeyM
                    : monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyM,
                ],
                precondition: "editorTextFocus",
                run: () =>
                  editor.updateOptions({
                    tabFocusMode: !editor.getOption(
                      monaco.editor.EditorOption.tabFocusMode,
                    ),
                  }),
              });
              const action = editor.addAction({
                id: "feedcode.format",
                label: t(text("Định dạng", "Format code")),
                keybindings: [
                  monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
                ],
                precondition: "editorTextFocus && !editorReadonly",
                run: () => runFormat.current(),
              });
              const change = editor.onDidChangeModelContent(cancelFormat);
              const modelChange = editor.onDidChangeModel(cancelFormat);
              const tabChange = editor.onDidChangeConfiguration((event) => {
                if (event.hasChanged(monaco.editor.EditorOption.tabFocusMode))
                  setTabNavigation(
                    editor.getOption(monaco.editor.EditorOption.tabFocusMode),
                  );
              });
              setTabNavigation(
                editor.getOption(monaco.editor.EditorOption.tabFocusMode),
              );
              editor.onDidDispose(() => {
                action.dispose();
                navigation.dispose();
                change.dispose();
                modelChange.dispose();
                tabChange.dispose();
              });
            }
          }}
          wrapperProps={{
            onPasteCapture: (event: React.ClipboardEvent<HTMLElement>) => {
              const editor = instance.current,
                selection = editor?.getSelection(),
                model = editor?.getModel();
              const removed =
                selection && model ? model.getValueLengthInRange(selection) : 0;
              if (
                (model?.getValueLength() ?? value.length) -
                  removed +
                  event.clipboardData.getData("text/plain").length >
                100000
              ) {
                event.preventDefault();
                event.stopPropagation();
                setOversized(true);
              }
            },
          }}
          onChange={(next) => {
            if (reverting.current) return;
            if ((next ?? "").length > 100000) {
              setOversized(true);
              rollback();
              return;
            }
            if (onChange(next) === false) {
              rollback();
              return;
            }
            accepted.current = next ?? "";
            setOversized(false);
          }}
          options={options}
        />
      </div>
      {workspace && !readOnly && (
        <div
          className="workspace-code-tools"
          role="group"
          aria-label={t(text("Công cụ soạn mã", "Code editing tools"))}
        >
          <span>{language}</span>
          <button
            type="button"
            disabled={!ready}
            onClick={() => indent(true)}
            title="Shift+Tab"
            aria-label={t(text("Giảm thụt lề", "Outdent selection"))}
          >
            ⇤
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => indent(false)}
            title="Tab"
            aria-label={t(text("Tăng thụt lề", "Indent selection"))}
          >
            ⇥
          </button>
          <button
            type="button"
            disabled={!ready}
            aria-pressed={tabNavigation}
            aria-label={t(text("Tab di chuyển tiêu điểm", "Tab moves focus"))}
            onClick={() => {
              const editor = instance.current;
              editor?.updateOptions({
                tabFocusMode: !editor.getOption(
                  monaco.editor.EditorOption.tabFocusMode,
                ),
              });
              editor?.focus();
            }}
            title={t(
              text(
                "Chuyển phím Tab giữa thụt lề và di chuyển tiêu điểm",
                "Switch Tab between indentation and keyboard navigation",
              ),
            )}
          >
            {tabNavigation
              ? t(text("Tab: di chuyển", "Tab: focus"))
              : t(text("Tab: thụt lề", "Tab: indent"))}
          </button>
          <button
            type="button"
            onClick={() => void format()}
            disabled={!ready || formatting || !canFormat}
            title={
              canFormat
                ? "Shift+Alt+F"
                : t(
                    text(
                      "Định dạng toàn bộ mã hỗ trợ JavaScript và TypeScript. Dùng Tab hoặc Shift+Tab để chỉnh thụt lề.",
                      "Document formatting supports JavaScript and TypeScript. Use Tab or Shift+Tab to adjust indentation.",
                    ),
                  )
            }
          >
            {formatting
              ? t(text("Đang định dạng…", "Formatting…"))
              : t(text("Định dạng", "Format code"))}
          </button>
        </div>
      )}
      {formatError && (
        <p className="workspace-format-error" role="status">
          {t(
            text(
              "Chưa định dạng được mã. Hãy thử lại.",
              "Formatting is unavailable. Try again.",
            ),
          )}
        </p>
      )}
      {oversized && (
        <p role="alert">
          {t(
            text(
              "Mã tối đa 100.000 ký tự. Thay đổi vượt giới hạn không được áp dụng.",
              "Code is limited to 100,000 characters. The oversized edit was not applied.",
            ),
          )}
        </p>
      )}
    </div>
  );
}
