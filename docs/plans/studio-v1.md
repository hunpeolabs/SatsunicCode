# SatsunicCode Studio — design and implementation plan

Plan ID: `SATSCODE-STUDIO-V1`, revision 1, 2026-10-10 (America/Chicago).
Status: **PROPOSED — implementation approval pending**.
User direction: comprehensive internal Studio, delivered in phases. This authorizes investigation, design and a standalone prototype; it does not approve production implementation or activation.

## 1. Outcome

Give the SatsunicCode team one workspace to author learning material, review community contributions, publish controlled revisions, manage scoped access and understand operational failures. The homepage is an actionable work queue rather than an analytics showcase. Each operation has an actor, an explicit resource, a transition, a durable receipt and a recovery path.

The hardest part is connecting editorial state to the real public application. A database editor alone cannot manage the current source-bundled catalog, lesson JSX and original problems. The plan therefore includes a versioned catalog reader and a staged compatibility migration before Studio publication is considered functional.

Deliverables in this package:

- This source-backed RFC, business flows, backend contracts, impact plan and acceptance criteria.
- `docs/design/studio-v1.html`: interactive, self-contained design prototype. Synthetic examples; no Firebase, network, storage or production writes.
- `docs/design/studio-v1-review.md`: investigation, product content, validation and review record.

## 2. Repository intelligence and evidence

Baseline: `d72dfb0605416752da8590206e33a932a673e9c0`. Existing dirty evidence images, `.firebase/` and `.ai/scripts/__pycache__/` predate this task and are preserved.

Repository Intelligence Gate: `python3 .ai/scripts/check-repository-intelligence.py --json --refresh-if-stale` returned **READY**, both CodeGraph and CocoIndex current and healthy. CodeGraph queried first for routing, auth, moderation and publishing; CocoIndex queried second for Studio, roles, publication, salary and audit requirements. Critical conclusions verified in current source. Scope is the modules below, not an exhaustive security audit of every repository file.

| Source | Verified fact | Design consequence |
| --- | --- | --- |
| `apps/web/src/App.tsx:83` | Learning/community routes exist; `/admin` renders Pending; no Studio route | Add a distinct lazy `/studio/*` boundary; preserve learner routes |
| `apps/web/src/styles.css:1`, `docs/design-system.md` | Inter/system sans, blue `#163cff`, navy `#111c35`, light surfaces, 44px controls | Reuse tokens, account/language/theme primitives; compact administrative layout |
| `packages/domain/src/dsa-catalog.ts:1` | DSA metadata imported from `content/reference/neetcode-catalog.json`; graph is source-defined | Stage versioned reader migration; do not assume Firestore edits change UI |
| `apps/web/src/features/Lesson.tsx:5` | Current lesson is JSX and accepts one slug | Introduce a safe structured lesson renderer, then migrate authored lesson |
| `apps/web/src/features/ReferenceProblem.tsx:64`, `content/original/duplicate-check.ts`, `content/private/duplicate-check-reference.ts` | Reference workspace distinguishes an authored exercise from reference-only entries | Keep content availability separate from execution availability |
| `functions/src/index.ts:19,95,108,134` | Learner backend has non-local readiness guard; run/submit and exported assistant fail unavailable | Studio cannot enable these by relabeling a toggle |
| `functions/src/community.ts:44,164,566` | Server claim `communityModerator`; feature guard; strict mutation schemas, revision checks, request fingerprint receipts, transaction audit; bounded mixed-kind queue | Reuse domain transitions; add scoped queue query and capability APIs |
| `functions/src/community.ts:439` | Moderation can publish/reject/request changes; published company removal explicitly refused | Separate company lifecycle/merge plan; no generic delete action |
| `functions/src/company-logo.ts:152,185` | Logo staged in Storage, Firestore commit, then metadata publication | Cross-service partial success needs reconciliation, not a second decision |
| `packages/domain/src/compensation.ts:20,52,83` | Disjoint cohorts, 10 distinct contributors, rounded snapshots, weekly/changed-member restrictions | Studio approval of a salary does not guarantee a new public statistic |
| `firestore.rules`, `storage.rules`, `database.rules.json` | Server-owned community writes; default-deny private resources; owner drafts/bookmarks; private upload/approved logo separation | Never grant global admin read/write through a catch-all rule |
| `SatsunicCode-Master-Prompt-FINAL.md:741` | Content Studio/Admin explicitly includes authoring, revision review, moderation, role/abuse controls, provider/quota and validated imports | Phase toward the existing product specification rather than invent unrelated modules |
| `scripts/release-gate.mjs:1` | Full-product release exits NOT_READY | This design does not certify production readiness |

Supporting tests inspected/inventoried: `tests/unit/{community,compensation,progress,domain,dsa-reference}.test.ts`, `tests/integration/community.test.ts`, `tests/rules/{access,community,company-logo}.test.ts`, `tests/e2e/{community,progress,workspace}.spec.ts`.

Current source takes precedence over older docs: `docs/architecture.md`, `docs/permissions-matrix.md`, `docs/implementation-status.md` contain historical checkpoints that do not describe every current community feature. Deployment notes are historical evidence only; current billing, live claims, Functions, Rules and API health were **not** read back from providers. Live homepage was inspected read-only for visual identity; this is not authenticated Studio proof.

## 3. Goals and boundaries

