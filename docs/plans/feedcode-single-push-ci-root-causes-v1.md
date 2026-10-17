# Feedcode: one reviewed push and evidence-driven CI repair

Status: LOCAL_FIXES_VERIFIED; ONE_PUSH_AND_EXACT_SHA_CI_PENDING. The user authorizes completing the UI removal, committing local code, one main push, and monitoring. New CI defects require a concrete impact/fix plan before implementation. No rerun or workflow dispatch has been issued by this task.

## Confirmed baseline

- Main at inspection: `a1de9a5e50dd770dffb14af8f4ccd2d82a97b56c`.
- Failed main run: https://github.com/phamhungptithcm/SatsunicCode/actions/runs/38944510152, attempt 1.
- Clean integration foundation: `a83a027530a14615bb8d08d0404a51d5f71f9994`, verified descendant of main. It includes the local platform snapshot and eight upstream commits through `7080afe`, plus Builder/editor fixture fixes.
- The initial local branch was 36 commits behind main. A provisional 354-path local snapshot was preserved as `08754917235fa6d360972c89999ce096f50724eb`; its merge was superseded by the already integrated clean release foundation after comparing source paths and receiving owner confirmation.
- Raw CI artifacts remain in `/private/tmp/feedcode-ci-failure-artifacts-38944510152`; only findings belong in tracked documentation. Cache files, emulator state, logs, temporary clones, credentials and raw provider evidence are excluded from source intake.

## Failure register and concrete repair approach

| Failure | Verified evidence | Repair and acceptance |
| --- | --- | --- |
| General capstone fixture is unreachable | Five AI Builder capstone/session tests fail with `ERR_CONNECTION_REFUSED` at loopback port 5342. | Own the required service lifecycle in the correct E2E lane: start, readiness-check, verify source/build binding, then clean only owned processes. Confirm API, persistence, account isolation and recovery assertions execute. Do not hide missing infrastructure with retries. Existing upstream/CI-owner work is the intake candidate. |
| Authored workspace expects a stale revision | The browser renders `dsa-434-v2`, while the test expects `dsa-434-v1`. | Resolve the registered current revision from the authoritative catalog fixture and assert that exact revision plus actual problem content. Exercise algorithm and native examples on all supported engines. This is addressed upstream; verify it survives intake. |
| Vietnamese rights preview does not select the app locale | The VI test navigates with `?locale=vi` and times out locating `Nguồn & quyền sử dụng`. The repaired fixture sets the app's actual locale source before mount and supplies `lang`. | Keep fixture routing and LanguageProvider in agreement. Verify EN/VI at 1280/390 widths, keyboard opening, exact localized rights text and overflow. Preserve source-rights assertions. |
| WebKit does not reach result checking after Run | Historical run clicks Run and then times out waiting for `Check result`. The actual upstream diff retains the manual result control. | Upstream `fa09eea` activates Run/Submit with native Enter after enabled checks, avoiding pointer-scroll/stability work consuming the synthetic one-second readiness window. Keep manual result checks, exactly two execution creates, draft/result refresh and all expiry enforcement. Do not replay Run/Submit. All three engines must pass. |
| General account and Builder UI expectations drift | Account saved item assertion cannot find `Contains Duplicate`; guest preferences and VI Builder cases time out. | Use the existing owner-specific seeded publication and actual mobile menu/locale controls. Check a rendered ready state before interaction; review each case's artifact rather than globally increasing timeouts. Remaining cause details must be tied to the CI owner's current fix manifest. |
| Local Workspace geometry measured before cloud draft initialization | CI owner reports full-2 passed 35/37 lane/browser pairs but one Workspace case measured a toolbar during initial loading. | Wait for draft initialization before geometry measurement; keep the 100px constraint and draft save/reload protections. Fresh full-3 uses a new immutable input seal; earlier receipts do not certify it. |


## Additional verified local findings

- Community company selection: the Salaries deep link hydrates its selected company label asynchronously, while the test immediately fills the same label. The recorded failure contains the doubled name. The correction waits for the deep-link value, opens the list with ArrowDown, waits for the exact option, selects with Enter and retains the contribution/receipt assertions. No application change, arbitrary delay, retry or timeout increase.
- Workspace network-zero assertion: the observer matched legacy runDsa/submitDsa names. It now matches the actual createDsaRunV1/createDsaSubmissionV1 callable endpoints, retaining the zero-request requirement. The final Workspace lane validates the stronger assertion.
- Integration command environment: an initial local orchestration incorrectly exported demo VITE variables to packaging contracts. Production configuration correctly rejected them. Scope demo variables only to web build; the unchanged repository workflow already does this. The corrected invocation passed all 537 release contracts. Keep the failed invocation as diagnostic history; do not weaken the guard.
- A separately reviewed three-file operator budget delta implements the directly approved USD10 all-in testing cap and USD100 monthly ceiling. All 41 publisher tests and integrated typecheck pass. This changes no provider state, credentials, Functions runtime or web build and does not establish qualification for the broader 134-member candidate.

Validation is proportional and source-bound: 35 unaffected lane receipts were revalidated by the CI owner against unchanged assigned specs, application/runtime/helper/build bytes. General and Workspace receive complete final runs for their two changed tests. The integrated UI-removal candidate separately validates general, general-builder and real-app on three engines. These scoped receipts are not presented as a uniform final-source 37-pair aggregate; GitHub executes that gate on the single pushed SHA.

