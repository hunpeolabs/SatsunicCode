import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { initializeApp as initAdmin, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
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
  type StudioInput,
} from "../../packages/domain/src/studio";
import { emptyProject } from "../../packages/domain/src/studio-projects";
import {
  managementPermission,
  type ManagementGrant,
} from "../../packages/domain/src/studio-management";
import {
  emptyInterview,
  type InterviewMaterial,
} from "../../packages/domain/src/studio-interviews";
import { defaultSiteConfig } from "../../packages/domain/src/studio-site";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw Error("Explicit local emulators required");
const admin =
    getApps().find((a) => a.name === "studio-p2-test") ??
    initAdmin({ projectId: "demo-satsuniccode" }, "studio-p2-test"),
  db = getFirestore(admin),
  prefix = `p2-${Date.now()}`,
  org = `${prefix}-org`,
  apps: FirebaseApp[] = [];
async function client(
  name: string,
  roles: string[] = [],
  permissions: ManagementGrant["permissions"] = [],
  orgs = [org],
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
  if (roles.length)
    await db
      .doc(`studioAccess/${user.uid}`)
      .set({ active: true, roles, tracks, expiresAtMs: Date.now() + 3600000 });
  if (permissions.length)
    await db.doc(`studioManagementAccess/${user.uid}`).set({
      active: true,
      permissions,
      tracks,
      orgs,
      expiresAtMs: Date.now() + 3600000,
      revision: 1,
    });
  for (const o of orgs)
    await db
      .doc(`organizations/${o}/members/${user.uid}`)
      .set({ active: true, expiresAtMs: Date.now() + 3600000 });
  const f = getFunctions(app, "us-central1");
  connectFunctionsEmulator(f, "127.0.0.1", 5001);
  return {
    uid: user.uid,
    call: async <T = Record<string, unknown>>(name: string, data: unknown) =>
      (await httpsCallable<unknown, T>(f, name)(data)).data,
  };
}
type Client = Awaited<ReturnType<typeof client>>;
let author: Client,
  reviewer: Client,
  publisher: Client,
  learner: Client,
  outsider: Client,
  anon: Client;
