import Editor, { loader } from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";
import { text, useLanguage } from "../i18n";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import "monaco-editor/esm/vs/basic-languages/java/java.contribution.js";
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
monaco.editor.defineTheme("satsunic-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [{ token: "comment", foreground: "8DBF82" }],
  colors: {},
});
export default function CodeEditor({
  value,
  language,
  onChange,
  readOnly,
  path,
  height = "420px",
}: {
  value: string;
  language: string;
  onChange: (value: string | undefined) => boolean | void;
  readOnly: boolean;
  path?: string;
  height?: string;
}) {
  const { t } = useLanguage();
  const instance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const reverting = useRef(false),
    accepted = useRef(value);
  const [oversized, setOversized] = useState(false);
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
  return (
    <>
      <Editor
        height={height}
        path={path}
        keepCurrentModel={false}
        saveViewState={false}
        theme={theme}
        language={language}
        value={value}
        onMount={(editor) => {
          instance.current = editor;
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
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 15,
          accessibilitySupport: "on",
          ariaLabel: t(text("Trình soạn mã nguồn", "Source code editor")),
          automaticLayout: true,
          scrollBeyondLastLine: false,
          padding: { top: 16, bottom: 16 },
        }}
      />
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
    </>
  );
}
