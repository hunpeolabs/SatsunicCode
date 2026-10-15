# AI Builder content v2 — implementation approval

Plan ID/version: AI-BUILDER-CONTENT-v2, docs/plans/ai-builder-content-v2.md
Repository intelligence gate status: READY — both indexes current/healthy after one refresh on 2026-10-13; CodeGraph queried first, CocoIndex second; source verified.
Approval status: APPROVED
Approver: Human user in this task
Approval timestamp or task reference: 2026-10-13 client date; exact user message “approved” responding to the proposed 14-node/lab integration and reviewed preview at http://127.0.0.1:5193/.
Approved scope: Integrate reviewed original bilingual curriculum for all fourteen AI Builder nodes, downloadable synthetic local Mini Helpdesk starter and stage-aware prompts. Validate actual drawer/map, desktop/mobile, VI/EN, themes, keyboard, browser and regression behavior. Nodes 13/14 remain optional.
Approved paths:

- `content/original/ai-builder/**`
- `packages/domain/src/ai-builder-catalog.ts`
- `apps/web/src/features/AiBuilderRoadmap.tsx`
- `apps/web/src/features/AiBuilderRoadmap.css`
- `scripts/build-ai-builder-lab.mjs`
- `apps/web/public/downloads/ai-builder-lab.zip`
- `tests/unit/ai-builder.test.ts`
- `tests/e2e/ai-builder.spec.ts`
- `docs/plans/ai-builder-content-v2*`
- `docs/evidence/ai-builder/content-v2/**`
  Required constraints: Preserve current clean map-only layout, phases/IDs/positions/prerequisites, tool buttons and five tabs, DSA/shared viewport, legacy project catalog/detail/workflows and all unrelated WIP. No dependency/schema/backend/auth/rules changes, progress persistence/autograding/certificates, paid provider execution, production writes, deployment, commit or push. Do not restart/reset shared runtime/emulators. Generate ZIP from source; never modify generated archive directly.
  Explicit exclusions: Real auth/database/MCP/model integration, production-readiness claims, legacy project identity/data migration and hardening proposals, shared shell/global style/DSA edits.
  Delta approval required when: Material changes beyond these paths/behaviors, dependencies, backend/schema/provider/public API or release work are needed.
