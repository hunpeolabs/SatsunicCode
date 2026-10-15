# S0 readiness — SATSCODE-RECAPTCHA-RISK-v1

## Latest continuation — bounded desktop S0

**Desktop subchecks passed; full S0/S1/production remain NOT_READY pending the current sequencing decision and remaining required evidence.** Historical disabled/no-key/billing-authorization statements below describe earlier checkpoints. Current machine-readable evidence is [live-s0.json](recaptcha-risk-v1-live-s0.json).

- Only existing project satsuniccode used; no new cloud project, production contribution, IAM grant, frontend activation or deploy. reCAPTCHA and App Check APIs enabled and read back. Three distinct keys created/read back: two SCORE and one POLICY_BASED_CHALLENGE, restricted to localhost/127.0.0.1. Policy default0.3; test actions explicitly0/1, never a production calibration.
- Policy creation initially returned billing-required; using canonical verified project number295420145391 succeeded later. Billing remainsTrue with exact selected account match. Temporal propagation and identifier change are confounded; sole root cause is NOT_VERIFIED.
- Persistent web-app AppCheck siteKey PATCH was initially rejected by automatic review. The human then explicitly approved that exact setting. The subsequent allowed PATCH changed only the previously empty siteKey to the local S0 SCORE key; independent readback matched, TTL3600s/risk settings unchanged, no enforcement/auth/IAM/frontend activation change. This is a test registration, not a production-domain key.
- Owner declared satsunicgo as the other shared-allowance consumer. Read-only usage/key metrics were checked before each reservation. After test: observed all-method API counts29+513=542; CreateAssessment method counts10+498=508 across the declared projects, at05:01:47UTC. These are telemetry with reporting latency, not an invoice or a hard cap. Billing amount remains Unavailable.
- Probe stopped with27/40 conservative reservations. Each explicit AppCheck attempt reserves4; action/policy1. Uncertain/failed/cached attempts retain reservations; no automatic retry or AppCheck refresh. Seven direct action assessment receipts plus two successfully Admin-verified AppCheck receipts are in the ledger. No more live calls currently scheduled. Official SDK may use its normal browser token cache; raw tokens/credentials were never written to repository/evidence/log files.
- Real checks: valid silentSCORE0.9; replayDUPE rejected; wrong expectedAction rejected despite valid token; policyNOCAPTCHA; human-completed PASSED challenge. Native form/draft restored, focus returned,0business close events/writes. AppCheck signature/audience/issuer/exact app verified server-side in both loader orders, followed by valid policyNOCAPTCHA. Policy-first used one script; AppCheck-first two, so duplicate-load cost/lifecycle still needs implementation review.
- Probe-verifier defects preserved in the event history: wrong Admin SDK return-shape field, corrected to current appId while retaining signature/issuer/audience checks. Do not attribute those local diagnostic failures to Google or weaken verification.
- Full gates still missing: real Safari/iOS, screen readers/audio/native zoom/mobile provider layout, lifecycle/account-change/race/failure matrix, actual callable gateway, attached production identity, calibration/latency and continuous spend controls. S1 local sequencing amendment is PENDING human decision; original plan ordering has not been silently waived.

Reproducible bounded harness source: docs/design/recaptcha-risk-v1-s0-server.py, s0-verifier.cjs and s0-appcheck.js. Bundle only that SDK entry with installed Vite configFile:false/publicDir:false/emptyOutDir:false into /private/tmp/recaptcha-risk-v1-s0-appcheck-bundle.js; run the loopback server manually only after fresh allowance/authority checks. Do not remove/reset the real spent ledger. Ten guard tests use an isolated fixture ledger and stub all provider I/O; they do not certify global billing control.

Source binding: live tests occurred across iterative probe revisions; final retained source hashes are the current review target, not a claim all earlier runs used identical bytes. The human PASSED screenshot and sanitized per-run events are direct provider observations; full integration remains blocked.

