# Feedcode SEO / GEO / AEO — local release plan v1

Status: PLAN_READY, implementation approval pending. Date: 2026-10-14.
Canonical production origin confirmed by the user: `https://feedcode.me`.
Baseline: latest local working files, including uncommitted work; HEAD `6af34c133f01e566d25f0cd0142cc2e4c3eea3df` alone does not identify this candidate.
Evidence: `docs/evidence/seo-geo-aeo-2026-10-14/`.

## Decision

The current local candidate is **NOT_READY for SEO/GEO/AEO release acceptance**. Keep Firebase Hosting and the existing React/Vite app. Introduce one public discovery contract shared by raw HTML generation, client metadata, robots, sitemap and checks. Do not change Firebase identity, authentication, authorization, databases or runner execution.

This is a review and proposed implementation plan, not evidence that fixes were implemented. The deployed site is an older release and is used only as a deployment-gap baseline. No application or infrastructure files were edited by this audit.

## Repository intelligence and boundaries

CodeGraph and CocoIndex installed and healthy but stale against the changing worktree. One refresh completed, and the subsequent gate remained DEGRADED. Structural and semantic queries were used as navigation hints; critical findings were verified in source and a fresh isolated build. The checked-in repository-map/build-test documents are generic placeholders.

Observed stack: React 19.3, React Router 7.18, Vite 8.3, TypeScript 7, npm workspaces, Firebase Hosting SPA rewrites. Source contains 24 route declarations/patterns. The manifest freezes 14 relevant files, not all repository files. 133 tracked paths were already modified at the initial bounded status check; other tasks can keep changing the checkout.

The audit covers route architecture, metadata, crawl controls, localization, content discovery, publication boundaries, hosting and search release evidence. It does not claim a full review of every exercise, company/review/salary record, public Studio version, security control or backend release gate. Dynamic published records were not exported or exhaustively enumerated.

## Findings

