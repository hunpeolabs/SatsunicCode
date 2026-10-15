# SATSCODE-PROFILE-PROGRESS-GOLIVE-v2

Date: 2026-10-12 America/Chicago. Status: **PENDING_DELTA_APPROVAL / NOT_READY**. This is the concrete continuation of the approved local v1; it does not authorize production deployment or activation. The latest user request authorizes real Google verification and preparation of missing go-live work. v1 expressly excluded production writes/deploy and infrastructure; the changes below extend that boundary.

## Verified result and remaining gap

Real Google sign-in **succeeded** on `https://satsuniccode.web.app/account` in normal Chrome after the human selected an account. The application rendered its authenticated Google identity and restored that signed-in view after a full document navigation. No email, name, UID, credential, session token or private screenshot was saved. This verifies the existing hosted Auth journey; it does not qualify the unpublished learner implementation or another browser.

Authenticated `/progress` displayed “The action did not complete. Check your connection and try again.” The hosted Profile has Google identity only, without v1 profile editing. The production shell is the older SatsunicCode release; the approved Feedcode/learner delta is local. Profile save, canonical practice counts, calendar, retry and durable cross-session acceptance against cloud are **NOT_FULFILLED**.

Read-only provider metadata: Hosting live channel exists; billing is enabled; reCAPTCHA Enterprise API is enabled. Cloud Functions, Cloud Build, Artifact Registry and Cloud Run APIs were absent from the enabled-service readback. Functions listing failed; deployed callable inventory is **NOT_VERIFIED**, not an asserted zero. App Check site key is absent from the local production web env file (presence-only inspection). App Check provider registration cannot be inferred; the reCAPTCHA owner reports its metadata API initially SERVICE_DISABLED and owns further setup. Localhost S0 keys do not qualify production origin or continuous production assessments.

Evidence: `../evidence/profile-progress-go-live-v2-provider.json`, `../evidence/profile-progress-go-live-v2-audit.json`. The audit records 12 bound paths changed since the historical v1 review. That passing review remains valid for its frozen snapshot, not the current mixed worktree or a release.

## Repository evidence and current flow

Intelligence gate: **DEGRADED** (healthy but stale CodeGraph/CocoIndex). CodeGraph structural exploration preceded CocoIndex semantic search; current critical source was verified directly. No complete-impact or READY claim. Stack: React19.3, React Router7.18, TypeScript, Vite, Firebase12.19, Functions7.4/Admin14.5, Node22, Vitest/Playwright, Firestore.

Current Auth: GoogleAction → Session.requestGoogle → OneTapController → GIS credential callback → Firebase signInWithCredential → onAuthStateChanged → UID-scoped UI. Initial background attempts logged AbortError/repeated initialize; foreground showed the real chooser and authentication succeeded. These warnings are residual lifecycle evidence, not proof of invalid OAuth configuration. No replacement OAuth client, popup/password/anonymous fallback or browser privacy change is proposed.

Current learner: UI adapter → five callable endpoints → `community.actor`/`communityOptions` → user-owned Firestore records. `actor` requires a non-anonymous identity, enforced App Check outside emulator, and `COMMUNITY_PROGRESS_ENABLED=true`. Enabling that shared flag would also activate Community behavior. Preserve that flag and Community semantics; introduce a separate guarded learner activation path. `index.ts.requireLearner` deliberately blocks other roadmap/enrollment functionality outside emulator; it is not this feature's authorization helper and remains unchanged.

Selected profiles for implementation: universal, typescript-javascript, web-app, frontend-html-css, api, database, concurrency, memory, product-content, visual-design and animation-motion. Existing private noindex behavior and self-report/graded/Studio distinctions remain acceptance criteria.

## Exact change boundary: batch A, local implementation

