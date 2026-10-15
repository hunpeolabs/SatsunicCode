import {
  beforeAll,
  beforeEach,
  afterAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import type { CallableRequest } from "firebase-functions/https";
import type { ProtectionEnvelope } from "../../packages/contracts/src/protection";
import { communityRequest } from "../../packages/contracts/src/community";
import { logoPng } from "../helpers/logo";
const privateProfile = process.env.RECAPTCHA_S1_PRIVATE === "true";
if (
  process.env.FIRESTORE_EMULATOR_HOST !==
    (privateProfile ? "127.0.0.1:18182" : "127.0.0.1:8080") ||
  process.env.FIREBASE_STORAGE_EMULATOR_HOST !==
    (privateProfile ? "127.0.0.1:19182" : "127.0.0.1:9199") ||
  process.env.FUNCTIONS_EMULATOR !== "true"
)
  throw new Error(
    "Explicit local Firestore/Storage hosts and emulator mode required; no production test.",
  );
const state = vi.hoisted(() => ({ assess: vi.fn() }));
vi.mock("../../functions/src/recaptcha", async (original) => ({
  ...(await original<object>()),
  assessRecaptcha: state.assess,
}));
const prefix =
    process.env.RECAPTCHA_TEST_RUN_ID ??
    `recaptcha-s1-${Date.now()}-${randomUUID().slice(0, 6)}`,
  companyId = `${prefix}-company`,
  owners = new Set<string>(),
  tokens = new Set<string>(),
  fixtureRefs = new Set<string>();
const app =
  getApps()[0] ??
  initializeApp({
    projectId: "demo-satsuniccode",
    storageBucket: "demo-satsuniccode.appspot.com",
  });
if (
  app.options.projectId !== "demo-satsuniccode" ||
  !/^recaptcha-s1-[a-zA-Z0-9-]+$/.test(prefix)
)
  throw new Error("Named emulator fixture scope required");
const db = getFirestore(app);
let runCommunity: (typeof import("../../functions/src/community"))["runCommunity"],
  upload: (typeof import("../../functions/src/community"))["uploadCompanyLogo"],
  discard: (typeof import("../../functions/src/community"))["discardCompanyLogo"];
const uid = () => {
  const value = `${prefix}-${randomUUID()}`;
  owners.add(value);
  return value;
};
const score = (): Extract<ProtectionEnvelope, { stage: "score" }> => {
  const token = `${prefix}-${randomUUID()}`;
  tokens.add(token);
  return { stage: "score", token };
};
const challenge = (attemptId: string): ProtectionEnvelope => ({
  ...score(),
  stage: "challenge",
  attemptId,
});
const request = (owner: string, data: unknown) =>
  ({
    data,
    auth: { uid: owner, token: { firebase: { sign_in_provider: "password" } } },
  }) as CallableRequest;
const review = () => ({
  companyId,
  kind: "EMPLOYEE",
  employment: "CURRENT",
  role: "Engineering",
  year: new Date().getUTCFullYear(),
  rating: 4,
  cultureRating: 4,
  growthRating: 4,
  headline: "Useful synthetic experience",
  pros: "Knowledge shared with the team",
  cons: "Planning could be more predictable",
  acknowledged: true,
});
const command = () => ({
  action: "saveReview",
  requestId: randomUUID(),
  input: review(),
  draft: false,
});
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
async function rejected(work: Promise<unknown>) {
  try {
    await work;
    throw new Error("Expected error");
  } catch (error) {
    return error as {
      code: string;
      details?: { kind: string; reason: string; attemptId: string };
    };
  }
}
beforeAll(async () => {
  const module = await import("../../functions/src/community");
  runCommunity = module.runCommunity;
  upload = module.uploadCompanyLogo;
  discard = module.discardCompanyLogo;
  await db.doc(`companies/${companyId}`).create({
    id: companyId,
    name: "reCAPTCHA synthetic fixture",
    country: "VN",
    industry: "Software",
    publicationState: "PUBLISHED",
  });
});
beforeEach(() => {
  vi.stubEnv("RECAPTCHA_MODE", "enforce");
  state.assess.mockReset();
  state.assess.mockImplementation(async (envelope: ProtectionEnvelope) => ({
    valid: true,
    score: 0.9,
    challenge:
      envelope.stage === "challenge" ? "PASSED" : "CHALLENGE_UNSPECIFIED",
  }));
});
afterAll(async () => {
  vi.unstubAllEnvs();
  // Delete only named synthetic owners/known fixture paths, never reset/reseed shared emulator data or reservation counters.
  const refs = new Map<string, FirebaseFirestore.DocumentReference>();
  refs.set(`companies/${companyId}`, db.doc(`companies/${companyId}`));
  for (const path of fixtureRefs) refs.set(path, db.doc(path));
  for (const owner of owners) {
    for (const name of [
      "reviewSubmissions",
      "salarySubmissions",
      "companySuggestions",
      "communityReports",
      "protectionAttempts",
      "companyLogoUploads",
    ]) {
      const rows = await db
        .collection(name)
        .where("ownerUid", "==", owner)
        .limit(100)
        .get();
      for (const row of rows.docs) {
        refs.set(row.ref.path, row.ref);
        if (name === "companyLogoUploads" && row.id.startsWith(owner + "_"))
          await getStorage(app)
            .bucket()
            .file(
              `companyUploads/${owner}/${row.id.slice(owner.length + 1)}/logo.png`,
            )
            .delete({ ignoreNotFound: true });
      }
    }
    const audit = await db
      .collection("communityAudit")
      .where("actorUid", "==", owner)
      .limit(100)
      .get();
    for (const row of audit.docs) refs.set(row.ref.path, row.ref);
    const receipts = await db
      .collection(`users/${owner}/communityRequests`)
      .limit(100)
      .get();
    for (const row of receipts.docs) refs.set(row.ref.path, row.ref);
    for (const path of [
      `communityLimits/${owner}`,
      `companyLogoUploadRate/${owner}`,
      `protectionRate/${hash(owner)}`,
    ])
      refs.set(path, db.doc(path));
  }
  for (const token of tokens)
    refs.set(
      `protectionTokens/${hash(token)}`,
      db.doc(`protectionTokens/${hash(token)}`),
    );
  const all = [...refs.values()];
  for (let i = 0; i < all.length; i += 400) {
    const batch = db.batch();
    for (const ref of all.slice(i, i + 400)) batch.delete(ref);
    await batch.commit();
  }
});
describe("S1 real handler + emulator transactions (provider stub; callable gateway excluded)", () => {
  it("silent final send consumes grant atomically; committed response loss retries receipt without CAPTCHA", async () => {
    const owner = uid(),
      cmd = command(),
      saved = await runCommunity(
        request(owner, { ...cmd, protection: score() }),
      );
    expect(saved.status).toBe("PENDING_MODERATION");
    const receipt = (
      await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).get()
    ).data()!;
    expect(receipt.fingerprint).toBe(
      hash(JSON.stringify(communityRequest.parse(cmd))),
    );
    expect(await runCommunity(request(owner, cmd))).toEqual(saved);
    expect(
      await runCommunity(
        request(owner, { ...cmd, protection: { stage: "receipt" } }),
      ),
    ).toEqual(saved);
    expect(state.assess).toHaveBeenCalledTimes(1);
    const attempts = await db
      .collection("protectionAttempts")
      .where("ownerUid", "==", owner)
      .get();
    expect(attempts.docs[0]!.data().status).toBe("CONSUMED");
    const changed = await rejected(
      runCommunity(
        request(owner, { ...cmd, input: { ...cmd.input, rating: 5 } }),
      ),
    );
    expect(changed.code).toBe("already-exists");
    expect(state.assess).toHaveBeenCalledTimes(1);
  });
  it("genuine decision contract requires challenge before side effect and uses same requestId", async () => {
    const owner = uid(),
      cmd = command();
    const lookup = await rejected(
      runCommunity(
        request(owner, { ...cmd, protection: { stage: "receipt" } }),
      ),
    );
    expect(lookup.details?.reason).toBe("pending");
    expect(state.assess).not.toHaveBeenCalled();
    expect(
      (await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).get())
        .exists,
    ).toBe(false);
    state.assess.mockResolvedValueOnce({
      valid: true,
      score: 0.1,
      challenge: "UNKNOWN",
    });
    const first = await rejected(
      runCommunity(request(owner, { ...cmd, protection: score() })),
    );
    expect(first.details?.reason).toBe("challenge_required");
    expect(
      (await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).get())
        .exists,
    ).toBe(false);
    expect(
      (
        await db
          .collection("reviewSubmissions")
          .where("ownerUid", "==", owner)
          .get()
      ).size,
    ).toBe(0);
    const saved = await runCommunity(
      request(owner, {
        ...cmd,
        protection: challenge(first.details!.attemptId),
      }),
    );
    expect(saved.status).toBe("PENDING_MODERATION");
    expect(state.assess).toHaveBeenCalledTimes(2);
    expect(await runCommunity(request(owner, cmd))).toEqual(saved);
    expect(state.assess).toHaveBeenCalledTimes(2);
  });
  it("legacy receipt identity and strict unknown fields remain compatible", async () => {
    const owner = uid(),
      cmd = command(),
      result = { id: "legacy-owned-result", revision: 2 };
    await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).create({
      fingerprint: hash(JSON.stringify(communityRequest.parse(cmd))),
      result,
    });
    expect(await runCommunity(request(owner, cmd))).toEqual(result);
    expect(state.assess).not.toHaveBeenCalled();
    expect(
      (await rejected(runCommunity(request(owner, { ...cmd, passed: true }))))
        .code,
    ).toBe("invalid-argument");
  });
  it("invalid acknowledgement, auth, quota and ownership fail before assessment", async () => {
    const owner = uid(),
      cmd = command();
    expect(
      (
        await rejected(
          runCommunity(
            request(owner, {
              ...cmd,
              input: { ...cmd.input, acknowledged: false },
              protection: score(),
            }),
          ),
        )
      ).code,
    ).toBe("invalid-argument");
    expect(
      (await rejected(runCommunity({ data: cmd } as CallableRequest))).code,
    ).toBe("unauthenticated");
    await db
      .doc(`communityLimits/${owner}`)
      .set({ hour: Math.floor(Date.now() / 3600000), count: 30 });
    expect(
      (
        await rejected(
          runCommunity(request(owner, { ...cmd, protection: score() })),
        )
      ).code,
    ).toBe("resource-exhausted");
    expect(state.assess).not.toHaveBeenCalled();
    const own = uid(),
      saved = await runCommunity(
        request(own, { ...command(), protection: score() }),
      );
    state.assess.mockClear();
    expect(
      (
        await rejected(
          runCommunity(
            request(uid(), {
              ...command(),
              id: saved.id,
              revision: 0,
              protection: score(),
            }),
          ),
        )
      ).code,
    ).toBe("permission-denied");
    expect(state.assess).not.toHaveBeenCalled();
  });
  it("provider outage has no contribution/receipt; spent reservation is retained", async () => {
    const owner = uid(),
      cmd = command();
    state.assess.mockRejectedValueOnce(new Error("fixture dependency timeout"));
    expect(
      (
        await rejected(
          runCommunity(request(owner, { ...cmd, protection: score() })),
        )
      ).details?.reason,
    ).toBe("unavailable");
    expect(
      (await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).get())
        .exists,
    ).toBe(false);
    const attempts = await db
      .collection("protectionAttempts")
      .where("ownerUid", "==", owner)
      .get();
    expect(attempts.docs[0]!.data().status).toBe("UNAVAILABLE");
    expect(state.assess).toHaveBeenCalledTimes(1);
  });
  it("concurrent same command produces one receipt/audit and at most one assessment", async () => {
    const owner = uid(),
      cmd = command();
    const results = await Promise.allSettled([
      runCommunity(request(owner, { ...cmd, protection: score() })),
      runCommunity(request(owner, { ...cmd, protection: score() })),
    ]);
    expect(results.some((x) => x.status === "fulfilled")).toBe(true);
    expect(state.assess).toHaveBeenCalledTimes(1);
    const receipt = (
      await db.doc(`users/${owner}/communityRequests/${cmd.requestId}`).get()
    ).data()!;
    expect(await runCommunity(request(owner, cmd))).toEqual(receipt.result);
    expect(
      (
        await db
          .collection("communityAudit")
          .where("actorUid", "==", owner)
          .get()
      ).size,
    ).toBe(1);
  });
  it("business revision race rolls back domain writes and leaves grant unconsumed", async () => {
    const owner = uid(),
      saved = await runCommunity(
        request(owner, { ...command(), protection: score() }),
      );
    state.assess.mockImplementationOnce(async () => {
      await db.doc(`reviewSubmissions/${saved.id}`).update({ revision: 1 });
      return { valid: true, score: 0.9, challenge: "CHALLENGE_UNSPECIFIED" };
    });
    const edit = { ...command(), id: saved.id, revision: 0 };
    expect(
      (
        await rejected(
          runCommunity(request(owner, { ...edit, protection: score() })),
        )
      ).code,
    ).toBe("aborted");
    expect(
      (await db.doc(`users/${owner}/communityRequests/${edit.requestId}`).get())
        .exists,
    ).toBe(false);
    const attempts = await db
      .collection("protectionAttempts")
      .where("ownerUid", "==", owner)
      .get();
    expect(attempts.docs.some((x) => x.data().status === "AUTHORIZED")).toBe(
      true,
    );
  });
  it("logo has separate intent, stable retry, payload conflict and deletion tombstone", async () => {
    const owner = uid(),
      uploadId = randomUUID(),
      data = logoPng().toString("base64"),
      input = { uploadId, data };
    expect(
      await upload.run(request(owner, { ...input, protection: score() })),
    ).toEqual({ uploadId });
    expect(await upload.run(request(owner, input))).toEqual({ uploadId });
    expect(state.assess).toHaveBeenCalledTimes(1);
    expect(
      (await db.doc(`companyLogoUploads/${owner}_${uploadId}`).get()).data()
        ?.state,
    ).toBe("READY");
    expect(
      await upload.run(
        request(owner, {
          ...input,
          data: logoPng(2, 2, true).toString("base64"),
        }),
      ),
    ).toEqual({ uploadId });
    expect(state.assess).toHaveBeenCalledTimes(1);
    expect(
      (
        await rejected(
          upload.run(
            request(owner, {
              ...input,
              data: logoPng(3, 2).toString("base64"),
              protection: score(),
            }),
          ),
        )
      ).code,
    ).toBe("already-exists");
    await discard.run(request(owner, { uploadId }));
    expect((await rejected(upload.run(request(owner, input)))).code).toBe(
      "already-exists",
    );
  });
  it("logo quota is checked before any assessment or storage write", async () => {
    const owner = uid(),
      uploadId = randomUUID();
    await db
      .doc(`companyLogoUploadRate/${owner}`)
      .set({ hour: Math.floor(Date.now() / 3600000), count: 10 });
    expect(
      (
        await rejected(
          upload.run(
            request(owner, {
              uploadId,
              data: logoPng().toString("base64"),
              protection: score(),
            }),
          ),
        )
      ).code,
    ).toBe("resource-exhausted");
    expect(state.assess).not.toHaveBeenCalled();
    expect(
      (await db.doc(`companyLogoUploads/${owner}_${uploadId}`).get()).exists,
    ).toBe(false);
  });
  it("salary final submit is guarded while receipt replay preserves compensation semantics", async () => {
    const owner = uid(),
      cmd = {
        action: "saveSalary",
        requestId: randomUUID(),
        input: {
          companyId,
          country: "VN",
          role: "SOFTWARE_ENGINEER",
          level: "MID",
          experience: "3_5",
          employmentType: "FULL_TIME",
          currency: "VND",
          basis: "GROSS",
          year: new Date().getUTCFullYear(),
          base: 30000000,
          period: "MONTH",
          payPeriods: 12,
          bonus: null,
          bonusKind: "ACTUAL",
          equity: null,
          equityKind: "ANNUAL_VESTED",
          signOn: null,
          acknowledged: true,
        },
      };
    expect(
      (await rejected(runCommunity(request(owner, cmd)))).details?.reason,
    ).toBe("score_required");
    expect(state.assess).not.toHaveBeenCalled();
    const saved = await runCommunity(
      request(owner, { ...cmd, protection: score() }),
    );
    expect(saved.status).toBe("PENDING_MODERATION");
    const row = (await db.doc(`salarySubmissions/${saved.id}`).get()).data()!;
    expect(row.input.base).toBe(30000000);
    expect(row.input.bonus).toBeNull();
    expect(
      await runCommunity(
        request(owner, { ...cmd, protection: { stage: "receipt" } }),
      ),
    ).toEqual(saved);
    expect(state.assess).toHaveBeenCalledTimes(1);
  });
  it("report step-up cannot write first; lookup is read-only and moderation stays private", async () => {
    const owner = uid(),
      target = `${prefix}-public-${randomUUID()}`;
    fixtureRefs.add(`publicReviews/${target}`);
    fixtureRefs.add(`reviewPublicMappings/${target}`);
    await db.doc(`publicReviews/${target}`).create({ helpful: 0 });
    await db
      .doc(`reviewPublicMappings/${target}`)
      .create({ submissionId: `${prefix}-not-owned` });
    const cmd = {
      action: "report",
      requestId: randomUUID(),
      id: target,
      reason: "Synthetic report needs moderator review",
    };
    state.assess.mockResolvedValueOnce({
      valid: true,
      score: 0.1,
      challenge: "UNKNOWN",
    });
    const first = await rejected(
      runCommunity(request(owner, { ...cmd, protection: score() })),
    );
    expect(first.details?.reason).toBe("challenge_required");
    expect(
      (
        await db
          .collection("communityReports")
          .where("ownerUid", "==", owner)
          .get()
      ).size,
    ).toBe(0);
    const saved = await runCommunity(
      request(owner, {
        ...cmd,
        protection: challenge(first.details!.attemptId),
      }),
    );
    const row = (await db.doc(`communityReports/${saved.id}`).get()).data()!;
    expect(row.status).toBe("PENDING_MODERATION");
    expect(row.input.reason).toBe(cmd.reason);
    expect(
      (await db.doc(`publicReviews/${target}`).get()).data()!.helpful,
    ).toBe(0);
    expect(
      await runCommunity(
        request(owner, { ...cmd, protection: { stage: "receipt" } }),
      ),
    ).toEqual(saved);
    expect(state.assess).toHaveBeenCalledTimes(2);
  });
  it("ready logo and final company send have separate protection; challenge cancel keeps upload reusable", async () => {
    const owner = uid(),
      uploadId = randomUUID(),
      data = logoPng().toString("base64");
    await upload.run(request(owner, { uploadId, data, protection: score() }));
    expect(
      await upload.run(
        request(owner, { uploadId, data, protection: { stage: "receipt" } }),
      ),
    ).toEqual({ uploadId });
    const cmd = {
      action: "suggestCompanyProfile",
      requestId: randomUUID(),
      input: {
        name: `Synthetic ${randomUUID()}`,
        industry: "Software",
        country: "VN",
        headquarters: "12 Synthetic Street, Hanoi",
        phone: "+84 24 1234 5678",
        website: "https://example.test",
        logoUploadId: uploadId,
        acknowledged: true,
      },
    };
    state.assess.mockResolvedValueOnce({
      valid: true,
      score: 0.1,
      challenge: "UNKNOWN",
    });
    const first = await rejected(
      runCommunity(request(owner, { ...cmd, protection: score() })),
    );
    expect(first.details?.reason).toBe("challenge_required");
    expect(
      (await db.doc(`companyLogoUploads/${owner}_${uploadId}`).get()).data()!
        .claimedCompanyId,
    ).toBeNull();
    expect(
      (
        await db
          .collection("companySuggestions")
          .where("ownerUid", "==", owner)
          .get()
      ).size,
    ).toBe(0);
    // Read-only recovery during an incomplete challenge cannot claim or submit the logo.
    expect(
      (
        await rejected(
          runCommunity(
            request(owner, { ...cmd, protection: { stage: "receipt" } }),
          ),
        )
      ).details?.reason,
    ).toBe("pending");
    expect(state.assess).toHaveBeenCalledTimes(2);
    const saved = await runCommunity(
      request(owner, {
        ...cmd,
        protection: challenge(first.details!.attemptId),
      }),
    );
    expect(saved.status).toBe("PENDING_MODERATION");
    expect(
      (await db.doc(`companyLogoUploads/${owner}_${uploadId}`).get()).data()!
        .claimedCompanyId,
    ).toBe(saved.id);
    expect(
      await runCommunity(
        request(owner, { ...cmd, protection: { stage: "receipt" } }),
      ),
    ).toEqual(saved);
    expect(state.assess).toHaveBeenCalledTimes(3);
  });
  if (privateProfile)
    it("private global admission cap gives neutral typed limit before provider or business write", async () => {
      const owner = uid(),
        cmd = command();
      // This mutation is restricted to the disposable private emulator profile by exact host/project guards.
      await db
        .doc(`protectionBudget/${new Date().toISOString().slice(0, 7)}`)
        .set({ count: 1000 });
      const failure = await rejected(
        runCommunity(request(owner, { ...cmd, protection: score() })),
      );
      expect(failure.code).toBe("resource-exhausted");
      expect(failure.details).toMatchObject({
        kind: "recaptcha",
        reason: "limited",
      });
      expect(state.assess).not.toHaveBeenCalled();
      expect(
        (
          await db
            .doc(`users/${owner}/communityRequests/${cmd.requestId}`)
            .get()
        ).exists,
      ).toBe(false);
      expect(
        (
          await db
            .collection("reviewSubmissions")
            .where("ownerUid", "==", owner)
            .get()
        ).size,
      ).toBe(0);
    });
});
