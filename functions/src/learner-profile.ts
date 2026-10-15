import {
  getFirestore,
  FieldValue,
  type Transaction,
} from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { logger } from "firebase-functions";
import {
  learnerActor,
  learnerOptions,
  admitLearnerRead,
} from "./learner-access";
import {
  changeLearnerProfileRequest,
  type LearnerProfile,
} from "../../packages/contracts/src/progress";

export function profileValue(
  data?: FirebaseFirestore.DocumentData,
): LearnerProfile {
  return {
    displayName: data?.displayName ?? "",
    bio: data?.bio ?? "",
    targetRole: data?.targetRole ?? "",
    weeklyDayGoal: data?.weeklyDayGoal ?? null,
    timezone: data?.timezone ?? "UTC",
    revision: data?.revision ?? 0,
    changedAtMs: data?.changedAtMs ?? null,
    timezoneSinceMs: data?.timezoneSinceMs ?? null,
  };
}
/** Read before any transaction write. Shared quota covers private learner commands. */
export async function learnerQuota(tx: Transaction, uid: string) {
  const ref = getFirestore().doc(`users/${uid}/learningRate/current`),
    snap = await tx.get(ref);
  const now = Date.now(),
    minute = Math.floor(now / 60000),
    count = snap.data()?.minute === minute ? snap.data()!.count : 0;
  if (count >= 60)
    throw new HttpsError("resource-exhausted", "Too many learning updates.");
  return { ref, value: { minute, count: count + 1 }, now };
}
export const getLearnerProfile = onCall(learnerOptions, async (request) => {
  const uid = learnerActor(request, "profile-progress");
  if (request.data && Object.keys(request.data).length)
    throw new HttpsError(
      "invalid-argument",
      "No profile selector is accepted.",
    );
  await admitLearnerRead(uid);
  return profileValue(
    (
      await getFirestore().doc(`users/${uid}/learnerProfile/current`).get()
    ).data(),
  );
});
export const changeLearnerProfile = onCall(learnerOptions, async (request) => {
  const uid = learnerActor(request, "profile-progress"),
    parsed = changeLearnerProfileRequest.safeParse(request.data);
  if (!parsed.success)
    throw new HttpsError("invalid-argument", "Invalid learning profile.");
  const data = parsed.data,
    db = getFirestore();
  const result = await db.runTransaction(async (tx) => {
    const receipt = db.doc(`users/${uid}/learnerRequests/${data.requestId}`),
      seen = await tx.get(receipt),
      payload = JSON.stringify(data);
    if (seen.exists) {
      if (seen.data()!.payload !== payload)
        throw new HttpsError("already-exists", "Request ID already used.");
      return seen.data()!.result as LearnerProfile;
    }
    const ref = db.doc(`users/${uid}/learnerProfile/current`),
      old = profileValue((await tx.get(ref)).data());
    if (old.revision !== data.expectedRevision)
      throw new HttpsError(
        "aborted",
        "Profile changed in another session. Reload before saving.",
      );
    const quota = await learnerQuota(tx, uid),
      now = quota.now;
    const timezone = new Intl.DateTimeFormat("en", {
      timeZone: data.input.timezone,
    }).resolvedOptions().timeZone;
    const value: LearnerProfile = {
      ...data.input,
      timezone,
      revision: old.revision + 1,
      changedAtMs: now,
      timezoneSinceMs:
        old.timezone !== timezone
          ? Math.max(now, (old.timezoneSinceMs ?? 0) + 1)
          : old.timezoneSinceMs,
    };
    tx.set(ref, {
      ...value,
      schemaVersion: 1,
      changedDate: FieldValue.serverTimestamp(),
    });
    tx.set(quota.ref, quota.value);
    tx.create(receipt, {
      payload,
      result: value,
      createdDate: FieldValue.serverTimestamp(),
    });
    return value;
  });
  logger.info("learner.command", {
    action: "profile",
    outcome: "acknowledged",
  });
  return result;
});
