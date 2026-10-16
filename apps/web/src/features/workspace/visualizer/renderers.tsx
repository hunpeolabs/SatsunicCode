import { useState } from "react";
import ArrayStage from "./ArrayStage";
import { text, useLanguage } from "../../../i18n";
import { display, type State, type TraceEvent } from "./trace";
export function Variables({ state }: { state: State }) {
  const { t } = useLanguage();
  return (
    <div className="viz-frames">
      {state.frames
        .filter(
          (f) =>
            f.id !== 0 ||
            Object.keys(f.locals).some(
              (k) =>
                ![
                  "Math",
                  "console",
                  "Error",
                  "undefined",
                  "NaN",
                  "Infinity",
                ].includes(k.split(" · ")[0]!) &&
                !(
                  f.locals[k] &&
                  typeof f.locals[k] === "object" &&
                  "special" in f.locals[k]!
                ),
            ),
        )
        .slice(-32)
        .map((f) => (
          <section key={f.id}>
            <h3>
              {f.name} <small>#{f.id}</small>
            </h3>
            <dl>
              {Object.entries(f.locals)
                .slice(0, 100)
                .filter(
                  ([, v]) =>
                    !(
                      v &&
                      typeof v === "object" &&
                      "special" in v &&
                      v.special.startsWith("[")
                    ),
                )
                .map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{display(value)}</dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      <details>
        <summary>
          {t(text("Đối tượng và tham chiếu", "Objects and references"))}
        </summary>
        {Object.entries(state.heap)
          .slice(0, 100)
          .map(([id, h]) => (
            <pre key={id}>
              #{id} {h.kind}
              {"\n"}
              {Object.entries(h.entries)
                .slice(0, 100)
                .map(([k, v]) => `${k}: ${display(v)}`)
                .join("\n")}
            </pre>
          ))}
        <p>
          {t(
            text(
              "Hiển thị 32 khung gọi gần nhất, tối đa 100 biến mỗi khung, 100 đối tượng và 100 thuộc tính mỗi đối tượng. Bộ chọn mảng hiển thị tối đa 100 mảng.",
              "Showing the latest 32 call frames, up to 100 variables per frame, 100 objects and 100 properties per object. The array selector lists up to 100 arrays.",
            ),
          )}
        </p>
      </details>
    </div>
  );
}
export type RendererProps = {
  state: State;
  compact?: boolean;
  playing?: boolean;
  speed?: number;
  event?: TraceEvent;
  selected: string;
  onSelect(value: string): void;
};
export function ExecutionView({
  compact = false,
  playing = false,
  speed = 1,
  state,
  event,
  selected,
  onSelect,
}: RendererProps) {
  const { t } = useLanguage();
  const arrays = Object.entries(state.heap)
    .filter(([, h]) => h.kind === "array")
    .slice(0, 100);
  const id = arrays.some(([id]) => id === selected) ? selected : arrays[0]?.[0];
  const h = id ? state.heap[id] : undefined;
  const names = (objectId: string) =>
    state.frames
      .flatMap((f) =>
        Object.entries(f.locals)
          .slice(0, 100)
          .filter(
            ([, v]) =>
              v &&
              typeof v === "object" &&
              "ref" in v &&
              String(v.ref) === objectId,
          )
          .map(([k]) => k.split(" · ")[0]),
      )
      .join(", ");
  const pointers = state.frames
    .slice(-1)
    .flatMap((f) =>
      Object.entries(f.locals).filter(
        ([, v]) =>
          typeof v === "number" &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < (h?.length ?? 0),
      ),
    );
  const [rangeStart, setRangeStart] = useState(""),
    [rangeEnd, setRangeEnd] = useState("");
  const integers = Object.entries(state.frames.at(-1)?.locals ?? {})
    .filter(([, v]) => typeof v === "number" && Number.isInteger(v))
    .slice(0, 100);
  const start = integers.find(([name]) => name === rangeStart)?.[1],
    end = integers.find(([name]) => name === rangeEnd)?.[1];
  const hasRange =
    typeof start === "number" && typeof end === "number" && start <= end;
  return (
    <div>
      {(arrays.length > 1 || (!compact && arrays.length > 0)) && (
        <label>
          {t(text("Mảng đang xem", "Array to visualize"))}{" "}
          <select value={id} onChange={(e) => onSelect(e.target.value)}>
            {arrays.map(([id]) => (
              <option key={id} value={id}>
                #{id} {names(id)}
              </option>
            ))}
          </select>
        </label>
      )}
      {h && !compact && (
        <details className="viz-markers">
          <summary>
            {t(text("Đánh dấu khoảng (tùy chọn)", "Range markers (optional)"))}
          </summary>
          <p>
            {t(
              text(
                "Chọn hai biến chỉ số từ bước hiện tại. Khoảng hiển thị theo giá trị đã ghi, không suy đoán thuật toán.",
                "Choose two index variables from this step. The range follows recorded values, not an inferred algorithm.",
              ),
            )}
          </p>
          <label>
            {t(text("Đầu khoảng", "Range start"))}
            <select
              aria-label={t(text("Đầu khoảng", "Range start"))}
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
            >
              <option value="">—</option>
              {integers.map(([k]) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t(text("Cuối khoảng", "Range end"))}
            <select
              aria-label={t(text("Cuối khoảng", "Range end"))}
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
            >
              <option value="">—</option>
              {integers.map(([k]) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {hasRange && (
            <p>
              {t(text("Khoảng đã chọn", "Selected range"))}: [{String(start)},{" "}
              {String(end)}]
            </p>
          )}
        </details>
      )}
      {h ? (
        <>
          <ArrayStage
            heap={h}
            object={Number(id)}
            name={names(id!)}
            event={event}
            playing={playing}
            speed={speed}
            pointers={pointers.map(([name, value]) => ({
              id: `${state.frames.at(-1)?.id}:${name}`,
              name: name.split(" · ")[0]!,
              index: value as number,
            }))}
            range={hasRange ? [start as number, end as number] : undefined}
          />
          {!h.length && <p>{t(text("Mảng rỗng", "Empty array"))}</p>}
          {(h.length ?? 0) > 100 && (
            <p>
              {t(
                text(
                  "Hiển thị 100 phần tử đầu. Dữ liệu còn lại có trong trace.",
                  "Showing the first 100 cells. The remaining data is retained in the trace.",
                ),
              )}
            </p>
          )}
          <p className={compact ? "sr-only" : "viz-note"}>
            {t(
              text(
                "Mũi tên là biến số nguyên trùng chỉ số tại bước này; không tự suy đoán vùng tìm kiếm.",
                "Arrows show integer variables matching an index at this step; no search range is inferred.",
              ),
            )}
          </p>
        </>
      ) : (
        <p>
          {t(
            text(
              "Chọn bước để xem biến và lời gọi hàm.",
              "Select a step to inspect variables and function calls.",
            ),
          )}
        </p>
      )}
      {(!compact || !h) && <Variables state={state} />}
      {!compact && state.output.length > 0 && (
        <pre aria-label={t(text("Đầu ra trace", "Trace output"))}>
          {state.output.join("\n")}
        </pre>
      )}
    </div>
  );
}
