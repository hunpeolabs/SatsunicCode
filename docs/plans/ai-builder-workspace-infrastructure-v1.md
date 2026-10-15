# Kế hoạch hạ tầng AI Builder Hands on Workspace

Plan ID: AI-BUILDER-WORKSPACE-INFRA-v1. Ngày: 2026-10-14.
Status: PLAN_ONLY. Triển khai, provider calls và production readback: NOT_RUN. Production readiness: NOT_READY.

Mục tiêu là một luồng chạy thật: tạo project → sửa file với agent → preview → lưu → mở lại → nộp snapshot → nhận kết quả đáng tin. Chọn Firebase và Vercel Sandbox; thêm hạ tầng điều phối có giới hạn. Workspace thuộc phase sau release DSA. Tự host LLM GPU không thuộc MVP.

Tài liệu này bổ sung [kế hoạch sản phẩm](ai-builder-hands-on-workspace-v1.md) và [bằng chứng phỏng vấn cùng cách kiểm định bài](../research/ai-builder-interview-evidence-v1.md). Việc viết kế hoạch không tạo resource hoặc phê duyệt cloud spend/deploy.

## Baseline và repository intelligence

Commit source: `6af34c133f01e566d25f0cd0142cc2e4c3eea3df`; worktree có WIP ngoài phạm vi. Gate ban đầu DEGRADED; một lần refresh thành công, kiểm tra lại READY. CodeGraph được query trước CocoIndex; các kết luận quan trọng được đối chiếu source.

- `firebase.json`: Hosting SPA, Functions Node 22, Firestore/Storage Rules; chưa có route/workspace service mới trong cấu hình được khảo sát.
- Vercel SDK/version được khóa bởi DSA migration; Workspace phải có qualification riêng, không kế thừa mọi capability chỉ vì cùng SDK.
- `functions/src/execution/`: DSA giữ bounded execution và policy riêng; không dùng policy Workspace để nới deadline/network của bài DSA.
- `content/original/ai-builder/lab/capstone/`: Node/SQLite, account/session giả, bind loopback; là teaching reference, không deploy nguyên trạng làm dịch vụ auth.
- `docs/plans/production-environment-v1.md`: có scope cấu hình CI khác và ghi nhận provider tại thời điểm trước. Đây là bằng chứng lịch sử; task này không xác minh lại trạng thái deployed Functions, IAM, billing, backup hay GitHub Environment.

## Resource và trách nhiệm

Tên dưới đây là tên logic đề xuất; project IDs, domains, regions và resource names thật phải xác minh trước apply.

| Resource | Trách nhiệm | Ranh giới |
| --- | --- | --- |
| Firebase Hosting hiện tại | Web roadmap và workspace UI | Không giữ secrets/provider credentials trong frontend |
| Firebase Auth + App Check | Identity và xác minh ứng dụng | Auth/App Check không thay owner authorization |
| Firebase Functions API | Create/open/save/submit/cancel và quota admission | Trả job ID nhanh, không giữ request suốt buổi học |
| Cloud Tasks | Queue workspace, agent và grading có giới hạn riêng | At least once; business idempotency nằm trong DB |
| Cloud Run worker tin cậy | Model API, sandbox control, tool policy, collect artifacts | Không chạy learner shell/code trong host worker |
| Cloud Run preview gateway riêng | Authenticated reverse proxy tới sandbox đã liên kết | Không nhận URL tùy ý; origin khác app; không có model secret |
| Vercel workspace sandbox | Node project, shell, app preview | Một attempt một filesystem, không nhận cloud/model credentials |
| Vercel grading sandbox riêng | Chạy submitted snapshot trong môi trường sạch | Không dùng workspace còn bị chỉnh sửa; không chứa secrets/grader authority |
| Firestore | Owner metadata, state, lease, quota, outbox và kết quả | Client không ghi verdict, resource ID hoặc usage authority |
| Storage bucket/private prefixes | File generations, snapshots, report/artifacts | Không dùng metadata document để chứa toàn bộ filesystem/log |
| Secret Manager | Provider/model keys | Chỉ service account cần dùng được đọc; không log secret |
| Cloud Scheduler + reconcile worker | Lease expiry, orphan cleanup, stuck job/cost readback | Timeout client không được coi là provider đã dừng |
| Artifact Registry + CI | Immutable trusted worker images | Build từ source đã approve; không build template qua learner PR với secrets |
| Cloud Logging/Monitoring | Metrics, alerts, trace correlation | Không ghi raw prompt/code/PII trong operational logs |

