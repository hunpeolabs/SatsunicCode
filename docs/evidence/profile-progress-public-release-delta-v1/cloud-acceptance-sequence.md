# Profile/My Progress — qualified cloud acceptance sequence

Status: **PREPARED · NOT_RUN · NO LIVE WRITES/DEPLOY AUTHORITY TRANSFERRED TO PROFILE**. Existing human public approval remains valid. Execution waits for CI's exact candidate handoff; this document does not enable a feature, provision credentials or alter grants/legacy boundaries.

## Entry packet required from CI

1. Exact Hosting URL/artifact, source/contract hashes, five Functions revision/resource identities, region and runtime configuration digest; match the delivered profile source-manifest.json. A newer candidate needs source-delta review and proportionate re-verification.
2. Readback for each named endpoint: production Google admission, App Check enforcement, enabled/mode values, runtime identity/limits and compatible Rules/indexes. All five must have the same intended effective state. No emulator/debug/attestation bypass or guessed endpoint URL.
3. Human-authorized **QA** Google accounts A/B, opaque private operator references and confirmed non-membership in the server pilot list. Do not print/store email, real UID, tokens, personal profile payload or login screenshots in repository evidence. Native Google selection/MFA/challenges are completed by the human.
4. Bounded qualification reservation covering Functions/Firestore/App Check and incidental UI/read-only service calls, monitoring/incident owner and exact closed/pilot/public rollback packet. Runner budget does not automatically fund learner-service tests. Proposed initial bounds: no more than30 learner reads/min/UID and4 new logical learner mutations/account in the pass; reserve incidental UI activity separately. CI must confirm the actual envelope before execution. Quota-boundary stress is a separate reservation.
5. Existing approved browser/SDK cloud harness with credentials/token handling confined to the signed-in browser/SDK. If missing, record BLOCKED; do not ship a test hook, copy browser credentials or create another Auth provider to obtain evidence.

Only five endpoints are exercised for this delta: `getLearnerProfile`, `changeLearnerProfile`, `getLearnerDashboard`, `getLearningProgress`, `changeLearningProgress`. Other service flags, legacy enrollment/next actions/Run/Submit, direct Firestore permissions and quotas remain under their current owners.

## Execution order and pass criteria

| Step | Concrete action | Required evidence / stop condition |
| --- | --- | --- |
| C0 closed baseline | CI deploys/readbacks the five endpoints closed. A signs in with real Google and valid App Check; call each endpoint with `{}`. | Typed `LEARNER_NOT_ENABLED` before persistence; source/revision/master/mode bound. SDK auth/App Check failure instead is a different failure, not closed-mode proof. Missing/mixed revisions stop the pass. |
| C1 outside-pilot proof | Where CI's controlled pilot stage is available, A/B with verified Google/App Check call all five with `{}` under enabled+pilot. Invalid mutation bodies cannot write even if the wrong mode accidentally admits. | Outsider `permission-denied` with `LEARNER_NOT_ENABLED`, bound to valid pilot config for each endpoint. Alternatively accept CI's private signed membership verification; do not expose the list. Pilot-account success cannot substitute for ordinary-public acceptance. |
| C2 public canary | After prerequisite gates, CI alone rolls out enabled `true` + explicit `public`, readbacks each revision and authorizes the canary window. | Five effective public states, exact candidate, valid real Google/App Check request. Missing mode/fallback pilot, old warm revision or unexpected error stops public acceptance. |
| C3 establish A/B baselines | Through the real SDK, A then B call `getLearnerProfile({})`, `getLearnerDashboard({})`, `getLearningProgress({})`; compare only private operator-held values. | Correct owner/current response shapes, no A content in B. Existing data is not assumed empty. Missing/partial/unavailable data is not recorded as zero. `activePlan` may remain null because enrollment is legacy-gated. |
| C4 A profile save | Read A profile, preserve all five input fields except a short synthetic QA learning-name marker. Send `changeLearnerProfile` with fresh UUID, current revision and complete input. | ACK revision increases, direct profile/dashboard read agrees, native UI shows saved only after ACK. Sign-in identity stays unchanged. No timezone/goal/bio rewrite or private-value dump. |
| C5 A practice save | Pick an approved catalog slug not already in the target state, derive its revision from current dashboard. Send a fresh `changeLearningProgress` practice command to `LEARNING`. | `{saved:true,revision,changed}` ACK and dashboard entry agree; reload/new session preserves state. First-new milestone/day is deduped according to existing timezone/history semantics; never infer Accepted/verified grading. |
| C6 replay/CAS | Replay the identical C4/C5 UUID+payload; try C4's UUID with a changed synthetic marker; try a fresh profile UUID with the stale expected revision. | Same-ID replay returns original ACK with no extra logical effect; changed payload `already-exists`; stale CAS `aborted`, edits retained and explicit latest recovery. Never make a new UUID after an unknown ACK. |
| C7 durable sessions/isolation | A reloads and signs in through a separate human-controlled session. B checks its own profile/progress again, then switch B→A. Through the approved SDK harness, B attempts reads/writes to A's private paths and forged body UID/scope selectors. | A's acknowledged state restored, B unchanged and never flashes A, foreign direct access denied, callable selectors `invalid-argument`. Keep actual IDs only in transient private harness state. |
| C8 failures/cleanup | Exercise bounded offline/partial/read recovery and uncertain ACK/admission denial only via the approved harness's own test requests. Preserve baseline/UUID before testing. Optional profile restoration uses its latest revision and authorized original values. | Input/current data remain safe, no false empty/saved claim, same UUID reconciles. QA practice events/receipts remain: restoring a status does not delete history. No datafix, reset, TTL or history deletion. |
| C9 rollback | CI performs the exact mode/revision sequence described below; Profile probes through the same signed-in contexts. | All five endpoints satisfy intended mode; no config-file-only or HTTP200-only readiness claim. Preserve private data and pending commands. |

