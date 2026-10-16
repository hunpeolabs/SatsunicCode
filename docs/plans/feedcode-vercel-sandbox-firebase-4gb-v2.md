# Run/Submit thực tế với Vercel Sandbox 4 GB và Firebase

Plan ID: `FEEDCODE-VERCEL-FIREBASE-4GB-v2`. Ngày: 2026-10-15.
Trạng thái: `RESEARCH_AND_PLAN_COMPLETE`, implementation `NOT_RUN`, provider E2E `NOT_VERIFIED`, production `NOT_READY`.

## Quyết định đề xuất

Theo yêu cầu trực tiếp “Let put ram 4GB”, chọn **một Vercel VM 2 vCPU / 4 GB cho mỗi job**, Firebase giữ xác thực, điều phối, expected outputs, chấm kết quả và lịch sử. Đi theo resource profile mới sử dụng bộ nhớ cả VM; không tiếp tục tìm cách bật cgroup 512 MiB ở parent có tiến trình không thuộc job.

Đây là thay đổi cách định nghĩa tài nguyên, không chỉ thay một số: **4 GB là RAM cấp cho cả sandbox, gồm OS, dịch vụ Vercel và supervisor; không cam kết learner có riêng đủ 4 GB**. Nhánh mới không phát verdict MEMORY_LIMIT khi không có bằng chứng nguyên nhân. Mất supervisor/VM được xử lý như lần chạy không hoàn tất, không ghi sai bài hoặc cộng tiến độ. User đã chọn dung lượng; các thay đổi semantics, schema và qualification được trình bày cụ thể ở đây để review trước protected edits.

Mốc đầu tiên phải là một bài JSON Run và Submit thật từ trình duyệt qua Firebase tới Vercel rồi trả kết quả. Chứng minh mốc đó trước khi mở rộng catalog; hoàn thành toàn bộ catalog vẫn là bước sau, không bị thay bằng một demo.

## Những gì research xác nhận

