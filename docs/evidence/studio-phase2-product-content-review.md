# Product Content Review — Studio phase 2

## Scope

Studio shell and its remaining management modules, public project/lab reader, own progress and organization interview workspace. Audience: editors, reviewers, scoped administrators, assigned support staff and learners. Purpose: publish learning material and manage scoped operational work with clear outcomes. Vietnamese/English responsive web, existing SatsunicCode brand, native forms/buttons/links and keyboard behavior. Apple HIG is a human-centered reference, not an Apple platform contract; target is web. Source/reference contract reviewed in `.ai/rules/product-content-integrity.md` and write-product-content skill. Review date2026-10-10; engineering reviewer/root supplies final independent decision.

## Context and inventory

Verified business/data facts are documented in `docs/operations/studio-phase2.md` and source callables. The explicit source inventory is `studio-phase2-content-inventory.csv`: file, line, VI/EN pair and applicable state. It covers short labels, permission names, actions, waiting/empty/error/recovery strings in current management/public modules. Dynamic published titles, staff display names, contributor content and dates are data rather than invented UI copy; safe staff labels and runtime locale formatting are used. Internal IDs are not editable business labels. Public enums are mapped to human labels. The released-history view says restore as draft, matching the server's action.

No invented business quota, retention promise, mastery claim, production-health status or candidate interview action. Technical import/file/rate limits are documented separately. Provider state is explicitly unverified. Public fallback preserves existing paths/statuses.

## State coverage

| State | Content and behavior | Evidence |
| --- | --- | --- |
| Default/action | Save draft, Request review, Review, Release internally, Assign, Submit work, Restore as draft; independent actions depend on current actor and state | Current module forms and callable transitions |
| Loading/pending/disabled | ResourceState loading; command busy disables action; uncertain outcome blocks new actions and exposes Check again | `Management.tsx`, command-state unit tests |
| Empty/true zero | No matching content / No items yet; zero queue bar has zero width; reviewed evidence empty state never means score0 | `StudioLibrary`, `ManagementOverview`, progress reader |
| Success | Saved, Review saved, File checked, Proposal submitted, Studio access granted | Exact command-specific confirmation after transport success |
| Error/recovery | Check field inputs; Reload after conflict; Retry lists; Check again reuses pending command; confirmed save with failed refresh says saved and requests reload | Current shared hook and error mapping; integration conflict/receipt coverage |
| Offline/stale/partial | Unknown response retains payload/callback; import ready/succeeded/invalid/unknown states; unavailable scoped count uses unavailable | Command-state executable tests; integration import checks; overview source |
| Unauthorized/forbidden | No Studio/interview access, current grant/member checks; anonymous redeem uses in-place sign-in preserving fragment | Capability gate and private-reader integration/rules |
| Consequential choice | Unsaved edit confirmation, linked milestone/criterion removal confirmation, exact old/new access scope and independent approval confirmation | Shared dirty guards, ProjectFields, StudioAccess |

## Data semantics

Self-marked progress uses “Tiến độ bạn tự đánh dấu”. Reviewed outcomes use “Kết quả đã được chấm”; a completed review does not mean attained outcome. “Chưa quan sát được” remains an explicit result, never converted to zero. Mandatory non-Met or missing mapped evidence yields no reviewed evidence. Project history is immutable and current evidence is separately revoked/superseded.

Report upheld says handled rather than published. Salary decisions and actual safe snapshot availability have separate wording. Private support rows include an opaque reference and precise time so dispatchers can distinguish requests without owner/body. Conversation notes label You/Learner/Support and internal notes. Access approval shows proposed tasks, tracks, organizations, expiry and current scope; UID remains an implementation identity. Assignment displays its actual bounded read-until time.

Counts are current bounded scoped queue counts with source/time. Exceeding bounds, unavailable service or permission is not displayed as zero. Local dates use VI/EN browser locale; UTC is explicit in the grant expiry input. No trend is shown without a time series. File sizes/limits are explicit. Provider state is unverified, not healthy.

