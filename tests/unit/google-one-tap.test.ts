import { beforeEach, afterEach, expect, test, vi } from "vitest";
import type { Auth } from "firebase/auth";
const mocks = vi.hoisted(() => ({
  exchange: vi.fn(),
  popup: vi.fn(),
  parameters: vi.fn(),
  credential: vi.fn((value: string) => ({ idToken: value })),
}));
vi.mock("firebase/auth", () => ({
  GoogleAuthProvider: class {
    static credential = mocks.credential;
    setCustomParameters = mocks.parameters;
  },
  signInWithPopup: mocks.popup,
  signInWithCredential: mocks.exchange,
}));
import {
  startGoogleOneTap,
  startGooglePopup,
  stopGoogleAutoSignIn,
} from "../../apps/web/src/google-one-tap";
const auth = {
  app: { options: { projectId: "satsuniccode" } },
  emulatorConfig: null,
} as unknown as Auth;
const client = "295420145391-unit-test.apps.googleusercontent.com";
let callback: (r: { credential: string }) => void;
const gis = {
  initialize: vi.fn((o: { callback: typeof callback }) => {
    callback = o.callback;
  }),
  prompt: vi.fn(),
  cancel: vi.fn(),
  disableAutoSelect: vi.fn(),
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.exchange.mockResolvedValue({ user: { uid: "unit-only" } });
  vi.stubGlobal("window", { google: { accounts: { id: gis } } });
});
afterEach(() => {
  vi.unstubAllGlobals();
});
test("rejects emulator, unrelated project and foreign public client before loading GIS", async () => {
  for (const [a, c] of [
    [{ app: { options: { projectId: "demo-satsuniccode" } } }, client],
    [auth, "123-foreign.apps.googleusercontent.com"],
  ] as const)
    await expect(startGoogleOneTap(a as Auth, c, vi.fn())).rejects.toThrow(
      "BLOCKED_EXTERNAL",
    );
  expect(gis.initialize).not.toHaveBeenCalled();
});
test("exchanges a unit-only credential once and suppresses callback after cleanup", async () => {
  const stop = await startGoogleOneTap(auth, client, vi.fn());
  callback({ credential: "synthetic-unit-token" });
  callback({ credential: "synthetic-unit-token" });
  expect(mocks.exchange).toHaveBeenCalledTimes(1);
  stop();
  callback({ credential: "synthetic-unit-token" });
  expect(mocks.exchange).toHaveBeenCalledTimes(1);
  expect(gis.cancel).toHaveBeenCalledOnce();
});
test("abort before activation prevents prompt and credentials", async () => {
  const abort = new AbortController();
  abort.abort();
  await startGoogleOneTap(auth, client, vi.fn(), abort.signal);
  expect(gis.prompt).not.toHaveBeenCalled();
});
test("abort while active cancels prompt and rejects late credential callback", async () => {
  const abort = new AbortController();
  await startGoogleOneTap(auth, client, vi.fn(), abort.signal);
  abort.abort();
  callback({ credential: "synthetic-unit-token" });
  expect(mocks.exchange).not.toHaveBeenCalled();
  expect(gis.cancel).toHaveBeenCalledOnce();
});
test("exchange failure reports safe error and allows retry without leaking token", async () => {
  mocks.exchange.mockRejectedValue(new Error("unit provider failure"));
  const error = vi.fn();
  const stop = await startGoogleOneTap(auth, client, error);
  callback({ credential: "synthetic-unit-token" });
  await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
  stop();
});
test("sign-out cancels Google prompt and disables automatic re-selection", () => {
  stopGoogleAutoSignIn();
  expect(gis.cancel).toHaveBeenCalledOnce();
  expect(gis.disableAutoSelect).toHaveBeenCalledOnce();
});

test("single loader survives cancelled mount without activating stale prompt", async () => {
  const appended: {
    onload: null | (() => void);
    onerror: null | (() => void);
  }[] = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    createElement: () => ({ onload: null, onerror: null, remove: vi.fn() }),
    head: { appendChild: (s: (typeof appended)[number]) => appended.push(s) },
  });
  const aborted = new AbortController();
  const stale = startGoogleOneTap(auth, client, vi.fn(), aborted.signal);
  const fresh = startGoogleOneTap(auth, client, vi.fn());
  expect(appended).toHaveLength(1);
  aborted.abort();
  vi.stubGlobal("window", { google: { accounts: { id: gis } } });
  appended[0]!.onload!();
  await stale;
  const stop = await fresh;
  expect(gis.initialize).toHaveBeenCalledOnce();
  expect(gis.prompt).toHaveBeenCalledOnce();
  stop();
});