| Câu hỏi | Bằng chứng | Hệ quả triển khai |
| --- | --- | --- |
| Cấp 4 GB thế nào? | SDK tài liệu hóa 2048 MB/vCPU | Dùng `resources:{vcpus:2}`, kiểm tra receipt 4096 MB; không thêm option `memory` không tồn tại. [SDK](https://vercel.com/docs/sandbox/sdk-reference) |
| Firebase có gọi được trực tiếp? | SDK hỗ trợ access token với team/project cho môi trường ngoài Vercel | Dùng credential worker hiện có; không thêm Vercel Function trung gian hoặc chuyển Hosting. [Authentication](https://vercel.com/docs/sandbox/concepts/authentication) |
| Vì sao tăng RAM vẫn có thể fail? | `child_limits()` và `run_child()` gọi `learner_memory_group()` trước khi chạy; profile/recipe còn ghim 512 MiB | Phải version resource contract và runner, không chỉ đổi vCPU. |
| Có phải viết mới bộ chấm? | `json-grader.ts` và verifier/composition hiện đã so sánh expected ở backend | Tái sử dụng. Vấn đề là resource contract, qualification và wiring, không thiếu kiến trúc chấm hoàn toàn. |
| Custom image có chạy ngay được không? | VCR cần `linux/amd64` và trạng thái Ready; không chạy ENTRYPOINT/CMD | Build/pin image, đợi Ready, gọi fixed supervisor command. [Images](https://vercel.com/docs/sandbox/concepts/images) |
| Có thể bỏ networking không? | `deny-all` chặn outbound kể cả DNS | Giữ deny-all/no ports/no secrets. Vẫn phải test quyền thấp và đường truy cập dịch vụ trong VM. [Firewall](https://vercel.com/docs/sandbox/concepts/firewall) |
| Một event có chạy worker hai lần không? | Firestore giao event at least once, không bảo đảm thứ tự | Giữ durable fences, request identity và recovery; `retry:false` không tạo exactly-once. [Firebase](https://firebase.google.com/docs/functions/firestore-events) |
| Có nên pool VM đã dùng để nhanh? | VM chứa trạng thái từ job trước; persistence có thể lưu filesystem | V1 dùng VM mới mỗi job và toolchain dựng sẵn. Snapshot chỉ từ image sạch, nếu cần sau benchmark. [Snapshots](https://vercel.com/docs/sandbox/concepts/snapshots) |
| Run vài giây có chi phí RAM vài giây không? | RAM có billing minimum một phút | Tính lại cost reserve cho 4 GB trước smoke/load; không dùng dự toán 2 GB hoặc tính thẳng 3 giây. [Pricing](https://vercel.com/docs/sandbox/pricing) |

Không tìm thấy trong các API/docs đã đọc một receipt OOM riêng đủ dùng để quy kết learner khi cả VM mất. Đây là giới hạn bằng chứng, không kết luận provider không bao giờ hỗ trợ. Plan mới không phụ thuộc khả năng đó để trả đúng AC/WA cho execution hoàn tất.

## So sánh cách tiếp cận

| Phương án | Đánh giá |
| --- | --- |
| Tăng VM lên 4 GB, vẫn yêu cầu learner cgroup | Chưa giải quyết root cause; không chọn. |
| Thêm Docker bên trong Vercel để đặt memory limit | Vẫn phụ thuộc cgroup/controller, thêm daemon/image/cleanup; chưa có lý do chọn cho mốc đầu. |
| Dùng RLIMIT_AS hoặc heap flag làm “hard 4 GB tổng” | Không đúng semantics tổng RAM descendants; không chọn làm bảo đảm tài nguyên. |
| Chuyển sang WebAssembly/fuel | Có giá trị cho một tập ngôn ngữ, nhưng khác runtime Java/Python/browser hiện có; scope lớn, không phải đường ngắn nhất. |
| **VM 4 GB dùng một lần + learner quyền thấp + chấm bên ngoài** | **Đề xuất.** Bỏ phụ thuộc delegation 512 MiB bằng contract mới có giới hạn rõ; giữ bảo vệ integrity và tenant isolation. |

Không cần chuyển grader sang máy khác vì Firebase đã giữ phần đó. Giữ trusted supervisor root để chạy compiler/learner quyền thấp, đóng gói output và theo dõi timeout. Không chạy learner bằng tài khoản mặc định có sudo của image. Không bỏ privilege drop, no_new_privs, giới hạn output/file/PID, input/result binding hay cleanup.

## Profile v2 cụ thể

Các trường dưới đây là **đề xuất nội bộ**, chưa phải schema đã implement:

```json
{
  "format": "vercel-runner-profile-v2",
  "resourceModel": "whole-vm-v1",
  "vcpus": 2,
  "providerMemoryMb": 4096,
  "learnerDedicatedMemoryBytes": null,
  "memoryVerdictAvailable": false,
  "sessionTimeoutMs": 60000,
  "persistent": false,
  "networkPolicy": "deny-all",
  "ports": [],
  "mounts": []
}
```

Đây là phần options gửi cho SDK, sau khi target/credential/profile/image được backend xác minh:

```ts
const options = {
  teamId, projectId, token,
  image: qualifiedImageDigestReference,
  name: uniqueAttemptName,
  region: qualifiedRegion,
  resources: { vcpus: 2 },
  timeout: 60_000,
  persistent: false,
  networkPolicy: "deny-all" as const,
  ports: [],
};
```

Không chạy snippet này để đi vòng controller/budget/fences. CREATE vẫn qua adapter hiện có; START vẫn là supervisor cố định, không đưa source người dùng vào shell command. Timeout 60 giây là lifetime VM, không phải thời gian cho mỗi testcase. Giữ policy per-case và tổng suite hiện có khi không có thay đổi riêng.

### Verdict và recovery

| Tình huống | Xử lý profile mới |
| --- | --- |
| Đủ output đúng binding và đúng expected | Firebase ghi ACCEPTED. Run không tạo solved evidence. |
| Output hợp lệ, sai expected | WRONG_ANSWER theo grader hiện có. |
| Compiler lỗi có bằng chứng phase đáng tin | COMPILE_ERROR. |
| Runtime exception xác định được | RUNTIME_ERROR. |
| Supervisor xác nhận testcase vượt deadline | TIME_LIMIT, giữ nghĩa deadline hiện có. |
| Exit 137/SIGKILL không biết nguyên nhân | Không suy ra MEMORY_LIMIT hoặc tự gán lỗi bài làm. |
| VM/supervisor biến mất, mất ACK hoặc chưa có result đủ | UNKNOWN trong lúc đối soát; khi có proof session dừng và không có kết quả hoàn chỉnh thì FAILED_INFRA, không verdict. |
| Backend observer quá hạn nhưng chưa biết VM đã dừng | Không lấy observer timeout làm TIME_LIMIT của thuật toán; dùng recovery và hard VM lifetime. |

Source `vercel-provider.ts`/`vercel-composition.ts` đã có đường chuyển cleanup proof của session dừng thành failure hạ tầng; cần regression với v2, không phải phát minh mọi state lại từ đầu. Financial hold, cleanup ACK và user-facing terminal state phải giữ riêng. Không giải phóng tiền chỉ vì VM đã STOP hoặc scheduler đã quá giờ.

## Step by step với đầu ra kiểm tra được

### 1. Version resource contract, trước mọi paid execution

- Chốt candidate sạch theo allowlist từ worktree đang có WIP; ghi hash source/lock/SDK. Không lấy artifact đang thay đổi làm candidate.
- Thêm profile v2 rõ semantics whole VM; giữ đọc v1 cho recovery job cũ. Policy/hash/evidence cũ không được tự nâng thành qualified v2.
- Sửa CREATE và readback/hydration theo profile: v2 phải đúng 2 vCPU/4096 MB; reject 1/2048 hoặc sai region/image/session. Giữ exact target và mutation fences.
- Runner chọn resource model từ manifest root-owned đã pin. V2 không gọi cgroup setup/OOM watcher của v1; không dùng try/catch để silently bypass khi cgroup fail. Các bảo vệ khác vẫn chạy.
- Đổi classification SIGKILL/ambiguous resource loss cho v2 như bảng trên; không làm đổi kết quả v1.
- Update generator/preflight/qualification/cost model để hiểu v2. Regenerate source-derived artifacts, không sửa file generated bằng tay.

Đầu ra: focused tests chứng minh v1 không đổi, v2 không đụng cgroup, không có đường tự khai qualification; image recipe và resource identity nhất quán.

### 2. Tạo image chạy sẵn, kiểm tra ngoài production trước

- Reuse recipe/runtime pins hiện có; build JSON image linux/amd64, Python/Node/Java/wrappers sẵn, không apt/npm trong job. Giữ compiler dưới quyền thấp và root assets không writable.
- Test bằng fixture của nhóm trong môi trường Linux cô lập phù hợp. Không chạy arbitrary learner code trên máy cá nhân/Firebase.
- Publish exact digest, kiểm tra VCR Ready rồi mới tính lần CREATE. `image_not_ready` không phải lý do lặp tạo VM mù.
- Native browser profile giữ thành lane riêng, không kéo Chromium vào JSON image để làm tăng startup footprint.

Đầu ra: image digest + runtime versions + root/learner permission evidence. Đây chưa phải live provider qualification.

### 3. Một provider smoke 4 GB có mục đích rõ

- Xác minh credential reference/scope/expiry, cost bound mới, budget/headroom và số session đang mở. Không đọc/ghi token qua chat.
- Một attempt tạo VM mới 2 vCPU, đọc receipt 4096 MB, chạy fixed owned program với input và output đã biết, lấy output, STOP và xác minh stopped.
- Đo create/start/input/run/readback/cleanup riêng bằng ms. Không dùng chương trình hello làm chứng nhận grading hay security.
- Nếu fail: giữ đúng error category và phase, chỉ sửa nguyên nhân xác định rồi chạy attempt mới có identity/budget mới. Không tái sử dụng approval/attempt đã consumed hoặc auto-retry CREATE khi kết quả chưa rõ.

Đầu ra: một biên bản chứng minh **provider có thể chạy command với allocation yêu cầu**. Không chờ giải cgroup cũ, không mở public capability từ smoke này.

### 4. Qualification một bài JSON qua runner thật

- Dùng một bài với public examples, private test inputs và expected giữ ở Firebase. Python + JavaScript trước, sau đó Java/TypeScript.
- Chạy ít nhất: correct solution, wrong output, syntax error, runtime error, infinite loop, output flood, nhiều child, memory pressure, cố ghi file result/root, đọc private data/env, gọi network và để lại daemon.
- Memory pressure có thể làm mất VM; pass về tính trung thực là không cấp AC/WA/MLE giả, deadline/cleanup/recovery có bằng chứng và không ảnh hưởng job khác. Không đòi một MLE receipt mà profile tuyên bố không hỗ trợ.
- Kiểm tra fake phase/result/hash, stale artifact của job trước và SIGKILL do learner tự tạo đều không được dùng làm bằng chứng trusted failure/acceptance.
- Khi image bị đổi phải chạy lại qualification bị ảnh hưởng. Chỉ đăng ký tuple đã đạt vào runtime manifest v2.

Đầu ra: profile/tuple qualified đúng phạm vi; chưa đại diện toàn bộ catalog.

### 5. Nối Firebase bằng đường đã có

- Giữ `createDsaRunV1` và `createDsaSubmissionV1`: Auth/App Check, owner, version/source hash, quota và requestId trước admission.
- Giữ Firestore transaction và `executionDispatchQueue/{dispatchId}`; `dispatchDsaExecutionV1` dùng composition v2. Chưa thêm queue service hoặc HTTP hop mới.
- Runtime manifest ghim image/profile/qualification/registration/bank. `DSA_VERCEL_RUNTIME_REVISION` và `DSA_VERCEL_CREDENTIAL_REVISION` đi qua release config và readback.
- Worker service account riêng đọc Secret Manager version đã ghim; frontend/learner callable/VM không nhận credential.
- Thử duplicate delivery, crash sau CREATE/START/INPUT, result persist failure, expired configuration và deployment revision đổi. Không tạo lại execution trong recovery.
- Giữ admission/capacity thấp hiện có. Profile 2 vCPU không được vô tình nhân đôi số slot hoặc bỏ quota.

Đầu ra: hai backend request Run/Submit có result thật và receipt/session/image binding, được lưu đúng owner. Emulator mock không đáp ứng đầu ra này.

### 6. Mốc sản phẩm đầu tiên: browser Run/Submit thật

- Xác minh actual Hosting URL/revision và backend revision. Canary chỉ cho test account và exact qualified tuple; không mở toàn catalog.
- Từ editor: bấm Run thấy example pass; Submit correct thấy ACCEPTED; thay một lỗi logic thấy WRONG_ANSWER; reload đọc lại cùng request không sinh execution mới.
- Giữ bản source đang soạn nếu người dùng sửa sau khi gửi; result thuộc snapshot đã gửi. Đổi account không thấy job của người trước.
- Nếu cần tự động cập nhật result, thêm bounded read-only polling qua status API hiện có. Dừng khi terminal/unmount/logout, backoff và không retry create; review UI tiếng Việt/Anh trong ngữ cảnh.
- Browser timing đo từ bấm đến khi render verdict đã persist. Mất VM phải hiện lần chạy không hoàn tất, không hiện lỗi bộ nhớ khẳng định sai nguyên nhân.

Đầu ra: browser evidence + request/result binding + Firebase record + provider receipt + cleanup readback cho một luồng hoàn chỉnh. Đây là tiêu chí “đã làm được”, thay vì số lượng plan/probe.

### 7. Tối ưu sau khi luồng đầu tiên chạy được

- Baseline hiện tại là Functions `us-central1`, Sandbox `sin1`. Đo độ trễ RPC và image start trước khi di chuyển vùng. Data location Firestore chưa được xác minh live ở lượt này.
- Đo p50/p95/p99, lỗi và queue age theo language, Function cold/warm và provider startup. Sandbox luôn mới; “warm” không có nghĩa tái sử dụng bài người khác.
- Mục tiêu tham khảo cho bài nhỏ có execution khoảng 1 giây: Run p95 ≤5 giây, Submit p95 ≤10 giây ở nhóm warm. Đây là target kỹ thuật để benchmark, chưa phải số đo hoặc SLO toàn catalog.
- Ưu tiên image nhỏ/sẵn toolchain, ít RPC, compile một lần rồi xử lý suite trong cùng job, status delivery hợp lý. Không tạo một VM cho mỗi testcase, không bỏ test để đạt latency.
- Nếu round-trip xuyên vùng chiếm lớn: so sánh region gần Functions hoặc chuyển execution Functions tới gần `sin1`, có phân tích Firestore/client/config và migration trước. Nếu cold Function chiếm lớn: đánh giá `minInstances:1` riêng worker/callable cần thiết, tính chi phí rồi cập nhật release contract.
- Chỉ cân nhắc snapshot sạch hoặc pool **VM chưa từng nhận source** sau baseline. Pool đòi claim/expiry/budget riêng nên không đưa vào đường đầu tiên.
- Cost model phải dùng 4 GB, minimum billing, regional CPU/transfer, snapshot nếu có, Functions/Firestore; giữ existing liability và đối soát. Không chạy benchmark lớn trước khi cost bound mới được xác minh.

Đầu ra: một thay đổi tối ưu có số đo trước/sau trên cùng workloads, không suy diễn từ thời gian unit test hoặc probe cũ.

### 8. Mở rộng và release

- Mở rộng JSON Python/JS/TS/Java theo exact tuple manifest. Native JS/TS/browser cần supervisor/observer và qualification v2 riêng; không tuyên bố hỗ trợ native từ JSON pass.
- Chạy toàn bộ acceptance matrix của catalog muốn public; positive fixtures + negative/failure/isolation cases, không chỉ correct solutions.
- Canary tối thiểu một cửa sổ có cold/warm/errors; theo dõi cost, duplicate, UNKNOWN, orphan, queue age và result integrity. Đóng admission nếu sai integrity/owner hoặc không giữ được budget/isolation.
- Giữ status/recovery và history khi rollback; old jobs phục hồi bằng revision/profile ban đầu. Không reset ledger, không tự chuyển provider.
- Chỉ gọi release thành công sau fresh final implementation review, current CI, exact provider readback và live browser acceptance.

## Impact theo file/function

| File/module | Delta cụ thể |
| --- | --- |
| `functions/src/execution/vercel-identity.ts` | Version profile/hash, phân biệt v1 cgroup và v2 whole-VM; không nới schema chung để chấp nhận tùy ý. |
| `scripts/feedcode-vercel-profile.cjs`, `feedcode-vercel-image-recipe.cjs`, qualification preflight | BuildProfile/recipe/preflight mới với resources2/4096, resource model và verdict capability; giữ artifacts v1 bất biến. |
| `functions/runner/supervisor.py` và nguồn resource policy mới nếu cần | Chọn resource policy trước spawn; v2 không gọi learner cgroup; giữ UID/no_new_privs/rlimits/output/deadline/cleanup; ambiguous SIGKILL không giả MLE. |
| `functions/runner/native/main.py` | Adapter resource policy tương ứng và OOM classification; triển khai/qualify ở milestone native, giữ Chromium sandbox. |
| `functions/src/execution/vercel-sdk-session.ts` | `createOnce` và `hydrateKnown` bind allocation theo profile; exact 2/4096 receipt, không sửa một chiều chỉ CREATE. |
| `functions/src/execution/proofs.ts`, `vercel-provider.ts`, `runner-protocol.ts` | V2 provenance/resource identity; reject MLE tự khai cho profile không hỗ trợ; trusted terminalization và old-job compatibility. |
| `functions/src/dsa-runtime.ts`, `dsa-runtime-workers.ts`, `vercel-composition.ts` | Load/compose v2, preserve old revision recovery, configuration/qualification expiry, cleanup-to-infra failure. |
| `functions/src/execution/vercel-qualification-entry.ts`, budget/cost-bound producers | New allocation readback; qualification semantics, cost reserve và exact attempt; không tái dùng bằng chứng 1vCPU/512MiB. |
| UI session/panel và client port hiện có | Status delivery, resource label nếu có, truthful failure state; không bắt buộc thêm public enum nếu FAILED_INFRA đã đủ. |
| `scripts/production-config.mjs`, release runtime/package/provider checks | Exact v2 manifest/config readback; scaling/region chỉ sửa sau benchmark và delta review. |

Không làm migration lịch sử hoặc reset job. New resource identity cần qualification mới; old v1 policies vẫn có thể đọc/recovery, không được cấp admission v2 bằng evidence v1. Không chỉnh generated registry/bank/proof trực tiếp.

## Validation và thứ tự bằng chứng

1. Local focused tests: v1/v2 schema/hash, receipt allocation mismatch, credential/expiry, cgroup không bị đụng ở v2, trusted failure mapping, output integrity, idempotency và cleanup. Thêm test cho từng risk thay đổi, không mirror implementation.
2. Emulator: Rules/owner/quota/queue/finalization/recovery bằng isolated test lane. Mock provider chỉ chứng minh integration local.
3. Provider: smoke có kiểm soát, sau đó qualification thực trên immutable image. Chỉ mở canary tuple sau qualification.
4. Browser live: đúng Hosting/backend revision, provider execution và result persisted. Không dùng screenshot local làm live proof.
5. Performance: sample count/errors/tail/cost trước-sau; đủ mẫu mới kết luận. Memory pressure/observer failure không được đánh tráo thành lỗi bài làm để làm đẹp success rate.

Các lệnh khởi đầu sau implementation: `npm run typecheck`; focused Vitest ở `tests/unit/dsa-runtime.test.ts`, `tests/unit/dsa-runtime-credential.test.ts`, `tests/unit/dsa-vercel-sdk-session.test.ts`, `tests/unit/dsa-vercel-identity.test.ts`; bổ sung regression cho proofs/qualification và Python runner theo actual diff; integration configs dưới `tests/integration/dsa-execution-*`; Playwright `tests/e2e/dsa-execution-panel.spec.ts`. Các file nêu tên đầy đủ đã được xác minh tồn tại. Chỉ chạy với fixture/emulator lane đã xác minh; đây là kế hoạch kiểm thử, không phải kết quả đã chạy.

## Review, giới hạn và bàn giao

- Intelligence gate: CodeGraph current/health passed sau một refresh; CocoIndex stale/health failed, overall `DEGRADED`. Bounded source verification ở HEAD `04c669b6517e28c2d30a3189e286c2dedb76be65` và worktree WIP, không bảo đảm live deployment giống source.
- Source kiểm tra: runtime/callables/workers, profile/recipe, session driver/proofs/provider/composition, JSON grader, supervisor/native và UI. Source cho thấy backend grader và cleanup-to-FAILED_INFRA đã tồn tại; plan dùng lại thay vì viết mới.
- Historical evidence chỉ dùng để giải thích vì sao không lặp cgroup path: `cgroup-preflight-readonly-actual-root-review.json` ghi foreign PID và controller chưa bật. Lượt này không chạy lại probe hoặc truy cập secret/provider.
- Review tài liệu vòng 1: sửa giả định rằng tăng RAM là đủ; bổ sung versioning của resource model và cả create/recovery readback. Vòng 2: sửa classification OOM/observer timeout, RAM toàn VM, giữ non-root/integrity và billing minimum. Rà soát cuối: đề xuất có mốc live đầu tiên, acceptance/failure/rollback và scope file cụ thể; chưa là code review hay provider PASS.
- Đây là plan hiện hành thay bản 512 MiB đã superseded. Chưa chỉnh application/runner/config, chưa build/push image, tạo VM hoặc deploy; implementation và live checks `NOT_RUN`.
- RAM4GB đã được user chỉ định. Khi bước sang implementation, map các thay đổi còn lại vào approval hiện có; nếu chưa bao phủ whole-VM/no-precise-MLE thì chỉ cần duyệt delta này, không yêu cầu duyệt lại RAM hay mở lại toàn bộ thiết kế.
- Token usage / actual billed cost: Unavailable. Memory candidates: None.
