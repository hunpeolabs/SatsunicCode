# Migration plan review and checkpoint

Task: FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1. Date: 2026-10-14.
Scope reviewed: documentation and cross-chat coordination only. No protected implementation by this lane.
Decision: **PASSED for the bounded planning document; NOT_READY for implementation/release completion.** Migration approval and separate public-profile delta approval are now recorded; implementation is in progress. This is not a final implementation certificate.

## Acceptance status

| Criterion | Status | Evidence |
| --- | --- | --- |
| Explain Vercel/Firebase responsibilities and defer new AI Workspace | PASSED | Plan sections1/3, existing curriculum retained |
| Source-grounded migration impact, files/symbols and preserved behavior | PASSED within bounded inspection | CodeGraph/CocoIndex lookup plus direct source; schema/budget/command-start coupling documented; intelligence DEGRADED |
| Weekend milestones, full DSA/product tests, rollback and cost constraints | PASSED as proposed plan | Sections5–8; full published tuple coverage required; no deadline/readiness guarantee |
| Coordinate existing owners without competing edits/deploy | PARTIAL | CI/backend/Firebase ACK; 70 source hashes matched; UI formal handoff pending; profile audience delta requested |
| Complete provider migration and full production release | NOT_RUN | Pending reviewed migration, real provider/account/financial/runtime proof, final product candidate and public learner audience delta |

Criteria have no agreed weights; do not manufacture a completion percentage. Planning progress and product-release progress remain separate.

## Review cycle1: corrections

1. **Cost example omitted RAM minimum billing increment.** Backend handoff raised this; official Vercel pricing verified1minute minimum. Corrected10second1vCPU/2GB illustration to USD0.001062 CPU+RAM and included-credit accounting note. Python arithmetic independently recalculated.
2. **Read recovery vs cleanup permissions were ambiguous.** Separated metadata/result recovery from side-effecting stop; documented auto-resume risks in `Sandbox.get`/`getOrCreate`, no resume/recreate hidden in read methods. Existing source only reused after pinned SDK inspection.
3. **Public launch could stay limited to pilot users.** Direct read of learner-access.ts verified1–5UID limit. Added explicit release blocker and requested profile owner to prepare a concrete access delta; no auth/AppCheck/pilot changes made or self-approved.
4. **Deployment ownership conflicted across historical handoffs.** Firebase owner explicitly relinquished packaging/deploy to CI. Coordination record treats that fresh statement as authoritative; only one deploy writer.

## Review cycle2: current plan

- Requirement match: Vercel Sandbox replaces the retired provider for new DSA execution; Firebase remains; existing AI Builder content included, new workspace deferred; full scope cannot silently collapse to smoke/preview.
- Security/privacy: no credential payload, learner sudo or expected-answer bank; separate oracle, immutable image, new qualification and private server credential references. SDK transport/identity and native isolation remain unverified gates.
- Compatibility/data: preserve legacy records, qualification/proof versions, request UUID, owner scope, historical unresolved liabilities; no old credits adopted as Vercel money.
- Failure/error paths: durable create/start/input fences, unknown outcomes, cancel, no auto-resume, cleanup acknowledgement distinct from final cost, provider failures not learner verdicts.
- Operations/readiness: source freeze, one CI/deploy lane, production-only policy, exact readback, limited canary and admission safe-off. Deadline explicitly conditional.
- Trade-offs: retaining Firebase Hosting avoids DNS/auth-domain migration; provider replacement still materially changes proof/accounting/runtime. Public progress expansion is a separate prerequisite; account/SDK/provider setup not invented.
- Product language: no application copy changed by this lane. Content gate must apply to subsequent UI/state/error changes, not waived by this plan review.

Checks actually run: plan invariant assertions12passed; balanced fenced blocks; arithmetic calculation; direct SHA256 comparison53backend +17Firebase paths all matched at observation,0missing/0drift. Matching source is not independent rerun of reported tests. Main application unit/build/Rules/browser/provider tests NOT_RUN by this planning lane to avoid taking shared lanes; existing owner reports explicitly labelled.

## Quality-gate applicability

