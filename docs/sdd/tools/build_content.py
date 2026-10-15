from pathlib import Path
import re,json,hashlib,subprocess,html
root=Path.cwd(); out=root/'docs/sdd'
def write(name,s): (out/name).write_text(s.strip()+'\n')
chapters={
'01-context-scope.md':('Bối cảnh và phạm vi', '''Feedcode là tên hiển thị; `satsuniccode` vẫn là định danh kỹ thuật Firebase/npm. Đây là SDD mô tả **working tree hiện tại**, không chỉ HEAD. Phạm vi gồm web học tập, roadmap/DSA, AI Builder, project/lab, cộng đồng/công ty/lương, learner profile/progress, Studio nội dung và quản trị, Firebase và module runner/AI.

### Cách đọc bằng chứng

- **SOURCE_VERIFIED**: có source/config và đường gọi được kiểm tra; không có nghĩa đã deploy.
- **DORMANT / IMPLEMENTATION_IN_PROGRESS**: module hoặc callable source đã có nhưng registration/composition/qualification còn chặn kích hoạt.
- **CONFIGURED**: khai báo trong repo; trạng thái cloud thực tế **NOT_VERIFIED**.
- **PROPOSED**: khuyến nghị để vận hành; chưa là cam kết hay hạ tầng hiện hữu.

Người dùng: khách đọc nội dung công khai; learner quản lý dữ liệu của mình; tác giả/reviewer/publisher biên tập; scoped staff quản trị project, hỗ trợ, interview và access. Firebase Auth cung cấp danh tính, không thay thế quyền nghiệp vụ.

### Ranh giới

Không sửa application/config, không deploy, không đọc secret hay dữ liệu người dùng. SDD không tự phê duyệt kích hoạt runner, Gemini, Rules, IAM hoặc dịch vụ trả phí. Các thay đổi ứng dụng trong tương lai cần impact plan và approval riêng.

### Giới hạn khảo sát

Repo đang dirty và có WIP đồng thời. Mốc commit và hash từng source nằm trong evidence/source-manifest.json. Index ban đầu stale, đã thử refresh; kết luận trọng yếu kiểm tra lại source. Cloud IAM, billing, region Firestore/Storage, backup, TTL, alert, domain/DNS và active feature flags chưa được đọc trực tiếp. Không gọi kiến trúc cloud dưới đây là deployed inventory.

Tài liệu `docs/architecture.md` cũ nói chỉ có emulator; `apps/web/src/firebase.ts` hiện có nhánh production. Khi mâu thuẫn, source được ưu tiên. Các báo cáo QA cũ là lịch sử, không được tính thành lần chạy mới.'''),
'02-high-level.md':('Thiết kế tổng quan', '''### Kiến trúc chính

SPA React/Vite chạy trên browser, Firebase Hosting phân phối `apps/web/dist`. Browser gọi Firebase Auth, đọc Firestore/Storage theo Rules, và gọi HTTPS callable cho nghiệp vụ nhạy cảm. Functions dùng Admin SDK nên **bỏ qua Rules**; mỗi handler phải tự xác thực actor, grant/scope, schema, revision, quota và receipt.

`packages/contracts` giữ Zod contract; `packages/domain` giữ logic thuần, catalogs, policy và transition. Hai thư mục được import bằng relative source paths; root npm workspaces chỉ khai báo `apps/web` và `functions`. Không suy ra chúng là các microservice riêng.

### Khối chức năng

| Khối | Entry/source | Trách nhiệm và trạng thái |
|---|---|---|
| Web shell | App.tsx, session.tsx, i18n.tsx | Routing, session, lazy page, theme, VI/EN |
| Learning | pages, hooks, domain/learning.ts | Roadmap, nội dung phiên bản, hoạt động và gợi ý |
| DSA | pages + studio-dsa.ts + execution modules | Editor/publication có code; callable chạy code vẫn unavailable |
| AI Builder | domain/ai-builder-catalog.ts, web pages | Nội dung học/lab; không đồng nghĩa AI runtime trực tiếp |
| Community | community.ts, domain/community.ts, compensation.ts | Gửi/duyệt contribution, logo và aggregate |
| Learner | progress.ts, learner-profile.ts | Profile, self-report, dashboard; có activation gate riêng |
| Studio editorial | studio.ts, domain/studio.ts | Soạn, duyệt, xuất bản bản công khai bất biến |
| Studio management | studio-*.ts | Project review, support, assets, imports, team, site, audit |
| Ask | index.ts, gemini-provider.ts | Export streaming callable đang ném unavailable; provider tách riêng |
| Execution | execution/*, dsa-callables.ts | Versioned handlers + empty registration; Vercel 3.8.0 implementation in progress, public activation NOT_READY |

### Đường dữ liệu

Public reader dùng projection công khai, không đọc draft authoring. Sensitive mutation đi callable → transaction → canonical record + receipt + audit. SDK write chỉ có những ngoại lệ owner nhỏ được Rules cho phép như bookmarks/drafts. Storage private asset dùng mediated reader; không giả định staff có SDK quyền đọc mọi file.

Các biểu đồ tách context, deployment, component, trust boundary và lifecycle để không dồn toàn hệ thống vào một sơ đồ khó đọc.'''),
'03-cloud-infrastructure.md':('Hạ tầng cloud và môi trường', '''### Desired configuration trong repo

| Resource | Khai báo | Điều đã biết / chưa biết |
|---|---|---|
| Firebase project | .firebaserc | production `satsuniccode`, local `demo-satsuniccode`; không có staging alias được khai báo |
| Hosting | firebase.json | SPA rewrite về index.html; output apps/web/dist; nosniff, no-referrer, DENY frame |
| Functions | firebase.json + index.ts | Node 22, codebase default; callable options us-central1, maxInstances 2 |
| Firestore | firebase.json | Rules + indexes file; vị trí database, edition, backup chưa xác minh |
| Auth | web/firebase.ts | Browser session persistence; production web config fail nếu thiếu API key/appId |
| Storage | firebase.json, storage.rules | Bucket qua build env; private assets do server mediation |
| RTDB | database.rules.json | Cấu hình có nhưng read/write đều false; không vẽ collaboration đang chạy |
| App Check | web/firebase.ts + handlers | reCAPTCHA Enterprise provider khi có site key; callable production enforceAppCheck |
| GA4 | analytics.ts | Production + hợp lệ G-ID + reviewed flag + consent + route allowlist |
| Vercel Sandbox | execution/vercel-sdk.ts, vercel-transport.ts | SDK 3.8.0 declared/pinned; identity/START/capacity helpers có source; qualified composition chưa hoạt động |
| Gemini/Genkit | gemini-provider.ts + index.ts | Provider source tồn tại; exported flow unavailable |

Không tìm thấy Terraform/Kubernetes/VPC/load balancer tự quản trong phạm vi khảo sát. Không tự thêm subnet, Cloud SQL, Redis, Pub/Sub hay cluster vào as-is.

### Local topology từ firebase.json

Auth 9099; Firestore 8080; RTDB 9000; Storage 9199; Functions 5001, bind 127.0.0.1. Vite có lệnh host localhost; `dev:google` pin 5173. Các port là **config**, không chứng minh runtime đang chạy. Không restart/reseed môi trường chia sẻ.

### Feature activation

`STUDIO_ENABLED`, `COMMUNITY_PROGRESS_ENABLED`, `LEARNER_PROGRESS_ENABLED` là server-side gates; riêng năm Profile/My Progress APIs dùng LEARNER_PROGRESS_ACCESS_MODE closed/pilot/public, Google Auth + App Check; legacy caller vẫn pilot; `RECAPTCHA_MODE` có off/observe/enforce. Browser VITE flags được đóng gói build; thay env cloud không tự thay static bundle. App Check token và risk assessment nghiệp vụ là hai kiểm soát khác nhau.

### Cloud inventory cần bổ sung trước go-live

Owner cần readback IAM/service identity, enabled APIs, actual deployed function options/revisions, bucket policies, database location/index readiness, Auth authorized domains/providers, Hosting release hashes, secret binding và expiration. Chỉ ghi tên cấu hình, không ghi giá trị secret. [Runbook](10-operations-release.md) mô tả gate tiếp theo.'''),
'04-frontend-design.md':('Thiết kế frontend', '''### Routing và composition

`App.tsx` dùng createBrowserRouter, LanguageProvider → ToastProvider → SessionProvider; Shell chứa Suspense, header/footer, analytics/OneTap và assistant tùy route. Lazy route giúp chia bundle nhưng chunk failure cần PageFailure/feature recovery.

| Route family | Surface |
|---|---|
| /, /roadmaps, /roadmaps/dsa | Home, roadmap DSA |
| /roadmaps/:trackSlug, /learn/:lessonSlug | PublishedRoute và fallback |
| /practice, /practice/:challengeSlug | Practice + published challenge reader |
| /published/:versionKey | Immutable published version |
| /studio, /admin | Studio shell |
| /settings, /account/*, /progress | LearnerLayout, account/profile/progress |
| /projects, /projects/:projectSlug | Projects và project detail |
| /interview-board, /org | InterviewWorkspace hiện có; không suy ra live interviews |
| /companies, /companies/:companyId, /salaries | Community public reader |
| /community/contributions, /community/moderation | Own submissions và moderator |
| /account/access | Redeem access; cũng cần kiểm tra tương tác wildcard account |

AI Builder đi qua track/content hiện có; không tự bịa route `/ai-builder`. `NavigationLink` hiện giữ /practice addressable trực tiếp nhưng chuyển link dẫn đến Practice thành text và bỏ action-only button tại các consumer đã dùng wrapper. Có route trong App.tsx không có nghĩa route đó còn là navigation destination; không suy wrapper đã áp dụng mọi chỗ.

### State và dữ liệu

Firebase session là nguồn actor; SessionProvider remount subtree theo UID để clear state khi đổi account. Public reader dùng lang=vi/en hợp lệ trong query để chọn phiên bản nội dung, fallback về UI locale qua usePublicationLocale; catalog list vẫn dùng UI locale trong query. Đây là lựa chọn ngôn ngữ nội dung, không phải quyền truy cập. Domain state không được đồng nhất với trạng thái giao diện. Generic public projection đọc trực tiếp có Rules; DSA V1 published reader dùng getPublishedDsaV1 coherent transaction/registry và versioned callable port. Studio API dùng httpsCallable wrapper. Có local reader code không chứng minh actual direct-route Firebase/BrowserRouter E2E đã pass. Error code mapping giữ trường hợp unauthenticated, permission-denied, aborted, already-exists, unavailable, resource-exhausted và not-found.

### Editor và recovery

Monaco là editor, không phải sandbox. Draft/recovery/storage contract cần đọc feature source; dữ liệu learner không chạy bằng eval trên browser/Functions. Local draft, cloud draft và verified submission là ba đối tượng khác nhau. Với timeout mutation, giữ requestId/payload để reconcile; không biến mất-response thành thất bại đã xác nhận.

### Analytics/privacy

Telemetry content-free, opt-in, không replay backlog trước consent. Private route bị loại; route/query/raw IDs không được gửi nguyên trạng. Completion event cần write thật thành công. Đổi tên brand không đổi key/Firebase identity một cách âm thầm.'''),
'05-backend-api.md':('Backend, API và transaction', '''### Callable pipeline

1. Firebase callable kiểm token/App Check theo option môi trường.
2. Handler lấy actor từ auth, reject anonymous nếu nghiệp vụ yêu cầu.
3. Kiểm activation và grant hiện hành, expiry, track/org membership.
4. Parse strict Zod input; giới hạn độ dài, enum, cursor và revision.
5. Trong transaction: read canonical/grant/receipt/dependency; so fingerprint và expectedRevision.
6. Commit canonical + receipt + audit cùng transaction.
7. Side effect external/file nằm ngoài transaction, có recheck trước commit.

### Contract mutation

Studio command có `requestId`, `id`, `expectedRevision`, `action`, input tùy action; action gồm save/submit/approve/return/publish/restore. Receipt key và fingerprint ràng buộc actor/payload. Reuse ID khác payload → already-exists; stale revision → aborted. Receipt replay vẫn phải kiểm quyền hiện hành.

### API inventory

Danh sách endpoint xuất từ **entrypoint thật** ở [api-inventory.json](evidence/api-inventory.json). Chỉ export onCall mới là callable; helper/class module không tự trở thành endpoint. `createRun`, `createSubmission`, `getExecutionCapabilities`, `sendAssistantMessage` hiện fail-closed/unavailable. Không thêm REST URL hay scheduler giả định.

| API family | Backend source | Policy chính |
|---|---|---|
| Enrollment/next actions | index.ts | requireLearner delegating learnerActor legacy pilot scope; published catalog required |
| Community/logo | community.ts | account, moderator riêng, activation, bounded input/rate/protection |
| Learning/profile | progress.ts, learner-profile.ts | learnerActor, scoped closed/pilot/public mode, own UID, request receipt |
| Editorial | studio.ts | studioAccess roles + tracks, current revision/dependencies |
| Management | studio-core.ts + studio-*.ts | scoped management permission, current org membership |
| Assets | studio-assets.ts | authorize trước/sau I/O, bytes/hash, quota |
| Access | studio-access.ts | proposer/decider/recipient khác nhau; recent login, expiry |

### Pagination và consistency

Management helper trả 20 item + 1 lookahead; editorial sort title + document ID. Time pagination cần timestamp + ID, không bỏ record cùng timestamp. Aggregate vượt bound là incomplete/unavailable, không giả số 0. Firestore Admin transaction không chịu client Rules; policy trong handler là bắt buộc.

### Error/retry

Validation/permission/precondition không blind retry. aborted yêu cầu refresh và compare. Timeout/unavailable giữ request identity và kiểm receipt; không tạo mutation mới khi kết quả cũ chưa biết. Multi-step import lưu row request identities để tiếp tục an toàn.'''),
'06-data-design.md':('Data design và quyền truy cập', '''Firestore là document store: quan hệ dưới đây là application references, **không có SQL foreign key**. Collection inventory tự trích từ source được lưu trong evidence/data-path-inventory.json; dynamic templates cần đọc handler tương ứng.

| Aggregate | Canonical / projection | Quyền và invariant |
|---|---|---|
| User learning | users/{uid}, enrollments, topicStatuses, practiceStatuses, learningActivity, learningSummary, learningDays, learningEvents | owner reads; server mutation; self-report khác verified solve |
| Profile | users/{uid}/learnerProfile/current | owner read, callable write và revision/receipt |
| Bookmark | users/{uid}/bookmarks/{slug} | owner SDK write; allowed fields, timestamp, slug existence |
| Code draft | users/{uid}/drafts/{id} | owner SDK read/write với strict shape/revision và legacy allowed revisions trong Rules |
| Editorial | studioContent + publications; studioLive | draft/approved/live tách riêng; grants callable-only |
| Public content | publicStudioContent, publicStudioVersions, publicDsaBindings | public read theo Rules; client write denied; immutable version pin |
| Site | studioSiteConfig/current + versions → publicSiteConfig/current | current pointer khác lịch sử; publish approval |
| Project evidence | own projectWork, studioProjectAttempts/reviews, projectEvidence | pinned assignment/repository commit/artifact; review append-only |
| Interview | organizations/{org}/interviewMaterials + interviewVersions | current member/scope; released version pin |
| Support | studioSupportCases + assignments + notes | dispatch tối thiểu; assignee lease hoặc owner; internal notes filtered |
| Access | studioAccess, studioManagementAccess, organizations/*/members | current/active/unexpired; không suy quyền từ UI |
| Community | companies, publicReviews, companyReviewStats, salaryAggregates | publication/moderation boundary, safe aggregates |
| Protection | protectionAttempts, protectionRate, protectionBudget, protectionTokens | server-only; replay/cost/risk admission |
| Execution | executionOwners/*/jobs/*, executionBudgetDispatches, executionBudgetMonths, executionBudgetAuthority | dormant ledger; trusted proof mới được finalize |

### Versioning và integrity

`expectedRevision` bảo vệ optimistic concurrency; publication pin immutable dependency/version keys; audit và receipts ghi cùng canonical transaction. Fingerprint được dùng cho idempotency, không thay authorization. Public and private projections không được trộn raw sensitive fields.

### Storage

Owner companyUploads read; companyLogos public get chỉ khi metadata published true. Các path khác default deny ở Storage Rules. Studio private bytes do authorized callable đọc, hash kiểm integrity; không dùng token URL để vượt policy.

### Index/retention

`firestore.indexes.json` là nguồn composite indexes; chưa xác minh index build trên cloud. Backup/PITR/retention/TTL/restore thực tế chưa xác minh. Đề xuất owner định nghĩa riêng retention cho audit, receipts, draft, PII và artifacts; không tự xóa dữ liệu. Migration tương lai cần old/new readers và rollback cho schemaVersion.'''),
'07-critical-flows.md':('Luồng nghiệp vụ chi tiết', '''### Đọc nội dung và enrollment

Browser đọc public/current pointer và immutable version. Missing projection không biến preview bundled thành published approval. Enrollment callable kiểm learner + published catalog; transaction tạo enrollment nếu chưa có và set activePlan. requireLearner hiện gọi learnerActor với legacy pilot scope; SDD không mô tả là production flow đã sẵn sàng.

### Editorial publication

Author save → submit → reviewer approve → publisher publish. Handler kiểm grant, track, expected revision, separation và dependency keys ở từng bước. Publish tạo immutable public version, cập nhật public pointer/studioLive, publication history, daily projection, receipt/audit atomically. Chỉnh draft không đổi live. Restore tạo draft để duyệt lại, không sửa lịch sử immutable.

### Project review

Learner nộp work theo published assignment version, HTTPS repository + full commit identity và artifact hashes. Đây là evidence submission, không clone/chạy repository. Assigned reviewer khác learner; rubric từng criterion và required evidence quyết định attainment. Correction append history và supersede/revoke current projection, không ghi đè evidence cũ.

### Community moderation và compensation

Learner gửi contribution; moderator đi transition hợp lệ. Public company/review/aggregate chỉ đổi theo approved transition. Salary raw không đi vào generic management response. Compensation policy có distinct-contributor/cohort/rounding và differencing trong domain/compensation.ts; xem hàm thật trước khi thay threshold. Report upheld nghĩa handled, không tự nghĩa published.

### Support/access/import

Dispatch queue không chứa learner identity rộng. Current assignee/lease hoặc case owner mới đọc case; reassignment vô hiệu người cũ. Access yêu cầu độc lập proposer/decider/target, recent sign-in, scope và ít nhất hai admin theo policy hiện có. Link digest recipient-bound/expiry/single use. Import JSON bounded, dry-run và dependency hash; batch drafts only; resume theo receipts.

### Risk protection

Normal path có thể silent. Khi mode enforced cần assessment envelope, attempt reservation/token replay check/budget trước external assessment; challenge khi policy yêu cầu. Observe không được hiểu là enforce. Attempt/operation/actor/digest phải khớp khi consume; timeout không refund external uncertain cost một cách mù quáng.

### Runner và Ask

Legacy run/submit callable hiện unavailable. Sáu DSA V1 exports hiện có reader, capabilities, run, submit, status và cancel; runtime registration rỗng giữ Run/Submit closed. Execution modules đang được tích hợp; registration hiện rỗng nên intended safe path chưa public active:: bind owner + exact revision/language → reserve quota/money → one dispatch claim → bounded provider boundary → authenticated receipt/outcome/cost → hidden grader → verified Submit projection. Run không award solve; UNKNOWN không redispatch. Ask exported Genkit flow chưa gọi provider; retrieval/history/assessment/quota/model approval là acceptance gates còn thiếu.'''),
'08-security-design.md':('Security và trust boundaries', '''| Boundary | Enforcement hiện có | Giới hạn |
|---|---|---|
| Browser → Auth | Firebase session, anonymous checks | Auth provider/authorized domains live chưa kiểm |
| Browser → SDK stores | firestore.rules/storage.rules | Rules deployed version chưa readback |
| Browser → Functions | Auth/App Check + schema | App Check không thay grant/risk policy |
| Handler → private data | Active grant/expiry/track/org + own UID | Admin SDK bỏ qua Rules |
| Publish → public projection | Version/dependency/revision + review | Không public draft/private question/salary raw |
| Functions → provider | Explicit adapter, deadlines, proof validation | Dormant; không có runtime qualification hiện tại |
| Telemetry → GA4 | Consent + reviewed config + sanitized route | Provider state live chưa kiểm |

### Threats và đáp ứng

IDOR: actor từ auth, tài nguyên kiểm scope/current membership. Replay: payload-bound receipts và one-use risk token. Concurrent edits: CAS revision/transaction. Privilege escalation: separation, current grants, expiry/recent sign-in; token claims alone không mở private SDK data. Upload: bounded file type/signature/hash, private staging trước publish. Code execution: không eval learner input; sandbox configured network-off, gVisor, fixed entrypoint và resource bounds. Provider ambiguity: unknown giữ reserve, exact-ID readback thay blind retry.

### Secret handling

Chỉ tài liệu hóa tên config và cơ chế inject. Không đọc/ghi credential values, raw assessment token, code người học, private salary hay PII vào log/diagram. Vercel SDK loader không tự lấy credential; captured transport và owning fences là kiểm soát source riêng. Không chứng minh production identity đã provision hay sandbox qualified.

### Residual risks / owner action

Cloud IAM least privilege, secret rotation, abuse alert, data residency/retention, backup restore và third-party assessment policy cần owner xác nhận. Tài liệu này là architecture review, không phải penetration test, compliance certification hoặc exhaustive security scan.'''),
'09-execution-ai.md':('Execution và AI subsystem', '''### Current execution boundary

Migration plan FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1 đã được human approved. Firebase giữ Hosting/Auth/App Check/Firestore/Storage và Functions; Vercel Sandbox là hướng runtime DSA. Không chuyển Hosting/DNS và không triển khai AI Builder Workspace trong scope này.

`index.ts` vẫn giữ legacy getExecutionCapabilities=false, createRun/createSubmission unavailable. Đồng thời nó reexport sáu DSA V1 handlers từ dsa-callables.ts: published reader, capabilities, run, submit, status, cancel. `buildDsaExecutionRegistration([], ...)` là composition hiện tại: runtime registration rỗng. Có callable export không nghĩa public execution activated. Public activation/provider qualification: **NOT_READY**.

### Implemented source versus composition

| Module | Source-observed responsibility | Evidence boundary |
|---|---|---|
| vercel-sdk.ts + source pin JSON | Verify declared @vercel/sandbox 3.8.0 package/source, Node22 and explicit loader | Không tự inject credential hoặc compose worker |
| vercel-transport.ts | Captured transport; exact scope/URL/method/body identity; consume request sequence before I/O; deadline/response bounds; reject retry/resume/foreign scope | Không thay money/dispatch authority |
| vercel-identity.ts | Firebase/team/project-bound target + immutable runtime profile hashes | Schema/digest không phải VM/memory/isolation qualification |
| vercel-start.ts | Pure START state fence PREPARED→CONSUMED→ACKNOWLEDGED/UNKNOWN; short expiry and exact receipt/command binding | Owning transaction phải verify association; helper không gọi SDK |
| vercel-capacity.ts | Pure two-slot planning bound provider scope and attempt; release only via exact cleanup proof | Caller phải atomically read/write both slots + fences; TTL alone không release |
| coordinator/budget/proofs | Owner/request/revision, runner-main authority, Vercel target/profile binding và qualification hashes có source | Migration work in progress; schema/hash matching hoặc unchanged historical tests không phải live Vercel proof |
| dsa-callables.ts | Versioned admission + published-reader transaction; empty execution registration | Active local code is not a deployed provider inventory |

### Runtime policy contract, not live sandbox claims

Current Vercel runner profile schema binds immutable image digest, entrypoint/harness/protocol/resource/start hashes, region, vCPU1, nonpersistent, deny-all network, empty ports/mounts, session timeout60s and learnerMemoryBytes536870912. **Learner memory value is a policy contract, not provider VM allocation or a verified enforcement mechanism.** No gVisor-specific implementation is claimed for this runtime. Exact live image/account/team/project, CREATE/START/INPUT/STOP fences and provider receipts must be qualified before admission.

### Unknown and cost recovery

Owner/request/exact revision/language remain bound; one money/dispatch fence precedes external mutation. Current backend budget/admission/liability authority uses provider-neutral runner-main namespace. Historical uncertain liabilities are not erased or transferred into new-provider successes by project cleanup. Receipt/outcome/final cost are independent proofs; UNKNOWN does not redispatch, release money or free capacity merely because TTL elapsed. Run/self-report/infrastructure failure cannot award verified solve.

### AI boundary

Exported Ask Genkit flow is still unavailable, isolated provider source is not a live model path. AI Builder curriculum can exist without an agent workspace. New workspace runtime, RAG, project-agent orchestration and commercial packaging are deferred; no new AI Workspace implementation is asserted.

### Qualification and release still required

Exact source/artifact freeze; approved target and dependency/readback; SDK retry/source-pin tests; authenticated provider CREATE/START/INPUT/read/STOP evidence; unknown-create/command/input/cost/cleanup recovery; all advertised problem×revision×language×interface tuples; resource/security parity; owner/Auth/App Check/versioned UI E2E; live release readback/rollback. This SDD lane runs only document checks. It does not run paid probes or turn label changes/historical fixtures into provider results.'''),
'10-operations-release.md':('Vận hành, CI/CD và reliability', '''### CI hiện có

`.github/workflows/release.yml` là current workflow: policy/verification, candidate preparation, explicit closed-bootstrap qualification và ordered deploy/provider readback stages. It uses Node22.22.2 and pinned actions. prepare, qualify-bootstrap and deploy-bootstrap have separate authorization/evidence boundaries; qualified closed bootstrap is not full DSA acceptance.

`scripts/release-gate.mjs` now verifies candidate and signed admission, writes admission evidence, and reports SIGNED_READINESS_PASSED or PREPARED_NOT_RELEASED; catch emits NOT_READY and exitCode1. It is not an unconditional intentional-failure stub anymore. A script/source declaration is not a executed CI pass, deployed Functions/Rules or provider qualification. No deployment action is performed in this documentation lane.

### Release candidate đề xuất

Freeze commit + working-tree/artifact hashes; run relevant checks; review scope; owner approve exact deploy resource. Hosting/Functions/Rules/indexes là các deployment boundaries khác nhau. Sau deploy đọc lại Hosting hashes, function revisions/options, Rules versions và smoke auth/read/mutation trong scope. Không coi HTTP 200 là full readiness. Giữ previous Hosting version và schema/backward compatibility để rollback.

### Recovery / runbooks

| Failure | Hành động an toàn |
|---|---|
| Mutation timeout | Giữ requestId/payload; read receipt/current resource; không gửi ID mới |
| Stale revision | Reload latest, giữ local draft, compare trước resubmit |
| Provider dispatch unknown | Exact-ID reconcile; giữ tiền reserved; không tạo paid job mới |
| Public pointer lỗi | Kiểm immutable version và lineage; restore draft cần duyệt lại |
| Grant revoked/expired | Deny cả receipt replay và private reads; không dựa cached UI |
| Asset staging timeout | Hash/readback + receipt; cleanup cần authorized policy |
| Firestore/index unavailable | Không đổi incomplete thành zero/success |
| Bundle/chunk failure | Feature/page recovery; reload deployed asset lineage |

### Observability

Source có audit/receipt và logger protection. Cloud alert/dashboard/SLO chưa được xác minh. **PROPOSED**: counters auth denial, mutation conflict, idempotent replay, unknown provider age, reservation age, output limit, publication failures, incomplete aggregates; không log raw PII/source/token. Correlation dùng safe IDs; logs cần retention policy.

### Capacity, chi phí, DR

maxInstances 2 là option ở các callable groups khảo sát, không phải capacity proof. Firestore hot document/budget counters và multi-document transaction là bottleneck cần load test. Cost model phải đo reads/writes/storage/egress/function runtime, assessment và sandbox; chưa có traffic/cost forecast đáng tin để đưa số giả. RTO/RPO/SLO/availability target: TODO(owner). Backup/PITR và restore drill: NOT_VERIFIED. Không tuyên bố HA multi-region chỉ vì dùng managed Firebase.'''),
'11-validation-roadmap.md':('Validation, gaps và quyết định', '''### Coverage mapping

| Thiết kế | Source | Verification lane phù hợp |
|---|---|---|
| Contracts/domain invariants | packages/contracts, packages/domain | tests/unit |
| Transactions/callables | functions/src | tests/integration + demo emulators |
| Client access boundaries | Rules files | tests/rules |
| UX/session/localization | apps/web/src | tests/e2e + browser screenshots |
| Execution proof/budget | functions/src/execution | DSA unit/integration suites; provider lane riêng |
| Production readiness | release-gate.mjs | signed candidate/admission gate + provider/readback evidence |

Không chạy lại toàn bộ app tests cho thay đổi tài liệu. Chỉ kiểm artifact/links/schema/diagram rendering cho package này. Các suite kể trên là mapping, không phải kết quả mới.

### Decision register (source-observed, không phải ADR approval mới)

D01: Firebase managed backend + SPA, không tự quản cluster. D02: Direct public/own SDK access có Rules, sensitive mutation qua callable. D03: Private authoring tách immutable public projection. D04: Domain logic/contract chia sẻ theo source. D05: Fail-closed activation và receipt/CAS. D06: No arbitrary learner execution trên browser/Functions. D07: Consent-only telemetry. Mỗi quyết định truy về chapter/source inventory; thay đổi phải có impact plan.

### Gaps ưu tiên

P0: Provider-authenticated runner receipts/outcome/final cost + exact revision qualification, Ask quota/model activation, live IAM/Rules/App Check evidence. P1: backup/restore drill, complete content acceptance, failure-path cross-browser/performance acceptance và deployment rollback. P2: SLO/capacity/cost/retention ownership và automation.

Đây là backlog từ architecture evidence, không tự authorize implementation. `docs/requirements-matrix.md` vẫn là nguồn đối chiếu acceptance hiện có; SDD bổ sung khả năng truy vết, không thay owner quyết định.

### Documentation freshness

Re-run source manifest comparison sau mọi thay đổi concurrent. File mới/hash drift cần review chapter tương ứng. Source-manifest chứa source/config/test path + SHA256, không chứa contents/secret values. Phạm vi bounded, không khẳng định exhaustive impact analysis.''')}
for name,(title,body) in chapters.items(): write(name,'# '+title+'\n\n'+body+'\n\n---\nBằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.')
# Safe source inventory only; exclude evidence/private/generated content and env files.
paths=[]
for base in ['apps/web/src','functions/src','packages/contracts/src','packages/domain/src','tests/unit','tests/integration','tests/rules','tests/e2e','scripts/release']:
 for p in (root/base).rglob('*'):
  if p.is_file() and p.suffix in ['.ts','.tsx','.css','.mjs']: paths.append(p)
