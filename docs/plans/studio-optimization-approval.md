# SATSCODE-STUDIO-OPT-v1

Plan ID/version: SATSCODE-STUDIO-OPT-v1
Repository intelligence gate status: READY
Approval status: APPROVED
Approver: Human user in current chat
Approval timestamp or task reference: 2026-10-10 user message "Duyệt SATSCODE-STUDIO-OPT-v1, triển khai luôn. Sửa đủ 4 lỗi, tối ưu UI và hiệu năng theo kế hoạch"
Approved scope: The concrete plan in /private/tmp/studio-pages-review/review.md: four correctness findings; overview queue-first and recent five; four-step grouped access form; cleaner shared forms/tables; permission-aware deferred reads in Operations/Assets/Access/Interviews; measured route splitting and account-scoped shared read-only labels/capabilities. Preserve existing backend policies and contracts. Add semantic regression cases, retain existing E2E assertions and deadlines, rerun Firefox/WebKit and review.
Approved paths:
- `apps/web/src/studio/**`
- `apps/web/src/features/Projects.tsx`
- `apps/web/src/App.tsx`
- `tests/unit/studio*.test.ts`
- `tests/e2e/studio*.spec.ts`
- `docs/plans/studio-optimization-approval.md`
Constraints: Preserve unrelated WIP. No dependencies, backend grant/policy changes, DB schema/migration/aggregation/retention changes, production action, deploy, commit or push. Local synthetic emulator tests only; do not reset shared Firestore or Storage. Shared frontend remains localhost5173. No fabricated speed, provider, VoiceOver or production claims.

Implementation impact: React19/TypeScript7/Vite8/Firebase12, Node22, Playwright1.63. Native web controls; universal, TypeScript/JavaScript, frontend HTML/CSS, web-app, visual-design and product-content profiles. Identity keys reset only confirmed navigation, queue cursors reset on scope change; shared locale resolver preserves draft blockers. Lazy reads retain mounted form state and command receipts; metadata context is UI-only and live authorization remains backend-owned. Rollback is source-only revert of this task's changes, never DB restore. Existing worktree is dirty and snapshotted for task diff. Indexes current before edits, bounded source verifies critical contracts.
