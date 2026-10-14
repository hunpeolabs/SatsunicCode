# FEEDCODE-BRAND-001 — Rebrand SatsunicCode to Feedcode

Version: 1.1. Status: **APPROVED_LOCAL_IMPLEMENTATION**. Date: 2026-10-12 (user local date). Base commit: `d72dfb0605416752da8590206e33a932a673e9c0`. Existing dirty worktree is preserved. The subsequent human request to apply the reviewed identity to the existing site is recorded in `feedcode-brand-v1-approval.md`; it authorizes the listed local integration, not production mutations.

## Outcome and concrete review package

Replace the visible SatsunicCode identity with Feedcode across the existing website. Owner preferences: mint on a dark developer-oriented surface; slender, refined, memorable logo; domain `feedcode.me`. Reviewable proposal: `docs/design/feedcode-v1/index.html`, native SVG/PNG assets, social card, brand guide and content inventory. These isolated design documents do not modify application behavior.

## Repository intelligence brief

- Gate command: `python3 .ai/scripts/check-repository-intelligence.py`: READY; both tools installed, configured, current and healthy; indexed commit matches base.
- CodeGraph first: homepage → TrackSwitcher / DsaRoadmapPreview / PublicSiteConfig; SiteHeader / SiteFooter are called by App. PublicSiteConfig reads the public `current` document and falls back when unavailable. Targeted CodeGraph lookup for SiteChrome returned adjacent domain symbols, so the exact component was opened from source to verify its actual content.
- CocoIndex second: earlier brand/favicon plan, product-content review and catalog attribution plan. Prior approval is historical and is not approval for Feedcode.
- Source verified: `SiteChrome.tsx` has header/footer mark + split Satsunic/Code text; `index.html` has title/description/favicon; Assistant contains normal/hidden/development/unavailable brand strings; Studio and published content have separate chrome; roadmap/practice/reference pages contain authored-brand wording.
- Verified production UI by read-only browser: `https://satsuniccode.web.app/`; title, header/footer, DSA hero, coming-soon tracks and Ask Satsunic match the inspected branding. This is evidence of the current surface, not whole-product readiness.
- Domain: owner says they own `feedcode.me`; browsing could not access it. DNS, registrar identity, TLS and mapping remain NOT_VERIFIED. Do not infer that the domain is unowned or broken from this tool failure.
- Tooling: npm workspaces, React 19 / TypeScript / Vite, Firebase, Playwright, Vitest; declared Node >=22.12. Profiles: universal, typescript-javascript, frontend-html-css, web-app, visual-design, product-content; SEO/GEO when final metadata is integrated.

## Current execution and impact

App renders shared public chrome except code-workspace/Studio routes. Homepage loads public site config and retains the fallback catalog. Assistant handles draft preservation and provider unavailability. Studio and published routes load separate chrome. Theme, locale, editor choice, One Tap suppression and code drafts use existing `satsuniccode.*` browser namespaces. Firebase project/auth/storage identifiers and Google One Tap checks are bound to the existing project.

The gap is identity consistency, not functionality. Brand copy appears in multiple surfaces; a global search-and-replace would also alter compatibility identifiers and historical/licensed evidence. Risk is medium for public UI/metadata and high for a production domain transition. No schema/API/financial changes are required.

## Proposed implementation — exact boundaries

| File/path | Change | Preserved behavior |
| --- | --- | --- |
| `apps/web/src/brand.ts` (new) | Central name, family names and approved asset paths | No auth/config logic |
| `apps/web/src/components/Brand.tsx` (new) | Shared accessible light/dark symbol + outlined wordmark | Native home link and label |
| `apps/web/src/components/SiteChrome.tsx` | Feedcode mark/name/accessible home label in header/footer | Existing routes, dynamic config, compact header, community menu and account controls |
| `apps/web/src/features/Assistant.tsx` | Ask Feedcode in visible/accessibility/development/unavailable strings | Provider checks, draft/history semantics, send/hide/reopen and recovery |
| `apps/web/src/features/DsaRoadmap.tsx` | Visible Satsunic lesson labels → Feedcode | Work-in-progress meaning and graph behavior |
| `apps/web/src/features/PracticeCatalog.tsx` | Visible authored-brand wording → Feedcode | MIT attribution, reference-title and evaluator limits |
| `apps/web/src/features/ReferenceProblem.tsx` | Visible authored-brand labels → Feedcode | Original titles/licenses, unpublished status, editor/drafts and runner guards |
| `apps/web/src/studio/Studio.tsx` | Feedcode Studio entry and side/header wordmark | Access checks, navigation, module permissions |
| `apps/web/src/studio/PublicContent.tsx` | Shared Feedcode published-content brand | Publication/version/route behavior |
| `apps/web/src/styles.css` | Scoped brand/theme tokens, display type, shared chrome/logo sizing; preserve existing component layout | Status colors, contrast, body/control readability, reduced motion |
| `apps/web/src/studio/studio.css` | Match Studio brand/theme tokens | Current dense operator workflow/layout |
| `apps/web/src/features/Assistant.module.css` | Match assistant accent/surface tokens | Composer position, size and behavior |
| `apps/web/src/features/community/community.css` | Match its local theme token definitions | Company cards, forms, table density and data meaning |
| `apps/web/src/App.tsx` | Prefer dark only when no stored theme preference exists | Existing storage key and explicit light/dark preferences |
| `apps/web/public/brand/feedcode/**` (new) | Copy approved generated asset outputs | Keep old mark temporarily for rollback/cache compatibility |
| `apps/web/index.html` | Feedcode title/description, favicon/touch, theme color and OG/Twitter artwork | App entrypoint; no premature canonical domain |
| `tests/e2e/shared-layout.spec.ts`, `tests/e2e/assistant-routes.spec.ts`, `tests/e2e/assistant-adaptation.spec.ts` | Update only branded expectations if affected | Existing behavioral assertions |
| `tests/e2e/feedcode-brand.spec.ts` (new, bounded if existing tests lack coverage) | Regression of brand/accessible labels/theme preference/assets | No provider writes or synthetic readiness claims |
| `README.md` | Product name and current brand notes | Retain technical setup/project commands and historical facts |
| `docs/design/feedcode-v1/**`, `docs/evidence/feedcode-brand-v1/**` | Approved design, verification and handoff | Keep earlier evidence unchanged |

