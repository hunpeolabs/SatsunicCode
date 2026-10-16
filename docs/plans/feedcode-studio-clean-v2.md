# Feedcode Studio v2 — full mockup and implementation plan

Status: A/B/C1/D/E/F IMPLEMENTED AND LOCALLY VERIFIED after explicit user approval. Overall release/final-handoff gate BLOCKED; see `../evidence/studio-clean-v2-implementation/REPORT.md`. C2 remains a separate contract decision.
Date: 2026-10-15. This replaces v1 for design review. User direction: cleaner and easier Studio, learn from HunpeoLabs workflows, use the latest Feedcode content.

## Verified baseline

Current local source, including uncommitted content, is authoritative for this design. Exact HEAD and SHA-256 values are in `../design/studio-clean-v2/evidence/source-manifest.json`. This is not proof of deployed content. CodeGraph/CocoIndex were consulted; index freshness was not established, so repository intelligence remains DEGRADED and conclusions are bounded by source reads.

- Public learning entry points: Roadmaps, AI Builder (`/projects`), Interviews. Public interviews currently show Coming soon; Practice is not a default navigation item.
- AI Builder: `ai-builder-curriculum-v3`, 14 stages, 19 workshops, Vietnamese/English content, Mini Helpdesk practice. Current stage work is local; do not imply trusted grading or persisted stage progress.
- DSA: 450 source metadata records. REFERENCE_ONLY describes the metadata; actual published artifacts and runner qualification require separate evidence.
- Existing Studio has 14 modules with distinct scoped grants, version and receipt semantics. UI visibility does not authorize commands.
- HunpeoLabs references: `components/blog-admin/chrome.tsx`, `dashboard.tsx`, `components/blog-editor/editor.tsx`, `styles/blog-design.css`. Adopt compact navigation, status-oriented lists, focused editor, sticky actions, preview and history. Keep Feedcode branding, curriculum, permission model, DSA and project semantics.

## Experience and visual direction

224px sidebar grouped by work; 64px header; compact tables with stable titles and one primary action. Feedcode mint accent, quiet light/dark surfaces, restrained borders. Keep current module IDs/deep links in the real app. Mobile uses a labelled navigation dialog and stacked inspector; wide tables scroll inside their own container. No page-wide horizontal scrolling.

Shared primitives: StudioShell, PageHeading, ScopeSummary, StatusBadge, FilterBar, CursorPager, EmptyState, InlineError, CommandFeedback, EditorActionBar, DetailInspector, ReviewDialog and VersionHistory. Reuse existing app controls and domain code where available; this is a component responsibility plan, not a requirement to introduce a new UI library.

## All module items

| Item | Proposed UI and main journey | Function/meaning that must remain intact | Acceptance and likely files |
|---|---|---|---|
| Overview | Current content facts, actionable queues, recent activity, continue editing | Scope-aware counts; unknown is —, not zero; no invented production totals | Scoped loading/partial/error; `StudioOverview.tsx`, `ManagementOverview.tsx` |
| Content | Search + type filter + cursor list → focused editor → preview → review | Keep lesson/problem/roadmap/project/lab types and IDs; server-backed filters; no filtering one loaded page and calling it global | Dirty navigation, stale revision, retry, saved-but-refresh-failed; `StudioLibrary.tsx`, `StudioEditor.tsx`, `StudioEditorialEntry.tsx` |
| Source library | Source metadata with clear rights/status → authorized import as draft | Source metadata is not owned published content or runnable grading | Empty/search/paging, source provenance; `StudioCatalog.tsx`, catalog-request helpers |
| Review & publish | Pending list → inspect revision and dependencies → approve/return → publish | Approval and publication are distinct; preserve scoped reviewer authority, revision checks, receipts | Same-request reconciliation after timeout; review reason required; editor/management command components |
| DSA & publishing | Current 450 catalog; separate manifest → packet → confirmation → readback flow | Preserve bound artifact identity, hashes, registration/preflight, publication receipts; no inference of trusted Run/Submit | Wrong manifest/stale pins/readback failure; `StudioDsaPublishing.tsx`, dsa-publishing-* |
| AI Builder | Current 14 stages and 19 workshops; lesson/practice/prompt/self-check/source panes; separate project assignments/reviews | Bundled curriculum needs a new version/publish contract before CMS mutation. Existing project review pins repository/commit/version and evidence; self-check is not trusted review | Current curriculum parity, draft lifecycle, review rubric; `StudioProjects.tsx`, `ProjectFields.tsx`; new curriculum adapter only after delta approval |
| Interviews | Organization workspaces → versioned questions/tasks → review → independent release | Public learner workspace remains Coming soon until a separately approved feature exists; no invented live interview | Org/grant switch, immutable versions, release review; `StudioInterviews.tsx`, `LearnerStudio.tsx` read-only dependency |
| Companies & reviews | Moderation queue, contribution detail, reasons, history | Preserve company/contribution identity, scoped moderation, minimal personal information | Missing reason, conflict, repeat action, report context; `StudioCommunity.tsx` |
| Compensation | Private review → approval state → separate aggregation/public visibility | Approval does not mean public; protect raw salary; aggregation/privacy thresholds remain server enforced | Suppressed/insufficient samples distinct from zero; `StudioCommunity.tsx` salary mode |
| Learner support | Queue → assigned case → minimal learner context → private note or learner-visible reply | Current assigned lease required; no impersonation or raw drafts; explicit message audience | Expired lease, reassign, retry, private/public text distinction; `StudioSupport.tsx` |
| Homepage | Draft navigation/sections → current public preview → review → publish/version history | Global authority, independent review, published dependency checks; restore creates new draft | Broken dependency, stale version, locale preview; `PublicSiteConfig.tsx`, `StudioSite.tsx` |
| Files & imports | Files table + detail; import JSON → dry run → row errors → confirmed batches → receipts | Files TXT/PNG/PDF ≤2MiB, byte/hash verification, no public token URL. JSON ≤200KiB/50 rows, batches10; draft-only import | Invalid MIME/hash, expired dry run, partial receipt, resume same request; `StudioAssets.tsx`, import components |
| Team | Members + proposal → independent review → apply → activation link | Target/proposer/decider separation, scope/expiry/membership, two active admins, expiring one-use link, no self-bootstrap | Conflict, duplicate/expired proposal, no premature grant mutation; `StudioAccess.tsx` |
| Activity & operations | Permission-filtered events, module filters, bounded paging; operations summary | No raw actor IDs; preserve org/track/global scope; diagnostics not public success evidence | Denied reads suppressed, unknown health distinct from healthy; `StudioOperations.tsx`, audit-scope helpers |

