# Vercel Sandbox + Firebase: Run/Submit end-to-end

Plan ID: `FEEDCODE-VERCEL-FIREBASE-E2E-STEPS-v1`
Trạng thái: `SUPERSEDED` trong cùng lượt lập plan sau yêu cầu trực tiếp “Let put ram 4GB”. Dùng [plan 4 GB v2](feedcode-vercel-sandbox-firebase-4gb-v2.md) làm đề xuất hiện hành. Các yêu cầu cgroup 512 MiB dưới đây mô tả phương án cũ, không phải điều kiện của profile VM 4 GB mới.
Ngày kiểm tra: 2026-10-15. Production `NOT_READY`; live E2E `NOT_VERIFIED`.

## Kết quả cần đạt

Người học bấm Chạy mã hoặc Nộp bài trong Feedcode, Firebase xác thực và lưu yêu cầu, Vercel Sandbox chạy mã trong môi trường riêng, backend xác minh/chấm kết quả và trình duyệt hiển thị kết quả đúng với mã đã gửi. Run chỉ kiểm tra ví dụ; Submit chấm bộ test riêng của đúng phiên bản bài. Run thành công không tạo bằng chứng đã giải bài.

Giữ Firebase Hosting, Auth, App Check, Firestore, Storage và Functions. Dùng Vercel Sandbox làm nơi thực thi. Không cần chuyển website sang Vercel để sử dụng Sandbox. Phạm vi đầu tiên là DSA; AI Builder workspace dài hạn không nằm trong plan.

## Repository intelligence và hiện trạng đã kiểm tra

- HEAD tại thời điểm khảo sát: `04c669b6517e28c2d30a3189e286c2dedb76be65`. Worktree có nhiều thay đổi đang làm; đây là khảo sát source hiện tại, không phải chứng nhận artifact đã deploy.
- Đã chạy intelligence gate và thử refresh một lần. CodeGraph sau refresh current/healthy; CocoIndex stale/health failed. Gate `DEGRADED`. Đã dùng CodeGraph cho UI/call path, đọc source có giới hạn để xác minh backend, runner, config và báo cáo liên quan. Không tuyên bố impact analysis toàn repo.
- Node Functions 22, TypeScript, npm workspaces; `functions/package.json` đã pin `@vercel/sandbox` 3.8.0. Không cần thêm SDK hoặc nâng bản chỉ để bắt đầu.
- `functions/src/dsa-callables.ts`: có các API V1 cho capability, Run, Submit, status, cancel; runtime chưa cấu hình/không hợp lệ sẽ đóng khả năng tạo job mới.
- `functions/src/dsa-runtime.ts`: đọc manifest, qualification, registration shards và kiểm tra các hash/version. Bản source này đã có runtime wiring; nhận định lịch sử rằng chỉ có registration rỗng không còn mô tả đủ hiện trạng.
- `functions/src/dsa-runtime-workers.ts`: có worker Firestore `dispatchDsaExecutionV1` và scheduler `recoverDsaExecutionsV1`. Worker đọc credential riêng, ghép composition và giữ binding của revision gốc để recovery.
- `functions/src/execution/vercel-sdk-session.ts`: đã có CREATE/START/INPUT/STOP theo quyền một lần, explicit token, image digest, 1 vCPU, 60 giây, `persistent:false`, `deny-all`, region từ profile; không tự resume job cũ.
- Hiện Functions dùng `us-central1`; runtime loader chỉ nhận profile `sin1`. Đây là cặp region cần đo, chưa có bằng chứng là lựa chọn nhanh nhất.
- `scripts/release/runtime.mjs` đã phân biệt contract dispatch/recovery/common Functions. Lỗi packaging runtime từng được ghi trong plan cũ đã có sửa ở source; cần kiểm tra candidate/CI/readback mới, không mặc định lỗi cũ vẫn còn hay deployment đã hoàn tất.
- Credential loader đã có: worker dùng ADC đọc một Secret Manager version cụ thể; browser và learner callable không nhận token. Metadata mô tả quyền exact-project, không phải quyền chỉ riêng Sandbox.

### Blocker phải giải trước khi bật chấm thật

