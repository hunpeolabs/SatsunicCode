# Studio v1 — design evidence and review

Task: `SATSCODE-STUDIO-V1-DESIGN`, 2026-10-10, America/Chicago.
Scope: source investigation, comprehensive phased design, standalone interactive prototype and review. **Application implementation remains pending approval. Production: NOT_READY.**

## Repository brief

- Baseline commit: `d72dfb0605416752da8590206e33a932a673e9c0`.
- Gate command: `python3 .ai/scripts/check-repository-intelligence.py --json --refresh-if-stale` → READY, CodeGraph/CocoIndex current and healthy before design.
- Structural retrieval: CodeGraph routing/auth/community/publication query; semantic retrieval: CocoIndex Studio/admin/roles/catalog/privacy query; source verification in the RFC evidence table.
- Stack verified from manifests: npm workspaces, Node ≥22.12.0 (Functions 22), TypeScript, React/Vite, Firebase Auth/Firestore/Storage/Functions, shared Zod contracts/pure domain modules, Vitest and Playwright.
- Entry points: `App.tsx` Shell, `functions/src/index.ts`, community mutation/query callables and current learner readers. Stores: Firestore public/private projections, Storage private/staged/published logos; RTDB default-deny.
- Impact: new Studio boundary and scoped backend, retained community transitions, future catalog reader + server allowlist migration. No runtime/backend/Rules/dependency changes made in this task.
- Important source/docs conflict: older architecture/status/access documents contain historical “not implemented” community descriptions. Current source verifies more functionality. Live activation and private staff authorization were not verified.
- Confidence: high for the inspected current source and prototype; proposed architecture requires implementation validation; production/provider status NOT_VERIFIED.
- Related tests, ADRs, specifications and exact planned files/functions are in `docs/plans/studio-v1.md`.

## Product content review — disclosed prototype proxy

Surface: internal web Studio prototype; staff authoring/moderation/operations; VI/EN, light/dark. Business goal: make decisions with correct scope, public effect and acknowledged state. Source of truth for the real system remains server domain state; prototype data is synthetic and memory-only.

References applied: `.ai/skills-src/write-product-content/SKILL.md`, product-content integrity/profile, Apple human-interface principles reference and surface patterns. Apple-specific HIG controls are not applicable to this web prototype. Platform behavior follows native web inputs/buttons/dialog and established Satsunic branding. [WAI modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) was checked 2026-10-10 for Tab, Escape and focus return. No Apple-only visual assets or interactions copied.

Assumptions: comprehensive internal Studio split into phases, explicitly selected by the user; synthetic staff/session/case data for design review. Unknowns: named staff, activation target/budget, source rights approvals, retention, support/access policies and operating SLOs remain owner decisions in the RFC.

### Inventory

`studio-v1-content-inventory.json` is generated from the prototype source and contains **194 complete strings per locale**, exact keys and text, plus dynamic value classes. It covers all navigation, headings, controls, form hints, dialog consequences, status messages and recovery strings. No product application strings were modified.

| Location / group | State | Proposed content role | Behavior evidence |
| --- | --- | --- | --- |
| Shell/nav/brand | default/focus/mobile | destination names, current page, language/theme, demo session | Native navigation buttons, visible current item, mobile close/Escape |
| Prototype banner and metric labels | default | explicit synthetic data; sample counts vs real unknown provider state | Persistent banner, per-card source label, no true-user metric |
| Content list/search/tabs | default/filter/empty | type/status/revision, current-list search, no-results | Filtered empty and recovered row → editor tested |
| Editor fields and helper text | default/edit/save/preview | content language, draft title/outcome/body, rights, session-only save | Acknowledgement says memory-only; reload resets; text preview escaped |
| Review/validation/publication | pending/disabled/blocked | exact hash binding, validation not run, staged publishing and restore | No real publish endpoint or enabled backend claim |
| Community kind/queue/detail | default | company/review/salary/report meaning and public preview | Review detail synthetic; report upheld = remove review; salary approval ≠ aggregate publication |
| Decision dialog/reason | confirmation/cancel/simulated success | exact review r3 effect, contributor-visible reason, no internal notes | Native form min/max plus trimmed reason validation; cancel/Escape/focus tested |
| Operations/access/audit | unavailable/proposed/illustrative | source vs provider state, no credentials, no created grants or real audit events | Rendered VI/EN checks, read-only descriptions |
| Scenario selector and feedback | loading/empty/error/offline/conflict/forbidden/stale/partial | safe next step, no write controls while unresolved, no invented zero | Eight actual rendered scenarios in browser evidence |
| Dynamic data | editing/preview | synthetic counts, sample IDs/revisions, brand, ready-state code, draft text | Inventory lists classes; escaping/textContent prevents HTML execution |

Current content in real Studio: not applicable, because no Studio exists in the application. Proposed copy is a design, not a claim that the described server actions are implemented.

### State coverage

