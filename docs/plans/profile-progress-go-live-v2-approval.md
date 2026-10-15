# SATSCODE-PROFILE-PROGRESS-GOLIVE-v2 batch A approval

Plan ID/version: SATSCODE-PROFILE-PROGRESS-GOLIVE-v2 / batch A
Repository intelligence gate status: DEGRADED — stale indexes; current CodeGraph then CocoIndex and bounded source/compiler/test fallback
Approval status: APPROVED
Approver: Human user in this task
Approval timestamp or task reference: 2026-10-13 America/Chicago, current human message
Approval evidence: "Approved batch A, triển khai đúng kế hoạch, hoàn tất E2E và review cuối cho Profile/My Progress. Chưa deploy hay bật production."
Plan: docs/plans/profile-progress-go-live-v2.md
Plan SHA256: 76db2a021bf11a3d99119e2fcbb8e250f81b94ab7c4d9c6bee982304eb5be514

Approved paths:
- `functions/src/learner-access.ts`
- `functions/src/learner-profile.ts`
- `functions/src/progress.ts`
- `apps/web/src/features/learner/api.ts`
- `apps/web/src/features/learner/StateNotice.tsx`
- `firestore.rules`
- `tests/unit/learner-access.test.ts`
- `tests/integration/learner-profile.test.ts`
- `tests/rules/learner-profile.test.ts`
- `tests/e2e/profile.spec.ts`
- `tests/e2e/progress.spec.ts`
- `docs/community-progress-operations.md`
- `docs/design/profile-progress-go-live-v2*`
- `docs/evidence/profile-progress-go-live-v2*`

Scope: exact batch A dedicated closed-by-default learner authorization/pilot configuration, bounded shared read admission, terminal activation UX/retry classification, local units/emulator/Rules/three-engine E2E and independent final review. Root is sole task source writer; peer WIP is preserved. Runtime/build lanes must be coordinated before use.

Constraints: no deployment, production activation/configuration changes, provider calls/setup, billing/IAM/App Check changes, real learner writes, commit/push, migration/deletion/backfill, reset/reseed/restart, dependency addition or unrelated modules. Batch B remains held. The previous real Google proof remains separately attributed.

Tooling limitation: the approval helper requires literal READY, while repository instructions explicitly permit DEGRADED with source/compiler/test evidence. Record the actual result; never substitute a false READY or weaken the guard. Human approval is bound above independently of that helper limitation. Final independent reviewer will require a genuine frozen READY snapshot.
