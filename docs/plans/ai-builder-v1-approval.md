# AI Builder v1 approval

Plan ID/version: AI-BUILDER-v1, docs/plans/ai-builder-v1.md
Repository intelligence gate status: READY — original reviewed plan analysis; current implementation recheck DEGRADED (both indexes stale, health passed), refresh attempted once; source/compiler/browser checks required.
Indexed analysis reviewed: CodeGraph Projects/SiteHeader/SiteFooter/useGraphViewport/defaultSiteConfig and CocoIndex DSA flow; source verified before edits.
Approval status: APPROVED
Approver: Human user in this task
Approval timestamp or task reference: 2026-10-12, user message “Duyệt AI Builder và phases, triển khai roadmap và nội dung chặng 01–04, giữ nguyên các dự án cũ. Kiểm tra kỹ UI/UX desktop, mobile, tiếng Việt/Anh trước khi bàn giao, chưa deploy.”
Approved scope: Phase 1 read-only AI Builder roadmap at /projects; authored bilingual stages 01–04; previews 05–14; DSA-style graph/list and drawer, client/experience choice, session-only self-checks; preserve legacy catalog, URLs and work flows. Default/fallback navigation label AI Builder, plus legacy generic project labels in published navigation displayed as approved product name; custom labels retained. Local UI/UX and regression validation only.
Approved paths:
- `apps/web/src/features/Projects.tsx`
- `apps/web/src/features/AiBuilder*`
- `apps/web/src/components/SiteChrome.tsx`
- `packages/domain/src/studio-site.ts`
- `packages/domain/src/ai-builder-catalog.ts`
- `content/original/ai-builder/**`
- `tests/unit/ai-builder.test.ts`
- `tests/e2e/ai-builder.spec.ts`
- `docs/plans/ai-builder-v1*`
- `docs/evidence/ai-builder/**`
Required constraints: Preserve unrelated WIP and current shared brand tokens. No schema/persistence/provider calls/credentials/paid AI/dependencies/enrollment/autograding/certificates. Explicit unavailable states; self-check is not assessed progress. Desktop/mobile, VI/EN, both themes, keyboard and accessibility checks. No deploy, commit, push, database writes, emulator reset or shared runtime restart.
Explicit exclusions: Phase 2 persistence/review integration, full lessons 05–14, backend/auth/Firestore/storage, existing ProjectDetail/OwnProject behavior, DSA/shared viewport changes.
Delta approval required when: New dependencies, schema, API, backend, permissions or live publication are needed.

Visual refinement authorization, 2026-10-12: Human requested “clean như vậy có thể làm giống hết mức có thể tùy vào độ phù hợp ... map thì phải đẹp như vậy”, referring to the current DSA roadmap. Scoped delta: map-first layout with right overview, compact title, curved connections, DSA node treatment and existing viewport gestures; retain the true sequential prerequisites, all approved content, list alternative, old projects and no deployment. No changes to DSA or shared viewport source.

## Overview copy refinement

Human steering: “làm clean như dsa roadmap khong an nhieu tu giai thich lan man và gay rôi nhu hien tai”. Remove the overview hero and always-visible explanatory paragraphs; keep the map, concise controls and status legend. Move supplementary guidance into a closed disclosure. Preserve full stage lessons, availability semantics and existing projects. This is within the approved UI scope.

## Map-only refinement (supersedes view and experience controls above)

Human request with screenshots: “remove this”, “mình chỉ muốn giữ map thôi còn list mình muốn remove”, and “phần tool đang có dropdown bị sai và lệch”. Remove the entire About this roadmap disclosure, including its experience selector and explanatory copy. Remove List view and the Map/List switch. Keep the interactive map and its keyboard controls, search, phase filter, availability legend, lesson drawer and old projects. Replace the Tool dropdown with two directly selectable Claude Code / Codex buttons. Preserve the chosen tool's prompt/guidance behavior. No deployment or expansion of scope.

Keyboard correction within approved map-only/accessibility scope: keyboard focus must reveal offscreen map stages. The existing shared viewport has no pan API; keep that protected DSA implementation unchanged. A feature-local `AiBuilderViewport.ts` retains its gesture behavior and shares the exported zoom math, adding only focus panning. `BuilderMap` pans a focused node inside the visible canvas while preserving zoom. This intentionally duplicates the isolated gesture adapter rather than changing shared DSA behavior. Re-run all gesture, keyboard, locale/theme and browser checks; no new dependency, persistence, backend or public contract.