Compilation, unit/integration tests, database migration, runtime security execution, browser/product-content/visual/motion checks: NOT_APPLICABLE to documentation-only edits; required and currently NOT_RUN for migration implementation. Architecture/API/observability/security/failure-path/trade-off planning review: PASSED within stated source/doc scope. Protected implementation approval: granted for migration and separately for five public-profile endpoints; not a runtime certificate. Whole-product final implementation review: NOT_RUN for Vercel candidate because none exists.

Git: shared dirty worktree at observed HEAD6af34c133f01e566d25f0cd0142cc2e4c3eea3df; no commit/push by this lane. No claim of clean tree or frozen whole-product source. Runtime report CLI `ai-agent-kit` not on PATH; this is a manual evidence report and does not claim runtime-ledger registration.

Remaining work: profile implementation, composed SDK runtime verification, provider/budget resource packet, implementation, actual qualification, full audience/catalog/product acceptance, final review/deployment/readback. Token usage and actual billed cost: Unavailable. Memory candidates: None.

## Review cycle3: approved scope and current coordination

Direct user approved implementation/qualification/release within the existing budget, then removed all retired-provider code and active plans; separately approved exactly5 public-profile endpoints after testing. Active plan now reflects those decisions. UI20sourcehashes independently match its current checkpoint; actual stored browser reports show33panel and9SDK/nativeUI passes with0unexpected/0flaky. Provider was synthetic; production-module initialization and direct BrowserRouter refresh remain untested. Backend and CI own active provider code/config replacement. Archived historical proof must never be presented as Vercel qualification. Overall release remains NOT_READY.

## Review cycle4: current coordination and authority

Earlier cycle statuses above are historical. Current independently checked source snapshots: registry wiring8/8hashes and public profile8/8hashes match their scoped final-review artifacts. Stored registry results18integration/27unit PASS; profile51browser/3navigation/97unit/5rules/9integration PASS locally. UI reports fresh actual-App6/6 across3engines after singleton Lite/denied-session fixture fixes; current discovery accessibility review still underway. No whole-candidate freeze or real provider execution proof is implied.

CI sanitized provider readback verifies the exact active Pro hunpeolabs team and newly created feedcode-dsa Sandbox project. Paid sandbox calls remain0 in the handed-off artifact; combined financial headroom and execution qualifications remain NOT_VERIFIED. Root holds no token payload and has not independently replayed CI API calls.

Human explicitly assigned author and independent reviewer/publisher, then approved the concrete two-grant DSA-only expiry package. Root recorded direct approval and dispatched exact atomic preconditioned application to CI; production readback pending. This grants no management/IAM access, creates no Auth account, and does not itself publish or independently review any content. Earlier missing-principal descriptions are superseded by exact targeted lookup results.

Obsolete hardening final report ownership released by backend; root verified byte-identical external archive and removed only that report. Other current owners handle their remaining historical provider mentions. Prior financial obligations and cloud resources remain unchanged. No app source edits, runtime takeover, or deployment by coordinator.

Scoped documentation/coordination review: PASS for evidence labeling, approved scope, role separation, preconditions, ownership and archive integrity. Overall implementation/release: NOT_READY pending composed backend, budget, real provider qualification, exact deployment and public acceptance. No successful whole-product handoff. Memory candidates: None.

## Review cycle5: financial and complete-catalog evidence

Authenticated provider billing reply resolves the known22microUSD smoke amount and34microUSD recorded workspace total through13:00Z; later/delayed exposure explicitly remains outside confirmation. Vercel invoice browser line items verify21.32USD gross plan expense including tax. No financial correction, residual hold release, subscription change or paid sandbox performed by root. Source evidence is stored privately where appropriate and sanitized artifacts bind hashes.

Coordinator independently verified all450current index revisions across900unique EN/VI inputs,1740advertised language tuples, all30source hashes, and exact900each save/submit/approve/publish actions in manifest09db4958...82b86. Read actual offline test implementation: real registry and planner, all3600commands and3600replays, expected immutable versions/pair promotions, synthetic actors and no network. This proves prepared metadata coverage and offline flow only. Substantive450problem semantic/content review is in progress; rights and actual human editorial approval are not inferred.

Bounded review of new Vercel composition shows in-memory session association and unavailable final-cost ports still require durable recovery/settlement implementation; owner notified. Whole release remains NOT_READY. Scoped docs/source-evidence review passes without treating mutable source or fixture successes as production qualification. Memory candidates: None.

## Review cycle6: content-fix handoff and financial access boundary