| ID / severity | Current evidence | Effect | Proposed correction and acceptance |
| --- | --- | --- | --- |
| F1 / High | `apps/web/index.html:6-37` supplies one title/description; no canonical, og:url or JSON-LD. Six local rendered routes retain the same title; all lack canonical. | Weak page identity, ambiguous duplication and generic search/share previews. | Central route metadata with stable Feedcode entity IDs and canonical feedcode.me origin; raw/build/client parity; accurate unique descriptions, safe JSON-LD escaping and removal of stale metadata on navigation. |
| F2 / High | `apps/web/index.html:40`, `src/main.tsx` and fresh Vite build contain an empty root; content is mounted by JS. | Search rendering is dependent on JS and data availability; non-rendering retrieval clients see no main content or navigation. This does not prove Google cannot index it. | Generate meaningful public HTML from the same public data/content sources, with accessible links and safe client enhancement. Never snapshot a signed-in session or user-specific content. |
| F3 / High | No robots.txt or sitemap source exists in `apps/web/public`; `firebase.json:5` rewrites every missing path to index.html. All 14 live probes, including robots/sitemap and an unknown URL, returned identical 964-byte HTML, HTTP 200. | Invalid sitemap endpoint and soft-404 risk; no explicit discovery policy. | Generate real text robots and XML sitemap, ensure correct MIME types; classify public/private/invalid routes and return genuine 404 for unknown URLs without breaking valid deep links. Verify using Firebase-compatible hosting behavior, not Vite preview alone. |
| F4 / High | `App.tsx:97-115` applies noindex only for account/progress/settings after JS. Local `/studio` and unknown route have no robots directive. | Administrative, workflow and error shells can be treated as index candidates. No private-data disclosure was demonstrated. | Early HTTP/raw noindex for private/workflow routes; rendered fallback parity; maintain backend authorization. Allow crawlers to observe noindex instead of relying on a robots disallow alone. |
| F5 / Medium | `i18n.tsx:15-41` selects locale from localStorage; published content separately honors `?lang=`. In the local browser, Vietnamese `/projects` retains English description and the same URL; no hreflang. | Locale selection, document language, content and metadata can disagree; alternate language discovery is undefined. | First release: declare English as indexable default and preserve Vietnamese preference without emitting fictitious alternates. A complete bilingual URL scheme requires a separate bounded locale delta before hreflang. |
| F6 / High for requested GEO/AEO breadth | AI Builder lessons/sources are primarily exposed through stage buttons/dialog tabs; DSA topic buttons open query-state dialogs. `NavigationLink.tsx` intentionally suppresses Practice links. | Useful original lessons and references are not reliably discoverable as stable documents. | Preserve the map and intentional Practice suppression. Add source-derived, readable public learning summaries and real links for approved AI Builder content, with canonical handling of stage/filter state. Do not silently reintroduce Practice links or mass-index reference-only exercises. |
| F7 / Medium | `index.html:21` points OG image at satsuniccode.web.app despite selected feedcode.me origin. Live still uses SatsunicCode branding, local uses Feedcode. | Inconsistent publisher/domain signals and a release-baseline mismatch. | Use feedcode.me for canonical/social identity; verify actual image delivery and decide alias-host redirect/canonical policy before deployment. Keep Firebase authDomain and internal IDs intact. |
| F8 / Medium | `tests/e2e/feedcode-brand.spec.ts:141` explicitly expects zero canonical elements; no SEO-specific gate found in inspected release gate/workflow/core. | A correct canonical implementation would break an old test, while existing release checks do not visibly cover this SEO contract. | Update that assertion in approved scope, add route/HTML/404/noindex/XML/locale/schema regression checks, wire a bounded SEO check into the existing release evidence process. Preserve all existing release controls. |
| F9 / Release blocker | Search Console domain property initialized; Google requests DNS ownership verification. No success receipt or sitemap acceptance exists. | Search Console setup is incomplete; impressions, indexing and Google-selected canonical are unavailable. | Add the exact public verification TXT through the domain owner, verify ownership, then submit the real deployed sitemap and inspect representative URLs. |
| F10 / Release blocker | `./node_modules/.bin/tsc --noEmit` fails with three TS18048 diagnostics at `functions/src/execution/vercel-sdk-session.ts:166` (`observed` / `observed.session` possibly undefined). | The current local checkout does not pass the repository TypeScript check despite a successful frontend bundle. | Resolve in the current runner workstream or obtain a scoped delta; rerun typecheck before release. No runner implementation was changed by this audit. |

## Positive evidence and content integrity

Local branding is Feedcode. Visible home and AI Builder headings render. AI Builder has 14 stages and useful source/reference handling; `AiBuilderRoadmap.tsx:718-797` includes official references, a checked date and a disclaimer that provider certificates are not awarded. Preserve those qualifications. The lesson preview supplies explanations, examples and boundary cases. Existing Practice reference/work-in-progress language must not become a claim of available production grading.

Do not fabricate author names, reviews, ratings, credentials, prices, statistics, completion dates or course certification. Use WebSite/Organization identity only from confirmed public facts; use LearningResource/BreadcrumbList only where corresponding visible content exists. Do not promise Google rich results. No broad factual validation of all lesson citations or community records was performed.

## Route disposition for implementation

