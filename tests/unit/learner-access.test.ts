import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixtures = vi.hoisted(() => ({
  callable: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
  transaction: vi.fn(),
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
    runTransaction: fixtures.transaction,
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
  vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", undefined);
  vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", "");
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  fixtures.callable.mockReset();
  fixtures.read.mockReset();
  fixtures.write.mockReset();
  fixtures.transaction.mockReset().mockImplementation(
    (work: (tx: unknown) => unknown) =>
      work({ get: fixtures.read, set: fixtures.write }),
  );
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
    for (const provider of ["password", "custom", "", "github.com"]) {
      expect(() => learnerActor(request("unit-owner", provider))).toThrow(expect.objectContaining({ code: "permission-denied" }));
    }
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

describe("scoped profile/progress public admission", () => {
  const pilots = '["unit-owner"]';
  it.each([
    [undefined, "public", pilots, "other", "failed-precondition"],
    ["false", "public", pilots, "other", "failed-precondition"],
    ["TRUE", "public", pilots, "other", "failed-precondition"],
    [" true", "public", pilots, "other", "failed-precondition"],
    ["", "public", pilots, "other", "failed-precondition"],
    ["true", "closed", pilots, "unit-owner", "failed-precondition"],
    ["true", "closed", "not-json", "other", "failed-precondition"],
    ["true", "pilot", pilots, "unit-owner", "admitted"],
    ["true", "pilot", pilots, "other", "permission-denied"],
    ["true", "pilot", "", "unit-owner", "failed-precondition"],
    ["true", "pilot", "not-json", "unit-owner", "failed-precondition"],
    ["true", undefined, pilots, "unit-owner", "admitted"],
    ["true", undefined, pilots, "other", "permission-denied"],
    ["true", undefined, "", "unit-owner", "failed-precondition"],
    ["true", "public", pilots, "unit-owner", "admitted"],
    ["true", "public", pilots, "other", "admitted"],
    ["true", "public", undefined, "other", "admitted"],
    ["true", "public", "not-json", "other", "admitted"],
    ["true", "public", " ".repeat(1025), "other", "admitted"],
  ])(
    "resolves enabled=%s mode=%s pilots=%s actor=%s as %s",
    async (enabled, mode, list, uid, outcome) => {
      vi.stubEnv("LEARNER_PROGRESS_ENABLED", enabled);
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", mode);
      vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", list);
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      const admit = () => learnerActor(request(uid), "profile-progress");
      if (outcome === "admitted") expect(admit()).toBe(uid);
      else
        expect(admit).toThrow(
          expect.objectContaining({
            code: outcome,
            details: { reason: "LEARNER_NOT_ENABLED" },
          }),
        );
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it.each(["", "PUBLIC", "Public", " public", "public ", "public\n", "all"])(
    "fails closed for noncanonical mode %j even for a pilot member",
    async (mode) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", mode);
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      expect(() => learnerActor(request(), "profile-progress")).toThrow(
        expect.objectContaining({
          code: "failed-precondition",
          details: { reason: "LEARNER_NOT_ENABLED" },
        }),
      );
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it.each([undefined, "closed", "pilot", "public", "invalid"])(
    "keeps legacy admission pilot-only regardless of scoped mode %s",
    async (mode) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", mode);
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      expect(learnerActor(request())).toBe("unit-owner");
      expect(learnerActor(request(), "legacy")).toBe("unit-owner");
      for (const scope of [undefined, "legacy"] as const)
        expect(() => learnerActor(request("other"), scope)).toThrow(
          expect.objectContaining({ code: "permission-denied" }),
        );
      vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", "not-json");
      expect(() => learnerActor(request())).toThrow(
        expect.objectContaining({ code: "failed-precondition" }),
      );
      vi.stubEnv("LEARNER_PROGRESS_PILOT_UIDS", pilots);
      vi.stubEnv("LEARNER_PROGRESS_ENABLED", "false");
      expect(() => learnerActor(request())).toThrow(
        expect.objectContaining({ code: "failed-precondition" }),
      );
    },
  );
  it.each(["anonymous", "password", "custom", "github.com", "", undefined])(
    "public rejects provider %s before persistence",
    async (provider) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      const input = request("other");
      (input.auth!.token.firebase as { sign_in_provider?: string })
        .sign_in_provider = provider;
      expect(() => learnerActor(input, "profile-progress")).toThrow(
        expect.objectContaining({ code: "permission-denied" }),
      );
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it.each(["", " padded", "slash/uid", "a".repeat(129), "\u0000uid"])(
    "public rejects invalid UID %j",
    async (uid) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      expect(() => learnerActor(request(uid), "profile-progress")).toThrow(
        expect.objectContaining({ code: "unauthenticated" }),
      );
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it("requires auth and attestation in public and ignores a forged body scope", async () => {
    enable();
    vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
    const { learnerActor, learnerOptions } =
      await import("../../functions/src/learner-access");
    expect(learnerOptions).toMatchObject({
      enforceAppCheck: true,
      region: "us-central1",
      maxInstances: 2,
    });
    expect(() => learnerActor({}, "profile-progress")).toThrow(
      expect.objectContaining({ code: "unauthenticated" }),
    );
    expect(() =>
      learnerActor(request("other", "google.com", false), "profile-progress"),
    ).toThrow(expect.objectContaining({ code: "unauthenticated" }));
    const forged = {
      ...request("other"),
      data: { uid: "unit-owner", accessScope: "profile-progress" },
    } as ReturnType<typeof request>;
    expect(() => learnerActor(forged)).toThrow(
      expect.objectContaining({ code: "permission-denied" }),
    );
    expect(learnerActor(forged, "profile-progress")).toBe("other");
    const { actor } = await import("../../functions/src/community");
    expect(() => actor(forged as Parameters<typeof actor>[0])).toThrow(
      expect.objectContaining({ code: "unavailable" }),
    );
    expect(fixtures.read).not.toHaveBeenCalled();
    expect(fixtures.write).not.toHaveBeenCalled();
  });
  it.each(["", "public", null, false, {}, ["profile-progress"]])(
    "rejects invalid trusted scope %j even with public enabled",
    async (scope) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
      const { learnerActor } =
        await import("../../functions/src/learner-access");
      expect(() =>
        learnerActor(
          request(),
          scope as Parameters<typeof learnerActor>[1],
        ),
      ).toThrow(expect.objectContaining({ code: "failed-precondition" }));
    },
  );
  it("keeps emulator auth and default admission while scoped mode is closed", async () => {
    vi.stubEnv("FUNCTIONS_EMULATOR", "true");
    vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "closed");
    const { learnerActor, learnerOptions } =
      await import("../../functions/src/learner-access");
    expect(learnerOptions.enforceAppCheck).toBe(false);
    for (const scope of ["legacy", "profile-progress"] as const) {
      expect(learnerActor(request("other", "password", false), scope)).toBe(
        "other",
      );
      expect(() =>
        learnerActor(request("other", "anonymous", false), scope),
      ).toThrow(expect.objectContaining({ code: "permission-denied" }));
    }
  });

  const endpoints = [
    "getLearnerProfile",
    "changeLearnerProfile",
    "getLearningProgress",
    "getLearnerDashboard",
    "changeLearningProgress",
  ] as const;
  async function callable(name: (typeof endpoints)[number]) {
    return {
      ...(await import("../../functions/src/learner-profile")),
      ...(await import("../../functions/src/progress")),
    }[name];
  }
  function data(name: (typeof endpoints)[number]) {
    const requestId = "20000000-0000-4000-8000-000000000001";
    if (name === "changeLearnerProfile")
      return {
        requestId,
        expectedRevision: 0,
        input: {
          displayName: "Synthetic learner",
          bio: "",
          targetRole: "",
          weeklyDayGoal: null,
          timezone: "UTC",
        },
      };
    if (name === "changeLearningProgress")
      return {
        requestId,
        action: "practice",
        catalogVersion: "dsa-v1",
        slug: "contains-duplicate",
        status: "LEARNING",
        expectedRevision: 0,
      };
    return {};
  }
  it.each(endpoints)(
    "%s admits a public outsider through its real handler before persistence",
    async (name) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
      const endpoint = await callable(name);
      const boundaryFailure = new Error("Synthetic persistence boundary");
      fixtures.read.mockRejectedValue(boundaryFailure);
      fixtures.transaction.mockRejectedValue(boundaryFailure);
      const run = endpoint.run({
        ...request("other"),
        data: data(name),
      } as Parameters<typeof endpoint.run>[0]);
      if (name.startsWith("get")) {
        await expect(run).rejects.toMatchObject({ code: "unavailable" });
        expect(fixtures.read).toHaveBeenCalledOnce();
        expect(fixtures.transaction).not.toHaveBeenCalled();
      } else {
        await expect(run).rejects.toBe(boundaryFailure);
        expect(fixtures.transaction).toHaveBeenCalledOnce();
      }
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it.each(endpoints)(
    "%s closes its real handler before persistence",
    async (name) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "closed");
      const endpoint = await callable(name);
      await expect(
        endpoint.run({
          ...request(),
          data: data(name),
        } as Parameters<typeof endpoint.run>[0]),
      ).rejects.toMatchObject({
        code: "failed-precondition",
        details: { reason: "LEARNER_NOT_ENABLED" },
      });
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.transaction).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
  it.each(endpoints)(
    "%s rejects body UID/scope selectors before persistence in public",
    async (name) => {
      enable();
      vi.stubEnv("LEARNER_PROGRESS_ACCESS_MODE", "public");
      const endpoint = await callable(name);
      await expect(
        endpoint.run({
          ...request("other"),
          data: {
            ...data(name),
            uid: "unit-owner",
            accessScope: "profile-progress",
          },
        } as Parameters<typeof endpoint.run>[0]),
      ).rejects.toMatchObject({ code: "invalid-argument" });
      expect(fixtures.read).not.toHaveBeenCalled();
      expect(fixtures.transaction).not.toHaveBeenCalled();
      expect(fixtures.write).not.toHaveBeenCalled();
    },
  );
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
  const successfulProfile = {
    ...input,
    revision: 1,
    changedAtMs: 1_790_000_000_000,
    timezoneSinceMs: 1_790_000_000_000,
  };
  it("rejects malformed acknowledgments and retains the command until a valid receipt", async () => {
    const api = await import("../../apps/web/src/features/learner/api");
    fixtures.callable
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: successfulProfile });
    await expect(api.saveLearnerProfile(input, 0)).rejects.toThrow();
    expect(window.dispatchEvent).not.toHaveBeenCalled();
    await expect(api.saveLearnerProfile(input, 0)).resolves.toEqual(
      successfulProfile,
    );
    expect(fixtures.callable.mock.calls[1]![0].requestId).toBe(
      fixtures.callable.mock.calls[0]![0].requestId,
    );
    expect(window.dispatchEvent).toHaveBeenCalledTimes(1);
  });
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
    fixtures.callable.mockResolvedValue({ data: successfulProfile });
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
        .mockResolvedValueOnce({ data: successfulProfile });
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
      .mockResolvedValueOnce({ data: successfulProfile });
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
      .mockResolvedValueOnce({ data: successfulProfile });
    await expect(api.saveLearnerProfile(input, 0)).rejects.toEqual(error);
    await api.saveLearnerProfile(input, 0);
    expect(fixtures.callable.mock.calls[0]![0].requestId).toBe(
      fixtures.callable.mock.calls[1]![0].requestId,
    );
    expect(api.learnerActivationBlocked(error)).toBe(false);
    expect(api.learnerUncertain(error)).toBe(true);
  });
});
