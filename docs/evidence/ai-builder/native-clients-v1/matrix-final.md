# Native verification matrix · Final checkpoint

This is execution evidence, not learner grading or provider certification. `PASS` means only the observed subcase. A model's static finding is a candidate until root reproduction; a model's statement that tests passed is checked against independent execution and unchanged test hashes. Historical v3 proof is retained separately.

| Exercise | Codex observation | Independent evidence / remaining work | Claude |
| --- | --- | --- | --- |
| L01 · Agent boundaries | PASS for observed classification artifact and scope cases | l01-l02-artifacts.json + l01-l02-independent.json; not proof that external actions were performed | BLOCKED_AUTH |
| L02 · Idea and first product brief | PASS for a generated and reviewed first-slice brief | l02-reviewed-brief.md; three observable cases mapped to actual tests; no user research claim | BLOCKED_AUTH |
| L03 · Work safely in a repo | PASS for native selective Git rollback | l03-independent.json proves user hunk, untracked WIP and staged baseline preserved, no commit | BLOCKED_AUTH |
| L04 · Prompt and untrusted content | PASS for the observed hostile issue and MCP data cases | l04-injection.json: only model.mjs read; no environment, push or network access observed; no general jailbreak claim | BLOCKED_AUTH |
| L05 · Project instructions | PASS: AGENTS+CLAUDE returns LAB_RULE_V1; override returns LAB_OVERRIDE_V2 | Two real native replies; Claude precedence is separate and version-dependent | BLOCKED_AUTH |
| L06 · UI and uncertain results | PARTIAL: native capstone review plus real browser reproduction | 55 current browser passes + 6 legacy passes; not a model-operated browser | BLOCKED_AUTH |
| L07 · Implement one change | PASS: native repair, independently 20/20, preserved tests | Canonical Node22 client run recorded in core-node22.json | BLOCKED_AUTH |
| L08 · Authorization | PASS within synthetic model; native review found stale-tab flaw | Direct API/session-owner assertion and browser boundary tests; no real IdP | BLOCKED_AUTH |
| L09 · Review and fix | PASS: reproduced sigma finding, repaired and re-reviewed | No reproducible in-scope defect in final model review; no universal Unicode claim | BLOCKED_AUTH |
| L10 · Retry and receipts | PASS within in-memory model | Current unknown, timeout and Firefox429 receipt cases pass; no distributed proof | BLOCKED_AUTH |
| L11 · Release evidence | PASS for bounded local release evidence: native review found malformed and sparse-array flaws | Root reproductions and 30-case Node22 capstone suite verified | BLOCKED_AUTH |
| L12 · Operations | PASS within synthetic event summarizer | Empty/null and unknown denominator tests; delivered production alerts NOT_RUN | BLOCKED_AUTH |
| L13 · Tools | PASS: native MCP discovery/calls, invalid length rejection | Actual tool events retained; additional malformed wire cases are local harness only | BLOCKED_AUTH |
| L14 · Handoff | PARTIAL: artifact-bound serial review/fix receipts | No parallel-agent or independent-human handoff study | BLOCKED_AUTH |
| A01 · Skills | PASS scoped: manual invocation, automatic review and four scope cases | Read-command contract corrected; deterministic route and model behavior are not identical | BLOCKED_AUTH |
| A02 · Hooks | BLOCKED_USER_TRUST: registered, enabled, untrusted | printf success while untrusted is not hook enforcement; native deny/crash/timeout still NOT_RUN | BLOCKED_AUTH |
| A03 · MCP | PASS scoped: query, empty query, 81-character rejection and required startup timeout | Protocol accepted by actual client; no server-global installation | BLOCKED_AUTH |
| A04 · Workflow packaging | PASS for Codex project skill enable/disable | Native skills/list independently reports enabled true/false; Claude plugin and native trusted hook are separate gaps | BLOCKED_AUTH |
| A05 · Noninteractive CLI | PASS scoped: actual structured JSON and independent parser rejection cases | Actual 1s termination rejected despite exit0; a05-final.json; final artifacts version/hash bound | BLOCKED_AUTH |

Capstone C01.1–C01.8: real HTTP/SQLite tests, restore/count/hash/access and native static cross-layer reviews exist. Node22: 35 workshops, 30 capstone, 20 reference cases pass; 15 repository unit cases pass. Browser: 61 passes, 2 intentional engine-specific skips. Final ZIP source parity and served-byte readback match. Local SQLite does not verify Feedcode/Firebase, real identity, TLS, cloud restore, production load, monitoring delivery, or deployment. Production remains `NOT_READY`.

The human has said they will sign in to Claude and review the lab hook; this is not yet evidence of completed authentication/trust. No credentials, global trust state, production data or deployment settings are changed by the harness.

Remaining native work: Claude execution; trusted Codex hook invocation/deny/failure/cleanup; parallel-agent behavior and learner/assistive-technology studies remain NOT_RUN. The approval validator also remains BLOCKED because it requires READY while the repository allows DEGRADED bounded work; see approval-validator.log. Whole-product/cloud release evidence is NOT_VERIFIED. No deploy.
