import { createHash } from "node:crypto";
import { z } from "zod";
import {
  getFirestore,
  FieldValue,
  type Transaction,
  type Query,
} from "firebase-admin/firestore";
import {
  HttpsError,
  onCall,
  type CallableRequest,
} from "firebase-functions/https";
import {
  dependencyIds,
  STUDIO_DEPENDENCY_LIMIT,
  publicationKey,
  reservedStudioSlugs,
  studioCommand,
  studioGrant,
  studioKind,
  validatePublication,
  type StudioGrant,
  type StudioInput,
  type StudioPublication,
  type StudioRecord,
  type StudioSummary,
} from "../../packages/domain/src/studio";
import { isStudioDsaInput, studioDsaCommand, studioDsaRecord, parseDsaMetadata } from "../../packages/domain/src/studio-dsa";
import { DsaPublicationError, planStudioDsaChange, dsaTransactionPort, applyDsaChangePlan, studioDsaDetail } from "./studio-dsa";
import { getServerDsaPublicRegistry } from "./execution/public-registry";
const local = process.env.FUNCTIONS_EMULATOR === "true";
const options = {
  region: "us-central1",
  enforceAppCheck: !local,
  maxInstances: 2,
};
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const time = () => Date.now();
function identity(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  if (
    (request.auth.token.firebase as { sign_in_provider?: string } | undefined)
      ?.sign_in_provider === "anonymous"
  )
    throw new HttpsError("permission-denied", "Staff account required.");
  if (!local && process.env.STUDIO_ENABLED !== "true")
    throw new HttpsError("unavailable", "Studio is not activated.");
  return request.auth.uid;
}
async function grant(tx: Transaction, uid: string): Promise<StudioGrant> {
  const snap = await tx.get(getFirestore().doc(`studioAccess/${uid}`));
  const parsed = studioGrant.safeParse(snap.data());
  if (
    !parsed.success ||
    !parsed.data.active ||
    parsed.data.expiresAtMs <= time()
  )
    throw new HttpsError("permission-denied", "Studio access required.");
  return parsed.data;
}
function scope(access: StudioGrant, track: string) {
  if (!access.tracks.includes("*") && !access.tracks.includes(track))
    throw new HttpsError("permission-denied", "Track access required.");
}
function role(access: StudioGrant, value: StudioGrant["roles"][number]) {
  if (!access.roles.includes(value))
    throw new HttpsError("permission-denied", "Task access required.");
}
function summary(r: StudioRecord): StudioSummary {
  return {
    id: r.id,
    title: r.input.title,
    slug: r.input.slug,
    kind: r.input.kind,
    track: r.input.track,
    locale: r.input.locale,
    status: r.status,
    revision: r.revision,
    ...(r.liveRevision ? { liveRevision: r.liveRevision } : {}),
    changedAtMs: r.changedAtMs,
  };
}
export const getStudioSession = onCall(options, async (request) => {
  const uid = identity(request);
  return getFirestore().runTransaction(async (tx) => ({
    access: await grant(tx, uid),
  }));
});
const listSchema = z
  .object({
    kind: studioKind.optional(),
    reviewOnly: z.boolean().default(false),
    publishedOnly: z.boolean().default(false),
    search: z.string().trim().max(80).default(""),
    cursor: z
      .object({
        title: z.string().max(160),
        id: z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),
      })
      .strict()
      .optional(),
  })
  .strict();
