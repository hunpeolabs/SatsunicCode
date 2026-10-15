# Delta plan: preserve learner work when project IDs share a prefix

Status: READY_FOR_HUMAN_REVIEW; NOT_IMPLEMENTED. Finding reproduced against isolated real callables/Firestore; see `project-id-collision.json`.

Two valid publication IDs of 61 characters sharing the first 60 produce the same UI work ID (`publication.id.slice(0,60) + revision`). After starting A, opening B requests A's own-work record. This is an own-user correctness problem; no cross-owner leak was observed. It can mix displayed publication criteria with another assignment's progress.

The v1 approval explicitly excludes changes to ProjectDetail/OwnProject behavior. This correction changes a persisted identity convention and compatibility handling, so the audit does not silently implement it under a roadmap-only approval.

Smallest compatible proposal:

1. Preserve exact historical ID formula for publication IDs <=60 characters.
2. For longer IDs, derive a 66-character ID from SHA-256 of `[full publication id, revision]`, using existing browser WebCrypto, no dependency.
3. Resolve canonical work first. If missing, read the old own-work key once and reuse it only when its versionKey matches the selected publication/version. If the legacy key belongs to another publication, use the new canonical key for the selected project. Never show mismatched work, delete records or bulk migrate.
4. Propagate real read/permission/transport errors. A canonical record with the wrong version fails closed, not silently treated as missing.

`project-identity-proposal.mjs` demonstrates short-ID compatibility, distinct long IDs/revisions, matching legacy reuse, mismatched legacy separation, wrong canonical rejection and network-error propagation. Nine assertions pass on Node22. This is a design prototype, not proof of integrated React behavior.

| Path / symbol                                                                                       | Implementation after approval                                                                                                                | Required checks                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/domain/src/studio-projects.ts` / canonical work identity helper (new)                     | Bounded valid IDs/revisions; WebCrypto hash for long IDs; preserve short formula                                                             | Determinism, different full IDs/revisions, schema length, invalid input                                                                                              |
| `apps/web/src/features/Projects.tsx` / ProjectWorkPanel, small identity loader, OwnProject id input | Choose verified matching work ID before displaying/editing; loading/error/retry; key by uid+publication version; preserve existing work flow | A/B collision reproduction now separates; existing matching legacy work remains; account/publication changes cancel stale lookup; offline does not create a new work |
| `tests/unit/studio-phase2.test.ts` / identity contract cases                                        | Add behavioral compatibility cases                                                                                                           | Original unrelated tests preserved                                                                                                                                   |
| `tests/e2e/studio-hardening.spec.ts` / learner project identity cases                               | Real local UID-scoped callables, long A/B publications, existing legacy matching/mismatched records                                          | Begin/save/reload both projects; exact work/version; old progress and history preserved; no cross-user access                                                        |

Backend callable payload, auth/App Check/grants, Rules/schema/indexes and stored old records remain unchanged. No migration script, production data repair, deployment or activation. Long-ID path adds at most two bounded own-work reads when canonical work is missing; normal existing IDs keep the current path. Hashing is available on HTTPS/localhost; failure needs explicit UI recovery, not insecure fallback.

Risk: medium, persisted-key compatibility and async identity selection. Rollback: revert only this delta's source; old records remain. If new canonical records have been created by learners, retain them and do not attempt automatic merging; an approved follow-up must handle any return to the old collision-prone UI. Validate locally before release.

Approval required for these exact additional paths/behavior, separate from full AI Builder 01–14 content integration. Cloud Functions activation/deployment and production DB operations are not authorized by this plan.
