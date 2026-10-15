# Firebase integration handoff after provider migration

This document supersedes the earlier provider-removal inventory. That inventory was a historical snapshot, not current source status. An unchanged copy is retained outside the repository; its digest is recorded in `provider-history-archive-checkpoint.json`.

The approved active architecture is Vercel Sandbox for isolated execution, with Firebase and existing Firebase Hosting retained. No retired-provider fallback is approved. CI exclusively owns packaging, release configuration, dependencies, infrastructure provisioning and deployment. Backend owns execution implementation. This lane owns bounded Firebase integration review and the explicitly transferred publication-handler fix.

## Current evidence and remaining checks

- Publication-handler registry wiring passed 18 isolated Firestore integration tests and 27 unit tests; root and Functions typechecks passed. Exact source hashes and limitations are in `studio-registry-wiring-review.json`. This is source/emulator evidence, not deployed acceptance.
- Two human-designated editorial accounts were verified as enabled, Google-linked and distinct. Their exact Studio grant documents were absent. `editorial-grant-approval-packet.json` contains proposed minimal DSA roles, fixed expiry and create-only preconditions. No grants were applied by this lane.
- CI must bind the final source, dependency closure, configuration and bundle to one immutable release candidate. Validate the current execution provider identity, qualification receipt, expiry and artifact digest; preserve signature, replay, unknown-outcome and rollback gates.
- Review the final package for obsolete SDKs, credential reads, network calls, promotions and fallback branches. Earlier inventory findings do not establish whether current owner changes have completed removal. Current full-package removal verification is NOT_RUN by this lane.
- Preserve Firebase Auth, AppCheck, Rules, transaction integrity and existing data. A closed bootstrap with no qualified runner is distinct from a fully verified DSA release.

## Historical cloud and financial records

Previously configured cloud credentials and runner service identity are historical resources, not authority for the current provider. This lane has not read credential payloads, revoked or deleted resources, or changed IAM during this handoff. Do not consume obsolete credentials in the active release; review current permissions and live usage before altering shared identities.

Historical financial reconciliation remains separate from source cleanup: the earlier recognized charge remains recorded once, while exact cost for an acknowledged-cleanup smoke run remained unresolved in the historical checkpoint. Archive removal does not settle that cost or authorize deletion of financial records. Any historical reconciliation reader must remain passive and must not initialize the retired execution SDK or contact its provider.

Old setup receipts, dependency snapshots and source manifests are historical evidence only. They must not be reused as current Vercel qualification or production acceptance.

## Release status

Full release remains NOT_READY pending the coordinating lane's fresh production gates. This document authorizes no paid tests, cloud deletion, budget changes, credential access, grants or deployment. CI remains the sole deploy owner. Token usage and actual billed cost: Unavailable. Memory candidates: None.
