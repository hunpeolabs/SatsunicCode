import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import {
  splitProtection,
  protectionAction,
  protectionEnvelope,
  type ProtectionEnvelope,
} from "../../packages/contracts/src/protection";
import { communityRequest } from "../../packages/contracts/src/community";
import {
  assessmentResult,
  recaptchaConfig,
  assessRecaptcha,
} from "../../functions/src/recaptcha";
import {
  authorizeProtection,
  consumeProtection,
  type ProtectionIntent,
} from "../../functions/src/protection";

const state = vi.hoisted(() => ({
  rows: new Map<string, Record<string, unknown>>(),
  tail: Promise.resolve(),
  assessment: vi.fn(),
  logs: vi.fn(),
}));
vi.mock("firebase-functions", () => ({ logger: { info: state.logs } }));
vi.mock("../../functions/src/recaptcha", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  assessRecaptcha: state.assessment,
}));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: () => db }));
vi.mock("firebase-admin/app", () => ({
  getApp: () => ({
    options: {
      credential: {
        getAccessToken: async () => ({
          access_token: "synthetic-fixture-access-not-a-credential",
        }),
      },
    },
  }),
  applicationDefault: () => {
    throw new Error("No credential fallback in unit fixture");
  },
}));
const db = {
  doc: (path: string) => ({ path }),
  runTransaction: async <T>(work: (tx: any) => Promise<T>): Promise<T> => {
    let unlock!: () => void;
    const wait = state.tail;
    state.tail = new Promise<void>((resolve) => {
      unlock = resolve;
    });
    await wait;
    const writes: (() => void)[] = [];
    const tx = {
      get: async (ref: { path: string }) => ({
        exists: state.rows.has(ref.path),
        data: () => structuredClone(state.rows.get(ref.path)),
      }),
      set: (ref: { path: string }, value: Record<string, unknown>) =>
        writes.push(() => state.rows.set(ref.path, structuredClone(value))),
      create: (ref: { path: string }, value: Record<string, unknown>) =>
        writes.push(() => {
          if (state.rows.has(ref.path)) throw new Error("duplicate");
          state.rows.set(ref.path, structuredClone(value));
        }),
      update: (ref: { path: string }, value: Record<string, unknown>) =>
        writes.push(() =>
          state.rows.set(ref.path, {
            ...state.rows.get(ref.path),
            ...structuredClone(value),
          }),
        ),
    };
    try {
      const result = await work(tx);
      for (const write of writes) write();
      return result;
    } finally {
      unlock();
    }
  },
};
const intent = (
  overrides: Partial<ProtectionIntent> = {},
): ProtectionIntent => ({
  uid: "fixture-owner",
  namespace: "community",
  operationId: randomUUID(),
  digest: "business-digest",
  action: "community_review_send",
  ...overrides,
});
const envelope = (
  token = randomUUID(),
): Extract<ProtectionEnvelope, { stage: "score" }> => ({
  stage: "score",
  token,
});
const budgetCount = () =>
  [...state.rows.entries()].find(([k]) =>
    k.startsWith("protectionBudget/"),
  )?.[1].count ?? 0;
