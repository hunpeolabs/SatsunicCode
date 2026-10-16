# Accelerated test deployment — proposed scope decision

Status: PROPOSED; no workflow bypass or deployment executed.

## Evidence and intent

The user asks whether complete E2E can be deferred to deploy for testing sooner. This changes test-deployment sequencing, not the final full-DSA release objective. Repository intelligence remains DEGRADED (stale indexes); this assessment uses bounded current source reads.

Current `release.yml` requires complete E2E aggregation. `scripts/release/policy.mjs` validates the complete required-check set. There is no verified expedited preview lane. `firebase.json` rewrites requests to `publicDiscovery`; a Hosting preview URL alone does not isolate Functions, Auth, or data.

Latest local focused run: 11/12 Chromium cases passed; one account test waits for an obsolete mobile theme control locator. Owned runtime cleanup is FREE_BIND_VERIFIED. This is not complete CI acceptance. Vercel resource enforcement qualification and full DSA provider acceptance remain incomplete independently of browser E2E.

## Recommended first increment: web preview for human testing

1. CI owner freezes the exact web candidate and validates build, types, relevant unit checks, and dependency/security results.
2. Inspect the existing Hosting/site, routing, backend and Auth/App Check bindings read-only. Select an expiring preview channel only if its data/API effects and access are verified; do not treat an unguessable URL as access control or a preview channel as backend isolation.
3. Deploy only the reviewed web artifact to that preview channel. No production channel promotion, backend/Rules/IAM changes, publication, or runner admission changes in this increment. If current backend bindings cannot safely support preview, report that limitation before deployment rather than silently switching targets.
4. Verify served revision, main routes, mobile navigation, login behavior where supported, and an authorized account's own data. Keep runner admission closed until its existing resource/security/cost gates pass. Expose existing unavailable states honestly; no claim of working Run/Submit from UI-only evidence.
5. Deliver URL, tested capabilities, known failures, expiry and removal/rollback command. Record PREVIEW_FOR_MANUAL_TESTING, never RELEASED_FULL_DSA.

Full cross-browser regression remains required before the full public release, but need not block this explicitly scoped preview. Deferred tests remain visible as NOT_RUN/FAILED; no continue-on-error or fabricated passing evidence.

## Ownership and implementation boundaries

- CI owner: current `.github/workflows/release.yml`, `scripts/release/**`, `tests/release/**` and any new preview-specific lane. Preserve existing production checks; do not weaken `REQUIRED_CHECKS` globally. First inspect existing deployment commands and routing before selecting exact new files.
- Root: this plan and scoped review/evidence; current account fixture repair remains separately authorized.
- Backend: existing approved resource probe only; no additional VM or learner execution authorized by this proposal.

Validation: exact artifact/revision binding; preview versus live target rejection; no unexpected backend/Rules writes; auth and owner boundary preserved; explicit runner-closed state; live URL readback and cleanup/expiry. Risk: shared production API/data bindings, unsupported preview auth origins, unavailable publicDiscovery routes. Any new backend environment, IAM, domain allowlist or security contract requires a concrete additional delta before mutation.

Budget stays $5 all-in qualification and $100/month combined. No new paid plan, VM, or scope expansion. Final implementation review must cover the selected preview implementation and actual deployed result. Approval is requested for this scoped direction because it changes the approved release-gate sequencing under `.ai/workflows/plan-existing-system-change.md`; it does not authorize skipping safety checks or declaring production ready.
