import { useState } from "react";
import type { DsaPublicArtifact, PublicText, SemanticPublicArtifact } from "../../../../../content/original/dsa/public-index-contract";
import { text, useLanguage } from "../../i18n";

const RESOURCE_LABELS: Record<keyof SemanticPublicArtifact["resources"], PublicText> = {
  actions: text("Thao tác trong mỗi trường hợp", "Actions per case"),
  callbackEvents: text("Lần gọi callback", "Callback events"),
  registeredTimers: text("Bộ hẹn giờ được đăng ký", "Registered timers"),
  activeTimers: text("Bộ hẹn giờ đang chờ", "Active timers"),
  pendingTasks: text("Tác vụ Promise đang chờ", "Pending Promise tasks"),
  horizonMs: text("Mốc thời gian tối đa (ms)", "Maximum clock time (ms)"),
  delayMs: text("Độ trễ tối đa (ms)", "Maximum delay (ms)"),
  arrayLength: text("Phần tử trong mảng", "Array elements"),
  objectProperties: text("Thuộc tính trong đối tượng", "Object properties"),
  depth: text("Độ sâu dữ liệu", "Value depth"),
  valueNodes: text("Nút dữ liệu", "Value nodes"),
  stringUnits: text("Độ dài chuỗi (đơn vị UTF-16)", "String length (UTF-16 units)"),
  callArguments: text("Đối số trong mỗi lời gọi", "Arguments per call"),
  callbackArity: text("Số tham số của callback", "Callback arity"),
  observedBytes: text("Kích thước kết quả quan sát (byte)", "Observation size (bytes)"),
  observedNodes: text("Nút trong kết quả quan sát", "Observation nodes"),
  observedDepth: text("Độ sâu kết quả quan sát", "Observation depth"),
};
export function DsaSolutionContent({ artifact }: { artifact: DsaPublicArtifact }) {
  const { t } = useLanguage();
  return <section><h2>{t(text("Lời giải", "Solution"))}</h2><p className="dsa-review-prose">{t(artifact.solution)}</p></section>;
}
export default function DsaProblemContent({ artifact }: { artifact: DsaPublicArtifact }) {
  const { t, locale } = useLanguage();
  const [shownHints, setShownHints] = useState(0);
  const native = artifact.interface === "js-semantics-v1";
  const entryLabel = native && artifact.entrypoint.kind === "class" ? text("Lớp cần viết", "Class to implement")
    : native && artifact.entrypoint.kind === "prototype" ? text("Hàm cài đặt prototype", "Prototype installer")
      : native && artifact.entrypoint.kind === "generator" ? text("Hàm sinh cần viết", "Generator to implement")
        : text("Hàm cần viết", "Function to implement");
  return <article className="dsa-review-content">
    <h2>{t(text("Đề bài", "Problem"))}</h2>
    <p className="dsa-review-prose">{t(artifact.statement)}</p>
    <h3>{t(entryLabel)}</h3>
    <pre tabIndex={0} aria-label={t(entryLabel)}><code>{native ? artifact.entrypoint.signature : "solve(data)"}</code></pre>
    <h3>{t(text("Giới hạn", "Constraints"))}</h3>
    <p className="dsa-review-prose">{t(artifact.constraints)}</p>
    {native && <details><summary>{t(text("Giới hạn thực thi", "Execution limits"))}</summary>
      <dl className="dsa-review-resources">{(Object.keys(RESOURCE_LABELS) as (keyof typeof RESOURCE_LABELS)[]).map(key => <div key={key}>
        <dt>{t(RESOURCE_LABELS[key])}</dt><dd>{new Intl.NumberFormat(locale).format(artifact.resources[key])}</dd>
      </div>)}</dl>
    </details>}
    <h3>{t(text("Ví dụ", "Examples"))}</h3>
    {artifact.interface === "json-solve-v1" ? artifact.examples.map((example, index) => <section className="dsa-review-example" key={index}
      aria-label={t(text(`Ví dụ ${index + 1}`, `Example ${index + 1}`))}>
      <h4>{t(text(`Ví dụ ${index + 1}`, `Example ${index + 1}`))}</h4>
      <h5>{t(text("Đầu vào", "Input"))}</h5><pre tabIndex={0} aria-label={t(text("Đầu vào", "Input"))} data-dsa-example="input"><code>{JSON.stringify(example.input, null, 2)}</code></pre>
      <h5>{t(text("Kết quả", "Output"))}</h5><pre tabIndex={0} aria-label={t(text("Kết quả", "Output"))} data-dsa-example="output"><code>{JSON.stringify(example.output, null, 2)}</code></pre>
    </section>) : artifact.examples.map((example, index) => <section className="dsa-review-example" key={index}
      aria-label={t(text(`Ví dụ ${index + 1}`, `Example ${index + 1}`))}>
      <h4>{t(text(`Ví dụ ${index + 1}`, `Example ${index + 1}`))}</h4>
      <h5>{t(text("Chuẩn bị", "Setup"))}</h5><pre tabIndex={0} aria-label={t(text("Chuẩn bị", "Setup"))}><code>{t(example.setup)}</code></pre>
      <h5>{t(text("Lời gọi", "Calls"))}</h5><pre tabIndex={0} aria-label={t(text("Lời gọi", "Calls"))}><code>{t(example.calls)}</code></pre>
      <h5>{t(text("Kết quả quan sát", "Observed result"))}</h5><pre tabIndex={0} aria-label={t(text("Kết quả quan sát", "Observed result"))}><code>{t(example.observed)}</code></pre>
    </section>)}
    <h3>{t(text("Gợi ý", "Hints"))}</h3>
    <ol aria-live="polite">{artifact.hints.slice(0, shownHints).map((hint, index) => <li key={index}>{t(hint)}</li>)}</ol>
    <button type="button" disabled={shownHints === artifact.hints.length} onClick={() => setShownHints(value => Math.min(value + 1, artifact.hints.length))}>
      {t(shownHints === artifact.hints.length ? text("Đã hiện tất cả gợi ý", "All hints shown") : text("Xem gợi ý tiếp theo", "Show next hint"))}
    </button>
  </article>;
}