`functions/runner/memory-group.py` yêu cầu cgroup v2 có memory controller đã bật cho child, đặt tổng RAM learner 536870912 byte, swap 0 và xác minh OOM từ kernel. Vercel cấp RAM theo vCPU; SDK công bố 2048 MB/vCPU, không đồng nghĩa hard limit 512 MiB cho bài làm. [SDK reference](https://vercel.com/docs/sandbox/sdk-reference).

Báo cáo lưu trong repo `docs/evidence/vercel-firebase-dsa-release-v1/cgroup-preflight-readonly-actual-root-review.json` ghi nhận memory chưa bật cho child và có PID khác trong parent (`DIRECT_PID_SINGLETON` bị từ chối). Đây là bằng chứng của lần thử đã lưu, không phải một kiểm tra provider mới trong lượt lập plan này. Source hiện tại vẫn đòi contract trên.

Vì vậy, chỉ nhập token hoặc deploy Functions chưa đủ để mở Run/Submit an toàn. Không tự nới RAM, di chuyển tiến trình không thuộc job, hoặc coi exit 137 là bằng chứng vượt RAM. Không lặp lại probe có phí cùng topology khi chưa có thông tin mới.

## Trình tự thực hiện

### Bước 1 — Chốt candidate và phạm vi canary

1. Đối chiếu plan release hiện có và chọn một source candidate bất biến; lưu commit, lockfile, SDK/image/harness hashes và danh sách file.
2. Kiểm kê trạng thái hiện tại của Firebase project, Vercel team/project, quota/billing và region bằng metadata; không tạo tài nguyên trùng nếu đã có.
3. Lập manifest chính xác cho các tuple bài/phiên bản/ngôn ngữ/interface. Khởi đầu một bài JSON đơn giản với Python và JavaScript để kiểm tra đường đi, sau đó mở rộng Java, TypeScript và native JS/TS theo qualification riêng.
4. Tách canary khỏi người dùng thật bằng admission/allowlist có kiểm thử. Source đang ghim production target; nếu dùng Firebase/Vercel project staging khác phải đưa thay đổi binding vào scope, không giả định đổi một env là đủ.

Đầu ra: candidate manifest + acceptance matrix + danh sách cấu hình thiếu. Chưa có qualification thì capability vẫn đóng. Một vài tuple đạt không đồng nghĩa toàn bộ catalog đạt.

### Bước 2 — Xác minh cách thực thi đáp ứng giới hạn tài nguyên

1. Tìm cấu hình/API/runtime được hỗ trợ để cấp một learner cgroup riêng đã bật memory controller, trong khi supervisor và dịch vụ điều khiển nằm ngoài nhóm learner.
2. Nếu dùng container bên trong VM, trước hết phải chứng minh runtime đó có cgroup parent dùng được. Docker chạy được không tự chứng minh 512 MiB/OOM đúng.
3. Khi có cấu hình cụ thể, lập delta chính xác cho image/bootstrap; kiểm tra image sạch, quyền sở hữu, setup/readback/cleanup trước khi chạy code người học.
4. Qualification bắt buộc: tổng RAM của nhiều child, hết RAM có receipt đúng, supervisor còn sống, SIGKILL không do OOM, vòng lặp vô hạn, fork flood, output/disk flood, truy cập metadata/loopback/dịch vụ nội bộ, giả mạo kết quả và thoát tiến trình con.

Đầu ra: evidence gắn đúng image/profile/SDK/source. Nếu không có cơ chế phù hợp: `BLOCKED_RESOURCE_CONTRACT`. Các bước local có thể tiếp tục; live DSA và mở capability phải chờ. Đổi sang giới hạn toàn VM là thay đổi semantics sản phẩm, cần plan khác; không phải cách sửa tương đương.

### Bước 3 — Chuẩn bị Vercel project và quyền gọi từ Firebase

1. Dùng project/team đã được xác minh; kiểm tra plan thương mại, quota, spend control và phần chi phí còn treo từ các lần thử cũ trước đợt qualification mới.
2. Backend Firebase chạy ngoài Vercel nên dùng access token truyền tường minh cùng team/project ID. Không dùng development OIDC token 12 giờ làm credential production. [Vercel authentication](https://vercel.com/docs/sandbox/concepts/authentication).
3. Reuse cơ chế `dsa-runtime-credential.ts`: token nằm trong Secret Manager; chỉ service account worker có quyền truy cập secret tương ứng; metadata ghim secret version, scope, hash và hạn sử dụng. Không đưa token vào frontend, input hoặc env của sandbox.
4. CI nhận cấu hình đã duyệt từ GitHub Environment, kiểm tra thiếu/sai thì chặn. GitHub Variables không tự cấu hình Firebase Functions; package/deploy phải chuyển các revision cần thiết và xác minh readback.
5. Kiểm tra expiry/rotation và trường hợp token hết hạn bằng fixture trước; readback metadata không thay thế bài thử quyền gọi provider có kiểm soát.

Đầu ra: target và credential revision hợp lệ, quyền tối thiểu được xác minh. Không yêu cầu người dùng dán secret vào chat.

### Bước 4 — Chuẩn bị image nhỏ, cố định, sẵn toolchain

1. Build image từ nguồn hiện có, pin compiler/runtime/wrapper/supervisor và image digest. Cài dependency lúc build, không cài lại mỗi lần Run/Submit.
2. Giữ profile JSON và native riêng khi tooling khác biệt; native có browser/observer phải qualification độc lập.
3. Mỗi job dùng một sandbox mới, `persistent:false`, không mở port, `deny-all`, timeout hữu hạn. Khởi chạy supervisor bằng command cố định của adapter; Vercel không tự chạy Docker ENTRYPOINT.
4. Chỉ truyền source và input cần thiết sau các fence đã lưu. Expected outputs và quyết định verdict nằm ngoài vùng code người học đọc/sửa được; không đóng hidden bank vào image mà learner truy cập được.
5. Đo thời gian tạo từ image chuẩn. Snapshot sạch là phương án tối ưu về sau nếu cần: phải bổ sung binding snapshot/region và qualification vào adapter hiện tại. Không snapshot sandbox đã chạy bài người học hay reuse VM giữa hai người.

Snapshot có thể bỏ qua bước cài dependency, nhưng không là cam kết startup latency hoặc giải pháp cho blocker RAM. [Snapshots](https://vercel.com/docs/sandbox/concepts/snapshots). Egress `deny-all` không tự chứng minh cách ly dịch vụ nội bộ trong VM. [Firewall](https://vercel.com/docs/sandbox/concepts/firewall).

Đầu ra: immutable image + provenance + resource qualification + manifest của đúng toolchain.

### Bước 5 — Nối runtime với Firebase Functions

1. Dùng API V1 hiện có: `getDsaExecutionCapabilitiesV1`, `createDsaRunV1`, `createDsaSubmissionV1`, `getDsaExecutionJobV1`, `cancelDsaExecutionV1`. Không bật API legacy để đi vòng qualification.
2. Auth/App Check, owner, size/language/version, quota và request identity được kiểm tra ở server. Admission tạo payload riêng và hàng chờ bằng transaction theo contract hiện có.
3. Giữ Firestore queue hiện tại: `executionDispatchQueue/{dispatchId}` kích hoạt `dispatchDsaExecutionV1`. Chưa thêm Cloud Tasks vào bản đầu vì đã có queue/worker; chỉ cân nhắc nếu measurement chứng minh cần backpressure/scheduling khác.
4. Worker resolve manifest/registration/profile, giữ revision ban đầu, lấy credential server-side, gọi composition để CREATE, START, INPUT, đọc result, chấm, finalize và cleanup.
5. Đưa manifest, qualifications, registration shards và private fixture banks đúng hash vào các collection runtime qua publisher đã kiểm tra. Schema đủ không phải qualification: tuyệt đối không tạo trạng thái QUALIFIED giả để mở nút.
6. Package và cấu hình `DSA_VERCEL_RUNTIME_REVISION`, `DSA_VERCEL_CREDENTIAL_REVISION` bằng quy trình release; xác minh identity/scaling của dispatch và recovery riêng.
7. Kiểm thử duplicate event, worker crash ở từng fence, queue expired, config hết hạn, lỗi ghi result và mất ACK. Firestore có thể phát một event nhiều lần, nên side effect provider phải được chặn bằng durable state. [Firestore triggers](https://firebase.google.com/docs/functions/firestore-events).
8. Recovery chỉ đọc đúng attempt/session đã biết; trạng thái không rõ giữ UNKNOWN và không tự tạo sandbox/chạy lại. Theo dõi cả job PREPARED chưa dispatch, job đã chạy chưa có verdict và cleanup chưa xác nhận; không để queue tuổi cao mất dấu.

Đầu ra: callable tạo đúng một logical job; duplicate delivery không tạo thêm execution; không mất binding khi deploy revision mới; result và cleanup có bằng chứng riêng.

### Bước 6 — Nối UI và bảo đảm ý nghĩa Run/Submit

1. Xác minh client published workspace gọi đúng API V1, gửi requestId ổn định và snapshot source/version đã chọn; không cho preview chưa publish chạy bằng quyền production.
2. Capability lấy từ backend. Chỉ hiện khả năng thực thi ở tuple đã qualified; không suy ra từ việc có token hay function tồn tại.
3. Run dùng public example; Submit dùng private suite. Backend quyết định verdict; browser không gửi verdict tự khai hoặc tự nâng tiến độ học từ Run.
4. Đọc status qua API owner-checked hiện có. Nếu bổ sung polling tự động để giảm độ trễ hiển thị: bounded, backoff, dừng khi terminal/logout/unmount, chỉ đọc job cũ, không tạo lại request. Đây là thay đổi cần đo và review trong-context.
5. Kiểm thử double click, reload, đổi account, đổi bài/ngôn ngữ khi job đang chạy, hết phiên, mất mạng và recovery. Giữ mã đang soạn; chỉ đánh dấu kết quả thuộc source đã gửi.
6. Khi sửa UI/string/ý nghĩa thời gian: thực hiện Product Language Gate, review tiếng Việt/Anh, accessibility và tất cả trạng thái thực tế theo policy repo.

Đầu ra: browser thật thể hiện kết quả khớp đúng owner/request/source, Run và Submit không bị đánh đồng.

### Bước 7 — Đo tốc độ trước, tối ưu đúng chỗ

Mục tiêu đề xuất cho benchmark nhỏ (reference program chạy trong khoảng 1 giây, không phải mọi bài trong catalog), chưa phải cam kết đã đạt:

| Chỉ số | Mục tiêu p95 ban đầu | Cách đo |
| --- | --- | --- |
| Nhận và lưu yêu cầu | ≤ 500 ms với Function warm | Browser gửi đến khi nhận job acknowledgement |
| Run end-to-end | ≤ 5 giây warm; ≤ 8 giây cold | Bấm Run đến khi UI render kết quả cuối |
| Submit end-to-end | ≤ 10 giây warm; ≤ 15 giây cold | Bấm Submit đến khi UI render verdict đã persist |
| Hiển thị sau khi backend có result | ≤ 1 giây | Đo riêng độ trễ status delivery; không dùng nó thay toàn E2E |

Cold/warm ở đây phải phân loại theo Function/image-cache có bằng chứng; sandbox vẫn mới cho từng job. Với bài dài hơn, báo riêng độ dài suite và execution budget thay vì dùng cùng ngưỡng cho mọi bài.

1. Reuse `execution/performance.ts`: admission, queue, claim, dispatch, providerCreate, providerStart, compile, execution, grade, persist, delivery, cleanup. Ghi ms và giây; không coi `childWallMs` là thời gian thuật toán thuần.
2. Đo E2E bằng clock monotonic trong cùng browser session. Worker đo phase của mình; không cộng các percentile riêng hoặc trừ timestamp từ host khác để suy ra E2E.
3. Báo sample count, lỗi/timeout, p50/p95/p99, throughput, queue age, peak concurrency và chi phí/job theo ngôn ngữ/profile. Không bỏ mẫu lỗi để làm đẹp số.
4. Smoke ít mẫu trước; benchmark tối thiểu 100 mẫu cho từng nhóm so sánh trong budget đã duyệt. p99 với 100 mẫu chỉ là quan sát thô; muốn kết luận tail ổn định cần nhiều mẫu hơn. Không chạy load vượt admission hiện có.
5. Ưu tiên: bỏ setup mỗi job; giảm kích thước image; cache cấu hình bất biến trong TTL an toàn; giảm RPC/polling thừa; compile một lần nếu semantics cho phép. Không cache verdict bằng source hash thiếu version/suite/profile.
6. Đo cặp `us-central1`/`sin1` trước. Nếu network là bottleneck, lập delta so sánh region gần nhau, bao gồm Firestore/data location, client endpoint, identity/qualification và rollback. Không tự đổi region hoặc snapshot ngoài region. [Sandbox regions](https://vercel.com/docs/sandbox/concepts/regions).
7. Chỉ tăng `minInstances`, concurrency, vCPU hoặc thêm pool sau measurement và scope approval: chúng ảnh hưởng cost, isolation/fairness và contract release. V1 giữ một sandbox/job, admission đồng thời theo manifest và giới hạn hiện tại.

Đầu ra: báo cáo benchmark lặp lại được trên exact candidate/provider. Các số 84 ms provider command hoặc 1.55 ms probe trong báo cáo cũ không phải Run/Submit latency.

### Bước 8 — Kiểm chứng theo bốn lớp

| Lớp | Kiểm tra | Được phép kết luận |
| --- | --- | --- |
| Unit/static | Schemas, identity, runtime manifest, SDK pin, credential expiry, fences, grading và failure mapping | Logic local trong phạm vi đã chạy |
| Firebase emulator | Auth/Rules, transaction/quota/idempotency, queue/finalization, status/cancel/recovery | Firebase integration với provider fixture |
| Provider qualification | Image thật; resource/network/filesystem/output isolation, AC/WA/CE/RE/TLE/MLE, cleanup và uncertain mutations | Chỉ exact profile/tuple đã có evidence |
| Deployed browser E2E | Auth/App Check thật, đúng Hosting revision, Firebase worker thật, Vercel receipt thật, persisted result và UI | Live E2E trên target/candidate đã xác minh |

Các lệnh focused đã xác minh tồn tại về tool/file, dành cho bước implementation, chưa chạy trong lượt plan:

```sh
npm run typecheck
npx vitest run tests/unit/dsa-runtime.test.ts tests/unit/dsa-runtime-credential.test.ts tests/unit/dsa-vercel-sdk-session.test.ts tests/unit/dsa-execution-api.test.ts tests/unit/dsa-performance.test.ts
npx vitest run --config tests/integration/dsa-execution-api.config.ts
npx vitest run --config tests/integration/dsa-execution-coordinator.config.ts
npx vitest run --config tests/integration/dsa-execution-finalization.config.ts
npx playwright test tests/e2e/dsa-execution-panel.spec.ts
```

Trước integration/browser tests: cấp riêng emulator/browser lane, khởi động fixture đúng cấu hình test, xác minh project/port để không chạm phiên khác. Các lệnh trên không tự là provider qualification hay production test. Bổ sung suite runner Python/native/Rules/release tương ứng actual diff; sửa nguồn rồi regenerate artifact, không chỉnh generated JSON trực tiếp.

### Bước 9 — Canary, rollout và rollback

1. Chỉ package candidate có newest review và các gate bắt buộc đạt. Deploy backend với admission đóng; verify actual exports, IAM, secret version reference, region/scaling, SDK/image/runtime revision và Hosting revision.
2. Mở allowlist và exact tuple set đã qualified với concurrency thấp theo runtime manifest; giữ global cap/cost reserve đã duyệt. Không chuyển boolean để mở toàn bộ catalog.
3. Chạy browser thật qua cả Run và Submit, success/failure/reload/duplicate, xác minh provider session, persisted result và cleanup theo đúng request.
4. Theo dõi ít nhất một cửa sổ canary có cold/warm và lỗi thực tế; thời lượng tối thiểu đề xuất 60 phút, chưa thay thế sample size. Giám sát queue age, infra errors, UNKNOWN, result integrity, orphan, admission capacity, chi phí held/spent và thời hạn credential/qualification.
5. Khi sai owner/verdict, duplicate execution, vi phạm isolation hay vượt budget: đóng admission ngay; giữ status/recovery/history và cleanup. Không tạo lại job không rõ trạng thái. Rollback web/config về revision tương thích; job cũ tiếp tục dùng binding gốc, không reset ledger.
6. Tách STOP xác nhận, capacity được giải phóng và chi phí đã đối soát. STOP không tự là billing settlement. Theo dõi giá/quota tại thời điểm chạy, gồm VM CPU, RAM, snapshot nếu dùng, transfer, Functions và Firestore. [Vercel pricing](https://vercel.com/docs/sandbox/pricing).

Đầu ra: live acceptance ledger cho từng tuple; chỉ tuyên bố full DSA khi toàn bộ manifest yêu cầu đạt. Nếu chỉ deploy Functions thì ghi bootstrap/backend deployed, DSA vẫn đóng.

## Phạm vi file và trách nhiệm khi implementation

| Nhóm | File/module chính | Việc cần xác minh hoặc sửa trong scope |
| --- | --- | --- |
| Runner | `functions/runner/memory-group.py`, `supervisor.py`, `native/` và nguồn build image | Contract tài nguyên được hỗ trợ, giữ observer/learner riêng, qualification |
| Adapter | `functions/src/execution/vercel-sdk-session.ts`, `vercel-transport.ts`, `vercel-identity.ts`, `vercel-composition.ts` | Exact profile/receipt, không duplicate mutation; snapshot/region chỉ khi có delta |
| Firebase runtime | `functions/src/dsa-runtime.ts`, `dsa-runtime-credential.ts`, `dsa-runtime-workers.ts`, `dsa-callables.ts` | Binding manifest/secret/qualification, queue dispatch/recovery và expiry |
| Execution domain | `functions/src/execution/api.ts`, `coordinator.ts`, `run-submit-worker.ts`, `recovery.ts`, `performance.ts` | Idempotency, owner/version, trusted finalization, đo phase |
| UI | `apps/web/src/features/workspace/DsaExecutionPanel.tsx`, `dsa-execution-session.ts` và published workspace/client port | Run/Submit đúng semantics, status delivery, recovery, timing |
| Release | `scripts/production-config.mjs`, `scripts/release/runtime.mjs` và publisher/package/provider checks hiện có | Exact candidate/runtime identity, rollout safe-off, readback và rollback |
| Validation | `tests/unit/dsa-*`, `tests/integration/dsa-execution-*`, `tests/qualification/`, `tests/e2e/dsa-execution-panel.spec.ts` | Kiểm thử theo actual diff và acceptance matrix |

Không có yêu cầu migration dữ liệu lịch sử ở bản tối thiểu. Runtime metadata mới phải version/hash-bound, server-only, có rollback; thay Rules/IAM/region/queue topology chỉ khi impact plan chỉ ra nhu cầu thật. Risk cao nhất là chạy code không tin cậy, trusted grading, chi phí và tính nhất quán khi retry/crash. Không giảm các kiểm soát này để đạt latency target.

## Review và trạng thái bàn giao plan

- Đã đối chiếu scope, source, failure/recovery, credential boundary, performance, rollout và nguồn chính thức. Chỉ tạo tài liệu này; không triển khai runtime, tạo VM, đọc secret, gửi yêu cầu hỗ trợ hay deploy.
- Review plan vòng 1 phát hiện hai điểm cần sửa trong cách tiếp cận: không xem registration rỗng là toàn bộ hiện trạng vì đã có runtime loader; không xem lỗi packaging cũ là blocker hiện hành vì source đã có contract theo worker. Bản này đã phản ánh cả hai và giữ yêu cầu verify candidate/live riêng.
- Review plan vòng 2: trình tự và impact có đủ điểm dừng; blocker resource còn nguyên, không đề xuất workaround hạ chuẩn; source/docs được gắn rõ phạm vi. Đây là rà soát tài liệu, không phải `final-implementation-review` cho code hay PASS production.
- Implementation, test execution, provider qualification và live E2E: `NOT_RUN` trong lượt này. Production: `NOT_READY`.
- Sau implementation phải chạy các quality gate áp dụng và `final-implementation-review`, lặp sửa/verify/review tới khi có bằng chứng hiện hành; báo cáo đầy đủ từng vòng theo policy repo.
- User đang yêu cầu plan. Tài liệu này không tự cấp thêm quyền thực thi, chi phí hoặc deployment; lúc thực hiện phải map từng bước vào approval hiện có và chỉ xin delta khi thực sự ngoài scope.
- Token usage / actual billed cost: Unavailable. Memory candidates: None.
