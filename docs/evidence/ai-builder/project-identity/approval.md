# Project work identity — approval

Plan ID/version: AI-BUILDER-PROJECT-IDENTITY-v1, docs/evidence/ai-builder/hardening/project-identity-plan.md
Repository intelligence gate status: READY — current healthy CodeGraph and CocoIndex; queried in order and current source verified on 2026-10-13.
Approval status: APPROVED
Approver: Human user in task 01a1356a-a87a-7ac2-ada9-170b02737beb
Approval timestamp or task reference: 2026-10-13 client date; exact user “apporoved” replying to the prior hardening handoff requesting the compatible work-key fix and14node/lab integration.
Approved scope: Implement the reviewed identity plan only in this chat. Preserve short publication keys; use full-ID SHA256 keys for long IDs; canonical-first verified legacy reuse; reject mismatches/read errors; cancel stale account/publication selection; verify local UI→callable→DB behavior.
Approved paths:

- `packages/domain/src/studio-projects.ts`
- `apps/web/src/features/Projects.tsx`
- `tests/unit/studio-phase2.test.ts`
- `tests/e2e/studio-hardening.spec.ts`
- `docs/evidence/ai-builder/project-identity/**`
Required constraints: Preserve legacy progress/submissions/history/receipt and all unrelated WIP; no backend/schema/auth/Rules/index/dependency/production data migration, service activation, deploy, commit or push; do not reset or restart shared runtime. Preserve the clean map and existing recovery boundary.
Coordination: User explicitly requested cross-chat synchronization. Curriculum, roadmap, ZIP, AI Builder tests and CONTENT-v2 ledger remain owned by chat01a13512-df3b-7dd1-81da-4c5fe1d0bdd5. This chat owns only the four source/test paths above and separate evidence; browser/private emulator queue is managed by chat01a132f1-b394-78e1-8250-61799dcecb5a.
Delta approval required when: Scope, persisted backend contracts, migration, dependencies or live release work changes materially.
