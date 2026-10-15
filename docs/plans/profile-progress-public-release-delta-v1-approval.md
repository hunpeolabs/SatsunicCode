Plan ID/version: PROFILE-PROGRESS-PUBLIC-RELEASE-DELTA-v1
Repository intelligence gate status: DEGRADED — bounded current-source evidence permitted by repository policy; no false index READY assertion.
Approval status: APPROVED
Approver: human user in coordinating thread01a13ad5-10ac-7082-a3c8-64cbd977d627
Approval timestamp or task reference:2026-10-14 direct reply to request_user_input_async call_4e8557cdf43b4bac98f5e1b720cc5a18: “Duyệt triển khai và mở public sau khi kiểm thử đạt”.

Approved plan: docs/plans/profile-progress-public-release-delta-v1.md; scope is its explicit closed/pilot/public truth table, five trusted profile-progress call-site opt-ins, private owner data, existing Google/Auth/AppCheck/schema/CAS/receipt/quota enforcement, corresponding CI configuration and focused tests/release readback. Other callables, Rules/direct Firestore paths and quota policy remain unchanged. Public activation only after actual current tests and release gates pass; production qualification follows existing coordinated release authority, no unrestricted spending or arbitrary real-user data writes.

Reviewed plan SHA256: a3dc43dcea414f94ee0cb89419c40a3990e96b95419eacfa63d5d295fc2d8932

Approved paths:
- `functions/src/learner-access.ts`
- `functions/src/learner-profile.ts`
- `functions/src/progress.ts`
- `tests/unit/learner-access.test.ts`
- `tests/integration/learner-profile.test.ts`
- `tests/rules/learner-profile.test.ts`
- `tests/e2e/profile.spec.ts`
- `tests/e2e/progress.spec.ts`
- `docs/community-progress-operations.md`
- `docs/plans/profile-progress-public-release-delta-v1*`
- `docs/evidence/profile-progress-public-release-delta-v1/**`
- `scripts/production-config.mjs`
- `scripts/production-config.test.mjs`
- `config/production-config-contract.json`
- `config/release-policy.json`
- `scripts/release/**`
- `tests/release/**`

Ownership: profile thread01a132c4 owns scoped learner source/tests/docs; CI01a13a2d owns all config/release/scripts companion changes and deployment. Backend01a13a75 keeps DSA execution; UI01a1386c keeps DSA UI/E2E. Source hunk/ports must be acquired before edits/tests; do not revert peer WIP or regenerate their locks. Profile owner verifies current plan/source hashes before starting and records them in its evidence.

Constraints: no shared actor default expansion; only five named profile-progress endpoints opt in. Auth/Google/AppCheck checks stay before admission/persistence. No anonymous/non-Google public authorization, profile sharing, private-data deletion or direct Rules relaxation. EnrollRoadmap/getNextActions/legacy Run/Submit retain existing admission. Use closed-first rollout, controlled canary, per-function effective-config readback and validated rollback. This approval authorizes implementation/qualified public rollout, not a readiness claim.