const errorDetails = async (work: Promise<unknown>) => {
  try {
    await work;
    throw new Error("Expected rejection");
  } catch (error) {
    return (error as { details?: any }).details;
  }
};
beforeEach(() => {
  state.rows.clear();
  state.tail = Promise.resolve();
  state.assessment.mockReset();
  state.logs.mockClear();
  state.assessment.mockResolvedValue({
    valid: true,
    score: 0.9,
    challenge: "CHALLENGE_UNSPECIFIED",
  });
  vi.stubEnv("RECAPTCHA_MODE", "enforce");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("additive strict security contract", () => {
  it("keeps historical parsed business fingerprint unchanged; strips only protection", () => {
    const command = {
      action: "report",
      requestId: randomUUID(),
      id: "public-review",
      reason: "Please review this contribution",
    };
    const before = communityRequest.parse(command),
      split = splitProtection({ ...command, protection: envelope() });
    expect(communityRequest.parse(split.command)).toEqual(before);
    const hash = (x: unknown) =>
      createHash("sha256").update(JSON.stringify(x)).digest("hex");
    expect(hash(communityRequest.parse(split.command))).toBe(hash(before));
    expect(
      communityRequest.safeParse(
        splitProtection({ ...command, score: 1 }).command,
      ).success,
    ).toBe(false);
    expect(() =>
      splitProtection({
        ...command,
        protection: { stage: "score", token: "short" },
      }),
    ).toThrow();
    expect(
      protectionEnvelope.safeParse({ ...envelope(), score: 0.9 }).success,
    ).toBe(false);
    expect(
      protectionEnvelope.safeParse({ stage: "challenge", token: randomUUID() })
        .success,
    ).toBe(false);
  });
  it("protects final sends only; no read/draft/moderation/vote/withdraw/appeal prompt", () => {
    expect(protectionAction({ action: "saveReview", draft: false })).toBe(
      "community_review_send",
    );
    for (const action of [
      "moderate",
      "withdraw",
      "appeal",
      "vote",
      "suggestCompany",
      "read",
    ])
      expect(protectionAction({ action })).toBeNull();
    expect(protectionAction({ action: "saveReview", draft: true })).toBeNull();
    expect(protectionAction({ action: "saveSalary" })).toBe(
      "community_salary_send",
    );
    expect(protectionAction({ action: "report" })).toBe(
      "community_report_send",
    );
    expect(protectionAction({ action: "suggestCompanyProfile" })).toBe(
      "community_company_send",
    );
  });
  it("server maps exact action/host and rejects invalid/missing/nonfinite score", () => {
    const config = { ...recaptchaConfig(), hosts: ["example.test"] },
      action = "community_review_send" as const;
    const raw = {
      tokenProperties: { valid: true, action, hostname: "example.test" },
      riskAnalysis: { score: 0.9, challenge: "PASSED" },
    };
    expect(assessmentResult(raw, action, config)).toEqual({
      valid: true,
      score: 0.9,
      challenge: "PASSED",
    });
    for (const change of [
      { valid: false },
      { action: "other" },
      { hostname: "evil.example.test" },
      { hostname: "example.test.evil" },
    ])
      expect(
        assessmentResult(
          { ...raw, tokenProperties: { ...raw.tokenProperties, ...change } },
          action,
          config,
        ).valid,
      ).toBe(false);
    for (const score of [null, "0.9", Infinity, NaN, -1, 1.1])
      expect(
        assessmentResult({ ...raw, riskAnalysis: { score } }, action, config)
          .score,
      ).toBeNull();
    expect(assessmentResult(null, action, config).valid).toBe(false);
  });
  it("defaults off; no live assessment admission from an enabled mode alone", async () => {
    vi.stubEnv("RECAPTCHA_MODE", "off");
    expect(recaptchaConfig().mode).toBe("off");
    expect(await authorizeProtection(intent())).toBeNull();
    expect(state.rows.size).toBe(0);
    expect(state.assessment).not.toHaveBeenCalled();
    const actual = await vi.importActual<
      typeof import("../../functions/src/recaptcha")
    >("../../functions/src/recaptcha");
    await expect(
      actual.assessRecaptcha(
        envelope(),
        "community_review_send",
        recaptchaConfig(),
      ),
    ).rejects.toThrow("LIVE_NOT_ADMITTED");
    expect(assessRecaptcha).toBe(state.assessment);
  });
});

describe("server-owned intent and atomic grant", () => {
  it("missing score does no external I/O/reservation", async () => {
    expect(await errorDetails(authorizeProtection(intent()))).toMatchObject({
      kind: "recaptcha",
      reason: "score_required",
    });
    expect(budgetCount()).toBe(0);
    expect(state.assessment).not.toHaveBeenCalled();
  });
  it("silent approval resumes same intent without new score and consumes with domain write", async () => {
    const i = intent(),
      permit = (await authorizeProtection(i, envelope()))!;
    expect(await authorizeProtection(i)).toMatchObject({
      attemptId: permit.attemptId,
    });
    expect(state.assessment).toHaveBeenCalledTimes(1);
    await db.runTransaction(async (tx) => {
      const write = await consumeProtection(tx, permit);
      tx.create(db.doc("business/receipt"), { committed: true });
      write();
    });
    expect(state.rows.get(permit.ref.path)?.status).toBe("CONSUMED");
    expect(await errorDetails(authorizeProtection(i))).toMatchObject({
      reason: "expired",
    });
  });
  it("failed domain transaction rolls back grant consumption", async () => {
    const permit = (await authorizeProtection(intent(), envelope()))!;
    await expect(
      db.runTransaction(async (tx) => {
        const write = await consumeProtection(tx, permit);
        write();
        throw new Error("business conflict");
      }),
    ).rejects.toThrow("business conflict");
    expect(state.rows.get(permit.ref.path)?.status).toBe("AUTHORIZED");
  });
  it("low score requires bound challenge; wrong attempt refused before provider", async () => {
    const i = intent();
    state.assessment.mockResolvedValueOnce({
      valid: true,
      score: 0.1,
      challenge: "UNKNOWN",
    });
    const details = await errorDetails(authorizeProtection(i, envelope()));
    expect(details.reason).toBe("challenge_required");
    expect((await errorDetails(authorizeProtection(i))).attemptId).toBe(
      details.attemptId,
    );
    expect(
      (
        await errorDetails(
          authorizeProtection(i, {
            stage: "challenge",
            token: randomUUID(),
            attemptId: randomUUID(),
          }),
        )
      ).reason,
    ).toBe("expired");
    expect(state.assessment).toHaveBeenCalledTimes(1);
    state.assessment.mockResolvedValueOnce({
      valid: true,
      score: 0.9,
      challenge: "PASSED",
    });
    expect(
      await authorizeProtection(i, {
        stage: "challenge",
        token: randomUUID(),
        attemptId: details.attemptId,
      }),
    ).toMatchObject({ attemptId: details.attemptId });
    expect(budgetCount()).toBe(2);
  });
  it.each(["NOCAPTCHA", "PASSED"])(
    "accepts valid %s with sufficient score",
    async (challenge) => {
      const i = intent();
      state.assessment.mockResolvedValueOnce({
        valid: true,
        score: 0.1,
        challenge: "UNKNOWN",
      });
      const details = await errorDetails(authorizeProtection(i, envelope()));
      state.assessment.mockResolvedValueOnce({
        valid: true,
        score: 0.3,
        challenge,
      });
      expect(
        await authorizeProtection(i, {
          stage: "challenge",
          token: randomUUID(),
          attemptId: details.attemptId,
        }),
      ).not.toBeNull();
    },
  );
  it.each(["FAILED", "PASS", "FAIL", "UNKNOWN", "CHALLENGE_UNSPECIFIED"])(
    "rejects %s even with high score",
    async (challenge) => {
      const i = intent();
      state.assessment.mockResolvedValueOnce({
        valid: true,
        score: 0.1,
        challenge: "UNKNOWN",
      });
      const details = await errorDetails(authorizeProtection(i, envelope()));
      state.assessment.mockResolvedValueOnce({
        valid: true,
        score: 0.9,
        challenge,
      });
      expect(
        (
          await errorDetails(
            authorizeProtection(i, {
              stage: "challenge",
              token: randomUUID(),
              attemptId: details.attemptId,
            }),
          )
        ).reason,
      ).toBe("rejected");
    },
  );
  it.each([
    { valid: false, score: 0.9 },
    { valid: true, score: null },
  ])(
    "rejects invalid/unavailable score %# instead of creating a challenge",
    async (result) => {
      state.assessment.mockResolvedValueOnce({
        ...result,
        challenge: "PASSED",
      });
      expect(
        (await errorDetails(authorizeProtection(intent(), envelope()))).reason,
      ).toBe("rejected");
    },
  );
  it("rejects changed payload/action binding and global token replay", async () => {
    const i = intent(),
      e = envelope();
    await authorizeProtection(i, e);
    await expect(
      authorizeProtection({ ...i, digest: "changed" }),
    ).rejects.toThrow("Request ID");
    await expect(
      authorizeProtection({ ...i, action: "community_salary_send" }),
    ).rejects.toThrow("Request ID");
    expect(
      (
        await errorDetails(
          authorizeProtection(intent({ uid: "other-owner" }), e),
        )
      ).reason,
    ).toBe("expired");
    expect(state.assessment).toHaveBeenCalledTimes(1);
  });
  it("upload namespace cannot reuse contribution authorization", async () => {
    const i = intent();
    const p = await authorizeProtection(i, envelope());
    expect(
      (
        await errorDetails(
          authorizeProtection({
            ...i,
            namespace: "upload",
            action: "community_logo_upload",
          }),
        )
      ).reason,
    ).toBe("score_required");
    expect(p?.namespace).toBe("community");
  });
  it("uncertain provider keeps spent slot and logs no token or payload", async () => {
    const i = intent(),
      e = envelope();
    state.assessment.mockRejectedValueOnce(
      new Error("provider includes secret"),
    );
    expect((await errorDetails(authorizeProtection(i, e))).reason).toBe(
      "unavailable",
    );
    expect(budgetCount()).toBe(1);
    expect(state.assessment).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(state.logs.mock.calls)).not.toContain(e.token);
    expect(JSON.stringify(state.logs.mock.calls)).not.toContain("secret");
  });
  it("monthly cap stops external I/O before dispatch", async () => {
    vi.stubEnv("RECAPTCHA_MONTHLY_LIMIT", "1");
    await authorizeProtection(intent(), envelope());
    await expect(
      authorizeProtection(intent(), envelope()),
    ).rejects.toMatchObject({
      code: "resource-exhausted",
      message: expect.stringContaining("limited"),
      details: { kind: "recaptcha", reason: "limited" },
    });
    expect(state.assessment).toHaveBeenCalledTimes(1);
    expect(budgetCount()).toBe(1);
  });
  it("per-owner limit stops the seventh dispatch", async () => {
    for (let n = 0; n < 6; n++) await authorizeProtection(intent(), envelope());
    await expect(
      authorizeProtection(intent(), envelope()),
    ).rejects.toMatchObject({
      code: "resource-exhausted",
      message: expect.stringContaining("limited"),
      details: { kind: "recaptcha", reason: "limited" },
    });
    expect(state.assessment).toHaveBeenCalledTimes(6);
  });
  it("concurrent same intent has one external call; pending caller cannot consume", async () => {
    let resolve!: (value: unknown) => void;
    state.assessment.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const i = intent(),
      first = authorizeProtection(i, envelope());
    await vi.waitFor(() => expect(state.assessment).toHaveBeenCalledTimes(1));
    expect(
      (await errorDetails(authorizeProtection(i, envelope()))).reason,
    ).toBe("pending");
    resolve({ valid: true, score: 0.9, challenge: "UNKNOWN" });
    await first;
    expect(budgetCount()).toBe(1);
  });
  it("expired grant cannot be consumed and late provider completion cannot grant", async () => {
    const p = (await authorizeProtection(intent(), envelope()))!;
    state.rows.get(p.ref.path)!.grantExpiresAtMs = Date.now() - 1;
    expect(
      (await errorDetails(db.runTransaction((tx) => consumeProtection(tx, p))))
        .reason,
    ).toBe("expired");
    let resolve!: (value: unknown) => void;
    state.assessment.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const work = authorizeProtection(intent(), envelope());
    await vi.waitFor(() => expect(resolve).toBeTypeOf("function"));
    const row = [...state.rows.values()].find((x) => x.status === "VERIFYING")!;
    row.expiresAtMs = Date.now() - 1;
    resolve({ valid: true, score: 0.9, challenge: "UNKNOWN" });
    expect((await errorDetails(work)).reason).toBe("expired");
  });
  it("observe missing/error preserves baseline but cannot mint an enforce-mode grant", async () => {
    vi.stubEnv("RECAPTCHA_MODE", "observe");
    expect(await authorizeProtection(intent())).toBeNull();
    const i = intent();
    expect(await authorizeProtection(i, envelope())).toBeNull();
    vi.stubEnv("RECAPTCHA_MODE", "enforce");
    expect((await errorDetails(authorizeProtection(i))).reason).toBe(
      "score_required",
    );
  });
});

const clientState = vi.hoisted(() => ({
  user: { uid: "fixture-owner" } as { uid: string } | null,
  listener: null as null | ((user: { uid: string } | null) => void),
  unsubscribe: vi.fn(),
  execute: vi.fn(),
  rpc: vi.fn(),
  scripts: [] as any[],
}));
vi.mock("../../apps/web/src/firebase", () => ({
  functions: {},
  db: {},
  auth: {
    get currentUser() {
      return clientState.user;
    },
  },
}));
vi.mock("firebase/functions", () => ({ httpsCallable: () => clientState.rpc }));
vi.mock("../../apps/web/src/features/learner/api", () => ({
  getProgress: vi.fn(),
  changeProgress: vi.fn(),
}));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (
    _auth: unknown,
    listener: (user: { uid: string } | null) => void,
  ) => {
    clientState.listener = listener;
    return clientState.unsubscribe;
  },
}));
vi.mock("../../apps/web/src/security/VerificationHost", () => ({
  mountVerificationHost: vi.fn(),
}));
async function frontend() {
  vi.resetModules();
  clientState.user = { uid: "fixture-owner" };
  clientState.listener = null;
  clientState.unsubscribe.mockReset();
  clientState.execute.mockReset();
  clientState.execute.mockResolvedValue(randomUUID());
  clientState.scripts = [];
  vi.stubEnv("VITE_RECAPTCHA_ENABLED", "true");
  vi.stubEnv("VITE_RECAPTCHA_SCORE_SITE_KEY", "local-fixture-score");
  vi.stubEnv("VITE_RECAPTCHA_CHALLENGE_SITE_KEY", "local-fixture-policy");
  vi.stubGlobal("window", {
    grecaptcha: {
      enterprise: {
        ready: (callback: () => void) => callback(),
        execute: clientState.execute,
      },
    },
  });
  vi.stubGlobal("document", {
    documentElement: { lang: "vi" },
    createElement: () => ({ dataset: {}, remove: vi.fn() }),
    querySelectorAll: () => [],
    head: {
      append: (script: any) => {
        clientState.scripts.push(script);
        queueMicrotask(() => script.onload?.());
      },
    },
  });
  return import("../../apps/web/src/security/recaptcha");
}
afterEach(() => vi.unstubAllGlobals());
describe("final-send client orchestration", () => {
  it("off frontend preserves baseline and never loads Google", async () => {
    const api = await frontend();
    vi.stubEnv("VITE_RECAPTCHA_ENABLED", "false");
    const send = vi.fn().mockResolvedValue({ id: "receipt" });
    expect(
      await api.protectedCall("community_review_send", false, send),
    ).toEqual({ id: "receipt" });
    expect(send).toHaveBeenCalledWith(undefined);
    expect(clientState.scripts).toHaveLength(0);
    expect(clientState.unsubscribe).toHaveBeenCalledTimes(1);
  });
  it("low-risk send has one score, no popup and no duplicate dispatch", async () => {
    const api = await frontend(),
      send = vi.fn().mockResolvedValue({ id: "receipt" });
    await api.protectedCall("community_salary_send", false, send);
    expect(clientState.execute).toHaveBeenCalledWith("local-fixture-score", {
      action: "community_salary_send",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(api.verificationSnapshot()).toBeNull();
  });
  it("retry returns committed receipt without a score or puzzle", async () => {
    const api = await frontend(),
      send = vi.fn().mockResolvedValue({ id: "historical-receipt" });
    expect(
      await api.protectedCall("community_report_send", true, send),
    ).toMatchObject({ id: "historical-receipt" });
    expect(clientState.execute).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(undefined);
  });
  it("same request closure carries server-bound challenge and finishes once", async () => {
    const api = await frontend(),
      attemptId = randomUUID(),
      send = vi
        .fn()
        .mockRejectedValueOnce({
          details: {
            kind: "recaptcha",
            reason: "challenge_required",
            attemptId,
          },
        })
        .mockResolvedValueOnce({ id: "receipt" });
    const work = api.protectedCall("community_review_send", false, send);
    await vi.waitFor(() => expect(api.verificationSnapshot()).not.toBeNull());
    const view = api.verificationSnapshot()!;
    api.verificationReady(view.id);
    api.beginVerification(view.id);
    api.completeVerification(view.id, "challenge-fixture-token");
    expect(await work).toEqual({ id: "receipt" });
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1]![0]).toEqual({
      stage: "challenge",
      token: "challenge-fixture-token",
      attemptId,
    });
    expect(api.verificationSnapshot()).toBeNull();
    expect(clientState.execute).toHaveBeenCalledTimes(1);
  });
  it("cancel never sends a challenge token or claims success", async () => {
    const api = await frontend(),
      send = vi.fn().mockRejectedValue({
        details: {
          kind: "recaptcha",
          reason: "challenge_required",
          attemptId: randomUUID(),
        },
      });
    const work = api.protectedCall("community_review_send", false, send);
    const rejection = expect(work).rejects.toMatchObject({
      reason: "cancelled",
    });
    await vi.waitFor(() => expect(api.verificationSnapshot()).not.toBeNull());
    api.cancelVerification();
    await rejection;
    expect(send).toHaveBeenCalledTimes(1);
    expect(api.verificationSnapshot()).toBeNull();
  });
  it("late callback after cancel cannot resolve a later intent", async () => {
    const api = await frontend(),
      send = vi.fn().mockRejectedValue({
        details: {
          kind: "recaptcha",
          reason: "challenge_required",
          attemptId: randomUUID(),
        },
      });
    const first = api.protectedCall("community_review_send", false, send),
      firstRejected = expect(first).rejects.toMatchObject({
        reason: "cancelled",
      });
    await vi.waitFor(() => expect(api.verificationSnapshot()).not.toBeNull());
    const oldId = api.verificationSnapshot()!.id;
    api.cancelVerification();
    await firstRejected;
    const second = api.protectedCall("community_salary_send", false, send),
      secondRejected = expect(second).rejects.toMatchObject({
        reason: "cancelled",
      });
    await vi.waitFor(() => expect(api.verificationSnapshot()).not.toBeNull());
    const newId = api.verificationSnapshot()!.id;
    api.verificationReady(newId);
    api.beginVerification(newId);
    api.completeVerification(oldId, "old-late-fixture-token");
    expect(api.verificationSnapshot()?.id).toBe(newId);
    expect(send).toHaveBeenCalledTimes(2);
    api.cancelVerification();
    await secondRejected;
  });
  it("account switch during score refuses dispatch and cleans auth subscription", async () => {
    const api = await frontend();
    let resolve!: (token: string) => void;
    clientState.execute.mockImplementationOnce(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        }),
    );
    const send = vi.fn();
    const work = api.protectedCall("community_review_send", false, send),
      rejected = expect(work).rejects.toBeInstanceOf(api.VerificationError);
    await vi.waitFor(() => expect(clientState.execute).toHaveBeenCalled());
    clientState.user = { uid: "other-owner" };
    clientState.listener?.(clientState.user);
    resolve("late-score-fixture-token");
    await rejected;
    expect(send).not.toHaveBeenCalled();
    expect(clientState.unsubscribe).toHaveBeenCalledTimes(1);
  });
  it("score timeout does not retry or dispatch a write", async () => {
    const api = await frontend();
    vi.useFakeTimers();
    clientState.execute.mockImplementation(() => new Promise(() => {}));
    const send = vi.fn();
    const work = api.protectedCall("community_review_send", false, send),
      rejected = expect(work).rejects.toMatchObject({ reason: "unavailable" });
    await vi.advanceTimersByTimeAsync(15001);
    await rejected;
    expect(send).not.toHaveBeenCalled();
    expect(clientState.execute).toHaveBeenCalledTimes(1);
  });
  it("backend missing-score retry has a finite sequence and no success on unknown verdict", async () => {
    const api = await frontend(),
      send = vi
        .fn()
        .mockRejectedValueOnce({
          details: { kind: "recaptcha", reason: "score_required" },
        })
        .mockRejectedValueOnce({
          details: { kind: "recaptcha", reason: "expired" },
        });
    await expect(
      api.protectedCall("community_review_send", true, send),
    ).rejects.toMatchObject({ reason: "expired" });
    expect(send).toHaveBeenCalledTimes(2);
    expect(clientState.execute).toHaveBeenCalledTimes(1);
  });
  it("concurrent SDK requests share one loader; explicit retry can recover load failure", async () => {
    const api = await frontend();
    await Promise.all([
      api.loadRecaptcha("fixture-shared-key", "vi"),
      api.loadRecaptcha("fixture-shared-key", "vi"),
    ]);
    expect(clientState.scripts).toHaveLength(1);
    const failed = api.loadRecaptcha("fixture-retry-key", "vi");
    clientState.scripts[1].onerror();
    await expect(failed).rejects.toMatchObject({ reason: "unavailable" });
    await api.loadRecaptcha("fixture-retry-key", "vi");
    expect(clientState.scripts).toHaveLength(3);
  });
});