| Family | Proposed release intent |
| --- | --- |
| `/`, `/roadmaps`, `/roadmaps/dsa`, `/projects` | Public, useful HTML, route-specific metadata and self-canonical URLs. `/roadmaps` also includes a published catalog; do not blindly redirect it to `/roadmaps/dsa`. |
| `/roadmaps/:trackSlug`, `/learn/:lessonSlug`, `/projects/:projectSlug` | Include only independently resolved, published, substantive records. Preserve Coming Soon routes for users; exclude thin placeholders from sitemap. Missing content returns real 404; transient backend failure must not permanently remove published URLs. |
| `/practice`, `/practice/:challengeSlug` | Preserve current direct routing and intentional navigation suppression. Exclude from initial sitemap/index expansion until publication and runner/content readiness are evidenced. No SEO-driven execution-policy change. |
| `/published/:versionKey` | Immutable historical content: default excluded from sitemap. Determine current canonical only from verified publication mapping; do not guess slug/revision relationships. |
| `/companies`, `/companies/:companyId`, `/salaries` | Public community surfaces, but no fabricated aggregate ratings or salary claims. Add only valid, published, non-sensitive records with meaningful visible content and moderation provenance. |
| `/account/*`, `/account/access`, `/settings`, `/progress`, `/studio`, `/admin`, `/org`, `/interview-board`, `/community/contributions`, `/community/moderation` | Workflow/private surfaces: noindex and exclude from sitemap; preserve current access checks and deep links. |
| Unknown routes, invalid/unpublished IDs | Appropriate 404/410 only when authoritative; noindex error page, no sitemap inclusion. |
| Tracking, stage, filter and topic parameters | Canonicalize non-content state; retain parameters that genuinely select distinct published content/language. No bulk query-variation pages. |

## File-by-file implementation plan

1. Add `apps/web/src/seo/route-policy.ts` and `apps/web/src/seo/site-identity.ts`: canonical origin, explicit route classification, query normalization, public metadata allowlist and publication eligibility. No inferred production capability claims.
2. Add `apps/web/src/components/SeoHead.tsx`; integrate with `App.tsx`. Replace fragmented robots handling with one owner; synchronize title/description/canonical/OG/Twitter/JSON-LD on direct entry and navigation. Handle loading, absent, invalid, failed and withdrawn content distinctly.
3. Update `apps/web/index.html` default identity and feedcode.me image URL. Add a content-derived prerender entry `apps/web/src/seo/render-public.tsx` and build generator `scripts/generate-public-discovery.mjs`; wire through `apps/web/package.json`/`vite.config.ts` only as needed. Prefer existing React tooling; dependency additions require a concrete delta.
4. Generate public HTML and sitemap from actual approved public content. Initial finite slice is home/roadmaps/DSA/AI Builder, followed by explicit published-content manifest integration. Generate robots.txt, sitemap.xml and 404.html from source; never hand-edit generated dist files. Do not export private Firestore collections or depend on live personal sessions during builds.
5. Update `firebase.json` to serve generated routes/assets and private route shells, applying noindex where required and removing the universal unknown-path success response. Before choosing exact rewrites, prove that dynamic published routes remain reachable; if Firebase static hosting cannot fulfill dynamic status semantics, return a focused server-renderer delta for approval rather than silently adding backend infrastructure.
6. Review `AiBuilderRoadmap.tsx`, `Projects.tsx`, `DsaRoadmap.tsx` and the public curriculum catalog for crawler-visible original summaries/links without changing map layout or Practice suppression. Respect the Product Language Gate for every changed string/state. Do not widen this into curriculum rewrites.
7. Use publication metadata from `PublicContent.tsx`, `ContentView.tsx` and public domain contracts only after validating publication status, locale, revision, withdrawals and safe fields. Define cache invalidation and empty/error behavior. Do not alter public database schemas in this phase.
8. Add `tests/unit/seo-route-policy.test.ts`, `tests/e2e/seo-discovery.spec.ts`, and `scripts/verify-public-discovery.mjs`; revise the old zero-canonical assertion in `feedcode-brand.spec.ts`. Integrate SEO evidence with existing `.github/workflows/release.yml`/release checks as an additive check, never weakening their admission policy.
9. Record Product Content review, schema/HTML/XML outputs, source/artifact hashes, desktop/mobile EN/VI navigation proof, and final review cycles. Only after local acceptance prepare a separate scoped deployment candidate and rollback plan.

## Acceptance and regression strategy

