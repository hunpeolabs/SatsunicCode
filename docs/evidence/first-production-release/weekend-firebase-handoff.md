# Firebase integration and existing AI Builder handoff

Current handoff with historical evidence boundaries. This is not an immutable release candidate or production acceptance. The earlier snapshot is preserved unchanged outside the repository. Its source manifest, `weekend-firebase-source-hashes.json`, describes that historical snapshot only; use fresh CI candidate hashes for release.

## Direction and ownership

The approved active architecture is Vercel Sandbox for isolated execution, Firebase for the remaining backend, and existing Firebase Hosting. The weekend objective is the whole-product release with DSA end to end; the new AI Builder Workspace is deferred. Existing AI Builder curriculum remains included. Migration, first-release and dependency-remediation approvals already exist; do not ask for those same approvals again.

CI exclusively owns packaging, dependencies, configuration, infrastructure provisioning and production deployment. Backend owns execution, contracts and recovery. UI owns learner interaction and browser validation. The coordinator owns release sequencing and human decisions. This lane owns Firebase integration review and its explicitly transferred publication-handler fix; it does not compete for deploy or production-write ownership.

## Firebase evidence and remaining gates

| Area | Evidence boundary | Remaining acceptance |
| --- | --- | --- |
| Rules/indexes | Earlier direct readback matched Rules and found 44 unique ready indexes. This handoff does not refresh that observation. | CI must compare final source and deployed Rules/indexes. No allow-all or data reseeding. |
| Functions/Hosting | Earlier inventory predates the ongoing release work and cannot establish current deployed state. | Use CI's fresh deployment inventory, artifact manifest and provider readback. |
| Auth/AppCheck | Source enforces AppCheck outside emulator. Earlier local token evidence is not production acceptance. | Genuine signed-in Google user and production AppCheck success/rejection paths; no bypass. |
| Profile/progress | Access depends on actual identity, server configuration and the current pilot policy. | Verify intended audience, writes, conflict handling, owner isolation and actual DSA completion association against the final candidate. |
| DSA publication | Registry wiring passed 18 isolated integration tests, 27 unit tests and root/Functions typechecks; sealed hashes in `studio-registry-wiring-review.json`. | Real production publication, paired locales/dependencies, private fixture mapping and end-to-end Run/Submit remain separate release gates. |
| Editorial permissions | Both designated accounts were verified enabled, Google-linked and distinct. Their grants were absent when the packet was prepared. | CI evidence `editorial-grant-readback.json` reports APPLIED_READBACK_VERIFIED for the exact approved two grants. This lane inspected that record without duplicate mutation; actual signed-in sessions, current expiry and Auth/AppCheck remain separate gates. |
| Projects/labs | Earlier catalog checks preserved old data; historical empty results do not describe current content. | Verify current catalog and retries without fictitious production seeding. |
| Backups | Earlier backup readiness, retention and protection readback exists. | Restore drill and measured recovery objectives are not established by backup existence. |
| Execution provider | Active target is Vercel Sandbox only. Historical resources and unsettled costs remain separate records. | Fresh qualification, artifact identity, lifecycle, financial controls and native execution acceptance; no retired-provider fallback. |

## Dependency and historical-resource boundaries

CI owns the final dependency closure and audit remediation. Earlier audit counts, telemetry experiments and standalone lock snapshots described different candidates; none is current release certification. Do not combine their counts or impose a discarded experiment over CI's verified final implementation. Required evidence includes lock parity, runtime imports, trace/metric compatibility, packaged asset and environment exclusion, and immutable candidate audit results.

Previously configured execution credentials and identities are historical resources. Source cleanup does not authorize their consumption, deletion, revocation, or financial settlement. Keep historical reconciliation passive and separate from active provider initialization. The provider-neutral removal handoff records these limits without obsolete active paths.

## Existing AI Builder included; new Workspace deferred

Existing curriculum-v3 roadmap, all 14 stages, Vietnamese/English lessons, prompts, workshops, sources, session-only self-checks and downloadable lab remain in scope. Preserve old projects. Copying prompts or downloading a lab does not imply hosted agent execution.

New Workspace, retrieval, provider execution and monetization are deferred. That does not remove the existing curriculum.

Historical native-client reports under `docs/evidence/ai-builder/native-clients-v1/` contain real Codex observations and local checks. Their unresolved Claude authentication and trusted-hook items remain limitations unless replaced by newer direct evidence. Local restore exercises and synthetic accounts do not prove cloud restore or production authentication. Self-checks are not certification. Recheck the final built map, dialogs, downloads and Projects on desktop/mobile in both languages; old screenshots are historical evidence.

## Final release gate

Require one combined immutable backend/UI/CI source, artifact and config manifest; current compilation, build, tests, Rules and security checks; real Vercel qualification under approved spending limits; published content; production Auth/AppCheck/profile/progress acceptance; deployment readback and rollback evidence. A closed bootstrap is distinct from the full DSA release objective.

This documentation-only refresh changes no code, grant, credential, runtime or cloud resource. No tests were rerun for the prose edit. Production readiness is NOT_VERIFIED by this handoff and must come from the coordinator's latest complete gate set. Token usage and actual billed cost: Unavailable. Memory candidates: None.

## Content-v2 source handoff

The approved 16-field correction is complete across 11 problems. Current revisions are v2; 11 exact v1 artifacts and browser lazy imports preserve old display bindings. The other 439 bindings are unchanged. Native 434/443 qualification must use their new v2 identities.

`dsa-editorial-manifest/source-seal.json` pins the 57-file dependency set. Manifest SHA: `a1768d0519cca4c5fdd2210a05535e8f02dfcbdfeff1578ad55bc5a5fc0f371b`. Final local checks: 741/741 assertions with process exit0, independent audit2/2, full900locale/3600command and exact replay simulation2/2, root/Functions noEmit exit0. The old handler seal predates content-v2 and is historical, not a fresh full candidate proof.

Generation ownership is released to backend/UI/CI. UI accepted the rendered16field EN/VI desktop/mobile follow-up. Full final implementation review remains BLOCKED pending current rendered and production evidence; see `dsa-editorial-manifest/final-implementation-review.json`. No production content, credentials or infrastructure were written by this lane.
