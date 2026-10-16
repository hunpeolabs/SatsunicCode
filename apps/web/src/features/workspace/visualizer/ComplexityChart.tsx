import { useState } from "react";
import { text, useLanguage } from "../../../i18n";
const curves = [
  "O(1)",
  "O(log n)",
  "O(n)",
  "O(n log n)",
  "O(n²)",
  "O(2ⁿ)",
  "O(n!)",
];
function logGrowth(i: number, n: number): number {
  switch (i) {
    case 0:
      return 0;
    case 1:
      return Math.log(Math.max(1, Math.log2(n)));
    case 2:
      return Math.log(n);
    case 3:
      return Math.log(Math.max(1, n * Math.log2(n)));
    case 4:
      return 2 * Math.log(n);
    case 5:
      return n * Math.LN2;
    default: {
      let sum = 0;
      for (let x = 2; x <= n; x++) sum += Math.log(x);
      return sum;
    }
  }
}
export default function ComplexityChart({
  estimate,
}: {
  estimate: string | null;
}) {
  const { t } = useLanguage();
  const [max, setMax] = useState(16),
    [log, setLog] = useState(true),
    [visible, setVisible] = useState(curves);
  const ceiling = Math.max(
    1,
    ...curves.map((c, i) => (visible.includes(c) ? logGrowth(i, max) : 0)),
  );
  return (
    <div className="viz-chart">
      <div className="viz-controls">
        <label>
          {t(text("Kích thước minh họa", "Illustrative input size"))}{" "}
          <input
            aria-label={t(
              text("Kích thước minh họa", "Illustrative input size"),
            )}
            type="range"
            min="2"
            max="64"
            value={max}
            onChange={(e) => setMax(Number(e.target.value))}
          />{" "}
          {max}
        </label>
        <label>
          <input
            type="checkbox"
            checked={log}
            onChange={(e) => setLog(e.target.checked)}
          />
          {t(text("Thang log", "Log scale"))}
        </label>
      </div>
      <fieldset>
        <legend>{t(text("Đường tham chiếu", "Reference curves"))}</legend>
        {curves.map((c, i) => (
          <label key={c}>
            <input
              type="checkbox"
              checked={visible.includes(c)}
              onChange={() =>
                setVisible((v) =>
                  v.includes(c) ? v.filter((x) => x !== c) : [...v, c],
                )
              }
            />{" "}
            <span className={`viz-curve curve-${i}`}>
              {c}
              {c === estimate ? " ★" : ""}
            </span>
          </label>
        ))}
      </fieldset>
      <svg
        viewBox="0 0 600 220"
        role="img"
        aria-label={t(
          text(
            "Đồ thị tăng trưởng lý thuyết chuẩn hóa",
            "Normalized theoretical growth chart",
          ),
        )}
      >
        <path d="M50 15V180H575" fill="none" stroke="currentColor" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x="43" y={184 - 160 * v} textAnchor="end">
            {v}
          </text>
        ))}
        <text x="50" y="198">
          1
        </text>
        <text x="560" y="198">
          {max}
        </text>
        <text x="270" y="216">
          {t(text("Kích thước đầu vào", "Input size"))}
        </text>
        {curves.map(
          (c, i) =>
            visible.includes(c) && (
              <path
                key={c}
                className={`curve-${i}`}
                fill="none"
                strokeWidth={c === estimate ? 4 : 2}
                strokeDasharray={i % 2 ? "5 3" : undefined}
                d={Array.from({ length: max }, (_, k) => {
                  const n = k + 1,
                    l = logGrowth(i, n);
                  const softplus = (v: number) =>
                    v > 30 ? v : Math.log1p(Math.exp(v));
                  const y = log
                    ? softplus(l) / softplus(ceiling)
                    : Math.exp(l - ceiling);
                  return `${k ? "L" : "M"}${50 + (520 * k) / (max - 1)},${180 - 160 * y}`;
                }).join(" ")}
              />
            ),
        )}
      </svg>
      <p>
        {t(
          text(
            "Trục Y: tăng trưởng lý thuyết chuẩn hóa (0–1), theo thang đã chọn. Các đường chỉ minh họa, không phải thời gian chạy đo được. Đổi kích thước không chạy lại mã.",
            "Y-axis: normalized theoretical growth (0–1), on the selected scale. Curves are illustrative, not measured runtime. Changing input size does not run your code.",
          ),
        )}
      </p>
    </div>
  );
}