Reviewed exact16public-copy field proposals and existing selector/constructor source. Main plan section14 now records existing-contract correction scope,11canonical historical archives, bounded owner ACK, source-led generation and full coverage reruns. Backend/Firebase ownership ACK obtained; source generation underway. Prior content/manifest pass is a timestamped snapshot, not certification of intermediate source. No runtime/API/schema/algorithm change authorized by this interpretation.

Authenticated legacy billing UI requires login; root requested explicit read-only access for the new service before clicking login. Browser proof retained outside project. Paid qualification remains closed without complete financial coverage; source/CI/content work continues. Reconciliation records avoid treating known21.320034USD subtotal as spendable authority. No repeated general release approval requested.

Fresh root documentation/evidence review: approved-scope references, honest current-vs-historical status, private evidence boundary, exact handoffs and failure/rollback limits retained. Full implementation/release remains NOT_READY; no success handoff or completion claim. Documentation whitespace and sealed-file hashes checked. Memory candidates: None.

## Review cycle7: authenticated financial readback

Direct user read-only login approval fulfilled. Correct workspace billing is visible; evidence distinguishes rounded values, cutoff-based exact amount, observed live-resource state, and unsettled delayed charges. Screenshots containing legacy provider details remain outside project. No billing/credential/plan/resource mutations beyond approved sign-in. Scoped evidence review PASS; full release remains NOT_READY pending composed runner, real qualification, exact-candidate content/UI tests and deployment readback. Memory candidates: None.

## Review cycle8: content seal and current usage

Repository Intelligence CodeGraph then CocoIndex queries succeeded; index completeness remains DEGRADED and critical source was inspected. Current SDK source includes exact-ID resume=false hydration; HTTP stub coverage remains distinct from real provider proof. finalCostDsa remains unavailable in inspected composition and has been assigned to owner, not concealed. Actual archive loader uses11literal imports and binding/hash checks; current source and507artifact seals independently match. Complete450pair metadata/action coverage verified.

Financial readback uses authenticated UI and downloaded CSV, preserves explicit1hour lag and gross invoice accounting. No invented headroom, financial settlement, new credential, runtime takeover or deploy. Scoped coordination/evidence review PASS; whole implementation review BLOCKED for provider, publication, rendered content, exact candidate and production gates. No successful final handoff. Memory candidates: None.

## Review cycle9: direct content approval and public rights metadata

User content/rights approval bound to exact reviewed manifest, distinct from earlier grant approval. Actual public ContentView renders rights, so source paths and English-only successor rights were flagged and assigned a minimal bilingual correction before publication. Exactpublicartifact/source identities remain frozen; changed request payloads require newUUIDs and replay validation. UI local12case/20source seal independently verified; product metadata addendum still pending. Financial current-resource evidence narrows uncertainty without inventing a reserve. Overallrelease NOT_READY; coordination review scopedPASS, final implementation remainsBLOCKED for outstandingruntime/financial/auth/deploy gates. Memorycandidates None.

## Review cycle10: corrected editorial path and activity closure

Repository Intelligence repeated CodeGraph then CocoIndex; bounded current api.ts, StudioEditor and studio.ts were verified. Correcting cycle9: ContentView rights rendering applies to legacy content; modern published DSA uses PublishedDsaWorkspace and bypasses it. Four projected ContentView text tests do not establish bound Studio workflow. Current legacy input validation rejects all900 bound inputs and client omits promotion CAS/detail typing. This is an open release-critical finding, assigned concrete minimal integration planning under existing approved DSA publication scope. No production acceptance claimed.

Direct human no-additional-activity attestation plus exact known provider total, controlled journal and resource history closes the prior unknown-build premise. Retain actual historical reserves until reconciled; no invented new reserve or zero-liability claim. CI owns durable100USD/10USD admission and other real commitments. Two local images are built/byte-verified, not provider qualified. Scoped coordination evidence reviewed; complete implementation/release remains NOT_READY. Memory candidates: None.

## Review cycle11: implementation scope and budget semantics

Client plan uses existing strict domain/callable boundaries and real actors. Found P1 normal Studio id-entry bypasses proposed package view and would still mount legacy editor for bound records; implementation assignment explicitly requires discriminated entry dispatch and actual list/review/overview reopening coverage. No source edit by coordinator. This correction is necessary approved fullDSA behavior, not a new contract or access policy. UI must complete product/failure-path tests and fresh final review before handoff.

