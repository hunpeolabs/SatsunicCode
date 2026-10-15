import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { createPublishedDsaE2eFixture } from "./dsa-published-e2e-fixture";
import { studioDsaPublication } from "../../packages/domain/src/studio-dsa";
import type { DsaCallableInput } from "../../functions/src/execution/actor";
const projectId = process.env.DSA_PUBLISHED_FIXTURE_PROJECT;
if (!projectId || !/^demo-dsa-ui-[a-z0-9-]{1,30}$/.test(projectId)) throw Error("EXPLICIT_DEMO_PROJECT_REQUIRED");
let app: App, fixture: Awaited<ReturnType<typeof createPublishedDsaE2eFixture>>;
const uid = "owned-fixture-user";
const request = (data: unknown): DsaCallableInput => ({ data, auth: { uid, token: {
  firebase: { sign_in_provider: "google.com" } } }, app: { appId: "inert-test", token: {} } } as DsaCallableInput);
beforeAll(async () => {
  app = initializeApp({ projectId }, `published-fixture-${randomUUID()}`);
  fixture = await createPublishedDsaE2eFixture(getFirestore(app), projectId);
});
afterAll(async () => { if (app) await deleteApp(app); });
describe("actual demo Firestore and worker; synthetic provider; no Auth SDK or learner execution proof", () => {
  it("resolves exact publication and accepts one Run and one Submit through fenced worker", async () => {
    const published = await fixture.handlers.getPublishedDsaV1({ data: { slug: fixture.artifact.slug } });
    expect(published.state).toBe("PUBLISHED");
    for (const locale of ["en", "vi"] as const) {
      const snapshot = await getFirestore(app).doc(`publicStudioContent/challenge--${fixture.artifact.slug}--${locale}`).get();
      const alias = studioDsaPublication.parse(snapshot.data());
      expect(alias).toMatchObject({ id: `api-${locale}`, revision: 1, kind: "challenge", locale,
        input: { binding: fixture.publicBinding, locale, title: fixture.artifact.title[locale] } });
    }
    for (const mode of ["run", "submit"] as const) {
      const requestId = randomUUID(), input = { schemaVersion: "dsa-execution-v1", mode, requestId,
        problemRevision: fixture.publicBinding.revision, hashFormat: fixture.publicBinding.hashFormat,
        publicArtifactHash: fixture.publicBinding.publicArtifactHash, interface: fixture.publicBinding.interface,
        language: "python", source: "OWNED INERT SOURCE. Never evaluated.", ...(mode === "run" ? {publicExampleOrdinal:0} : {}) };
      const create = mode === "run" ? fixture.handlers.createDsaRunV1 : fixture.handlers.createDsaSubmissionV1;
      await create(request(input)); await create(request(input));
      const run=await fixture.drainOwnedJob(uid, requestId);
      expect({status:run.status,diagnostic:fixture.diagnostic()}).toMatchObject({status:"TERMINAL"});
      const result = await fixture.handlers.getDsaExecutionJobV1(request({requestId}));
      if (result.kind !== "FOUND") throw Error("EXPECTED_FOUND");
      expect(result.job.state).toBe("EVALUATED"); expect(result.job.result?.verdict).toBe("ACCEPTED");
      expect(await fixture.drainOwnedJob(uid, requestId)).toMatchObject({status:"ALREADY_HANDLED"});
    }
    expect(fixture.counters()).toEqual({syntheticCreates:2,syntheticInputDeliveries:2,realPaidCalls:0});
  });
  it("wrong owned output rejects and missing Auth cannot create another job", async () => {
    const requestId = randomUUID(), input = { schemaVersion: "dsa-execution-v1", mode: "submit", requestId,
      problemRevision: fixture.publicBinding.revision, hashFormat: fixture.publicBinding.hashFormat,
      publicArtifactHash: fixture.publicBinding.publicArtifactHash, interface: fixture.publicBinding.interface,
      language: "python", source: "OWNED WRONG FIXTURE. Never evaluated." };
    fixture.configureOutcome(requestId, "wrong");
    await expect(fixture.handlers.createDsaSubmissionV1({data:input})).rejects.toThrow("AUTH_REQUIRED");
    await fixture.handlers.createDsaSubmissionV1(request(input));
    const run=await fixture.drainOwnedJob(uid,requestId);
    expect({status:run.status,diagnostic:fixture.diagnostic()}).toMatchObject({status:"TERMINAL"});
    const result = await fixture.handlers.getDsaExecutionJobV1(request({requestId}));
    if (result.kind !== "FOUND") throw Error("EXPECTED_FOUND");
    expect(result.job.result?.verdict).toBe("WRONG_ANSWER");
    expect(fixture.counters()).toEqual({syntheticCreates:3,syntheticInputDeliveries:3,realPaidCalls:0});
  });
});
