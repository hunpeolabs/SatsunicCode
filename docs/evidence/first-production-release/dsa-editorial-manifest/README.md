# DSA editorial release manifest

Status: **FULL OFFLINE VALIDATION PASSED; HUMAN/PRODUCTION GATES PENDING; NOT EXECUTABLE**. This artifact prepares the entire 450-problem release; it does not publish or approve anything.

- `manifest.json`: 450 bindings, 900 EN/VI inputs, 3,600 stable action UUIDs, exact source hashes and approved actor-role hash mapping.
- `manifest.sha256`: byte-level seal. Any input change, including reviewed rights/outcome text, requires a new manifest revision, new digest, and new action UUIDs for the changed input. Preserve the old revision and reconcile existing receipts first.
- `REVIEW-INDEX.md`: all 450 readable review packets, including full public examples, constraints and starter code.
- `content-review.json`: per-problem flags and explicit missing review evidence.
- `validation-cycle1.json`: preserved failure: five trailing-space titles conflicted with Studio title trimming.
- `validation-cycle2.json`: full validation passed after the backend owner aligned descriptor comparison with existing trim semantics. All 900 inputs/3,600 commands and 3,600 identical replays passed through the real registry/planner in memory. Original artifact hashes were preserved.

## Execution protocol after release gates

1. CI's deployed callable/registry must match the final reviewed manifest source closure. Verify actual Google Auth, AppCheck, current grants, expiry and actual UID-to-role mapping. The manifest contains hashes, not credentials or impersonation authority.
2. Re-read all exact content IDs and published pointers using the authorized read path. The initial-publication plan expects absent records and pointer revision zero. Existing content or partial work requires receipt/version reconciliation, not overwriting or resetting data.
3. Have the designated actors review all relevant packets, rights and localized meaning. Source draft markers and schema validation never constitute approval. Resolve content flags before freezing the final executable input.
4. The author saves and submits each locale with expected revisions 0 and 1. The independent reviewer approves and publishes at revisions 2 and 3. Empty dependency lists reflect the current standalone artifacts; adding links requires resolving real published dependency versions and regenerating the affected actions.
5. Each pair uses the same expected promotion revision zero for initial staging/promotion. The first locale stages; the second promotes. Confirm the actual response before continuing. Author and reviewer use their own real authenticated sessions.
6. Persist the exact request UUID/payload before dispatch. On timeout, retry the identical payload and UUID under the same actor; never generate a fresh UUID or infer success. On conflicts, denied access, expired grants, changed dependencies or unknown outcomes, stop and reconcile.
7. Respect the existing 120 successful commands per actor per fixed minute. Throttle below that boundary with headroom for other work. The offline simulation uses a synthetic clock; it is not measured throughput or a live scheduling guarantee.
8. Read back all 450 current pointers, 450 immutable pairs, 900 versions and locale aliases, matching binding hashes and approval/identity rules. Independently verify actual execution qualification and learner Run/Submit; publication alone cannot open execution.

Do not use the generic Studio bulk importer for bound DSA, seed public collections directly, run a single giant transaction, fabricate approvals, mint impersonation tokens, or silently extend the seven-day grants. CI remains sole deploy/provisioning owner; normal authorized editorial calls remain application operations.

## Evidence limits

Both validation cycles invoked the real registry and transactional planner in memory with synthetic identities only; it made no network calls. This is separate from the earlier 18 handler/emulator tests and from real Google/AppCheck or production proof. This packet now accompanies 16 approved wording edits, 11 v2 revisions with exact v1 archives, and literal browser archive imports. Full human semantic/rights and rendered product-language reviews remain pending for all 450; no successful handoff or production-ready claim is made.

Latest seal includes the published-reader boundary and its regression tests. `validation-cycle3.json` repeats the full manifest simulation; `title-boundary-results.json` is an independent rerun of the backend title-boundary tests. That earlier cycle preserved all hashes. The subsequent content-v2 cycle intentionally changes 11 current bindings, preserves their 11 exact v1 hashes, and keeps the other 439 bindings unchanged. See review.json for current evidence and digest.

## Content v2 correction cycle

All 450 active packets now reference the current manifest. Eleven historical v1 packets are retained separately in `historical-review-packets/`; they are not current publication inputs. `ai-review/applied-content-fixes.json` records exact scope, and `ai-review/REVIEW.md` records findings, fixes and limitations. The real lazy archive loader has a red/green regression. Human approvals and production release remain pending.