Measurable goals:

1. A permitted moderator can find a pending case, inspect its public effect, decide with reason, and see the same durable outcome after retry/reload.
2. An editor can create a draft without altering live learning content; a separately authorized reviewer/publisher can release a validated immutable revision.
3. Every publish, moderation, access or configuration command enforces current server authority and records a traceable receipt.
4. Private tests, reference solutions, anonymous ownership and raw salaries never appear in public responses, bundles, search or exports.
5. Overview differentiates zero, unavailable, suppressed, partial and stale data. No metric or readiness badge is derived from a decorative mock number.
6. Existing bookmarks, code drafts, progress, problem links and enrolled versions survive the catalog migration.

Initial users: platform owner, content editor, content reviewer/publisher, community moderator, salary reviewer, support reader, operations viewer, auditor. These are proposed capabilities, not currently implemented roles. Owner chooses actual staff assignments before any grant.

Boundaries: interview recruitment/tenant administration, billing/subscriptions, marketing CRM, automatic hiring decisions and general database browsing are outside this Studio v1 delivery. Org/interview tools remain future domains from the master specification with separate approval and privacy design. No AI-generated publication, code execution, provider spend, production migration or automatic role grant is included in this design task.

## 4. Function architecture and phase sequence

| Area | Professional functions | Authority / state | Phase |
| --- | --- | --- | --- |
| Overview | My assigned work, unassigned queue, publication blockers, recent acknowledged actions, data freshness | Scoped summaries, not raw collection reads | 1 |
| Access foundation | Session restoration, server capabilities, environment banner, revocation, redacted denial, audit correlation | Bootstrap through trusted operator; deny by default | 1 |
| Community review | Company/review/salary/report tabs, filters, sort/age, detail with public preview, revision conflict, reasons, appeals, assignment | Existing `changeCommunity` semantics initially preserved | 1 |
| Companies | Source/provenance, logo preview/rights, duplicates, profile completeness, proposed edits | Existing suggestion publication first; profile versioning later | 1 / 3 |
| Learning catalog | Tracks, skills, graph nodes/edges, lesson/challenge revisions, VI/EN coverage, ownership | Draft → review → approval → publish → archive | 2 |
| Challenge workbench | Statement, examples, starter code, constraints, hints, private solution/test references, rubric, revision diff | Hidden-test permission distinct; execution validation gated | 2 |
| Publishing | Dependency checks, locale coverage, safe learner preview, reviewer assignment, release manifest, version restore | Optimistic revision + immutable approved hashes | 2 |
| Imports/assets | Schema/mime/size validation, dry-run, duplicates, per-row errors, resumable bounded apply | Server domain service; no arbitrary JSON write | 3 |
| People/support | Narrow account lookup and support case context, scoped suspension/expiry/reason, appeal | No learner code/private history by default | 3 |
| Audit | Actor/action/resource/time/outcome search, before/after hashes, scoped redacted export | Auditor capability; private identity mappings excluded | 1 basic / 3 search |
| Operations | Actual callable health, activation gates, job/backlog states, error groups, reconciliations, provider/quota/config revision | Read-only first; high-risk changes separately approved | 1 status / 4 controls |
| Governance | Grant proposals/approval, expiry, last-owner protection, retention configuration | No self-escalation; independent approval | 3 |

Phase 1 is the smallest useful slice: secure shell + useful moderation + truthful overview/audit/status. Phase 2 makes Studio a real learning CMS. Phase 3 adds scale/governance. Phase 4 adds provider operations only after providers and budgets are independently approved. Each phase must pass its own acceptance tests; UI exposure does not imply backend activation.

## 5. Information architecture and visual direction

Canonical route: `/studio`. Proposed routes:

```text
/studio                         assigned work and blockers
/studio/content                 tracks / lessons / challenges / translations
/studio/content/:id             draft editor, validation, preview, history
/studio/publications            approved revisions and release manifests
/studio/community               queue by kind and status
/studio/community/:kind/:id     case workspace
/studio/companies               published directory and change proposals
/studio/people                  support / suspension cases (phase 3)
/studio/operations              capability and job health
/studio/audit                   authorized activity
/studio/access                  grant proposals and expiry (phase 3)
```

Keep `/community/moderation` as a compatibility entry until phase 1 acceptance; redirect only after role parity and deep-link tests. `/admin` can become a compatibility redirect after approval. Public header gets a small Studio entry only when server capability admits entry. Hiding the entry never substitutes for endpoint authorization.

Desktop: full-height Studio shell with 216–232px left navigation, 64px top bar, breadcrumb, environment/role indicator, useful search and account. Primary table occupies available width; detailed work uses a two-column page with a persistent action summary. Large editing uses a full page rather than a narrow modal. No learner marketing footer or Ask composer inside Studio. Existing learner shell remains unchanged.

Typography: existing Inter/system stack; 24–28px page titles, 14–16px body, 12–13px supporting metadata. Monospace for version IDs, code and request references. Light default, existing dark tokens planned; no new brand palette. Thin borders, modest 8–12px corners, blue for one primary action. Status always has text; no red/green-only distinctions. Inspiration uses the local Replicate reference only for clean developer-readable content and restrained elevation; Satsunic tokens and 44px controls override its branding/pill/marketing rules.

