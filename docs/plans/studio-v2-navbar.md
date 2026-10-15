# SatsunicCode Studio V2 — visual overview and complete management design

Status: PROPOSED. Design prototype authorized by the user's request; application implementation approval pending. This delta expands `studio-v1.md` to cover every public navbar destination and authoring for future tracks. It supersedes v1's design exclusion of interview/template administration, without authorizing production interview services.

## Evidence and limitations

Repository intelligence: DEGRADED. CodeGraph health passed but index stale; CocoIndex CLI refresh failed on daemon-log permissions. Bounded CodeGraph/CocoIndex results were checked against current source. No index installation or further refresh needed. Base observed: `d72dfb0605416752da8590206e33a932a673e9c0`; unrelated screenshots and generated directories preserved.

Verified sources: `apps/web/src/App.tsx`, `apps/web/src/components/SiteChrome.tsx`, homepage track catalog in `packages/domain/src/catalog.ts`, community functions and schemas, source master requirements sections 7/13/16/17/21. Actual projects and interview destinations are Pending. Current lessons/catalog remain source bundled. The prototype is not a working CMS integration.

## Product scope / navbar coverage

| Public surface | Studio responsibilities | Release condition |
| --- | --- | --- |
| Homepage / navigation | Featured published revisions, track ordering, localized preview, slot configuration, link validation | Public config reader and reviewed manifest |
| Roadmaps | Tracks, skills, versioned graph nodes/edges, branches, optional nodes, milestones, prerequisites, lessons/practice/resources | Validated graph + versioned public reader |
| Practice / DSA | Statement, input/output, examples, constraints, difficulty, tags, starter code by language, test policy, language/time/memory limits | Content publishing first; runner separately approved |
| Learning articles | Structured content, outcomes, media, source rights, related content, VI/EN revisions | Safe renderer and publication contract |
| Projects & Labs | Starter repo/files, environment instructions, milestones, artifacts/commit submissions, rubric, resubmission/history | Actual learner workflow and scoped review backend |
| Interviews | Private question bank, templates, rounds, role/level/duration/language/tool policy/accommodations, rubric, internal preview | Tenant-scoped services; no public question leakage |
| Company Reviews | Company revisions/logo provenance, review queue, reports, moderation reasons/appeals, public impact | Existing server authorization + claims/capability gates |
| Salary Sharing | Private submissions, normalization, cohort eligibility, fixed privacy-preserving snapshots | Separate restricted permissions; no raw public salary |
| My Progress | Completion policies, versioned enrollment/evidence, support lookup, anomaly investigation | Ownership + scope; no arbitrary mastery edits |
| Account / Settings | Staff access, invite/revoke/expiry, role scope, user support boundaries, audit | Server-authoritative grants; no self-elevation |

Design provides broad functional coverage, not proof that each public module exists. `/org` and `/admin` pending routes do not establish tenant/admin services. Account support must preserve ownership boundaries and never impersonate by merely entering an ID.

## Visual and interaction contract

Primary route: SVG for the small time series; CSS stacked bars with direct numeric labels; semantic HTML process diagrams and roadmap list. No chart dependency added to the application. Single overview instance; fewer than 100 marks. All chart data deterministic and explicitly synthetic. Blue denotes published/focal selection; periwinkle review, gray draft; semantic counts also written in text. Alert states use labeled amber messages. No hover-only values, animation or 3D.

| Visual layer | Analytical job and grain | Encoding / interaction | Fallback and QA |
| --- | --- | --- | --- |
| Publication history | Daily versions, 1–30 Sep 2026 sample series | Line; zero baseline, fixed 0–10 scale; 7/30-day select | Exact expandable table; date/count check |
| Content state composition | Current in-memory records grouped by type/state | Equal-width 100% stacked bars; explicit counts/denominator | Text below each bar; totals reconcile with cards |
| Track coverage | Sample record share by track | Bar divided by total library count; click filters library | Count labels; never called curriculum completion |
| Publication flow | Proposed state transitions and destinations | Five numbered buttons with arrows | Vertical mobile order; keyboard navigation |
| Roadmap example | Linear prerequisites of example DSA graph | Named nodes and arrows | Equivalent editable ordered node list; no auto-layout promise |
| Module operations | Intake → validation → impact → confirmation → reconciliation | Numbered semantic flow | Screen-reader text; no real provider mutations |