CI now clarifies42USD is a proposed envelope, not an existing ledger hold. Source budget/admission topology supports explicit initialization evidence and preserving real reservations/liabilities. Assigned bounded read-only ledger verification and existing-actor journal reconciliation; no arbitrary all-system financial audit and no zero-by-absence assumption. Overall release remains NOT_READY. Memory candidates None.

## Review cycle12: scoped VCR grant and publication admission

Direct human action-time approval received for exact GitHub repo/main/release workflow, custom audience and sole feedcode-dsa project. Created one VCR policy and reopened persisted fields. All constraints match approval; actual OIDC token exchange, expiry and registry ACL remain separate pending checks. No secrets copied to repo and no paid workload by coordinator. Routine CLI refresh remains with CI sole poll owner; user completed phone confirmation and provider token receipt is pending verification.

Verified46/46 loading source/artifact hashes, stored25unit/33loading/33execution-panel/9spotcheck passes. Studio current stored Chromium3/3 actual-SDK demo two-actor flow passes; final fixture revision/product review remains with UI owner. These are local proofs, not production Google/AppCheck or full450publication.

Found preflight baseline pin could be mistaken for permission to publish before technical gates. CI removed production pin, independently source-verified empty; synthetic test pin isolated. No extra runtime flag or new contract. Found operator qualification accepts1microUSD hold without bound to worst-case provider cost; assigned backend enforcement and denial test before paid start. Credential-scope evidence hash currently only shaped; requested honest attestation/validation.

Repository intelligence health succeeded but both indexes reported stale; current review uses bounded source and explicit artifact/hash checks, DEGRADED. Scoped VCR creation/readback passes. Overall implementation remains BLOCKED/NOT_READY pending cost-floor fix, real provider qualification, combined candidate, actual production publication/auth, deploy/readback and rollback gates. Memory candidates: None.

Cycle12 follow-up: CI confirmed sole r2 poll authenticated after user phone action; provider team/project/registry checks remain CI-owned. CodeGraph then CocoIndex searches succeeded this continuation; index-wide completeness is still not asserted. Bounded active code/current-plan scan found no retired-provider endpoint or SDK import; one historical financial-evidence URL remains CI-owned cleanup, outside runtime.

## Review cycle13: provider artifacts and production authentication

Per-purpose qualification floor now rejects undersized reservation before mutation and enforces consume-once; independent targeted test1PASS47unselected, exact source hashes still match. Current53-file smoke seal independently matches. This closes the source cost-floor finding, not provider cost settlement or full qualification.

User phone confirmation resulted in authenticated CLI and exact team/project verification. JSON image remote status ready and manifest digest match CI readback. Native upload outcome UNKNOWN requires reconciliation; no blind retry. Shared0.50USD storage reserve and9.50USD qualification compute subcap are recorded. One-case operator admission was committed21:54:55Z with expiry21:56:55Z; invocation failed before the local credential-validity precondition, and CI was asked to reconcile calls/holds and explicitly close flags. No provider success inferred from attempted execution.

Official Sandbox authentication documentation and live policy/token forms show non-Vercel access-token authentication. Custom OIDC grant inspected only exposes VCR scopes; team access token UI does not expose project-only or Sandbox-only scope. No credential created. CI must prepare actual secret/principal/expiry/rotation proposal before a new security-sensitive grant.

Current dsa-callables source still registers an empty execution set and omits provider composition. Backend assigned concrete production wiring and exhaustive runtime correctness work while preserving smoke-sealed inputs. SEO owner acknowledged approved local renderer scope and isolated ports; combined candidate remains unfrozen. Its broad-suite failures and UI final post-guard browser revision remain pending owner handoff.

Repository intelligence health passed, indexes stale: DEGRADED with bounded source verification. Scoped evidence review passes provenance, limitations, authorization and ownership checks. Whole implementation review remains BLOCKED and release NOT_READY for actual runner/credential/wiring, full candidate/auth/publication/deploy/rollback gates. No successful release handoff. Memory candidates: None.

