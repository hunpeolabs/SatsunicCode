import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, type CallableRequest } from "firebase-functions/https";

const local = process.env.FUNCTIONS_EMULATOR === "true";
export const learnerOptions = {
  region: "us-central1",
  enforceAppCheck: !local,
  maxInstances: 2,
};

const unavailable = () =>
  new HttpsError("failed-precondition", "Learning features are not enabled.", {
    reason: "LEARNER_NOT_ENABLED",
  });
const validUid = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= 128 &&
  value.trim() === value &&
  !/[\/\u0000-\u001f\u007f]/.test(value);

/** Configuration is server-only. An absent or malformed pilot list stays closed. */
function pilotUids(): string[] | null {
  const raw = process.env.LEARNER_PROGRESS_PILOT_UIDS;
  if (!raw || raw.length > 1024) return null;
  try {
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) &&
      values.length >= 1 &&
      values.length <= 5 &&
      values.every(validUid) &&
      new Set(values).size === values.length
      ? values
      : null;
  } catch {
    return null;
  }
}

type LearnerAccessScope = "legacy" | "profile-progress";

/** Unset preserves pilot admission; only an exact public value opts in. */
function profileProgressMode(): "closed" | "pilot" | "public" {
  const mode = process.env.LEARNER_PROGRESS_ACCESS_MODE;
  return mode === undefined
    ? "pilot"
    : mode === "pilot" || mode === "public"
      ? mode
      : "closed";
}

export function learnerActor(
  request: Pick<CallableRequest, "auth" | "app">,
  accessScope: LearnerAccessScope = "legacy",
) {
  if (!request.auth || !validUid(request.auth.uid))
    throw new HttpsError("unauthenticated", "Sign in first.");
  if (
    (request.auth.token.firebase as { sign_in_provider?: string } | undefined)
      ?.sign_in_provider === "anonymous" ||
    (!local &&
      (request.auth.token.firebase as { sign_in_provider?: string } | undefined)
        ?.sign_in_provider !== "google.com")
  )
    throw new HttpsError("permission-denied", "A learner account is required.");
  // onCall verifies the token; this also keeps direct handler use fail-closed.
  if (!local && !request.app)
    throw new HttpsError("unauthenticated", "App verification required.");
  if (accessScope !== "legacy" && accessScope !== "profile-progress")
    throw unavailable();
  if (!local) {
    if (process.env.LEARNER_PROGRESS_ENABLED !== "true") throw unavailable();
    // Only trusted profile/progress call sites opt in. Other callers stay pilot.
    const mode =
      accessScope === "profile-progress" ? profileProgressMode() : "pilot";
    if (mode === "closed") throw unavailable();
    if (mode === "public") return request.auth.uid;
    const pilots = pilotUids();
    if (!pilots) throw unavailable();
    if (!pilots.includes(request.auth.uid))
      throw new HttpsError(
        "permission-denied",
        "Learning access unavailable.",
        {
          reason: "LEARNER_NOT_ENABLED",
        },
      );
  }
  return request.auth.uid;
}

/** Atomic version-checked admission avoids locking readers on the same counter. */
export async function admitLearnerRead(uid: string) {
  const ref = getFirestore().doc(`users/${uid}/learnerReadRate/current`);
  for (let attempt = 0; attempt < 16; attempt++) {
    const snapshot = await ref.get().catch(() => {
        throw new HttpsError("unavailable", "Learning access unavailable.");
      }),
      stored = snapshot.data(),
      minute = Math.floor(Date.now() / 60000);
    if (
      stored &&
      (!Number.isSafeInteger(stored.minute) ||
        stored.minute < 0 ||
        !Number.isSafeInteger(stored.count) ||
        stored.count < 0)
    )
      throw new HttpsError("internal", "Learning access unavailable.");
    const count = stored?.minute === minute ? stored.count : 0;
    if (count >= 60)
      throw new HttpsError("resource-exhausted", "Too many learning requests.");
    try {
      const value = { minute, count: count + 1 };
      if (snapshot.exists) {
        if (!snapshot.updateTime)
          throw new HttpsError("internal", "Learning access unavailable.");
        await ref.update(value, { lastUpdateTime: snapshot.updateTime });
      } else await ref.create(value);
      return;
    } catch (error) {
      // A competing create/update/delete changes the version: re-read rather
      // than overwrite it. Transport ambiguity stays fail-closed.
      if (
        ![5, 6, 9, 10].includes((error as { code?: number } | null)?.code ?? -1)
      )
        throw error instanceof HttpsError
          ? error
          : new HttpsError("unavailable", "Learning access unavailable.");
      if (attempt < 15)
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(attempt * 10, 100) + Math.random() * 30),
        );
    }
  }
  throw new HttpsError("unavailable", "Learning access unavailable.");
}