describe("read-only result recovery boundary", () => {
  it("receipt envelope has no token, rejects extras and never grants even in off mode", async () => {
    expect(protectionEnvelope.safeParse({ stage: "receipt" }).success).toBe(
      true,
    );
    expect(
      protectionEnvelope.safeParse({ stage: "receipt", token: randomUUID() })
        .success,
    ).toBe(false);
    vi.stubEnv("RECAPTCHA_MODE", "off");
    expect(
      (await errorDetails(authorizeProtection(intent(), { stage: "receipt" })))
        .reason,
    ).toBe("pending");
    expect(state.rows.size).toBe(0);
    expect(state.assessment).not.toHaveBeenCalled();
  });
  it("lookup response absence stays unresolved without score, challenge or new write", async () => {
    const api = await frontend(),
      send = vi.fn().mockRejectedValue({
        details: { kind: "recaptcha", reason: "score_required" },
      });
    await expect(
      api.protectedCall("community_review_send", true, send, true),
    ).rejects.toMatchObject({ reason: "pending" });
    expect(send).toHaveBeenCalledExactlyOnceWith({ stage: "receipt" });
    expect(clientState.execute).not.toHaveBeenCalled();
    expect(api.verificationSnapshot()).toBeNull();
  });
  it("lookup returns only existing receipt without loading Google", async () => {
    const api = await frontend(),
      send = vi.fn().mockResolvedValue({ id: "committed-owned-receipt" });
    expect(
      await api.protectedCall("community_review_send", true, send, true),
    ).toEqual({ id: "committed-owned-receipt" });
    expect(send).toHaveBeenCalledExactlyOnceWith({ stage: "receipt" });
    expect(clientState.execute).not.toHaveBeenCalled();
  });
  it("off ignores unused bad config; observe bad config never breaks baseline", async () => {
    vi.stubEnv("RECAPTCHA_THRESHOLD", "not-a-number");
    vi.stubEnv("RECAPTCHA_MODE", "off");
    expect(await authorizeProtection(intent())).toBeNull();
    vi.stubEnv("RECAPTCHA_MODE", "observe");
    expect(await authorizeProtection(intent(), envelope())).toBeNull();
    expect(state.assessment).not.toHaveBeenCalled();
    vi.stubEnv("RECAPTCHA_MODE", "enforce");
    expect(
      (await errorDetails(authorizeProtection(intent(), envelope()))).reason,
    ).toBe("unavailable");
  });
});

