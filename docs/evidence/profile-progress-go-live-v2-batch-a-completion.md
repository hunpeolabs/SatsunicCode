# Profile / My Progress — approved batch A

2026-10-13. Task SATSCODE-PROFILE-PROGRESS-GOLIVE-v2. **Independent cycle3 BLOCKED / PPV2-F04 OPEN. Scoped core57/57 E2E,1013/1013 units andAPI9+9 PASS. Integrated acceptance incomplete. Production NOT_READY; no deployment/activation.**

Approval: [human evidence](../plans/profile-progress-go-live-v2-approval.md), immutable plan SHA256 `76db2a021bf11a3d99119e2fcbb8e250f81b94ab7c4d9c6bee982304eb5be514`. Root is the sole batch-A application writer; unrelated concurrent work is preserved and separately attributed.

## Result and boundary

Dedicated learner activation now defaults closed outside emulators, independent of Community. It requires verified non-anonymous Auth, production App Check, exact enable flag and a valid server-only pilot allowlist of1–5 unique UIDs. Three reads share a server-only60-per-UID-per-UTC-minute admission counter. Forged legacy read selectors are rejected before admission. Callable names, schemas, record paths, profile/status/calendar/receipt meanings and mutation quota remain compatible.

Typed activation errors use concise VI/EN wording and hide futile Retry. Earlier unknown acknowledgements keep the original logical command through later pre-receipt activation/Auth denials. The50-entry uncertain-command memory bound has distinct truthful recovery text: copy edits before deliberate native browser reload; no invented one-minute reset, eviction, private-payload storage or false save. ProfileForm remains unchanged; dirty beforeunload cancel/accept and subsequent durable save are verified.

The existing centered guest card, official four-color Google mark, stable account tabs and150ms reduced-motion-aware transition are retained. New work does not change Google credentials/auth method, shared shell, Community/S1 wiring, DSA/editor behavior, dependencies, provider configuration, live data or production flags.

## Exact changed source/test map

| Paths | Change |
| --- | --- |
| functions/src/learner-access.ts | Dedicated actor/options/strict pilot configuration; atomic bounded read admission |
| functions/src/learner-profile.ts | Dedicated boundary and profile-read admission |
| functions/src/progress.ts | Dedicated boundary; two admitted reads; forged selector rejection |
| firestore.rules | Explicit client denial for server-only read counter |
| apps/web/src/features/learner/api.ts | Typed activation/capacity copy; preserve earlier unknown command IDs |
| apps/web/src/features/learner/StateNotice.tsx | Hide Retry for definitive activation/local capacity; preserve transient recovery |
| tests/unit/learner-access.test.ts |28 guard/CAS/failure/quota/reconciliation/capacity cases |
| tests/integration/learner-profile.test.ts |9 actual callable/Rules/race/12-concurrent-read cases |
| tests/rules/learner-profile.test.ts | Exact Rules owner/counter/receipt isolation |
| tests/e2e/profile.spec.ts | Terminal/unknown/capacity/native-reload rendered qualification |
| tests/e2e/shared-layout.spec.ts | Wait for rendered success and intended resume href before asserting/clicking; original assertions retained |

The approved delta patch uses pre-implementation copies and empty new-file baselines. The shared-layout baseline was reconstructed from the immediately prior source read with the exact synchronization additions removed; this limitation is retained. Whole-file/shared snapshots include peer WIP and do not transfer ownership or authorize combined release.

## Current executed checks