Local fresh specialist pass: data-visualization router and d3-data-visualization guidance applied to SVG geometry, labels and responsive fallback. Simple dependency-free SVG chosen over importing D3 for a single static line. Mobile uses full-width chart, shorter time ticks, vertical flow and table fallback. State hash addresses screen only; filters/tab/drafts are session memory, no browser storage. Browser Back/saved views/export are deferred. Data tables can be read/copied; no export feature is advertised.

Real dashboard backend: aggregate server-side, never scan all source documents from the browser. Counters include metric ID, unit, timezone, window, denominator, source revision, computedAt, completeness and capability. Render unknown/stale/partial explicitly; missing data is not zero. Use distinct metrics for publication events versus current published records. Learner completion, retention and revenue require separately defined authoritative data, consent and business definitions before adding charts.

## Domain and business flows

Authoring: choose typed content → create scoped draft → metadata/content/structure/relations → validate → learner or internal preview → submit exact revision → reviewer returns with reason or approves → publisher checks same hash/dependencies → immutable publication snapshot → public reader pointer. Any edit invalidates approval. No self-approval for protected publication scopes. Drafts are separate from public snapshots.

DSA: schema distinguishes public examples/starter and private tests/reference solution. Private evaluator data must never enter public collection or web build. External problem references are metadata until rights are verified; cannot silently publish copied content. Running and submitting remain unavailable until approved isolated runner, resource limits, abuse limits, asynchronous jobs, timeout and idempotent outcome reconciliation exist.

Roadmaps: track IDs independent of language/DSA; schema supports skills, node types, optional branches, prerequisite edge types, capstone and evidence policy. Validate unique IDs, no cycles/dangling links, reachability, dependency publication, translations and completion definitions. Keep enrollment pinned to roadmapVersion; upgrades require explicit migration policy and preserve old evidence. Future tracks reuse content schemas, rather than DSA-only fields.

Projects/labs: draft → publish instructions/rubric → learner enrolls → submits artifact/commit → scoped human/automatic review → feedback → resubmit → immutable evidence. Self-report, human review and automated results are distinct evidence kinds. Environment provisioning, grading and starter repository sync are separate provider capabilities.

Interviews: private bank/template authoring can ship before live sessions. Tenant workspace and candidate assignments are scoped. Session lifecycle DRAFT → SCHEDULED → LOBBY → ACTIVE → COMPLETED; CANCELLED/EXPIRED are terminal alternatives. Invites scoped, expiring/revocable; links alone never authorize. Optional notifications require verified provider outcomes; copy link/calendar may ship first. Scorecards scoped and independently stored. Collaboration/CRDT/audio/video are separate infrastructure work and not represented as available.

Community: existing reviewed server flows remain authoritative. Upholding a report removes public review; does not publish a report. Published company removal needs dependency analysis. Storage-logo/Firestore partial outcomes require reconciliation. Salary raw records remain private; fixed cohorts require >=10 distinct contributors plus existing rounding/weekly/change rules; approvals do not imply an updated public snapshot.

## Backend contract and harness

Recommended scoped callable/query API groups (proposed, not implemented): list/get/create/updateDraft; validateRevision; submitRevision; decideRevision; publishRevision; archivePublication; createRestoreDraft; listAudit; readDashboardSnapshot. Typed authoring schemas extend lesson/challenge/roadmap/project/lab/interview/resource. Stable IDs are generated server-side. Request includes requestId, expectedRevision and schemaVersion; content fingerprint binds replay receipts.

Request path: verified identity → current capability and scope → strict input schema/size → expectedRevision → rights/dependencies/privacy gates → transaction writes draft/receipt/audit or immutable manifest pointer → response with authoritative revision. Provider side effects use durable jobs, fencing and reconciliation; never treat timeout as failed-and-safe-to-repeat. Audit records before/after references, reason and actor scope, redacts protected identity.

Harness fixtures: typed valid/invalid drafts; dependency cycle/dangling/unpublished node; missing rights; translations stale; editor vs reviewer vs publisher; expired/revoked scope; conflicting revisions; duplicate request equal/different fingerprint; partial import; uncertain provider effect; private interview bank leakage; salary cohort inference; enrollment version preservation. Baseline and regression tests bind exact candidate revision. No synthetic runner results.

## File and function implementation impact (approval required)