Before each protected edit, re-read the exact current file, check nested instructions and detect concurrent changes. Approval scope applies only to the listed changes, not all existing WIP in those files. Add no dependencies. If another branded public surface is found, record the delta and obtain approval before editing an unlisted protected module.

## Explicit exclusions and compatibility

Do not rename the repository directory, Git remote, npm workspace names, Firebase project, Functions/resources, buckets, security rules, OAuth project checks, API contracts, database objects, public route slugs, storage namespaces or draft owner keys. Do not rewrite archived plans, evidence, license notices or third-party attribution. No data migration, reseeding, runtime restart or provider activation. No changes to payment, authorization, consent, publishing approvals or operator permissions.

Preserve existing theme/locale/editor settings and anonymous/authenticated drafts. Rebrand affects identity; it does not make a provider, evaluator, interview capability or unreleased learning track available. External media/data cannot be relabeled as Feedcode-authored work.

## Domain transition — separate production stage

After local brand approval and validation, prepare a concrete domain configuration review for `feedcode.me` against the existing Hosting project. Inspect authenticated project/domain state, required ownership records, DNS authority and current records before proposing any writes. Include Hosting binding, TLS issuance, Firebase Auth authorized domain, exact Google OAuth origins where needed, canonical/OG URL, and old/new URL redirect strategy. A Hosting default subdomain cannot be assumed to support an automatic universal redirect; inspect platform behavior first.

Do not apply production DNS, OAuth, Hosting or deployment mutations from design approval alone. Obtain approval of the concrete release/domain procedure and execute only with verified access. Switch canonical URLs only when HTTPS and routes are verified on the new domain. Do not issue paid registry/domain purchases. Missing authority blocks only this stage.

## Validation, bad paths and rollback

1. Review approved plan hash/path list against actual diff and preserve concurrent WIP snapshots.
2. Typecheck, frontend build and existing relevant unit checks; update branded assertions rather than weakening behavior checks.
3. Browser verify header/footer, roadmap, reference workspace, community, account, published chrome, Studio and assistant. Cover VI/EN × dark/light at 390/768/1440, 200% zoom, keyboard focus and relevant unavailable/development/unauthorized states. No production mutations.
4. Verify small-size icons, asset MIME/dimensions, title/description/OG content, no unexpected external font requests, WCAG contrast and zero overflow. Verify legacy preference/draft compatibility and no changed schema/API/security rules.
5. Scan current runtime/public strings for old brand, manually classify allowed identifiers/attribution/history. Do not classify a partial string scan as exhaustive proof.
6. Complete product-content principles and selected quality profiles, then mandatory final-implementation-review. Fix within scope and repeat fresh review; record all cycles.
7. Use a scoped frontend artifact and its release evidence if/when production release is authorized. Existing backend/provider readiness remains independently gated.

Rollback restores only Feedcode implementation hunks/assets against the pre-change snapshot; never reset the dirty checkout. Keep the existing Firebase/data/storage identities. Domain rollback depends on captured original DNS/Hosting/OAuth values and the approved release procedure. Published domain cutover is not inferred from a successful local build.

## Alternatives and trade-offs

- Name/logo only: smallest change but fails the owner's complete website branding goal.
- Mint identity with preserved layouts (recommended): clear visible change with contained behavioral risk; some CSS colors are currently duplicated and must be reconciled within the approved token scope.
- Rebuild the website or rename all technical identities: much wider risk, unnecessary for the requested outcome and excluded.

## Approval requested

Approve FEEDCODE-BRAND-001 v1.1 **local identity integration only**: slender f/ logo, lowercase wordmark, mint/obsidian with light support, existing VI/EN wording and functional states, all listed branded public/Studio surfaces, metadata/assets, and dark default for visitors with no saved preference. Production deployment and `feedcode.me` domain cutover require their concrete procedure to be reviewed separately. Persist the human answer in a tracked approval record with approver, task reference, approved paths and constraints before implementation.
