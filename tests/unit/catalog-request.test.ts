import { afterEach, expect, test, vi } from "vitest";
import {
  catalogRequest,
  catalogAccessDenied,
} from "../../apps/web/src/studio/catalog-request";
afterEach(() => vi.useRealTimers());
test("settled requests clear deadline and preserve result", async () => {
  vi.useFakeTimers();
  await expect(catalogRequest(Promise.resolve(4))).resolves.toBe(4);
  expect(vi.getTimerCount()).toBe(0);
});
test("original denial preserved and timer cleared", async () => {
  vi.useFakeTimers();
  const error = { code: "permission-denied" };
  await expect(catalogRequest(Promise.reject(error))).rejects.toBe(error);
  expect(vi.getTimerCount()).toBe(0);
  expect(catalogAccessDenied(error)).toBe(true);
  expect(catalogAccessDenied(null)).toBe(false);
  expect(catalogAccessDenied({ code: "unavailable" })).toBe(false);
});
test("timeout rejects once; late success cannot replace failure", async () => {
  vi.useFakeTimers();
  let finish!: (value: number) => void;
  const pending = catalogRequest(
    new Promise<number>((resolve) => {
      finish = resolve;
    }),
    100,
  );
  const assertion = expect(pending).rejects.toMatchObject({
    code: "deadline-exceeded",
  });
  await vi.advanceTimersByTimeAsync(101);
  await assertion;
  finish(42);
  await expect(pending).rejects.toMatchObject({ code: "deadline-exceeded" });
  expect(vi.getTimerCount()).toBe(0);
});
