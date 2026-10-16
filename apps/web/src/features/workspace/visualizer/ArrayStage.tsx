import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { text, useLanguage } from "../../../i18n";
import { display, type Heap, type TraceEvent } from "./trace";
import { arrayPresentation, consecutivePlayback } from "./array-presentation";

export default function ArrayStage({
  heap,
  object,
  name,
  event,
  pointers,
  playing,
  speed,
  range,
}: {
  heap: Heap;
  object: number;
  name: string;
  event?: TraceEvent;
  pointers: { id: string; name: string; index: number }[];
  playing: boolean;
  speed: number;
  range?: [number, number];
}) {
  const { t } = useLanguage();
  const stage = useRef<HTMLDivElement>(null);
  const previous = useRef<
    { event?: TraceEvent; heap: Heap; object: number } | undefined
  >(undefined);
  const before = previous.current;
  const motion =
    before?.object === object &&
    consecutivePlayback(before.event, event, playing);
  useLayoutEffect(() => {
    if (!motion)
      stage.current
        ?.getAnimations({ subtree: true })
        .forEach((animation) => animation.cancel());
    previous.current = { event, heap, object };
  }, [event, heap, object, motion]);
  const model = arrayPresentation(heap, object, event);
  const markers = pointers
    .filter((p) => p.index < model.cells.length)
    .slice(0, 3)
    .map((p, i, all) => ({
      ...p,
      lane: all.slice(0, i).filter((other) => other.index === p.index).length,
    }));
  const rows = Math.max(1, ...markers.map((p) => p.lane + 1));
  const label =
    event?.kind === "compare"
      ? t(text("So sánh", "Compare"))
      : event?.kind === "write"
        ? t(text("Ghi", "Write"))
        : event?.kind === "read"
          ? t(text("Đọc", "Read"))
          : t(text("Trạng thái", "State"));
  const comparison =
    model.compared.length === 2
      ? [...model.compared].sort((a, b) => a - b)
      : undefined;
  return (
    <div
      ref={stage}
      className="viz-array-stage"
      data-motion={motion ? "true" : "false"}
      style={
        { "--viz-duration": `${Math.min(320, 420 / speed)}ms` } as CSSProperties
      }
    >
      <div className="viz-stage-meta">
        <span title={name || `#${object}`}>
          <b>{name || `#${object}`}</b>
          <span
            className="viz-stage-size"
            title={`${t(text("Độ dài mảng", "Array length"))}: ${heap.length ?? 0}`}
          >
            [{heap.length ?? 0}]
          </span>
        </span>
        <span className="viz-event-tag" data-kind={event?.kind}>
          {label}
        </span>
      </div>
      <div
        className="viz-array"
        aria-label={t(text("Các phần tử mảng", "Array cells"))}
      >
        <div
          className="viz-array-track"
          style={{ width: `${Math.max(1, model.cells.length) * 64 - 8}px` }}
        >
          {comparison && (
            <div
              className="viz-compare-link"
              aria-hidden="true"
              style={{
                left: `${comparison[0]! * 64 + 28}px`,
                width: `${(comparison[1]! - comparison[0]!) * 64}px`,
              }}
            />
          )}
          <div className="viz-array-cells">
            {model.cells.map(({ index, value, active, bottom, height }) => {
              const old =
                motion && active === "write"
                  ? before?.heap.entries[String(index)]
                  : undefined;
              return (
                <div
                  className="viz-cell"
                  key={index}
                  data-active={active}
                  data-range={!!range && index >= range[0] && index <= range[1]}
                >
                  <strong title={display(value)}>{display(value)}</strong>
                  {model.numeric && (
                    <div className="viz-bar-zone" aria-hidden="true">
                      <span
                        className="viz-zero"
                        style={{ bottom: `${model.zero * 100}%` }}
                      />
                      <span
                        className="viz-value-bar"
                        data-negative={typeof value === "number" && value < 0}
                        style={{
                          bottom: `${bottom * 100}%`,
                          height: `${height * 100}%`,
                        }}
                      />
                    </div>
                  )}
                  <span className="viz-index">[{index}]</span>
                  <small className="viz-cell-action sr-only">
                    {active === "compare"
                      ? t(text("So sánh", "Compare"))
                      : active === "write"
                        ? t(text("Ghi", "Write"))
                        : active === "read"
                          ? t(text("Đọc", "Read"))
                          : "\u00a0"}
                  </small>
                  {motion && active && (
                    <span
                      key={`${event!.runId}:${event!.seq}`}
                      className="viz-focus-ring"
                      aria-hidden="true"
                    />
                  )}
                  {old !== undefined && display(old) !== display(value) && (
                    <span
                      key={`write-${event!.seq}`}
                      className="viz-write-before"
                      aria-hidden="true"
                    >
                      {display(old)} →
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div
            className="viz-pointer-track"
            style={{ height: `${rows * 15}px` }}
          >
            {markers.map((p) => (
              <span
                className="viz-pointer"
                key={p.id}
                title={`${p.name} = ${p.index}`}
                style={{
                  transform: `translate(${p.index * 64}px, ${p.lane * 15}px)`,
                }}
              >
                ↑ {p.name} <b>{p.index}</b>
              </span>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">
        {model.numeric
          ? t(
              text(
                "Cột biểu diễn giá trị, đường ngang là số không; thang đo theo các phần tử đang hiển thị. Tối đa ba biến chỉ số được đánh dấu. Xem thêm trong Chi tiết.",
                "Bars show values, the horizontal line is zero; scale follows displayed values. Up to three index variables are marked. Inspect more in Details.",
              ),
            )
          : t(
              text(
                "Các ô hiển thị giá trị đã ghi. Tối đa ba biến chỉ số được đánh dấu. Xem thêm trong Chi tiết.",
                "Cells show recorded values. Up to three index variables are marked. Inspect more in Details.",
              ),
            )}
      </span>
    </div>
  );
}
