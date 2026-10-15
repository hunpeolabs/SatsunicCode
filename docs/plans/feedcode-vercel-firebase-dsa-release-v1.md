# Feedcode: Vercel + Firebase, DSA và release cuối tuần

Plan ID: **FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1**  
Ngày lập: 2026-10-14, America/Chicago. Mốc mục tiêu: 17–18/10/2026.  
Trạng thái: **APPROVED_IMPLEMENTATION_IN_PROGRESS; production NOT_READY.**

## 1. Kết quả cần đạt và phạm vi

User yêu cầu chuyển từ provider cũ sang Vercel + Firebase, phối hợp các chat để release toàn bộ phần sản phẩm hiện tại, có DSA end-to-end trước; AI Builder Workspace mới để sau. Đây là quyết định kiến trúc mới, thay hướng provider cũ trước đó. Phê duyệt first production release và các phần local đã có vẫn được giữ; approval provider cũ không tự chuyển thành approval SDK/provider/billing Vercel.

Đề xuất cuối tuần: **Firebase giữ Hosting, Auth, Firestore, Storage và backend; Vercel Sandbox chạy code DSA.** Chuyển Hosting/DNS sang Vercel không cần thiết để thay runner và không nằm trong delta này. Nếu user muốn chuyển cả Hosting, cần bổ sung auth-domain, redirect, caching, analytics/App Check và rollback DNS vào kế hoạch trước khi làm.

Release bao gồm code/UI đã được duyệt và chốt trong manifest: DSA, profile/progress, Studio/publication, community, navigation/branding/analytics, AI Builder roadmap/bài học hiện có. Không tự bật tính năng đang chưa hoàn thiện chỉ vì có route. Workspace agent, project runtime lâu dài, Kimi/GPU, RAG mới, gói subscription mới nằm ngoài đợt này. Các kế hoạch `ai-builder-hands-on-workspace-v1.md` và `ai-builder-workspace-infrastructure-v1.md` là phase sau; các tài liệu phase sau cũng được cập nhật Vercel + Firebase, chưa duyệt triển khai Workspace.

**Full DSA** phải có manifest bài × revision × ngôn ngữ × interface thực sự được quảng bá. Không gọi một bài smoke hoặc một nhóm ngôn ngữ là toàn bộ DSA. Nếu không đủ bằng chứng cho toàn bộ manifest, báo thiếu rõ và xin quyết định phạm vi; không tự giảm mục tiêu xuống preview.

## 2. Repository intelligence và bằng chứng hiện tại

- HEAD quan sát: `6af34c133f01e566d25f0cd0142cc2e4c3eea3df`; branch `hunpeolabs/combined-release-20261013`. Worktree có nhiều WIP đồng thời, không phải immutable release candidate.
- Gate: **DEGRADED**. CodeGraph/CocoIndex ban đầu healthy nhưng stale; đã thử incremental refresh một lần, exit 0. Recheck vẫn stale, CocoIndex health thất bại. Dùng kết quả truy vấn để định vị, kiểm tra lại các kết luận quan trọng bằng source; không tuyên bố impact analysis toàn repo hoàn chỉnh.
- CodeGraph: `createprovider cũRunnerPorts`, coordinator/create fence và provider association. CocoIndex: qualification, release evidence và ngân sách cũ. Truy vấn chỉ hỗ trợ định vị; các kết quả cũ không chứng minh readiness hiện tại.
- Đã đọc `functions/src/dsa-callables.ts`: sáu callable versioned được export, `buildDsaExecutionRegistration([], ...)` hiện để capability đóng; chưa có Vercel adapter/composition được kiểm chứng.
- Đã đọc `functions/src/execution/proofs.ts`: target gắn workspace/environment cũ; receipt dùng ID dạng `sb-...`; policy/hash gắn image/runtime/suite. `budget.ts` dùng namespace ngân sách của provider cũ và receipt pattern cũ. Thay SDK đơn thuần sẽ không đủ.
- `createDsaExecutionApi` giữ Auth/App Check, rate limits và admission; coordinator/dispatch worker có transaction và quyền tạo attempt; không bỏ để làm prototype nhanh.
- `App.tsx` có `/published/:versionKey`, roadmap/practice, account/progress, Studio, companies/salaries/contributions/moderation và các route pending. Danh sách manifest cuối cùng cần đối chiếu từng route với trạng thái capability.
- `package.json`: Node 22, TypeScript, npm workspace; lệnh `typecheck`, `test`, `build`, `test:rules`, `test:e2e`, `verify`. Manifest/lock đang do CI owner sửa, không lấy phiên bản vừa đọc làm freeze.
- Backend owner report: reader/publication local 30/30; synthetic worker/Firestore 2/2, chưa provider thật. UI owner báo Auth SDK → callable → Firestore → synthetic verdict chạy ba browser; cần nhận hash/checkpoint để kiểm chứng độc lập.
- CI owner đang xử lý dependency theo approval riêng; audit proposal đã báo 0 high/critical nhưng là snapshot riêng. Báo cáo first release cũ còn finding và typecheck cũ, phải lấy checkpoint mới; không cộng kết quả từ nhiều snapshot thành một release pass.

