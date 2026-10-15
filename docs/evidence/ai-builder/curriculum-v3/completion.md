# AI Builder curriculum v3 — local completion

Integrated the researched upgrade into all fourteen nodes: 28 original concepts inside the existing 42 lesson slots, 19 bilingual workshops with 57 input/expected comparison contracts, five optional tool exercises and an eight-part local full-stack capstone. The map stays clean, five tabs remain, and deeper practice uses disclosure. Legacy Projects source is unchanged; exactly two obsolete v2 expectations in the earlier E2E suite were adapted without removing cases.

## Review and validation

Six serial root-author review cycles; fourteen actionable findings corrected. Final author review passes the scoped requirement/security/quality/failure/error/readiness/trade-off dimensions. This is not an independent human/team audit. [Review 6](review-cycle6.json), [review findings](review-findings.json), [quality review](code-quality-review.md).

- 36 focused unit checks pass; root/Functions compiler diagnostics clear, no emit. Formatting passes.
- Extracted ZIP: 58 workshop/capstone tests pass; reference model passes 20 tests. Starter intentionally retains 16 failing exercise cases.
- Full UI run: 85 pass, two native clipboard skips. Packaging follow-up: three engines pass exact ZIP readback. Account-state follow-up: 18 cases pass; six additional VI/EN 1280/320 warning/axe checks pass.
- Desktop/mobile, VI/EN, light/dark, keyboard/focus/history, zoom/touch, recovery/style fallback, tabs, session checks, downloads and relevant accessibility are covered. See [browser summary](browser-summary.json) and [Product Language Gate](product-content-review.md) (533 text/context pairs and 24 learner documents inventoried).
- Local capstone verifies API/session ownership, direct denial, canonical replay/conflict, competing SQLite connections, commit-response loss/readback, bounded migration/resume, backup/restore, safe metrics/errors, rate/quota and candidate/no-go contracts. Cross-account drafts/cards are cleared before a new read, including when that read fails.
- MCP correction negotiates the supported protocol; no shell/network/write tool is exposed. Native model/client behavior is not inferred from deterministic harnesses.

## Binding and compatibility

[Candidate](candidate.json), [74-file owned manifest](owned-source.json), [archive execution](archive-verification.json), [UI proof binding](ui-proof-binding.json), [preservation](preservation.json), [research mapping](coverage.json).

All owned source and 85 frozen preview artifacts match. All 84 non-ZIP compiled artifacts remain byte-identical to the full UI run; updated downloadable capstone/tool code is covered by current focused follow-ups. Peer execution-contract/index edits after build are separately recorded in [final binding](final-binding.json); they are not reviewed or certified by this task. No shared runtime was reset and no v2/Profile/Stage1 frozen evidence was overwritten.

Final optional repository indexes are DEGRADED (stale, CocoIndex health failed). Initial READY structural/semantic queries and the repository-authorized direct-source/hash/compiler/test/browser fallback support this bounded acceptance, not a clean repository-wide impact gate.

## Scope and remaining limits

Local implementation acceptance is complete. Whole-product production readiness remains NOT_READY/NOT_VERIFIED. No deploy, commit, push, new dependency, production write, app backend/schema/auth/rules change or paid AI request.

Real Claude/Codex invocation, native config/plugin loading/failure policy, model quality, Firebase/cloud restore, real IdP/TLS/HA/load, physical-device/native assistive-technology and learner-outcome studies remain unverified. SQLite/public accounts are explicitly educational; do not deploy the capstone unchanged. Session checkboxes are not grades/certification or production approval.

Local preview: http://127.0.0.1:5341/projects. Capstone sample: http://127.0.0.1:5342 (synthetic accounts only). The two owned idle servers remain available; no runner is left active.

Acceptance ledger: AI-BUILDER-CURRICULUM-v3; four local criteria. The final evidence-derived runtime report is `.ai-agent-kit/runtime/reports/AI-BUILDER-CURRICULUM-v3.txt` and its JSON counterpart. Broader production remains fail-closed regardless of local acceptance.

Memory candidates: None. Provider token usage and actual billed cost: Unavailable.
