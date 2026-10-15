# Complete public sign-in, approved DSA publication and Profile activation

## Authority and current evidence

The human explicitly requested public production release of the whole application, fixing repeated failures, and deferring full E2E. Separate prior approvals cover 450 DSA content/rights, the two designated editorial actors and their scoped expiring grants, and public Profile/My Progress for five Google/App Check protected APIs. This concrete implementation is within that authority; it does not authorize bypassing authentication or activating an unqualified runner.

Application 8451e68 is public at Hosting 0e8c0794535f39b0. Actual browser evidence shows Google explicit sign-in failing and an empty DSA catalog. The deployed flags still close Studio and Profile. Backend verified editorial source48/48, 43 editorial tests, 97 Profile tests and 12 release contract tests. Fresh baseline 2026-10-15T18:21:54.199987Z shows all13,050 known keys absent. Two existing actor grants are correct and unexpired. Repository intelligence DEGRADED, bounded source evidence used.

## Implementation and ownership

1. UI owner completes isolated popup sign-in repair per public-google-signin-recovery-v1.md, including focused tests, product-language evidence and review. No new Google scopes or roles. CI alone integrates/publishes/deploys.
2. Pin exact approved execution-v2 editorial manifest b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de and fresh baseline packet 57d036e4c73c00aebd8f361c096ff9ca7cadf46bc01c70253b5e2dba4dcc9779 in the existing client allowlist; preserve historical evidence. Source changes produce a new candidate and hashes.
3. Enable STUDIO_ENABLED only for getStudioCapabilities, getStudioContent and changeStudioContent. Keep all other Studio handlers closed; use /studio?view=dsa-publishing. Preserve existing Google/Auth/App Check, role expiry, author/reviewer separation, quotas, receipts, CAS and idempotency.
4. Enable LEARNER_PROGRESS_ENABLED=true and LEARNER_PROGRESS_ACCESS_MODE=public only for getLearnerProfile, changeLearnerProfile, getLearnerDashboard, getLearningProgress and changeLearningProgress. Keep four legacy enrollment/next-actions/Run/Submit callers closed, all owner privacy checks and Rules unchanged. Public means eligible signed-in users, never anonymous access to private data.
5. CI owns minimal production-config/contract/release verifier and focused-test changes. Define explicit per-function desired runtime configuration and verify all76 current functions against it. Do not apply activation flags globally, alter worker isolation, or reuse old candidate hashes. Keep reviewed rollback to closed for exactly the changed handlers.
6. Finish the already-applied application readback first. Then freeze/review the combined new candidate. Use existing deployment/WIF roles and budget. No new permissions, payment, VM or model calls. Retain provenance and fail safely on unknown mutation outcome.

## Acceptance and publication

- Focused configuration tests must reject activation of any non-allowlisted handler and verify closed rollback; existing auth/App Check/owner/CAS tests remain required. Full browser E2E remains explicitly deferred, never reported passed.
- Actual new Hosting assets and function revisions/environment must match the candidate, followed by real Google sign-in and App Check acceptance. A popup opening is insufficient.
- Use the two approved actors through the existing Studio client. First publish contains-duplicate EN/VI using the exact eight manifest actions; verify STAGED to PROMOTED and public readback. Then complete remaining approved records with existing pacing1500ms, journal, replay and quotas. No raw Firestore seed, custom-token impersonation or direct publication from ADC.
- Profile acceptance verifies save/reload with actual eligible accounts and owner isolation. Publish status truthfully if any acceptance remains incomplete.
- Release notes/tag must identify actual application revision and separately identify deployment/readback operator revisions; never label failed CI as successful release evidence.

## Technical GO

Root authorizes scoped implementation under the above direct human approvals. Exact frozen changes and current tests receive final review before cloud application. Auth/account prompts that require human action must use the normal provider flow. No repeated permission question is needed for the described compatible repair.

## Canary UI correction from source review

Backend dry-import validation passed real files: 900 records, 3,600 commands, 13,050 baseline keys and all actor-command bindings. Existing Start runs 1,800 commands for each actor; record selection only changes preview. Manual Pause cannot enforce the intended first-pair canary. Therefore UI owner may add an explicit first-pair-only batch action, selecting the first manifest slug and both locales, then filtering the existing manifest actions for the current actor (exact four commands). Keep the manifest bytes, UUIDs, command order, ownership checks, locks, pacing, preflight and journal unchanged. Normal resume-all continues to skip verified acknowledged entries. Add focused tests proving four actions, wrong-role/session rejection and resume behavior, and bilingual in-context button/state review. This is a bounded implementation correction required by the already-approved content publication, not authority for arbitrary additional content. Keep this patch separate from the auth patch for review and integration.

## Actual App Check configuration correction

Read-only production checks at 2026-10-15T18:40:26.404589Z establish that Firebase App Check already has a reCAPTCHA Enterprise provider (token TTL3600s), configured key name SHA256 c572f4c42c27bfdc1b89d49a74002b532da38bbe1681e68a6d042b2b5a72a2db, with four authorized domains and allowAllDomains=false. feedcode.me is absent. GitHub production VITE_FIREBASE_APPCHECK_SITE_KEY is still disabled, so simply opening Studio/Profile flags will not yield an authenticated usable application. Evidence: appcheck-configured-provider-readback.json and appcheck-domain-readback.json.

CI may prepare the exact existing provider-key domain append (feedcode.me only, preserving four domains, allowAllDomains=false, integration/settings/TTL unchanged) and set the existing production frontend App Check variable to that already configured public site key. Recompute/review the production configuration digest and build the new candidate from these authoritative values. No new key, debug token, token bypass, IAM, enforcement relaxation or change to the other two reCAPTCHA keys. Root reviews exact before/after packet before mutation; read current state and compare immediately before write, then read back exact desired state, and reconcile any unknown outcome before retry. This enables the protection required by the already-approved public Profile/Studio flow within the human full-release authority.

## Single-source deployment decision

CI source review confirms that the generated discovery shell changes the shared Functions ZIP. The existing production verifier binds all76 functions to that exact ZIP. A nine-function partial deploy would require introducing a new mixed-source provenance model for the other67. For this release, retain the existing single-candidate source contract: deploy the new reviewed Functions package to all76 functions, with only the explicitly listed eight functions receiving admission changes and publicDiscovery receiving its regenerated shell. Keep every other function's effective flags, identity, ingress, roles, quotas, and behavior unchanged. Verify the projected environment for all76 and preserve closed rollback values for the eight activated APIs. This uses the human's full-production-release authority and existing deployment identities; no new IAM or alternate provenance framework. CI prepares a fresh scoped release intent binding the new candidate/config/manifest and retained E2E deferral; old closed-bootstrap admission and old artifacts remain unchanged.
