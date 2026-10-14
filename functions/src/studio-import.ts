import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import {
  studioInput,
  studioGrant,
  dependencyIds,
  type StudioInput,
} from "../../packages/domain/src/studio";
import { studioId } from "../../packages/domain/src/studio-projects";
import { changeStudioContentHandler } from "./studio";
import {
  studioOptions,
  studioIdentity,
  parse,
  requireManagement,
  hash,
  receipt,
  finish,
  pageQuery,
  pageResult,
} from "./studio-core";
interface ImportRow {
  id: string;
  input: StudioInput;
  error: "duplicate" | "dependency" | null;
  status: "ready" | "invalid" | "succeeded" | "failed" | "unknown";
  requestId: string;
}
interface ImportJob {
  id: string;
  ownerUid: string;
  inputHash: string;
  dependencyHash: string;
  source: string;
  rows: ImportRow[];
  revision: number;
  expiresAtMs: number;
  atMs: number;
}
export const dryRunStudioImport = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          requestId: z.string().uuid(),
          source: z.string().trim().min(5).max(1000),
          rows: z
            .array(z.object({ id: studioId, input: studioInput }).strict())
            .min(1)
            .max(50),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  if (
    Buffer.byteLength(JSON.stringify(c)) > 200 * 1024 ||
    new Set(c.rows.map((r) => r.id)).size !== c.rows.length
  )
    throw new HttpsError(
      "invalid-argument",
      "Use up to 50 unique rows and 200 KiB.",
    );
  return db.runTransaction(async (tx) => {
    for (const track of [...new Set(c.rows.map((r) => r.input.track))])
      await requireManagement(tx, uid, "import", track);
    const editorial = studioGrant.safeParse(
      (await tx.get(db.doc(`studioAccess/${uid}`))).data(),
    );
    if (
      !editorial.success ||
      !editorial.data.active ||
      editorial.data.expiresAtMs <= Date.now() ||
      !editorial.data.roles.includes("editor") ||
      c.rows.some(
        (r) =>
          !editorial.data.tracks.includes("*") &&
          !editorial.data.tracks.includes(r.input.track),
      )
    )
      throw new HttpsError("permission-denied", "Editorial access required.");
    const r = await receipt(tx, uid, c, "import-dry-run");
    if (r.result) return r.result;
    const deps = [...new Set(c.rows.flatMap((r) => dependencyIds(r.input)))];
    if (deps.length > 50)
      throw new HttpsError(
        "invalid-argument",
        "Use up to 50 dependencies per import.",
      );
    const [existing, dependencies] = await Promise.all([
      Promise.all(
        c.rows.map((row) => tx.get(db.doc(`studioContent/${row.id}`))),
      ),
      Promise.all(deps.map((id) => tx.get(db.doc(`studioLive/${id}`)))),
    ]);
    const rows: ImportRow[] = c.rows.map((row, i) => {
      const error = existing[i]!.exists
        ? ("duplicate" as const)
        : dependencyIds(row.input).some(
              (id) => !dependencies.find((d) => d.id === id)?.exists,
            )
          ? ("dependency" as const)
          : null;
      return {
        ...row,
        error,
        status: error ? "invalid" : "ready",
        requestId: crypto.randomUUID(),
      };
    });
    const job: ImportJob = {
      id: c.requestId,
      ownerUid: uid,
      inputHash: hash({ rows: c.rows, source: c.source }),
      dependencyHash: hash(
        dependencies.map((d) => ({
          id: d.id,
          versionKey: d.data()?.versionKey ?? null,
        })),
      ),
      source: c.source,
      rows,
      revision: 1,
      expiresAtMs: Date.now() + 3600000,
      atMs: Date.now(),
    };
    tx.create(db.doc(`studioImports/${job.id}`), job);
    return finish(
      tx,
      r,
      { job },
      {
        actorUid: uid,
        module: "import",
        action: "dry-run",
        resourceId: job.id,
        revision: 1,
      },
    );
  });
});
export const getStudioImport = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(z.object({ id: studioId }).strict(), request.data),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioImports/${c.id}`));
    if (!s.exists || s.data()?.ownerUid !== uid)
      throw new HttpsError("permission-denied", "Import access required.");
    const job = s.data() as ImportJob;
    for (const track of [...new Set(job.rows.map((r) => r.input.track))])
      await requireManagement(tx, uid, "import", track);
    return { job };
  });
});
export const listStudioImports = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(z.object({ cursor: studioId.optional() }).strict(), request.data),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const grant = await requireManagement(tx, uid, "import");
    const rows = await tx.get(
      pageQuery(
        db.collection("studioImports").where("ownerUid", "==", uid),
        c.cursor,
      ),
    );
    const page = pageResult(rows.docs, (d, id) => {
      const j = d as ImportJob;
      return {
        id,
        source: j.source,
        revision: j.revision,
        atMs: j.atMs,
        succeeded: j.rows.filter((r) => r.status === "succeeded").length,
        total: j.rows.length,
        allowed: j.rows.every(
          (r) =>
            grant.tracks.includes("*") || grant.tracks.includes(r.input.track),
        ),
      };
    });
    return {
      ...page,
      items: page.items.filter((x) => x.allowed).map(({ allowed, ...x }) => x),
    };
  });
});
export const applyStudioImportBatch = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({ id: studioId, inputHash: z.string().regex(/^[a-f0-9]{64}$/) })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  const job = await db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioImports/${c.id}`));
    if (!s.exists || s.data()?.ownerUid !== uid)
      throw new HttpsError("permission-denied", "Import access required.");
    const job = s.data() as ImportJob;
    for (const track of [...new Set(job.rows.map((r) => r.input.track))])
      await requireManagement(tx, uid, "import", track);
    if (job.inputHash !== c.inputHash || job.expiresAtMs <= Date.now())
      throw new HttpsError("failed-precondition", "Run validation again.");
    const deps = [...new Set(job.rows.flatMap((r) => dependencyIds(r.input)))],
      snapshots = await Promise.all(
        deps.map((id) => tx.get(db.doc(`studioLive/${id}`))),
      );
    if (
      hash(
        snapshots.map((d) => ({
          id: d.id,
          versionKey: d.data()?.versionKey ?? null,
        })),
      ) !== job.dependencyHash
    )
      throw new HttpsError(
        "aborted",
        "A linked publication changed. Validate again.",
      );
    return job;
  });
  for (const row of job.rows
    .filter((r) => ["ready", "unknown"].includes(r.status))
    .slice(0, 10)) {
    let status: ImportRow["status"] = "succeeded";
    try {
      await changeStudioContentHandler(
        {
          ...request,
          data: {
            requestId: row.requestId,
            id: row.id,
            action: "save",
            expectedRevision: 0,
            input: row.input,
          },
        },
        async (tx, actorUid) => {
          await requireManagement(tx, actorUid, "import", row.input.track);
          const currentJob = (
            await tx.get(db.doc(`studioImports/${job.id}`))
          ).data() as ImportJob;
          if (
            currentJob.ownerUid !== actorUid ||
            currentJob.inputHash !== c.inputHash ||
            currentJob.expiresAtMs <= Date.now()
          )
            throw new HttpsError("failed-precondition", "Validate again.");
          const deps = [
            ...new Set(currentJob.rows.flatMap((r) => dependencyIds(r.input))),
          ];
          const snapshots = await Promise.all(
            deps.map((id) => tx.get(db.doc(`studioLive/${id}`))),
          );
          if (
            hash(
              snapshots.map((d) => ({
                id: d.id,
                versionKey: d.data()?.versionKey ?? null,
              })),
            ) !== currentJob.dependencyHash
          )
            throw new HttpsError("aborted", "A linked publication changed.");
        },
      );
    } catch (e) {
      const code = e instanceof HttpsError ? e.code : "unknown";
      status = [
        "invalid-argument",
        "permission-denied",
        "failed-precondition",
        "aborted",
        "already-exists",
      ].includes(code)
        ? "failed"
        : "unknown";
    }
    await db.runTransaction(async (tx) => {
      const ref = db.doc(`studioImports/${c.id}`),
        s = await tx.get(ref),
        current = s.data() as ImportJob;
      for (const track of [...new Set(current.rows.map((r) => r.input.track))])
        await requireManagement(tx, uid, "import", track);
      const rows = current.rows.map((r) =>
        r.id === row.id
          ? { ...r, status: r.status === "succeeded" ? r.status : status }
          : r,
      );
      tx.update(ref, { rows, revision: current.revision + 1 });
    });
  }
  return { id: c.id };
});