Design dials: layout variance 3/10 (stable administrative patterns), information density 7/10 (task lists and revision context), motion intensity 1/10 (no decorative motion; preserve focus). The design read is a quiet blue-and-navy workbench that puts the next decision and its consequence within reach. The standalone prototype intentionally compresses the interaction model; its inline styles/scripts and preview-server CSP are not a production integration pattern.

At ≥1280px: sidebar + table + contextual detail. At 768–1279px: collapsible navigation; detail is its own page. At 390px: single-column list cards, detail back link, wrapping toolbar, sticky non-obscuring action area. Table columns become labeled rows; avoid viewport-level horizontal scrolling. Graph has a list equivalent; keyboard operation must never require dragging. Hidden tests and bulk actions are not compressed into icon-only controls.

Search phase 1 filters the current authorized server query; no claim of global full-text search. Saved views remember only safe filter settings. URL never carries contributor identity, raw salary or private text. An environment switch is not an automatic change to a live backend; production requires a separate authorized session and explicit context.

## 6. Business and UI flows

### 6.1 Entry, permission and revocation

```mermaid
flowchart TD
  A[Open Studio] --> B[Restore Google/Firebase session]
  B --> C{Authenticated non-anonymous user?}
  C -- No --> D[Sign in with existing account flow]
  C -- Yes --> E[Get current scoped server capabilities]
  E --> F{Active grant and environment admitted?}
  F -- No --> G[Access unavailable; reveal no resource details]
  F -- Yes --> H[Render permitted navigation and scoped summaries]
  H --> I[Command rechecks authoritative grant]
  I --> J{Grant still active?}
  J -- No --> K[Stop command; clear sensitive views]
  J -- Yes --> L[Domain validation and transaction]
```

No new email/password or anonymous login is introduced. Custom claims are a coarse entry hint; current private grant state governs sensitive commands. Revocation during editing stops writes and clears protected payloads; content recovery must not retain hidden tests or salaries in browser storage. Trusted operator bootstraps the first owner; Studio cannot self-create one. Existing `communityModerator` stays supported during a reviewed grant migration with explicit cutover and regression tests, not a blanket privileged alias.

### 6.2 Author → reviewer → publisher → learner

```mermaid
flowchart LR
  D[Draft rN] --> V[Validate exact draft hash]
  V --> R[Submit for review]
  R --> C[Changes requested]
  C --> D
  R --> A[Approved hash + dependencies]
  A --> P[Publisher commits immutable version + manifest]
  P --> L[Public reader resolves current published manifest]
  P --> H[History and audit]
  P --> X[Archive prevents new discovery]
  H --> U[Restore by a new reviewed publication]
```

1. Editor selects type, stable ID/slug, owner, VI/EN fields and source rights. Starter choices never imply executable runtime availability.
2. Save draft sends `expectedRevision`; “Saved” appears only after acknowledgement. Phase 2 uses explicit Save initially, avoiding an unreviewed autosave concurrency model.
3. Validation checks schema, sanitization, source rights, required translations, graph cycles/orphans/unknown references, examples, declared language starter coverage and dependency versions. Render preview using the same safe renderer as the learner UI.
4. Submit freezes a revision for review. Reviewer sees semantic and locale diffs plus validation report. A new edit invalidates approval and returns to draft. Author cannot approve own release; team staffing exceptions require a separate policy decision.
5. Publisher sees scope and affected consumers. Publish verifies current grant, expected revision, approved content hash, exact dependencies and current manifest revision in one Firestore transaction. Public projection contains only allowlisted content.
6. If a trusted isolated runner is absent, judge-test status is “Not validated”; author may publish eligible read-only material with explicit readiness, but cannot declare an executable/graded challenge ready. Preserve `REFERENCE_ONLY`, authored preview, content-approved and execution-ready as separate axes.
7. Existing enrollments/submissions pin version IDs. New publication does not rewrite old progress or grant mastery. Archive removes new discovery; existing pinned reads follow approved retention/access policy.
8. Restore creates a new reviewed manifest referencing a prior known version. It never rewrites historical evidence or silently restores removed unsafe content.

### 6.3 Community moderation

1. Moderator chooses one kind, status and supported filters. Queue supplies total/freshness only when a defined server summary exists. Current ID ordering is not an age/SLA order; timestamps and indexes must be added before claiming oldest-first.
2. Open detail: company context, submission revision, policy checklist and public preview. Reviewer sees content needed for the decision, not owner mapping by default. Raw salary access requires a separate salary capability.
3. Decisions: approve publication, reject, request changes. Mandatory 5–500 character reason matches current schema. Distinguish internal notes from contributor-visible reason; current `reason` is returned to contributors, so never put private notes there.
4. Salary detail shows original unit/period and normalized annual base. Do not automatically reject outliers. Approved rows remain private; only eligible snapshots are public.
5. A report has different verbs: uphold report/remove public review, dismiss report, request clarification. Current `PUBLISHED` on a report means uphold and remove the review; Studio must translate by kind, never show “Publish report.”
6. Confirm exact item/revision/consequence; submit one request ID. Disable duplicate clicks; request timeout shows unknown outcome and a receipt lookup. Same ID + same payload replays; same ID + different payload fails.
7. Concurrent reviewer or contributor edit causes conflict. Reload authoritative content; require a fresh human decision and new request ID. Never silently resubmit a decision against a new revision.
8. Published company deletion is blocked. A later lifecycle action needs dependency inventory, redirect/merge mapping and impact approval; it is not a moderation shortcut.
9. Appeals reuse the existing review-specific appeal semantics first. Additional appeal types are a separately specified extension, not inferred from shared status names.

