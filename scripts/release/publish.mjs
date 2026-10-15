import { renderReleaseNotes } from "./release-notes.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  PROJECT,
  assert,
  evidenceDir,
  verifyCandidate,
  sha256,
  canonical,
} from "./core.mjs";

import { loadPolicy, policyDigest } from "./policy.mjs";
import { verifySignedRecord, admissionFromHandle } from "./evidence.mjs";
import { validatePostdeployAssessment } from "./finalize.mjs";

try {
  const policy = await loadPolicy();
  assert(policy.mode === "automatic", "BOOTSTRAP_CANNOT_PUBLISH_FULL_RELEASE");
  const manifest = await verifyCandidate();
  const dir = evidenceDir(),
    verification = JSON.parse(
      await readFile(path.join(dir, "verification.json"), "utf8"),
    );
  const journal = JSON.parse(
    await readFile(path.join(dir, "journal.json"), "utf8"),
  );
  assert(
    verification.status === "VERIFIED" &&
      journal.status === "VERIFIED" &&
      verification.project === PROJECT &&
      journal.revision === process.env.GITHUB_SHA &&
      verification.revision === process.env.GITHUB_SHA,
    "VERIFIED_RELEASE_REQUIRED",
  );
  const accepted = JSON.parse(
    await readFile(path.join(dir, "acceptance-journal.json"), "utf8"),
  );
  const proof = admissionFromHandle(
    await verifySignedRecord(
      path.join(dir, "postdeploy-assessment.json"),
      policy,
      manifest.revision,
    ),
  );
  validatePostdeployAssessment(proof, manifest, policyDigest(policy), accepted);
  assert(
    verification.authenticatedAcceptance === "POSTDEPLOY_SIGNED_VERIFIED" &&
      verification.payloadHash === manifest.payloadHash &&
      verification.acceptanceDigest === sha256(canonical(proof)) &&
      journal.acceptanceDigest === verification.acceptanceDigest,
    "FULL_ACCEPTANCE_PUBLICATION_REQUIRED",
  );
  const tag = `production-${verification.revision}`;
  const notes = path.join(dir, "release-notes.md");
  await writeFile(
    notes,
    renderReleaseNotes({
      repository: policy.repository,
      revision: verification.revision,
      payloadHash: verification.payloadHash,
      runId: process.env.GITHUB_RUN_ID,
      previousHosting: journal.preflight?.previousHosting,
    }),
  );
  const gh = (args) =>
    execFileSync("gh", args, {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000,
    });
  // Reruns do not replace a successful release or duplicate tags.
  let exists = false;
  try {
    gh(["release", "view", tag]);
    exists = true;
  } catch {
    /* create fails closed if API is unavailable */
  }
  if (!exists)
    gh([
      "release",
      "create",
      tag,
      "--target",
      verification.revision,
      "--latest=false",
      "--title",
      `Production ${verification.revision.slice(0, 12)}`,
      "--notes-file",
      notes,
      path.join(dir, "verification.json"),
    ]);
  const ref = JSON.parse(
    gh(["api", `repos/${process.env.GITHUB_REPOSITORY}/git/ref/tags/${tag}`]),
  );
  const target =
    ref.object.type === "tag"
      ? JSON.parse(
          gh([
            "api",
            `repos/${process.env.GITHUB_REPOSITORY}/git/tags/${ref.object.sha}`,
          ]),
        ).object.sha
      : ref.object.sha;
  assert(target === verification.revision, "PUBLISHED_TAG_REVISION_MISMATCH");
  console.log("VERIFIED_RELEASE_RECORD_PUBLISHED");
} catch {
  console.error("RELEASE_PUBLICATION_FAILED_DEPLOYMENT_JOURNAL_RETAINED");
  process.exitCode = 1;
}
