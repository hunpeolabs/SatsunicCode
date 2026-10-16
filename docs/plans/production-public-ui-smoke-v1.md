# Production public UI smoke v1

Status: PREPARED_NOT_RUN. This is bounded read-only release verification under existing release scope. No browser starts before the release owner supplies a successful deployment receipt, exact Hosting revision and canonical HTTPS origin. A queued qualifier or source commit alone is insufficient. Release owner retains provider/deployment lane; this lane makes no deploy, IAM, index, data, login, callable or runner activation changes.

Intelligence: DEGRADED bounded source; apps/web/src/App.tsx explicitly registers /roadmaps/dsa. Verify the actual deployment receipt and source/artifact revision relationship before selecting routes. Do not invent a published slug or treat a nonexistent item as a regression.

## Checks after handoff

1. Record receipt, candidate Git SHA, Hosting revision, origin, check time and browser. Verify release owner's exact revision readback; HTTP200 alone does not prove revision identity.
2. On a fresh anonymous browser context, open canonical landing at desktop1280px and mobile390px. Inspect visible heading, navigation, focus/overflow, menu opening/closing and console/page errors. Capture actual screenshots and failed first-party asset requests. Consent may be dismissed in browser-local storage only; no account mutation.
3. Open /roadmaps/dsa and /roadmaps/dsa?lang=vi directly and through visible navigation where available. Verify meaningful rendered state and actual document language. Observe any public published links exposed by the actual release; follow at most one valid link, without manufacturing a slug or making writes.
4. Where the public UI exposes execution controls, verify capability-closed/readiness messaging against the release owner's documented disabled-runner configuration. Do not click Run/Submit, create a synthetic production identity, execute code or start a VM. If no execution surface is available anonymously, report NOT_OBSERVED, not PASS.
5. Record page navigation/asset timing in ms and seconds with its measurement boundary. Never label these provider Run/Submit end-to-end latency. Separate network failures, missing assets, hydration exceptions, wrong locale, overflow and capability-state mismatch.

## Evidence and outcome

Save bounded observations, screenshots and request/error summary tied to exact revision. Report PASS only for checks actually observed; NOT_RUN/NOT_OBSERVED for unavailable checks. A production mismatch or product/security failure remains actionable independently of deferred full E2E. This smoke does not certify authentication, Firestore Rules, private rights, native JS/TS execution, recovery, all browsers, or provider qualification. Full E2E remains a separate deferred objective. No production rollback is performed by this lane; provide concrete issue evidence to release owner.

Current result: NOT_RUN awaiting successful Hosting receipt and URL. Token usage/billed cost Unavailable. Memory candidates None.