### 6.4 Salary publication

`private salary → permitted review → domain approval → fixed disjoint cohort → privacy eligibility → rounded public snapshot`.

Retain the existing minimum 10 distinct contributors, separate country/company/role/level/employment/currency/gross-net/year cohorts, 12/13 monthly or one annual pay period, actual-vs-target bonus and vested annual equity distinctions. Sign-on is first-year only. No FX or arbitrary overlapping cohorts. Snapshot update restrictions (`safeSnapshot`) remain authoritative; withdraw/edit may suppress a public snapshot immediately. The UI explains “Approved; public statistics unchanged” when privacy gates prevent publication. A new Studio metric/export must not undo these protections by exposing exact small counts or reconstructable filters.

### 6.5 Import, support and operations

Import: choose schema/type → parse bounded file → validate/provenance → dry-run report with duplicates/rejected rows → approve fixed input hash → bounded idempotent batches → resumable result. Expired dry run or changed references require revalidation. No direct writes to public projections; no source statements copied from reference metadata without rights.

Support: case-bound minimal account context → scope/duration/reason → independent approval for high-impact suspension/access changes → server enforcement → audit and appeal. No “login as user”, generic code/history browser or review-to-learner identity join. Suspension does not erase evidence or submissions. Privacy deletion remains a separate reviewed workflow.

Operations: capability summary contains observed status, source, checkedAt, environment and stale threshold. State set: unavailable / disabled / configured / verified / degraded / unknown. Configuration presence is not health. Provider settings have draft/validate/approve/apply/reconcile; budget and secret material never appear in a text editor. Terminal job outcomes are monotonic; `UNKNOWN` blocks blind retry of external execution. A button cannot override runner isolation, assessment, quota or billing gates.

## 7. Backend architecture and harness

Use a modular extension of the current React/Vite + Firebase Functions/Firestore system. Reuse shared Zod/domain code. Avoid a second backend, generic admin framework or schema-free CMS that bypasses invariants. No new dependency is required for phase 1 shell/forms/tables.

```mermaid
flowchart TB
  UI[Studio route and role-aware UI] --> Q[Studio query callables]
  UI --> C[Typed command callables]
  Q --> G[Auth / App Check / environment / active scoped grant]
  C --> G
  G --> V[Strict schema / resource scope / rate limit]
  V --> T[Domain transition + revision + idempotency transaction]
  T --> P[Private canonical state]
  T --> R[Public allowlisted projection / manifest]
  T --> A[Private receipt and audit event]
  T --> O[Outbox only when external side effects needed]
  O --> W[Bounded leased worker]
  W --> E[Approved provider / Storage]
  W --> Z[Observed outcome and reconciliation]
  L[Learner versioned readers] --> R
```

Harness rules:

- Command envelope: `requestId`, exact `action`, `resourceId`, `expectedRevision`, typed payload, applicable validation/approval hashes. Actor/env/scope come from trusted server context; reject caller-supplied authority fields.
- Order: authenticate → check active grant and resource scope → strict validate → find receipt/fingerprint → read revision/dependencies → allowed transition → transaction writes/audit/receipt → return acknowledged outcome.
- Recheck grants inside the same Firestore transaction as sensitive domain writes so concurrent revocation conflicts and retries against the current grant. Firebase user disabling/claim changes also need the approved token/session policy; claim propagation alone does not provide immediate revocation.
- Fingerprint is deterministic over canonical validated payload; receipt namespace includes actor and action. Persist request metadata on server. Browser keeps only minimal non-sensitive retry identity in memory, never command text, salaries or hidden tests in localStorage. After reload, a scoped command-status query reconciles recent pending commands.
- No external API, Storage mutation, email or queue enqueue inside a retryable Firestore transaction callback. Use transactional outbox when needed; workers have lease/attempt bounds and idempotent provider keys. At-least-once execution is expected. Unknown outcomes require reconciliation.
- Firestore public projection/pointer updates can be atomic with canonical state where bounded. Cross-service logo metadata is not atomic; record staged/committed/visible/reconcile states and retry the same publication, not a second moderation decision.
- Durable event: actor, action, resource kind/ID, prior/new revision and hashes, reason visibility, outcome, request/correlation ID, server timestamps and schemaVersion. Store no raw code, salary, token or personal data in operational logs. Audit is append-only to clients, not claimed tamper-proof against project admins.
- Bulk operations reuse the same per-resource domain command; progress distinguishes succeeded/failed/unknown/pending. Failures never make the whole batch appear green.

The current salary recomputation bounds eligible rows at 250; larger cohorts suppress publication and need a separate reviewed aggregation job before scale-up. Preserve this fail-closed limit rather than silently truncating the cohort.

Current `communityAudit` is a minimal actor/action/item/time record, not yet a complete decision log. Extend records prospectively, retain legacy rows with “legacy detail unavailable”; do not fabricate old reason/revision history.

## 8. Data and queries (proposed paths)

Paths below are design proposals, not existing collections or migrations.