| Check | Current evidence |
| --- | --- |
| Whole repository units | **1013/1013 PASS**,30files,35.14s, no pending/skipped tests; unit JSON/log |
| Focused learner units | **28/28 PASS**; source unchanged through current global run |
| Web/test and Functions typecheck | **PASS**, both exit0; typecheck log |
| Functions and normal web build | **PASS**, task tmp outputs only; current web artifact manifest |
| Shared-runtime actual API | **9/9 PASS**,14.15s, includes last2-slots/3-readers race and12-read burst |
| Private-runtime actual API | **9/9 PASS**,13.01s, same assertions with endpoint-only adapter |
| Exact isolated Rules | **1/1 group PASS**,8 subgroups,996ms; unique demo namespace, unchanged Rules |
| Private browser matrix | **57/57 PASS**,224.18s, Chromium/Firefox/WebKit, workers1/retries0/skips0/flaky0 |
| Product Language Gate | **PASS**, current inventory/source hashes, all8 principles and rendered state evidence |
| Final independent review | **BLOCKED cycle3**, actual READY independently verified twice; PPV2-F04 outside approved Account source boundary |

Browser coverage includes guest Google/card layout; VI/EN/light/dark/mobile/tablet/desktop/200percent text; keyboard/focus/axe; cold/rapid tab navigation/history/reduced motion; profile save/validation/cancel/conflict/unknown ACK/second session; private account replacement; canonical status counts/calendar/review/history; saved pagination; independent workspace drafts; partial/stale/transient recovery; private noindex clearing. Injected terminal/unknown errors qualify UI classification, not live policy enforcement. Successful persistence/readback uses actual demo emulators.

Measured guest navigation: stable tab positions and0 observed layout shifts in all three engines; six-transition medians162.6/62.8/64.0ms including automation overhead (Chromium4xCPU). This is local headless evidence, not physical-device FPS, native screen-reader certification or cloud latency.

## Admission, security and compatibility

Admission uses create-if-absent or an update precondition on the observed server lastUpdateTime, with at most16 known version-conflict attempts and bounded jitter. Corrupt state, storage ambiguity and exhaustion stay closed; denial precedes dashboard data scans. Same document fields/path and60-request limit; no migration/datafix. Transport ambiguity may conservatively consume admission without modifying learner records.

Normal first-attempt source-document bounds are108/53/2 for dashboard/legacy/profile; worst application-attempt bounds123/68/17 before SDK retries. These are source operation bounds, not billed costs or a monetary/app-wide cap. Direct owner Firestore reads and mutation quotas remain separate. Pilot IDs/private payloads are not logged; Rules deny client counter/receipt access. Live App Check/abuse/financial qualification remains held.

## Review and verification cycles

1. Historical independent intake cycle1: **BLOCKED**, eight dimensions NOT_RUN because actual READY/approval prerequisites were absent. Never relabeled as a completed review.
2. Root correction **PPV2-F01**: an earlier lost ACK followed by a new pre-receipt admission denial could release its logical ID. Fixed in approved api.ts; original ID/uncertainty retained and actual receipt replay verified. Independent cycle2 verified this correction.
3. Independent cycle2: **BLOCKED / PPV2-F02 MEDIUM**. The permanent local50-pending capacity was mislabeled as a minute quota. Fixed within api.ts/StateNotice.tsx; all50 IDs retained, original command can free a slot, native reload consequences made explicit. Canonical cycle2 and immutable candidate680d2218/62-evidence archive remain historical. Fresh57 now includes the missing state in all engines.
4. Root correction **PPV2-F03**: pre-CAS matrix54/57 and13 SDK transaction-lock-timeout entries. Stacks did not identify the helper; correlation was disclosed. Replaced the approved internal counter algorithm with version-precondition CAS.28 focused units/API9 burst passed. Post-CAS shared and private log slices contain0 lock-timeout entries; no production performance claim.
5. Shared post-CAS matrix53/57 failed: three Saved queries returned empty under unavailable WebChannel; one flow clicked NEXT before separate resume data resolved. Intended-href synchronization fixed the test race (3/3 focused shared journeys); six focused Saved cases still failed. No assertion was weakened and no retry/skip hid failures.
6. Finite private harness qualified the same learner sources: initial package-path startup failure/smoke failure preserved and corrected only in own tmp config. Smoke UI bookmark/full-document Saved readback PASS; API9/9 and57/57 PASS. Endpoint adapters reverse exactly to original test sources. Six compiled learner/direct contract/domain modules match the final current build byte-for-byte; unrelated DSA execution modules differ and are not certified by this learner run.
7. Final peer rebind initially1001PASS/12FAIL plus web/test TS error in new DSA fixtures. Owner corrected the unsupported synthetic live-revision fixture using the real internal binding schema and clarified3 short constraint pairs, preserving the authored assertions/live contract. Initial root diagnosis mislabeled constraints.length as statement.length; corrected after owner source inspection. One justified fresh recheck **1013/1013 +both typechecks/tmp builds PASS**. Failed attempt evidence is preserved.
8. Fresh independent cycle3: **BLOCKED / PPV2-F04 MEDIUM OPEN**. Actual READY independently verified twice, CodeGraph then CocoIndex and direct source/executable artifacts checked. F01/F02/F03 explicitly verified FIXED. All11/24/25/94 candidate maps and320 global inputs matched after the review artifact. Preexisting offline cached-empty behavior violates v1 PP-07 and blocks requirement/failure/error/product acceptance; Account source is outside exact batchA list. No scope waiver or successful handoff.