## Mandatory human interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Sidebar follows operational jobs; each detail's actions and public/private outcomes match its domain service. Actual project and interview browser flows reached DB and readers. |
| Agency | PASSED | Preview before submit; explicit review/approval and restore-as-draft; unsaved confirmation; immutable attempt history; uncertainty retry cannot change intent. |
| Responsibility | PASSED | Current scope/member checks and strict private SDK rules; no learner UID/body in dispatch; no raw salary in generic moderation; no self-review or self-grant. |
| Familiarity | PASSED | Native labeled forms, table/pager, grouped tabs and five-step author forms; everyday VI/EN labels instead of database/action enums. |
| Flexibility | PASSED | Paged tables/history; own project and roadmap choices; responsive horizontal mobile nav; VI/EN and existing theme; no arbitrary first-page-only selector. |
| Simplicity | PASSED | Domain fields appear in their step/tab, no generic JSON editor outside explicit import flow; UUIDs generated internally; success and recovery explain one next action. |
| Craft | PASSED | Shared Field/Stepper/Tabs/DataTable/Pager/ResourceState; final mobile DOM confirms headers are not display:none after removing the earlier th override; actual1280/390 overview renders cleanly in VI/light and EN/dark. Full automated AT/axe sweep was not run. |
| Delight | PASSED | Concrete feedback and retained input make progress predictable; charts have a table alternative; no synthetic celebration, fake metrics or obstructive animation. |

## Platform fit and in-context evidence

Responsive web native controls and semantic headings/labels; tabs are button groups with aria-pressed, avoiding incomplete ARIA tab semantics. Stepper uses aria-current. Data tables retain semantic column headers at narrow widths; chart uses region/figure rather than hiding interactive controls inside role=img. Existing blue/white/light surface and dark theme are preserved. No Apple-only imagery/conventions copied. No new motion.

Current actual-screen evidence: `studio-p2-overview-desktop.jpg`1280, `studio-p2-overview-mobile.jpg`390 and `studio-p2-overview-mobile-en-dark.jpg`390. Root browser also verified real independent interview release/private reader, project submission/assigned review with Not observed and no evidence, and progress/support choices. These are local synthetic checks. Additional module acceptance and final review are recorded in the completion report; final mobile DOM header check passed, but later CDP Emulation/Input timeouts prevented a complete final nav/AX repeat. This tooling limitation is not classified as an application failure. this content review is not independent production approval.

## Gate results

| Dimension | Status | Evidence |
| --- | --- | --- |
| Eight principles | PASSED | Current source semantics, shared controls, actual screenshots and browser flow readback above |
| Target-platform fit | PASSED | Responsive web semantics and native form interactions; no platform imitation |
| Meaning matches behavior | PASSED | Domain rules, explicit result/availability separation and callable tests |
| Audience/context | PASSED | Learner own work, editor publishing, staff scoped queues; no admin database jargon in tasks |
| Natural VI/EN | PASSED | Source inventory, concise labels, contextual outcomes and recovery |
| State coverage | PASSED | Table above plus full integration/rules checks in completion evidence |
| Final independent product review | PASSED | Cycle3 studio_review, current172-file digest164de2f3b574787b5c286c5bb23f0c9a0a9b77846416510355e57c7e39d544ac; decision in studio-phase2-final-review.json |

Residual limitation: automated unknown-response logic has focused executable core tests; end-to-end network loss injection through the supported browser interface was not run. No claim that screenshots alone validate every module, accessibility rule, or provider deployment.

Cycle2 correction: mobile active navigation now positions after capability/account gates and responds to breakpoint changes with cleanup. Cycle3 independent reviewer executed six assertions against the exact effect using DOM stubs; all passed. This verifies effect behavior, not final rendered geometry. The final browser repetition remains NOT_VERIFIED due CDP focus/input timeouts; this limitation does not convert into an executed browser pass.