File names are change candidates, not permission to edit every listed module. Confirm exact file/dependency paths before each approved implementation slice.

## Smooth function behavior

1. Keep location, filters and scope stable across navigation; reset cursor on filter/org changes. Cancel stale reads or ignore out-of-order responses.
2. Use skeleton only for initial load. Keep current rows during scoped refresh, with clear stale/partial feedback. Reserve status/alert announcements to avoid repeated interruption.
3. Keep edits through save failures. Separate dirty, pending, confirmed save, failed save, uncertain command, and refresh failure. Never announce success before the receipt.
4. Disable duplicate writes while pending. For uncertain outcomes reconcile the same request ID; do not generate a replacement mutation. UI retries must respect backend idempotency.
5. Guard route changes, browser back and destructive discard. Cancelling returns focus to the initiating control. Keep preview tied to the current draft.
6. Show a clear next action, not every administrative field at once. Advanced provenance and history remain expandable; required validation stays visible next to the input.
7. Keep authorization and domain validation server-side. Load only allowed module data; hiding navigation alone is insufficient.
8. Lazy-load module code, avoid unrelated module reads, keep query keys scoped. Measure existing and candidate on the same environment before claiming faster navigation. Target no new request waterfalls or duplicate writes; do not substitute mockup speed for production performance.

## Implementation order and approval boundaries

| Slice | Scope | Dependencies / exit evidence |
|---|---|---|
| A | Shared shell, navigation, controls, overview | Approve visual direction; preserve grant/read behavior. VI/EN, light/dark, desktop/mobile, keyboard, deep-link regression |
| B | Content/library/editor/review, current DSA presentation | A + current contract inventory. Existing DSA-binding and command-state tests plus save/error/retry/revision E2E |
| C1 | AI Builder current-source read-only curriculum UI | A, canonical generated/read adapter. Exact 14-stage/19-workshop/source parity; no implied CMS write |
| C2 | Curriculum authoring and publication | Separate approved data/API/version/migration impact plan. Draft validation, immutable publish, rollback-to-new-draft, locale/source lineage, permissions, concurrent edits; no schema guess in a styling PR |
| D | Existing project/interview review and release UI | A/B, organization and evidence invariants. Pinned attempt/version and independent reviewer tests |
| E | Community, compensation, support | A, privacy/lease/minimal-data checks. Moderation reasons, suppressed aggregation, reply audience, lease expiry |
| F | Homepage, assets/import, team, audit/operations | A/B, existing command gateways. Dependencies, import limits/receipts, access independence, scoped audit tests |
| G | Integrated acceptance | Isolated non-production environment; exact source snapshot; fresh final review. Deployment requires its own explicit authorization |

Deliver each slice independently. Roll back UI via a scoped revert while retaining established API contracts. New curriculum storage has its own migration/rollback plan and cannot inherit approval from shell styling.

## Mockup coverage and limitations

Open `http://127.0.0.1:6417/#view=screens` for the screen gallery. The isolated design includes all 14 modules, five editor types, current curriculum detail tabs/workshops, key review/detail flows, search/paging, preview, mobile navigation, VI/EN, light/dark and nine state selections.

Workflow accounts, timestamps, queue counts, approval states and receipts are synthetic. Changes live in browser memory and disappear on reload. No actual auth, upload, model call, runner, publication, communication or permission change occurs. Creating a content type opens its sample editor; it does not persist a new row in a real library. The role selector illustrates navigation/denial, not a production authorization implementation.

## Verification before application handoff

- Run relevant existing unit/domain/command-state tests; targeted typecheck/build and Studio browser tests for each approved slice. Do not modify pre-existing concurrent tests without coordination.
- On final integrated candidate: scoped grant/read regression; dirty form/back; independent approval; version conflict; timeout/same-request retry; confirmed-save-refresh failure; expired lease; partial imports and privacy suppression.
- UI: 390/768/1440 widths, VI/EN, light/dark, visible focus, keyboard-only dialogs, reduced motion, zoom, real assistive technology and Axe on supported browsers. Mockup DOM/screenshot checks do not replace this release matrix.
- Content review: preserve DSA metadata/publication distinction, AI Builder self-check/review distinction, public Interviews Coming soon, draft vs public state, private vs learner-visible support text.
- Record exact candidate hashes, review cycles and unresolved limits. No production/performance/provider claims without corresponding evidence.
