import { afterEach, describe, expect, it, vi } from "vitest";
import {
  accountRead,
  accountReadDenied,
  accountReadMessage,
} from "../../apps/web/src/features/learner/account-read";
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("account reads", () => {
  it("returns the source value and releases its deadline", async () => {
    vi.useFakeTimers();
    expect(await accountRead(async () => ({ count: 0 }))).toEqual({ count: 0 });
    await Promise.resolve();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("bounds a hanging read and ignores a late success", async () => {
    vi.useFakeTimers();
    let finish!: (value: string) => void;
    const result = accountRead(
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
      25,
    );
    const assertion = expect(result).rejects.toEqual({
      code: "account/timeout",
    });
    await vi.advanceTimersByTimeAsync(25);
    await assertion;
    finish("late private response");
    await expect(result).rejects.toEqual({ code: "account/timeout" });
  });
  it("does not start a request when known offline", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const loader = vi.fn();
    await expect(accountRead(loader)).rejects.toEqual({
      code: "account/offline",
    });
    expect(loader).not.toHaveBeenCalled();
  });
  it("retains source failures and handles synchronous loader throws", async () => {
    const error = { code: "functions/permission-denied" };
    await expect(
      accountRead(() => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(accountReadDenied(error)).toBe(true);
    expect(accountReadDenied({ code: "firestore/unauthenticated" })).toBe(true);
    expect(accountReadDenied({ code: "functions/unavailable" })).toBe(false);
  });
  it.each([
    null,
    {},
    { code: 500 },
    { code: "toString" },
    { message: "SECRET internal traceback", code: "functions/internal" },
    { name: "ZodError" },
  ])("does not expose raw or mutation-specific errors: %j", (error) => {
    expect(accountReadMessage(error, false)).toBe(
      "Your data could not be loaded. Try again later.",
    );
    expect(accountReadMessage(error, true)).toBe(
      "Chưa tải được dữ liệu. Thử lại sau.",
    );
  });
});

it("rejects incomplete progress instead of inventing empty arrays or zero", async () => {
  const { accountProgressSchema } =
    await import("../../apps/web/src/features/learner/account-read");
  expect(accountProgressSchema.safeParse({}).success).toBe(false);
  expect(
    accountProgressSchema.safeParse({
      activePlan: null,
      statuses: {},
      resume: null,
      drafts: [],
      saved: [],
    }).success,
  ).toBe(true);
  expect(
    accountProgressSchema.safeParse({
      activePlan: null,
      statuses: { a: "ACCEPTED" },
      resume: null,
      drafts: [],
      saved: [],
    }).success,
  ).toBe(false);
});