export const listStudioContent = onCall(options, async (request) => {
  const uid = identity(request),
    data = listSchema.safeParse(request.data);
  if (!data.success)
    throw new HttpsError("invalid-argument", "Invalid filters.");
  return getFirestore().runTransaction(async (tx) => {
    const access = await grant(tx, uid);
    let query: Query = getFirestore().collection("studioContent");
    if (!access.tracks.includes("*"))
      query = query.where("track", "in", access.tracks);
    if (data.data.kind) query = query.where("kind", "==", data.data.kind);
    if (data.data.reviewOnly) query = query.where("actionNeeded", "==", true);
    if (data.data.publishedOnly)
      query = query.where("hasPublished", "==", true);
    const titleField = data.data.publishedOnly
      ? "publishedTitleKey"
      : "titleKey";
    query = query.orderBy(titleField).orderBy("__name__");
    if (data.data.search) {
      const prefix = data.data.search.toLocaleLowerCase("vi");
      query = query
        .where(titleField, ">=", prefix)
        .where(titleField, "<=", prefix + "\uf8ff");
    }
    if (data.data.cursor)
      query = query.startAfter(data.data.cursor.title, data.data.cursor.id);
    const rows = await tx.get(query.limit(21));
    const page = rows.docs.slice(0, 20),
      last = page.at(-1);
    return {
      items: page.map((d) => {
        const r = d.data() as StudioRecord;
        return {
          ...summary(r),
          ...(data.data.publishedOnly ? { title: r.publishedTitle! } : {}),
        };
      }),
      cursor:
        rows.size > 20 && last
          ? { title: last.data()[titleField], id: last.id }
          : null,
    };
  });
});
export const getStudioContent = onCall(options, async (request) => {
  const uid = identity(request),
    parsed = z
      .object({
        id: z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),
        beforeRevision: z.number().int().positive().optional(),
      })
      .strict()
      .safeParse(request.data);
  if (!parsed.success)
    throw new HttpsError("invalid-argument", "Invalid content.");
  return getFirestore().runTransaction(async (tx) => {
    const access = await grant(tx, uid),
      snap = await tx.get(
        getFirestore().doc(`studioContent/${parsed.data.id}`),
      );
    if (!snap.exists) throw new HttpsError("not-found", "Content not found.");
    const record = snap.data() as StudioRecord;
    const boundRecord = isStudioDsaInput((snap.data() as { input?: unknown }).input)
      ? parseDsaMetadata(studioDsaRecord, snap.data()) : null;
    scope(access, record.input.track);
    let versionsQuery = snap.ref
      .collection("publications")
      .orderBy("revision", "desc");
    if (parsed.data.beforeRevision)
      versionsQuery = versionsQuery.where(
        "revision",
        "<",
        parsed.data.beforeRevision,
      );
    const versions = await tx.get(versionsQuery.limit(21));
    let previewDependencies = record.approvedDependencies ?? [];
    if (record.status !== "approved") {
      const ids = boundRecord ? boundRecord.input.relatedIds : dependencyIds(record.input);
      if (ids.length > STUDIO_DEPENDENCY_LIMIT)
        throw new HttpsError(
          "failed-precondition",
          "Too many linked contents.",
        );
      const live = await Promise.all(
        ids.map((id) => tx.get(getFirestore().doc(`studioLive/${id}`))),
      );
      const values = await Promise.all(
        live
          .filter((d) => d.exists)
          .map((d) =>
            tx.get(
              getFirestore().doc(
                `publicStudioVersions/${d.data()!.versionKey}`,
              ),
            ),
          ),
      );
      previewDependencies = values
        .filter((d) => d.exists)
        .map((d) => {
          const p = d.data() as StudioPublication;
          scope(access, p.input.track);
          return {
            id: p.id,
            revision: p.revision,
            key: d.id,
            title: p.input.title,
          };
        });
    }
    const page = versions.docs.slice(0, 20);
    return {
      record,
      ...(boundRecord ? { dsaPublication: await studioDsaDetail(dsaTransactionPort(tx, getFirestore()), boundRecord) } : {}),
      previewDependencies,
      publicationsCursor:
        versions.size > 20 ? page.at(-1)!.data().revision : null,
      publications: page.map((d) => ({
        revision: d.data().revision,
        publishedAtMs: d.data().publishedAtMs,
      })),
    };
  });
});
function neverCommand(): never { throw new HttpsError("invalid-argument", "Invalid content command."); }
/** Each command rechecks current grants and revision inside the same transaction as writes. */
export async function changeStudioContentHandler(
  request: CallableRequest,
  authorize?: (
    tx: Transaction,
    uid: string,
    input: StudioInput | undefined,
  ) => Promise<void>,
) {
  const uid = identity(request),
    parsed = studioCommand.safeParse(request.data);
  const extended = parsed.success ? null : studioDsaCommand.safeParse(request.data);
  if (!parsed.success && (!extended || !extended.success))
    throw new HttpsError("invalid-argument", "Invalid content command.");
  const requestCommand = parsed.success ? parsed.data : extended!.success ? extended!.data : neverCommand();
  const db = getFirestore(), fingerprint = digest(requestCommand);
  return db.runTransaction(async (tx) => {
    const access = await grant(tx, uid);
    if (authorize) {
      if (!parsed.success) throw new HttpsError("failed-precondition", "BOUND_IMPORT_UNSUPPORTED");
      await authorize(tx, uid, parsed.data.input);
    }
    const ref = db.doc(`studioContent/${requestCommand.id}`),
      receiptRef = db.doc(`studioReceipts/${uid}-${requestCommand.requestId}`);
    const [snapshot, receipt] = await Promise.all([
      tx.get(ref),
      tx.get(receiptRef),
    ]);
    const previous = snapshot.exists ? (snapshot.data() as StudioRecord) : null;
    const bound = isStudioDsaInput((snapshot.data() as { input?: unknown } | undefined)?.input) ||
      isStudioDsaInput(requestCommand.input);
    if (bound) {
      if (authorize) throw new HttpsError("failed-precondition", "BOUND_IMPORT_UNSUPPORTED");
      try {
        const port = dsaTransactionPort(tx, db);
        const known = new Map<string, unknown | undefined>([[ref.path, snapshot.exists ? snapshot.data() : undefined],
          [receiptRef.path, receipt.exists ? receipt.data() : undefined]]);
        const plan = await planStudioDsaChange({ get: path => known.has(path) ? Promise.resolve(known.get(path)) : port.get(path) },
          { uid, access, command: requestCommand, now: time() }, getServerDsaPublicRegistry().registration);
        applyDsaChangePlan(tx, db, plan);
        return plan.result;
      } catch (error) {
        if (error instanceof DsaPublicationError) {
          const code = error.code === "REGISTRATION_UNAVAILABLE" ? "unavailable" :
            ["CONTENT_REVISION_CHANGED", "PROMOTION_REVISION_CHANGED", "STALE_PENDING_BASE", "DEPENDENCY_CHANGED"].includes(error.code) ? "aborted" :
            ["STUDIO_ACCESS_REQUIRED", "TRACK_ACCESS_REQUIRED", "TASK_ACCESS_REQUIRED", "AUTHOR_REQUIRED", "INDEPENDENT_REVIEW_REQUIRED", "INDEPENDENT_PUBLISHER_REQUIRED"].includes(error.code) ? "permission-denied" :
            error.code === "RATE_LIMIT" ? "resource-exhausted" : "failed-precondition";
          throw new HttpsError(code, error.code);
        }
        throw new HttpsError("failed-precondition", "INVALID_BOUND_PUBLICATION");
      }
    }
    if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid content command.");
    const c = parsed.data;
    if (previous) scope(access, previous.input.track);
    const taskRole =
      c.action === "approve" || c.action === "return"
        ? "reviewer"
        : c.action === "publish"
          ? "publisher"
          : "editor";
    role(access, taskRole);
    if (c.input) scope(access, c.input.track);
    if (receipt.exists) {
      if (receipt.data()?.fingerprint !== fingerprint)
        throw new HttpsError(
          "already-exists",
          "Request ID reused with different content.",
        );
      return receipt.data()?.result as {
        id: string;
        revision: number;
        status: string;
      };
    }
    if ((previous?.revision ?? 0) !== c.expectedRevision)
      throw new HttpsError("aborted", "Revision changed.");
    const now = time(),
      rateRef = db.doc(`studioRate/${uid}`),
      rate = await tx.get(rateRef);
    const windowStart = Math.floor(now / 60000),
      count =
        rate.data()?.windowStart === windowStart
          ? Number(rate.data()?.count ?? 0)
          : 0;
    if (count >= 120)
      throw new HttpsError(
        "resource-exhausted",
        "Too many changes. Try again later.",
      );
    let next: StudioRecord;
    let publication: StudioPublication | undefined;
    let publicKey: string | undefined;
    if (c.action === "save") {
      role(access, "editor");
      if (!c.input) throw new HttpsError("invalid-argument", "Draft required.");
      scope(access, c.input.track);
      if (previous && previous.createdBy !== uid)
        throw new HttpsError(
          "permission-denied",
          "Only the author can edit this draft.",
        );
      if (
        previous &&
        (previous.input.kind !== c.input.kind ||
          (previous.liveRevision &&
            (previous.input.locale !== c.input.locale ||
              previous.input.track !== c.input.track ||
              previous.input.slug !== c.input.slug)))
      )
        throw new HttpsError(
          "failed-precondition",
          "Published identity and content type cannot change.",
        );
      next = {
        id: c.id,
        input: c.input,
        revision: c.expectedRevision + 1,
        status: "draft",
        createdBy: previous?.createdBy ?? uid,
        changedBy: uid,
        createdAtMs: previous?.createdAtMs ?? now,
        changedAtMs: now,
        ...(previous?.liveRevision
          ? {
              liveRevision: previous.liveRevision,
              ...(previous.publishedTitle
                ? { publishedTitle: previous.publishedTitle }
                : {}),
            }
          : {}),
      };
    } else {
      if (!previous) throw new HttpsError("not-found", "Content not found.");
      next = {
        ...previous,
        revision: previous.revision + 1,
        changedBy: uid,
        changedAtMs: now,
      };
      if (c.action === "restore") {
        role(access, "editor");
        if (previous.createdBy !== uid)
          throw new HttpsError(
            "permission-denied",
            "Only the author can restore this draft.",
          );
        if (!c.restoreRevision)
          throw new HttpsError("invalid-argument", "Version required.");
        const old = await tx.get(
          ref.collection("publications").doc(String(c.restoreRevision)),
        );
        if (!old.exists)
          throw new HttpsError("not-found", "Version not found.");
        next.input = old.data()!.input as StudioInput;
        next.status = "draft";
        delete next.approvedBy;
        delete next.approvedHash;
        delete next.approvedDependencies;
      } else if (c.action === "submit") {
        role(access, "editor");
        if (previous.createdBy !== uid || previous.status !== "draft")
          throw new HttpsError(
            "failed-precondition",
            "Only an authored draft can be submitted.",
          );
        const issues = validatePublication(previous.input);
        if (issues.length)
          throw new HttpsError(
            "failed-precondition",
            "Content needs changes.",
            { issues },
          );
        next.status = "review";
        delete next.reason;
      } else if (c.action === "approve" || c.action === "return") {
        role(access, "reviewer");
        if (previous.createdBy === uid)
          throw new HttpsError(
            "permission-denied",
            "The author cannot review their own content.",
          );
        if (previous.status !== "review")
          throw new HttpsError(
            "failed-precondition",
            "Content is not awaiting review.",
          );
        if (c.action === "return") {
          if (!c.reason || c.reason.length < 5)
            throw new HttpsError("invalid-argument", "A reason is required.");
          next.status = "draft";
          next.reason = c.reason;
          delete next.approvedBy;
          delete next.approvedHash;
          delete next.approvedDependencies;
        } else {
          const deps = dependencyIds(previous.input);
          if (deps.includes(c.id) || deps.length > STUDIO_DEPENDENCY_LIMIT)
            throw new HttpsError(
              "failed-precondition",
              "Invalid dependencies.",
            );
          const liveDeps = await Promise.all(
            deps.map((dep) => tx.get(db.doc(`studioLive/${dep}`))),
          );
          if (liveDeps.some((d) => !d.exists))
            throw new HttpsError(
              "failed-precondition",
              "Linked content must be published first.",
            );
          if (
            !c.expectedDependencyKeys ||
            digest([...c.expectedDependencyKeys].sort()) !==
              digest(liveDeps.map((d) => d.data()!.versionKey as string).sort())
          )
            throw new HttpsError(
              "aborted",
              "Linked content changed. Load the preview again.",
            );
          const values = await Promise.all(
            liveDeps.map((d) =>
              tx.get(db.doc(`publicStudioVersions/${d.data()!.versionKey}`)),
            ),
          );
          for (const value of values) {
            if (!value.exists)
              throw new HttpsError(
                "failed-precondition",
                "Linked publication is missing.",
              );
            scope(access, (value.data() as StudioPublication).input.track);
          }
          next.status = "approved";
          next.approvedBy = uid;
          next.approvedHash = digest(previous.input);
          next.approvedDependencies = liveDeps.map((d, index) => ({
            id: d.id,
            revision: d.data()!.revision,
            key: d.data()!.versionKey,
            title: (values[index]!.data() as StudioPublication).input.title,
          }));
        }
      } else {
        role(access, "publisher");
        if (previous.createdBy === uid)
          throw new HttpsError(
            "permission-denied",
            "The author cannot publish their own content.",
          );
        if (previous.liveRevision === previous.revision)
          throw new HttpsError(
            "failed-precondition",
            "This revision is already published.",
          );
        if (
          previous.status !== "approved" ||
          previous.approvedHash !== digest(previous.input)
        )
          throw new HttpsError(
            "failed-precondition",
            "Approval is not current.",
          );
        if (
          validatePublication(previous.input).length ||
          reservedStudioSlugs.has(previous.input.slug)
        )
          throw new HttpsError(
            "failed-precondition",
            "Publication is not valid or this URL is reserved.",
          );
        publicKey = publicationKey(previous.input);
        const [current, live] = await Promise.all([
          tx.get(db.doc(`publicStudioContent/${publicKey}`)),
          tx.get(db.doc(`studioLive/${c.id}`)),
        ]);
        if (current.exists && current.data()?.id !== c.id)
          throw new HttpsError("already-exists", "This URL is already in use.");
        if (live.exists && live.data()?.key !== publicKey)
          throw new HttpsError(
            "failed-precondition",
            "Published URL cannot change.",
          );
        const dependencies = previous.approvedDependencies;
        if (
          !dependencies ||
          dependencies.length !== dependencyIds(previous.input).length
        )
          throw new HttpsError(
            "failed-precondition",
            "Dependency approval is missing.",
          );
        const pubDeps = await Promise.all(
          dependencies.map((dep) =>
            tx.get(db.doc(`publicStudioVersions/${dep.key}`)),
          ),
        );
        for (const d of pubDeps) {
          if (!d.exists)
            throw new HttpsError(
              "failed-precondition",
              "Linked publication is missing.",
            );
          scope(access, (d.data() as StudioPublication).input.track);
        }
        publication = {
          id: c.id,
          revision: next.revision,
          input: previous.input,
          publishedAtMs: now,
          dependencies,
        };
        next.liveRevision = next.revision;
        next.publishedTitle = previous.input.title;
        next.status = "approved";
      }
    }
    // Single record write plus immutable command receipt/audit; all reads precede writes.
    tx.set(rateRef, { windowStart, count: count + 1 });
    tx.set(ref, {
      ...next,
      kind: next.input.kind,
      track: next.input.track,
      hasPublished: !!next.liveRevision,
      ...(next.publishedTitle
        ? { publishedTitleKey: next.publishedTitle.toLocaleLowerCase("vi") }
        : {}),
      actionNeeded:
        next.status === "review" ||
        (next.status === "approved" && next.liveRevision !== next.revision),
      titleKey: next.input.title.toLocaleLowerCase("vi"),
    });
    if (publication && publicKey) {
      const versionKey = `${c.id}--${next.revision}`;
      tx.create(db.doc(`publicStudioVersions/${versionKey}`), publication);
      tx.set(db.doc(`publicStudioContent/${publicKey}`), {
        ...publication,
        kind: publication.input.kind,
        locale: publication.input.locale,
      });
      tx.create(
        ref.collection("publications").doc(String(next.revision)),
        publication,
      );
      const day = new Date(now).toISOString().slice(0, 10);
      tx.set(
        db.doc(`studioDaily/${publication.input.track}--${day}`),
        { track: publication.input.track, day, count: FieldValue.increment(1) },
        { merge: true },
      );
      tx.set(db.doc(`studioLive/${c.id}`), {
        key: publicKey,
        versionKey,
        revision: next.revision,
      });
    }
    const result = { id: c.id, revision: next.revision, status: next.status };
    const event = {
      actorUid: uid,
      contentId: c.id,
      track: next.input.track,
      action: c.action,
      revision: next.revision,
      atMs: now,
      ...(c.reason ? { reason: c.reason } : {}),
    };
    tx.create(db.doc(`studioAudit/${uid}-${c.requestId}`), event);
    tx.create(receiptRef, { fingerprint, result, atMs: now });
    return result;
  });
}
export const changeStudioContent = onCall(options, (request) =>
  changeStudioContentHandler(request),
);
export const getStudioOverview = onCall(options, async (request) => {
  const uid = identity(request),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const access = await grant(tx, uid);
    let query: Query = db.collection("studioContent"),
      auditQuery: Query = db.collection("studioAudit"),
      dailyQuery: Query = db.collection("studioDaily");
    if (!access.tracks.includes("*")) {
      query = query.where("track", "in", access.tracks);
      auditQuery = auditQuery.where("track", "in", access.tracks);
      dailyQuery = dailyQuery.where("track", "in", access.tracks);
    }
    const startDay = new Date(time() - 29 * 86400000)
      .toISOString()
      .slice(0, 10);
    const [rows, audit, daily] = await Promise.all([
      tx.get(
        query
          .select("input.kind", "input.track", "status", "liveRevision")
          .limit(501),
      ),
      tx.get(auditQuery.orderBy("atMs", "desc").limit(20)),
      tx.get(dailyQuery.where("day", ">=", startDay).orderBy("day").limit(501)),
    ]);
    // Explicit bounded completeness: never show a truncated count as a total.
    const complete = rows.size <= 500,
      sample = rows.docs.slice(0, 500).map((d) => d.data());
    const history = Array.from({ length: 30 }, (_, i) => ({
      day: new Date(time() - (29 - i) * 86400000).toISOString().slice(0, 10),
      count: 0,
    }));
    daily.docs.forEach((d) => {
      const row = history.find((h) => h.day === d.data().day);
      if (row) row.count += d.data().count;
    });
    return {
      complete,
      historyComplete: daily.size <= 500,
      computedAtMs: time(),
      total: complete ? sample.length : null,
      groups: complete
        ? ["lesson", "challenge", "roadmap", "project", "lab"].map((kind) => ({
            kind,
            draft: sample.filter(
              (r) => r.input.kind === kind && r.status === "draft",
            ).length,
            review: sample.filter(
              (r) => r.input.kind === kind && r.status === "review",
            ).length,
            approved: sample.filter(
              (r) => r.input.kind === kind && r.status === "approved",
            ).length,
            published: sample.filter(
              (r) => r.input.kind === kind && r.liveRevision,
            ).length,
          }))
        : [],
      history,
      events: audit.docs.slice(0, 20).map((d) => {
        const e = d.data();
        return {
          action: e.action,
          contentId: e.contentId,
          revision: e.revision,
          atMs: e.atMs,
        };
      }),
    };
  });
});

