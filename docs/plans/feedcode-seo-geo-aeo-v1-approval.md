# Full V1 implementation approval

Plan ID/version: FEEDCODE-SEO-GEO-AEO-V1 / full-scope delta, 2026-10-14
Repository intelligence gate status: DEGRADED — stale indexes; source verification authorized by repository fallback policy
Approval status: APPROVED
Approver: Human user in this task
Approval timestamp or task reference: User reply “Approved” following the full V1 renderer/locale scope request in this conversation

Approved scope: Local implementation and tests of docs/plans/feedcode-seo-geo-aeo-v1-full-scope.md, together with its base plan. One public read-only Firebase HTML/discovery renderer, shared public projections and route policy, EN/VI URLs, Hosting/build/release integration, and proportional verification.
Constraints: Preserve concurrent work, Firebase identity/access controls and Practice navigation suppression. No production deployment, DNS edit, IAM/credentials grant, private data export, new dependency or runner refactor authorized.

Approved paths:
- `packages/domain/src/discovery/**`
- `functions/src/discovery/**`
- `functions/src/index.ts`
- `firebase.json`
- `apps/web/src/seo/**`
- `apps/web/src/components/SeoHead.tsx`
- `apps/web/src/App.tsx`
- `apps/web/src/i18n.tsx`
- `apps/web/src/locale-preference.ts`
- `apps/web/src/main.tsx`
- `apps/web/src/studio/PublicContent.tsx`
- `apps/web/src/studio/ContentView.tsx`
- `apps/web/src/studio/PublicSiteConfig.tsx`
- `apps/web/src/features/AiBuilderRoadmap.tsx`
- `apps/web/src/features/Projects.tsx`
- `apps/web/src/features/DsaRoadmap.tsx`
- `apps/web/src/features/Homepage.tsx`
- `apps/web/src/features/Companies.tsx`
- `apps/web/src/features/CompanyDetail.tsx`
- `apps/web/src/features/Salaries.tsx`
- `apps/web/index.html`
- `apps/web/vite.config.ts`
- `apps/web/package.json`
- `scripts/*discovery*.mjs`
- `scripts/production-config.mjs`
- `scripts/release/package.mjs`
- `scripts/release-gate.mjs`
- `.github/workflows/release.yml`
- `tests/unit/seo-*.test.ts`
- `tests/e2e/seo-*.spec.ts`
- `tests/e2e/feedcode-brand.spec.ts`
- `tests/release/discovery.test.mjs`
- `tests/integration/seo-*`
- `docs/plans/feedcode-seo-geo-aeo-*`
- `docs/evidence/seo-geo-aeo-2026-10-14/**`

The legacy approval validator requires READY while the current repository intelligence policy permits DEGRADED. This record reports actual state; it does not falsify READY or change the guard.

## DNS verification delta approval

Direct human reply on 2026-10-14: “Cho phép thêm TXT và Verify”. Authorized exactly one TXT record for feedcode.me at @ with value google-site-verification=rx2JlxR3Bv413rZek-M6eRaDHwDgOorCUVDIrbFjoPc and Google Search Console Verify. No other DNS, delegation, IAM or deployment action is authorized by this delta.
