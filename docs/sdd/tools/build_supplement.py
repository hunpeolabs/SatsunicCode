"""Source traceability and explicit design/operations contracts for the SDD."""
from pathlib import Path
import json,re
out=Path('docs/sdd')

def put(name,content): (out/name).write_text(content.strip()+'\n')
put('13-schema-authority-reference.md', '''# Schema, authority và dữ liệu chi tiết

## Contract dictionary

Các symbol và dòng source hiện tại ở [schema-inventory.json](evidence/schema-inventory.json). Dictionary dưới đây giữ các invariant quan trọng; không thay thế Zod schema và runtime handler.

| Contract | Shape / invariant | Source |
|---|---|---|
| enrollSchema | trackSlug, roadmapVersion, requestId UUID; strict; handler chỉ nhận dsa/dsa-v1 đã published | packages/contracts/src/index.ts; functions/src/index.ts |
| draftSchema / Rules draft valid() | source, language, challengeRevision, context, revision, audit fields; owner + server timestamp + CAS; **Rules vẫn allowlist hai legacy challengeRevision** | packages/contracts/src/index.ts; firestore.rules |
| studioCommand | requestId UUID, action save/submit/approve/return/publish/restore, id, expectedRevision≥0; input/reason/restoreRevision/expectedDependencyKeys tùy action | packages/domain/src/studio.ts |
| StudioRecord | input, status draft/review/approved, revision; liveRevision/publication flags độc lập | packages/domain/src/studio.ts |
| managementGrant | active, permissions, tracks, orgs, expiresAtMs, revision; strict | packages/domain/src/studio-management.ts |
| workCommand | requestId + expectedRevision + id; begin/save/submit; versionKey/milestones/submission tùy action | functions/src/studio-projects.ts |
| ProjectSubmission | published assignment + HTTPS repo + full commit + milestone evidence + assets; không chạy repo | packages/domain/src/studio-projects.ts |
| assetInput | id/scope/scopeId/name/mime/rights/base64; MIME text/plain, image/png, application/pdf; max bytes 2 MiB được handler kiểm | packages/domain/src/studio-management.ts; functions/src/studio-assets.ts |
| supportInput | category content/progress/technical, track, versionKey, message 5–3000 ký tự; strict | packages/domain/src/studio-management.ts |
| ExecutionBinding | sourceHash/problemRevision/testRevision/runtimeRevision; owner/request identity bổ sung ở ledger | packages/contracts/src/execution.ts |
| ProtectionEnvelope | stage score/challenge và bound attempt; token không được log/export | packages/contracts/src/protection.ts; functions/src/protection.ts |

**Published không phải trạng thái thứ tư của StudioStatus.** Một approved draft có thể có liveRevision; sửa draft không thay published snapshot. `verifiedProgress` của execution là dormant projection và không tự được public/owner Rules mở quyền; wildcard deny vẫn áp dụng nếu không có match cụ thể.

## Authority matrix

| Actor / surface | Read | Mutate | Điều kiện |
|---|---|---|---|
| Guest public SDK | Public projections theo Rules, catalog published | Không | Query bounded tại các list Rules yêu cầu |
| Learner own SDK | Owner profile/progress/drafts/bookmarks theo Rules | Chỉ owner drafts/bookmarks allowlisted | Owner UID + strict fields + timestamp/revision |
| Learner callable | Own profile/activity/work/support mediated | Theo handler và activation riêng | Google/Auth + App Check; five profile-progress APIs support approved closed/pilot/public; legacy remains pilot |
| Editorial staff | Scoped private content qua callable | Soạn/duyệt/publish theo role | studioAccess active/expiry/track; independent authority được kiểm ở handler |
| Management staff | Scoped private management qua callable | Permission đúng module | studioManagementAccess + current org membership nếu scope org |
| Project reviewer | Assigned attempt/evidence qua callable | Append review/correction | Không tự-review; current assignment + project-review permission |
| Support dispatcher | Minimal triage queue | Assign theo scope | Không được suy quyền xem toàn bộ case từ queue |
| Support assignee / owner | Case và notes allowlist | Note/state theo handler | Lease/current assignment; internal notes không trả owner |
| Community moderator | Moderation qua callable | Allowed transitions | Community moderator policy; management grant không tự mở salary raw |
| Provider | Untrusted bytes/artifacts | Không ghi trực tiếp verified solve | Trusted verifier/grader và ledger mới commit |

## Storage, indexing, retention

PNG/PDF signature và UTF-8 checks là kiểm định format bounded, không phải malware scan. Studio assets có staging/ready; metadata ready chỉ sau byte/hash readback. Direct SDK private asset access denied; callable đọc bytes phải kiểm scope. Collection query indexes được khai báo trong firestore.indexes.json; index readiness, TTL, backup và retention thực tế chưa được readback.

Schema evolution đề xuất: giữ schemaVersion và readers backward-compatible trước khi chuyển writer; không sửa immutable publication/evidence; migration/backfill phải có approval và rollback riêng. Đây là PROPOSED, không phải migration đã thực hiện.
''')
put('14-cloud-operations-contract.md', '''# Cloud và vận hành: contract kiểm chứng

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
''')
claims=[
('H01','Production client branch exists','apps/web/src/firebase.ts',r'export const isEmulator'),
('H02','Cloud alias names',' .firebaserc'.strip(),r'production'),
('H03','Auth session persistence','apps/web/src/firebase.ts',r'export const authReady'),
('H04','Top-level account remount','apps/web/src/session.tsx',r'<div key='),
('H05','Legacy enrollment actor admission','functions/src/index.ts',r'return learnerActor\(request\)'),
('H06','Execution callable unavailable','functions/src/index.ts',r'export const createRun'),
('H07','Ask unavailable','functions/src/index.ts',r'Ask Satsunic has no approved'),
('H08','Studio activation','functions/src/studio-core.ts',r'STUDIO_ENABLED'),
('H09','Management grant expiry','functions/src/studio-core.ts',r'p.data.expiresAtMs'),
('H10','Mutation receipt fingerprint','functions/src/studio-core.ts',r'fingerprint = hash'),
('H11','Private SDK default deny','firestore.rules',r'match /\{document=\*\*\}'),
('H12','Private Storage default deny','storage.rules',r'match /\{allPaths=\*\*\}'),
('H13','RTDB denied','database.rules.json',r'\.read'),
('H14','Published projection transaction','functions/src/studio.ts',r'tx.create\(db.doc\(`publicStudioVersions'),
('H15','Learner pilot gate','functions/src/learner-access.ts',r'LEARNER_PROGRESS_ENABLED'),
('H16','Analytics activation','apps/web/src/analytics.ts',r'VITE_FIREBASE_ANALYTICS_REVIEWED'),
('H17','Risk live admission','functions/src/recaptcha.ts',r'RECAPTCHA_LIVE_ENABLED'),
('H18','Vercel network policy contract','functions/src/execution/vercel-identity.ts',r'networkPolicy:z.literal\("deny-all"\)'),
('H26','Vercel SDK 3.8.0 source pin','functions/src/execution/vercel-transport.ts',r'VERCEL_SANDBOX_SDK_VERSION = "3.8.0"'),
('H27','Execution registration closed','functions/src/dsa-callables.ts',r'buildDsaExecutionRegistration\(\[\]'),
('H19','Execution transitions','packages/domain/src/execution-job.ts',r'const transitions'),
('H20','Signed admission release gate','scripts/release-gate.mjs',r'process.exitCode = 1'),
('H21','CI quality verification',' .github/workflows/release.yml'.strip(),r'npm run typecheck'),
('H22','Asset format bound','functions/src/studio-assets.ts',r'bytes.length > 2 \* 1024 \* 1024'),
('H25','Practice navigation wrapper','apps/web/src/components/NavigationLink.tsx',r'export function NavigationLink'),
('H24','Publication locale override','apps/web/src/studio/components/publication-locale.ts',r'publicationLocale\(params.get'),
('H23','Studio statuses exclude published','packages/domain/src/studio.ts',r'export type StudioStatus'),
]
rows=[]
for id,claim,file,pattern in claims:
    text=Path(file).read_text();m=re.search(pattern,text)
    if not m:raise ValueError(f'Source anchor missing: {id} {file}')
    rows.append({'id':id,'claim':claim,'source':file,'line':text[:m.start()].count('\n')+1,'pattern':pattern})