export const listStudioCatalog = onCall(options, async (request) => {
  const uid = identity(request),
    parsed = listSchema
      .pick({ kind: true, search: true, cursor: true })
      .safeParse(request.data);
  if (!parsed.success)
    throw new HttpsError("invalid-argument", "Invalid catalog filters.");
  return getFirestore().runTransaction(async (tx) => {
    const access = await grant(tx, uid);
    let query: Query = getFirestore().collection("studioCatalog");
    if (!access.tracks.includes("*"))
      query = query.where("track", "in", access.tracks);
    if (parsed.data.kind) query = query.where("kind", "==", parsed.data.kind);
    query = query.orderBy("titleKey").orderBy("__name__");
    if (parsed.data.search) {
      const prefix = parsed.data.search.toLocaleLowerCase("vi");
      query = query
        .where("titleKey", ">=", prefix)
        .where("titleKey", "<=", prefix + "\uf8ff");
    }
    if (parsed.data.cursor)
      query = query.startAfter(parsed.data.cursor.title, parsed.data.cursor.id);
    const rows = await tx.get(query.limit(21)),
      page = rows.docs.slice(0, 20),
      last = page.at(-1);
    return {
      items: page.map((d) => d.data()),
      cursor:
        rows.size > 20 && last
          ? { title: last.data().titleKey, id: last.id }
          : null,
    };
  });
});
