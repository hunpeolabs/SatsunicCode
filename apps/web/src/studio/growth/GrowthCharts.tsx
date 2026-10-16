import type { ReactNode } from "react";
import { useId } from "react";
import { useWords } from "../ui";
import styles from "./growth.module.css";
export { styles };
export function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      {note && <p className={styles.muted}>{note}</p>}
      {children}
    </section>
  );
}
export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: string;
}) {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}
export function DataTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  const { w } = useWords();
  return (
    <div
      className={styles.table}
      tabIndex={0}
      role="region"
      aria-label={headers.join(", ")}
    >
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r, i) => (
              <tr key={i}>
                {r.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={headers.length}>
                {w("Chưa có dữ liệu", "No data yet")}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export function LineChart({
  title,
  values,
}: {
  title: string;
  values: { label: string; value: number }[];
}) {
  const id = useId(),
    { w } = useWords(),
    peak = Math.max(1, ...values.map((v) => v.value)),
    ticks = Math.min(4, peak),
    max = Math.ceil(peak / ticks) * ticks,
    step = 510 / Math.max(1, values.length - 1);
  return (
    <>
      <svg
        className={styles.chart}
        viewBox="0 0 580 240"
        role="img"
        aria-labelledby={id}
      >
        <title id={id}>{title}</title>
        {Array.from({ length: ticks + 1 }, (_, i) => i).map((i) => (
          <g key={i}>
            <line
              x1="48"
              x2="560"
              y1={200 - (i * 176) / ticks}
              y2={200 - (i * 176) / ticks}
            />
            <text x="40" y={204 - (i * 176) / ticks} textAnchor="end">
              {Math.round((max * i) / ticks)}
            </text>
          </g>
        ))}
        <polyline
          points={values
            .map((v, i) => `${48 + i * step},${200 - (v.value / max) * 176}`)
            .join(" ")}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
        />
        {values
          .filter(
            (_, i) =>
              i === 0 ||
              i === values.length - 1 ||
              i % Math.max(1, Math.ceil(values.length / 4)) === 0,
          )
          .map((v) => (
            <text
              key={v.label}
              x={48 + values.indexOf(v) * step}
              y="226"
              textAnchor="middle"
            >
              {v.label.slice(5)}
            </text>
          ))}
      </svg>
      <details>
        <summary>{w("Xem số liệu", "View data")}</summary>
        <DataTable
          headers={[w("Ngày", "Date"), title]}
          rows={values.map((v) => [v.label, v.value])}
        />
      </details>
    </>
  );
}
export function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={styles.bars}>
      {items.map((r, i) => (
        <div className={styles.bar} key={i}>
          <span>{r.label}</span>
          <span aria-hidden="true" className={styles.track}>
            <i style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <b>{r.value}</b>
        </div>
      ))}
    </div>
  );
}