Cycle13 correction from deeper live UI inspection: selecting hunpeolabs opens a nested project selector, with All Projects and feedcode-dsa. The earlier first-level observation did not establish absence of project scoping. Coordinator selected feedcode-dsa and7Days in an unsubmitted token draft; screenshot retained. CI must revise the proposed broad-team packet before requesting approval. No credential has been created, and actual issued-token scope remains to be verified after approved creation.

## Review cycle14: scoped UI completion and meaningful correctness gap

Independently verified final Studio checkpoint10source+42evidence hashes,23unit and15browser passes. External independent auditor accepted scoped handoff. Whole-candidate limitations remain explicit: Chromium/Firefox copied discovery/head predates the shared final revision; expiry-render case uses injected response. No actual Google/AppCheck or900publication claim.

CI closed both expired operator admission flags22:00:31Z and verified six consistent aggregate counts0; no hold or paid Sandbox was created. Root Functions noEmit passed at22:04Z; subsequent concurrent test typing edits mean this is timestamped proof, not permanent whole-source certification.

Runtime wiring now exists; owner is fixing rollout/recovery identity and sanitized observability. Meaningful cross-language positive learner programs are incomplete despite catalog metadata coverage. Existing released lanes now own disjoint Python/Java/JS/TS fixture directories, backend owns native/harness. Exact local image failed MEMORY_CGROUP_UNAVAILABLE before learner execution; no relaxation or expected-answer replay is accepted. Full1740 execution remains NOT_RUN.

Credential packet completed exact worker/SAs/roles/WIF/secret boundaries. Deeper UI inspection corrected the earlier broad-team assumption: explicit project selection is available. Human directly changed the presented package lifetime to90days (call_ffe9d4fb58ab408aa7a9db170641d339); interpreted as approval with duration override and other constraints preserved. Draft shows feedcode-dsa and90Days, expires2027-01-12; token creation and Secret Manager provisioning NOT_RUN pending secure handoff. Source/readback must reject broader issued scope.

Scoped evidence and approval recording reviewed. Overall final review BLOCKED and production NOT_READY until actual containment/provider qualification, complete correctness, candidate tests, authentic public flows, publication, deployment/readback and rollback gates pass. No successful release handoff; memory candidates None.

## Review cycle15: finite credential creation and static correctness fixtures

Direct user approval with90day override was applied once to the exact feedcode-dsa project. Authenticated created row plus exact-project and Sandbox-list APIs confirm usable project credential. User-token metadata endpoint404 leaves actual UTC expiry unknown. CI accepted conservative operational cutoff2027-01-11T00:00:00Z, explicitly distinct from the displayed January12,2027 expiry. This reduces use duration and does not expand scope. No broader token, automatic renewal or duplicated creation.

CI exact Secret Manager version1 seed/readback records payload equality and CRC32C without exposed payload. Root inspected sanitized receipt; root did not independently access the secret payload. IAM source six local tests pass under root execution, actual roles/grants remain separately pending. Token is not sufficient to open public execution.

Root verified all851 sealed JS/TS files and420Java source hashes. Compilation/static checks are preparation only; actual runner correctness is NOT_RUN. Python remains active. Native registry authenticated UI shows no image rows; partial blob state UNKNOWN and no blind retry. Four released retired-provider operator scripts were removed after verified byte-identical private archival; financial historical evidence preserved.

Scope/authorization, secret handling, unknown-outcome retry controls, expiry distinction and evidence boundaries reviewed. Overall implementation review remains BLOCKED and production NOT_READY: real containment/provider qualification, full correctness, final candidate, actual public auth/publication/deployment/readback/rollback still incomplete. No successful release handoff. Memory candidates None.

Cycle15 follow-up: CI live readback verifies two service accounts and three exact custom role definitions created. Permission bindings remain pending. Google permission order variation was reconciled against exact sets and own durable intent; no duplicate resource. Root current11testsPASS with source hashes stable across execution, recorded in credential-iam-root-checks.json. Earlier six/nine-test checks are historical snapshots. Whole release status unchanged.

## Review cycle16: first real provider attempt and historical cleanup

Direct original credential question and90day answer resolved the initial automatic approval-review rejection for exact IAM bindings; no broader action was used. CI readback verifies four exact policy targets, preserving existing members/conditions/audit through etag CAS. Cloud Run invoker remains deferred until deployed-service identity is known. Root local bindings check passed five tests on a stable snapshot; CI later corrected service-account get-policy HTTP method and reports six checks, so root five-test snapshot is not current-source proof.