| Resource | Query / content | Read/write boundary |
| --- | --- | --- |
| `studioGrants/{uid}` | status, capability map/scopes, expiry, revision | Server grants service only; self capability DTO is allowlisted |
| `studioGrantProposals/{id}` | requested grant, independent approval, effect status | Access administrator; no self-approval; last owner protected transactionally |
| `studioContent/{id}` | kind, slug, active draft/revision, owner/team, search-safe metadata | Authorized content roles via callable |
| `studioContent/{id}/revisions/{version}` | immutable approved/published structured content, source rights, locales | Content-scoped read; immutable after review freeze |
| `studioValidations/{id}` | draft/dependency hashes, validator version, checks, expiry | Exact-hash bound; no broad public access |
| `studioPublications/{id}` | manifest hash, dependencies, prior pointer, approvals, phase/outcome | Publisher/auditor scoped |
| `publicCatalogVersions/{version}` | allowlisted learning content in bounded separate docs | Published-only public read; server write |
| `publicCatalogManifests/{track}` | current immutable version pointer/revision | Published-only read; transaction CAS |
| `privateChallengeTests/{version}`, `referenceSolutions/{version}` | evaluation secrets, size/hash, approved policy | Evaluation service + specifically permitted content reviewers; never learner DTO |
| Existing community collections | canonical submissions, public reviews, stats and reports | Existing rules preserved; new queue DTO masks identity |
| `studioCases/{id}` | kind/resource reference, assignment, internal note ACL, due/changed dates | Domain-specific roles; anonymous mapping separate |
| `studioRequests/{actorNamespace}/receipts/{requestId}` | fingerprint, result, revision, pending phase | Own permitted operation/status; redacted server read |
| `studioAudit/{eventId}` | append-only redacted event, visibility scope | Scoped audit callable only |
| `studioOutbox/{id}`, `studioJobs/{id}` | payload reference, lease, attempt, next run, observed outcome | Server worker + narrow operator DTO |
| `studioCapabilitySnapshots/{name}` | source, environment, observation, timestamp, stale threshold | Ops summary only; no credentials |

All durable records have server `createdBy/createdDate/changedBy/changedDate/schemaVersion`, immutable creation and meaningful revision. Anonymous public projections use system publisher identity, never the contributor UID. Exclude rich text/code/notes/raw salary from indexes where no query needs them. Large hidden-test assets go into private Storage with hash/size/type metadata and scoped mediated access, not one growing document.

Queries are typed and bounded (default 30, maximum 50); no unlimited exports. Community query uses one kind and `(status, changedDate, __name__)` cursor or an explicitly approved chronological field. Define changed/created semantics before labeling “waiting time”. Cursor is opaque, versioned and bound to kind, filters, sort and permission scope. Selected sorting has a stable ID tie-breaker. No private cross-kind merge cursor needed for v1. Detail fetches one authorized resource; no N+1 directory reads for every table row.

Proposed indexes: content `(kind, workflowState, changedDate, __name__)`; cases `(kind, status, changedDate, __name__)` and `(assigneeUid, status, changedDate, __name__)`; audit `(visibilityScope, action, createdDate, __name__)`. Final index combinations follow approved query contracts, not arbitrary client filter combinations. Overview summaries are bounded materialized read models with source/freshness, not full scans on every page render.

Retention: draft cleanup, command receipts, audit, moderation evidence and upload staging each need separate owner-approved duration and deletion/legal-hold rules. No TTL applies to unknown-outcome receipts or active reconciliation. No retention value is invented here; production activation requires decisions.

## 9. APIs and compatibility

| Callable | Request | Result / constraints | Phase |
| --- | --- | --- | --- |
| `getStudioCapabilities` | empty strict object | actor-specific capability/scopes, grant revision, observed activation status | 1 |
| `getStudioOverview` | permitted period/filter | scoped totals or unavailable/partial, generatedAt/coverage | 1 |
| `listStudioCases` | kind, status, supported sort, cursor, pageSize | masked rows + bound next cursor; server allowlist | 1 |
| `getStudioCase` | kind/id | permitted detail, revision, effect preview; private salary capability | 1 |
| Existing `changeCommunity` | existing typed moderation command | existing semantics and response; additional scope checks after reviewed migration | 1 |
| `getStudioCommandStatus` | requestId/action | authorized receipt outcome / pending / unknown / not-found | 1 |
| `listStudioAudit` | allowed actor/action/resource/time cursor | redacted events; no arbitrary owner lookup | 1 basic / 3 |
| `saveStudioContentDraft` | id/type, expectedRevision, structured payload | new revision/hash; strict limits | 2 |
| `validateStudioContent` | id/revision | hash-bound report; evaluation unavailable remains explicit | 2 |
| `reviewStudioContent` | exact revision/hash, decision, reason | approval/rejection; no author self-approval | 2 |
| `publishStudioContent` | approved hash, dependencies, expectedManifestRevision | immutable version/manifest receipt | 2 |
| `restoreStudioPublication` | targetVersion, current revision, approved reason | new publication; same validation/privacy gates | 2 |
| `previewStudioImport`, `applyStudioImport` | safe file reference/schema, dryRunHash | bounded per-row outcomes/resume token | 3 |
| `proposeStudioGrant`, `approveStudioGrant` | explicit scope/expiry/revision | proposal and independently authorized effect | 3 |
| `getStudioOperations` | scoped environment/capability | actual observed status and freshness | 1 read / 4 control |