for f in ['package.json','apps/web/package.json','functions/package.json','firebase.json','.firebaserc','firestore.rules','firestore.indexes.json','storage.rules','database.rules.json','.github/workflows/release.yml','scripts/release-gate.mjs','scripts/production-config.mjs','config/production-config-contract.json','functions/src/execution/vercel-sdk-pin.generated.json']:
 paths.append(root/f)
manifest={'captured_at_utc':subprocess.check_output(['date','-u','+%Y-%m-%dT%H:%M:%SZ'],text=True).strip(),'commit':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'scope':'working tree, source/config/test files; no secrets or private content','files':[{'path':str(p.relative_to(root)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(set(paths))]}
write('evidence/source-manifest.json',json.dumps(manifest,indent=2))
s=(root/'functions/src/index.ts').read_text(); endpoints=[]
for m in re.finditer(r'export const (\w+)\s*=\s*(onCallGenkit|onCall)\(',s): endpoints.append({'name':m[1],'entry':'functions/src/index.ts','implementation':'functions/src/index.ts','line':s[:m.start()].count('\n')+1,'kind':m[2]})
for m in re.finditer(r'export\s*\{([^}]+)\}\s*from\s*"([^"]+)"',s,re.S):
 p=root/'functions/src'/ (m[2]+'.ts')
 for n in m[1].split(','):
  n=n.strip()
  if not n:continue
  impl=p.read_text() if p.exists() else ''
  found=re.search(r'export const '+re.escape(n)+r'\s*=\s*onCall\(',impl)
  endpoints.append({'name':n,'entry':'functions/src/index.ts','implementation':str(p.relative_to(root)),'line':impl[:found.start()].count('\n')+1 if found else None,'kind':'onCall' if found else 'reexport-needs-trace'})
write('evidence/api-inventory.json',json.dumps(endpoints,indent=2))
refs=[]
for p in sorted((root/'functions/src').rglob('*.ts')):
 for i,line in enumerate(p.read_text().splitlines(),1):
  for match in re.finditer(r'\.(?:doc|collection)\(\s*(["`])(.+?)\1',line): refs.append({'source':str(p.relative_to(root)),'line':i,'path_template':match[2]})
write('evidence/data-path-inventory.json',json.dumps({'note':'Literal/template paths only; multi-line/dynamic expression paths may require manual tracing. Not a live database inventory.','references':refs},indent=2))
write('README.md', '''# Feedcode / SatsunicCode — System Design Document

Bộ SDD từ high level đến component, API, dữ liệu, security và cloud infrastructure. **As-is source snapshot**, không chứng nhận production. Mở [bản đọc trực quan](index.html) để xem toàn bộ sơ đồ và tài liệu trong một trang.

## Nội dung

'''+ '\n'.join(f'{i}. [{t}]({n})' for i,(n,(t,b)) in enumerate(chapters.items(),1))+'''

## Evidence và validation

- [Source snapshot + hashes](evidence/source-manifest.json)
- [Callable inventory](evidence/api-inventory.json)
- [Document paths](evidence/data-path-inventory.json)
- [Validation và final review](evidence/completion.md)

Phạm vi: chỉ thêm `docs/sdd/**`. App, API, Rules, dữ liệu và hạ tầng không thay đổi. Tài liệu cloud mô tả config/source; deployed topology, IAM, backups và provider readiness chưa xác minh. Các module dormant được đánh dấu riêng.
''')
print('Created',len(chapters),'chapters;',len(endpoints),'entry exports;',len(manifest['files']),'source/config/test hashes')