R3 actually created one JSON VM with exact digest, sin1,1CPU/2048MB,60s timeout, deny-all/nonpersistent. Provider omitted the registry prefix in image metadata; strict association rejected it before START. VM stopped after60073ms. This proves creation/lifecycle metadata only, not supervisor/cgroup/learner correctness. Both operator admission flags were closed23:07Z;100000microUSD consumed hold and capacity remain retained, no settlement/refund. Backend owns narrowly scoped canonical-prefix, pre-side-effect evidence-directory and proof-bound capacity recovery fixes with fresh seal/review before another attempt.

Authenticated usage CSV now shows0.0238404162USD storage and1862bytes free Sandbox data transfer; no compute line yet. Provider UI warns up to1hour delay, so no finalcost or headroom claim. New CSV/screenshot/readback saved; no reserve mutation.

Backend released two historical QA files and CI released three historical financial/review files. Root verified byte-identical external archives, replaced QA/review bodies with supersession pointers, and preserved every financial amount/status/sourcehash while replacing old-provider URL with archive reference. No signed manifest, credential, ledger, hold or cloud deletion. Bounded provider scans returned zero relevant paths; ignored logs and finalcandidate closure remain outside that scan's claim.

Fresh CodeGraph then CocoIndex queries located current credential/worker paths. Indexwide completeness remains DEGRADED. Requirement,authorization,financial/data integrity,retry/recovery and evidence-boundary review complete for this coordinator increment. Whole implementation BLOCKED/NOT_READY pending real containment/fullcorrectness/nativeimage/finalcandidate/auth/publication/deploy/readback/rollback. Memory candidates None.

Cycle16 follow-up: Python all420 programs completed; root verified420source hashes against manifest, no drift. Allfour JSONlanguage fixtures now authored; actualimagecorrectness remains unproven. Backend critical R3fix seal e42aae2054d689fc4b3043f200ddd57bb76a15013ca5c96153825026343df44d contains53files. Root checked allhashes before/after focused identity and capturedSDKregression16/16PASS with actual pinnedSDK3.8 candidate and noskips. Initial unconfigured run3PASS/13SKIP was explicitly superseded. This is local source acceptance only; nextphysicalVM and originalR3slot/financialrecovery stillpending. Existing releasedUIchat now owns bounded read-only VCRauth research, withoutsecrets/API/push or frozenUI changes.

## Coordination review cycle 17

R4 passed CREATE and failed START; provider readback confirms stopped and no command rows. Admission closed, R4 capacity released, R3 capacity unchanged, total $0.20 holds retained. No execution/containment qualification inferred. Diagnostic delta root checks62/62 passed with actual pinned SDK and synthetic HTTP; current54-file seal matched. See r4-diagnostic-root-review.json. Production capacity correction rejected by automatic review before process start; human approval pending in CI chat, no bypass. Full release review remains BLOCKED, production NOT_READY. Existing plan-manifest is an earlier coordinator snapshot, not a current release candidate. Token90/Secret Manager fulfilled; no duplicate credential.

## Coordination review cycle18

R6 START400 persists without cause; no additional opaque paid retry. Actual provider STOP and closed authority/capacity readbacks verified from CI artifacts. R3 capacity recovery now human-approved and completed, superseding prior pending blocker. Four financial holds total$0.40 remain, not final cost. Root reviewed current54-file diagnostic seal and independently ran88 tests, allpassed. Native VCR auth research is complete, live rights/digest stillunverified. Specific support draft prepared and human sending permission requested; notsent. Full release review BLOCKED/NOT_READY; goalACTIVE. No source/credentials/provider mutation byroot.

## Coordination review cycle19

Approved support packet sent; screenshot/DOM/receipt captured. Support AI declined private beta/Pro case and explicitly did not inspect the session logs. No cause assertion or paid retry authorized by that advice.12ownerreleased historical artifacts preserved byte-identically0600 externally,7retired filesremoved and5reports superseded; financialaudit hashes unchanged. Scoped archiveverificationPASS; wholeimplementationreviewBLOCKED, productionNOT_READY. Support follow-up identity probe remains plan-only pending concrete review/approval. No source/Git/cloud/financial mutation byroot.