## Integration and regression sequence

1. Keep one main push owner in this chat. Other release/provider chats acknowledged HOLD on push/trigger. CI owner retains its clone and matrix ports until explicit release.
2. Start from exact clean `a83a027`; apply the two approved UI removals and directly affected catalog assertions. Keep main roadmap/Builder features and direct content URLs.
3. Receive the CI owner's final patch, path allowlist, baseline, file hashes, review and complete matrix receipts. A partial or earlier snapshot is not accepted. Apply hunks preserving both the DSA locale fix and catalog-mount removal.
4. Compare the final candidate against the selected local-source manifest. Record code already included, superseded upstream fixes, and excluded non-source artifacts. Review actual conflicts rather than copying an old working directory over main.
5. Build and seal the exact integrated candidate; run typecheck, release contracts, unit/security checks and all required source-bound E2E lanes. Coordinate ports. Any failure gets one evidence-backed repair plan; no unchanged workflow reruns or weakened checks.
6. Review staged files, credential signatures, policy/workflow deployment conditions, identity and remote divergence. The source push does not authorize Growth activation or provider runtime changes. Keep bootstrap deployment gated by explicit dispatch.
7. Commit with Conventional Commits, normal-push the exact reviewed SHA to main once, and read back remote SHA. Monitor the automatically created workflow by exact SHA/run/attempt. Do not dispatch a second workflow.
8. On CI failure, preserve job/test artifacts and produce a delta plan: root cause, affected files, minimal correction, negative/regression coverage, local proof, and criteria for one subsequent reviewed push. Do not claim all errors are permanently eliminated from one green run.

## Current checks and boundaries

- Original removal: web TypeScript check and 64 discovery unit tests passed; local in-app browser confirms both sections absent in EN desktop and VI 390px, main roadmaps present, no VI mobile horizontal overflow, direct VI guide still readable.
- Clean release foundation plus removal: backend build and 532 release contract tests passed locally. Fresh dependency install resolved an initial shared-dependency checksum mismatch without weakening serializer checks.
- Final affected integrated validation:210tests across9pairs passed; six current-seal receipts and three exact unchanged-dependency receipts. Full37 exact-SHA GitHub matrix pending publication.
- GitHub final SHA, push and CI outcome: NOT_RUN until final candidate is ready.
- Backend source seal has 134 members and is NOT the separately qualified deployed 118-member runtime. No provider qualification, production readiness or Growth activation is inferred.
- Memory candidates: None. Token usage and billed cost: Unavailable.

## Integrated WebKit document-teardown correction

The first integrated run passed real-app Chromium and Firefox (4/4 each). WebKit failed the changed roadmap-to-direct-URL test; the following two serial cases were skipped and are not counted as passed. The failure receipt is retained under `/private/tmp/feedcode-final-ui-e2e-3gffhiel` and cleanup was FREE_BIND_VERIFIED.

Trace timing: hard navigation starts at 15478.236 ms; pageError follows at 15484.683 ms. Two Firestore Lite publicSiteConfig/current reads from the old document fail without an HTTP status. Later requests to the same endpoint return HTTP200 with the exact allowed origin. Both application and SDK paths already catch rejected reads. This supports an old-document unload race, not a persistent CORS configuration defect.

Final reviewed correction within the approved affected-test scope: remove only the newly introduced, redundant hard-navigation/reload sequence from the catalog-removal test. With the catalog removed, its old link-click workflow no longer exists. The first test already independently verifies direct published URL access, owned draft/result after reload, Run/Submit, exactly two creates and no page errors; it remains untouched. The second test retains positive roadmap visibility, catalog/heading absence, no Practice links, zero page errors and a roadmap screenshot. CI peer and root independently approved this exact scope. A proposed networkidle variant was prepared but never browser-tested or published and was superseded before the new run. No application, CORS, credentials, error filtering, sleep, timeout or retry changes. Re-run complete WebKit first on a fresh seal, then the nine affected integrated pairs; stop and inspect any new failure.

## Fresh-context consent fixture correction

Integrated final4698 General passed95/96; community moderation timed out because `analytics-choice` intercepted the native Save decision click. The immutable failed run is `/private/tmp/feedcode-final-ui-e2e-v2-vvyxn3yp`, runId `ui-removal-final-e87b713a086a`; cleanup was FREE_BIND_VERIFIED and remaining lanes stopped. This is not a timeout-capacity hypothesis: the trace explicitly identifies the intercepting Privacy overlay.

Source and CI peer review found three independent fresh contexts in community.spec.ts (contributor, moderator, guest), none with consent initialization. Emulator growth is enabled, so each initially renders the real consent UI. Within the approved fixture-repair scope, add one helper that awaits the exact consent region, clicks Turn off analytics normally, and asserts absence; invoke after the first companies navigation in each fresh context. Reused moderator context and reload preserve the choice. No conditional visibility race, forced pointer event, global storage seeding, app/consent/security change, timeout increase, assertion removal or retries.

Validation: current typecheck, one complete affected General run, then remaining Builder/Workspace/projects-data lanes. Reverify prior real-app receipts against their original seal and prove their application/runtime/assigned-spec dependencies are unchanged; report mixed historical input digests honestly, never a unified exact-source aggregate. GitHub still executes all37 pairs on the final pushed SHA.
