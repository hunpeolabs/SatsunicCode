# FEEDCODE-BRAND-001 v1.1 — local application approval

Plan ID/version: FEEDCODE-BRAND-001 v1.1
Repository intelligence gate status: READY — initial analysis verified both indexes; latest post-design metadata is DEGRADED, with bounded source verification permitted by repository policy.
Approval status: APPROVED
Approver: Human user in current chat
Approval timestamp or task reference: 2026-10-12; task 01a132d9-b654-7342-9496-4cd3947f0987; user message after viewing the concrete mint design: "thêm vào apply vào website hiện có không phải tạo riêng"
Approved scope: Apply the reviewed mint/obsidian slender f/ Feedcode identity to the existing application, following docs/plans/feedcode-brand-v1.md v1.1. Rebrand public and Studio chrome, assistant and authored-exercise wording, shared theme colors, browser metadata and approved assets. Honor saved theme preferences, preserve layouts and all existing behavior. Domain feedcode.me is the owner-supplied brand destination, not evidence of a completed cutover.
Approved paths:
- `apps/web/src/brand.ts`
- `apps/web/src/components/Brand.tsx`
- `apps/web/src/components/SiteChrome.tsx`
- `apps/web/src/features/Assistant.tsx`
- `apps/web/src/features/DsaRoadmap.tsx`
- `apps/web/src/features/PracticeCatalog.tsx`
- `apps/web/src/features/ReferenceProblem.tsx`
- `apps/web/src/studio/Studio.tsx`
- `apps/web/src/studio/PublicContent.tsx`
- `apps/web/src/styles.css`
- `apps/web/src/studio/studio.css`
- `apps/web/src/features/Assistant.module.css`
- `apps/web/src/features/community/community.css`
- `apps/web/src/App.tsx`
- `apps/web/public/brand/feedcode/**`
- `apps/web/index.html`
- `tests/e2e/shared-layout.spec.ts`
- `tests/e2e/assistant-routes.spec.ts`
- `tests/e2e/assistant-adaptation.spec.ts`
- `tests/e2e/feedcode-brand.spec.ts`
- `README.md`
- `docs/design/feedcode-v1/**`
- `docs/evidence/feedcode-brand-v1/**`
- `docs/plans/feedcode-brand-v1.md`
- `docs/plans/feedcode-brand-v1-approval.md`
Constraints: Preserve concurrent WIP and source-only rollback. No dependencies, Firebase/project/resource rename, backend/auth/rules/API/data changes, browser storage namespace migrations, provider activation, remote font, runtime resets, production DNS/OAuth/deployment mutations, commit or push. Retain unavailable/development states and required attribution. Validate real existing application, not only the isolated proposal.
