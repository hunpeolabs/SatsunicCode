# Product Content Review — Feedcode

## Scope

- Existing public chrome, Ask assistant, authored/reference exercise labels, Studio entry/sidebar, published-content navigation and browser/social metadata.
- Approved plan: `docs/plans/feedcode-brand-v1.md` v1.1; human approval: `docs/plans/feedcode-brand-v1-approval.md`.
- Audience: learners choosing a learning path, practicing and preparing for technical interviews; operators retain the existing Studio flow.
- Business outcome: a consistent Feedcode identity on the existing application.
- Locales/platform: Vietnamese and English, responsive web. Native links, buttons, accessible names and browser theme preferences remain appropriate web patterns.
- Apple HIG: NOT_APPLICABLE as a platform contract; this is a web application, with no Apple-specific interaction or expression introduced.
- Reviewer/date: Codex main agent, 2026-10-12 local date. No separate reviewer agent was used.

## Context and evidence

Verified source: the existing App shell, SiteChrome, Assistant, DsaRoadmap, PracticeCatalog, ReferenceProblem, Studio and PublicContent. The rebrand does not enable a provider, publish an exercise, change a learning result or alter permissions. Current rendered evidence is on `http://127.0.0.1:5173/`, not the isolated design document. The in-app browser was navigated to that existing app and showed the Feedcode title, home link and Ask Feedcode.

The owner supplied `feedcode.me`. Ownership, DNS/TLS, Hosting, OAuth and production cutover are not verified in this scope. The social artwork includes the owner-supplied domain; metadata keeps the existing Hosting base for its image. No new canonical or redirect was introduced.

## Content inventory

`content-inventory.json` records 32 changed identity strings/units, with old/new text and source matches. It covers all branded strings from the pre-edit snapshot, shared wordmarks and new metadata. Historic documents, storage/project identifiers and third-party attribution retain their original names.

| Location | State | Before → after | Meaning and evidence |
| --- | --- | --- | --- |
| Header/footer/reader/sidebar | Default/navigation | SatsunicCode → Feedcode; outlined lowercase wordmark | Existing home destination; accessible name tested |
| Header home link | VI/EN | SatsunicCode — trang chủ/homepage → Feedcode — trang chủ/homepage | Same link/action, both locales tested |
| Assistant | Composer/hide/reopen/title | Ask Satsunic → Ask Feedcode | Existing send/hide/reopen behavior and draft retention tested |
| Assistant | Development/unavailable | Only the product name changes | Unavailable message still says the draft remains and no answer/history was saved; rendered test passed |
| DSA/practice/reference | Work in progress/reference/authored | Satsunic or SatsunicCode → Feedcode | MIT title metadata stays distinct from authored/published exercises; attribution and evaluator limits preserved |
| Studio | Signed-out entry/sidebar | SatsunicCode Studio → Feedcode Studio | Sign-in requirement remains; guest entry rendered |
| Browser/social metadata | Tab/description/preview | Feedcode by HunpeoLabs; learning/practice/interview description | Existing homepage purpose, no job/AI/runner availability promise |

## State coverage

| State | Applicable | Result and evidence |
| --- | --- | --- |
| Default/action | Yes | Header/footer navigation, title, logo, favicon, locale/theme and assets passed |
| Loading/pending/disabled | Yes | Existing Suspense/status and disabled empty composer retained; route tests wait for the existing animation to settle before contrast analysis |
| Empty/no result/true zero | Yes | Existing no-data wording retained; no new metric or zero claim |
| Success | Name/color only | Existing success meaning retained; no new success claim or data write added |
| Error/recovery | Yes | Assistant unavailable response, preserved draft, hide/reopen, Escape, IME and backdrop behavior passed |
| Offline/stale/partial | No new behavior | Existing data/cache and provider failure contracts retained; complete offline/provider testing is NOT_RUN and is not claimed |
| Unauthorized/forbidden | Yes | Studio signed-out gate, account/progress guest surfaces observed; no privileged session or bypass introduced |
| Confirmation/destructive | No changed copy/action | NOT_APPLICABLE; no destructive or confirmation flow changed |

