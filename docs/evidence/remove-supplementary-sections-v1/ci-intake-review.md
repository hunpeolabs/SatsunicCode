# CI patch intake and review

Status: FINAL_OWNER_PATCH_RECEIVED; both test corrections and owner cycle16 review passed. Integrated affected coverage passed210 tests across9pairs; exact-SHA full37 GitHub CI follows the one authorized push. No workflow dispatch or rerun has occurred.

## Authority and ownership

The human authorized this integration chat to remove the two supplementary UI blocks, commit all reviewed local source, push main, monitor CI, and coordinate one push with other chats. The CI owner `01a14638-12c9-7803-b490-1b27044ef1ad` independently holds human approval for its scoped pipeline/fixture repairs, the unsaved-language hook, and DSA query preservation. Its no-push/no-deploy boundary is respected: only this integration chat owns source publication; provider/deployment authority is separate.

Canonical CI approval was read from the owner's `.ai/local/cicd-cleanup/approval.md`, plus `unsaved-language-plan.md` and `dsa-locale-plan.md`. The older shared `docs/plans/cicd-stability-cleanup-v1.md` pending plan is superseded and deliberately not substituted for that approval.

## Exact intake

- Foundation: `a83a027530a14615bb8d08d0404a51d5f71f9994`.
- Provisional 29-path patch SHA-256: `5496b71b16eb4babf3b7279e78fc7a564852a2b47f3d92a24693d7a6b65e1e0b`.
- Owner full-3 input digest: `271049868e633140fa9f8b09c631d27fa9763a28ef8a0a9d95b10dbced3f7018`.
- 30 of the owner's 32 resulting source hashes match exactly (including three already-integrated upstream files). DsaRoadmap intentionally combines query preservation and catalog unmount. Community has the later reviewed native UI consent initialization for three fresh contexts; all existing assertions remain. Both intentional differences were inspected.
- No backend runtime, dependencies, production configuration, permissions, or signed evidence changed in this 29-path patch.

## Reviewed behavior

Main push, PR and explicit manual CI remain; duplicate branch push and repeated backend compilation are removed. Java setup remains for every emulator lane. Per-lane artifact evidence remains mandatory. Canceled aggregate work stops; failed non-canceled matrices still aggregate diagnostics. Preparation blocker diagnostics survive failure; production artifacts and admission remain guarded. Unsupported automatic mode is rejected before deployment outputs because trusted post-deploy evidence acquisition is absent.

The existing ten-minute process deadline remains. Playwright finishes one minute earlier to flush diagnostics; timeout is still failure, retries remain zero, and no skip/flaky allowance is introduced. Owned cleanup stops browser consumers before emulator dependencies. Test fixtures use their actual navigation, locale, readiness and receipt-recovery contracts, with synthetic loopback/provider boundaries.

The unsaved hook grants one use to the exact accepted language navigation, clears unused permission in a microtask, and retains cancellation, later departure and beforeunload protection. The existing Studio regression covers cancel, accept, then a separately guarded departure. DSA topic updates retain lang and unrelated query parameters.

## Findings and validation contract

Owner review found a Workspace network-zero observer still matching obsolete callable names. It must match the current creation endpoints and receive a fresh affected Workspace run. The frozen full-3 results before that test-only correction are historical evidence, not a false aggregate for the final source.

The integrated source runs typecheck, unit, build/seal, release/config/harness checks, discovery artifact validation, entire general, general-builder and general-workspace lanes, and real-app plus projects-data on all three engines. The last two groups were added after direct-route dependency inspection; prior receipts are not falsely relabeled for changed app dependencies. GitHub will run all 37 lane/browser pairs on the exact single pushed SHA. Local macOS results do not certify Ubuntu, live providers or production.

Source secret-signature scan found no private key, GitHub token, OAuth refresh token or AWS access-key signatures in 317 candidate files; this is a bounded scan, not an exhaustive security claim. The release policy remains bootstrap. No provider run, Growth activation, tag, release publication or deployment is authorized by this intake.

Final owner 29-path patch SHA-256: `d53204de96abc8cb247d7225be5a6ef08bfe8910da7070955eb3e31a93ae9cd2`. Exact two-test delta already applied; the full patch was not reapplied. `final-ci-intake.json` records final hash comparison and affected-route evidence.

Final local proof: `final-local-validation.json`. General96, Builder36, Workspace33, projects-data11 per engine and real-app4 per engine. Six receipts use current cef69c source; three unchanged real-app receipts are individually verified with explicit dependency comparison, not repinned. Both integrated findings and failed receipts remain recorded.