| File / function | Proposed change |
| --- | --- |
| `functions/src/learner-access.ts` (new) | Dedicated `learnerOptions`, `learnerActor`, strict activation configuration and read admission. Keep region us-central1, production App Check enforcement, maxInstances2 and non-anonymous auth. Default production closed. `LEARNER_PROGRESS_ENABLED=true` plus a valid non-empty server-only pilot UID allowlist of at most5 entries is required. Invalid/missing configuration fails closed. No request-body UID or role accepted. |
| `functions/src/learner-profile.ts` get/change profile | Replace Community helper import with dedicated learner helper. Preserve strict input, CAS, receipt replay, quota, field meaning and transaction order. Admit bounded reads for getProfile. |
| `functions/src/progress.ts` getDashboard/getProgress/changeProgress | Same dedicated boundary for the three endpoints. Add read admission for the two read endpoints. Preserve status/day/history semantics, existing mutation quota and exact replay. |
| Dedicated helper read admission | A server-only `users/{uid}/learnerReadRate/current` fixed-size minute counter: maximum60 learner reads/minute/UID, shared across the three read endpoints. Atomic admission, no personal payload logging. Costs one extra counter read/write per admitted request; rejected admissions do not scan dashboard collections. Keep it separate from mutation quota/receipts. This is a rate bound, not a monetary hard cap. |
| `firestore.rules` | Explicitly deny client read/write for the read-rate document, retaining all owner/private/receipt protections. Existing catch-all deny remains. No unrelated Rules change. |
| `apps/web/src/features/learner/api.ts`, `StateNotice.tsx` | Map a dedicated typed service-disabled reason to concise VI/EN copy and suppress futile Retry only for terminal activation/configuration errors. In `command()` and `learnerUncertain()`, release retry IDs and classify only confirmed terminal admission rejection as definite, preserving IDs/locks for unknown transport outcomes. Use “requests” rather than “updates” for the shared read/write rate-limit copy. Preserve transient retry, accepted-response locks, input retention and exact unknown-command reconciliation. No success before ACK. |
| `tests/unit/learner-access.test.ts` (new), existing learner integration/Rules/E2E tests | Verify production-disabled/malformed pilot/outsider/anonymous/forged UID/valid actor combinations, quota boundary/concurrency and unchanged Community flag behavior. Add real rendered terminal-state copy/retry assertions and retain existing v1 bad-path tests. |
| `docs/community-progress-operations.md`, task-scoped design/evidence documents | Updated activation, exact read bounds/metrics, terminal-state content inventory/eight-principle evidence, release sequence, test attribution and rollback. |

No new dependency, migration, backfill, data deletion or production test fixture in batch A. No changes to Google credentials, sign-in method, App Check provider configuration, paid runner, Gemini, enrollment guard, Community/salary/moderation, Studio access, editor/DSA, branding or shared shell. Re-read source hashes and coordinate ownership before each protected edit; do not overwrite peer changes. If implementation needs a materially different boundary, produce a further delta.

## Batch B: live qualification and release, held for exact approval

Prepare the following concrete release package after batch A passes. **Do not execute setup, deployment, feature enablement, IAM changes or live learner writes from this planning approval.**

1. Verify the sole project `satsuniccode` and existing production Firebase app, APIs, attached service identity, minimum necessary IAM, Node22/region and current deployed resources through authenticated metadata. Document exact API/setup deltas and provider costs; no blanket API/IAM enablement or new project.
2. Obtain the reCAPTCHA owner's completed production App Check handoff: exact registered app/key, supported production allowlist, token acceptance and independently verified enforcement. Respect their USD5 reCAPTCHA ceiling and bounded S0 reservation ledger. Their maximum40 localhost test reservations do not authorize continuous production App Check or Functions spend. Agree a separate Functions/Firestore spend envelope and admission/alert controls; budget alerts are not a hard cap.
3. Owner chooses the named QA accounts/pilot cohort (max5) and accepts their private test writes, immutable learning milestones and initial retention policy. No synthetic accounts/content are seeded into production implicitly. Receipts/history stay intact; no automatic TTL deletion is introduced. Define storage/retention and account-data support policy before general availability; the bounded pilot is not public release.
4. Freeze a new current candidate and obtain combined source ownership/review for the full Hosting build. Hosting publishes the whole frontend, including other workstreams: do not silently publish unreviewed DSA/AI Builder/branding/auth changes. No previous Hosting-only approval is reused.
5. After exact infrastructure/release approval: deploy only the five learner callables (`getLearnerProfile`, `changeLearnerProfile`, `getLearnerDashboard`, `getLearningProgress`, `changeLearningProgress`) closed by default; deploy compatible Rules and only required reviewed indexes; wait for index readiness. Never `--only functions` across the repository. Verify public/unauthenticated/missing-App-Check/non-pilot denial before admitting pilots. Inventory dependencies/init discovery for the selected package so unrelated runner/secrets are not activated.
6. Publish the approved immutable frontend artifact only after compatible server/Rules/indexes are ready. Set the dedicated pilot configuration only after all previous gates, preserving Community flags. Test exact cloud responses/data version readback, not just HTTP200 or compiled bundle.
7. On human-controlled QA accounts: real Google → Profile edit/save → reload/second session → workspace status → matching catalog/Profile/Progress counts → calendar/history → saved pagination/draft continuity → conflict/unknown ACK recovery → logout/private clearing → second-account isolation. Exercise sign-in cancel/error and unsupported-browser recovery. No token copying, CAPTCHA automation or direct admin writes to impersonate a UI journey.
8. Review observability and cost/admission readback, run fresh independent review and obtain the final release decision. Keep the full-product release gate NOT_READY for unrelated unfinished execution/content/provider capabilities; this feature cannot certify the entire platform.