put('evidence/claim-traceability.json',json.dumps(rows,indent=2))
put('15-traceability-decisions.md','# Claim traceability và decision register\n\nCác claim trọng yếu được đối chiếu source hiện tại; không suy từ tài liệu lịch sử hay memory thành cloud fact. Các anchor kiểm bằng validator; code drift buộc rebuild/review.\n\n| ID | Claim | Exact source |\n|---|---|---|\n'+'\n'.join(f'| {r["id"]} | {r["claim"]} | [{r["source"]}:{r["line"]}](../../{r["source"]}#L{r["line"]}) |' for r in rows)+'''\n\n## Decision record

| ID | Decision / rationale | Status | Consequence |
|---|---|---|---|
| D01 | Managed Firebase + SPA theo current source | OBSERVED | Không thêm cluster/VPC fictitious |
| D02 | Sensitive mutations callable; public/owner SDK limited by Rules | OBSERVED | Admin handler authorization phải độc lập Rules |
| D03 | Private authoring + immutable public version | OBSERVED | Draft edits không mutate live snapshot |
| D04 | Owner/request/revision/receipt bound mutation | OBSERVED | Lost response retry same identity; revoked access still denies |
| D05 | Execution/Ask fail closed | OBSERVED | Empty registration/provider helpers không được vẽ thành qualified active production |
| D06 | Risk admission khác App Check | OBSERVED | Có App Check không nghĩa risk assessment đã live |
| D07 | Consent content-free analytics | OBSERVED | No private/raw identifiers or prior-event replay |
| D08 | Default diagram-design light palette | USER_SELECTED | Supersedes initial mint/dark proposal |
| D09 | Offline SVG visual evidence | DOCUMENTATION_VALIDATION | No HTML/JS/network execution; browser/mobile runtime not verified |

## Review ownership and freshness

Source owners quyết định behavior changes; documentation maintainer rebuilds inventories and reviews changed claim anchors. Cloud owner supplies live readback and DR/SLO acceptance. All repo/provider WIP ngoài docs/sdd giữ nguyên. Đây không phải proposal phê duyệt implementation, không thay requirements-matrix.md và không coi API entry export là deployed endpoint.
''')
# Update generated README using actual chapter files rather than stale hard-coded totals.
files=sorted(out.glob('[0-9]*.md'))
put('README.md','# Feedcode / SatsunicCode — System Design Document v2\n\nBộ SDD được harden từ source/config hiện tại, dùng **màu mặc định sáng của diagram-design**. Mở [bản đọc trực quan](index.html); tải bundle trong output ở repo root. Cloud deployed inventory NOT_VERIFIED; product NOT_READY.\n\n## Nội dung\n\n'+'\n'.join(f'{i}. [{p.read_text().splitlines()[0].lstrip("# ")}]({p.name})' for i,p in enumerate(files,1))+'''\n\n## Rebuild và verification

Chạy từ repo root: `python3 docs/sdd/tools/build_all.py`. Build đọc source/config công khai trong repo, không import app/đọc env/credential hay gọi provider. Validator fail khi drift, anchor/link/geometry lỗi. Renderer offline dùng Sharp local; không chạy browser hay tải mạng. Xem tools/README.md để dùng runtime path phù hợp.

- [Source snapshot](evidence/source-manifest.json)
- [API inventory](evidence/api-inventory.json)
- [Schemas](evidence/schema-inventory.json)
- [Traceability](evidence/claim-traceability.json)
- [Validation](evidence/validation.json)
- [Final review và remaining limits](evidence/completion.md)

Thay đổi chỉ tài liệu và công cụ tái tạo tài liệu; application/Rules/cloud không đổi. Full HTML browser rendering vẫn là NOT_VERIFIED; offline diagram geometry/raster checks có bằng chứng riêng.
''')
print('Supplement built;',len(files),'chapters;',len(rows),'exact source claims')