Error contract: `unauthenticated`, `permission-denied` (generic, no private existence), `invalid-argument` with safe field issues, `aborted` for revision conflict, `failed-precondition` for stale validation/ineligible transition, `resource-exhausted` for bounds/quota, `unavailable` for backend/feature absence. Client timeout is not proof of server failure. Do not expose internal exceptions or provider payloads.

Existing callable schemas stay compatible. Add versioned Studio contracts rather than accept arbitrary filters or fields in learner endpoints. Retain existing contribution owner flows and reasons. Do not change salary cohort keys or IDs as a cosmetic UI task.

Official constraints checked on 2026-10-10: [Firebase custom claims](https://firebase.google.com/docs/auth/admin/custom-claims) describes trusted-server claim management and token propagation; [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions) documents transaction retries; [callable Functions](https://firebase.google.com/docs/functions/callable) explains auth/App Check transport. These support the design constraints, not production verification.

## 10. Role and privacy model

| Capability | Editor | Reviewer/publisher | Community moderator | Salary reviewer | Support | Ops | Access admin | Auditor |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draft scoped content | Yes | Read/review | — | — | — | — | — | Read metadata |
| Publish reviewed content | — | Assigned publish capability | — | — | — | — | — | Read events |
| Hidden tests/solutions | Separate explicit grant | Separate explicit grant | — | — | — | Service status only | — | Hash metadata only |
| Moderate company/review/report | — | — | Scope-bound | — | — | — | — | Redacted audit |
| Read/review raw salary | — | — | — | Scope-bound | — | — | — | Redacted audit |
| Anonymous ownership mapping | — | — | — | — | — | — | — | — |
| Support context | — | — | — | — | Case-bound | — | — | Redacted audit |
| Provider status/config | — | — | — | — | — | Read / separately approved apply | — | Redacted audit |
| Propose/approve grants | — | — | — | — | — | — | Independent approval, no self grant | Read events |

Platform ownership is governance authority, not an automatic permission to inspect every private domain. A narrowly controlled privacy-investigation capability, if needed, requires a separate purpose/assignment/access-log design. Company users must never infer reviewer identity or access anonymous mapping. Review/salary contributions are never joined to learner evidence or recruiter analytics.

Required protections: server RBAC + resource scope, App Check outside emulators, bounded inputs, rate limit per actor/action, strict rich text AST with allowlisted links/protocols, no raw HTML rendering, private Storage access, sanitized exports (including spreadsheet formula injection), denied raw Firestore collections. Access/config changes need recent verified authentication under the approved identity policy; do not assume MFA is already configured. Deny export of private identities/raw salaries by default. Secrets remain server-managed and are never entered in Studio.

## 11. Performance, reliability and observability

Proposed targets (not measured): warm list/detail p95 ≤1s for 30-row pages; ordinary command p95 ≤2s excluding external work; visible pending feedback within 100ms; local table filter under 100ms. Budget/regional topology and cold starts may change targets. Benchmark with realistic row sizes, concurrent moderators and a populated emulator before acceptance. Current Functions region is `us-central1`; historical Firestore notes name Singapore, so measure cross-region latency and cost before any regional change. Region migration is not included in v1.

Lazy-load Studio, editor and graph; no Monaco/editor assets on public homepage. Query/cache keys include UID, grant revision, environment and scope; clear on sign-out/revocation. No persistent private browser cache. Cancel obsolete requests and ignore responses from prior identity or route. Pagination over realtime subscriptions by default; bounded refresh avoids read storms. Large recomputation/imports need controlled jobs, not giant transactions.

Metrics: auth/denial rate by capability (no PII), command latency/error/conflict/replay, queue age by allowed cohort, validation failure count, publication/reconciliation lag, orphan stage count, worker attempts/unknown outcomes, projection parity, stale health snapshots. Log correlation IDs and safe resource class, no raw contributor content. Alerts need owner/threshold/runbook before activation; do not add a green dashboard without data collection. Audit search is private, not product analytics.

Requirement contract: audience/concurrency/average RPS/peak burst, availability SLO, durability target and RTO/RPO are `TODO(owner)` until staff size, working hours and recovery expectations are known. Warm latency targets above are proposals, not capacity evidence. Performance acceptance must record sample size, p95, cold/warm distinction, payload sizes and error rate. No replica count or achieved throughput is inferred from `maxInstances: 2`.

Capacity/cost model for review: daily reads ≈ staff × sessions × pages × pageSize + detail reads + grant checks; writes ≈ commands × (canonical + receipt + audit + projection writes) + bounded job attempts. Storage growth depends on revision count, hidden-test assets and retention. Cost drivers include Functions requests/CPU/memory, Firestore reads/writes/storage/indexes, Storage operations/egress, cross-region transfer, observability, backups and later AI/runner usage. Provider SKU/prices, region-specific quote, monthly budget and billed cost remain **Unavailable**; do not interpret this as zero. Add measured inputs before choosing queues, replicas or paid infrastructure.

Phase exit triggers: phase 1 exits after ST-01–08 and relevant ST-12/ST-15 pass on a frozen candidate; phase 2 starts with approved content model and completes only after migrated reader/server parity and ST-09–11; phase 3 begins when manual batch/access/support work has a named owner and policy; phase 4 begins only with approved provider isolation, spend, quotas, retention and operational response. No phase is triggered merely because its menu exists.

## 12. Alternatives and decisions

| Option | Benefit | Cost / decision |
| --- | --- | --- |
| Expand existing moderation page only | Fastest local change | Cannot manage learning content, access or release; chosen only as phase 1 domain reuse |
| Generic third-party CMS/admin | Faster field forms | Splits authority, risks hidden-test/identity exposure and bypassed transitions; defer |
| Separate Studio frontend/backend now | Strong independent release boundary | Duplicates auth/tooling and adds operational burden; defer until staff/scale justify |
| Modular `/studio` in current app + typed server modules | Reuses current identity/domain/contracts, smallest operational footprint | Requires careful shell isolation and versioned reader migration; recommended |

## 13. File/function impact and implementation order

All entries below require approval before edits. Names marked NEW are proposed.

| Phase | Files / symbols | Planned change and verification |
| --- | --- | --- |
| 1 | `apps/web/src/App.tsx` Shell; `components/SiteChrome.tsx`; NEW `features/studio/StudioShell.tsx`, `StudioAccessGate.tsx` | Lazy route, Studio shell boundary, permitted entry, compatibility route tests; preserve all learner chrome/assistant behavior |
| 1 | `session.tsx` SessionProvider; NEW `features/studio/api.ts`, `useStudioCapabilities.ts` | Reuse session restoration; cancel stale identity requests; clear protected state; direct-call denial tests |
| 1 | NEW `packages/contracts/src/studio.ts`; `packages/contracts/src/index.ts` exports | Typed capability/query/receipt DTOs with strict bounds; export parity |
| 1 | NEW `functions/src/studio-access.ts`, `studio-queries.ts`; `functions/src/index.ts` exports | Authoritative scoped grant checks, redacted capability/status/list/detail/audit callables |
| 1 | `functions/src/community.ts` actor/runCommunity/list integration; `packages/contracts/src/community.ts` only where compatible | Preserve mutation transitions and fingerprints; add scoped admission and richer audit without silently granting salary access |
| 1 | NEW `features/studio/CommunityQueue.tsx`, `CaseDetail.tsx`, `Overview.tsx`, `Operations.tsx`, `studio.css` | Useful list/detail, case-specific verbs, reason visibility, conflict and unavailable UI |
| 1 | `firestore.indexes.json`, `firestore.rules`, `storage.rules` | Minimum query indexes; explicit new server-only resources; update private-logo authorization only if capability migration requires it; rules tests |
| 2 | NEW `packages/domain/src/studio-content.ts`, `packages/contracts/src/studio-content.ts`; NEW `functions/src/studio-content.ts`, `studio-publication.ts` | Graph/schema checks, immutable approval hashes, versioned publication/CAS, receipt/audit |
| 2 | NEW `apps/web/src/catalog/reader.ts`, `features/studio/ContentList.tsx`, `ContentEditor.tsx`, `PublicationReview.tsx`, safe shared structured renderer | Published manifest reader; same sanitized preview/public render; no code execution in frontend |
| 2 | `features/{DsaRoadmap,Roadmap,Practice,ReferenceProblem,Lesson}.tsx`; `packages/domain/src/{catalog,dsa-catalog,progress}.ts`; `functions/src/{index,progress}.ts`; `packages/contracts/src/progress.ts` | Replace source-only reads in stages; version-pin lesson/challenge/graph consumers. Current static learning allowlists require an explicit compatibility strategy; keep legacy IDs before migrating new versions |
| 2 | `content/original/*`, `content/reference/*`, `content/private/*`; `scripts/seed.mjs`; NEW migration/dry-run script | Create provenance-preserving snapshots; private content stays server-side; verify import counts/hashes and old links; never overwrite generated files manually |
| 3 | NEW Studio import/assets/support/access/audit modules and bounded job services | Separate approval for retention, suspension, company merge, grant workflow and exports |
| 4 | `functions/src/gemini-provider.ts`, `packages/domain/src/execution.ts`, NEW ops adapters | Provider activation is a separate approved project with isolated runner/quota/assessment/unknown-outcome evidence |
| all | `tests/unit`, `tests/integration`, `tests/rules`, `tests/e2e`; docs API/data/access/runbooks | Evidence must correspond to the exact approved phase and candidate |

Migration sequencing: shadow import legacy catalog → compare versions/IDs/provenance → published reader behind approved feature config in staging → parity test old links/bookmarks/drafts/progress → enable per track → retain rollback manifest and immutable old versions. Current draft rules explicitly allow two challenge revisions; extending version admission needs reviewed rules/server compatibility, not a permissive regex. Do not mark phase 2 complete until both current public consumers and static server allowlists resolve the approved version model.

## 14. Acceptance and adverse-case tests

| ID / phase | Executable acceptance after approval |
| --- | --- |
| ST-01 / 1 | Guest/anonymous/expired/revoked grant and wrong capability cannot enter/read/command via UI, SDK or callable; direct URL reveals no protected payload |
| ST-02 / 1 | Moderator can decide permitted company/review/report; salary is denied without salary scope; default moderator migration cannot broaden grants |
| ST-03 / 1 | Two moderators act on revision N: one acknowledged transition, one conflict; reason and counts reflect winner only |
| ST-04 / 1 | Same request ID/payload replays once; changed payload denied; lost response/reload reconciles server receipt without duplicate outcome |
| ST-05 / 1 | Report uphold removes review and updates stats atomically; dismiss does not; missing/changed review has explicit outcome; contributor reason contains no internal notes |
| ST-06 / 1 | Logo metadata publication failure after Firestore commit shows pending/reconcile and recovers same publication without double audit or public broken state claim |
| ST-07 / 1 | Queue pagination has no duplicate/omitted stable rows under supported sort; changing filters invalidates cursor; concurrent inserts explained by snapshot policy |
| ST-08 / 1 | True empty, filtered empty, permission-denied, backend disabled, timeout, offline, stale and partial have distinct UI; unknown totals never become zero |
| ST-09 / 2 | Cyclic/invalid graph, stale dependencies, malicious HTML/link, missing rights/translation and oversized payload rejected before review/publish |
| ST-10 / 2 | Author cannot self-approve; edit after review invalidates hash; two publisher pointers conflict; hidden tests absent from client bundle/public DTO/Firestore/API/export |
| ST-11 / 2 | Old enrollments, bookmarks, challenge drafts, progress and links work after publish/archive/rollback; reading/self-report never grants verified evidence |
| ST-12 / 1–2 | Salary thresholds 9/10 distinct people, duplicate owner, 12/13 vs annual, gross/net, currencies, bonus unknown/target/actual, sign-on and weekly differencing behavior remain enforced |
| ST-13 / 3 | Import dry-run mutation/stale hash/traversal/oversize/formula injection rejected; batch retry resumes acknowledged rows, unknown effects reconcile |
| ST-14 / 3 | No self-grant; independent approver; concurrent last-owner removal denied; expiry enforced on command, exports scoped; anonymized contribution cannot join learner profile |
| ST-15 / all | 1440/1280/768/390, VI/EN, dark, 200% text/zoom, long labels, keyboard/Escape/focus return, reduced motion, screen reader names and relevant axe checks pass |
| ST-16 / 4 | Quota exhaustion/cancellation/late callback/replay/stale grant and unknown provider outcome tested before control activation; no fake healthy/execution verdict |

Selected repository profiles: `universal.yaml`, `typescript-javascript.yaml`, `frontend-html-css.yaml`, `web-app.yaml`, `visual-design.yaml`, `product-content.yaml`, `system-design.yaml`, `database.yaml`, `api.yaml`, `concurrency.yaml`, `devops.yaml`. Security/performance/observability are review dimensions, not invented profile filenames. Public SEO/GEO is not a Studio goal; keep private routes out of sitemap and prevent indexing without treating robots/noindex as access control.

## 15. Deployment, rollback and operational handoff

Design work deploys nothing. After phase approval: dedicated staging target and staff fixtures → rules/integration/e2e checks → source/build artifact binding → non-production operator acceptance → separate production activation approval. Confirm provider project, billing budget, API status, App Check, region, scoped staff grants, monitoring and retention before enabling mutations. Existing non-local guards stay until reviewed readiness evidence exists.

Release additive contracts/indexes/rules and backend admission before exposing production Studio entry; keep new writes disabled during compatibility checks. If routing/read-only UI ships before backend readiness, show unavailable state. Never remove guards merely to make a demo work.

Rollback: disable new commands via server feature gate; revert to prior Studio frontend; keep receipts/audit/immutable content. Restore published manifest through reviewed CAS to a known safe prior version. Do not replay moderation to undo it: compensating action needs current revision and reason. Storage outbox reconciliation continues under controlled service access. Rollback drills verify legacy learner reads and no lost acknowledged work. Database destructive rollback is excluded.

## 16. Risks and owner decisions

| Risk | Severity | Mitigation |
| --- | --- | --- |
| Overbroad admin/claim accidentally exposes anonymous data or salaries | Critical | Capability separation, current grants, negative direct API tests |
| Studio writes are disconnected from bundled learning readers | High | Phase 2 reader/server-allowlist migration and parity gate |
| Claim revocation lags token refresh | High | Authoritative grants + transaction check; approved identity disable/session policy |
| Hidden tests/solutions leak through preview or bundle | High | Separate resources, safe preview DTO, bundle/network/rules tests |
| Cross-service commit leaves logo invisible | High | Durable phase/outbox and same-request reconciliation |
| Salary tooling undermines privacy snapshot rules | High | Domain reuse; no arbitrary filters/raw export; privacy regression matrix |
| Old docs suggest readiness inconsistent with source/live state | Medium | Candidate-bound source and provider readback, state/freshness metadata |
| Scope too large for one useful release | Medium | Four independently accepted phases; no all-at-once rewrite |

TODO(owner): choose named staff and scoped capabilities; independent reviewer availability; approved environment and activation/budget; content rights and publication languages; retention/legal-hold/access review policy; ops alert owner; assignment/SLA semantics; suspension/appeal policy. These do not prevent design review, but corresponding features cannot activate until resolved.

Approval requested only after reviewing this concrete package: approve **phase 1** scope and compatibility constraints under `SATSCODE-STUDIO-V1`; phases 2–4 stay proposed unless explicitly approved. This plan is not an implementation approval record. No deployment, billing, role grant or production data action is implied.
