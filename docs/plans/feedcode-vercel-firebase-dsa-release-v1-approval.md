# Migration approval

Plan ID/version: FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1
Repository intelligence gate status: DEGRADED — indexed lookup plus bounded source checks; optional-index policy permits continuing with this limitation, not a false READY claim.
Plan path: docs/plans/feedcode-vercel-firebase-dsa-release-v1.md.
Original reviewed plan SHA256 at migration approval: e0cd7854cad1e5863d69185474e058dcb8487f04f00d8ca4833fe24cbf951685.
Approval status: APPROVED
Approver: human user in coordinating thread01a13ad5-10ac-7082-a3c8-64cbd977d627.
Approval timestamp or task reference:2026-10-14 direct reply to request_user_input_async call_9a66f62fe2d3418a8e7851d0ce3ebeca, option “Duyệt implementation, qualification và release trong giới hạn này”.

Approved scope: Vercel Sandbox replacing new provider cũ DSA execution, Firebase backend and Firebase Hosting retained; implementation of scoped provider/SDK/versioned proof/budget/runner/worker changes in plan section4, required tests, qualification and exact-candidate release after gates. Complete DSA end-to-end first; new AI Builder Workspace deferred. Existing first-release/CI dependency approvals remain valid; this record extends provider scope and does not replace their narrower constraints.

Money constraints: combined runner ceiling USD100/month including unresolved provider cũ liabilities and Vercel plan cost if a plan purchase is necessary; qualification at most USD10 within actual remaining headroom. Lower applicable provider caps remain binding; existing credit/usage must not be counted twice or transferred between providers. Verify account/team/project/region, authoritative usage/reservation/liabilities and proposed resource identities before paid calls. No blind retry of unknown create/start/input; no estimate-based financial settlement, destructive datafix or secret exposure.

Approved paths:
- `functions/src/execution/**`
- `functions/src/dsa-callables.ts`
- `functions/src/index.ts`
- `functions/runner/**`
- `packages/contracts/src/execution.ts`
- `packages/domain/src/execution-job.ts`
- `functions/package.json`
- `package-lock.json`
- `functions/package-lock.json`
- `apps/web/src/features/workspace/**`
- `apps/web/src/studio/PublicContent.tsx`
- `firebase.json`
- `firestore.rules`
- `firestore.indexes.json`
- `config/**`
- `scripts/production-config.mjs`
- `.github/workflows/release.yml`
- `scripts/release/**`
- `scripts/release-gate.mjs`
- `scripts/feedcode-vercel-*.cjs`
- `tests/release/**`
- `tests/unit/dsa-*`
- `tests/integration/dsa-*`
- `tests/e2e/dsa-*`
- `tests/performance/dsa-*`
- `docs/plans/feedcode-vercel-firebase-dsa-release-v1*`
- `docs/evidence/vercel-firebase-dsa-release-v1/**`

Path constraints: these patterns identify locations, not permission for unrelated modifications. Only bounded changes described in reviewed plan section4 are approved. Ownership must be respected: backend01a13a75 owns execution/runner/contracts/backend tests; UI01a1386c owns DSA UI/session/browser tests; CI01a13a2d owns manifests/lockfiles/release/config/provisioning/deployment; Firebase01a132c1 reviews integration. Coordinator owns plan/coordination/evidence. Shared-file hunk transfer must precede edits; no competing deploy pipeline, git add-A, reset/clean or runtime restart.

Not approved by this migration response: public profile/progress access expansion beyond existing pilot policy (now separately approved in `profile-progress-public-release-delta-v1-approval.md`), Hosting/DNS migration, new AI Workspace/RAG/GPU/model spend, deleting former-provider remote records/credentials, lifting resource/budget/security gates, broad public-contract/schema changes outside the reviewed additive provider versioning. Material new scope requires reviewed delta; ordinary implementation choices inside this plan may proceed.

Approval is permission to execute the reviewed scope, not evidence of provider qualification, available budget, successful tests or production readiness. Original reviewed bytes are preserved outside the project in the hash-verified archive; the active plan incorporates subsequent direct user instructions and separately approved deltas.

Supplemental direct human instruction2026-10-14: remove the retired provider completely from the project and current plans. This supersedes original retention of its SDK/adapter/fallback and authorizes their scoped removal, corresponding dependency/config/test cleanup and current documentation replacement. Archive recoverable historical evidence outside the project; do not rewrite old test/provider results as Vercel results. No cloud account/resource deletion or liability erasure is authorized by project cleanup. UI dialog terminology remains unaffected. Original plan snapshot is verified outside this project; current plan includes this supplemental instruction.