Earlier fixture failures (duplicate HMR module map, Firefox native-navigation sequencing), interrupted/failed matrices and passing54-case cycle2 baseline are preserved with dated logs/JSON. They are not current success proof. Earlier duplicate operational messages rejected by automatic review were resolved through coordinator history/readback and a fresh explicit release; no pending permission blocker remains.

## Shared/runtime evidence and limitations

Repository intelligence during implementation was **DEGRADED** (healthy stale indexes), with bounded current-source/test verification. Final independent review requires a fresh actual READY gate on the held candidate. Team source/evidence holds and all finite owner windows are recorded in coordination JSON.

Shared Java62970/Firestore8080 remains untouched. Browser Listen/channel returned net::ERR_EMPTY_RESPONSE while REST/gRPC worked. Read-only thread dump observed4087 threads,4034WAITING,4031 generic Thread-* with representative WebChannel waits. Resource exhaustion is an inference; no native-allocation error was captured. [Upstream emulator issue](https://github.com/firebase/firebase-tools/issues/11124) reports a similar retained-thread symptom on another version; it does not prove this runtime's cause. One duplicate-SDK diagnostic query was INVALID query proof; only sanitized network metadata was used.

Private QA used own loopback ports18180/19098/15008/19198/14408/14508/5188 plus19180/9300/9500 auxiliaries. Original firebase.ts was unchanged; a hash/single-match-checked harness relocated only four emulator endpoint literals. Spec copies changed only explicit localhost guards/import resolution, preserving every assertion. All20 historical v1 browser outputs were restored byte-exact; current v2 outputs/provenance are separate. Guest-only navigation traces have0 detected sensitive network markers. Human Google/Chrome session was untouched.

**Preexisting out-of-batch limitation for independent triage:** Account Saved/Submissions uses default getDocs and does not distinguish offline cached emptiness from server-confirmed emptiness. [Firebase reference](https://firebase.google.com/docs/reference/js/firestore#getdocs) documents cache fallback. The private happy-path pass does not certify offline Saved-list correctness or repair shared8080. An unapplied two-line getDocsFromServer proposal and exact delta plan are in ignored task files; no Account source change or scope expansion was made.

DSA369 content, its stale210 inventory, identity locale/other-project UI and AI Builder/reCAPTCHA outcomes are separately owned. Current global units/types bind their inputs without certifying their product/go-live readiness. No S1 Community wiring, provider setup or generated inventory update was merged by root.

## Acceptance and quality ledger

Ten equal10%-weight local criteria: A01 dedicated Auth/AppCheck boundary PASS; A02 strict/default-closed pilot/Community separation PASS; A03 bounded shared read admission PASS; A04 privacy/forged selector/Rules PASS; A05 truthful localized error/capacity UX PASS; A06 original unknown IDs/receipt reconciliation PASS; A07 integrated persistence/drafts/counts/calendar/history FAILED for offline Saved/Submissions F04 (other executed flows pass); A08 navigation/accessibility/responsive/reduced motion/private SEO PASS; A09 current compilation/build/global regressions/operations PASS; A10 independent review/provenance BLOCKED. **Local progress80%; this is not production go-live progress.**

Compilation, unit/integration/Rules checks, strict static analysis, architecture/API compatibility, TypeScript/web/frontend/database/concurrency/memory profiles, scoped security, product/visual/motion/accessibility/SEO meanings and diff self-review PASS within executed evidence. No separate linter is configured (NOT_APPLICABLE); migrations/destructive changes NOT_APPLICABLE. Observability uses safe existing outcomes and documented admission effects; live monitoring/alerts NOT_RUN. Final independent review BLOCKED/F04. Scoped product-copy evidence passes, but full end-to-end product meaning remains BLOCKED by false empty offline data. No waiver of Product Language Gate or failed/stale evidence.

## Remaining work and production decision

**Production NOT_READY; batch B held.** No deploy, activation, IAM/API/provider change or live learner write occurred. Historical human-mediated real Google sign-in/session restoration is separate dated Auth proof; it does not prove new cloud Profile/My Progress persistence. Remaining: deployed compatible callables/Rules/indexes, production App Check, named two-account/pilot writes, retention/support/financial authority and admission/alert readback, combined immutable Hosting candidate/review, cloud failure/recovery/isolation and rollout/rollback. Physical device/native screen-reader acceptance is NOT_VERIFIED.

Unrelated WIP remains dirty; no commit/PR/release was created. Preserve sharedFirestore/DSA preview and historical/private data. Own private Firebase4665/Vite17851 stopped gracefully; all10 reserved/auxiliary ports verified free. Shared8080/Java62970, DSA5197 and original root5173/5001 listeners verified preserved. Original root Auth/Functions/Storage/Vite sessions2338/23838 are handed to coordinator for continued development; no broad fixture deletion or peer restart. Cleanup audit is a subsequent artifact outside the frozen candidate maps.

Cached ai-agent-kit runtime ledger supplements the canonical eight-dimension review. Its older adapter has seven native dimensions; product language is retained in canonical JSON and a separate required check, never waived. Final report will be rendered to ignored `.ai-agent-kit/runtime/reports/SATSCODE-PROFILE-PROGRESS-GOLIVE-v2.txt` after all unignored audit/report writes. Provider token usage, actual billed cost and API-equivalent estimate: **Unavailable**. Memory candidates: **None**.

## Immutable checkpoint and exact next decision

Candidate SHA256 `753aa19cfc81a00409354f50e33ff6eeb1fd7e4f30aff2523ad1a51f52295365`; canonical independent cycle3 SHA256 `fd17a4baa64ff707543c9abecd31c757ca3b5dfa4fafc61821e69eb805916179`. Eight dimensions: requirement_match=BLOCKED, security=PASSED, code_quality=PASSED, failure_paths=BLOCKED, error_handling=BLOCKED, product_language=BLOCKED, production_readiness=PASSED, trade_offs=PASSED. These snapshots remain historical immutable evidence after peer holds are released; future mixed-worktree edits require fresh attribution and review.

Pending human delta: [minimal offline-read plan](../plans/profile-progress-offline-read-delta-v3.md) and [unapplied two-line source patch](profile-progress-offline-read-delta-v3.patch). Change only Account getDocs import/call to getDocsFromServer, preserve UI/Auth/Rules/schema, add separate real-SDK offline/native-reload cases for Saved and Submissions (63 total three-engine cases), then affected checks/current content/READY/fresh independent review. No new error-state Refresh control is promised. No protected Account/test edit has been applied. Global source hold is released after this finite audit seal rather than retained while awaiting approval.

Final ignored runtime report records80% local acceptance, current reviewBLOCKED and productionNOT_READY; this is an incomplete handoff awaiting exact delta authority, not an app release. Provider tokens/cost remainUnavailable; memory candidatesNone.
