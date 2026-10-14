# FIREBASE-ANALYTICS-PRODUCTION-V1

Human authorization: current chat user requests “setup measurement ID va GA4 roi bat tracking production luon”, following FIREBASE-ANALYTICS-V1 implementation approval. Approval status: APPROVED by human user, 2026-10-12 America/Chicago.

Observed: existing Firebase project satsuniccode links GA4 property 557257954, account 388349096 and web stream 16031086745, measurement G-246ELXERW5. Stream has no recent data; enhanced measurement is off. Existing deployment is Hosting version 83a5a260bf1a7d48; live index references index-KLTlMWCm.js. HEAD d72dfb0 is the last source release lineage; working tree includes unrelated active UI/DSA/reCAPTCHA/Profile/Studio work.

Scope: configure existing GA4 stream URL and collection restrictions; enable the approved consent-controlled Analytics module; deploy Hosting only, using an isolated HEAD source snapshot with only analytics instrumentation ported onto the deployed application. Preserve current backend/rules, billing/IAM, Google auth and all concurrent WIP. No new property, Terms acceptance, billing change, API secret or user IDs. Full product readiness remains outside this scoped rollout.

Implementation: copy analytics.ts, AnalyticsController.tsx and AnalyticsConsent.tsx into /tmp/firebase-analytics-prod-source; add only their mounts, consent styles, additive Firebase measurement config and key-control/auth/bookmark event handlers to existing HEAD files. Ports adapt to existing live handlers, without importing undeployed learner/Studio features. Progress page remains excluded, as in the privacy contract. Build-time measurement and reviewed flags use the existing public Firebase configuration without printing its values. Generate source/artifact hashes and candidate diff. The main working tree's approved analytics additions stay intact.

Validation: existing local 123-unit/6-browser/type/build evidence; additionally compile and exercise the isolated production candidate, check real SDK network payloads with GA4 before/after consent and private navigation, verify every deployed artifact hash and GA4 Realtime readback. Finite UTM/referrer catalog, no code/chat/form/profile data, ads and Signals denied. Record limitations rather than implying all product flows are live.

Rollout: explicit firebase deploy --project satsuniccode --only hosting with isolated config/outdir. Immediately verify source/artifact hashes, hosted payload behavior and GA4. Rollback to retained Hosting version 83a5a260bf1a7d48 if the release violates the tracking/consent contract. No production data deletion or seeding.

Repository intelligence: DEGRADED indexes, current source and native verification used. Runtime CLI absent and legacy READY-only validator limitation retained. Approval is human, not agent self-authorization.