| State | Applicable / result | Current prototype evidence |
| --- | --- | --- |
| Default/action | PASSED | Navigation, table/list, editor, detail and operations rendered |
| Loading/pending/disabled | PASSED | Loading simulation, no mutation controls; validation labeled not run |
| Empty/no result/true zero | PASSED | Search no match distinct from missing backend; no real totals fabricated |
| Success | PASSED | “Kept in session” / “simulated decision”; never server publication success |
| Error/recovery | PASSED | Error scenario and reset/retry; editor memory retained |
| Offline/stale/partial | PASSED | Separate descriptions; mutations unavailable; no stale data reused silently |
| Unauthorized/forbidden | PASSED | Generic denial; zero page actions; no sensitive resource existence exposed |
| Confirmation/destructive | PASSED | Synthetic review decision, effect text, cancel focus, reason validation; real destructive operations absent |

Data semantics: counts 04/02/03 are explicitly illustrative; missing production observation stays “Not verified”. Salary example is synthetic gross VND/month × 13 → annual base, not FX conversion or take-home pay. Public statistics depend on the actual domain privacy gates. No real timestamps/actor identity shown; sample event IDs are illustrative. Dates/timezone/real numeric localization must use the approved source metadata and `Intl` during implementation. The reader cannot infer private ownership from the prototype.

### Mandatory human-interface principles

Results below apply to the **design prototype proxy** and executed checks, not production accessibility certification.

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Overview prioritizes queue/edit/blockers; list → detail → decision is explicit |
| Agency | PASSED | Cancel, Escape, focus return, editable draft and preview; consequence before confirmation |
| Responsibility | PASSED | Synthetic data disclosed; source/provider uncertainty; salary privacy; contributor-visible reasons |
| Familiarity | PASSED | Native buttons/forms/dialog, Satsunic palette/font stack and task terminology |
| Flexibility | PASSED | VI/EN parity, light/dark, 390/768/1280/1440 checks; long text reflows; controls ≥44px; keyboard paths |
| Simplicity | PASSED | One page task at a time, concise labels, no fake analytics charts or decorative motion |
| Craft | PASSED | Distinct adverse states, escaped preview, native labels, named dialog and safe focus wrapping |
| Delight | PASSED | Preserves draft through simulated offline recovery; retains context and returns focus without excessive interruption |

### Platform and pattern checks

| Pattern | Result | Evidence / limit |
| --- | --- | --- |
| Writing/labels/controls | PASSED | 194 key pairs, persistent input labels, explicit scope/status strings |
| Feedback/interruption | PASSED | `role=status` for simulated outcomes; no forced success or timeout certainty |
| Consequential choices | PASSED | Named dialog, effect, contributor reason, least-destructive initial focus, cancel |
| Contextual help | PASSED | Inline rights/privacy/validation guidance where decisions happen |
| Permission/privacy/accounts | PASSED | Proposed roles explicitly illustrative; no login/grant/provider action |
| Accessibility/localization | PASSED for proxy checks | DOM accessible names, keyboard Tab/Shift+Tab/Escape and mobile controls; both languages rendered |
| RTL | NOT_APPLICABLE | Supported design locales are Vietnamese/English; RTL not claimed |

Gate dimensions: human-interface principles, target-platform fit, meaning/behavior, audience/business context, natural respectful tone, brevity, state coverage, semantics/privacy, terminology and in-context verification **PASSED for this proxy**. Accessibility/localization pass covers only rendered names, focus, native interactions, locale parity and representative text expansion checked here. Real screen-reader testing, automated axe, 200% browser zoom, cross-browser and physical-device validation are **NOT_RUN** and remain mandatory before implementation acceptance. No WCAG conformance claim is made.

Product Language Gate: **PASSED for proposed content in the disclosed prototype proxy; production integration NOT_RUN**. Implementation must rerun the gate against real acknowledged backend behavior, not inherit this result.

## Verification actually executed