| Area | Proposed change | Risks / verification |
| --- | --- | --- |
| `apps/web/src/App.tsx` / site chrome | Add guarded Studio entry and route family; preserve public nav until destinations ready | unauthenticated/anonymous/role-revoked navigation tests |
| New `apps/web/src/studio/` | StudioShell, Overview, ContentLibrary, TypedEditor, RoadmapBuilder, PublicationQueue, module screens | responsive, keyboard, localization, partial-state tests |
| `packages/domain/src/` | New typed draft/publication/graph schemas, completion policy versions | compatibility, malicious input, dependency validation |
| `functions/src/` | Studio capability middleware, draft/version commands, review/publication transactions, metrics queries | emulator authorization, replay, concurrency, error tests |
| Firestore rules / indexes | Private drafts, restricted question bank, audit scope; public safe projections only | direct SDK bypass and private data read denial |
| Public catalog/lesson readers | Add versioned publication adapter after parity verification; controlled fallback | preserve slugs, existing track graph and progress semantics |
| Existing community functions | Integrate Studio UI through existing contracts; change APIs only with delta plan | report effects, salary privacy and logo reconciliation |
| Test suites / operational docs | Domain, transaction, rules, browser acceptance, rollback playbook | provider and production checks separately recorded |

No schema migration, public route, backend function, permission grant, dependency, release or infrastructure file changed by this design task.

## Phases and acceptance gates

1. **Secure Studio foundation:** staff capabilities, shell, audit, read-only truthful overview and existing moderation. Gate: anonymous denied, scope isolation, revoked access fails server-side, all public navigation preserved.
2. **Authoring and publishing:** typed articles/DSA/roadmaps, graph validation, versioned public readers, review/publish/restore, translation/media. Gate: approval invalidation, concurrent edits/replays, no hidden tests, current learner content parity. Dashboard charts use real aggregate snapshots only here.
3. **Full navbar operations:** projects/labs and evidence, private interview templates, homepage slots, taxonomy/import, scoped learner support, team access. Gate: real learner flows, private bank isolation, dry-run and partial imports, evidence/version integrity. Keep pending public destinations until working.
4. **Execution and interview services:** approved runner, evaluation jobs, tenant sessions/invites, collaboration and optional AI/providers. Gate: isolation/abuse/quota, expired/revoked access, timeouts/recovery, verified provider and production readback.

Each phase is an independently reviewable implementation approval. Rollback: flag Studio/public readers off, restore previous reviewed manifest pointer through guarded command, preserve drafts/audit/old evidence; do not delete or rewrite learner history. Never deploy or migrate production as an implied part of design approval.

## Prototype boundaries

`docs/design/studio-v2.html` is a self-contained Vietnamese prototype. Functional simulations: create seven content types, edit schema fields, add a future track, search/filter, preview escaped text, draft/review/publish/return/restore and session audit. Community/salary/progress/assets/people/operations show designed responsibility and process; real data operations, permissions and provider calls are not implemented. Linear roadmap names validate only emptiness/duplicates; arbitrary graph editing/cycle analysis deferred. VI/EN content selector is metadata; it does not generate translations. No Markdown execution, media upload, job execution or persistence. V1 English prototype remains available for prior concept comparison.

Acceptance for this task: visual dashboard with readable units and caveats; map all navbar entries; demonstrate authoring loop and future track extensibility; honest module boundaries; desktop/mobile evidence; fresh design review. Application integration remains NOT_STARTED and production NOT_READY.

## Flow diagrams

```mermaid
flowchart LR
 A[Editor: typed draft] --> B[Schema / rights / graph validation]
 B --> C[Review exact revision]
 C -->|request changes with reason| A
 C -->|approve hash and dependency set| D[Publisher transaction]
 D --> E[Immutable manifest]
 E --> F[Public content readers]
 E --> G[Private interview bank]
 E --> H[Audit / aggregate snapshot]
 H --> I[Visual Studio overview]
```

```mermaid
sequenceDiagram
 participant UI as Studio UI
 participant API as Scoped callable
 participant DB as Firestore
 participant Job as Durable worker
 UI->>API: command(requestId, expectedRevision)
 API->>API: identity + current capability + schema
 API->>DB: transaction: revision / receipt / dependencies
 alt stale revision or invalid scope
 DB-->>API: reject without writes
 API-->>UI: safe conflict / forbidden outcome
 else accepted
 DB-->>API: authoritative receipt + revision + audit
 API-->>UI: confirmed state
 opt provider work required
 API->>Job: enqueue fenced work
 Job->>Job: reconcile unknown outcome before retry
 end
 end
```

