# Product Content Review — V2 actor/learner seams

Decision: **BLOCKED**. Reviewer: root, 2026-10-14. Applied write-product-content, product-content-integrity and product-content profile; bundled Human Interface principles and surface patterns reviewed. Target: existing Feedcode web learning/execution, learners, English/backend messages with Vietnamese/English client mapping. Apple-native component guidance is not applicable; product web conventions remain authoritative.

## Context and inventory

The actor contract changed for production: Google-only, verified App Check, closed learner flag and 1–5 pilot admission. Enrollment and next-actions now reuse those controls. The old generic production staging-rejection state is replaced by the existing learner-disabled/account/App Check states. No new frontend copy or layout was added. Next-actions remains a recommendation from an empty verified-progress input, not evaluator-verified learning completion. Data meaning must be reviewed before activation.

| Location | State | Current source content/meaning | Proposed copy | Evidence |
| --- | --- | --- | --- | --- |
| index requireLearner | Production admission | Previously unavailable staging; now existing learnerActor controls | Reuses existing messages | Current source diff, learner-access unit tests |
| learnerActor | Guest | Sign in first. | Unchanged | Unit guest denial |
| learnerActor | Anonymous/non-Google | A learner account is required. | Unchanged string, expanded production condition | Unit provider denials |
| learnerActor | Missing App Check | App verification required. | Unchanged | Unit denial before read |
| learnerActor | Disabled/malformed pilot | Learning features are not enabled. / LEARNER_NOT_ENABLED | Unchanged | Existing and focused unit tests |
| learnerActor | Outside pilot | Learning access unavailable. | Unchanged | Unit cross-actor denial |
| dsaExecutionActor | Non-Google/anonymous | EXECUTION_ACCESS_DENIED | Existing code, expanded production condition | release-actor-v2 tests |
| getNextActions | Rate rejected | Too many learning requests. | Existing admission message | learner-access rate tests; direct exported handler/browser path NOT_RUN |
| getNextActions | Success/empty | Existing actions or [] according to activePlan | Unchanged schema | Source only; complete evaluator mapping NOT_VERIFIED |

## State coverage

Default/action and success: source verified; rendered state NOT_RUN. Loading/pending, empty, error/recovery, offline/stale/partial and unauthorized: current client mapping/rendered evidence NOT_RUN. Confirmation/destructive: NOT_APPLICABLE, no destructive operation introduced. Narrow/wide layout, translated states, zoom, keyboard and assistive technology: NOT_RUN. Backend unit proxies do not replace rendered acceptance.

## Data semantics

Source: platform verified UID/App Check, existing server flag/pilot list, users activePlan and existing domain nextActions. Request data cannot set actor or emulator behavior. No new persistence schema or metric/unit/aggregation introduced. Missing activePlan returns []; no verified progress is fabricated. Empty verified-progress recommendation meaning remains a blocker before production activation. Transactions retain current enrollment data shape. Privacy boundary source-verified, production/browser boundary NOT_VERIFIED.

## Mandatory Human Interface principles

| Principle | Status | Evidence/limitation |
| --- | --- | --- |
| Purpose | NOT_RUN | Source purpose identified; current learner state experience not rendered |
| Agency | NOT_RUN | Existing actions preserved; recovery/next step not verified in context |
| Responsibility | NOT_RUN | Controls fail closed; current permission explanation not verified |
| Familiarity | NOT_RUN | Existing vocabulary reused; actual error mapping not verified |
| Flexibility | NOT_RUN | vi/en, devices, zoom and assistive technology not exercised |
| Simplicity | NOT_RUN | Source strings retained; contextual feedback not exercised |
| Craft | NOT_RUN | Full error/loading/empty/localization paths not reviewed in browser |
| Delight | NOT_RUN | No unsupported claim; human experience evidence missing |

Platform fit, meaning/behavior, state completeness, accessibility/localization and complete flow review remain BLOCKED pending current rendered acceptance. No principle is waived because the change is backend-only or small.
