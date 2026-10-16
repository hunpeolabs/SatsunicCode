export type FormatResult = { formatted: string; cursorOffset: number };
export function formatCode(request: {
  source: string;
  language: string;
  cursor: number;
  tabSize: number;
}) {
  const worker = new Worker(
    new URL("./format-code.worker.ts", import.meta.url),
    { type: "module" },
  );
  let cancel = () => {};
  const result = new Promise<FormatResult>((resolve, reject) => {
    const finish = (value?: FormatResult) => {
      clearTimeout(timer);
      worker.terminate();
      if (value) resolve(value);
      else reject(new Error("FORMAT_UNAVAILABLE"));
    };
    const timer = setTimeout(() => finish(), 8000);
    cancel = () => finish();
    worker.onerror = () => finish();
    worker.onmessage = ({ data }: MessageEvent<Partial<FormatResult>>) => {
      if (
        data &&
        typeof data === "object" &&
        typeof data.formatted === "string" &&
        data.formatted.length <= 100000 &&
        Number.isInteger(data.cursorOffset) &&
        data.cursorOffset! >= 0 &&
        data.cursorOffset! <= data.formatted.length
      )
        finish(data as FormatResult);
      else finish();
    };
    worker.postMessage(request);
  });
  return { result, cancel: () => cancel() };
}