Cloud Run là bổ sung trong cùng hệ sinh thái Google để tách worker/preview khỏi callable. Nếu PoC chứng minh Functions task workers đáp ứng đủ, có thể giảm một service bằng delta plan. Không thêm Kubernetes, Redis hoặc vector DB riêng cho MVP. Corpus bài học nhỏ có thể retrieval theo stage/version trước; semantic retrieval chỉ thêm khi eval chứng minh cần.

[Cloud Run timeout](https://docs.cloud.google.com/run/docs/configuring/request-timeout), [Cloud Tasks duplicate execution](https://docs.cloud.google.com/tasks/docs/common-pitfalls), [App Check custom backend](https://firebase.google.com/docs/app-check/custom-resource-backend).

## Environments và quyền

Local/emulator dùng synthetic data và provider adapter giả. Theo hướng production-only hiện tại, pilot provider thật dùng tài khoản/test namespace được duyệt trong project hiện có, quota nhỏ và artifact riêng; không tự tạo staging project. Chưa chọn region Workspace; đo latency giữa Firebase control plane, Firestore và Vercel trước khi chốt. Pilot Workspace cần approval riêng, không dùng approval DSA để chi model/runtime dài hạn.

Service accounts tách API/admission, task dispatcher, worker, preview, grader, reconciler và deployer. Tasks gọi worker bằng OIDC/IAM; worker không public cho learner gọi trực tiếp. Preview có endpoint người dùng nhưng phải kiểm tra ID token/session và workspace ownership; custom App Check validation nơi phù hợp. Gateway không forward platform Authorization/cookie xuống ứng dụng ứng viên.

CI ưu tiên Workload Identity Federation, cấu hình public từ environment đã review và secrets qua Secret Manager; không dùng file .env trên máy làm baseline release. Ghi image digest, template/suite/policy revisions và config hash trong release manifest. Việc thêm WIF/IAM, queue, service hay workflow vẫn là protected infra change cần scope approval riêng.

## Tác vụ durable và giới hạn thời gian

Một buổi học có thể dài 90 phút nhưng một agent turn là job ngắn, có checkpoint. Không giữ một HTTP request hoặc Cloud Task hoạt động 90 phút. Cloud Run services có timeout request; thiết kế phải chịu reconnect thay vì phụ thuộc kết nối sống suốt buổi.

1. Admission transaction commit request binding, usage reservation, job và outbox.
2. Dispatcher enqueue job bằng task identity ổn định. Worker claim lease/fencing token trước mutation.
3. Model call và tool call có deadline/output bounds. Mutation kiểm tra revision và quyền theo attempt.
4. Persist bounded user-visible events theo batch, có sequence và cursor. Không ghi một Firestore document cho mỗi token. MVP có thể observe qua API polling/bounded Firestore listener; streaming transport tối ưu sau khi đo.
5. Mất kết nối chỉ làm mất observer, không tạo job mới. Reconnect lấy event sau cursor; restart worker kiểm tra trạng thái đã commit.
6. Cleanup/reconcile độc lập với tab browser. Worker không dựa vào hoạt động background sau khi response đã kết thúc.

Cloud Tasks có thể giao lặp; task name dedup không thay persistent request/attempt ledger. Timeout sau model call có thể đã phát sinh cost: giữ UNKNOWN và không blind retry. Auto retry chỉ dùng với thao tác idempotent và quyền readback tương ứng.

## Sandbox và preview

MVP một template Node, dependencies pin sẵn. Sandbox requested resource ban đầu: 1 physical CPU core tương đương 2 vCPU, 2 GiB RAM; đây là starting point cần đo, không bảo đảm đủ cho mọi full-stack project.

Learner code mặc định không có outbound network, cloud metadata access, model key hoặc platform secret. Model call chạy từ trusted worker. Template cần fetch/inference sử dụng API mock hoặc broker giới hạn theo bài; không cho learner dùng credential nền tảng. AGENTS.md của learner không sửa runtime policy.

Preview MVP dùng HTTP app có reload sau build, chưa hỗ trợ tùy ý WebSocket/HMR. Gateway dùng server-side sandbox/port binding, owner-scoped session, response/body/time bounds, anti-SSRF và expiry. Bypass direct sandbox preview endpoint phải bị chặn ở inbound boundary; chỉ che URL là không đủ. Cookie/origin Host checks của capstone local cần workspace adapter và regression riêng; không nới auth policy toàn bộ lab hoặc Feedcode để preview hoạt động.

Public tunnel + outbound block + gateway auth + SQLite persistence phải được PoC cùng nhau với SDK pin. Nếu direct preview không thể chặn đúng, không phát hành preview private; chọn provider-supported authenticated ingress hoặc thiết kế khác qua delta review.

[Vercel firewall](https://vercel.com/docs/sandbox/concepts/firewall), [Vercel persistence](https://vercel.com/docs/sandbox/concepts/persistence). Egress firewall không tự chứng minh inbound preview riêng tư; phải thử direct-access denial.

## Lưu và khôi phục

Project durable khác sandbox transient. Text edit được lưu theo expected generation; snapshot file manifest có digest, byte count và path allowlist. Reject traversal/symlink, oversize file, unsupported binary và artifact partial write. Pointer chỉ đổi sau khi generation đầy đủ. Agent và người học dùng một writer lease; stale patch bị từ chối thay vì ghi đè.

SQLite không được backup bằng cách copy file đang write. Template có persistence phải quiesce writes và tạo consistent database backup/checkpoint trước export. Resume tạo sandbox mới, restore generation đã commit, khởi động app và health check. Không tự nhận resumable RAM/process state. Dừng sandbox khi chưa save thành công phải báo rõ phần chưa lưu và giữ draft đã có.

Thi có deadline server; admission thi bắt đầu sau baseline ready. Snapshot submit bind assignment + suite + runtime + generation + assistance policy. Worker chấm async; grader queue latency không trừ thời gian làm bài. Timeout hạ tầng không tạo wrong-answer verdict.

Private tests, expected outputs và grading secret không xuất hiện trong learner filesystem/RAG. Grader authority nằm trong service ngoài tiến trình ứng viên. Private browser/API probes hoặc trusted comparison chỉ nhận outputs có bound; tiến trình ứng viên không tự báo score. Node tài liệu dùng rubric/model feedback và human review riêng, không gắn nhãn runtime verified.

## Giới hạn pilot và kiểm soát chi phí

Các giá trị sau là đề xuất cấu hình pilot riêng, chưa được triển khai hoặc benchmark:

| Giới hạn | Giá trị khởi đầu |
| --- | --- |
| Active workspace | 1/user, tối đa 5 toàn pilot |
| Grading sandbox | Tối đa 2 đồng thời; tổng workspace + grader không vượt 7 |
| Agent writer | 1/workspace; tối đa 3 model turns đồng thời |
| Sandbox session | Hard TTL 120 phút, cảnh báo trước khi hết |
| Idle | 5 phút không có thao tác có ý nghĩa thì checkpoint và stop; heartbeat browser không gia hạn vô hạn |
| Agent turn | Tối đa 5 phút, 12 tool calls, output token cap phù hợp model |
| Shell tool | Tối đa 60 giây/lệnh; output byte cap; long-lived app do runner quản lý riêng |
| Project | Tổng 20 MiB, 200 file, text file tối đa 1 MiB cho pilot |
| HTTP preview | Port allowlist, bounded response, timeout; không proxy URL do browser gửi |

Các cap giảm abuse nhưng không chứng minh billing hard cap tuyệt đối. Admission reserve conservative model/runtime cost theo user/global ledger, giới hạn model context/output và dừng work khi không đủ quota. Tách circuit breaker cho workspace, model và grading. Google Cloud phân biệt alerts-only budget với spend cap budget cho dịch vụ được hỗ trợ. Alerts-only không tự giới hạn chi tiêu; khả năng spend cap phải kiểm tra theo service/account và không bao phủ Vercel/model vendor ngoài Google. Vì vậy vẫn cần enforcement trong ứng dụng, không coi một budget alert là hard cap toàn hệ thống.

Theo giá Vercel iad1 đọc ngày2026-10-14,1vCPU+2GB với20%activeCPU trong1giờ: CPU0.0256USD+RAM0.0424USD=0.068USD.1000giờ tương đương68USD compute tham khảo; RAM minimum billing increment1phút. Chưa gồm model/grader/storage/transfer/registry/control plane/plan hoặc credit; region và workload khác sẽ đổi chi phí. Không phải benchmark hay forecast hóa đơn. GPU không cần cho template này.

[Vercel pricing](https://vercel.com/docs/sandbox/pricing), [Google Cloud budget limitations](https://docs.cloud.google.com/billing/docs/how-to/budgets).

## Quan sát và phục hồi

Metrics tách admission, queue, sandbox start, time to first model token, tool execution, preview health, save, grading, delivery, active/idle resources và cost reservation/reconciliation. Dùng monotonic clock trong mỗi process, không trừ timestamp lệch đồng hồ để quảng cáo E2E latency.

Alerts cho orphan/UNKNOWN, lease stuck, artifact failure, cross-owner denial anomaly, grader outage, queue age và usage vượt budget policy. Owner runbook cho stop admission, readback provider, reconcile usage, restore project và rollback image. Không gửi notification ra ngoài trong task nghiên cứu này.

Firestore backup/PITR và bucket retention phải có provider readback và restore drill trên target cô lập đã được duyệt trước mở pilot; không tự overwrite database live hoặc tạo project mới. Với pilot, đề xuất RPO tối đa 1 phút cho artifact đã xác nhận lưu và RTO tối đa 30 phút cho một project: đây là mục tiêu cần đạt bằng drill, không phải SLA đã có. Product UI phải nói rõ pending save chưa nằm trong cam kết này.

## Triển khai theo gates

| Gate | Việc làm | Bằng chứng để đi tiếp |
| --- | --- | --- |
| I0 baseline | Verify project IDs/regions/IAM/billing/SDK support, source hashes, owner và budget | Readback không chứa secrets; infra diff, named budget và scope approval |
| I1 local | Contracts, state machine, outbox/idempotency, owner isolation, fake runtime | Focused unit/emulator tests; UI không giả vờ đã chạy cloud |
| I2 controlled PoC | Create/save/stop/resume, private preview, model tools và grading trên 1 template | Real provider receipts, artifact hashes, actual costs và success/failure replay |
| I3 pilot | 3 bài node 01/07/10, thêm bài transfer chưa thấy đáp án | Human calibrated rubric, learner pilot, concurrency và outage drills |
| I4 production | Release immutable images/config, quotas, backup, rollback và alerts | Provider readback, restore/rollback drill, product review và fresh implementation review |

I2 phải vượt các ca: token/owner mismatch; duplicate create; lost acknowledgement; worker crash; expired lease; stop race; session/account switch; stale edit; partial save; database consistent backup; tampered verdict; hidden suite retrieval attempt; direct preview bypass; quota exhausted; model error; provider unavailable. Chính happy path không đủ.

Capacity test ban đầu: 5 workspace + 2 grader đồng thời; 100 operations có cả retry/failure. Targets đề xuất: p95 admission ≤2 giây, warm public check ≤10 giây, cold workspace ready ≤30 giây, verified submit result ≤60 giây cho suite pilot. Time to first model token đo riêng; chưa đặt SLA trước lựa chọn model. Ghi sample size, cold/warm, region, failures và chi phí; không loại lỗi ra khỏi denominator. PoC có ít samples chỉ là exploration, không chứng minh p95 production.

## File impact và scope approval

| Paths dự kiến | Trách nhiệm |
| --- | --- |
| `infra/ai-builder/` mới | IaC đề xuất cho Cloud Run, Tasks, Scheduler, IAM, secrets references, monitoring; lựa chọn tooling/pins phải review trước |
| `functions/src/builder-workspace/` mới | Admission, project/attempt persistence, usage, outbox, result APIs |
| `apps/builder-worker/` mới | Trusted model/tools/runtime orchestration, versioned event collector |
| `apps/builder-preview/` mới | Auth proxy, binding/expiry/anti-SSRF and iframe origin policy |
| `functions/runner/builder/` mới | Learner runtime/template adapter; không sửa DSA entrypoint |
| `content/original/ai-builder/workspace-templates/` mới | Starter/solved references/private cases tách distribution |
| `packages/contracts/src/ai-builder-workspace.ts` mới | Versioned request/event/snapshot/verdict contract |
| `firestore.rules`, `storage.rules`, `firestore.indexes.json` | Collections/prefixes riêng; exact queries và deny tests |
| `firebase.json`, `functions/src/index.ts`, frontend route/layout | Wiring mới scoped; CSP/origin review khi cần preview |
| `.github/workflows/` scoped workflow mới | Staging release và production promotion với release manifest |
| Focused tests/docs | Emulator, browser, provider qualification, runbooks, task report |

Các paths mới là dự kiến. Trước triển khai phải recheck existing instructions, freeze candidate, đánh giá dependencies/CI/public contract delta và tránh WIP peer. Scope approval implementation phải nêu phase, paths, constraints. Staging resource/model spend cần budget và quyền thực thi; production deploy/promotion là bước approval riêng. Không tái sử dụng approval của production environment hoặc DSA runner để mở tính năng Builder.

Rollback đóng admission/feature flag trước, giữ read/export/reconcile cho existing jobs, thu hồi preview sessions và terminate sandbox qua provider readback. Không xóa artifact/evidence/ledger hoặc release unknown hold để rollback. Schema thay đổi additive có version; không rename/gộp legacy projectWork/DSA data.

## Planning review và completion

Cycle1 ban đầu bổ sung worker/queue/preview; provider direction hiện tại đã được cập nhật Firebase+Vercel theo user. Phát hiện cloud budget không phải hard cap, task có duplicate, HTTP timeout không đồng nghĩa dừng compute, và SQLite copy-live không bảo đảm consistent snapshot; các biện pháp tương ứng đã đưa vào plan. Private preview và SDK pinned support còn là gate PoC bắt buộc.

Cycle 2: review nguồn và exact scope; các resource, service paths, cap, SLO/RPO/RTO đều ghi đề xuất, không gắn nhãn deployed. Source/provider historical evidence được phân biệt.

Cycle 3: nguồn Google hiện có cả alerts-only và spend cap budgets theo dịch vụ được hỗ trợ; sửa câu khái quát budget không cap thành đúng loại và nêu external runtime/model vendors không thuộc Google budget. Rà lại links, source paths, stage IDs và status disclosures sau sửa. Planning review PASSED cho phạm vi tài liệu; implementation final review NOT_APPLICABLE/NOT_RUN cho future code.

Research/plan hoàn thành; code/infra/CI/deploy/provider/model/billing/restore checks NOT_RUN. Chỉ tạo/cập nhật tài liệu. Production NOT_READY. Token usage và billed cost Unavailable. Memory candidates None; không ghi memory. Kế hoạch chưa thể bảo đảm vận hành cho đến khi I2–I4 có bằng chứng thực tế.

## Cập nhật phạm vi2026-10-14

User yêu cầu loại bỏ provider cũ khỏi project và plan. Kế hoạch này chọn Vercel+Firebase, nhưng Workspace vẫn hoãn sau release DSA. Không có implementation, cloud/model spend hoặc SLA Workspace nào được duyệt qua migration DSA. Sandbox grading dùng persistent:false, deny-all, no exposed ports; Workspace preview/network policy riêng phải qua PoC. Default SDK user có sudo, nên learner shell phải chạy user không có quyền nâng cấp, không có model/provider credentials. Không coi snapshot filesystem là resume process/RAM.
