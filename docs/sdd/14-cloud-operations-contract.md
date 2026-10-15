# Cloud và vận hành: contract kiểm chứng

## Status matrix

| Concern | Current evidence | Trạng thái | Owner acceptance tiếp theo |
|---|---|---|---|
| Firebase project aliases | .firebaserc | SOURCE_VERIFIED | Verify target project trước deploy |
| Hosting artifact + rewrite + headers | firebase.json | CONFIGURED | Read deployed release/version + hash parity |
| Functions region/runtime/caps | firebase.json + handler options | CONFIGURED | Read deployed revision/options/service identity |
| Auth session strategy | firebase.ts/session.tsx | SOURCE_VERIFIED | Verify provider/domain and login/signout on intended host |
| Firestore/Storage Rules | source Rules + default deny | SOURCE_VERIFIED | Read deployed Rules version; execute negative paths |
| Firestore composite indexes | firestore.indexes.json | CONFIGURED | Verify deployed indexes built before affected query |
| App Check | browser site-key branch + enforceAppCheck | CONFIGURED | Verify app registration/token admission and enforcement |
| Risk assessment | RECAPTCHA_MODE and RECAPTCHA_LIVE_ENABLED gates | SOURCE_VERIFIED | Approved policy/project/keys/hosts/IAM + bounded real assessment |
| Studio/community/learner activation | server-side gates in handlers | SOURCE_VERIFIED | Intended feature flags + pilot authorization; no UID values in SDD |
| Vercel Sandbox / Gemini | Vercel SDK 3.8.0 helpers + empty execution registration; Ask unavailable | IMPLEMENTATION_IN_PROGRESS / NOT_READY | Provider-qualified composition/model approval before activation |
| Secret rotation / IAM least privilege | No live readback | NOT_VERIFIED | Owner provision and evidence, never paste values |
| Backup/PITR / restore | No fresh provider/drill evidence | NOT_VERIFIED | Verified restore candidate + drill receipts |
| Monitoring/SLO/DR/cost | Architecture recommendations only | PROPOSED | Choose owners, measured targets and alert/runbook evidence |

## Proposed service objectives — chưa đặt số giả

| Objective | Definition | Target / acceptance |
|---|---|---|
| Read availability | Successful eligible read / eligible requests, excluding explicit unauthorized requests | TODO(owner); measure source and window |
| Mutation integrity | Confirmed write has canonical state + matching receipt + audit | Existing invariant; verify concurrency/failure suites |
| Provider certainty | Unknown job/reservation age and reconciliation backlog | TODO(owner); do not release or redispatch from timeout |
| Publication consistency | Pointer resolves to immutable version and pinned dependencies | Existing invariant; test old-reader compatibility |
| Recovery point / time | Max tolerable data loss and time to restored verified service | TODO(owner); restore drill required |
| Monthly cost | Firestore + Functions + Storage/egress + assessment + provider | TODO(owner); budgets and readback required |

## Future release checklist (PROPOSED)

1. Freeze source/artifact manifest and review changed WIP; select exact resource scope.
2. Confirm current owner approval for that candidate and resource scope; documentation approval is not deploy approval.
3. Run manifest/typecheck/unit/Rules/integration/browser lanes appropriate to changes; preserve raw results and failure cases.
4. Verify current project/identity/service config without displaying secret values. Keep previous release lineage and schema compatibility.
5. Deploy only approved artifacts/resources; read back immutable provider revision/version and compare hashes.
6. Smoke guest/public, signed-in owner, revoked scope, duplicate request, stale revision and dependency failure paths.
7. Roll back on violated acceptance: prior Hosting release or backward-compatible Functions candidate; Rules/index/schema rollback needs its own reviewed compatibility decision.
8. Record source→artifact→provider→browser evidence chain. Product remains NOT_READY until all full acceptance gates pass.

Không đưa command deploy/datafix vào SDD để ngầm authorize chạy. No multi-region/VPC/HA claims beyond configured managed services. Region us-central1 ở callable options không chứng minh database/bucket location.
