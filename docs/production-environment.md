# Production configuration

One workflow [.github/workflows/release.yml](../.github/workflows/release.yml) owns verification, guarded packaging, closed bootstrap and eventual full production release. GitHub Environment production supplies reviewed Variables; secrets remain outside frontend variables/artifacts. Only Firebase project satsuniccode is the production target. Firebase Hosting remains; Vercel Sandbox execution is the approved migration. No staging deployment.

Original configuration observations and document bytes are preserved in [the verified archive receipt](evidence/first-production-release/ci-docs-archive.json). They do not establish current backend/runner readiness. Current source/config integration is BLOCKED/NOT_READY; old configuration digest does not include the newly required access mode and must be independently rebound.

## Configuration contract

The exact ordered required keys and validation live in [scripts/production-config.mjs](../scripts/production-config.mjs). Candidate job maps them explicitly from production Environment Variables. No local .env, repository Vite plugin/config or client field may override the reviewed configuration. Vite uses an empty private env directory and explicit normalized values; missing/invalid keys fail.

Frontend values must match the actual same-project Firebase web/Google/analytics identity. App Check/reCAPTCHA sentinels are explicit, and their activation requires the reviewed current baseline. Public configuration belongs in Variables; OAuth client secrets, provider credentials, admin keys, private UID lists and tokens never belong in VITE_* or public artifacts.

Closed preparation/bootstrap requires STUDIO_ENABLED=false, COMMUNITY_PROGRESS_ENABLED=false, LEARNER_PROGRESS_ENABLED=false, LEARNER_PROGRESS_ACCESS_MODE=closed, RECAPTCHA_MODE=off and RECAPTCHA_LIVE_ENABLED=false. Remaining threshold/site-key/host values must match the independently verified configuration, not guessed defaults. Mode must be exactly closed/pilot/public; absence, padding, case variants and bootstrap pilot/public fail validation. Signed closed runtime proof includes the access mode.

Profile/Progress public scope is separately approved for exactly getLearnerProfile, changeLearnerProfile, getLearnerDashboard, getLearningProgress and changeLearningProgress. Existing Auth/Google/AppCheck/private-owner/schema/quotas/CAS/receipt controls remain. Public mode does not authorize other callables, broader Rules access or data sharing. Pilot UID mechanism must remain private; no pilot identifiers in source/logs/artifacts. Runtime flag edits alone are not proof of function activation.

PRODUCTION_CONFIG_SHA256/policy configDigest bind ordered values. Reviewed source consumer contract binds actual env-reading files/keys. Current check fails ENV_CONSUMER_SET_CHANGED while owners migrate source. Renew only after reviewed owner handoff and actual baseline readback; CI never renews itself to silence drift. Partial Environment updates intentionally block packaging. Do not treat the earlier Hosting/config snapshot or saved env file as deployed runtime proof.

## Provider identities and release admission

Qualifier, signer and deployer are separate exact-main OIDC identities. Dedicated release-runtime and release-builder replace reliance on the default build account's legacy Editor authority. No CI actAs on that default identity. Public KMS version/key fingerprint are pinned after actual readback; this establishes verifier trust, not a real CI signature/admission roundtrip.

Prepare mode does not deploy or publish. Bootstrap consumes exact immutable candidate and signed closed admission, with scoped permissions/current prerequisite and recovery proof. Full mode also requires qualified Vercel owning composition, actual receipts/cleanup/cost/headroom, full scope acceptance and historical-baseline/fresh-candidate/postdeploy proof. Current runner verifier explicitly denies activation because its actual readback adapter is incomplete.

No provider paid call is admitted from a budget approval alone. Verify exact Vercel team/project/plan/permissions/usage and existing liabilities before campaign. Combined monthly ceiling100USD includes plan and historical obligations; qualification max10USD within actual headroom. No Git auto-deploy/Vercel Hosting/domain or automatic Firebase-region move. Gemini remains deferred.

## Updating and recovery

Verify provider identity and approved feature state; review complete config/source; update individual production Variables and independent digest together; read back exact values; run current packaging/gates. Never use a local .env or failed workflow as authority. Secret handling and paid execution follow separate scoped admission.

Read back each actual function revision, uploaded source, runtime/build identity, limits and effective env after deployment. Profile public rollout additionally checks all five scoped functions and ordinary accounts. To close, deploy the reviewed explicit closed configuration and verify actual revisions/denials; changing Variables is not an immediate kill of warm revisions or in-flight writes. Preserve receipts/history/data and previous Hosting/Rules references; no destructive data or security rollback.

[Current execution plan](plans/first-production-release.md), [release operations](operations/cicd-full-release-v1.md), [current evidence](evidence/first-production-release/REPORT.md).
