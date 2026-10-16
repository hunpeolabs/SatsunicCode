import type { HighlightChannel } from "./visualizer/editor-integration";
import { LoadingState } from "../../components/LoadingRegion";
import { Component, lazy, Suspense, type ReactNode } from "react";
import { text, useLanguage } from "../../i18n";
import SourceLine from "./visualizer/SourceLine";
const Monaco = lazy(() => import("../CodeEditor"));
type Props = {
  value: string;
  language: string;
  onChange: (value: string | undefined) => boolean | void;
  readOnly: boolean;
  path?: string;
  height?: string;
  traceChannel?: HighlightChannel;
  workspace?: boolean;
};
class EditorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export default function RecoverableCodeEditor(props: Props) {
  const { t } = useLanguage();
  const textarea = (
    <>
      {props.traceChannel && <SourceLine channel={props.traceChannel} />}
      <textarea
        className="code-input"
        aria-label={t(text("Mã của bạn", "Your source code"))}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        maxLength={100000}
        value={props.value}
        readOnly={props.readOnly}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </>
  );
  return (
    <EditorBoundary
      fallback={
        <>
          <p role="status">
            {t(
              text(
                "Chưa tải được editor. Bạn có thể tiếp tục trong ô nhập mã; bản nháp được giữ nguyên.",
                "The editor could not load. Continue in the code textarea; your draft is preserved.",
              ),
            )}
          </p>
          {textarea}
        </>
      }
    >
      <Suspense
        fallback={
          <>
            <LoadingState label={text("Đang tải editor…", "Loading editor…")} />
            <p>
              {t(
                text(
                  "Đang tải editor. Bạn có thể viết mã trong ô nhập bên dưới.",
                  "Loading editor. You can write code in the textarea below.",
                ),
              )}
            </p>
            {textarea}
          </>
        }
      >
        <Monaco {...props} />
      </Suspense>
    </EditorBoundary>
  );
}