describe("attached-identity REST adapter boundary (all fetches stubbed)", () => {
  async function actualAdapter() {
    vi.stubEnv("RECAPTCHA_LIVE_ENABLED", "true");
    const config = {
      ...recaptchaConfig(),
      scoreKey: "fixture-score-key",
      challengeKey: "fixture-policy-key",
      hosts: ["example.test"],
    };
    const actual = await vi.importActual<
      typeof import("../../functions/src/recaptcha")
    >("../../functions/src/recaptcha");
    return { config, actual };
  }
  it("sends only token/key/fixed server action, correct project and one request", async () => {
    const { config, actual } = await actualAdapter(),
      fetcher = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            tokenProperties: {
              valid: true,
              action: "community_review_send",
              hostname: "example.test",
            },
            riskAnalysis: { score: 0.9 },
          }),
        ),
      );
    vi.stubGlobal("fetch", fetcher);
    expect(
      await actual.assessRecaptcha(envelope(), "community_review_send", config),
    ).toMatchObject({ valid: true, score: 0.9 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toBe(
      "https://recaptchaenterprise.googleapis.com/v1/projects/satsuniccode/assessments",
    );
    const event = JSON.parse(options.body).event;
    expect(Object.keys(event).sort()).toEqual([
      "expectedAction",
      "siteKey",
      "token",
    ]);
    expect(event.expectedAction).toBe("community_review_send");
    expect(event.siteKey).toBe("fixture-score-key");
  });
  it.each([401, 403, 429, 500])(
    "HTTP%s never retries or leaks provider body",
    async (status) => {
      const { config, actual } = await actualAdapter(),
        cancel = vi.fn(),
        body = new ReadableStream<Uint8Array>({ cancel }),
        fetcher = vi.fn().mockResolvedValue(new Response(body, { status }));
      vi.stubGlobal("fetch", fetcher);
      await expect(
        actual.assessRecaptcha(envelope(), "community_review_send", config),
      ).rejects.toThrow("RECAPTCHA_PROVIDER_UNAVAILABLE");
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(cancel).toHaveBeenCalledTimes(1);
    },
  );
  it("provider error stays bounded when error-body cancellation itself rejects", async () => {
    const { config, actual } = await actualAdapter(),
      cancel = vi
        .fn()
        .mockRejectedValue(new Error("Untrusted cancellation error")),
      body = new ReadableStream<Uint8Array>({ cancel }),
      fetcher = vi.fn().mockResolvedValue(new Response(body, { status: 500 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(
      actual.assessRecaptcha(envelope(), "community_review_send", config),
    ).rejects.toThrow("RECAPTCHA_PROVIDER_UNAVAILABLE");
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("bounds response bytes before parsing", async () => {
    const { config, actual } = await actualAdapter();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("x".repeat(65537))),
    );
    await expect(
      actual.assessRecaptcha(envelope(), "community_review_send", config),
    ).rejects.toThrow("RECAPTCHA_RESPONSE_INVALID");
  });
  it("bounds request lifetime and aborts with no automatic retry", async () => {
    const { config, actual } = await actualAdapter();
    vi.useFakeTimers();
    const fetcher = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetcher);
    const work = actual.assessRecaptcha(
        envelope(),
        "community_review_send",
        config,
      ),
      rejected = expect(work).rejects.toThrow("RECAPTCHA_TIMEOUT");
    await vi.advanceTimersByTimeAsync(8001);
    await rejected;
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]![1].signal.aborted).toBe(true);
  });
  it.each(["FAILED", "PASSED", "NOCAPTCHA"])(
    "score key cannot treat unexpected%s as silent approval",
    async (challenge) => {
      state.assessment.mockResolvedValueOnce({
        valid: true,
        score: 0.9,
        challenge,
      });
      expect(
        (await errorDetails(authorizeProtection(intent(), envelope()))).reason,
      ).toBe("rejected");
    },
  );
});