test("GIS load timeout is bounded and next attempt creates a fresh script", async () => {
  vi.resetModules();
  vi.useFakeTimers();
  try {
    const adapter = await import("../../apps/web/src/google-one-tap");
    const scripts: {
      onerror: null | (() => void);
      remove: ReturnType<typeof vi.fn>;
    }[] = [];
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {
      createElement: () => ({ onload: null, onerror: null, remove: vi.fn() }),
      head: { appendChild: (s: (typeof scripts)[number]) => scripts.push(s) },
    });
    const first = adapter.startGoogleOneTap(auth, client, vi.fn());
    const rejected = expect(first).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(15000);
    await rejected;
    expect(scripts[0]!.remove).toHaveBeenCalledOnce();
    const second = adapter.startGoogleOneTap(auth, client, vi.fn());
    const retry = expect(second).rejects.toThrow("unavailable");
    expect(scripts).toHaveLength(2);
    scripts[1]!.onerror!();
    await retry;
  } finally {
    vi.useRealTimers();
  }
});

test("explicit popup works without GIS and selects an account with default provider scopes", async () => {
  vi.stubGlobal("window", {});
  mocks.popup.mockResolvedValue({ user: { uid: "unit" } });
  const result = startGooglePopup(auth);
  expect(mocks.popup).toHaveBeenCalledOnce();
  expect(mocks.parameters).toHaveBeenCalledWith({ prompt: "select_account" });
  expect(await result).toBe("completed");
});
test("popup is single flight and cancellation restores retry", async () => {
  let reject!: (error: unknown) => void;
  mocks.popup.mockImplementationOnce(
    () =>
      new Promise((_, no) => {
        reject = no;
      }),
  );
  const first = startGooglePopup(auth),
    second = startGooglePopup(auth);
  expect(second).toBe(first);
  expect(mocks.popup).toHaveBeenCalledOnce();
  reject({ code: "auth/popup-closed-by-user" });
  expect(await first).toBe("cancelled");
  mocks.popup.mockResolvedValue({});
  expect(await startGooglePopup(auth)).toBe("completed");
  expect(mocks.popup).toHaveBeenCalledTimes(2);
});
test("popup failure remains rejected and a new click can retry", async () => {
  mocks.popup.mockRejectedValueOnce({ code: "auth/popup-blocked" });
  await expect(startGooglePopup(auth)).rejects.toEqual({
    code: "auth/popup-blocked",
  });
  mocks.popup.mockResolvedValue({});
  await startGooglePopup(auth);
  expect(mocks.popup).toHaveBeenCalledTimes(2);
});
test("manual popup cancels One Tap and stale cleanup cannot cancel a later prompt", async () => {
  const stale = await startGoogleOneTap(auth, client, vi.fn());
  const oldCallback = callback;
  mocks.popup.mockResolvedValue({});
  await startGooglePopup(auth);
  oldCallback({ credential: "synthetic-unit-token" });
  expect(mocks.exchange).not.toHaveBeenCalled();
  const current = await startGoogleOneTap(auth, client, vi.fn());
  const before = gis.cancel.mock.calls.length;
  stale();
  expect(gis.cancel).toHaveBeenCalledTimes(before);
  current();
});
test("popup rejects unrelated projects and emulator before provider invocation", async () => {
  for (const value of [
    { app: { options: { projectId: "foreign" } } },
    { ...auth, emulatorConfig: { host: "127.0.0.1" } },
  ])
    await expect(startGooglePopup(value as Auth)).rejects.toThrow(
      "BLOCKED_EXTERNAL",
    );
  expect(mocks.popup).not.toHaveBeenCalled();
});

test("synchronous SDK error rejects safely and allows another click", async () => {
  mocks.popup.mockImplementationOnce(() => {
    throw new Error("synthetic sync failure");
  });
  await expect(startGooglePopup(auth)).rejects.toThrow(
    "synthetic sync failure",
  );
  mocks.popup.mockResolvedValue({});
  await expect(startGooglePopup(auth)).resolves.toBe("completed");
});
test("manual popup does not race an already-started One Tap credential exchange", async () => {
  let finish!: (value: unknown) => void;
  mocks.exchange.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const stop = await startGoogleOneTap(auth, client, vi.fn());
  callback({ credential: "synthetic-unit-token" });
  await expect(startGooglePopup(auth)).rejects.toThrow(
    "GOOGLE_SIGN_IN_IN_PROGRESS",
  );
  expect(mocks.popup).not.toHaveBeenCalled();
  finish({});
  await vi.waitFor(() => expect(mocks.exchange).toHaveResolved());
  stop();
});