### Mutation shapes — placeholders are operator-derived, not literal requests

```text
changeLearnerProfile:
{ requestId: freshUUID, expectedRevision: currentProfile.revision,
  input: { displayName: syntheticQAMarker,
           bio: currentProfile.bio, targetRole: currentProfile.targetRole,
           weeklyDayGoal: currentProfile.weeklyDayGoal,
           timezone: currentProfile.timezone } }

changeLearningProgress:
{ requestId: freshUUID, action: "practice", catalogVersion: "dsa-v1",
  slug: approvedCatalogSlug, status: "LEARNING",
  expectedRevision: currentDashboard.statuses[approvedCatalogSlug]?.revision ?? 0 }
```

Schemas/source remain authoritative. If the selected item has uncertain/missing revision evidence, load latest or stop instead of guessing. Do not override someone else's data or mint a verified result. Reserve separate commands for optional restoration; an immutable event is not undone by restoring profile/status fields.

## SDK negative matrix — no synthetic positive attestation

| Context | Safe probe | Expected result / boundary |
| --- | --- | --- |
| Guest/missing Auth | `getLearnerProfile({})` with no auth through the approved harness | SDK/handler unauthenticated; no private data. |
| Valid Google Auth, missing App Check | Getter only, omit attestation header in the controlled harness while retaining SDK-managed identity privately | SDK rejects before handler persistence. A unit `request.app` object is not evidence. |
| Valid Google Auth, invalid App Check | Getter only with a fixed invalid QA attestation value, not a copied/forged real token | SDK rejects; record sanitized error/status and candidate binding, never bearer/token values. |
| Expired identity | Existing authorized expired-token fixture kept inside the harness, if available | SDK rejects; normal SDK automatic refresh or sign-out is not expired-token proof. Otherwise case BLOCKED, not fabricated. |
| Anonymous/non-Google | Existing approved valid production token/context only, if such QA fixture already exists | Admission denied with no business effect. Do not enable providers, create custom tokens/grants or substitute an invalid-signature token for provider-policy proof. Otherwise NOT_RUN/BLOCKED; unit guard evidence stays separate. |
| Forged owner/scope, bad cursor/status | Getter selectors and bounded invalid commands under A/B, using existing strict schemas | `invalid-argument`; no mutation. Forged role/UID cannot widen access. |
| Foreign direct paths/private writes/receipts/counter | Approved client SDK probe as B against operator-held A paths, and owner write/read attempts where Rules deny | `permission-denied`; direct provider policy remains UID-based, so do not claim direct owner reads are Google-only. |

## Effective-mode rollback and uncertainty

- **Public→closed:** CI deploys enabled `false` plus explicit `closed` to the five endpoints; wait for readiness, readback each revision, then probe all five denied. Old/warm/in-flight writes may finish until rollout completes; closure is not instant. This does not close direct owner Firestore reads/bookmarks/drafts or revoke legacy endpoints.
- **Public→pilot, if qualified:** CI uses enabled `true`, exact `pilot` and a valid private list; verify authorized pilot acceptance plus outsider A/B denial on every endpoint. Missing/malformed list must close admission. Pilot rollback is not proven by one denied getter.
- **Re-enable:** CI explicitly authorizes/public-readbacks new revisions. Reconcile an earlier unknown logical command with its **same UUID and payload**, then read durable state before starting another command. A later closed-mode rejection does not prove the original write failed.
- Do not include legacy enrollment/DSA execution, unqualified provider, grants or direct Rules changes in this rollback. Broader revocation/restoration belongs to its approved owner/packet.

## Evidence receipt and final decision

Bind every result to Hosting/source/artifact/config/function revision digests, opaque account A/B references, UTC times, request UUID references, sanitized result category, durable revision/day/event assertions and per-phase milliseconds. Do not retain raw credentials, private payloads or uncontrolled network traces. Capture only synthetic-label regions, or keep sensitive operator evidence outside the repository.

Record each case PASSED/FAILED/NOT_RUN/BLOCKED separately. No blind retry of ambiguous mutation, account re-creation, endpoint guessing or production data deletion. Required unresolved SDK/public A/B/config/rollback/cost cases keep the production review **BLOCKED**. A passing local/browser slice, an authorized rollout or a successful login is not the complete cloud persistence/isolation proof.