- Raw built HTML includes meaningful heading/body/navigation for each indexable route, one canonical and matching metadata; rendered content agrees. Client transitions never retain another route's robots/schema.
- Validate absolute HTTPS canonical graph, reserved characters, fragments, tracking filters, malicious URLs and safe JSON-LD serialization (`</script>` included).
- Sitemap includes only published, indexable, self-canonical 200 URLs; excludes private, invalid, historical and placeholder routes; uses factual lastmod only when known.
- Robots is text/plain and references feedcode.me sitemap; sitemap is valid XML, not a SPA shell. Unknown URL is a real 404 under Hosting behavior.
- Auth, access, analytics consent, locale preference, map interactions, publication reads and intentional Practice suppression remain covered. Public SEO HTML must never embed user-specific or private data.
- Test direct loads, SPA navigation, back/forward, language switch, unknown locale, missing/withdrawn content, failed data load, private→public and public→private transitions, narrow viewport and keyboard access.
- Typecheck, focused unit tests, production build, Hosting-compatible HTTP tests, rendered browser checks and current review all pass for the same source snapshot. Run full backend/rules/provider release checks in their existing governed release lane; this audit does not replace them.
- Production readback after separately authorized deployment: HTTPS/alias redirects, headers/HTML parity, image/asset availability, valid robots/sitemap, representative URL Inspection; field performance and indexing remain measured separately.

## Search Console setup and ownership

The domain property `feedcode.me` was initiated under the currently signed-in Google account. Google displayed **Verify domain ownership via DNS record**, not verified ownership. GoDaddy was suggested by Google. No DNS access delegation was accepted and no DNS records were changed.

Required public TXT record at host `@`:

```text
google-site-verification=rx2JlxR3Bv413rZek-M6eRaDHwDgOorCUVDIrbFjoPc
```

Keep existing DNS/MX/TXT records. Add this one verification record, then press Verify in the retained Search Console tab. This public verification value is intended for DNS publication and is not an account password. An authorized DNS session or owner action is still needed. Do not submit the currently invalid live sitemap. Once the new sitemap is deployed, submit `https://feedcode.me/sitemap.xml` and record Google's readback separately from HTTP success.

## Measurement plan and provider policy

Technical: raw/render parity, valid sitemap, canonical consistency, noindex coverage and real response codes per candidate. Search: Search Console impressions/clicks/indexing and selected canonical, with first usable 28-day baseline after verified setup; currently UNAVAILABLE. AI visibility: NOT_MEASURED; repeat provider/prompt/locale probes only when commissioned, preserve citations and fidelity, do not infer from a single answer. Business: consented qualified learning actions, not raw traffic or zero-filled missing data. Integrity: publication freshness, unsupported claims and private URL exclusion.

Search retrieval, model training and user-triggered fetches are separate decisions. Proposed contract leaves training/user-fetch policy UNSPECIFIED pending owner choice; no automatic training opt-in or blocking is introduced. `llms.txt` is optional, not a release blocker or substitute for public HTML. Google says it does not use it for Search visibility; ordinary SEO eligibility is the foundation of AI search.

Official references checked 2026-10-14 (review due 2026-11-14):

- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/specialty/international/localized-versions
- https://developers.openai.com/api/docs/bots
- https://support.google.com/webmasters/answer/34592?hl=en

## Approval boundary

Approve **FEEDCODE-SEO-GEO-AEO-V1 local implementation**, steps 1–9 and their bounded SEO tests/content/config changes, using the latest local WIP after rechecking hashes. Deployment, DNS changes, new infrastructure/dependencies and broader locale-URL migration are separate explicit actions. Implementation approval does not certify release readiness. The plan must be updated for any material renderer/backend or publication-pipeline delta.

Repository requirement: `.ai/workflows/plan-existing-system-change.md` step 15 says “Stop and request developer-team approval”; the approval guard forbids agent self-authorization. This is why application changes await plan approval.
