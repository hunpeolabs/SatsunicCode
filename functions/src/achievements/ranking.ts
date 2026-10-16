import { onCall, HttpsError } from "firebase-functions/https";
import { onSchedule } from "firebase-functions/scheduler";
import { z } from "zod";
import {
  leaderboardQuery,
  rankScores,
  weekStart,
  utcDay,
} from "../../../packages/domain/src/achievements";
import {
  db,
  options,
  attested,
  enabled,
  parse,
  digest,
  expiry,
  DAY,
  encodeCursor,
  decodeCursor,
  rate,
} from "../growth/core";
/** Bounded full generation. A budget exhaustion never replaces the complete head. */
export async function rebuildLeaderboard() {
  const config = await db().doc("growthConfig/current").get();
  if (config.data()?.achievementsEnabled !== true) return;
  const now = Date.now(),
    version = digest({ ranking: now }),
    rows: {
      key: string;
      uid: string;
      name: string;
      country: string | null;
      all: number;
      week: number;
      month: number;
      revision: number;
    }[] = [];
  let cursor: FirebaseFirestore.DocumentSnapshot | undefined;
  for (let page = 0; page < 201; page++) {
    let q: FirebaseFirestore.Query = db()
      .collectionGroup("achievementPreferences")
      .where("publicParticipation", "==", true)
      .orderBy("__name__");
    if (cursor) q = q.startAfter(cursor);
    const s = await q.limit(50).get();
    if (!s.size) break;
    if (page === 200) throw Error("RANKING_BUDGET");
    const candidates = s.docs.filter(
      (p) => p.id === "current" && p.ref.parent.parent?.parent.id === "users",
    );
    const documents = candidates.length
      ? await db().getAll(
          ...candidates.flatMap((p) => {
            const uid = p.ref.parent.parent!.id;
            return [
              db().doc(`users/${uid}/achievementSummary/current`),
              db().doc(`growthSubjects/${digest({ uid })}`),
            ];
          }),
        )
      : [];
    for (const [index, p] of candidates.entries()) {
      const uid = p.ref.parent.parent?.id;
      if (!uid || p.id !== "current") continue;
      const sum = documents[index * 2]!,
        subject = documents[index * 2 + 1]!;
      if (subject!.data()?.deletionState || subject!.data()?.revokedAtMs)
        continue;
      const v = sum!.data();
      if (!v || v.pending || v.xp <= 0) continue;
      rows.push({
        key: digest({ uid, public: "v1" }),
        revision: v.revision,
        uid,
        name: p.data().publicName,
        country: p.data().displayCountry ? p.data().country : null,
        all: v.xp,
        week: v.periods?.[`week:${weekStart(now)}`] ?? 0,
        month: v.periods?.[`month:${utcDay(now).slice(0, 7)}`] ?? 0,
      });
    }
    cursor = s.docs.at(-1);
    if (s.size < 50) break;
  }
  for (const period of ["week", "month", "all"] as const) {
    const ranked = rankScores(
        rows
          .filter((r) => r[period] > 0)
          .map((r) => ({ ...r, score: r[period] })),
      ),
      id = `${version}_${period}`;
    // Chunks bound the batch and avoid repository.save-style per-row writes.
    for (let start = 0; start < ranked.length; start += 300) {
      const batch = db().batch();
      for (const row of ranked.slice(start, start + 300))
        batch.create(
          db().doc(`leaderboardSnapshots/${id}/achievementRanks/${row.key}`),
          {
            score: row.score,
            rank: row.rank,
            publicName: row.name,
            country: row.country,
            visibilityRef: row.uid,
            scoreRevision: row.revision,
            stableOrderKey: row.key,
            expireAt: expiry(now + 2 * DAY),
          },
        );
      await batch.commit();
    }
    await db().runTransaction(async (tx) => {
      await enabled(tx, "achievements");
      const head = db().doc(`leaderboardHeads/dsa_${period}`),
        old = await tx.get(head);
      if (old.exists && old.data()!.asOf > now) return;
      tx.set(db().doc(`leaderboardSnapshots/${id}`), {
        complete: true,
        asOf: now,
        policyVersion: "v1",
        period,
        count: ranked.length,
        expireAt: expiry(now + 2 * DAY),
      });
      tx.set(head, { snapshotId: id, asOf: now, policyVersion: "v1" });
    });
  }
}
export const refreshAchievementRanking = onSchedule(
  { ...options, schedule: "every 5 minutes" },
  rebuildLeaderboard,
);
export const getLeaderboard = onCall(options, async (r) => {
  attested(r);
  const q = parse(leaderboardQuery, r.data),
    filter = { ...q, cursor: undefined },
    cursor = decodeCursor(
      q.cursor,
      filter,
      z
        .object({
          snapshot: z.string().regex(/^[a-f0-9]{64}_(week|month|all)$/),
          score: z.number(),
          key: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .strict(),
    );
  return db().runTransaction(async (tx) => {
    await enabled(tx, "achievements");
    const tick = await rate(tx, "ranking-read", "global", 600);
    const head = await tx.get(db().doc(`leaderboardHeads/dsa_${q.period}`));
    if (!head.exists) {
      tick();
      return {
        schemaVersion: 1,
        entries: [],
        asOf: null,
        nextCursor: null,
        state: "pending",
      };
    }
    const id = cursor?.snapshot ?? head.data()!.snapshotId,
      snapshot = await tx.get(db().doc(`leaderboardSnapshots/${id}`));
    if (!snapshot.exists || snapshot.data()!.expireAt.toMillis() <= Date.now())
      throw new HttpsError("failed-precondition", "Ranking expired. Reload.");
    let query: FirebaseFirestore.Query = db().collection(
      `leaderboardSnapshots/${id}/achievementRanks`,
    );
    if (q.country) query = query.where("country", "==", q.country);
    query = query.orderBy("score", "desc").orderBy("stableOrderKey");
    if (cursor) query = query.startAfter(cursor.score, cursor.key);
    const rows = await tx.get(query.limit(60)),
      prefs = rows.size
        ? await tx.getAll(
            ...rows.docs.map((d) =>
              db().doc(
                `users/${d.data().visibilityRef}/achievementPreferences/current`,
              ),
            ),
          )
        : [],
      subjects = rows.size
        ? await tx.getAll(
            ...rows.docs.map((d) =>
              db().doc(
                `growthSubjects/${digest({ uid: d.data().visibilityRef })}`,
              ),
            ),
          )
        : [],
      summaries = rows.size
        ? await tx.getAll(
            ...rows.docs.map((d) =>
              db().doc(
                `users/${d.data().visibilityRef}/achievementSummary/current`,
              ),
            ),
          )
        : [];
    const entries: Record<string, unknown>[] = [];
    let consumed = 0;
    for (let i = 0; i < rows.size; i++) {
      consumed = i + 1;
      const v = rows.docs[i]!.data(),
        p = prefs[i]!.data(),
        s = subjects[i]!.data();
      if (
        summaries[i]?.data()?.revision !== v.scoreRevision ||
        !p?.publicParticipation ||
        s?.deletionState ||
        s?.revokedAtMs ||
        (q.country && (!p.displayCountry || p.country !== q.country))
      )
        continue;
      entries.push({
        publicKey: rows.docs[i]!.id,
        name: p.publicName,
        country: p.displayCountry ? p.country : null,
        score: v.score,
        rank: v.rank,
      });
      if (entries.length === 20) break;
    }
    const last = rows.docs[consumed - 1],
      more = consumed < rows.size || rows.size === 60;
    tick();
    return {
      schemaVersion: 1,
      state: "ready",
      entries,
      asOf: snapshot.data()!.asOf,
      policyVersion: "v1",
      period: q.period,
      nextCursor:
        more && last
          ? encodeCursor(filter, {
              snapshot: id,
              score: last.data().score,
              key: last.data().stableOrderKey,
            })
          : null,
    };
  });
});