Điểm vào dự kiến: published UI → Firebase versioned callables → admission transaction/outbox → authenticated worker → Vercel adapter → protected runner → trusted backend grader → job/progress → UI. Firestore vẫn là nguồn trạng thái và quyền sở hữu; learner không được gọi Vercel bằng credential của hệ thống.

## 3. Kiến trúc triển khai tối thiểu

| Thành phần | Trách nhiệm | Quyết định |
| --- | --- | --- |
| Firebase Hosting | Web hiện tại, static assets và SPA routing | Giữ trong đợt này |
| Firebase Auth + App Check | Identity, owner access và kiểm tra client | Xác minh thực trên domain release; không bỏ enforcement để vượt E2E |
| Firestore | Published revisions, execution jobs, outbox, quota, tiền giữ chỗ, progress | Giữ dữ liệu; thêm provider namespace/version khi cần |
| Firebase Functions | Admission/status/cancel và worker/recovery được xác thực | Tách admission nhanh khỏi chờ sandbox; giới hạn concurrency |
| Vercel Sandbox | Chạy từng attempt trong microVM | Không persistent, deny-all, không exposed port, timeout cứng |
| Protected runner image | Toolchains, supervisor, input/output protocol | Digest cố định, image riêng được qualification |
| Trusted grader | So sánh với oracle/test bank và quyết định verdict | Chạy ngoài quyền kiểm soát learner; không tin learner tự báo ACCEPTED |
| GitHub Actions hiện có | Build/kiểm tra/package/deploy/readback | Một CI flow, một owner, một candidate manifest |

