# Feedcode Growth V2 — operations and release checklist

Status: local implementation candidate. **Not deployed or enabled in production.**

## Scope and authority

- Consent-controlled first-party events; renewed analytics consent key `feedcode.analytics-consent.v2`. Existing v1 consent does not authorize account linking. Footer Privacy lets a visitor withdraw. Browser capabilities and account-transition state stay in memory (including account-keyed UI remounts); random browser nonce is created only after consent and removed on withdrawal/account change.
- Account registrations come from Firebase Auth metadata, independent of optional attribution. Auth timestamps use second precision, including same-second collection/cohort boundaries. An explicit baseline inventories existing accounts; never treat first sign-in as registration. Staff subjects are excluded from product metrics.
- Activation comes from persisted learning/project/roadmap changes or retained evaluated DSA submissions. Clicks, self-reported progress, infrastructure failures and trusted solves are separate.
- XP requires retained job/result/certificate/proof/attempt bindings and canonical problem identity. Rule v1 is frozen in `achievementRules/v1`; ledger history and source corrections are private. Fixture certificates are not live grading qualification.
- Ranking participation is opt-in, uses a chosen public name and optional self-reported country, and suppresses withdrawn/deleted/corrected entries on every read. Rank is global even when country-filtered.
- Feedback is private plain text, 10–2000 characters, optional 1–5 rating and allowlisted page context. Immutable request receipts reconcile lost responses. No email, issue, Slack or other outgoing side effect.

## Configuration (review before a separately authorized release)

Server secret: `FEEDCODE_GROWTH_CAPABILITY_KEY`, at least 32 characters, provisioned through the existing Environment/release process. Never use the deterministic emulator key outside `FUNCTIONS_EMULATOR=true`. Rotation invalidates capabilities and must account for unresolved guest receipts; do not rotate blindly.

`growthConfig/current` starts absent/off. Required fields after authorized activation:

- `schemaVersion: 1`, immutable `collectionStartedAtMs` from actual collection start.
- `growthEnabled`, `achievementsEnabled`, `feedbackEnabled`: independent booleans.
- `baselineRequested: true` only for a separately reviewed Auth inventory; `baselineState`/`baselineCursor` are worker-owned. Total-account charts remain pending until baseline completes.

Web flags: `VITE_FEEDCODE_GROWTH_ENABLED`, `VITE_FEEDCODE_ACHIEVEMENTS_ENABLED`, `VITE_FEEDCODE_FEEDBACK_ENABLED` must explicitly equal `true`. Existing Studio/App Check configuration remains required. Emulator mode exposes local candidate surfaces only.

Grant `growth-read`, `learners-read`, `feedback-manage` separately through existing management access. An opaque ID is never authorization. All reads and command replays recheck permission, expiry and feature scope; no new Firestore client reads/writes are allowed. These are platform/feature permissions; organization-only growth data is not modeled.

## Additive database changes

New feature namespaces are under growth*, feedback*, achievementRules, users/{uid}/achievement*, users/{uid}/badgeAwards, and leaderboard*. Existing default-deny rules protect them. Existing execution records are read-only source adapters; this change does not alter runner/coordinator behavior.

Deploy the exact reviewed additive `firestore.indexes.json` entries before flags. Indexes support bounded range/filter/cursor queries, historical consent-session lookup, report retries, retention and history cleanup. Firestore Emulator does **not** establish production composite-index readiness. Verify every new index reaches READY on the provider after authorized deployment.

TTL uses Timestamp `expireAt`; read-time expiry and deletion fences remain necessary because TTL is asynchronous. Representative retention:

| Data | Retention |
| --- | --- |
| Raw events, identity links and session records | 45 days |
| Browser privacy fences (renewed with session/projection activity) | 120 days |
| Projected facts/memberships/idempotent projection markers | 120 days |
| Report working rows | 1 day |
| Aggregate snapshots/counters | 395 days |
| Feedback bodies/history/receipts | 180 days |
| Ranking snapshot rows | 2 days |
| Canonical award history/corrections | Until account deletion |

Deleting parents does not delete children. The bounded deletion worker fences the account first, removes private facts/awards/history, redacts feedback, and retains a non-identifying generation tombstone. Expired-record maintenance is a fallback to TTL. Account deletion must also be exercised against the real Auth trigger after deployment; emulator helper proof alone is not provider trigger proof.

Country/source breakdowns with small groups are hidden as a whole for viewers without identity access, preventing subtraction from exposing a suppressed cell. Country is self-reported; visitor IP/geolocation is not collected by this feature. Analytics opt-out stops future measurement; it is not represented as deletion of earlier consented data.