Current official controls: [billing/free allowance](https://docs.cloud.google.com/recaptcha/docs/billing-information), [eligible spend-cap services](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps), [AppCheck exact siteKey patch](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig/patch). reCAPTCHA is absent from the current spend-cap service list; alerts alone cannot enforce USD5.

## Historical readiness checkpoints

Checkpoint: 2026-10-13 UTC. Status: **BLOCKED_EXTERNAL**. Human local-plan approval and subsequent production-only target selection are recorded in `../plans/recaptcha-risk-v1-approval.md`. Target: **satsuniccode**. The owner explicitly uses one environment, so a separate staging project is no longer requested.

## Current evidence

- Existing form host is a native modal: `apps/web/src/features/community/shared.tsx`, `Dialog`, calls `showModal()` and forwards `close` to the form's `onClose`. A suspension must therefore distinguish internal close from user cancellation and preserve the mounted form.
- `apps/web/src/firebase.ts` initializes App Check once only when the production site key is configured. Its real Firebase project is fixed to `satsuniccode`; the emulator uses `demo-satsuniccode`. The owner chose that real project for S0. The probe must still be an isolated test surface with bounded manual calls; do not modify the shared application/emulator runtime or expose unverified protection to customer traffic.
- Installed Firebase 12.19.0 App Check source (`node_modules/@firebase/app-check/dist/esm/index.esm.js`, `initializeEnterprise`, `loadReCAPTCHAEnterpriseScript`) loads `enterprise.js?render=explicit` and reuses an existing Enterprise global. Google's policy-key guide documents `enterprise.js?render=KEY_ID` plus a bound button. Coexistence and supported binding order require real verification; neither a second script tag nor `enterprise.render()` with a policy key is assumed valid.
- A presence-only inspection of the one local web env file found no configured `VITE_FIREBASE_APPCHECK_SITE_KEY`, `VITE_RECAPTCHA_SCORE_SITE_KEY`, `VITE_RECAPTCHA_CHALLENGE_SITE_KEY`, `VITE_RECAPTCHA_STAGING_PROJECT_ID` or `VITE_RECAPTCHA_STAGING_ORIGIN`. No values were printed or copied. These latter names are proposed configuration names, not already supported application variables. This does not prove that keys do not exist in Cloud Console.
- Authenticated initial CLI evidence: billingEnabled **False**, exit 0; enabled-services filtering for `recaptchaenterprise.googleapis.com` returned no matching service, exit 0. Key listing returned exit 1 with reason **SERVICE_DISABLED**. Existing keys are therefore **NOT_VERIFIED**, not zero.
- Subsequent explicitly authorized mutation: linked the selected open billing account ending **B5E799** to the existing `satsuniccode` project. Link returned exit 0 / True. Independent readback confirmed billingEnabled **True** and the exact selected account. A fresh service readback still returned no reCAPTCHA API entry. No new project, Google browser script load, assessment, key creation, App Check registration, IAM grant, deployment or emulator restart was performed. Historical readiness was not used as current proof.
- Repository intelligence was queried in CodeGraph → CocoIndex order. One incremental refresh returned exit 0; the subsequent gate remained DEGRADED (stale metadata; CocoIndex health failed). Relevant source was inspected directly. Full impact coverage is not claimed.

## Readiness required for live S0 on the selected project

| Input | Current status | Needed evidence |
| --- | --- | --- |
| Project target | CONFIRMED_BY_OWNER | `satsuniccode` production is the sole selected environment |
| Exact authorized test origin/domain | NOT_VERIFIED_FOR_RECAPTCHA | Confirm existing Hosting origin and key allowlist before a bounded probe |
| Three purpose-specific public site keys | NOT_CONFIGURED_LOCALLY | Separate App Check SCORE, action SCORE and POLICY_BASED_CHALLENGE keys; confirm type and project in metadata |
| Billing | ENABLED_VERIFIED | Explicit human approval; account ending B5E799 linked and independently read back |
| reCAPTCHA Enterprise API | DISABLED_VERIFIED | Enable only with provider-setup authorization; key listing cannot currently verify keys |
| App Check registration/IAM | NOT_VERIFIED | Read back actual readiness on the selected target; do not change implicitly |
| Spend ceiling | CONFIRMED_BY_OWNER; CONTROL_NOT_INSTALLED | USD 5/month for reCAPTCHA; not a configured hard cap or permission to incur USD 8 |
| Shared free-allowance headroom | NOT_VERIFIED | Google's free allowance is shared across accounts/sites; a project-local counter alone cannot certify remaining global headroom |
| Live test financial readiness | BLOCKED | No assessments until the test can respect the approved ceiling; first paid tier is USD 8, above USD 5 |
| Server assessment route and limiter | NOT_VERIFIED | Approved attached identity, least privilege, hostname/action validation, fixed timeout and server-side request budget; never put server credentials in browser |

The initial asynchronous input request was answered with the production-only project choice. The human then explicitly approved linking billing, chose an existing open account and specified USD 5/month. No further billing-link confirmation is needed. That approval does not make a budget alert a hard cap or authorize exceeding the limit. Credentials or secrets must not be sent in chat.

Budget constraint: Google's published Premium tier is free through the shared 10,000-assessment monthly allowance, then USD 8 for 10,001–100,000. With a USD 5 ceiling, the first paid tier is outside authorization. Existing App Check assessments and other sites/projects consume that shared allowance. Per-action/UID quotas and a project-local monthly reservation ledger remain necessary but are insufficient to certify unobserved shared usage. Do not activate live calls on an assumed free balance. Keep the API/key/assessment path inactive until allowance evidence and bounded controls exist, or a concrete revised spending/design decision is approved. Billing is not automatically unlinked to address this because doing so could disable resources in the shared production project.

## Coordination and ownership

The direct human sync request was verified by reading chat `01a132f1-b394-78e1-8250-61799dcecb5a`. Peer messages were sent under that authorization, not merely on a received coordinator claim.

- reCAPTCHA owns the existing plan/prototype/evidence prefix `recaptcha-risk-v1*`, its approval record and isolated preview port **4398**. Protected app implementation has not started.
- Profile/My Progress confirmed ownership of learner modules/progress, their Rules/index additions, web **5173** and demo emulators **8080/9099/5001/9199**. They confirmed reCAPTCHA may own the future `changeCommunity` wrapper after S0/handoff, preserving the learner re-export.
- Feedcode branding confirmed ownership of branding, shell, metadata and shared palette tokens. reCAPTCHA does not own `App.tsx`, `styles.css`, `SiteChrome` or `index.html`; future verification CSS will reuse finalized tokens.
- DSA communicated ownership of workspace/editor/execution logic and port **5197**, and excludes auth/App Check/shared Rules. reCAPTCHA confirmed that boundary and sent the verified billing state and its narrow authority to all three peers.
- Any future App Check hunk in `firebase.ts`, native Dialog change or Rules change needs a serialized handoff and fresh hash read. No ownership of all auth/session/sign-in is claimed. No shared runtime/browser/test data was reset, restarted or seeded by this task.

## Concrete S0 execution sequence once inputs exist

1. Freeze the relevant source hashes and check ownership of the chosen runtime. Recheck public key metadata, exact allowlist, attached service identity and test budget. Do not modify an unrelated approval record or production configuration.
2. Use an isolated test page/app on the owner-selected project with the installed Firebase SDK, one App Check initialization, an unchanged native form and a separate supported policy button. Compare App Check-first and policy-loader-first startup, including StrictMode-like repeated mounting. Keep the probe away from normal production navigation and customer writes. Inspect only application-owned DOM and documented SDK APIs.
3. Confirm score tokens and assessments with matching expected action/hostname, then step up only after an authoritative high-risk decision. Use a dedicated test-only policy to exercise challenge/no-challenge behavior; do not weaken the production policy or automate solving CAPTCHA.
4. Verify the candidate form suspension: form stays mounted; draft and route remain; internal close does not invoke business cancellation; Google overlay remains interactive; blur/dim covers the intended background. No z-index workaround, iframe relocation, Google-private DOM query or rigid focus trap.
5. A human completes the real visual/audio challenge. Verify keyboard entry/exit, Escape/cancel, focus restoration, delayed callback after cancellation, locale, mobile viewport and Safari iOS. Record screen-reader results separately. Reject the host if a user cannot complete the challenge.
6. Assess the challenge token server-side before accepting it. Capture sanitized enum/validity/action/hostname outcomes, not tokens, payload, email or user identifiers. Confirm App Check still accepts valid requests and rejects invalid ones; a gateway rejection cannot be repaired by the action popup.
7. Bind the result to source/config hashes and browser/device versions. S0 passes only with current live provider, coexistence and interaction evidence. If the supported provider cannot meet center/blur/focus requirements, present a concrete design delta; do not advance to S1 with an unverified host.

## Required result matrix

| Area | Required cases | Result now |
| --- | --- | --- |
| SDK coexistence | App Check first/policy first, one init, remount, loader error/timeout | NOT_RUN |
| Silent flow | Valid SCORE token, correct action, no visible challenge | NOT_RUN |
| Step-up | Actual challenge, no-challenge verdict, failed/unknown verdict, expired token | NOT_RUN |
| Native overlay | Interactive Google popup, centered feasible host, blur, preserved form and route | NOT_RUN |
| Recovery | Cancel, Escape, late callback, logout/account switch, offline | NOT_RUN |
| Accessibility/device | Keyboard, audio, screen reader, Safari iOS, mobile, 200% zoom | NOT_RUN |
| Security/provider | Wrong action/domain/key, replay, App Check gateway rejection, bounded spend | NOT_RUN |

The prior mockup checks remain design-proxy evidence. They do not satisfy any live row in this matrix.

Official references refreshed: [policy-based installation and billing prerequisite](https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages-policy), [App Check's score-only provider](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider). No provider result is claimed from documentation.