Vercel Sandbox hỗ trợ isolated Linux VM, custom image và SDK; Firebase-hosted caller dùng access token có team/project xác định, không dùng token development 12 giờ cho production. Secret nằm trong Secret Manager, chỉ worker được đọc. Account/team/project/plan và quyền tối thiểu cần readback trước provisioning. Tài liệu: [Sandbox](https://vercel.com/docs/sandbox), [authentication](https://vercel.com/docs/sandbox/concepts/authentication).

Image được pin digest, toolchain build trước; không cài dependency từ Internet trong learner attempt. Vercel không tự chạy Dockerfile ENTRYPOINT/CMD: adapter phải khởi động supervisor rõ ràng, với fence riêng cho command start và input delivery. `runCommand` không tự coi exit code khác 0 là exception. Không resume VM hoặc dùng lại filesystem giữa hai attempt. [Images](https://vercel.com/docs/sandbox/concepts/images), [SDK](https://vercel.com/docs/sandbox/sdk-reference), [official skill](https://github.com/vercel/vercel-plugin/blob/main/skills/vercel-sandbox/SKILL.md).

Default sandbox user có sudo; **không chạy source learner bằng default user**. Image phải tạo user không có sudo/capabilities, tách supervisor/protocol files và file descriptors khỏi learner, giữ Chromium sandbox nếu native JS/TS cần. VM isolation bảo vệ bên ngoài không tự chứng minh learner không giả kết quả trong cùng VM. Đây là gate của PoC, không phải kết luận đã an toàn.

Worker đề xuất dùng Firestore outbox trigger/scheduler trong Functions, gọi `createDsaDispatchWorker` có sẵn; delivery at-least-once phải qua durable single-create/start/input fences. Recovery chỉ đọc attempt đã biết và cleanup, không tự tạo lại khi timeout không rõ kết quả. Nếu SDK không cho chứng minh no-retry hoặc lookup không đủ xác thực, dừng activation và đưa delta xử lý cụ thể; không giả ID để khớp schema cũ.

Read-only recovery và cleanup là hai quyền riêng: read không được start/resume/stop; cleanup worker được stop đúng attempt theo lease/fence và ghi ACK riêng. `Sandbox.get()` trả handle có thể auto-resume ở thao tác tiếp theo; không dùng `getOrCreate` hoặc method cần live session trong recovery chỉ đọc. [SDK lifecycle](https://vercel.com/docs/sandbox/sdk-reference).

## 4. File và symbol cần thay đổi sau approval

| Owner dự kiến | File/module | Thay đổi và tiêu chí giữ tương thích |
| --- | --- | --- |
| Backend DSA | New `functions/src/execution/vercel-provider.ts`, `vercel-input.ts` | `createVercelRunnerPorts`: create/read/stop, command identity, bounded streams, authenticated receipt/outcome; đọc retry behavior của pinned SDK trước paid probe |
| Backend DSA | `proofs.ts`, `registration.ts`, `ownership.ts`, `coordinator.ts`, `controller.ts` | Provider-discriminated policy/receipt/qualification; Vercel team/project/image/session/command binding. Version mới tách khỏi parser lịch sử; không loosen mọi string thành arbitrary token |
| Backend DSA | `budget.ts`, `ledger.ts` và recovery/input-delivery liên quan | Provider-keyed budget authority, idempotency/holds/cleanup; giữ provider cũ UNKNOWN liability và dữ liệu cũ, không settle bằng estimate |
| Backend DSA | `dispatch-worker.ts`, new `vercel-runtime.ts`, `functions/src/dsa-callables.ts`, `functions/src/index.ts` | Compose exact qualified registry và worker/recovery triggers; capability enable theo config/qualification, không mặc định available |
| Backend DSA | `functions/runner/**`, new `scripts/feedcode-vercel-*.cjs` | Image recipe + supervisor start/input fencing + qualification/preflight/reconciliation; không chỉnh generated artifacts trực tiếp |
| Backend DSA | `packages/contracts/src/execution.ts`, `packages/domain/src/execution-job.ts` | Chỉ sửa nếu provider version phải xuyên contract; giữ request UUID/public API/UI semantics, legacy record đọc đúng; ghi delta nếu bắt buộc đổi public envelope |
| CI owner | `functions/package.json`, root/Functions lockfiles | Pin `@vercel/sandbox` sau API/runtime/license/security review; hợp nhất với dependency remediation đang chạy, không hai owner cùng regenerate lock |
| UI owner | `apps/web/src/features/workspace/**`, `apps/web/src/studio/PublicContent.tsx` | Hoàn tất published route, auth recovery, same-request status, verdict/progress; không thêm provider secret hoặc SDK vào browser |
| Firebase + CI | `firebase.json`, `firestore.rules`, `firestore.indexes.json`, config/env contract | Chỉ additive scoped config/index nếu trace chứng minh cần; backend-only collections deny clients, secret reference riêng, config hashes mới qua review |
| CI owner | `.github/workflows/release.yml`, `scripts/release/**`, `tests/release/**`, `scripts/release-gate.mjs` | Thêm provider/image/qualification/config binding vào cùng release artifact; verify bootstrap đóng khác full-product acceptance |
| Các owner tương ứng | `tests/unit/dsa-*`, `tests/integration/dsa-*`, `tests/e2e/dsa-*`, `tests/performance/dsa-*` | Contract/replay/hostile/recovery/provider và browser coverage, evidence gắn source hashes |

Đây là scope để review; exact các hunk dùng chung cần owner backend/CI xác nhận trước sửa. Theo chỉ đạo bổ sung của user, xóa adapter/dependency/config/scripts/tests đặc thù provider cũ khỏi project; không giữ fallback. Xử lý nghĩa vụ và trạng thái chưa xác định qua packet chuyển đổi có bằng chứng trước khi cấp headroom mới; không dùng provider SDK cũ trong runtime. Hồ sơ lịch sử giữ nguyên tính xác thực trong bản lưu ngoài project, không sửa thành bằng chứng Vercel. Không tự xóa tài nguyên cloud hoặc chuyển/chạy lại job đang dang dở.

Quality profiles áp dụng khi implementation: `typescript-javascript.yaml`, `web-app.yaml`, `database.yaml`, `devops.yaml`; `product-content.yaml` cho UI/errors/state mới. Node22/CommonJS Functions phải kiểm tra compatibility thực với SDK; không nâng runtime ngầm.

## 5. Qualification và ngân sách

PoC đầu tiên phải trả lời bốn câu: image/supervisor có chạy đúng không; learner có phá isolation/result integrity được không; create/start/input có giữ at-most-once trong crash/retry không; usage/cost evidence có đủ để admission và reconciliation không. Chỉ sau đó mới mở rộng toàn bộ registry và chạy full UI provider.

Đề xuất initial admission: global 2 concurrent attempts, user 1; 20 requests/user/day theo composition đang có; sandbox TTL tối đa 60 giây, không tăng runtime limit bài. Resource CPU/RAM phải được đóng băng theo profile thực đo; sandbox allocation 2GB/vCPU không được lẫn với giới hạn memory learner cũ 512MiB. Chứng minh enforcement ở supervisor; nếu không enforce tương đương thì phải review đổi semantics trước mở capability.

Đề xuất tiền để user duyệt cùng migration: giữ **trần runner tổng USD100/tháng**, gồm chi phí Vercel plan nếu phải mua và usage, cộng nghĩa vụ provider cũ chưa đối soát; không tạo thêm một trần USD100 riêng. Qualification sub-cap tối đa USD10 trong phần headroom thực còn lại. Không tự nâng plan hay tạo subscription trước approval. Lower provider cap luôn thắng; Firebase/web chi phí hiện tại được báo riêng, USD100 không phải tổng hóa đơn toàn sản phẩm.

Chưa xác minh Vercel account, current usage, project entitlement, giá region được chọn hay billing import. Paid admission vẫn đóng đến khi có authority/headroom hợp lệ. Giữ reservation bảo thủ tới khi nhận bằng chứng authoritative; estimate không được giải phóng tiền giữ chỗ. Không phải lỗi nào cũng chứng minh sandbox chưa tạo hoặc chưa tính tiền.

Giá tham khảo `iad1`: active CPU USD0.128/vCPU-hour, allocated RAM USD0.0212/GB-hour, RAM có minimum billing increment 1 phút. Ví dụ 1vCPU + 2GB, 10 giây CPU hoạt động đủ 100%: CPU khoảng USD0.000356 + RAM tối thiểu USD0.000707 = USD0.001062, trước plan/create/transfer/registry và overhead. Đây là phép tính minh họa, không phải benchmark DSA; region Singapore và compile/native workloads cần đo riêng. Included credit được tính một lần khi tính hóa đơn, không cộng plan rồi tính lại phần usage đã được credit. [Bảng giá Vercel](https://vercel.com/docs/sandbox/pricing).

## 6. Lộ trình tới cuối tuần

Mốc theo America/Chicago, ngày mục tiêu chưa phải cam kết đã sẵn sàng. Nếu approval/provider setup chậm, cập nhật mốc thực tế; không bớt gate để giữ ngày.

| Ngày | Công việc | Điều kiện ra khỏi bước |
| --- | --- | --- |
| Thứ Tư 14/10 | Chốt migration delta, ownership, release inventory và provider-account packet | Plan approval; không còn hai chat sửa cùng vùng/lane |
| Thứ Năm 15/10 | Adapter/image PoC, versioned proofs/budget/command fence; giữ UI/CI local tiến triển | Exact Vercel provider PoC qua security + integrity + recovery + cost; nếu thiếu thì đánh dấu rủi ro lịch ngay |
| Thứ Sáu 16/10 | Qualification từng runtime/interface và mọi bài-ngôn ngữ quảng bá; nối Firebase + UI thật | Frozen registry/candidate, complete coverage manifest, full live chain được kiểm chứng |
| Thứ Bảy 17/10 | Full-product regression, auth/AppCheck, Rules, load/cost, restore/rollback rehearsal; review sửa lỗi | Current full gates pass, không high/critical mở, package/config/image/qualification khớp nhau |
| Chủ Nhật 18/10 | Một owner deploy exact candidate, restricted canary → readback → mở rộng; quan sát sau deploy | Production smoke/full DSA checks, no duplicate/unknown leakage, recorded decision + rollback posture |

Không bắt đầu đổi Hosting, GPU hoặc AI Workspace trong critical path. Nếu Friday gate không đạt, thông báo thiếu chính xác và phương án lịch/phạm vi cho user quyết định. Closed bootstrap có thể là bước infra đã được duyệt ở chat CI nhưng **không hoàn thành mục tiêu DSA end-to-end này**.

## 7. Ma trận nghiệm thu bắt buộc

| Nhóm | Bằng chứng cần có trên candidate cuối |
| --- | --- |
| Catalog/publication | Bài/revision/EN-VI/language/interface manifest; public reader pin đúng pair/dependency, stale/unpublish không chạy nhầm |
| DSA happy path | Login → bài published → edit → Run → Submit accepted → verdict/history → progress → reload vẫn đúng |
| Verdict | Wrong answer, compile/runtime error, timeout, memory/output limits, unsupported language; không đánh dấu lỗi provider thành lỗi learner |
| Idempotency/recovery | Double click, queue redelivery, cancel, mất mạng/logout/login, worker crash sau create/start/input, chưa rõ outcome; cùng request không phát sinh attempt/charge mới |
| Security/integrity | Cross-user đọc/sửa/cancel bị chặn; App Check thật; deny network/DNS/metadata, fork/output flood, symlink/path attack, supervisor/protocol tamper, stdout giả verdict; hidden oracle không bị lộ |
| Data/progress | Run không tạo solved; Submit accepted tạo idempotent progress; wrong answer sau accepted không xóa solved; exact revision và lịch sử cũ giữ nguyên |
| Runtime coverage | Runtime/image/interface qualification cộng correctness suite cho từng tuple quảng bá. Native JS/TS Chromium phải qua profile riêng; sample không chứng minh tất cả |
| Full-product | Home/nav/responsive EN/VI; Auth/account/profile/progress; Studio roles/edit/publish/reader; community submit/moderate/read; consent/analytics; AI Builder roadmap/bài/ZIP hiện có; pending routes đúng trạng thái |
| Performance/cost | p50/p95 theo admission, queue, sandbox creation, start/input, compile, execute, grade, persistence, UI delivery; cold/warm tách rõ; usage/holds/orphans readback |
| Delivery | Typecheck/unit/integration/Rules/browser/security audit/build + release tests pass trên hash cuối; immutable artifact/config/image; actual provider readback và rollback rehearsal |

Hiệu năng proposed launch targets: admission p95≤2s, representative public Run p95≤10s và Submit p95≤20s với initial concurrency2; workload đúng manifest, test at-limit ghi riêng theo deadline bài. Đây là tiêu chí đề xuất cần đo, không phải số đã đạt. Khởi đầu tối thiểu30 mẫu cold và30 mẫu warm cho mỗi runtime profile trong budget; báo n và độ bất định, không gọi sample nhỏ là SLO bảo đảm.

Chạy test theo lane được bàn giao, không dùng `npm run verify` trên emulator/browser dùng chung khi chưa nhận lane. Chọn command từ manifest/CI hiện tại; chỉ CI owner chạy freeze full-suite và deployment. Không `git add -A`, reset/clean, reseed hoặc restart runtime của chat khác.

**Audience delta đã được duyệt, còn phải nghiệm thu:** baseline `functions/src/learner-access.ts` giới hạn Google + AppCheck + `LEARNER_PROGRESS_ENABLED` + 1–5 pilot UID. User đã duyệt riêng `profile-progress-public-release-delta-v1.md`: triển khai đúng 5 API Profile/My Progress và mở public sau khi kiểm thử đạt; giữ owner scope, quota, App Check và các caller legacy. Approval lưu tại `profile-progress-public-release-delta-v1-approval.md`. Profile owner triển khai, CI quản lý config/deploy. Chưa có bằng chứng public account trên production thì full-product release vẫn NOT_READY; không tự hạ release thành pilot.

Production-only constraint của CI hiện tại được giữ: local/emulator để test, controlled pilot trên project `satsuniccode` để provider qualification; không tự tạo staging project. Restore drill phải theo packet riêng vào target cô lập đã được duyệt, không overwrite database đang phục vụ. Phải kiểm tra Functions `us-central1`, Firestore Singapore và Vercel region thực: đo cross-region latency trước quyết định region, không chuyển database/Functions region âm thầm.

## 8. Cutover, rollback và vận hành

1. CI freeze allowlisted source, public content/registry, config, SDK lock, protected image digest và qualification hashes thành một manifest. Không đóng gói `.ai/local`, indexes, secrets hoặc unrelated WIP.
2. Readback Vercel account/project/region/entitlement/image, Firebase config/rules/indexes/worker identity, Auth domains và App Check; mọi secret chỉ dùng reference, không ghi payload vào evidence.
3. Deploy backend với Vercel admission đóng; xác minh exports/config/worker và health. Canary dùng tài khoản kiểm thử được phép, resource/chi phí có label. Không seed dữ liệu production ngoài packet đã duyệt.
4. Chạy browser → Firebase → Vercel → grader → Firestore → browser trên domain thực, xác minh provider receipt và tuple; không dùng fake port cho production acceptance.
5. Enable exact qualified tuple set, concurrency2, giám sát queue age, unknown attempts, error rates, result integrity, held/spent/headroom và sandbox cleanup. Tối thiểu60 phút observation gồm workload cold/warm và failure cases trong budget.
6. Khi có sai owner/verdict, duplicate attempt, thiếu integrity, budget vượt reserve hoặc orphan: đóng admission, giữ read/status và evidence, cleanup đúng provider. Roll back web/config về artifact hợp lệ; backend mới ưu tiên safe-off/compatible roll-forward. Không xóa history, reset ledger, downgrade Rules hay tự fallback provider cũ khi chưa qualification.
7. Chỉ ghi RELEASED_FULL_DSA khi manifest acceptance, live readback và newest final review pass. Nếu chỉ bootstrap thì ghi BOOTSTRAP_DEPLOYED_DSA_CLOSED.

## 9. Điều phối và approval packet

Các chat đã được gửi steering theo quyền sync trực tiếp của user; trạng thái nhận và hash bàn giao được cập nhật tại `docs/evidence/vercel-firebase-dsa-release-v1/coordination.md`. Tin nhắn đã gửi không đồng nghĩa owner đã xác nhận hoặc lane đã rảnh.

- Chat UI `01a1386c-0d32-7761-9a1b-290a9690d0bb`: UI/session/published browser E2E.
- Chat backend `01a13a75-ffc0-7722-8c0b-8dc918023727`: backend/runner/qualification và migration impact.
- Chat `Build production release CI/CD`: dependency/locks/release/config/provisioning, single deploy owner.
- Chat AI Builder/Firebase đã có: review Firebase integration và curriculum hiện có; nhường deployment duy nhất cho CI, xác nhận trong handoff.
- Chat này: plan, evidence inventory, coordination; không chạm vùng code của owner.

**Đã duyệt:** user chọn “Duyệt implementation, qualification và release trong giới hạn này” ngày2026-10-14; tiếp đó yêu cầu loại bỏ toàn bộ provider cũ khỏi project và các kế hoạch hiện tại. Cho phép thực hiện delta Vercel Sandbox + Firebase theo plan này, dependency mới và provider-versioned proof/budget, giữ Hosting Firebase, AI Workspace hoãn; cho phép Vercel qualification/deploy theo gates với trần runner tổng USD100/tháng và qualification tối đa USD10 trong headroom, bao gồm plan nếu phải mua. Existing first-release authorization không hỏi lại. Account/team/project cụ thể phải xác minh; không đổi target nếu chưa khớp packet.

Cơ sở review delta đã hoàn tất: `.ai/workflows/plan-existing-system-change.md` quy định “Do not implement until explicit approval evidence exists”; SDK/provider, proof schema, accounting và provisioning mới vượt kế hoạch provider cũ đã duyệt. Approval migration đã được ghi trong file cùng tên hậu tố `-approval.md`; không hỏi lại quyền này. Public profile/progress expansion vẫn theo delta riêng.

## 10. Trạng thái bàn giao kế hoạch

Plan/source inspection/official docs/coordination đã thực hiện; implementation đã được giao cho các owner sau approval. Paid Vercel probes, production E2E và release: **NOT_RUN trong lane này**. Không cộng số test báo từ peer thành kết quả của lane này. Tài liệu là điểm bắt đầu implementation, không phải chứng nhận production.

Rủi ro lớn còn lại: provider SDK retry/identity lookup/cost evidence; native runner security/resource parity; account/secret provisioning; full catalog correctness coverage; shared source chưa freeze. Mục tiêu cuối tuần có rủi ro thực, cần Thursday PoC để xác định lịch có khả thi.

Review và kiểm tra tài liệu ghi trong `docs/evidence/vercel-firebase-dsa-release-v1/plan-review.md`. Token usage và actual billed cost: Unavailable. Memory candidates: None.

## 11. Chỉ đạo bổ sung: loại bỏ provider cũ khỏi project

User yêu cầu loại bỏ hoàn toàn provider trước đây sau khi duyệt migration. Không giữ compatibility adapter hay fallback chạy provider đó. Backend owner xóa source/runner glue/scripts/tests phụ thuộc nó; CI owner xóa SDK/lock entries, env consumers, release/config references; coordinator cập nhật kế hoạch và đưa bằng chứng lịch sử bất biến ra ngoài project sau khi các writer nhường lane. Các từ `modal` thuộc dialog/accessibility UI không phải cloud provider và giữ nguyên hành vi. Không rewrite kết quả cũ thành bằng chứng Vercel.

Snapshot của plan và approval trước thay đổi được hash/copy xác minh tại `/private/tmp/feedcode-retired-runner-20261014/owned-plan-snapshots.json`. Đây là bản phục hồi local, không phải kho lưu trữ cloud hay production evidence. Trạng thái hoàn thành cleanup phải được kiểm bằng imports/dependency/config/path scan, typecheck/tests và review trên candidate cuối. Chưa tuyên bố mọi reference đã được xóa.

## 12. Published DSA discovery within approved end-to-end scope

Current source suppresses Practice navigation by prior user instruction; generic catalog also cannot parse the new strict DSA discovery aliases. Completing the approved published DSA learner journey therefore includes a separate bounded published catalog component under workspace and one coordinated import/render hunk on existing DsaRoadmap. It links validated locale/revision aliases directly to the existing /published version route. Global NavigationLink and legacy Practice navigation stay unchanged. This is scope reconciliation for required existing-publication UI wiring, not new human approval or a new API/schema/access grant. UI impact plan: docs/evidence/dsa-execution-ui-v1/discovery-impact-plan.md. Profile owner must release the shared roadmap hunk; backend owns alias fixture seed; CI verifies index readback.20raw-row paging, strict metadata validation, locale/content/accessibility review and actualApp three-engine discover→Run/Submit→refresh checks are required. Runtime/provider qualification stays separate.

## 13. Existing DSA publication workflow completion

Production publication/Functions inventory is empty. Source review found changeStudioContentHandler calls the bound DSA planner without its required existing registry port, causing REGISTRATION_UNAVAILABLE. Wiring getServerDsaPublicRegistry().registration into that existing handler, with focused handler/transaction regressions, is necessary completion of the approved fullDSA publication path. No new API/schema/identity delegation or weakening of independence is authorized by this wiring interpretation. Firebase integration owner may own only the coordinated studio.ts import/call hunk and dedicated handler tests after backend ACK; backend retains registry/planner/worker.

Use publication feasibility PathA: CI sole writer refers to infrastructure/package/deployment ownership; it does not prohibit ordinary authenticated editorial requests through existing app controls. Actual author and independent reviewer/publisher must have legitimate, explicitly approved grants. The user selected author and independent reviewer/publisher identities and approved the concrete two-grant DSA-only packet; CI applied it atomically and provider readback matched on 2026-10-14 (editorial-grant-readback.json). Grants expire 2026-10-21T19:00:14.452Z; The user subsequently approved all450problems/900locale records and confirmed usage rights for reviewed manifest a1768d0519cca4c5fdd2210a05535e8f02dfcbdfeff1578ad55bc5a5fc0f371b (editorial-content-rights-approval.json). This closes human content/rights approval for that package; normal authenticated handler approvals/publication and all technical gates remain required. Do not impersonate users, invent approvals, use two accounts to evade independent review, or insert public documents directly. No PathB service delegation work is authorized. See docs/evidence/first-production-release/publication-feasibility-delta.md for900locale/3600command sequence, durableUUID/revision/dependency/pair constraints.


## 14. Scoped content corrections and immutable revision completion

Full450 review found16 public-copy fields across11problems: Vietnamese zero-deletion wording for is-subsequence must match its existing boolean contract/examples; remaining fixes are whitespace within existing public statements/constraints. Exact before/after packet: first-production-release/dsa-editorial-manifest/ai-review/proposed-content-fixes.json. Correct original sources only: content/original/dsa/{arrays-a,dp-1d,graphs-b}.ts and content/original/js/public.ts; no algorithms, interfaces, input domains or verdict policy changes. Complete whitespace fixes within those same fields and apply the Product Language Gate.

Existing currentPublicRevisions and historicalPublicRegistrations already define stable family anchors and forbid redefining an existing revision, but DSA/native author constructors still read ids.json directly. Minimal wiring of these constructors to the existing selector, native invocation/expectation revision-family metadata, and corresponding generated-source tests is necessary to honor that existing design when publishing corrected copy. Freeze11original canonical artifacts through the existing serializer, register new explicit revisions and preserve old bindings, then regenerate public/current/archive/server/native-bank outputs using source generators. No generated-byte patch or v1 overwrite; no new schema, API, delegation or runtime algorithm. Backend must ACK exact extra hunks/generation lane to Firebase content owner; source and generated closures cannot be frozen midway.

This is coordinator scope interpretation of existing approved fullDSA correctness/revision-preservation work, not fabricated new human approval. If a new trust boundary or public contract becomes necessary, produce a separate delta before those edits. Validation: old/current binding read tests, affected content and native contract tests, full900input/3600command/replay preparation, source/generator reproducibility and rendered EN/VI review on final candidate. CI remains sole deploy/provisioning writer; genuine content approval and actual publication remain separate gates.

## 15. Bound DSA authenticated editorial client completion

The approved full450DSA/Studio release requires the actual authenticated author/reviewer workflow. Current source independently shows900bound inputs rejected by legacy StudioEditor, despite existing backend bound support. Implement the concrete client plan in `docs/plans/feedcode-bound-dsa-editorial-client-v1.md` (reviewed initial SHA25625874bef7373d876bbe6d93c1ba860c521f196f62185090dd4abd172320e37e1), incorporating the review correction below. This is coordinator mapping to existing human-approved implementation/release and content publication scope; it does not invent a new human approval or authorize new APIs, schemas, grants, Rules, IAM, delegation or backend policy changes.

UI owns Studio.tsx navigation/render/entry-dispatch hunks and new StudioDsaPublishing.tsx, dsa-publishing-client.ts, dsa-publishing-manifest.ts, dsa-publishing-session.ts, dsa-publishing-journal.ts, plus a dedicated bound-aware editor entry wrapper if needed and focused unit/browser tests. Backend, Firebase/initialization, content/manifest sources, CI/config/locks and other owners remain untouched. Existing library/review/overview links must route saved bound records safely: validate detail before mounting legacy StudioEditor; bound records open the verified bound preview/recovery surface. Missing local manifest must show read-only bound detail plus import/recovery guidance, never feed bound data into legacy fields or enable unvalidated mutations. Legacy records retain their current editor. Cover reopening from all existing content-entry points in actual Studio tests.

Persist exact normalized command before dispatch; sameactor/UUID/payload replay only for a known uncertain command. CI owns read-only exactreceipt/record/pair/pointer preflight across predecessor packages, with dispatch frozen. No replay-as-query. Preserve v2 b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de. Separate STAGED from PROMOTED and verifiedpublicreadback. The plan's one-command-per1500ms pacing, role isolation, cross-tab journal exclusion, strictartifact preview, product-content review and independent final review are required. Live publication remains conditional on exactcandidate/auth/AppCheck/role/preflight/technical gates. Implementer may resolve routine module factoring within these boundaries; return a material server-contract or authority delta before expanding scope.
