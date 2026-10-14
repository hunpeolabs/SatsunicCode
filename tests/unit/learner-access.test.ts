import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixtures = vi.hoisted(() => ({
  callable: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
}));
vi.mock("firebase-admin/firestore", async (original) => ({
  ...(await original<typeof import("firebase-admin/firestore")>()),
  getFirestore: () => ({
    doc: (path: string) => ({
      path,
      get: fixtures.read,
      create: (data: unknown) =>
        fixtures.write({ path }, data, { exists: false }),
      update: (data: unknown, precondition: unknown) =>
        fixtures.write({ path }, data, precondition),
    }),
    runTransaction: (work: (tx: unknown) => unknown) =>
      work({ get: fixtures.read, set: fixtures.write }),
  }),
}));
vi.mock("../../apps/web/src/firebase", () => ({
  auth: { currentUser: { uid: "unit-owner", isAnonymous: false } },
  functions: {},
}));
vi.mock("firebase/functions", () => ({
  httpsCallable: () => fixtures.callable,
}));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("FUNCTIONS_EMULATOR", "false");
  vi.stubEnv("COMMUNITY_PROGRESS_ENABLED", "false");
  vi.stubEnv("LEARNER_PROGRESS_ENABLED", "false");
  vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", "");
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  fixtures.callable.mockReset();
  fixtures.read.mockReset();
  fixtures.write.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const request = (uid = "unit-owner", provider = "google.com", app = true) =>
  ({
    auth: { uid, token: { firebase: { sign_in_provider: provider } } },
    app: app ? { appId: "synthetic-unit-app", token: {} } : undefined,
  }) as unknown as Parameters<
    typeof import("../../functions/src/learner-access").learnerActor
  >[0];
function enable() {
  vi.stubEnv("LEARNER_PROGRESS_ENABLED", "true");
  vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", '["unit-owner"]');
}

describe("separate fail-closed learner admission", () => {
  it("keeps production closed by default and App Check enforced", async () => {
    const { learnerActor, learnerOptions } =
      await import("../../functions/src/learner-access");
    expect(learnerOptions).toMatchObject({
      enforceAppCheck: true,
      region: "us-central1",
      maxInstances: 2,
    });
    expect(() => learnerActor(request())).toThrow(
      expect.objectContaining({
        code: "failed-precondition",
        details: { reason: "LEARNER_NOT_ENABLED" },
      }),
    );
    expect(fixtures.read).not.toHaveBeenCalled();
  });
  it.each([
    "",
    "not-json",
    "{}",
    "[]",
    '[""]',
    '["a","a"]',
    '[" a"]',
    '["a/b"]',
    "[1]",
    JSON.stringify(["a", "b", "c", "d", "e", "f"]),
    JSON.stringify(["a".repeat(129)]),
    " ".repeat(1025),
  ])("rejects malformed pilot configuration %s", async (pilots) => {
    enable();
    vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", pilots);
    const { learnerActor } = await import("../../functions/src/learner-access");
    expect(() => learnerActor(request())).toThrow(
      expect.objectContaining({ code: "failed-precondition" }),
    );
  });
  it("rejects guest, anonymous and missing attestation before configuration or reads", async () => {
    enable();
    const { learnerActor } = await import("../../functions/src/learner-access");
    expect(() => learnerActor({})).toThrow(
      expect.objectContaining({ code: "unauthenticated" }),
    );
    expect(() => learnerActor(request("unit-owner", "anonymous"))).toThrow(
      expect.objectContaining({ code: "permission-denied" }),
    );
    expect(() =>
      learnerActor(request("unit-owner", "google.com", false)),
    ).toThrow(expect.objectContaining({ code: "unauthenticated" }));
    expect(fixtures.read).not.toHaveBeenCalled();
  });
  it("uses verified actor only, rejects outsiders and never activates Community", async () => {
    enable();
    const { learnerActor } = await import("../../functions/src/learner-access");
    expect(
      learnerActor({
        ...request(),
        data: { uid: "other", role: "owner" },
      } as ReturnType<typeof request>),
    ).toBe("unit-owner");
    expect(() =>
      learnerActor({
        ...request("other"),
        data: { uid: "unit-owner" },
      } as ReturnType<typeof request>),
    ).toThrow(
      expect.objectContaining({
        code: "permission-denied",
        details: { reason: "LEARNER_NOT_ENABLED" },
      }),
    );
    const { actor } = await import("../../functions/src/community");
    expect(() => actor(request() as Parameters<typeof actor>[0])).toThrow(
      expect.objectContaining({ code: "unavailable" }),
    );
    vi.stubEnv("LEARNER_PROGRESS_ENABLED", "false");
    vi.stubEnv("COMMUNITY_PROGRESS_ENABLED", "true");
    expect(() => learnerActor(request())).toThrow(
      expect.objectContaining({ code: "failed-precondition" }),
    );
  });
  it("preserves emulator auth without applying production pilot configuration", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "true");
    const { learnerActor, learnerOptions } =
      await import("../../functions/src/learner-access");
    expect(learnerOptions.enforceAppCheck).toBe(false);
    expect(learnerActor(request("unit-owner", "google.com", false))).toBe(
      "unit-owner",
    );
    expect(() =>
      learnerActor(request("unit-owner", "anonymous", false)),
    ).toThrow();
  });
});