## Data semantics

No metric, unit, currency, period, timezone, aggregation, result or source-of-truth definition changed. Null/unknown/unavailable states retain their meaning. Source attribution is preserved. Browser theme/locale/editor/draft namespaces, auth project checks and server permission boundaries retain their existing identifiers. No production data was read or changed for this review.

## Mandatory Human Interface Principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Homepage learning/practice/interview task remains visible; identity replacement does not change IA |
| Agency | PASSED | Existing theme and language choices survive reload; explicit light preference is honored; navigation and composer recovery tests pass |
| Responsibility | PASSED | Development/unavailable/reference limitations remain; no provider, evaluator, employment or domain-readiness claim added |
| Familiarity | PASSED | Native web controls and existing destinations retained; home link has a clear localized accessible name |
| Flexibility | PASSED | VI/EN, light/dark, 390/768/1440 home matrix; additional 720 CSS-pixel reflow and keyboard focus observed |
| Simplicity | PASSED | Existing layouts retained; one visible logo per location, one shared Brand component, no extra product screen |
| Craft | PASSED | Slender outlined wordmark, mint/obsidian tokens, light contrast accent, favicon/touch/social assets; 59 axe scans across executed browser tests have no violations |
| Delight | PASSED | Refined identity and lighter display heading; existing recovery/motion behavior remains, reduced motion and interruption tests pass; no decorative animation added |

## Platform fit and pattern checks

| Pattern | Applicable | Result/evidence |
| --- | --- | --- |
| Writing/labels/controls | Yes | PASSED; consistent Feedcode, Ask Feedcode, Feedcode Studio and HunpeoLabs endorsement |
| Feedback/interruption | Yes | PASSED; unavailable state keeps the draft and does not fabricate a response |
| Alerts/consequential choices | No changed flow | NOT_APPLICABLE |
| Onboarding/contextual help | No new flow | NOT_APPLICABLE; existing guidance and pending tracks retained |
| Permission/privacy/accounts | Identity only | PASSED; account/Studio guest gates retained; no permission/identity contract renamed |
| Inclusion/accessibility/localization | Yes | PASSED for tested web scope; accessible logo names, focus, both locales and themes; RTL is not a supported locale |

## Gate results and verification

Meaning, audience, tone, brevity, state coverage, data/privacy semantics, terminology, target-platform fit and all eight principles: PASSED for this scoped identity change. Accessibility/localization/in-context verification: PASSED within the executed cases.

- Chromium: 24 tests, `chromium-results.json`; 12 home combinations, 28 route/theme/viewport scans plus 3 assistant dialog scans.
- Firefox and WebKit: 8 home cases each, both locales/themes and 390/1440 widths, with axe and screenshots.
- Existing routes: DSA, practice, companies, salaries, account, progress and Studio in VI/light/dark/mobile/desktop; the shared-layout regression also traverses the existing English routes and workspace exclusions.
- Keyboard: Escape/focus return and backdrop/IME behavior in assistant tests; home link has a solid mint focus outline.
- Reflow: `reflow-720.png`, 720 viewport and scrollWidth both 720; this is the CSS-width equivalent of a 1440 desktop viewport at 200%, not a claim that native browser zoom was operated.
- Screenshots: `home-vi-dark-1440.png`, `home-vi-dark-390.png`, corresponding light/EN images, route images and assistant images.
- Not available: real assistive-technology session, native mobile hardware, every authenticated Studio module, complete offline behavior, production/provider/domain verification. These are not inferred from local checks.

## Decision

Product Language Gate: PASSED for approved local branding. Fixed during review: duplicate visible logos/overflow, remaining violet accent and light root-canvas strip. A contrast result sampled during the existing 180 ms route fade was resolved by waiting for the animation to finish; final settled contrast checks passed without weakening axe rules. Production release/domain cutover remains separate and NOT_READY.
