# SEO V1 release handoff — not deployment approval

Approved local scope: `docs/plans/feedcode-seo-geo-aeo-v1-full-scope.md` and its approval record. Domain: https://feedcode.me. Latest local source, including pre-existing WIP, was used. No dependency manifests, authentication/rules, runner implementation, IAM, production data or application deployment were changed by this lane. A subsequent direct human delta approved one Google ownership TXT; it was added and Google verified ownership.

## Candidate integration

1. Preserve the additive `publicDiscovery` export and the shared discovery/locale/navigation hunks. `source-seal.json` binds complete files; some shared files contain other owners' work. Do not restore entire files from an older checkout.
2. Build frontend using the discovery plugin, including the guarded production-config path. Build Functions after the complete candidate is type-correct. The plugin removes static `index.html`, generates `robots.txt`, and produces `discovery-shell.json`. Firebase static-file precedence otherwise bypasses the renderer.
3. Package with `scripts/release/package.mjs`: copy identical shell bytes from Hosting build into Functions root; validate shell digest, referenced CSS/JS, robots bytes, publicDiscovery rewrite and ignore rule. Hosting excludes the shell JSON from upload. The emulator serves ignored local files; a noindex/no-store header protects that local representation. It contains public HTML/assets only.
4. Review current production source/environment contracts independently. Existing admission/signature/runtime/rollback gates remain required. `publicDiscovery` inherits release-runtime service account, min0/max2/concurrency2 and exposes only GET/HEAD public reads. It introduces a new public HTTP function; this lane grants no deploy or IAM permission.
5. Deploy compatible Functions and Hosting through the authorized release writer only after whole-candidate gates pass. Do not use Hosting-only deployment to introduce the renderer. No pinTag is configured. Keep the prior compatible full candidate for rollback; legacy index payload verification is retained for that purpose.
6. Read back raw EN/VI pages, canonical/schema, 404/503, robots, all sitemap leaves and exact asset bytes on feedcode.me. DNS ownership is now verified; then submit https://feedcode.me/sitemap.xml in Search Console. Confirm provider fetch/inspection separately; submission does not prove indexing.

## Runtime boundaries

- HTML and metadata: private/no-store, no cookies or user-dependent output. Withdrawals are re-read; no HTML CDN stale window is introduced.
- Sitemap index: only public URL inventory, per-instance coalescing/60-second cache. Leaves re-read current public records. Maximum10,000 eligible records per collection,100 records per leaf; overflow fails503 rather than silently truncating. This is a deliberate bounded V1 limit, not infinite scaling.
- Public Studio queries select lesson/roadmap/project/lab; DSA workspace envelopes stay outside reading sitemaps. Historic versions are noindex without guessed canonical aliases. Projects take precedence over labs sharing a slug.
- Reads: publicSiteConfig/current, publicStudioContent, selected publicStudioVersions, companies with publicationState=PUBLISHED. Company output allowlists name/industry/country; no user/draft/submission/moderation/salary/review/raw-owner projection.
- Query language: English bare URL; Vietnamese ?lang=vi; tracking/graph state removed from canonical. Real translated Studio alias pairs alone gain reciprocal alternates. Private saved preference remains available.
- Browser metadata requests abort on navigation and time out after10s; HTTP dependency wait capped8s, function15s. Public response maximum1MB. GET/HEAD only; failures are no-store/noindex503 with Retry-After.
- Static guide text and primary references derive from the existing original AI Builder curriculum. There is no fabricated FAQ, rating, author, certification, completion guarantee or AI-visibility promise. llms.txt is not a required Google Search mechanism and is not added as a claimed ranking feature.

## Current blockers outside this local lane

See implementation-checks.json for exact failures. The broad unit suite has a pre-existing/concurrent DSA history hash mismatch. Installed Firebase CLI14.27.0 differs from declared15.33.0; build-identity and two watcher tests fail under both host Node25 and pinned Node22. A transient backend dsa-runtime.ts:57 TS2740 was fixed by its owner; this lane independently reran Node22 Functions typecheck successfully. Those owners/CI have been notified; no failed assertion or guard was weakened. Recheck after their source/dependency seal.

Search Console domain property sc-domain:feedcode.me is VERIFIED. The exact approved TXT was added at GoDaddy, read back publicly alongside the existing hosting TXT, and accepted by Google. No sitemap submitted, deployment performed, provider indexing observed or field performance measured. The task-wide final review remains BLOCKED for those gates.

## Ownership

SEO owns new discovery/seo modules, generated-output plugin, SEO tests and evidence. Shared edits are narrow locale/navigation/head integration, the appended Functions export, Hosting configuration and release packaging/contracts. LocaleLink callers and legacy release-manifest compatibility are transitive implementation details of the approved locale/release scope. Source/candidate hashes must be rechecked after all other owners stop editing. Isolated demo ports15319/15320/18319/14419/14519 and websocket9151 belong to this lane until shutdown; no shared emulator reset occurred.

## Final handoff snapshot

SEO source SHA256 `b488bb764803f951158deb2c6cb603ae51ed5f5630605d6dd6825aa1e09acf1f`. Focused102, scoped release65, Hosting23 passed. Node22Functions/root typechecks pass at recorded snapshots. Google domain ownership verified. Whole-task finalreview remains BLOCKED. The isolated demo emulator was cleanly stopped and its ports released. Shared source remains WIP; this is not a whole-source freeze.