describe("bounded read admission", () => {
  const snapshot = (
    data: Record<string, unknown> | undefined,
    version = "v1",
  ) => ({
    exists: !!data,
    updateTime: data ? { syntheticVersion: version } : undefined,
    data: () => data,
  });
  it("admits the final slot, rejects the next and resets only at a new minute", async () => {
    const { admitLearnerRead } =
      await import("../../functions/src/learner-access");
    vi.spyOn(Date, "now").mockReturnValue(1700000000123);
    const minute = Math.floor(Date.now() / 60000);
    fixtures.read.mockResolvedValueOnce(snapshot({ minute, count: 59 }));
    await admitLearnerRead("unit-owner");
    expect(fixtures.write).toHaveBeenLastCalledWith(
      { path: "users/unit-owner/learnerReadRate/current" },
      { minute, count: 60 },
      { lastUpdateTime: { syntheticVersion: "v1" } },
    );
    fixtures.write.mockClear();
    fixtures.read.mockResolvedValueOnce(snapshot({ minute, count: 60 }));
    await expect(admitLearnerRead("unit-owner")).rejects.toMatchObject({
      code: "resource-exhausted",
    });
    expect(fixtures.write).not.toHaveBeenCalled();
    fixtures.read.mockResolvedValueOnce(
      snapshot({ minute: minute - 1, count: 60 }),
    );
    await admitLearnerRead("unit-owner");
    expect(fixtures.write).toHaveBeenLastCalledWith(
      expect.anything(),
      {
        minute,
        count: 1,
      },
      { lastUpdateTime: { syntheticVersion: "v1" } },
    );
  });
  it("fails closed on corrupt counters without overwriting them", async () => {
    const { admitLearnerRead } =
      await import("../../functions/src/learner-access");
    for (const count of [-1, 1.5, NaN, "59"]) {
      fixtures.read.mockResolvedValueOnce(snapshot({ minute: 1, count }));
      await expect(admitLearnerRead("unit-owner")).rejects.toMatchObject({
        code: "internal",
      });
    }
    expect(fixtures.write).not.toHaveBeenCalled();
  });
  it.each([9, 10])(
    "creates only an absent counter and retries conflicting versions without losing increments (%s)",
    async (code) => {
      const { admitLearnerRead } =
        await import("../../functions/src/learner-access");
      fixtures.read.mockResolvedValueOnce(snapshot(undefined));
      await admitLearnerRead("unit-owner");
      expect(fixtures.write).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ count: 1 }),
        { exists: false },
      );
      fixtures.write.mockClear();
      const minute = Math.floor(Date.now() / 60000);
      fixtures.read
        .mockResolvedValueOnce(snapshot({ minute, count: 58 }))
        .mockResolvedValueOnce(snapshot({ minute, count: 59 }, "v2"));
      fixtures.write
        .mockRejectedValueOnce({ code })
        .mockResolvedValueOnce(undefined);
      await admitLearnerRead("unit-owner");
      expect(fixtures.write.mock.calls.map((call) => call[1].count)).toEqual([
        59, 60,
      ]);
      expect(fixtures.write).toHaveBeenLastCalledWith(
        expect.anything(),
        { minute, count: 60 },
        { lastUpdateTime: { syntheticVersion: "v2" } },
      );
    },
  );
  it("bounds contention attempts and keeps storage failures closed", async () => {
    const { admitLearnerRead } =
      await import("../../functions/src/learner-access");
    fixtures.read.mockRejectedValueOnce({ code: 14 });
    await expect(admitLearnerRead("unit-owner")).rejects.toMatchObject({
      code: "unavailable",
    });
    expect(fixtures.write).not.toHaveBeenCalled();
    vi.useFakeTimers();
    const minute = Math.floor(Date.now() / 60000);
    fixtures.read.mockResolvedValue(snapshot({ minute, count: 1 }));
    fixtures.write.mockRejectedValue({ code: 6 });
    const result = admitLearnerRead("unit-owner").catch((error) => error);
    await vi.runAllTimersAsync();
    expect(await result).toMatchObject({ code: "unavailable" });
    expect(fixtures.write).toHaveBeenCalledTimes(16);
  });
});