describe("UI job lifecycle and cancellation boundary", () => {
  it("cancel before dispatch stops score completion without a write", async () => {
    const api = await frontend(),
      job = api.beginProtectionJob(),
      send = vi.fn();
    let finish!: (token: string) => void;
    clientState.execute.mockImplementationOnce(
      () =>
        new Promise<string>((r) => {
          finish = r;
        }),
    );
    const work = api.protectedCall(
        "community_review_send",
        false,
        send,
        false,
        job.signal,
      ),
      rejected = expect(work).rejects.toMatchObject({ reason: "cancelled" });
    await vi.waitFor(() => expect(clientState.execute).toHaveBeenCalled());
    job.cancel();
    finish("late-fixture-score-token");
    await rejected;
    job.finish();
    expect(send).not.toHaveBeenCalled();
  });
  it("close during dispatch becomes unknown, never an invented cancellation success", async () => {
    const api = await frontend(),
      job = api.beginProtectionJob();
    let finish!: (value: unknown) => void;
    const send = vi.fn().mockImplementation(
      () =>
        new Promise((r) => {
          finish = r;
        }),
    );
    const work = api.protectedCall(
        "community_review_send",
        false,
        send,
        false,
        job.signal,
      ),
      rejected = expect(work).rejects.toMatchObject({ reason: "pending" });
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    job.cancel();
    await rejected;
    job.finish();
    finish({ id: "late-committed-receipt" });
    expect(api.verificationSnapshot()).toBeNull();
  });
  it("aborted old job cannot dispatch under a new job/session", async () => {
    const api = await frontend(),
      old = api.beginProtectionJob();
    old.cancel();
    old.finish();
    const current = api.beginProtectionJob(),
      send = vi.fn();
    await expect(
      api.protectedCall(
        "community_review_send",
        false,
        send,
        false,
        old.signal,
      ),
    ).rejects.toMatchObject({ reason: "cancelled" });
    expect(send).not.toHaveBeenCalled();
    current.finish();
  });
  it("UI supports one active final-send job; finished jobs release the slot", async () => {
    const api = await frontend(),
      first = api.beginProtectionJob();
    expect(() => api.beginProtectionJob()).toThrow();
    first.finish();
    const next = api.beginProtectionJob();
    next.finish();
  });
  it("attempt expiry is enforced alongside grant expiry", async () => {
    const permit = (await authorizeProtection(intent(), envelope()))!;
    state.rows.get(permit.ref.path)!.expiresAtMs = Date.now() - 1;
    expect(
      (
        await errorDetails(
          db.runTransaction((tx) => consumeProtection(tx, permit)),
        )
      ).reason,
    ).toBe("expired");
  });
});

