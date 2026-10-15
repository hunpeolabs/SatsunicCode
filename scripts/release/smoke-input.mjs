import { assert, verifyCandidate } from "./core.mjs";
const APP = "8451e68cb0faf896ce95d496a8f281abb124e893";
export async function verifySmokeInput(
  journal,
  root,
  operatorRevision = process.env.GITHUB_SHA,
  verify = verifyCandidate,
) {
  const scoped = journal.mode === "scoped-public-production";
  if (scoped)
    assert(
      journal.applicationRevision === operatorRevision &&
        journal.phase === "public-auth-editorial-profile" &&
        journal.publicOrigin === "https://feedcode.me" &&
        /^[a-f0-9]{64}$/.test(journal.intentDigest ?? ""),
      "PUBLIC_APP_SMOKE_BINDING_INVALID",
    );
  const targeted = journal.mode === "targeted-public-production";
  assert(
    /^[a-f0-9]{40}$/.test(operatorRevision ?? "") &&
      journal.revision === operatorRevision,
    "SMOKE_OPERATOR_REVISION_MISMATCH",
  );
  if (targeted)
    assert(
      journal.applicationRevision === APP &&
        /^[a-f0-9]{64}$/.test(journal.intentDigest ?? "") &&
        journal.phase === "four-component-continuation",
      "PUBLIC_SMOKE_OPERATOR_BINDING_INVALID",
    );
  const manifest = await verify(root, targeted ? APP : operatorRevision);
  assert(
    (targeted ? journal.applicationRevision : journal.revision) ===
      manifest.revision && journal.candidate === manifest.payloadHash,
    "JOURNAL_REVISION_MISMATCH",
  );
  return {
    manifest,
    origin:
      targeted || scoped
        ? "https://feedcode.me"
        : "https://satsuniccode.web.app",
  };
}
