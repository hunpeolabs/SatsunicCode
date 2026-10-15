# Code quality and cross-layer review

Scope: AI-BUILDER-CURRICULUM-v3; original local educational resources and their roadmap integration. Review is by the implementing root agent in separate serial cycles. It is not an independent human/team audit or whole-product release certification.

## Evidence and stack

READY CodeGraph then CocoIndex traced pilot/catalog → native dialog, download generation → explicit source list, and local session → API → SQLite transaction/receipt/readback. Critical facts were read in source and checked by compiler, Vitest, extracted ZIP tests and real browser flows. Shared `.ai/context` map/commands are placeholders, so package manifests and current commands are authoritative. Node 22.22.2, strict TypeScript, React 19, Vite 8, built-in SQLite, Node test runner, Vitest and Playwright. No new dependencies.

Profiles: universal, TypeScript/JavaScript, frontend HTML/CSS, web-app, API, database, concurrency, visual-design, product-content. SQLite sync is an explicit small-local-lab trade-off, not a production throughput pattern. No real customers or provider accounts/data are involved.

## Architecture and compatibility

Same 14 IDs/parents/positions/phases and optional branches; same 42 lesson slots. The pilot composes two original additions per node while retaining its first basic lesson and original exercise. Five existing tabs remain. Workshops are progressive disclosure inside Practice; sources deduplicate URL aliases. Session checkboxes still reset on reload. No app auth, backend, rules, DB schema, public API, CI or legacy project changes. Preservation hashes bind unchanged Projects.tsx. The earlier E2E suite retains every case; only the version and direct-child disclosure expectations are adapted, with a bounded diff. Source version changes only cache-bust the starter download.

## API, database and persistence

The educational capstone owns its own loopback server/database. Public sample login credentials are explicitly learning fixtures. Opaque expiring sessions determine owner; ticket creation rejects a client-supplied owner. Direct cross-owner reads and receipts reveal neither content nor existence. Parameterized SQL, short BEGIN IMMEDIATE transactions and unique owner/request-key receipts enforce canonical replay/conflict. Four independent SQLite connections and twelve concurrent HTTP submissions are tested. No provider I/O occurs inside transactions. Migrations are set-based, bounded 1–100-row batches, dry-run by default, resume/idempotence tested. The two-row synthetic seeding loop is deliberately fixed-size, not a production bulk import.

Snapshot/backup reads are restricted to the tiny local exercise/drill, not an API collection endpoint; this justifies full snapshot count/hash comparison. Owner lists and writes cap at 100. Production pagination, distributed writers, query-plan/load benchmarks, replication, HA, cloud IAM/restore, production alerts and real IdP remain unverified/unimplemented. No Feedcode schema migration occurred. Restore writes a new file with exclusive-copy behavior; counts, checksum, owner denial and post-restore migration are actually exercised. Existing destinations are rejected.

## Security and privacy

Loopback only; exact Host/Origin and JSON content type for writes; no CORS. Body 8 KiB, session count/expiry, event log and request rate are bounded. Cookie HttpOnly/SameSite; public fixture password is not a production secret, HTTPS/auth hardening is required before any real deployment. Output uses textContent, parameterized queries and a strict self-only CSP. Error responses hide SQL/paths; no ticket title, cookie, token or private marker is logged. Unknown outcomes remain distinct from error/success. No real external notification or paid request occurs. Browser tests abort external HTTP.

Hooks parse JSON and compare exact harmless strings; they never execute payload commands. Invalid input exits 2. Missing scripts/registration do not qualify as loaded. Plugin script is inside the bundle. MCP exposes one bounded read-only synthetic tool, validates lifecycle/input and emits only JSON-RPC on stdout. Native Claude/Codex configuration, automatic skill selection and model behavior are not proven by deterministic fixtures. The headless consumer bounds output and separately validates execution, envelope and candidate/evidence semantics; evidence strings still require actual artifact readback.

## Failure paths, concurrency and lifecycle

Covered: invalid type/blank/Unicode title, extra fields, malformed JSON/ID, unsupported method, wrong origin/host, forged/expired/anonymous session, cross-owner denial, same-key conflict, races, lost response after commit, readback, missing dependency, rate-window recovery, quota, empty metrics, unknown alerts, hook malformed/crash/timeout, MCP unknown/oversized/disconnect/timeout, stale/partial CLI output and missing plugin registration/script. UI preserves input on validation/unknown/quota/same-account session recovery and prevents resubmission while uncertain. Fault injection is explicitly opt-in; its button is hidden otherwise.

Test workers, sockets, child processes, timers, transactions and temporary directories have scoped cleanup. A closed SQLite connection can be closed again safely during failure cleanup. Runtime ports 5341/5342 belong only to this task. Shared servers, emulators and data are not reset. Browser/agent sessions are not product progress or assessment proof.

## Observability and performance

Events store only event/result, bounded to the most recent 1,000 requests in the process. Metrics include unknown outcomes in the denominator, null with no samples and a local alert signal; no delivered production alert is claimed. Per-owner row budget and rate window are deterministic exercises, not load capacity evidence. ZIP is stored/deterministic, explicit allowlist, symlink rejection and reference-model exclusion. The capstone is explicitly a worked reference. Lazy roadmap integration and peer recovery/style behavior remain intact. Existing Vite chunk-size warnings are reported; no unrelated optimization or dependency change was introduced.

## Testing and review loop

See `checks.json`, `archive-verification.json`, `browser-summary.json`, `product-content-review.md` and three `review-cycle*.json` files. The original starter is intentionally red (16 failures); its isolated reference passes 20 checks. Extracted workshops/capstone execute their independent suites. Compiler checks include root and Functions with no emit. Broader provider, physical-device, assistive-technology user study, learner outcomes and whole-production proof remain NOT_RUN/NOT_VERIFIED.

Cycles preserve SQL-binding, self-contained bundle, payload validation, session/quota recovery, bilingual expectation/rubric, bounded parser/transport and accessible-language findings and fixes. Final acceptance is local educational integration only. No deploy, commit, push or external messages.

## Deployment and rollback

No deployment. The preview uses a private temporary build directory and its own port. Rollback restores only this task's reviewed hunks or switches an owned local candidate; never reset shared WIP. The local release contract rejects stale candidate/check hashes, wrong environments, missing restore and missing artifacts; it never grants deployment authorization. Runtime report keeps broader production readiness fail-closed.

Memory candidates: None. Token usage and billed cost: Unavailable.

Final account boundary: remember the draft owner across expiry; warn before switching; clear prior draft/request/list before new-account read, even when it fails. Current VI/EN browser cases, screenshot inspection and axe verify the correction.

Final shared-tree binding: final-binding.json records peer execution-contract/index changes after the frozen preview build. They are outside this task and outside the published AI Builder runtime imports. All 74 owned source files and 85 preview artifacts still match; broader current-worktree/provider/production qualification is not claimed.

Final intelligence check is DEGRADED: optional indexes stale and CocoIndex health failed. No refresh/index rebuild was launched during the shared CPU handoff. The repository-approved bounded fallback uses verified current owned source, hashes, compiler diagnostics and executed tests/browser artifacts; no clean repository-wide impact/readiness gate is claimed.