describe("owned policy loader resource lifecycle", () => {
  it("already canceled policy load appends no script", async () => {
    const api = await frontend(),
      controller = new AbortController();
    controller.abort();
    await expect(
      api.loadRecaptcha("fixture-policy", "vi", 1, controller.signal),
    ).rejects.toMatchObject({ reason: "cancelled" });
    expect(clientState.scripts).toHaveLength(0);
  });
  it("canceling in-flight binding removes only its own node; next binding can load", async () => {
    const api = await frontend(),
      controller = new AbortController();
    const first = api.loadRecaptcha(
      "fixture-policy",
      "vi",
      1,
      controller.signal,
    );
    controller.abort();
    await expect(first).rejects.toMatchObject({ reason: "cancelled" });
    expect(clientState.scripts[0].remove).toHaveBeenCalledTimes(1);
    await api.loadRecaptcha("fixture-policy", "vi", 2);
    expect(clientState.scripts[1].remove).toHaveBeenCalledTimes(1);
  });
  it("completed policy loader is removed while shared score loader stays cached", async () => {
    const api = await frontend();
    await api.loadRecaptcha("fixture-score", "vi");
    await api.loadRecaptcha("fixture-policy", "vi", 1);
    expect(clientState.scripts[0].remove).not.toHaveBeenCalled();
    expect(clientState.scripts[1].remove).toHaveBeenCalledTimes(1);
    await api.loadRecaptcha("fixture-score", "vi");
    expect(clientState.scripts).toHaveLength(2);
  });
});