```mermaid
flowchart TD
 S[Select navbar module] --> L[Filtered content library]
 L --> T[Select typed editor]
 T --> M[Metadata and content]
 M --> R[Structure / evaluation / relations / translations]
 R --> P[Learner or private preview]
 P --> V[Validation and submit]
 V --> Q[Review queue]
 Q --> O[Publication snapshot]
 O --> X[Manifest and public/private destination]
 O --> Y[Create restore draft, review again]
```

## Latest acceptance criteria — usable release, concise language

User steering: clean, human Vietnamese, clear UI/backend/DB/business flows; no demo-only handoff; usable forms with stepper, tabs and tables. These criteria govern implementation, rather than advertising the current prototype as functional software.

### Release boundary

Revise phase 1 into a **usable content Studio release**: secure staff access + persisted content library + typed lesson/DSA/roadmap authoring + review/publication/versioned public readers + audit + truthful overview. Foundation and publishing must land together before calling this release usable. Scope includes real create/edit/save/review/publish/restore, source-faithful existing catalog migration and public reading parity. No demo records, fake counts, decorative status or inert buttons in shipped UI. Future tracks must be managed without code edits to DSA-specific logic. Phase 2 covers projects/labs, private interview authoring and the remaining administration surfaces; existing production-capable moderation may be integrated earlier after verifying capability. Execution/live-interview services remain phase 3 with their own backend gates. A navbar management entry does not authorize exposing an unfinished public module.

### Form contract

Use one five-step authoring flow: **Thông tin → Nội dung → Cấu trúc → Xem trước → Gửi duyệt**. Use tabs inside complex steps only (e.g. DSA examples / starter code / test policy; roadmap node list / graph; project milestones / rubric). Keep version history outside the sequential form. Required fields are contextual; avoid forcing DSA fields on articles or other tracks. Show progress, previous/next actions and current save state in consistent positions. Preserve drafts on tab/step navigation and refresh after server acknowledgment; warn before leaving unsaved edits. Do not block early draft saving on publication-only requirements. Validate current step with inline errors linked to fields; final validation groups all errors with direct links to the affected step. Preserve input after failed validation/network/revision conflict. Disable duplicate submit while pending, but do not disable the entire editing surface unnecessarily. Make permissions visible at task level, not internal capability jargon.

Table contract: useful title/type/track/status/updatedAt/assignee columns, server pagination, explicit empty/permission/error states, stable filters, scoped bulk actions with impact preview. Primary row action follows state: continue draft / review / inspect published version. Secondary actions live in a labeled menu. Search does not unexpectedly clear filters or focus. Mobile uses compact cards with visible labels and the same actions. Never put wide JSON or internal IDs ahead of the content name.

### Human wording

Prefer 'Lưu nháp', 'Tiếp tục', 'Xem trước', 'Gửi duyệt', 'Yêu cầu sửa', 'Xuất bản', 'Lưu trữ', 'Tạo bản phục hồi'. Explain only meaningful consequences, once at the action point. Keep implementation terminology such as hash, receipt, manifest and capability out of ordinary authoring screens; surface these in technical/audit detail when useful. Replace generic success with the confirmed state ('Đã lưu', 'Đã gửi duyệt'); when uncertain say what remains unknown and what the user can do. Do not display 'Đã lưu' before DB acknowledgment. Avoid repeated banners, artificial congratulations and duplicate helper text. Keep technical safety requirements in backend contracts rather than making users manually re-check them.

### End-to-end acceptance

A feature is complete only when the same user journey passes UI, authenticated backend and persistence readback: create → save → refresh → edit → request review → different authorized reviewer decides → publish exact revision → public reader resolves same safe snapshot → restore as new draft. Verify owner/scope boundaries, anonymous denial, direct SDK bypass, stale revision, duplicate requests, role revocation, missing dependency, network/timeout uncertainty and UI recovery. Test publication and learner evidence/version compatibility; no fabricated runner results. Browser evidence uses seeded isolated development data, clearly separate from production readback. Product-language review uses final rendered strings, not the current design inventory. Runtime release requires no placeholder actions, no sample dashboards, no hidden private tests/questions, tested mobile/keyboard behavior and no unresolved high-impact defect. Final implementation review and environment-specific release evidence remain mandatory.

### Approval requested

Approve the revised phase 1 scope above before editing application, domain schemas, Functions and Firestore rules. Existing prototype is supporting design evidence only, not fulfillment of the usable-release request. No deployment or production data operation is included in implementation approval.
