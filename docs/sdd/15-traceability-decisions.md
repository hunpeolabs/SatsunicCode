# Claim traceability và decision register

Các claim trọng yếu được đối chiếu source hiện tại; không suy từ tài liệu lịch sử hay memory thành cloud fact. Các anchor kiểm bằng validator; code drift buộc rebuild/review.

| ID | Claim | Exact source |
|---|---|---|
| H01 | Production client branch exists | [apps/web/src/firebase.ts:15](../../apps/web/src/firebase.ts#L15) |
| H02 | Cloud alias names | [.firebaserc:1](../../.firebaserc#L1) |
| H03 | Auth session persistence | [apps/web/src/firebase.ts:62](../../apps/web/src/firebase.ts#L62) |
| H04 | Top-level account remount | [apps/web/src/session.tsx:85](../../apps/web/src/session.tsx#L85) |
| H05 | Nonlocal enrollment blocks | [functions/src/index.ts:26](../../functions/src/index.ts#L26) |
| H06 | Execution callable unavailable | [functions/src/index.ts:141](../../functions/src/index.ts#L141) |
| H07 | Ask unavailable | [functions/src/index.ts:124](../../functions/src/index.ts#L124) |
| H08 | Studio activation | [functions/src/studio-core.ts:42](../../functions/src/studio-core.ts#L42) |
| H09 | Management grant expiry | [functions/src/studio-core.ts:59](../../functions/src/studio-core.ts#L59) |
| H10 | Mutation receipt fingerprint | [functions/src/studio-core.ts:112](../../functions/src/studio-core.ts#L112) |
| H11 | Private SDK default deny | [firestore.rules:60](../../firestore.rules#L60) |
| H12 | Private Storage default deny | [storage.rules:14](../../storage.rules#L14) |
| H13 | RTDB denied | [database.rules.json:1](../../database.rules.json#L1) |
| H14 | Published projection transaction | [functions/src/studio.ts:563](../../functions/src/studio.ts#L563) |
| H15 | Learner pilot gate | [functions/src/learner-access.ts:53](../../functions/src/learner-access.ts#L53) |
| H16 | Analytics activation | [apps/web/src/analytics.ts:262](../../apps/web/src/analytics.ts#L262) |
| H17 | Risk live admission | [functions/src/recaptcha.ts:96](../../functions/src/recaptcha.ts#L96) |
| H18 | Modal network off | [functions/src/execution/modal.ts:107](../../functions/src/execution/modal.ts#L107) |
| H19 | Execution transitions | [packages/domain/src/execution-job.ts:29](../../packages/domain/src/execution-job.ts#L29) |
| H20 | Source release gate blocks | [scripts/release-gate.mjs:2](../../scripts/release-gate.mjs#L2) |
| H21 | CI local verification | [.github/workflows/verify.yml:19](../../.github/workflows/verify.yml#L19) |
| H22 | Asset format bound | [functions/src/studio-assets.ts:34](../../functions/src/studio-assets.ts#L34) |
| H25 | Practice navigation wrapper | [apps/web/src/components/NavigationLink.tsx:14](../../apps/web/src/components/NavigationLink.tsx#L14) |
| H24 | Publication locale override | [apps/web/src/studio/components/publication-locale.ts:12](../../apps/web/src/studio/components/publication-locale.ts#L12) |
| H23 | Studio statuses exclude published | [packages/domain/src/studio.ts:107](../../packages/domain/src/studio.ts#L107) |

## Decision record

| ID | Decision / rationale | Status | Consequence |
|---|---|---|---|
| D01 | Managed Firebase + SPA theo current source | OBSERVED | Không thêm cluster/VPC fictitious |
| D02 | Sensitive mutations callable; public/owner SDK limited by Rules | OBSERVED | Admin handler authorization phải độc lập Rules |
| D03 | Private authoring + immutable public version | OBSERVED | Draft edits không mutate live snapshot |
| D04 | Owner/request/revision/receipt bound mutation | OBSERVED | Lost response retry same identity; revoked access still denies |
| D05 | Execution/Ask fail closed | OBSERVED | DORMANT module không được vẽ thành active production |
| D06 | Risk admission khác App Check | OBSERVED | Có App Check không nghĩa risk assessment đã live |
| D07 | Consent content-free analytics | OBSERVED | No private/raw identifiers or prior-event replay |
| D08 | Default diagram-design light palette | USER_SELECTED | Supersedes initial mint/dark proposal |
| D09 | Offline SVG visual evidence | DOCUMENTATION_VALIDATION | No HTML/JS/network execution; browser/mobile runtime not verified |

## Review ownership and freshness

Source owners quyết định behavior changes; documentation maintainer rebuilds inventories and reviews changed claim anchors. Cloud owner supplies live readback and DR/SLO acceptance. All repo/provider WIP ngoài docs/sdd giữ nguyên. Đây không phải proposal phê duyệt implementation, không thay requirements-matrix.md và không coi API entry export là deployed endpoint.