## Validation and documentation

Batch A: typecheck; focused access/quota units plus repository units; isolated emulator callables/Rules; current three-engine learner matrix; terminal activation states in VI/EN/light/dark/mobile/keyboard/reduced motion. Use disposable pp-* identities and separate logs, preserve historical v1 evidence. Queue shared-emulator/browser/build lanes; no reset/reseed/restart. Current unchanged-code regression may be run under prior test authority after DSA releases its shared Firestore lane.

Batch B: real provider evidence is separately labeled. A Google chooser is not a Firebase session; a session is not durable learner storage. Two human-authorized accounts are needed for live owner-isolation acceptance. Repeat impacted checks after fixes, then independent review on immutable source/evidence hashes. Do not weaken App Check or substitute emulator/synthetic tokens for live proof.

Official current references used for technical validation: [Firebase Google auth](https://firebase.google.com/docs/auth/web/google-signin), [Google FedCM migration](https://developers.google.com/identity/gsi/web/guides/fedcm-migration), [GIS initialization reference](https://developers.google.com/identity/gsi/web/reference/js-reference), [Firebase App Check Enterprise](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider). These support provider behavior and integration requirements, not a claim that this deployment is configured correctly.

## Impact, alternatives and risks

Upstream: private learner screens and existing lesson/catalog status controls keep their APIs. Downstream: same user documents and immutable milestones; read-rate counter is additive. Five callable names/response schemas stay compatible. Terminal error details are additive. Community authorization and its flag remain untouched. There is no public profile, SEO-indexable private data or verified grading change.

Preferred: independent closed pilot guard and bounded reads. Alternative of enabling COMMUNITY_PROGRESS_ENABLED is rejected because it couples unrelated production behavior. A frontend-only publish cannot fix missing protected callables. Removing App Check is rejected. Full public rollout before pilot/retention/cost proof has greater uncontrolled data/billing exposure.

HIGH: cross-owner/private data, activation/IAM/App Check and live data/spend. Mitigate with dedicated guard, server-derived owner, fail-closed configuration, least privilege, dual-account denial checks, explicit cost authority and reviewed release artifact. MEDIUM: extra counter contention/latency; use one bounded atomic admission and test simultaneous reads. MEDIUM: mixed-worktree frontend release; require current combined candidate and peer signoff. MEDIUM: One Tap cancellation/initialization warnings; preserve observed success and test lifecycle, never infer absent browser notifications mean success or failure.

Rollback: disable dedicated learner pilot flag, then restore approved prior frontend while retaining compatible server/Rules and all learner history. Verify service-disabled UX and denial after kill switch. Do not delete profile, statuses, receipts or events to roll back. Rollback execution is NOT_RUN until separately authorized qualification.

## Approval requested

Approve **batch A only**: the exact local helper/learner/Rules/UI-error/test/documentation changes above, emulator and browser validation, and independent review. Batch B setup, continuous App Check/Functions costs, production learner writes, activation and deployment remain held until concrete artifact/configuration/cost/QA-account approval. The already authorized real Google/read-only audit continues independently.
