# Studio phase2 — timeout investigation and cross-browser regression

Task SATSCODE-STUDIO-P2-FIREFOX-TIMEOUT-v1, 2026-10-10. Approved user scope: investigate Firefox timeout, fix reproduced defects, retain assertions, rerun all30 Firefox/WebKit together, review thoroughly; no production deploy. Plan: docs/plans/studio-phase2-firefox-timeout.md. Existing phase2/QA authority retained.

Candidate base d72dfb0605416752da8590206e33a932a673e9c0;174-file source digest75ee65012f52224053397ea43009918d2cbac7a878fc42172cdf4c0486174f2d, docs/evidence/studio-phase2-timeout-candidate.json. Reviewer independently rehashed all174 and aggregate with zero mismatch. Delta from preceding cross-browser candidate: Projects.tsx, Management.tsx, studio-hardening.spec.ts. No callable, rules, schema, DB migration, dependency, grants, deployment or runtime configuration changes. Dirty shared WIP and unrelated images preserved. No commit/push.

## Findings and corrections

Historical Firefox axe timeout:180s whole-test deadline while waiting for a nav button to be stable. Old raw result lacks trace and per-action timing, so exact cause remains NOT_VERIFIED. Source/effect/CSS and Playwright stability checks inspected; no reproducible navigation loop or animation defect identified. New diagnostic run passed all15 Firefox cases, axe45.493s. Host load varied considerably; this is correlation, not proof that load caused the historical failure. No timeout increase, force click, retry, skip, axe exclusion or weakened assertion.

Discovery cycle: first new full30 run completed29PASS/1FAIL: Firefox15/15, WebKit14/15, failure returning to first project-history page. Raw run1 JSON/log/timing and failure screenshot retained. Repeated original WebKit history case passed3/3, demonstrating intermittency; it did not erase the failing full run. A deterministic held-real-response regression then proved both page controls remained enabled during pending history read and failed before correction. This is a separate defect; no claim that it caused Firefox axe timeout.

Correction: shared Pager accepts optional disabled=false; OwnProject binds successful history reads to current project/reload/locale/cursor. Both controls lock pending and existing localized Loading status appears. Stale responses are rejected by existing effect cleanup. A failed read keeps paging locked until existing Retry succeeds. Dirty milestones and artifacts remain separate. No new labels; existing VI/EN loading/page controls inventoried in product review. The same regression passed after correction. Every original assertion remains; added checks cover both disabled controls pending and Next enabled after returning, ensuring completed read rather than mistaking temporary disabled for success.

## Verification

Final single full30: **PASSED30/30 in6.5minutes**, Firefox15/15 and WebKit15/15, zero skipped/flaky/retries, process exit0. All15 cases per engine:13 Studio plus2 shared-shell/motion cases; worker1,180s test/30s expect, no retries. Axe43 scans/engine,86total, no exclusions. Mobile13destinations and keyboard; native macOS WebKit Option-Tab branch preserved. Actual emulator writes, lost responses, receipts/revisions/audit and original retry intent verified by existing assertions. No fabricated business responses; held pagination response uses route.fetch then route.fulfill of actual response.

verify:local PASSED: typecheck root/Functions,70unit across17files, Vite webbuild and Functionsbuild. Existing bundle-size warning persists (including high-contrast chunk); no new optimization scope. Prettier3files PASSED; git diff --check PASSED. Earlier50integration/17rules results preserved with corresponding unchanged backend/rule hashes; not rerun for frontend pending state. Focused post-fix WebKit1/1 PASSED before final30. One post-fix attempt was environment-blocked (EPERM Auth9099), then ran successfully with previously authorized local network access; it is not represented as application failure or pass.

Intelligence: initial stale gate DEGRADED; index refresh performed; sandbox-only health check lacked cache access; authorized refresh and final check /private/tmp/studio-timeout-review-ready.txt READY bothCurrent/Passed. CodeGraph first, CocoIndex second, critical conclusions verified in source. Source frozen before final30 and independent review. Only evidence documents may be added after checkpoint.

## Unverified boundaries and review

VoiceOver: prior support assessment verified installed/on/off and restored original off; spoken/caption output and rotor acceptance NOT_VERIFIED. No new VoiceOver pass claimed. NVDA, real Safari/iOS and OS text scaling NOT_RUN. WebKit engine automation and axe do not prove assistive-technology acceptance.

Final independent review: **PASSED**, all seven dimensions and Product Language Gate/eight principles; reviewer studio_review. Decision: studio-phase2-timeout-final-review.json. Product8principles/state inventory: docs/evidence/studio-phase2-timeout-product-review.md. Review cycles: discovery29/30 and deterministic pending failure; scoped fix; current independent source review no additional actionable finding, final evidence verdict PASSED. Runtime ledger CLI unavailable; native serialized evidence fallback, no fabricated receipt. Gate results, cases and timings will be serialized in current checks JSON.

Acceptance: diagnosis performed, reproduced paging defect fixed; final30 PASSED, VoiceOver boundary explicit, final review PASSED. Five of five equally weighted task criteria completed within the approved investigation/support-assessment scope. This measures requested support assessment and investigation, not causal proof or a VoiceOver pass. Historical Firefox causal proof remains unresolved. Production NOT_READY / NOT_VERIFIED. No deployment or production I/O. Provider token usage, API-equivalent cost and actual billed cost Unavailable. Memory candidates: None.

Final source binding rechecked after review:174/174 unchanged. Administrative evidence-only finalization followed the READY review checkpoint. No source change after final30 began.
