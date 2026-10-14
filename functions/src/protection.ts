import { createHash, randomUUID } from "node:crypto";
import {
  getFirestore,
  type Transaction,
  type DocumentReference,
} from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/https";
import { logger } from "firebase-functions";
import type {
  ProtectionAction,
  ProtectionEnvelope,
  AssessmentEnvelope,
  ProtectionDetails,
} from "../../packages/contracts/src/protection";
import {
  assessRecaptcha,
  recaptchaConfig,
  type RecaptchaConfig,
} from "./recaptcha";

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const ATTEMPT_TTL = 5 * 60000,
  GRANT_TTL = 2 * 60000;
export type ProtectionIntent = {
  uid: string;
  namespace: "community" | "upload";
  operationId: string;
  digest: string;
  action: ProtectionAction;
};
export type ProtectionPermit = ProtectionIntent & {
  ref: DocumentReference;
  attemptId: string;
};
function stop(reason: ProtectionDetails["reason"], attemptId?: string): never {
  throw new HttpsError(
    reason === "pending"
      ? "aborted"
      : reason === "unavailable"
        ? "unavailable"
        : "failed-precondition",
    "Verification did not complete.",
    {
      kind: "recaptcha",
      reason,
      ...(attemptId ? { attemptId } : {}),
    } satisfies ProtectionDetails,
  );
}
function bound(data: Record<string, unknown>, intent: ProtectionIntent) {
  return (
    data.ownerUid === intent.uid &&
    data.digest === intent.digest &&
    data.action === intent.action &&
    data.namespace === intent.namespace &&
    data.operationId === intent.operationId
  );
}
/** Server-only Firestore state. Reserves before external I/O, never refunds uncertain calls. */
export async function authorizeProtection(
  intent: ProtectionIntent,
  envelope?: ProtectionEnvelope,
): Promise<ProtectionPermit | null> {
  if (envelope?.stage === "receipt") stop("pending");
  let config: RecaptchaConfig;
  try {
    config = recaptchaConfig();
  } catch {
    if (process.env.RECAPTCHA_MODE === "observe") {
      logger.info("recaptcha", {
        action: intent.action,
        outcome: "observe_unavailable",
      });
      return null;
    }
    stop("unavailable");
  }
  if (config.mode === "off") return null;
  if (config.mode === "observe") {
    if (envelope) {
      // Observe uses the same admission/limiter; it never classifies missing/error as low risk.
      try {
        await authorizeEnforced(intent, envelope, config);
      } catch {
        logger.info("recaptcha", {
          action: intent.action,
          stage: envelope.stage,
          outcome: "observe_unavailable_or_stepup",
        });
      }
    }
    return null;
  }
  return authorizeEnforced(intent, envelope, config);
}
async function authorizeEnforced(
  intent: ProtectionIntent,
  envelope: AssessmentEnvelope | undefined,
  config: RecaptchaConfig,
): Promise<ProtectionPermit> {
  const db = getFirestore(),
    now = Date.now();
  const ref = db.doc(
    `protectionAttempts/${hash(`${intent.uid}:${intent.namespace}:${intent.operationId}`)}`,
  );
  const claim = randomUUID();
  const reserved = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref),
      previous = snap.data();
    if (previous && !bound(previous, intent))
      throw new HttpsError("already-exists", "Request ID already used.");
    if (
      previous?.status === "AUTHORIZED" &&
      previous.policyMode === config.mode &&
      previous.expiresAtMs > now &&
      previous.grantExpiresAtMs > now
    )
      return { ready: true, attemptId: previous.attemptId as string };
    if (previous?.status === "CONSUMED") stop("expired");
    if (previous?.status === "VERIFYING" && previous.claimExpiresAtMs > now)
      stop("pending");
    const pendingChallenge =
      previous?.status === "CHALLENGE" &&
      previous.policyMode === config.mode &&
      previous.expiresAtMs > now;
    if (pendingChallenge && (!envelope || envelope.stage !== "challenge"))
      stop("challenge_required", previous.attemptId);
    if (!envelope) stop("score_required");
    if (
      envelope.stage === "challenge" &&
      (!pendingChallenge || envelope.attemptId !== previous?.attemptId)
    )
      stop("expired");
    const minute = Math.floor(now / 60000),
      month = new Date(now).toISOString().slice(0, 7);
    const userRef = db.doc(`protectionRate/${hash(intent.uid)}`),
      budgetRef = db.doc(`protectionBudget/${month}`),
      tokenRef = db.doc(`protectionTokens/${hash(envelope.token)}`);
    const [user, budget, used] = await Promise.all([
      tx.get(userRef),
      tx.get(budgetRef),
      tx.get(tokenRef),
    ]);
    if (used.exists) stop("expired");
    const userCount = user.data()?.minute === minute ? user.data()!.count : 0,
      total = budget.data()?.count ?? 0;
    if (userCount >= 6 || total >= config.monthlyLimit)
      throw new HttpsError(
        "resource-exhausted",
        "Verification temporarily limited.",
        { kind: "recaptcha", reason: "limited" } satisfies ProtectionDetails,
      );
    const attemptId = pendingChallenge
      ? (previous!.attemptId as string)
      : randomUUID();
    tx.set(ref, {
      ownerUid: intent.uid,
      namespace: intent.namespace,
      operationId: intent.operationId,
      action: intent.action,
      digest: intent.digest,
      attemptId,
      status: "VERIFYING",
      policyMode: config.mode,
      claim,
      claimExpiresAtMs: now + 15000,
      expiresAtMs: now + ATTEMPT_TTL,
    });
    tx.set(userRef, { minute, count: userCount + 1 });
    tx.set(budgetRef, { count: total + 1 });
    tx.create(tokenRef, { expiresAtMs: now + ATTEMPT_TTL });
    return { ready: false, attemptId };
  });
  const permit = { ...intent, ref, attemptId: reserved.attemptId };
  if (reserved.ready) return permit;
  let assessment;
  try {
    assessment = await assessRecaptcha(envelope!, intent.action, config);
  } catch {
    await db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data();
      if (current?.claim === claim)
        tx.update(ref, { status: "UNAVAILABLE", claimExpiresAtMs: 0 });
    });
    logger.info("recaptcha", {
      action: intent.action,
      stage: envelope!.stage,
      outcome: "unavailable",
    });
    stop("unavailable");
  }
  const scoreVerdictValid =
    envelope!.stage !== "score" ||
    ["UNKNOWN", "CHALLENGE_UNSPECIFIED"].includes(assessment.challenge);
  const allowed =
    scoreVerdictValid &&
    assessment.valid &&
    assessment.score !== null &&
    assessment.score >= config.threshold &&
    (envelope!.stage === "score" ||
      ["PASSED", "NOCAPTCHA"].includes(assessment.challenge));
  const stepUp =
    scoreVerdictValid &&
    envelope!.stage === "score" &&
    assessment.valid &&
    assessment.score !== null &&
    assessment.score < config.threshold;
  await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data();
    if (
      !current ||
      current.claim !== claim ||
      !bound(current, intent) ||
      current.attemptId !== permit.attemptId ||
      current.expiresAtMs <= Date.now()
    )
      stop("expired");
    tx.update(ref, {
      status: allowed ? "AUTHORIZED" : stepUp ? "CHALLENGE" : "REJECTED",
      grantExpiresAtMs: allowed ? Date.now() + GRANT_TTL : 0,
      claimExpiresAtMs: 0,
    });
  });
  logger.info("recaptcha", {
    action: intent.action,
    stage: envelope!.stage,
    outcome: allowed ? "authorized" : stepUp ? "challenge" : "rejected",
  });
  if (!allowed)
    stop(
      stepUp ? "challenge_required" : "rejected",
      stepUp ? permit.attemptId : undefined,
    );
  return permit;
}
/** Read before domain writes; invoke returned write alongside receipt and side effects. */
export async function consumeProtection(
  tx: Transaction,
  permit: ProtectionPermit | null,
): Promise<() => void> {
  if (!permit) return () => {};
  const data = (await tx.get(permit.ref)).data();
  if (
    !data ||
    !bound(data, permit) ||
    data.attemptId !== permit.attemptId ||
    data.status !== "AUTHORIZED" ||
    data.expiresAtMs <= Date.now() ||
    data.grantExpiresAtMs <= Date.now()
  )
    stop("expired");
  return () =>
    tx.update(permit.ref, { status: "CONSUMED", consumedAtMs: Date.now() });
}
