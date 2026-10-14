import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { initializeApp as initAdmin, getApps } from "firebase-admin/app";
import { getFirestore as adminDb } from "firebase-admin/firestore";
import { initializeApp, deleteApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInAnonymously,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import {
  blankStudioInput,
  publicationKey,
  type StudioInput,
} from "../../packages/domain/src/studio";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw new Error("Studio integration requires explicit localhost emulators.");
const admin =
    getApps().find((a) => a.name === "studio-test") ??
    initAdmin({ projectId: "demo-satsuniccode" }, "studio-test"),
  db = adminDb(admin),
  prefix = `studio-${Date.now()}`;
const apps: FirebaseApp[] = [];
async function client(
  name: string,
  roles: string[],
  tracks = ["*"],
  anonymous = false,
) {
  const app = initializeApp(
    { projectId: "demo-satsuniccode", apiKey: "demo-not-a-secret" },
    `${prefix}-${name}`,
  );
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const { user } = anonymous
    ? await signInAnonymously(auth)
    : await createUserWithEmailAndPassword(
        auth,
        `${prefix}-${name}@example.test`,
        "local-studio-test-123",
      );
  await db
    .doc(`studioAccess/${user.uid}`)
    .set({ active: true, roles, tracks, expiresAtMs: Date.now() + 3600000 });
  const f = getFunctions(app, "us-central1");
  connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const call = async <T = any>(name: string, data: unknown) =>
    (await httpsCallable<unknown, T>(f, name)(data)).data;
  return {
    uid: user.uid,
    call,
    change: async (command: Record<string, unknown>) => {
      if (command.action === "approve" && !command.expectedDependencyKeys) {
        const d = await call("getStudioContent", { id: command.id });
        command = {
          ...command,
          expectedDependencyKeys: d.previewDependencies.map(
            (dep: { key: string }) => dep.key,
          ),
        };
      }
      return call("changeStudioContent", {
        requestId: crypto.randomUUID(),
        ...command,
      });
    },
  };
}
let author: Awaited<ReturnType<typeof client>>,
  reviewer: typeof author,
  publisher: typeof author,
  outsider: typeof author;
const lesson = (
  slug = `lesson-${crypto.randomUUID().slice(0, 8)}`,
): StudioInput => ({
  ...blankStudioInput("lesson"),
  slug,
  title: `Studio ${slug}`,
  track: "dsa",
  body: "Nội dung nguyên bản.",
  outcome: "Hiểu và thực hành.",
  rights: "Nguyên bản HunpeoLabs.",
});
async function draft(input = lesson()) {
  const id = crypto.randomUUID();
  const result = await author.change({
    action: "save",
    id,
    expectedRevision: 0,
    input,
  });
  return { id, input, revision: result.revision };
}
async function publish(input = lesson()) {
  const d = await draft(input);
  const s = await author.change({
    action: "submit",
    id: d.id,
    expectedRevision: d.revision,
  });
  const a = await reviewer.change({
    action: "approve",
    id: d.id,
    expectedRevision: s.revision,
  });
  const p = await publisher.change({
    action: "publish",
    id: d.id,
    expectedRevision: a.revision,
  });
  return { ...d, revision: p.revision };
}
beforeAll(async () => {
  author = await client("author", ["editor", "reviewer", "publisher"]);
  reviewer = await client("reviewer", ["reviewer"]);
  publisher = await client("publisher", ["publisher"]);
  outsider = await client("outsider", ["editor"], ["other-track"]);
});
describe("Studio real callable / Firestore flow", () => {
  it("persists and reads a draft; rejects anonymous and out-of-scope callers", async () => {
    const d = await draft();
    const read = await author.call("getStudioContent", { id: d.id });
    expect(read.record.input).toEqual(d.input);
    await expect(
      outsider.call("getStudioContent", { id: d.id }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    const anon = await client("anonymous", ["editor"], ["*"], true);
    await expect(anon.call("getStudioSession", {})).rejects.toMatchObject({
      code: "functions/permission-denied",
    });
    await expect(
      author.change({
        action: "save",
        id: d.id,
        expectedRevision: 1,
        input: { ...d.input, hiddenTests: "private" },
      }),
    ).rejects.toMatchObject({ code: "functions/invalid-argument" });
  });
  it("rejects self review and self publishing, then publishes an immutable public version", async () => {
    const d = await draft();
    const s = await author.change({
      action: "submit",
      id: d.id,
      expectedRevision: 1,
    });
    await expect(
      author.change({
        action: "approve",
        id: d.id,
        expectedRevision: s.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    const a = await reviewer.change({
      action: "approve",
      id: d.id,
      expectedRevision: s.revision,
    });
    await expect(
      author.change({
        action: "publish",
        id: d.id,
        expectedRevision: a.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    const p = await publisher.change({
      action: "publish",
      id: d.id,
      expectedRevision: a.revision,
    });
    expect(
      (
        await db.doc(`publicStudioContent/${publicationKey(d.input)}`).get()
      ).data()?.revision,
    ).toBe(p.revision);
    const version = db.doc(`publicStudioVersions/${d.id}--${p.revision}`);
    const original = (await version.get()).data();
    const saved = await author.change({
      action: "save",
      id: d.id,
      expectedRevision: p.revision,
      input: { ...d.input, body: "Bản mới" },
    });
    expect(saved.status).toBe("draft");
    expect((await version.get()).data()).toEqual(original);
    expect(
      (
        await db.doc(`publicStudioContent/${publicationKey(d.input)}`).get()
      ).data()?.input.body,
    ).toBe(d.input.body);
    await expect(
      publisher.change({
        action: "publish",
        id: d.id,
        expectedRevision: saved.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
  });
  it("replays exactly once; altered request and stale revisions fail", async () => {
    const id = crypto.randomUUID(),
      requestId = crypto.randomUUID(),
      input = lesson();
    const command = {
      action: "save",
      id,
      requestId,
      expectedRevision: 0,
      input,
    };
    const result = await author.change(command);
    expect(await author.change(command)).toEqual(result);
    await expect(
      author.change({ ...command, input: { ...input, title: "Khác" } }),
    ).rejects.toMatchObject({ code: "functions/already-exists" });
    await expect(
      author.change({ ...command, requestId: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "functions/aborted" });
    expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
      1,
    );
  });
  it("one of two concurrent edits wins and revoked grants fail immediately", async () => {
    const d = await draft();
    const result = await Promise.allSettled(
      [1, 2].map((n) =>
        author.change({
          action: "save",
          id: d.id,
          expectedRevision: 1,
          input: { ...d.input, title: `Edit ${n}` },
        }),
      ),
    );
    expect(result.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(result.filter((x) => x.status === "rejected")).toHaveLength(1);
    await db.doc(`studioAccess/${author.uid}`).update({ active: false });
    await expect(
      author.call("getStudioContent", { id: d.id }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await db
      .doc(`studioAccess/${author.uid}`)
      .update({ active: true, expiresAtMs: Date.now() - 1 });
    await expect(author.call("getStudioSession", {})).rejects.toMatchObject({
      code: "functions/permission-denied",
    });
    await db
      .doc(`studioAccess/${author.uid}`)
      .update({ expiresAtMs: Date.now() + 3600000 });
  });
  it("restores a published snapshot as draft without altering current public content", async () => {
    const d = await publish();
    const saved = await author.change({
      action: "save",
      id: d.id,
      expectedRevision: d.revision,
      input: { ...d.input, body: "New draft" },
    });
    const restore = await author.change({
      action: "restore",
      id: d.id,
      expectedRevision: saved.revision,
      restoreRevision: d.revision,
    });
    expect(restore.status).toBe("draft");
    expect(
      (await author.call("getStudioContent", { id: d.id })).record.input.body,
    ).toBe(d.input.body);
    expect(
      (
        await db.doc(`publicStudioContent/${publicationKey(d.input)}`).get()
      ).data()?.revision,
    ).toBe(d.revision);
  });
  it("pins reviewed dependency versions even when linked content changes later", async () => {
    const linked = await publish();
    const input: StudioInput = {
      ...lesson(),
      kind: "roadmap",
      nodes: [
        {
          id: "first",
          title: "Bước một",
          outcome: "Học nền tảng",
          optional: false,
          prerequisites: [],
          contentIds: [linked.id],
        },
      ],
    };
    const d = await draft(input),
      s = await author.change({
        action: "submit",
        id: d.id,
        expectedRevision: 1,
      }),
      a = await reviewer.change({
        action: "approve",
        id: d.id,
        expectedRevision: s.revision,
      });
    const edit = await author.change({
      action: "save",
      id: linked.id,
      expectedRevision: linked.revision,
      input: { ...linked.input, body: "Updated linked content" },
    });
    const s2 = await author.change({
        action: "submit",
        id: linked.id,
        expectedRevision: edit.revision,
      }),
      a2 = await reviewer.change({
        action: "approve",
        id: linked.id,
        expectedRevision: s2.revision,
      });
    await publisher.change({
      action: "publish",
      id: linked.id,
      expectedRevision: a2.revision,
    });
    await publisher.change({
      action: "publish",
      id: d.id,
      expectedRevision: a.revision,
    });
    expect(
      (
        await db.doc(`publicStudioContent/${publicationKey(input)}`).get()
      ).data()?.dependencies[0].revision,
    ).toBe(linked.revision);
  });
  it("requires meaningful return reasons and published dependencies", async () => {
    const d = await draft(),
      s = await author.change({
        action: "submit",
        id: d.id,
        expectedRevision: 1,
      });
    await expect(
      reviewer.change({
        action: "return",
        id: d.id,
        expectedRevision: s.revision,
        reason: "x",
      }),
    ).rejects.toMatchObject({ code: "functions/invalid-argument" });
    expect(
      (
        await reviewer.change({
          action: "return",
          id: d.id,
          expectedRevision: s.revision,
          reason: "Bổ sung ví dụ.",
        })
      ).status,
    ).toBe("draft");
    const dep = await draft({ ...lesson(), relatedIds: [crypto.randomUUID()] }),
      sr = await author.change({
        action: "submit",
        id: dep.id,
        expectedRevision: 1,
      });
    await expect(
      reviewer.change({
        action: "approve",
        id: dep.id,
        expectedRevision: sr.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
  });
  it("prevents public slug takeover and preserves bundled content URLs", async () => {
    const d = await publish();
    const other = await draft(d.input),
      s = await author.change({
        action: "submit",
        id: other.id,
        expectedRevision: 1,
      }),
      a = await reviewer.change({
        action: "approve",
        id: other.id,
        expectedRevision: s.revision,
      });
    await expect(
      publisher.change({
        action: "publish",
        id: other.id,
        expectedRevision: a.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/already-exists" });
    const legacy = await draft(lesson("request-window")),
      sr = await author.change({
        action: "submit",
        id: legacy.id,
        expectedRevision: 1,
      }),
      ar = await reviewer.change({
        action: "approve",
        id: legacy.id,
        expectedRevision: sr.revision,
      });
    await expect(
      publisher.change({
        action: "publish",
        id: legacy.id,
        expectedRevision: ar.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
  });
  it("returns persisted scope-bound counts, history and activity", async () => {
    const overview = await publisher.call("getStudioOverview", {});
    expect(overview.complete).toBe(true);
    expect(overview.total).toBeGreaterThan(0);
    expect(overview.history).toHaveLength(30);
    expect(overview.history.some((d: { count: number }) => d.count > 0)).toBe(
      true,
    );
    const scoped = await outsider.call("getStudioOverview", {});
    expect(scoped.total).toBe(0);
    expect(scoped.events).toEqual([]);
  });
});

afterAll(async () => {
  await Promise.all(apps.map(deleteApp));
});
describe("Studio pagination and failure boundaries", () => {
  it("filters review on the server across pages with tied titles", async () => {
    const queueTrack = `${prefix}-queue`;
    const scoped = await client("queue", ["editor"], [queueTrack]);
    const batch = db.batch();
    for (let i = 0; i < 24; i++) {
      const id = `${prefix}-queue-${String(i).padStart(2, "0")}`;
      const input = { ...lesson(), title: "Queue", track: queueTrack };
      batch.set(db.doc(`studioContent/${id}`), {
        id,
        input,
        revision: 1,
        status: "review",
        actionNeeded: true,
        kind: "lesson",
        track: input.track,
        titleKey: "queue",
        createdBy: scoped.uid,
        changedBy: scoped.uid,
        createdAtMs: Date.now(),
        changedAtMs: Date.now(),
      });
    }
    await batch.commit();
    const first = await scoped.call("listStudioContent", { reviewOnly: true });
    expect(first.items).toHaveLength(20);
    const second = await scoped.call("listStudioContent", {
      reviewOnly: true,
      cursor: first.cursor,
    });
    expect(second.items).toHaveLength(4);
    expect(
      new Set([...first.items, ...second.items].map((r) => r.id)).size,
    ).toBe(24);
    expect(second.cursor).toBeNull();
    expect(
      (
        await scoped.call("listStudioContent", {
          reviewOnly: true,
          kind: "challenge",
        })
      ).items,
    ).toEqual([]);
  });
  it("checks revoked roles before replay and enforces write quota without partial writes", async () => {
    const id = crypto.randomUUID(),
      requestId = crypto.randomUUID(),
      input = lesson();
    const c = { action: "save", id, requestId, input, expectedRevision: 0 };
    await author.change(c);
    await db.doc(`studioAccess/${author.uid}`).update({ roles: ["reviewer"] });
    await expect(author.change(c)).rejects.toMatchObject({
      code: "functions/permission-denied",
    });
    await db
      .doc(`studioAccess/${author.uid}`)
      .update({ roles: ["editor", "reviewer", "publisher"] });
    await db
      .doc(`studioRate/${author.uid}`)
      .set({ windowStart: Math.floor(Date.now() / 60000), count: 120 });
    expect((await author.change(c)).revision).toBe(1);
    await expect(
      author.change({
        ...c,
        requestId: crypto.randomUUID(),
        expectedRevision: 1,
      }),
    ).rejects.toMatchObject({ code: "functions/resource-exhausted" });
    expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
      1,
    );
    await db
      .doc(`studioRate/${author.uid}`)
      .set({ windowStart: Math.floor(Date.now() / 60000), count: 0 });
  });
  it("publishes a complete coding problem and keeps unsafe fields private by schema", async () => {
    const input: StudioInput = {
      ...lesson(),
      kind: "challenge",
      constraints: "1 ≤ n ≤ 1000",
      examples: [
        { input: "[1, 2, 1]", output: "true", explanation: "1 appears twice." },
      ],
      starters: [
        {
          language: "javascript",
          source: "function hasRepeat(items) {\n  // Your code\n}",
        },
      ],
    };
    const d = await publish(input);
    const value = (
      await db.doc(`publicStudioContent/${publicationKey(input)}`).get()
    ).data();
    expect(value?.kind).toBe("challenge");
    expect(value?.locale).toBe("vi");
    expect(value?.input.examples).toEqual(input.examples);
    expect(value?.revision).toBe(d.revision);
    expect(value).not.toHaveProperty("createdBy");
  });
  it("reports incomplete aggregates as unknown instead of false totals", async () => {
    const scoped = await client("bounded", ["editor"], ["bounded-track"]);
    for (let start = 0; start < 501; start += 400) {
      const batch = db.batch();
      for (let i = start; i < Math.min(501, start + 400); i++) {
        batch.set(db.doc(`studioContent/${prefix}-bounded-${i}`), {
          input: { kind: "lesson", track: "bounded-track" },
          track: "bounded-track",
          status: "draft",
        });
      }
      await batch.commit();
    }
    const result = await scoped.call("getStudioOverview", {});
    expect(result.complete).toBe(false);
    expect(result.total).toBeNull();
    expect(result.groups).toEqual([]);
    for (let start = 0; start < 501; start += 400) {
      const batch = db.batch();
      for (let i = start; i < Math.min(501, start + 400); i++)
        batch.delete(db.doc(`studioContent/${prefix}-bounded-${i}`));
      await batch.commit();
    }
  });
});
describe("Studio history and reviewed links", () => {
  it("pages older immutable versions and restores beyond the first page", async () => {
    const d = await draft(),
      batch = db.batch();
    for (let revision = 1; revision <= 25; revision++)
      batch.set(db.doc(`studioContent/${d.id}/publications/${revision}`), {
        id: d.id,
        revision,
        publishedAtMs: Date.now(),
        input: { ...d.input, title: `Version ${revision}` },
        dependencies: [],
      });
    await batch.commit();
    const first = await author.call("getStudioContent", { id: d.id });
    expect(first.publications).toHaveLength(20);
    expect(first.publicationsCursor).toBe(6);
    const older = await author.call("getStudioContent", {
      id: d.id,
      beforeRevision: first.publicationsCursor,
    });
    expect(older.publications).toHaveLength(5);
    expect(older.publications.at(-1).revision).toBe(1);
    expect(older.publicationsCursor).toBeNull();
    await author.change({
      action: "restore",
      id: d.id,
      expectedRevision: 1,
      restoreRevision: 1,
    });
    expect(
      (await author.call("getStudioContent", { id: d.id })).record.input.title,
    ).toBe("Version 1");
  });
  it("rejects changed links since preview and exposes exact approved links", async () => {
    const linked = await publish(),
      d = await draft({ ...lesson(), relatedIds: [linked.id] });
    const s = await author.change({
      action: "submit",
      id: d.id,
      expectedRevision: 1,
    });
    const preview = await reviewer.call("getStudioContent", { id: d.id });
    const edit = await author.change({
      action: "save",
      id: linked.id,
      expectedRevision: linked.revision,
      input: { ...linked.input, title: "Updated link" },
    });
    const s2 = await author.change({
        action: "submit",
        id: linked.id,
        expectedRevision: edit.revision,
      }),
      a2 = await reviewer.change({
        action: "approve",
        id: linked.id,
        expectedRevision: s2.revision,
      });
    await publisher.change({
      action: "publish",
      id: linked.id,
      expectedRevision: a2.revision,
    });
    await expect(
      reviewer.change({
        action: "approve",
        id: d.id,
        expectedRevision: s.revision,
        expectedDependencyKeys: preview.previewDependencies.map(
          (dep: { key: string }) => dep.key,
        ),
      }),
    ).rejects.toMatchObject({ code: "functions/aborted" });
    await reviewer.change({
      action: "approve",
      id: d.id,
      expectedRevision: s.revision,
    });
    const approved = await publisher.call("getStudioContent", { id: d.id });
    expect(approved.previewDependencies[0].title).toBe("Updated link");
    expect(approved.previewDependencies).toEqual(
      approved.record.approvedDependencies,
    );
  });
  it("increments the daily chart once when publishing is replayed", async () => {
    const d = await draft(),
      s = await author.change({
        action: "submit",
        id: d.id,
        expectedRevision: 1,
      }),
      a = await reviewer.change({
        action: "approve",
        id: d.id,
        expectedRevision: s.revision,
      });
    const day = new Date().toISOString().slice(0, 10),
      ref = db.doc(`studioDaily/dsa--${day}`),
      before = (await ref.get()).data()?.count ?? 0;
    const command = {
      action: "publish",
      id: d.id,
      expectedRevision: a.revision,
      requestId: crypto.randomUUID(),
    };
    const result = await publisher.change(command);
    expect(await publisher.change(command)).toEqual(result);
    expect((await ref.get()).data()?.count).toBe(before + 1);
  });
});
describe("Studio library metadata", () => {
  it("keeps published picker titles and search separate from unpublished edits", async () => {
    const marker = `picker-${crypto.randomUUID().slice(0, 8)}`;
    const d = await publish({ ...lesson(), title: `${marker} Published` });
    await author.change({
      action: "save",
      id: d.id,
      expectedRevision: d.revision,
      input: { ...d.input, title: `unpublished-${marker}` },
    });
    const published = await author.call("listStudioContent", {
      publishedOnly: true,
      search: marker,
    });
    expect(published.items.map((r: { title: string }) => r.title)).toEqual([
      `${marker} Published`,
    ]);
    expect(
      (
        await author.call("listStudioContent", {
          publishedOnly: true,
          search: `unpublished-${marker}`,
        })
      ).items,
    ).toEqual([]);
    expect(
      (
        await author.call("listStudioContent", {
          search: `unpublished-${marker}`,
        })
      ).items.map((r: { id: string }) => r.id),
    ).toContain(d.id);
  });
  it("reads imported source metadata with current track authorization", async () => {
    const result = await author.call("listStudioCatalog", { search: "DSA" });
    expect(
      result.items.some(
        (r: { id: string; source: string }) =>
          r.id === "bundled-roadmap-dsa" && r.source === "bundled",
      ),
    ).toBe(true);
    expect((await outsider.call("listStudioCatalog", {})).items).toEqual([]);
    const refs = await author.call("listStudioCatalog", { kind: "challenge" });
    expect(refs.items).toHaveLength(20);
    expect(refs.cursor).not.toBeNull();
    expect(
      refs.items.every(
        (r: { source: string }) =>
          r.source === "reference" || r.source === "bundled",
      ),
    ).toBe(true);
  });
});
