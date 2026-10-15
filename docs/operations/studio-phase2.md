# Studio phase 2 — local operation and data contracts

Approved scope: SATSCODE-STUDIO-P2-v1, `docs/plans/studio-phase2-approval.md`. Additive implementation; no migration, production access, deploy, dependency or CI change. Existing editorial `studioAccess`, DSA progress, bookmarks, code drafts and public community aggregates remain separate.

## Authority and commands

The browser only selects a resource. Auth supplies the actor. Callables re-read the active, unexpired `studioManagementAccess` grant and required organization membership on every read, mutation and receipt replay. Editorial publishing keeps its existing three roles. Management permissions never imply salary access or arbitrary learner access.

Mutations validate bounded schemas, check current scope, look up a payload-bound request receipt, compare expected revision, enforce domain invariants, then atomically persist canonical data, receipt and audit. Provider/file I/O occurs outside transactions with authorization checks before I/O and state/authorization checks before committing. An unconfirmed response keeps the same request and payload; the UI blocks other mutations and exposes Check again. A confirmed mutation with a refresh failure is reported as saved with a refresh action.

| Area | Canonical private data | Published or mediated reader |
| --- | --- | --- |
| Project/lab | `studioContent`; `users/uid/projectWork`; `studioProjectAttempts/id/reviews`; immutable `users/uid/projectEvidence`; current evidence projection | Public editorial versions; own work; assigned reviewer only |
| Interviews | `organizations/org/interviewMaterials`; immutable `interviewVersions` | Current member + interview permission; released revision and pinned question revisions |
| Support | `studioSupportCases/id`, private notes and assignment history | Minimal dispatch queue; current assignee lease or case owner; internal notes excluded from owner |
| Site | `studioSiteConfig/current` and immutable versions | `publicSiteConfig/current`, allowlisted labels and internal links |
| Assets | `studioAssets`; private Storage `studioPrivateAssets/id`; request receipt/budget | Owner, current scoped staff or assigned reviewer; bytes/hash checked; no token URL |
| Import | `studioImports` with immutable input/hash, dependency hash and per-row request IDs | Owner with current track import grant; drafts only |
| Team | `studioAccessRequests`, private link digest, `studioManagementAccess`, org memberships | Scoped administrators; independent decision; intended signed-in recipient |
| Audit | `studioManagementAudit`, identity-free new document keys | Scoped module reads, no actor IDs in response; support dispatch never receives learner UID |

Private SDK get/list/write is denied, including staff token claims. Published versions are immutable callable output, publicly readable but client writes denied. Company upload previews are owner-only over Storage SDK; current moderators use the mediated grant-checked reader. Public company logos retain the existing post-commit publication boundary.

## Business invariants

Project submissions pin a published assignment version, an HTTPS repository and full 40/64 hex commit identity, milestone evidence and verified personal artifact hashes. No repository/code/URL execution occurs. Assignment excludes the learner. Review records append, with exact unique configured criteria and explicit Met / Partially met / Not met / Not observed. An outcome requires evidence for its mapped milestone, all mandatory criteria Met and any required artifact verified. Other results create no attainment. Corrections require the current review identity and revision, append immutable history, and supersede or revoke only the current evidence projection. Self-marked milestones are displayed separately from reviewed outcomes.

Interview questions/rubrics stay within the organization. Templates pin released question versions. Review/release requires a different author. Draft edits never change a released reader. Duration includes all configured rounds. There is no live interview/candidate/runner feature in phase2.

Community moderation calls the existing transition/aggregate logic. Reports upheld mean handled, not published. Compensation approval and actual safe snapshot availability are separate states. Ten distinct contributors, disjoint cohorts, rounding, period/currency/gross-net and differencing rules remain authoritative in the existing compensation module. Generic moderation never returns raw compensation.

Support dispatch sees only case ID/category/track/version/status/timestamps. Assignment stores private reason, old/new assignee and lease. Reassignment immediately denies the previous assignee. Case readers receive only relevant progress allowlists, not draft code, raw salary, private questions or impersonation controls.

Site editing requires global track authority. Another authorized editor can take over a new draft, clearing approval. Publication requires independent approval, checks current pinned dependencies and rejects duplicate publication. Restore creates a draft. Missing/failed config preserves the six legacy track destinations and their existing status semantics. Version-backed links open immutable public versions.

Access grants require current proposer/decider scope, current membership over old plus new affected organizations, three distinct target/proposer/decider identities, recent sign-in and current expiry checks. The administrator registry serializes changes and requires two active administrators per affected scope, counting current unexpired organization membership. Replacement/removal checks both old and new scope. Approved links contain only a server-side digest, expire, are recipient-bound and single-use; exact lost-response retry is reconciled after current authority checks. Ordinary staff org membership follows the approved scoped grant. Bootstrap/recovery administrators remain an external authorized operation; the UI cannot synthesize an owner.

## Bounds, recovery and queries

- Technical abuse limits: 60 new management/learner mutations per minute per account; 10 new files / 20 MiB per hour. These are implementation protections, not invented business quotas. Valid receipt replay is not charged; revoked authority still denies it.
- File limit: 2 MiB. Text UTF-8, PNG signature or PDF signature only; HTML/SVG/NUL/invalid UTF-8 rejected. Staging is not ready until byte/hash readback succeeds. Reusing a file ID with changed bytes/request is rejected.
- Import: JSON up to 200 KiB / 50 rows; batch at most 10; dry-run expires after one hour. Current import/editorial authority, current job hash/expiry and linked live dependency hash are checked in each row's save transaction. Revalidation preserves row request IDs and reconciles successful receipts before continuing. No direct public publication.
- Default list pages: 20 + one lookahead; queues, own work, submissions, interview questions, release history, imports and staff/proposals have reachable paging. Own roadmap lookup accepts a specific version independently of the first page.
- Audit and support notes order by timestamp plus document ID, supporting tied timestamps. Audit cursors are private, caller/filter-bound random references to timestamp+ID, valid one hour; historical identity-bearing document IDs are hashed in responses. Audit reads 20 plus one lookahead and uses a true timestamp+ID cursor, including arbitrarily long tied timestamps. Access cursors are private, caller-bound random references valid one hour.
- Audit scope: project/support/progress/assets track-scoped; interviews current org membership; site global authority; import actor-only; access current selected org membership and affected-org event predicate, or the global-track administrator's own events without an org. Historical access events without affected-org metadata are not retroactively exposed to scoped-org readers.
- Overview uses bounded current queues with source/time and an accessible table. Unknown/over-limit is unavailable, not zero. No synthetic trend, salary raw count or learner identity.

## Local verification and activation boundary

Use existing localhost emulators only: Auth9099, Firestore8080, Functions5001, Storage9199 and Vite5173. `scripts/studio-phase2-fixture.mjs` is guarded to demo/local hosts and creates named synthetic roles/two organizations. Do not reset a shared emulator to test.

Run `npm run verify:local`, direct `npx vitest run --config vitest.rules.config.ts` against existing emulators, phase1 integration config and phase2 integration config with explicit localhost Auth/Firestore env vars. The phase2 config also runs legacy community integration with explicit live management fixture grants. Browser acceptance must inspect the actual Studio and downstream readers, not the planning HTML.

Production activation is NOT_VERIFIED. No production tenants, administrator registry, retention policy, provider health, production indexes/rules deployment, STUDIO_ENABLED activation, hosting deployment or rollout was performed. Preserve existing fallback until separately authorized activation. Rollback before deployment is the scoped source patch; after authorized deployment, disable the new callable feature flag and restore the previously reviewed public site configuration through its versioned workflow. Never delete learner attempts/evidence as rollback.
