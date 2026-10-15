# Product Content Review · implemented loading v1.1

## Scope and context

Feedcode learners and editors need to recognize a real wait while keeping their
work and recovery choices. Browser SPA, VI/EN, current dark/light Feedcode design.
Existing LanguageProvider is authoritative on every React render. Startup uses
the same saved choice/default before React; its two translations have a catalog
alignment unit assertion. Apple principles are a quality reference; Apple-only
components/assets and current Apple-platform compliance are not claimed.

Current in-context evidence: real App route wait with live locale switching,
real cold and built startup, actual RecoverableCodeEditor textarea after failed
chunk, and actual DsaExecutionPanel with synthetic ports. The shared primitive
is also rendered in an explicit real-component fixture, not a raster mockup.
Source and test evidence is bound in source-snapshot.json. The exact 50 surfaces
and expressions are inventoried in content-inventory.json. Existing reader
captions remain translated at their t/w callsites. Added default caption:
VI `Đang tải…`, EN `Loading…`; editor caption `Đang tải editor…` / `Loading editor…`.
The existing writable-textarea helper remains visible below it.

Assumption: English remains the existing default for missing/denied storage.
No percentages, ETA, durable-success claim or provider-availability promise.
Pending descriptors such as checking/pending use the existing DSA Text mapping;
unknown, invalid, session-required and terminal outcomes keep their old meaning.

## State coverage

| State | Result and evidence |
| --- | --- |
| Pending/read/disabled | PASS: 33 loading browser checks, active VI/EN including changing during pending; controls preserve existing guards |
| Default and completion | PASS: loader unmount restores the original content/filter; no new success message |
| Empty/no result | Existing empty/missing/invalid branches preserved; no zero/progress inferred from absent data |
| Error/recovery | PASS: failing read removes blur; failed editor leaves writable source; execution unavailable/unknown does not masquerade as pending |
| Offline/stale/partial | PASS within synthetic execution/denied-storage checks and source review; old account/results are suppressed, copies and readbacks preserved |
| Unauthorized/forbidden | No authority change; sign-out and expired-session UI regression passed; no loader when owner is absent |
| Confirmation/destructive | No new action; existing Cancel/reset/restore/withdraw confirmations retained |

## Data semantics and privacy

The track represents an indeterminate wait, never measured completion. Execution
durations/verdicts retain their original sources/units. No API writes, IDs,
published identity, consent, auth, storage keys or analytics semantics change.
Foreground command feedback stays in its status slot. Editable source, fallback
textarea, Cancel and Check result remain available under existing domain rules.

## Mandatory principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | One short visible wait caption, only for actual pending; page vs owned component follows the selected task |
| Agency | PASSED | Keyboard Cancel, navigation away, editable textarea and exact-request reconciliation in 66 browser scenarios |
| Responsibility | PASSED | No fabricated progress/success; unavailable/unknown and storage failure keep existing recovery semantics |
| Familiarity | PASSED | Existing Vietnamese/English terms and Feedcode tokens; native status, buttons and focus behavior retained |
| Flexibility | PASSED | VI/EN live changes, light/dark, 320–1280px, three engines, reduced motion and 200% execution text expansion |
| Simplicity | PASSED | One compact capsule; nested duplicate loaders suppressed; helper only where writing remains possible |
| Craft | PASSED | Sharp caption, scoped blur, ids/lang/status preserved, expanded standalone labels grow their region; current screenshots/tests |
| Delight | PASSED | Restrained mint feedback becomes static for prolonged/reduced/background waits; no animation delay or new interruption |

## Platform and pattern checks

Web semantics and current Feedcode styling remain authoritative. Text output is
escaped React content; bootstrap uses textContent. Focus is not moved into an
overlay. A live role=status caption and decorative aria-hidden track make meaning
independent of color/movement. No Apple expression is copied. Ordinary reader
captions remain concise; longer execution captions preserve their business meaning.
Axe checks passed in rendered primitive and execution fixtures. Manual screen-reader
and physical-device blur/frame-rate tests: NOT_RUN; no claim of those results.
Authenticated Studio/Profile data journeys: source reviewed, not live-provider QA.
Existing independent toast lifecycle/messages were preserved.

## Decision

Product Language Gate: PASSED for this scoped loading presentation, using current
rendered evidence and the complete caption-expression inventory. Device/provider
and every authenticated route are not certified by these checks. No owner decision
is outstanding for the approved UI integration.