| Check | Status | Evidence |
| --- | --- | --- |
| Repository intelligence before design | PASSED | READY, both indexes healthy/current |
| Baseline relevant unit tests | PASSED | `npm test -- tests/unit/community.test.ts tests/unit/compensation.test.ts tests/unit/progress.test.ts tests/unit/domain.test.ts tests/unit/dsa-reference.test.ts` → 5 files, 21 tests |
| Baseline frontend/backend typecheck | PASSED | `npm run typecheck` exit 0 |
| Prototype JS syntax | PASSED | Extract inline JS to `/tmp/satsuniccode-studio-check.js`; `node --check` exit 0 |
| Locale parity/inventory | PASSED | Generator → 194 keys per locale, no missing EN key |
| Prototype safety | PASSED within scope | No fetch/XHR/WebSocket, browser storage or Firebase; escaping/textContent; restricted loopback server routes and `connect-src 'none'` |
| Design/API/compatibility architecture review | PASSED as proposal | RFC sections 6–15; private/public separation, current source mapping, reader+server migration, rollback |
| Navigation and safe editing | PASSED | Filtered/no-match → editor; session save; offline recovery; script-like input remains text |
| Confirmation/failure paths | PASSED after fix | Dialog focus wrap in both directions, Escape returns focus; eight non-success scenarios |
| Visual/responsive | PASSED within measured scope | 390/768/1280/1440 no page overflow in checked views; mobile EN dark / desktop VI light / tablet / moderation images |
| Web production build | NOT_APPLICABLE | No web application, dependency or bundle source changed; standalone design HTML only |
| Studio backend/rules/integration acceptance | NOT_RUN | Proposed APIs/collections not implemented; existing application unchanged |
| Automated accessibility / real screen reader / zoom 200% / cross-browser | NOT_RUN | Prototype has manual keyboard/DOM evidence only; implementation must validate these |
| Database migration / provider / deploy | NOT_RUN | No migration, provider mutation, grant or deployment authorized/performed |
| Public SEO/GEO | NOT_APPLICABLE | Internal design; noindex/referrer controls present; no public site change |
| Motion | NOT_APPLICABLE | No material animation; reduced-motion CSS fallback present |
| Diff self-review | PASSED | Only new design/RFC/evidence artifacts attributed to this task; preexisting WIP preserved |
| Mandatory final review | PASSED for design scope | `docs/evidence/studio-v1-final-review.json`; no implementation-readiness claim |

Browser evidence: `docs/evidence/studio-v1-browser.json`; final screenshots: `studio-v1-desktop-vi.jpg`, `studio-v1-mobile-en.jpg`, `studio-v1-tablet-en.jpg`, `studio-v1-moderation-vi.jpg`. Browser warn/error log query returned `[]` at the end. These are prototype screenshots, not authenticated backend or production evidence.

Serving note: initial sandbox loopback bind was denied. The scoped loopback server was then allowed through the escalation tool and serves only prototype HTML, this plan and brand SVG; it exposes no directory listing or repository configuration. This did not restart any existing application runtime. The local design tab is kept open as a deliverable.

## Review cycles

**Cycle 1 — findings and fixes:**

1. Filtered table replacement could leave new edit buttons without handlers. Corrected through delegated page navigation; filtered result → editor tested successfully.
2. One localization key conflated “content awaiting review” with the review contribution kind. Split into separate meaning keys; rendered review/salary/report screens verified.
3. Decision dialog needed an accessible title binding and reason-help association. Added IDs/ARIA; DOM snapshot verifies named dialog and label.
4. Native browser Tab at the final control allowed focus to leave the dialog in the actual test. Added bounded Tab/Shift+Tab wrap; rerun shows `confirm → reason` and `reason → confirm`, both contained; Escape returns to approval button.
5. Long unbroken preview text risked overflow. Added bounded word wrapping; 390px test yields document width 390 and preview `scrollWidth == clientWidth == 322`.
6. Draft/input feedback could survive navigation and mislead on a different page. Clear it when changing destination; final cycle reviewed.
7. Initial surface-loop test used unsupported `level` selector option and failed strict matching. Corrected to the observed `h1` selector and reran all seven EN navigation surfaces. This was a test invocation error, not a product pass.
8. RFC initially needed scale limits and migration detail. Added existing 250-row salary guard, static server/draft allowlist compatibility, proposed capacity/cost contract and phase exits. No operational cost or throughput invented.

**Cycle 2 — current review:** all design-scope requirements, source mapping, safety, copy, failure behavior, compatibility proposals and recorded limitations reviewed against final files. Focus and overflow fixes rerun in browser. Final syntax/static/locale checks rerun. No high/critical actionable issue remains within the executed design checks. This is a self-review, not a claim of independent engineer approval.

## Compact completion report

| Design acceptance criterion | Weight | Status |
| --- | --- | --- |
| Source-backed scan and current-state/unknown separation | 20% | Completed |
| Comprehensive functions and phased scope | 20% | Completed |
| Business/backend/security/data/recovery flows | 20% | Completed |
| Interactive visual design and state coverage | 20% | Completed |
| File/function impact, tests, deployment/rollback and review evidence | 20% | Completed |

Design deliverables: **100% of the five stated design criteria**. Studio application implementation: **NOT_STARTED**. Production readiness: **NOT_READY**. Next required action: human review/approval of `SATSCODE-STUDIO-V1` phase 1, then implement and verify that phase against real services.

Git: baseline source unchanged; worktree was already dirty with 34 tracked evidence images and two untracked generated/cache directories. New task artifacts are uncommitted. No commit, PR, Jira update or deploy performed. Optional runtime CLI `ai-agent-kit` was unavailable on PATH; this file and JSON evidence are the file-based report, not a runtime-ledger receipt.

Provider token usage: **Unavailable**. Actual billed cost: **Unavailable**. API-equivalent estimated cost: **Unavailable**; no effective pricing/usage receipt provided. Memory candidates: **None**; no memory update performed.
