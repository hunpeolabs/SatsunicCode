# Studio phase 2 — repository intelligence brief

2026-10-10. Base commit d72dfb0605416752da8590206e33a932a673e9c0. Gate READY before analysis: CodeGraph/CocoIndex healthy and current, `/tmp/studio-phase2-intelligence.json`. CodeGraph queried first for App/SiteChrome/Studio/community/progress, CocoIndex second for projects/interviews/access/privacy specs, then targeted source verification. Optional graph test discovery missed callable tests; actual tests were checked from filesystem. Root is sole prospective writer; all phase1 uncommitted work and34 unrelated evidence screenshots preserved.

Task: finish remaining navbar management from real UI through authenticated backend/persistence, reusable components and short VI/EN wording. Phase2 is separate from approved phase1. Plan SATSCODE-STUDIO-P2-v1 at studio-phase2.md is PROPOSED; protected code/tests/rules not edited during discovery. No production action authorized.

Verified stack: React19/Vite8/Firebase12 web; TypeScript7 strict; Firebase Functions7/Admin14; Zod4 (existing community/progress contracts use zod/v3 compatibility); Node>=22.12/functions22; Vitest5/Firebase rules emulator; npm workspaces. No dependency change planned. Profiles: universal,typescript-javascript,frontend-html-css,web-app,API,database,concurrency,memory,visual-design,product-content,SEO/GEO for changed public readers; no added motion.

Verified sources:
- App.tsx Pending and route map: /projects,/interview-board,/org,/admin still Pending; /progress,/companies,/salaries and moderation exist.
- SiteChrome.tsx: four primary destinations, community dropdown with company/salary/progress, account entry. Homepage.tsx and TrackSwitcher/catalog: tracks/order/featured still code-based.
- studio/* and domain/studio.ts: three authored kinds, three editorial roles, scoped expiring studioAccess grants, transaction revision/receipts/audit/pinned immutable publications; shared Field/useWords, API, renderer/editor/library/overview.
- community.ts actor/runCommunity/listCommunityContributions: global communityModerator token claim; existing owner/revision/receipts/rate; fixed per-kind moderation cursor; salary raw included in moderator queue; company logo staged Storage side effect after transaction; report uphold removes public review; published company removal intentionally blocked.
- compensation.ts: ten distinct contributors, disjoint cohorts, rounded bands, weekly/ten-changed-member publication, immediate suppression on removal/change. Approval is not evidence that aggregate changed.
- progress.ts/contracts/progress.ts: own-user status/activity/summary, fixed DSA topic/path lists; no staff arbitrary-UID lookup. index.ts enrollment admits dsa-v1 only and is nonlocal fail-closed. No project/evidence service exists.
- firestore.rules: authored private collections deny-all; public projections bounded; learner subcollections owner-only. storage.rules only companyUploads/companyLogos are admitted, other artifacts denied.
- Master sections6/13/16/20/21/22, studio-v2-navbar.md latest revised boundary, phase1 completion/source manifest. Phase2 includes private authoring; live sessions/runner remain phase3.

Call paths: editor→studioApi→callable→live grant→transaction→private canonical+receipt/audit+safe public version. Community UI→existing callable→claim/domain transition→private contributions/public projection→post-transaction logo publication. Learner progress→auth-derived callable→own users subtree. Phase2 must preserve these ownership/source/version semantics and adapt at domain boundaries, not create an admin generic database editor.

Missing pieces: project/lab authoring and submission/rubric review; org-scoped private question/template service; homepage/track publication config; case-bound support; independent team/access workflow; safe media/import/job tracking; unified scoped Studio navigation and moderation permission split. New schemas/APIs/grants are high-risk protected changes and need a concrete phase2 plan approval.

Unknowns: production staff/org identities, upload retention/deletion policy, support operating policy, hosting/provider activation, target grants, budgets and SLOs. Resolve production-specific decisions before activation; local disposable fixtures only. No invented production tenant, legal retention or provider-health fact.

Validation after approval: phase1 regression60/18/2 baseline; new domain+callable+rules coverage for every module; three identities+two tenants; stale/replay/revocation/adverse paths; rendered390/768/1280VI/ENlight/dark/keyboard, immutable public/evidence readback. Source candidate hashes and independent final review required. No test run claimed for proposed phase2.
