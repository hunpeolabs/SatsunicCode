import type { Transaction } from "firebase-admin/firestore";
import { db, digest, DAY, expiry } from "./core";
import { utcDay } from "../../../packages/domain/src/achievements";
/** Read every dependent source before queuing the correction writes. */
export async function prepareGrowthRetraction(
  tx: Transaction,
  uid: string,
  requestId: string,
) {
  const account = digest({ uid }),
    id = digest({ evaluation: account, requestId }),
    eventRef = db().doc(`growthEvents/${id}`),
    factRef = db().doc(`growthFacts/${id}`);
  const [event, fact, reg] = await tx.getAll(
    eventRef,
    factRef,
    db().doc(`growthAccountRegistrations/${account}`),
  );
  const at = fact!.data()?.occurredAt ?? event!.data()?.occurredAt;
  const patches: {
    ref: FirebaseFirestore.DocumentReference;
    value: Record<string, unknown> | null;
  }[] = [];
  if (typeof at === "number") {
    const day = utcDay(at);
    for (const scope of ["global", "dsa"]) {
      let q: FirebaseFirestore.Query = db()
        .collection("growthFacts")
        .where("accountSubjectKey", "==", account)
        .where("day", "==", day)
        .where("active", "==", true);
      if (scope !== "global") q = q.where("feature", "==", scope);
      const [count, firstSolve] = await Promise.all([
        tx.get(q.count()),
        tx.get(
          q.where("kind", "==", "ACCEPTED").orderBy("occurredAt").limit(2),
        ),
      ]);
      const accepted = firstSolve.docs.find((d) => d.id !== id),
        remaining =
          count.data().count - Number(fact!.exists && fact!.data()!.active);
      patches.push({
        ref: db().doc(
          `growthMemberships/${digest({ scope, day, subjectKey: account })}`,
        ),
        value:
          remaining > 0
            ? {
                solve: !!accepted,
                solveAt: accepted?.data().occurredAt ?? null,
              }
            : null,
      });
    }
  }
  const firsts = await Promise.all([
    tx.get(
      db()
        .collection("growthFacts")
        .where("accountSubjectKey", "==", account)
        .where("active", "==", true)
        .orderBy("occurredAt")
        .limit(2),
    ),
    tx.get(
      db()
        .collection("growthFacts")
        .where("accountSubjectKey", "==", account)
        .where("kind", "==", "ACCEPTED")
        .orderBy("occurredAt")
        .limit(2),
    ),
  ]);
  const activation = firsts[0].docs.find((d) => d.id !== id),
    solve = firsts[1].docs.find((d) => d.id !== id);
  return () => {
    tx.set(
      eventRef,
      { invalidated: true, expireAt: expiry(Date.now() + 120 * DAY) },
      { merge: true },
    );
    tx.delete(factRef);
    for (const p of patches) {
      if (p.value) tx.set(p.ref, p.value, { merge: true });
      else tx.delete(p.ref);
    }
    if (reg!.exists)
      tx.update(reg!.ref, {
        activationAt: activation?.data().occurredAt ?? null,
        solveAt: solve?.data().occurredAt ?? null,
      });
  };
}
