import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { text, useLanguage } from "../../../i18n";
import WorkspaceIcon from "../WorkspaceIcon";
import { HighlightChannel } from "./editor-integration";
import type { Selection } from "./workspace-adapter";
import "./visualizer.css";
const Panel = lazy(() => import("./VisualizerPanel"));
class PanelBoundary extends Component<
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
export default function VisualizerDock({
  source,
  language,
  selection,
  cases,
  renderEditor,
}: {
  source: string;
  language: string;
  selection: Selection;
  cases?: ReactNode;
  renderEditor(channel: HighlightChannel): ReactNode;
}) {
  const { t } = useLanguage(),
    id = useId();
  const [channel] = useState(() => new HighlightChannel());
  const [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [maximize, setMaximize] = useState(false);
  const [height, setHeight] = useState(() => {
    try {
      const v = Number(
        localStorage.getItem("feedcode.visualizer.height.compact.v2"),
      );
      return v >= 20 && v <= 75 ? v : 28;
    } catch {
      return 28;
    }
  });
  const root = useRef<HTMLDivElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    channel.set(null);
  }, [source, selection.inputId, language, channel]);
  useEffect(() => {
    try {
      localStorage.setItem(
        "feedcode.visualizer.height.compact.v2",
        String(height),
      );
    } catch {
      /* optional preference */
    }
  }, [height]);
  const resize = (v: number) => {
    setMaximize(false);
    setHeight(Math.max(20, Math.min(75, v)));
  };
  const close = () => {
    channel.set(null);
    setOpen(false);
    toggle.current?.focus();
  };
  return (
    <div
      ref={root}
      className="viz-dock"
      data-open={open}
      style={{ "--viz-height": `${maximize ? 75 : height}%` } as CSSProperties}
    >
      <aside
        className="viz-rail"
        aria-label={t(text("Công cụ editor", "Editor tools"))}
      >
        <button
          ref={toggle}
          type="button"
          className="workspace-icon-control"
          title="Visualizer"
          data-tooltip="Visualizer"
          aria-label="Visualizer"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            if (open) close();
            else {
              setOpen(true);
              setCollapsed(false);
            }
          }}
        >
          <WorkspaceIcon name="visualizer" />
          <span className="sr-only">Visualizer</span>
        </button>
      </aside>
      <div className="viz-editor">{renderEditor(channel)}</div>
      {open && (
        <div
          id={id}
          className={`viz-bottom${collapsed ? " is-collapsed" : ""}`}
        >
          {!collapsed && (
            <div
              role="separator"
              aria-label={t(
                text("Điều chỉnh chiều cao Visualizer", "Resize Visualizer"),
              )}
              aria-orientation="horizontal"
              aria-valuemin={20}
              aria-valuemax={75}
              aria-valuenow={maximize ? 75 : height}
              tabIndex={0}
              className="viz-resize"
              onKeyDown={(e) => {
                if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
                  e.preventDefault();
                  resize(
                    e.key === "Home"
                      ? 20
                      : e.key === "End"
                        ? 75
                        : height + (e.key === "ArrowUp" ? 5 : -5),
                  );
                }
              }}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.preventDefault();
                }
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const box = root.current?.getBoundingClientRect();
                if (box) resize(((box.bottom - e.clientY) / box.height) * 100);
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
          )}
          <PanelBoundary
            fallback={
              <p role="alert">
                {t(
                  text(
                    "Chưa tải được Visualizer. Đóng panel để tiếp tục viết mã; tải lại trang khi muốn thử lại.",
                    "Visualizer could not load. Close the panel to continue editing; reload the page to retry.",
                  ),
                )}
              </p>
            }
          >
            <Suspense
              fallback={
                <p role="status">
                  {t(text("Đang tải Visualizer…", "Loading Visualizer…"))}
                </p>
              }
            >
              <Panel
                source={source}
                language={language}
                selection={selection}
                channel={channel}
                collapsed={collapsed}
                maximize={maximize}
                close={close}
                collapse={() => setCollapsed((v) => !v)}
                expand={() => {
                  setCollapsed(false);
                  setMaximize((v) => !v);
                }}
                cases={cases}
              />
            </Suspense>
          </PanelBoundary>
        </div>
      )}
    </div>
  );
}
