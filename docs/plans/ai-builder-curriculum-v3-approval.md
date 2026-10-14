Plan ID/version: AI-BUILDER-CURRICULUM-v3
Repository intelligence gate status: READY — Current/healthPassed CodeGraph and CocoIndex, then structural/semantic source lookup
Approval status: APPROVED
Approver: Human user in this task
Approval timestamp or task reference: 2026-10-13 latest human message after delivery of docs/research/ai-builder-claude-howto/integration-plan.md: “Hardness loop review thêm tất cả vào ai builder / Thêm review đánh giá kiểm chứng chất lượng tính dsasfy đủ cho đên khi nâng cấp toàn bộ bộ này xong vào ai builder”.
Approved scope: The researched R1/R2/R3 curriculum package integrated into AI Builder with iterative review and verification, concretized in docs/plans/ai-builder-curriculum-v3.md. R3 uses an isolated synthetic local SQLite capstone to teach the eight objectives without changing Feedcode backend/Firestore or shared Firebase runtimes.
Approved paths:
- `content/original/ai-builder/**`
- `apps/web/src/features/AiBuilderRoadmap.tsx`
- `apps/web/src/features/AiBuilderRoadmap.css`
- `packages/domain/src/ai-builder-catalog.ts`
- `scripts/build-ai-builder-lab.mjs`
- `apps/web/public/downloads/ai-builder-lab.zip`
- `tests/unit/ai-builder.test.ts`
- `tests/unit/ai-builder-v3.test.ts`
- `tests/e2e/ai-builder-v3.spec.ts`
- `tests/e2e/ai-builder.spec.ts`
- `docs/plans/ai-builder-curriculum-v3*.md`
- `docs/evidence/ai-builder/curriculum-v3/**`
Constraints: Preserve clean map topology, phases, prior legacy projects and peer fallback/identity work. No dependencies, app backend/schema/auth/rules/CI changes, paid model/provider requests, global tool settings, production writes, deploy, commit or push. Native-client execution remains unverified unless actually observed. The archive is regenerated from its approved sources.
