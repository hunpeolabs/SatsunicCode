# FEEDCODE-REAL-APP-WEB-ENV-REPAIR-v1

Authority: existing human-approved FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1 qualification/CI harness scope (tracked approval call_9a66f62fe2d3418a8e7851d0ce3ebeca). Coordinator explicitly accepts this source-backed fixture repair within that scope; no new human approval or production/config authority is asserted. UI owns the exact files below; CI retains workflows/helper/outer provenance, root owns general tests and backend retains probes. Preserve all peer WIP.

Observed failure: Linux CI38680539560 candidate49972f70, real-app Chromium first case showed Content could not be loaded. Trace calls Firestore8080/demo-satsuniccode; owned seed is28613/demo-dsa-ui-sdk. Source hashes of harness, real-app spec and Firebase initialization/config match artifact. Harness does not create web-env, while real-app Vite explicitly reads it. SDK suite replaces Firebase initialization itself, explaining its separate pass. This is fixture configuration failure, not established editor failure. Serial3 skipped cases remain blocking/not verified.

Intelligence: CodeGraph, CocoIndex then bounded source/artifact/trace checks; freshness not fully verified, DEGRADED. Profiles: universal, JS/TS/Node22, DevOps, concurrency. No product UI/text/schema/auth/dependency change.

## Exact implementation files

- tests/release/e2e/published-web-env.cjs (new): canonical non-secret demo configuration bytes, exclusive fresh write, bounded realpath/regular-file validation, exact allowlisted fields and rejection of conflicting ambient values. Project demo-dsa-ui-sdk; Auth28611, Functions28612, Firestore28613, Storage28618; VITE_FIREBASE_ENV=emulator. No arbitrary dotenv input or credential value is emitted/copied.
- tests/e2e/dsa-published-sdk-runtime.cjs: create that web-env during fresh prepare; validate before start/seed. Do not alter handler behavior, seed data, auth/grader/security checks.
- tests/e2e/dsa-real-app.spec.ts: validate owned configuration before starting Vite; move the existing exact actual browser configuration assertion ahead of editor wait for fail-fast diagnostics. Preserve every assertion, timeout and security guard; no fallback server or product Firebase edits.
- tests/release/e2e/evidence.cjs: bind actual canonical web-env bytes into initial/final published fixture proof; revalidate exact retained bytes/hash in aggregate. Editorial behavior unchanged.
- tests/release/e2e/run-lane.cjs: reject configuration drift, retain only verified synthetic config in the fixture artifact. Keep outer run/build provenance and27 required pairs unchanged.
- tests/release/e2e/contracts.test.cjs: missing/wrong project/port/ambient/extra-field/byte-drift negative checks plus positive exact config/proof binding. Existing contract assertions remain.

## Verification and boundaries

Run focused Node contracts and root noEmit. Then serial real-app Chromium/Firefox/WebKit: fresh owned demo allocation per engine,4 cases each, preserve raw failures/skips and verify all ports released. Actual browser project/auth checks remain exact; require real Firestore/callable evidence on owned ports rather than a mocked editor. No clock/timeout increase, guard removal, test skip, public contract change, cloud/VM call, production app/workflow edit or push. New config is explicit demo-only input retained/hash-bound before and after execution; no whole env directory export. Local success is not Linux/provider/production acceptance: CI reruns the exact new candidate and all27 pairs.

Final review/fix/verify and fresh source seal required before CI intake. Rollback only this repair's explicit hunks; preserve prior portability code and peer changes. Usage/cost Unavailable; no paid provider jobs; memory candidates None.

Observed local verification follow-up: the first2 real-app cases pass with the repaired owned configuration; the3rd case now exposes an independent fixture setup mismatch: it requests public `/roadmaps/dsa` but expects VI from localStorage, while the approved canonical locale contract selects public VI via `?lang=vi`. Fix only that test's initial URL to `/roadmaps/dsa?lang=vi`, preserving every existing VI/link/accessibility assertion and timeout. This is the same already-reviewed public-locale fixture reconciliation, not a product/i18n change or a new assertion waiver. Run all12 cases on fresh allocations after this setup correction.
