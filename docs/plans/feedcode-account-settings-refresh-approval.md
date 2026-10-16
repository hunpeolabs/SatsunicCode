Plan ID/version: FEEDCODE-ACCOUNT-SETTINGS-V1
Repository intelligence gate status: DEGRADED — stale indexes; health checked and source verified under repository fallback policy
Approval status: APPROVED
Approver: Human user in this chat
Approval timestamp or task reference: 2026-10-15 user message "Aproved" plus happy/bad case, performance, network and function-call handling
Approved scope: docs/plans/feedcode-account-settings-refresh-v1.md and its scoped resilient-read refinement
Approved paths:
- `apps/web/src/features/Account.tsx`
- `apps/web/src/features/learner/**`
- `apps/web/src/components/SiteChrome.tsx`
- `apps/web/src/styles.css`
- `tests/e2e/account*.spec.ts`
- `tests/e2e/shared-layout.spec.ts`
- `tests/e2e/mobile-navigation.spec.ts`
- `tests/e2e/profile.spec.ts`
- `tests/e2e/progress.spec.ts`
- `tests/unit/account*.test.ts`
- `docs/plans/feedcode-account-settings*`
- `docs/evidence/account-settings-refresh-v1/**`
Constraints: Preserve shared work; no deployment, schema, authentication, backend, dependency or release changes. No fabricated metrics. Shared learner-resource reliability changes opt in only on account pages. Mutation receipt behavior remains unchanged. Static approval validator's READY-only check conflicts with the higher-level DEGRADED fallback; do not forge readiness or change the validator.