## Workers and health

- Event projection is idempotent. Reconciliation scans50 events/page, up to20 pages per scheduled invocation with a40-second budget checked between pages. It checkpoints only after processing and stops during retry backoff. Receipt time lags by two minutes to avoid an in-flight boundary. A single in-flight page may extend past the budget; the function timeout remains60seconds. Overlapping invocations use checkpoint revision fencing.
- Projection errors retain only a fixed reason code, attempt count, feature and retry time. Five failed attempts quarantine the event. The report shows incomplete-source warnings and the Data view exposes failed projection counts. No raw exception/event/body is copied to diagnostic records.
- Reports process 100 records/page, checkpoint every phase, and publish only after completion. Budget: two million scanned records. Failed pages back off, stop after five attempts and remain visible as failed reports; partial results never replace the complete head.
- Ranking rebuild reads 50 opted-in profiles/page, caps at 10,000 and writes batches of 300. A budget failure preserves the previous complete head. Current API visibility checks still apply.
- Baseline: Auth pages of 100, data and cursor committed atomically, explicit request required.
- Retention: 100 records per collection/group/pass. Deletion: 100 records/phase, resumable.

Data view: coverage start, baseline state, report backlog/failures, quarantined events, last processing lag and reconciled receipt watermark. `asOf` is report cutoff; eventual projections can change later reports. UTC date ranges are inclusive in UI and half-open in aggregation. Freshness target is five minutes; stale label at fifteen minutes.

Operator recovery after a separately reviewed source/config fix: inspect only safe job/reason metadata, reset the affected retry record or request a fresh report. Never blindly replay expired, deleted, corrected or revoked sources. Do not set a failed job to complete manually.

Alert/readback gates before activation: failed projections/reports >0, oldest pending job >15 minutes, no reconciliation advance >15 minutes, ranking head older than15 minutes, baseline stuck, quota shedding and rising callable failures. Provider alert wiring and actual delivery are **NOT_VERIFIED** here.

## Local evidence and reproduction

Use the pinned Node22 binary (`node_modules/node/bin/node`). Isolated demo project: `demo-feedcode-growth`; Auth19427, Firestore18427, Functions15427, Vite6428. Candidate compiled functions live in `/private/tmp/feedcode-growth-v2`; shared generated Functions output and web dist are untouched.

- `tests/unit/growth-metrics.test.ts`, `achievements-rules.test.ts`, `feedback-workflow.test.ts` plus existing analytics/profile regressions.
- `tests/e2e/growth-feedback-api.cjs` talks only to fixed loopback/demo endpoints and **clears that demo Firestore namespace**. Never point it at another project.
- `tests/e2e/growth-feedback-browser-seed.cjs` creates synthetic chart/directory/inbox data and one fixture-backed award. It is not a production seed.
- Browser scripts and result files are in `docs/evidence/feedcode-growth-engagement-v2`; screenshots are in `output/playwright/feedcode-growth-implementation`.
- Functions schedules are invoked through helpers locally; Cloud Scheduler delivery, provider App Check, TTL policies and deployed indexes are separate gates.

## Performance and production boundary

A bounded local burst measures HTTP ingestion acknowledgement, not DSA grading or production p95. The800-event/40-request local probe and recovery test are also bounded emulator evidence, not qualification for the proposed200k events/day envelope. Before that envelope is authorized, measure cold/warm latency, sustained throughput, transaction retries, per-event Firestore read/write amplification, report/ranking cost, retention backlog and real bills. Production cost remains unknown.

Release remains gated on exact artifact review, index/TTL/App Check/secret verification, provider scheduler/Auth-trigger readback, capacity/cost qualification and an explicit deployment/activation instruction. No deployment is authorized by this runbook.

## Rollback

Disable the affected server flag first to reject writes/reads. Turn off corresponding web flags in a separately authorized build/release. Existing learning/auth/execution paths remain independent. Preserve source evidence, receipts and ledgers; do not delete/rewrite historical data as rollback. Restore flags only after the failing path is qualified. Secret rotation and data deletion are not routine rollback steps.

Ingest admission uses10 fixed session partitions ×100 requests/minute, retaining20 requests/session/minute. A hot partition can reject requests while another has capacity; this is deliberate conservative shedding. Keep Growth flags disabled while changing between old global-counter and partition-counter versions, including rollback, so quotas are not combined across versions. The release config guard still requires explicit Growth flag/secret integration before activation; this task does not change shared CI configuration.