describe("client terminal versus uncertain commands", () => {
  const input = {
    displayName: "Unit learner",
    bio: "",
    targetRole: "",
    weeklyDayGoal: null,
    timezone: "UTC",
  };
  it("keeps all uncertain IDs at capacity, never expires with time and frees only reconciled slots", async () => {
    const api = await import("../../apps/web/src/features/learner/api");
    fixtures.callable.mockRejectedValue({ code: "functions/unavailable" });
    const inputs = Array.from({ length: 50 }, (_, i) => ({
      ...input,
      displayName: `Pending ${i}`,
    }));
    for (const value of inputs)
      await expect(api.saveLearnerProfile(value, 0)).rejects.toMatchObject({
        code: "functions/unavailable",
      });
    const ids = fixtures.callable.mock.calls.map((call) => call[0].requestId);
    const next = { ...input, displayName: "New intent" };
    const exhausted = await api
      .saveLearnerProfile(next, 0)
      .catch((error) => error);
    expect(api.learnerPendingCapacity(exhausted)).toBe(true);
    expect(api.learnerUncertain(exhausted)).toBe(false);
    expect(api.learnerError(exhausted, false)).toContain(
      "Copy your edits, then reload",
    );
    expect(api.learnerError(exhausted, true)).toContain(
      "Sao chép nội dung đang sửa",
    );
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 120000);
    await expect(api.saveLearnerProfile(next, 0)).rejects.toMatchObject({
      details: { reason: "LEARNER_PENDING_CAPACITY" },
    });
    expect(fixtures.callable).toHaveBeenCalledTimes(50);
    fixtures.callable.mockResolvedValue({ data: {} });
    await api.saveLearnerProfile(inputs[0]!, 0);
    expect(fixtures.callable.mock.calls[50]![0].requestId).toBe(ids[0]);
    await api.saveLearnerProfile(next, 0);
    expect(ids).not.toContain(fixtures.callable.mock.calls[51]![0].requestId);
    for (let i = 1; i < inputs.length; i++) {
      await api.saveLearnerProfile(inputs[i]!, 0);
      expect(fixtures.callable.mock.calls[i + 51]![0].requestId).toBe(ids[i]);
    }
    const quota = { code: "functions/resource-exhausted" };
    expect(api.learnerPendingCapacity(quota)).toBe(false);
    expect(api.learnerError(quota, false)).toBe(
      "There are too many requests. Wait a minute and retry.",
    );
  });
  it.each([
    {
      code: "functions/failed-precondition",
      details: { reason: "LEARNER_NOT_ENABLED" },
    },
    { code: "functions/permission-denied" },
    { code: "functions/unauthenticated" },
  ])(
    "keeps an earlier unknown command uncertain through a later admission denial %s",
    async (denial) => {
      const api = await import("../../apps/web/src/features/learner/api");
      fixtures.callable
        .mockRejectedValueOnce({ code: "functions/unavailable" })
        .mockRejectedValueOnce(denial)
        .mockResolvedValueOnce({ data: {} });
      await expect(api.saveLearnerProfile(input, 0)).rejects.toMatchObject({
        code: "functions/unavailable",
      });
      const error = await api
        .saveLearnerProfile(input, 0)
        .catch((error) => error);
      expect(error.code).toBe("functions/unknown");
      expect(api.learnerUncertain(error)).toBe(true);
      expect(api.learnerActivationBlocked(error)).toBe(false);
      expect(api.learnerError(error, false)).toContain(
        "could not be confirmed",
      );
      await api.saveLearnerProfile(input, 0);
      expect(fixtures.callable).toHaveBeenCalledTimes(3);
      expect(
        new Set(fixtures.callable.mock.calls.map((call) => call[0].requestId))
          .size,
      ).toBe(1);
    },
  );
  it("drops the rejected command ID, permits a fresh intent and uses truthful terminal copy", async () => {
    const api = await import("../../apps/web/src/features/learner/api");
    const error = {
      code: "functions/failed-precondition",
      details: { reason: "LEARNER_NOT_ENABLED" },
    };
    fixtures.callable
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ data: {} });
    await expect(api.saveLearnerProfile(input, 0)).rejects.toEqual(error);
    await api.saveLearnerProfile(input, 0);
    expect(fixtures.callable.mock.calls[0]![0].requestId).not.toBe(
      fixtures.callable.mock.calls[1]![0].requestId,
    );
    expect(api.learnerUncertain(error)).toBe(false);
    expect(api.learnerError(error, false)).toBe(
      "Profile and progress are not available for this account.",
    );
    expect(api.learnerError(error, true)).toBe(
      "Hồ sơ và tiến độ chưa khả dụng cho tài khoản này.",
    );
  });
  it.each([
    {
      code: "functions/unavailable",
      details: { reason: "LEARNER_NOT_ENABLED" },
    },
    { code: "functions/failed-precondition", details: { reason: "UNKNOWN" } },
  ])("preserves the exact ID for unconfirmed outcomes %s", async (error) => {
    const api = await import("../../apps/web/src/features/learner/api");
    fixtures.callable
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ data: {} });
    await expect(api.saveLearnerProfile(input, 0)).rejects.toEqual(error);
    await api.saveLearnerProfile(input, 0);
    expect(fixtures.callable.mock.calls[0]![0].requestId).toBe(
      fixtures.callable.mock.calls[1]![0].requestId,
    );
    expect(api.learnerActivationBlocked(error)).toBe(false);
    expect(api.learnerUncertain(error)).toBe(true);
  });
});
