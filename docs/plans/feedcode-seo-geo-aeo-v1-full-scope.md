# FEEDCODE-SEO-GEO-AEO-V1 — complete release scope

Date: 2026-10-14. Supplements `feedcode-seo-geo-aeo-v1.md` after the user requested one complete V1, not a minimal first slice. The existing plan's local application/metadata/test work is authorized by that reply. The material renderer and locale delta below requires approval under the original plan's explicit boundary.

## Meaning of complete V1

One acceptance package must cover all route families, public content states, both supported languages, metadata, raw HTML, sitemap/robots, structured data, crawlable learning content, canonical/alias behavior, private route exclusion, real HTTP errors, performance/accessibility regressions, Search Console and release readback. No required item is silently deferred to V2. A dependency marked BLOCKED remains part of V1 and prevents a claim of complete release readiness.

No implementation can guarantee permanent correctness, search indexing/ranking or AI citations. New published content must flow through shared rules and automated release checks to minimize later manual SEO edits.

## Required architecture delta

The old plan permits bounded SSG but explicitly excludes new backend infrastructure and a broader locale URL migration without a delta. Static Firebase files cannot alone provide query-dependent Vietnamese HTML, live published-content status, immediate withdrawal handling and authoritative dynamic 404/503 responses. Keeping a wildcard SPA rewrite would leave the original problems open.

Recommended: retain Firebase Hosting, add one narrowly scoped public HTTP function, `publicDiscovery`, for HTML and dynamic discovery documents. Serve fingerprinted static assets directly from Hosting. Render both humans and crawlers from the same public content contract; never branch on user agent. Do not add a framework or runtime dependency.

### Exact change surface

- `packages/domain/src/discovery/*`: pure route classification, deterministic locale/canonical rules, safe public document projections, metadata and structured-data policy. No private collection imports.
- `functions/src/discovery/*`, `functions/src/index.ts`: bounded GET/HEAD HTTP handler, rendering, public Firestore adapters, sitemap pagination, response/cache policy, integration with existing Firebase exports.
- `firebase.json`: static asset delivery plus explicit HTTP function rewrites. Public/private/invalid route policies must be verified under the Hosting emulator. No pinTag shortcut that would unexpectedly deploy functions with a Hosting-only command.
- `apps/web/src/seo/*`, `SeoHead.tsx`, `App.tsx`, `i18n.tsx`: raw/client parity, URL-directed language, public metadata lifetime, state-aware cleanup, locale links preserving user's current route and unsaved-work cancellation.
- `PublicContent.tsx`, `ContentView.tsx`, `PublicSiteConfig.tsx`, community public readers: use only validated public projections and truthful loading/missing/failed/published states. Keep the interactive app and map layout.
- `AiBuilderRoadmap.tsx`, `Projects.tsx`, public curriculum modules: stable readable learning URLs and crawlable links for actual original content. No mass keyword pages, fictional authority signals or restored Practice navigation.
- `scripts/generate-public-discovery.mjs`, build configuration, release package/source contracts and `.github/workflows/release.yml`: deterministic shell/asset manifest binding, verify generated output and public function inventory, artifact parity and rollback checks. Preserve existing admission gates.
- SEO unit, HTTP integration/rules, browser and release regression tests; the existing zero-canonical assertion is replaced by the approved canonical contract.

### Data and privacy boundary

Only data already public under current rules may enter HTML: validated `publicSiteConfig/current`, `publicStudioContent`, selected `publicStudioVersions` where existing public routing requires them, and `companies` with `publicationState === PUBLISHED`. DSA reference/workspace availability remains independently governed. Public review/salary facts require explicit field projections and existing publication/privacy thresholds; no raw contribution, user, profile, draft, submission, moderation, private test-bank, token or identifier export.

Admin SDK reads bypass rules, so HTTP adapters must enforce the same public conditions with an allowlist and negative tests. Unknown content and dependency failure are different: authoritative missing → 404; transient failure → 503/no-store, not a fabricated empty catalog or permanent 404. Never reflect arbitrary query input into title, canonical or schema. Bound pages/reads/output size, timeout and concurrency; do not expose arbitrary Firestore selectors.

### Languages and URLs

Use the existing `?lang=vi` / `?lang=en` content convention across public routes; no wholesale `/en` or `/vi` migration. The primary URL without `lang` is English. Vietnamese public pages have self-canonical `?lang=vi`, and valid reciprocal alternates are emitted only when actual translated content exists. `?lang=en` normalizes to the primary canonical. Explicit URL language wins over local preference. Private app preferences remain available. Tracking/filter/graph-state parameters do not create indexable duplicate pages; meaningful lesson identity is retained.

### Content lifecycle and sitemap

One resolver determines published eligibility, canonical, title, language, public text and links. Sitemap uses the same resolver and bounded pagination, not a manually maintained list. Publish/revise/withdraw must update public HTML and sitemap without rebuilding the whole frontend. No unverified lastmod values. Historic versions are excluded by default and only canonicalized when a verified mapping exists.

### Rendering, cache and release binding

Public documents use a non-personalized asset-shell manifest from the same candidate. Do not send authentication state, consent state or user data to the renderer. Use conservative cache lifetimes and a bounded withdrawal stale window; document the exact choice. Errors and private shells are no-store/noindex. Public assets retain immutable cache behavior. Fail closed on shell/backend version mismatch. Verify rollback restores compatible HTML, assets and response policy.

### Search Console and DNS

Property feedcode.me is initialized but unverified. Complete the existing TXT flow with the domain owner; do not grant Google management of all GoDaddy DNS. Submit sitemap only after valid XML is publicly deployed, then verify Google fetch and representative URL Inspection results. An indexing delay is reported as pending, not completed. Creating the property cannot itself prove indexing or AI visibility.

## Full V1 acceptance matrix

| Area | Must be evidenced before complete claim |
| --- | --- |
| All route families | Every declared route assigned public/private/excluded/invalid policy; concrete dynamic fixtures plus current public records inventory where access permits |
| Raw vs rendered | Main content, links, title/description/canonical/schema agree, including direct load and client transitions |
| Languages | EN/VI URL determinism; self-canonical and reciprocal hreflang only for real translations; no wrong-language metadata |
| Status and crawl | True unknown/withdrawn status, retryable 503, noindex on workflow/error shells, valid robots/XML and safe query normalization |
| GEO/AEO content | Actual explanations/examples/primary references discoverable; accurate entity and authorship provenance; no unsupported promises/ratings/certifications |
| Privacy/security | Negative fixtures for every private collection/field, script injection, malicious URLs, response bounds, public authorization equivalence and cache isolation |
| Publication lifecycle | Publish/revise/withdraw, version links, pagination, stale data, retry/timeout, invalid content, provider failure |
| Product language | Changed string/state inventory and all eight principles, verified in EN/VI narrow/wide views |
| Regression | Navigation, map interaction, Practice suppression, authentication, analytics consent, public data loading and private deep links preserved |
| Build/release | Typecheck, focused/full affected tests, isolated production build, Hosting-compatible HTTP tests, immutable source/artifact binding, existing release gates and rollback |
| External | DNS verification, valid deployed sitemap, Google readback/URL inspection; field performance and indexing reported with their actual observation windows |
| Final review | No unresolved critical/high in-scope findings; current review cycle and explicit residual limitations |

## Required decision

Approve this full V1 delta to add the public read-only Firebase HTTP renderer, existing-query-based EN/VI URL contract, and their hosting/build/release integration. This authorizes local implementation and tests only. Deployment, DNS modification, credentials/IAM grants and production data writes are not implied. A separate release authorization remains the final step after the tested candidate is reviewable.