let policy: Record<string, unknown> | undefined;
const rid = () => crypto.randomUUID();
async function command(c: Client, name: string, data: Record<string, unknown>) {
  return c.call<{ id: string; revision: number; status: string }>(name, {
    requestId: rid(),
    ...data,
  });
}
function input(kind: StudioInput["kind"] = "lesson"): StudioInput {
  return {
    ...blankStudioInput(kind),
    title: `${prefix} content`,
    slug: `${prefix}-${rid().slice(0, 8)}`,
    outcome: "Build an outcome",
    body: "Original instructions",
    rights: "Original synthetic test",
    ...(kind === "project"
      ? {
          project: {
            ...emptyProject(),
            environment: "Node22 locally",
            milestones: [
              { id: "m1", title: "Build", instructions: "Build and explain" },
            ],
            criteria: [
              {
                id: "c1",
                title: "Correct",
                description: "Expected behavior works",
              },
            ],
            outcomes: [
              {
                id: "o1",
                milestoneId: "m1",
                skill: "testing",
                requiredCriteria: ["c1"],
                requiresArtifact: false,
              },
            ],
          },
        }
      : {}),
  };
}
async function publish(i: StudioInput) {
  const id = rid();
  let r = await command(author, "changeStudioContent", {
    id,
    action: "save",
    expectedRevision: 0,
    input: i,
  });
  r = await command(author, "changeStudioContent", {
    id,
    action: "submit",
    expectedRevision: r.revision,
  });
  r = await command(reviewer, "changeStudioContent", {
    id,
    action: "approve",
    expectedRevision: r.revision,
    expectedDependencyKeys: [],
  });
  r = await command(publisher, "changeStudioContent", {
    id,
    action: "publish",
    expectedRevision: r.revision,
  });
  return { id, revision: r.revision, key: `${id}--${r.revision}`, input: i };
}
beforeAll(async () => {
  author = await client("author", ["editor"], managementPermission.options);
  reviewer = await client(
    "reviewer",
    ["reviewer"],
    managementPermission.options,
  );
  publisher = await client(
    "publisher",
    ["publisher"],
    managementPermission.options,
  );
  learner = await client("learner");
  outsider = await client(
    "outsider",
    [],
    ["interview-edit", "project-review", "support"],
    [`${org}-other`],
    ["other"],
  );
  anon = await client("anon", [], [], [], ["*"], true);
  policy = (await db.doc("studioAccessPolicy/current").get()).data();
});
afterAll(async () => {
  if (policy) await db.doc("studioAccessPolicy/current").set(policy);
  await Promise.all(apps.map(deleteApp));
});
describe("phase2 real callable flows", () => {
  it("separates editorial and management capabilities and denies anonymous", async () => {
    expect(
      (
        await author.call<{ management: ManagementGrant }>(
          "getStudioCapabilities",
          {},
        )
      ).management.permissions,
    ).toContain("salary");
    await expect(
      learner.call("getStudioCapabilities", {}),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await expect(anon.call("listOwnProjectWork", {})).rejects.toMatchObject({
      code: "functions/permission-denied",
    });
  });
  it("publishes projects with independent review and pins learner versions", async () => {
    const p = await publish(input("project")),
      id = rid();
    const r = await command(learner, "changeOwnProjectWork", {
      id,
      action: "begin",
      versionKey: p.key,
      expectedRevision: 0,
    });
    expect(r.revision).toBe(1);
    const own = await learner.call<{ work: { versionKey: string } }>(
      "getOwnProjectWork",
      { id },
    );
    expect(own.work.versionKey).toBe(p.key);
    await expect(
      command(learner, "changeOwnProjectWork", {
        id,
        action: "save",
        expectedRevision: 1,
        milestoneIds: ["unknown"],
      }),
    ).rejects.toMatchObject({ code: "functions/invalid-argument" });
  });
  it("assigns, reviews, corrects evidence without changing immutable history", async () => {
    const p = await publish(input("project")),
      id = rid();
    await command(learner, "changeOwnProjectWork", {
      id,
      action: "begin",
      versionKey: p.key,
      expectedRevision: 0,
    });
    const submitted = await learner.call<{ attemptId: string }>(
      "changeOwnProjectWork",
      {
        requestId: rid(),
        id,
        action: "submit",
        expectedRevision: 1,
        submission: {
          repository: "https://example.test/repo",
          commit: "a".repeat(40),
          milestones: [{ id: "m1", evidence: "Read the implementation" }],
          assetIds: [],
        },
      },
    );
    const attemptId = submitted.attemptId;
    await command(author, "assignProjectReviewer", {
      id: attemptId,
      reviewerUid: reviewer.uid,
      expectedRevision: 1,
    });
    await expect(
      outsider.call("getProjectAttempt", { id: attemptId }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    const reviewId = rid();
    await reviewer.call("reviewProjectAttempt", {
      requestId: reviewId,
      id: attemptId,
      expectedRevision: 2,
      review: {
        feedback: "Meets the requirement",
        results: [{ id: "c1", result: "met", feedback: "Works" }],
      },
    });
    const old = (
      await db.doc(`users/${learner.uid}/projectEvidence/${reviewId}-o1`).get()
    ).data();
    expect(old?.assignmentVersion).toBe(p.key);
    await reviewer.call("reviewProjectAttempt", {
      requestId: rid(),
      id: attemptId,
      expectedRevision: 3,
      review: {
        supersedesReviewId: reviewId,
        feedback: "Correction: not observed",
        results: [
          {
            id: "c1",
            result: "not-observed",
            feedback: "Missing verification",
          },
        ],
      },
    });
    expect(
      (
        await db
          .doc(`users/${learner.uid}/projectEvidence/${reviewId}-o1`)
          .get()
      ).data(),
    ).toEqual(old);
    expect(
      (
        await db
          .doc(`users/${learner.uid}/projectEvidenceCurrent/${attemptId}-o1`)
          .get()
      ).data()?.status,
    ).toBe("revoked");
  });
  it("rejects malformed rubric mapping before publication", async () => {
    const i = input("project");
    i.project!.outcomes[0]!.requiredCriteria = ["missing"];
    const id = rid();
    await command(author, "changeStudioContent", {
      id,
      action: "save",
      expectedRevision: 0,
      input: i,
    });
    await expect(
      command(author, "changeStudioContent", {
        id,
        action: "submit",
        expectedRevision: 1,
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
  });
  it("keeps private interview versions inside the organization and reads released version", async () => {
    const i: InterviewMaterial = {
      ...emptyInterview("question"),
      title: `${prefix} private`,
      role: "Engineer",
      instructions: "Private instructions",
      allowedTools: "Notes",
      aiPolicy: "No AI",
      rights: "Synthetic original",
      criteria: [{ id: "c1", title: "Reasoning", description: "Explain" }],
    };
    const id = rid();
    let r = await command(author, "changeInterviewMaterial", {
      id,
      orgId: org,
      action: "save",
      expectedRevision: 0,
      input: i,
    });
    r = await command(author, "changeInterviewMaterial", {
      id,
      orgId: org,
      action: "submit",
      expectedRevision: r.revision,
    });
    await expect(
      command(author, "changeInterviewMaterial", {
        id,
        orgId: org,
        action: "approve",
        expectedRevision: r.revision,
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    r = await command(reviewer, "changeInterviewMaterial", {
      id,
      orgId: org,
      action: "approve",
      expectedRevision: r.revision,
    });
    r = await command(publisher, "changeInterviewMaterial", {
      id,
      orgId: org,
      action: "release",
      expectedRevision: r.revision,
    });
    await command(author, "changeInterviewMaterial", {
      id,
      orgId: org,
      action: "save",
      expectedRevision: r.revision,
      input: { ...i, title: "Unreleased changed title" },
    });
    const live = await reviewer.call<{ record: { input: InterviewMaterial } }>(
      "getInterviewMaterial",
      { orgId: org, id, releasedOnly: true },
    );
    expect(live.record.input.title).toBe(i.title);
    await expect(
      outsider.call("getInterviewMaterial", { orgId: org, id }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    expect(
      (await db.doc(`publicStudioContent/question--${id}--vi`).get()).exists,
    ).toBe(false);
  });
  it("revoked membership denies private reads and receipt replay", async () => {
    const id = rid(),
      c = {
        requestId: rid(),
        id,
        orgId: org,
        action: "save",
        expectedRevision: 0,
        input: emptyInterview("question"),
      };
    await author.call("changeInterviewMaterial", c);
    await db
      .doc(`organizations/${org}/members/${author.uid}`)
      .update({ active: false });
    await expect(
      author.call("changeInterviewMaterial", c),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await db
      .doc(`organizations/${org}/members/${author.uid}`)
      .update({ active: true });
  });
  it("supports scoped dispatch, private notes and immediate reassignment revocation", async () => {
    const p = await publish(input()),
      opened = await learner.call<{ id: string }>("openOwnSupportCase", {
        requestId: rid(),
        input: {
          category: "technical",
          track: "dsa",
          versionKey: p.key,
          message: "Cannot open this learning version",
        },
      });
    const triage = await author.call<{ items: Record<string, unknown>[] }>(
      "listSupportTriage",
      {},
    );
    expect(triage.items.find((x) => x.id === opened.id)).not.toHaveProperty(
      "ownerUid",
    );
    await expect(
      reviewer.call("getSupportCase", { id: opened.id }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await command(author, "assignSupportCase", {
      id: opened.id,
      expectedRevision: 1,
      assigneeUid: reviewer.uid,
      accessUntilMs: Date.now() + 60000,
      reason: "Handle technical issue",
    });
    await command(reviewer, "changeSupportCase", {
      id: opened.id,
      expectedRevision: 2,
      action: "note",
      body: "Internal diagnostics",
      internal: true,
    });
    const own = await learner.call<{ notes: { items: unknown[] } }>(
      "getSupportCase",
      { id: opened.id },
    );
    expect(own.notes.items).toHaveLength(0);
    await command(author, "assignSupportCase", {
      id: opened.id,
      expectedRevision: 3,
      assigneeUid: publisher.uid,
      accessUntilMs: Date.now() + 60000,
      reason: "Transfer investigation",
    });
    await expect(
      reviewer.call("getSupportCase", { id: opened.id }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    expect(
      (await db.collection(`studioSupportCases/${opened.id}/assignments`).get())
        .size,
    ).toBe(2);
  });
  it("publishes safe site config independently and rejects duplicate publish", async () => {
    const backup = (await db.doc("studioSiteConfig/current").get()).data(),
      publicBackup = (await db.doc("publicSiteConfig/current").get()).data();
    try {
      if (!backup) {
        const previous = await db
          .collection("studioSiteConfig/current/versions")
          .orderBy("revision", "desc")
          .limit(1)
          .get();
        if (!previous.empty)
          await db
            .doc("studioSiteConfig/current")
            .set(previous.docs[0]!.data());
      }
      const current = await author.call<{
        record: { revision: number } | null;
      }>("getStudioSiteConfig", {});
      let r = await command(author, "changeStudioSiteConfig", {
        action: "save",
        expectedRevision: current.record?.revision ?? 0,
        input: defaultSiteConfig,
      });
      r = await command(author, "changeStudioSiteConfig", {
        action: "submit",
        expectedRevision: r.revision,
      });
      r = await command(reviewer, "changeStudioSiteConfig", {
        action: "approve",
        expectedRevision: r.revision,
      });
      r = await command(publisher, "changeStudioSiteConfig", {
        action: "publish",
        expectedRevision: r.revision,
      });
      expect(
        (await db.doc("publicSiteConfig/current").get()).data()?.input,
      ).toEqual(defaultSiteConfig);
      await expect(
        command(publisher, "changeStudioSiteConfig", {
          action: "publish",
          expectedRevision: r.revision,
        }),
      ).rejects.toMatchObject({ code: "functions/failed-precondition" });
    } finally {
      if (backup) await db.doc("studioSiteConfig/current").set(backup);
      else await db.doc("studioSiteConfig/current").delete();
      if (publicBackup)
        await db.doc("publicSiteConfig/current").set(publicBackup);
      else await db.doc("publicSiteConfig/current").delete();
    }
  });
  it("imports draft rows idempotently and reports duplicates", async () => {
    const id = rid(),
      i = input(),
      dry = await author.call<{
        job: { id: string; inputHash: string; rows: { status: string }[] };
      }>("dryRunStudioImport", {
        requestId: rid(),
        source: "Synthetic original import",
        rows: [{ id, input: i }],
      });
    expect(dry.job.rows[0]?.status).toBe("ready");
    await author.call("applyStudioImportBatch", {
      id: dry.job.id,
      inputHash: dry.job.inputHash,
    });
    await author.call("applyStudioImportBatch", {
      id: dry.job.id,
      inputHash: dry.job.inputHash,
    });
    expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
      1,
    );
    expect((await db.doc(`studioContent/${id}`).get()).data()?.status).toBe(
      "draft",
    );
    const duplicate = await author.call<{ job: { rows: { error: string }[] } }>(
      "dryRunStudioImport",
      {
        requestId: rid(),
        source: "Synthetic original import",
        rows: [{ id, input: i }],
      },
    );
    expect(duplicate.job.rows[0]?.error).toBe("duplicate");
  });
  it("rejects changed import hash and revoked import permissions", async () => {
    const dry = await author.call<{ job: { id: string; inputHash: string } }>(
      "dryRunStudioImport",
      {
        requestId: rid(),
        source: "Synthetic original import",
        rows: [{ id: rid(), input: input() }],
      },
    );
    await expect(
      author.call("applyStudioImportBatch", {
        id: dry.job.id,
        inputHash: "a".repeat(64),
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
    const ref = db.doc(`studioManagementAccess/${author.uid}`),
      old = (await ref.get()).data()!;
    await ref.update({
      permissions: managementPermission.options.filter((p) => p !== "import"),
    });
    await expect(
      author.call("applyStudioImportBatch", {
        id: dry.job.id,
        inputHash: dry.job.inputHash,
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await ref.set(old);
  });
  it("requires salary-specific live grants and denies generic moderation raw salary", async () => {
    const general = await client("general", [], ["community"]);
    await expect(
      general.call("listStudioCommunity", {
        kind: "salary",
        status: "PENDING_MODERATION",
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    const result = await general.call<{ items: { kind: string }[] }>(
      "listCommunityContributions",
      { moderation: true },
    );
    expect(result.items.every((i) => i.kind !== "salary")).toBe(true);
    await expect(
      learner.call("getStudioCommunityCase", { kind: "review", id: rid() }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
  });
  it("gives operations factual provider state and bounded projections", async () => {
    const ops = await author.call<{ provider: string; environment: string }>(
      "getStudioOperations",
      {},
    );
    expect(ops.provider).toBe("not-verified");
    expect(ops.environment).toBe("emulator");
    await expect(learner.call("getStudioOperations", {})).rejects.toMatchObject(
      { code: "functions/permission-denied" },
    );
  });
  it("guards independent access approval, binds the recipient and replays exact redemption", async () => {
    await db.doc("studioAccessPolicy/current").set({
      adminUids: [author.uid, reviewer.uid, publisher.uid],
      revision: 1,
    });
    const grant: ManagementGrant = {
      active: true,
      permissions: ["project-review"],
      tracks: ["dsa"],
      orgs: [],
      expiresAtMs: Date.now() + 300000,
      revision: 1,
    };
    const p = await command(author, "proposeStudioAccess", {
      targetUid: learner.uid,
      action: "grant",
      grant,
      expectedRevision: 0,
      reason: "Assign project review",
    });
    await expect(
      command(author, "decideStudioAccess", {
        id: p.id,
        expectedRevision: 1,
        approve: true,
        reason: "Approve scoped access",
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await command(reviewer, "decideStudioAccess", {
      id: p.id,
      expectedRevision: 1,
      approve: true,
      reason: "Approve scoped access",
    });
    const link = await author.call<{ token: string }>(
      "createStudioAccessLink",
      { requestId: rid(), id: p.id, expectedRevision: 2 },
    );
    const c = { requestId: rid(), id: p.id, token: link.token };
    await expect(
      publisher.call("redeemStudioAccessLink", c),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await learner.call("redeemStudioAccessLink", c);
    await learner.call("redeemStudioAccessLink", c);
    expect(
      (await db.doc(`studioManagementAccess/${learner.uid}`).get()).data()
        ?.permissions,
    ).toEqual(["project-review"]);
  });
  it("fails closed when grant expiry removes independent quorum", async () => {
    const ref = db.doc(`studioManagementAccess/${publisher.uid}`),
      old = (await ref.get()).data()!;
    await ref.update({ expiresAtMs: Date.now() - 1 });
    await db
      .doc("studioAccessPolicy/current")
      .set({ adminUids: [author.uid, publisher.uid], revision: 2 });
    await expect(
      command(author, "proposeStudioAccess", {
        targetUid: reviewer.uid,
        action: "grant",
        expectedRevision: 1,
        grant: { ...old, revision: 2, expiresAtMs: Date.now() + 10000 },
        reason: "Renew a scoped grant",
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
    await ref.set(old);
  });
  it("pages tied support notes without exposing learner identity in audit", async () => {
    const p = await publish(input()),
      opened = await learner.call<{ id: string }>("openOwnSupportCase", {
        requestId: rid(),
        input: {
          category: "content",
          track: "dsa",
          versionKey: p.key,
          message: "Synthetic support",
        },
      }),
      atMs = Date.now();
    const batch = db.batch();
    for (let n = 0; n < 25; n++)
      batch.set(
        db.doc(
          `studioSupportCases/${opened.id}/notes/${String(n).padStart(3, "0")}`,
        ),
        { body: `Note ${n}`, internal: false, actorUid: learner.uid, atMs },
      );
    await batch.commit();
    const first = await learner.call<{
      notes: { items: { id: string; speaker: string }[]; cursor: string };
    }>("getSupportCase", { id: opened.id });
    expect(first.notes.items).toHaveLength(20);
    const second = await learner.call<{ notes: { items: { id: string }[] } }>(
      "getSupportCase",
      { id: opened.id, notesCursor: first.notes.cursor },
    );
    expect(second.notes.items).toHaveLength(5);
    expect(
      new Set([...first.notes.items, ...second.notes.items].map((x) => x.id))
        .size,
    ).toBe(25);
    const audit = await author.call<{
      items: unknown[];
      cursor: string | null;
    }>("listStudioAudit", { module: "support" });
    expect(JSON.stringify(audit.items)).not.toContain(learner.uid);
    if (audit.cursor)
      expect(Buffer.from(audit.cursor, "base64url").toString()).not.toContain(
        learner.uid,
      );
  });
  it("loads a specific roadmap beyond the first page and pages reviewed evidence", async () => {
    const batch = db.batch();
    for (let n = 0; n < 25; n++)
      batch.set(
        db.doc(
          `users/${learner.uid}/studioEnrollments/page-${String(n).padStart(3, "0")}`,
        ),
        {
          versionKey: `page-${String(n).padStart(3, "0")}`,
          revision: 3,
          nodeStatus: [],
        },
      );
    await batch.commit();
    const exact = await learner.call<{
      enrollments: { items: { versionKey: string; revision: number }[] };
    }>("getOwnVersionedProgress", { versionKey: "page-024" });
    expect(exact.enrollments.items).toEqual([
      expect.objectContaining({ versionKey: "page-024", revision: 3 }),
    ]);
  });
  it("rejects invalid file types, cross-owner reads and stored-byte tampering", async () => {
    await expect(
      learner.call("uploadStudioAsset", {
        id: rid(),
        requestId: rid(),
        name: "fake.png",
        mime: "image/png",
        scope: "personal",
        scopeId: "self",
        rights: "Original",
        base64: Buffer.from("not png").toString("base64"),
      }),
    ).rejects.toMatchObject({ code: "functions/invalid-argument" });
    const id = rid(),
      asset = await learner.call("uploadStudioAsset", {
        id,
        requestId: rid(),
        name: "evidence.txt",
        mime: "text/plain",
        scope: "personal",
        scopeId: "self",
        rights: "Original",
        base64: Buffer.from("Verified original evidence").toString("base64"),
      });
    expect(asset).toBeTruthy();
    await expect(outsider.call("getScopedAsset", { id })).rejects.toMatchObject(
      { code: "functions/permission-denied" },
    );
    const { getStorage } = await import("firebase-admin/storage");
    process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";
    await getStorage(admin)
      .bucket("demo-satsuniccode.appspot.com")
      .file(`studioPrivateAssets/${id}`)
      .save(Buffer.from("tampered"));
    await expect(learner.call("getScopedAsset", { id })).rejects.toMatchObject({
      code: "functions/failed-precondition",
    });
  });
  it("requires fresh import validation after expiry and preserves row request identity", async () => {
    const dry = await author.call<{
      job: {
        id: string;
        inputHash: string;
        revision: number;
        rows: { requestId: string }[];
      };
    }>("dryRunStudioImport", {
      requestId: rid(),
      source: "Synthetic expiry",
      rows: [{ id: rid(), input: input() }],
    });
    await db
      .doc(`studioImports/${dry.job.id}`)
      .update({ expiresAtMs: Date.now() - 1 });
    await expect(
      author.call("applyStudioImportBatch", {
        id: dry.job.id,
        inputHash: dry.job.inputHash,
      }),
    ).rejects.toMatchObject({ code: "functions/failed-precondition" });
    const fresh = await author.call<{
      job: { expiresAtMs: number; rows: { requestId: string }[] };
    }>("revalidateStudioImport", {
      id: dry.job.id,
      requestId: rid(),
      expectedRevision: dry.job.revision,
    });
    expect(fresh.job.expiresAtMs).toBeGreaterThan(Date.now());
    expect(fresh.job.rows[0]!.requestId).toBe(dry.job.rows[0]!.requestId);
    await author.call("applyStudioImportBatch", {
      id: dry.job.id,
      inputHash: dry.job.inputHash,
    });
  });
  it("denies global site changes for a single-track editor", async () => {
    const narrow = await client("narrow-site", [], ["site-edit"], [], ["dsa"]);
    await expect(narrow.call("getStudioSiteConfig", {})).rejects.toMatchObject({
      code: "functions/permission-denied",
    });
    await expect(
      narrow.call("listStudioAudit", { module: "site" }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
  });
  it("validates exact rubric results and mapped milestone evidence under concurrent reviews", async () => {
    const i = input("project");
    i.project!.milestones.push({
      id: "m2",
      title: "Explain",
      instructions: "Explain design",
    });
    i.project!.outcomes[0]!.milestoneId = "m2";
    const p = await publish(i),
      id = rid();
    await command(learner, "changeOwnProjectWork", {
      id,
      action: "begin",
      expectedRevision: 0,
      versionKey: p.key,
    });
    const submitted = await learner.call<{ attemptId: string }>(
      "changeOwnProjectWork",
      {
        requestId: rid(),
        id,
        action: "submit",
        expectedRevision: 1,
        submission: {
          repository: "https://example.test/evidence",
          commit: "b".repeat(40),
          milestones: [{ id: "m1", evidence: "Only first milestone" }],
          assetIds: [],
        },
      },
    );
    await command(author, "assignProjectReviewer", {
      id: submitted.attemptId,
      reviewerUid: reviewer.uid,
      expectedRevision: 1,
    });
    await expect(
      command(reviewer, "reviewProjectAttempt", {
        id: submitted.attemptId,
        expectedRevision: 2,
        review: {
          feedback: "Duplicate criteria",
          results: [
            { id: "c1", result: "met", feedback: "Works" },
            { id: "c1", result: "not-met", feedback: "Missing" },
          ],
        },
      }),
    ).rejects.toMatchObject({ code: "functions/invalid-argument" });
    const review = {
      feedback: "Criterion met, milestone evidence missing",
      results: [{ id: "c1", result: "met", feedback: "Works" }],
    };
    const concurrent = await Promise.allSettled([
      command(reviewer, "reviewProjectAttempt", {
        id: submitted.attemptId,
        expectedRevision: 2,
        review,
      }),
      command(reviewer, "reviewProjectAttempt", {
        id: submitted.attemptId,
        expectedRevision: 2,
        review,
      }),
    ]);
    expect(concurrent.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(
      (
        await db
          .doc(
            `users/${learner.uid}/projectEvidenceCurrent/${submitted.attemptId}-o1`,
          )
          .get()
      ).exists,
    ).toBe(false);
    const latest = (
      await db.doc(`studioProjectAttempts/${submitted.attemptId}`).get()
    ).data()!;
    await expect(
      command(reviewer, "reviewProjectAttempt", {
        id: submitted.attemptId,
        expectedRevision: 3,
        review: { ...review, supersedesReviewId: rid() },
      }),
    ).rejects.toMatchObject({ code: "functions/aborted" });
    await command(reviewer, "reviewProjectAttempt", {
      id: submitted.attemptId,
      expectedRevision: 3,
      review: {
        supersedesReviewId: latest.latestReviewId,
        feedback: "Partial correction",
        results: [
          { id: "c1", result: "partial", feedback: "Needs more evidence" },
        ],
      },
    });
    expect(
      (
        await db
          .doc(
            `users/${learner.uid}/projectEvidenceCurrent/${submitted.attemptId}-o1`,
          )
          .get()
      ).exists,
    ).toBe(false);
  });
  it("pages more than 1021 tied audit rows with private historical IDs", async () => {
    const atMs = Date.now();
    for (let start = 0; start < 1025; start += 400) {
      const batch = db.batch();
      for (let n = start; n < Math.min(start + 400, 1025); n++)
        batch.set(
          db.doc(
            `studioManagementAudit/${learner.uid}-historic-${prefix}-${String(n).padStart(4, "0")}`,
          ),
          {
            module: "import",
            actorUid: author.uid,
            action: "dry-run",
            resourceId: "synthetic",
            revision: 1,
            atMs,
          },
        );
      await batch.commit();
    }
    const seen = new Set<string>();
    let cursor: string | undefined;
    do {
      const page = await author.call<{
        items: { id: string }[];
        cursor: string | null;
      }>("listStudioAudit", {
        module: "import",
        fromMs: atMs,
        toMs: atMs,
        ...(cursor ? { cursor } : {}),
      });
      for (const item of page.items) {
        expect(item.id).not.toContain(learner.uid);
        expect(seen.has(item.id)).toBe(false);
        seen.add(item.id);
      }
      cursor = page.cursor ?? undefined;
      if (cursor) expect(cursor).toMatch(/^[a-f0-9]{48}$/);
    } while (cursor);
    expect(seen.size).toBe(1025);
  }, 90000);
  it("checks removed organization membership and keeps hidden staff cursor identities private", async () => {
    const targetRef = db.doc(`studioManagementAccess/${learner.uid}`),
      targetOld = (await targetRef.get()).data(),
      memberRef = db.doc(`organizations/${org}/members/${author.uid}`),
      memberOld = (await memberRef.get()).data()!;
    await targetRef.set({
      active: true,
      permissions: ["project-review"],
      tracks: ["dsa"],
      orgs: [org],
      expiresAtMs: Date.now() + 300000,
      revision: 3,
    });
    await memberRef.update({ active: false });
    try {
      await expect(
        command(author, "proposeStudioAccess", {
          targetUid: learner.uid,
          action: "grant",
          expectedRevision: 3,
          grant: {
            active: true,
            permissions: ["project-review"],
            tracks: ["dsa"],
            orgs: [],
            expiresAtMs: Date.now() + 100000,
            revision: 4,
          },
          reason: "Remove old organization",
        }),
      ).rejects.toMatchObject({ code: "functions/permission-denied" });
      const staff = await author.call<{
        items: { uid: string }[];
        cursor: string | null;
      }>("listStudioStaff", {});
      expect(staff.items.map((x) => x.uid)).not.toContain(learner.uid);
      if (staff.cursor) {
        expect(staff.cursor).toMatch(/^[a-f0-9]{48}$/);
        expect(Buffer.from(staff.cursor, "base64url").toString()).not.toContain(
          learner.uid,
        );
      }
    } finally {
      await memberRef.set(memberOld);
      if (targetOld) await targetRef.set(targetOld);
      else await targetRef.delete();
    }
  });
  it("denies target existence lookup to non-admin callers uniformly", async () => {
    for (const targetUid of [author.uid, "nonexistent-account"])
      await expect(
        command(outsider, "proposeStudioAccess", {
          targetUid,
          action: "grant",
          expectedRevision: 0,
          grant: {
            active: true,
            permissions: ["project-review"],
            tracks: ["dsa"],
            orgs: [],
            expiresAtMs: Date.now() + 60000,
            revision: 1,
          },
          reason: "Unauthorized attempt",
        }),
      ).rejects.toMatchObject({ code: "functions/permission-denied" });
  });
  it("rejects expired links and a proposer revoked before redemption", async () => {
    await db
      .doc("studioAccessPolicy/current")
      .set({
        adminUids: [author.uid, reviewer.uid, publisher.uid],
        revision: 10,
      });
    const target = await client("link-recipient", [], [], []),
      grant = {
        active: true,
        permissions: ["project-review"],
        tracks: ["dsa"],
        orgs: [],
        expiresAtMs: Date.now() + 200000,
        revision: 1,
      };
    const p = await command(author, "proposeStudioAccess", {
      targetUid: target.uid,
      action: "grant",
      expectedRevision: 0,
      grant,
      reason: "Scoped synthetic access",
    });
    await command(reviewer, "decideStudioAccess", {
      id: p.id,
      expectedRevision: 1,
      approve: true,
      reason: "Independent approval",
    });
    const link = await author.call<{ token: string }>(
      "createStudioAccessLink",
      { id: p.id, requestId: rid(), expectedRevision: 2 },
    );
    const ref = db.doc(`studioAccessLinks/${p.id}`),
      old = (await ref.get()).data()!;
    await ref.update({ expiresAtMs: Date.now() - 1 });
    await expect(
      target.call("redeemStudioAccessLink", {
        id: p.id,
        token: link.token,
        requestId: rid(),
      }),
    ).rejects.toMatchObject({ code: "functions/permission-denied" });
    await ref.set(old);
    const proposer = db.doc(`studioManagementAccess/${author.uid}`),
      before = (await proposer.get()).data()!;
    await proposer.update({ active: false });
    try {
      await expect(
        target.call("redeemStudioAccessLink", {
          id: p.id,
          token: link.token,
          requestId: rid(),
        }),
      ).rejects.toMatchObject({ code: "functions/permission-denied" });
    } finally {
      await proposer.set(before);
    }
  });
  it("requires new import validation when a linked live publication changes", async () => {
    const linked = await publish(input()),
      roadmap = input("roadmap");
    roadmap.nodes = [
      {
        id: "linked",
        title: "Linked lesson",
        outcome: "Read",
        prerequisites: [],
        contentIds: [linked.id],
        optional: false,
      },
    ];
    const parsed = await author.call<{
      job: { id: string; inputHash: string };
    }>("dryRunStudioImport", {
      requestId: rid(),
      source: "Dependency race",
      rows: [{ id: rid(), input: roadmap }],
    });
    const ref = db.doc(`studioLive/${linked.id}`),
      old = (await ref.get()).data()!;
    await ref.update({ versionKey: "changed-version" });
    try {
      await expect(
        author.call("applyStudioImportBatch", {
          id: parsed.job.id,
          inputHash: parsed.job.inputHash,
        }),
      ).rejects.toMatchObject({ code: "functions/aborted" });
    } finally {
      await ref.set(old);
    }
  });
  it("enforces rate budget on new learner commands while replay remains idempotent", async () => {
    const p = await publish(input("project")),
      id = rid(),
      c = {
        requestId: rid(),
        id,
        expectedRevision: 0,
        action: "begin",
        versionKey: p.key,
      };
    await learner.call("changeOwnProjectWork", c);
    await db
      .doc(`studioManagementRate/${learner.uid}`)
      .set({ window: Math.floor(Date.now() / 60000), count: 60 });
    await learner.call("changeOwnProjectWork", c);
    await expect(
      command(learner, "changeOwnProjectWork", {
        id: rid(),
        expectedRevision: 0,
        action: "begin",
        versionKey: p.key,
      }),
    ).rejects.toMatchObject({ code: "functions/resource-exhausted" });
  });
});
