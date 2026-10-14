# Firebase Analytics — FIREBASE-ANALYTICS-V1

Production checkpoint (2026-10-12 America/Chicago): authorized consent-controlled Analytics deployed to `https://satsuniccode.web.app`, Hosting version `34248b5bc8bc5415`, measurement `G-246ELXERW5`, GA4 property `557257954`, stream `16031086745`. All 43 hosted files match the frozen isolated candidate. GA4 Realtime received actual page_view/navigation events and campaign `launch`, source `feedcode`; delivered page URLs omit the UTM query. Consent denial persisted across reload and no tracking tag loaded. Geo reporting configuration is enabled, but country/city report accuracy/completeness is NOT_VERIFIED. See `docs/evidence/firebase-analytics-production-v1-completion.md`.

The production release is an analytics-only patch on the deployed HEAD source lineage. It excludes concurrent Profile/Studio/DSA/reCAPTCHA/branding/navigation WIP. New learner self-report controls and their success events remain locally implemented, not deployed by this release. Existing production login/bookmark success hooks are included; authenticated outcome smoke tests were not performed. No Functions, Rules, database, billing or IAM change occurred.

## Enable in an authorized release

1. Verify the existing `satsuniccode` Firebase web app's GA4 property and web data stream. Obtain its public measurement ID; do not create a second tag alongside this integration.
2. Review the stream and tag configuration. Disable enhanced measurement (automatic page changes, outbound clicks, forms, site search, downloads, video and scroll) and any independent GTM/gtag collection. Verify raw URLs, queries, referrers, user IDs and user-provided data are not automatically collected. Keep Google Signals and advertising collection off. This review is a release prerequisite, not an assertion about the current provider.
3. Configure build-time environment variables: `VITE_FIREBASE_ENV=production`, `VITE_FIREBASE_MEASUREMENT_ID=G-...`, and, only after the preceding review, `VITE_FIREBASE_ANALYTICS_REVIEWED=true`. Existing production Firebase app configuration is still required. No new package is needed. Vite exposes these public settings in the browser bundle; never put secrets there.
4. On an authorized deployed browser, verify that before consent there are no Analytics requests/cookies. Accept consent, navigate, activate supported controls and check network payloads and GA4 DebugView/Realtime. Confirm a single sanitized page view, correct source/medium/campaign, no raw query/path identifiers or private content, and collection stopping after denial/private navigation. Disable the release flag if any automatic collection violates the contract. SDK mocks do not establish this gate.
5. Verify GA4 Traffic acquisition, Pages/screens, Events, country/region/city dimensions and an Explore funnel. Register `destination_route`, `value` and `referral_source` as event-scoped custom dimensions if needed. Report country/city only when present: inferred location can be unavailable or inaccurate. Geographic reports do not identify a person's address.

## Collected event catalog

| Event | Meaning |
| --- | --- |
| `page_view` | Consented eligible SPA navigation; only route templates, no query/hash or dynamic identifiers |
| `navigation` | Activation of an explicitly instrumented product/header/footer link; optional sanitized destination route |
| `track_select` / `topic_select` | Track selection (known track enum), or topic selection count without topic text |
| `practice_open` | Activation of a practice exercise link in the catalog |
| `login_intent` | Google sign-in requested, including the unavailable-control path |
| `login` | Observed transition from signed-out/anonymous to Google-authenticated; restored initial sessions are excluded |
| `bookmark_intent` / `bookmark_saved` | Bookmark action attempted / Firestore write acknowledged; added or removed enum |
| `progress_intent` / `progress_saved` | Status update attempted / backend confirms saved and changed; self-reported status enum |
| `run_intent` / `submit_intent` | Run/Submit handler invoked; these events never mean execution, grading or completion |

Status outcomes are recorded in the existing public/lesson/practice controls. Private account/progress/settings pages, Studio/admin, moderation, access-code routes and unrecognized routes suppress all app events and disable SDK collection. Published workspaces currently have no run/submit flow; no artificial completion event was added. The existing learning-activity persistence remains intact.

This is aggregate product analytics, not an audit log or a reconstruction of each named person's actions. No Firebase UID, name, email, code, chat, salary, review/form contents, arbitrary error text or invitation/access code is sent by app events. GA uses its pseudonymous browser cookie after consent. Clicks do not establish durable outcomes; `PRACTICED` is self-reported, never a grader verdict. Failures and no-op progress writes do not generate success events. Events can be lost to blockers, offline behavior, navigation during SDK initialization or consent changes; never treat counts as authoritative business records.

## Source attribution and privacy trade-offs

Sanitized landing attribution is retained in page memory, not written before consent. No pre-consent interactions are replayed. External domains are reduced to a reviewed list: google.com, facebook.com, linkedin.com, youtube.com, reddit.com, bing.com, duckduckgo.com, t.co (including their subdomains). Other sites become `other_referral`; their host/path is not sent. Missing referrer remains unknown/direct according to GA reporting, rather than a fabricated source.

Only these exact lowercase campaign identifiers are admitted:

- `utm_source`: google, facebook, linkedin, youtube, reddit, bing, duckduckgo, newsletter, feedcode.
- `utm_medium`: organic, social, email, referral, cpc, paid_social.
- `utm_campaign`: launch, dsa, ai-builder, roadmap, newsletter.
- `utm_content`: header, footer, hero, post, banner.
- `utm_term`: dsa, coding, ai-builder.

Unknown values are dropped even when syntactically valid. Extend the catalog in source for reviewed campaigns; do not permit arbitrary free text. Example: `/?utm_source=google&utm_medium=cpc&utm_campaign=launch`. All other query parameters, including click IDs, are omitted. These restrictions sacrifice attribution detail to avoid sensitive/user-provided values. Landing attribution is carried across the current SPA lifetime; reload starts fresh.

## Consent and failure behavior

A compact Vietnamese/English panel appears only in a configured deployment. Equal controls allow or decline. The Analytics preferences entry below the page reopens the choice; practice workspaces keep this entry even without a full footer. Choices use `feedcode.analytics-consent.v1`. Storage failure keeps the in-memory choice until reload and announces the limitation. Cross-tab storage changes update collection. Denial disables collection before updating SDK consent; ad storage/user data/personalization remain denied. Revocation stops future app collection; it does not erase prior provider data or promise cookie deletion. Unsupported browser, missing configuration or SDK failure leaves the learning app usable. No analytics SDK initialization occurs in emulator/test defaults.

## Verification and rollback

Run `npm run typecheck`, `npm test`, `npm run build -w apps/web`, and focused `tests/e2e/analytics.spec.ts`. The browser tests replace only the provider adapter and reuse the existing local server; they send no production events. Do not restart a shared runtime to run them. Evidence is in `docs/evidence/firebase-analytics-v1-*`.

Rollback by removing/disabling `VITE_FIREBASE_ANALYTICS_REVIEWED` and rebuilding in an authorized release. Collection stops in the new build; already-open old clients require reload. If reverting source, revert only the scoped additions, preserving concurrent WIP. No database migration, new backend function, rules change or historical-data deletion is involved.

Official references: [Firebase web setup](https://firebase.google.com/docs/analytics/web/get-started), [SDK consent/default parameters](https://firebase.google.com/docs/reference/js/analytics), [GA4 campaign configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), [regional location collection](https://support.google.com/analytics/answer/11598602?hl=en).