export const revalidateStudioImport = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          requestId: z.string().uuid(),
          id: studioId,
          expectedRevision: z.number().int().positive(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`studioImports/${c.id}`),
      s = await tx.get(ref);
    if (!s.exists || s.data()?.ownerUid !== uid)
      throw new HttpsError("permission-denied", "Import access required.");
    const job = s.data() as ImportJob;
    for (const track of [...new Set(job.rows.map((r) => r.input.track))])
      await requireManagement(tx, uid, "import", track);
    const r = await receipt(tx, uid, c, "import-revalidate");
    if (r.result) return r.result;
    if (job.revision !== c.expectedRevision)
      throw new HttpsError("aborted", "Job changed.");
    const deps = [...new Set(job.rows.flatMap((r) => dependencyIds(r.input)))],
      dependencies = await Promise.all(
        deps.map((id) => tx.get(db.doc(`studioLive/${id}`))),
      );
    const records = await Promise.all(
        job.rows.map((row) => tx.get(db.doc(`studioContent/${row.id}`))),
      ),
      receipts = await Promise.all(
        job.rows.map((row) =>
          tx.get(db.doc(`studioReceipts/${uid}-${row.requestId}`)),
        ),
      );
    const rows: ImportRow[] = job.rows.map((row, i) => {
      if (
        row.status === "succeeded" ||
        (receipts[i]!.exists && receipts[i]!.data()?.result.id === row.id)
      )
        return { ...row, status: "succeeded", error: null };
      const error = records[i]!.exists
        ? ("duplicate" as const)
        : dependencyIds(row.input).some(
              (id) => !dependencies.find((d) => d.id === id)?.exists,
            )
          ? ("dependency" as const)
          : null;
      return { ...row, error, status: error ? "invalid" : "ready" };
    });
    const next = {
      ...job,
      rows,
      revision: job.revision + 1,
      expiresAtMs: Date.now() + 3600000,
      dependencyHash: hash(
        dependencies.map((d) => ({
          id: d.id,
          versionKey: d.data()?.versionKey ?? null,
        })),
      ),
    };
    tx.update(ref, next);
    return finish(
      tx,
      r,
      { job: next },
      {
        actorUid: uid,
        module: "import",
        action: "revalidate",
        resourceId: job.id,
        revision: next.revision,
      },
    );
  });
});
