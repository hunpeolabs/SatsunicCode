import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatCode } from "../../apps/web/src/features/workspace/format-code";
class OwnedWorker {
  static latest: OwnedWorker;
  terminated = false;
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  constructor() {
    OwnedWorker.latest = this;
  }
  postMessage() {}
  terminate() {
    this.terminated = true;
  }
}
const request = {
  source: "let a=1",
  language: "javascript",
  cursor: 0,
  tabSize: 4,
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("Worker", OwnedWorker);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("bounded local formatter", () => {
  it("returns valid output and releases its worker", async () => {
    const job = formatCode(request);
    OwnedWorker.latest.onmessage!({
      data: { formatted: "let a = 1;\n", cursorOffset: 0 },
    });
    await expect(job.result).resolves.toEqual({
      formatted: "let a = 1;\n",
      cursorOffset: 0,
    });
    expect(OwnedWorker.latest.terminated).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("cancels obsolete work and ignores late messages", async () => {
    const job = formatCode(request),
      worker = OwnedWorker.latest;
    const rejection = expect(job.result).rejects.toThrow("FORMAT_UNAVAILABLE");
    job.cancel();
    worker.onmessage!({ data: { formatted: "old", cursorOffset: 0 } });
    await rejection;
    expect(worker.terminated).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("terminates a stuck parser after eight seconds", async () => {
    const job = formatCode(request);
    const rejection = expect(job.result).rejects.toThrow("FORMAT_UNAVAILABLE");
    await vi.advanceTimersByTimeAsync(8000);
    await rejection;
    expect(OwnedWorker.latest.terminated).toBe(true);
  });
  it.each([
    null,
    { formatted: "x".repeat(100001), cursorOffset: 0 },
    { formatted: "x", cursorOffset: 20 },
    { error: true },
  ])("rejects invalid or oversized results", async (data) => {
    const job = formatCode(request);
    OwnedWorker.latest.onmessage!({ data });
    await expect(job.result).rejects.toThrow("FORMAT_UNAVAILABLE");
    expect(OwnedWorker.latest.terminated).toBe(true);
  });
});
