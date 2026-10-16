import type { TraceEvent } from "./trace";
/** Translate event templates only; candidate values/source identifiers stay verbatim. */
export function eventExplanation(
  event: TraceEvent | undefined,
  locale: string,
): string | undefined {
  if (!event || locale !== "vi") return event?.detail;
  const s = event.detail;
  const templates: [RegExp, (...parts: string[]) => string][] = [
    [/^Set (.+) to (.+)\.$/, (name, value) => `Gán ${value} cho ${name}.`],
    [
      /^Update (.+) from (.+) to (.+)\.$/,
      (name, before, after) => `Đổi ${name} từ ${before} thành ${after}.`,
    ],
    [/^Read (.+) = (.+)\.$/, (where, value) => `Đọc ${where} = ${value}.`],
    [/^Write (.+) to (.+)\.$/, (value, where) => `Ghi ${value} vào ${where}.`],
    [
      /^Compare (.+): (.+)\.$/,
      (comparison, result) => `So sánh ${comparison}: ${result}.`,
    ],
    [/^Call (.+)\.$/, (call) => `Gọi ${call}.`],
    [/^Return (.+) from (.+)\.$/, (value, name) => `${name} trả về ${value}.`],
    [/^Return expression = (.+)\.$/, (value) => `Giá trị trả về = ${value}.`],
    [/^Execute line (\d+)\.$/, (line) => `Thực thi dòng ${line}.`],
    [
      /^Check condition on line (\d+)\.$/,
      (line) => `Kiểm tra điều kiện ở dòng ${line}.`,
    ],
    [
      /^Enter loop on line (\d+)\.$/,
      (line) => `Bắt đầu lượt lặp ở dòng ${line}.`,
    ],
    [/^Completed: (.+)\.$/, (value) => `Đã chạy xong: ${value}.`],
    [/^Remove (.+)\.$/, (where) => `Xóa ${where}.`],
  ];
  for (const [pattern, translate] of templates) {
    const match = s.match(pattern);
    if (match) return translate(...match.slice(1));
  }
  if (s === "Append console output.") return "Ghi đầu ra vào console.";
  return `Chi tiết thực thi: ${s}`;
}