describe("stable logical operation identity", () => {
  it("explicit original request ID survives bounded cache eviction during receipt lookup", async () => {
    await frontend();
    vi.stubEnv("VITE_RECAPTCHA_ENABLED", "false");
    clientState.rpc.mockReset();
    clientState.rpc.mockRejectedValue({ code: "functions/internal" });
    const { changeCommunity } =
      await import("../../apps/web/src/features/community/api");
    const requestId = randomUUID();
    const command = {
      action: "saveReview",
      draft: false,
      input: { headline: "Original unresolved draft" },
    };
    await expect(changeCommunity(command, { requestId })).rejects.toMatchObject(
      { code: "functions/internal" },
    );
    for (let n = 0; n < 55; n++) {
      await expect(
        changeCommunity(
          { ...command, input: { headline: `Other unresolved draft ${n}` } },
          { requestId: randomUUID() },
        ),
      ).rejects.toMatchObject({ code: "functions/internal" });
    }
    clientState.rpc.mockResolvedValueOnce({ data: { id: "original-receipt" } });
    expect(
      await changeCommunity(command, { lookupOnly: true, requestId }),
    ).toEqual({ id: "original-receipt" });
    const first = clientState.rpc.mock.calls[0]![0],
      last = clientState.rpc.mock.calls.at(-1)![0];
    expect(last.requestId).toBe(first.requestId);
    expect(last.input).toEqual(first.input);
    expect(last.protection).toEqual({ stage: "receipt" });
    expect(clientState.rpc).toHaveBeenCalledTimes(57);
    expect(clientState.execute).not.toHaveBeenCalled();
  });
  it("provider rejection is incomplete verification rather than an invented expiry", async () => {
    const api = await frontend(),
      send = vi.fn().mockRejectedValue({
        details: { kind: "recaptcha", reason: "rejected" },
      });
    await expect(
      api.protectedCall("community_review_send", false, send),
    ).rejects.toMatchObject({ reason: "incomplete" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(api.verificationSnapshot()).toBeNull();
  });
});

describe("uncertain dispatch and account-bound recovery", () => {
  it("dispatch timeout is unresolved and late completion cannot trigger a second send", async () => {
    const api = await frontend();
    vi.useFakeTimers();
    let finish!: (value: unknown) => void;
    const send = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const work = api.protectedCall("community_review_send", true, send),
      rejected = expect(work).rejects.toMatchObject({ reason: "pending" });
    await vi.advanceTimersByTimeAsync(80001);
    await rejected;
    finish({ id: "late-receipt" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(clientState.execute).not.toHaveBeenCalled();
  });
  it("account switch after dispatch remains unresolved and never dispatches again", async () => {
    const api = await frontend();
    let finish!: (value: unknown) => void;
    const send = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const work = api.protectedCall("community_review_send", true, send),
      rejected = expect(work).rejects.toMatchObject({ reason: "pending" });
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    clientState.user = { uid: "other-account" };
    clientState.listener?.(clientState.user);
    await rejected;
    finish({ id: "late-receipt" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(api.verificationSnapshot()).toBeNull();
  });
  it("recovery closure rejects another account but remains usable after original account returns", async () => {
    const api = await frontend(),
      send = vi.fn().mockResolvedValue({ id: "original-receipt" }),
      bound = api.bindProtectionWork(send);
    clientState.user = { uid: "other-account" };
    expect(() => bound(true)).toThrowError(api.VerificationError);
    expect(send).not.toHaveBeenCalled();
    clientState.user = { uid: "fixture-owner" };
    expect(await bound(true)).toEqual({ id: "original-receipt" });
    expect(send).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe("neutral admission-limit recovery", () => {
  it("server-owned capacity limit has no action popup and is not a personal business-quota error", async () => {
    const api = await frontend(),
      send = vi
        .fn()
        .mockRejectedValue({
          code: "functions/resource-exhausted",
          details: { kind: "recaptcha", reason: "limited" },
        });
    await expect(
      api.protectedCall("community_review_send", false, send),
    ).rejects.toMatchObject({ reason: "limited" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(api.verificationSnapshot()).toBeNull();
  });
});
