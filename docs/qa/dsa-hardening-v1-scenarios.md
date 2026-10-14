# DSA hardening v1 — 120 scenarios

Trạng thái: authored acceptance catalog; **120 NOT_RUN, 0 E2E passes được claim**. Baseline 28 unit passes được báo riêng trong kế hoạch, không nâng trạng thái scenario.

Mỗi dòng: setup → hành động → kết quả bắt buộc. CSV chứa environment, source/test mapping, status và cột evidence. HAPPY là luồng đúng, BAD là lỗi/abuse, RECOVERY là phục hồi/concurrency. Các ca có RUNNER chỉ được chạy trong isolated provider/disposable target đã được duyệt, tuyệt đối không trên trusted host.

[Kế hoạch và baseline](../plans/dsa-hardening-v1.md) · [CSV để theo dõi](dsa-hardening-v1-scenarios.csv)

Không mutate production trong bộ scenario mặc định. READ_ONLY_PRODUCTION chỉ cho readback được phép; mọi fault injection, restore, hostile code hoặc synthetic writes dùng demo/disposable production được duyệt. Provider/paid work cần authority và trần chi phí. Numeric load/latency/retention/RPO/RTO phải được chốt trước chạy; chưa có target không tự pass.

Exit gate: mọi P0/P1 áp dụng phải PASSED với evidence current; NOT_APPLICABLE phải có lý do được review; không có critical/high defect mở; fresh final review và approved rollout/rollback. Scope DSA riêng không được quảng bá whole-product READY.

| Group | Count | HAPPY | BAD | RECOVERY |
| --- | ---: | ---: | ---: | ---: |
| Catalog và nội dung | 10 | 3 | 5 | 2 |
| Roadmap và enrollment | 10 | 3 | 5 | 2 |
| Identity, quyền và riêng tư | 10 | 3 | 5 | 2 |
| Local/cloud draft và recovery | 10 | 3 | 5 | 2 |
| Run public/custom cases | 10 | 3 | 5 | 2 |
| Submit, grading và history | 10 | 3 | 5 | 2 |
| Sandbox và abuse | 10 | 3 | 5 | 2 |
| Progress, bookmark và resume | 10 | 3 | 5 | 2 |
| Studio author/review/publish | 10 | 3 | 5 | 2 |
| UI, accessibility và product language | 10 | 3 | 5 | 2 |
| Hiệu năng và độ ổn định | 10 | 3 | 5 | 2 |
| Release, observability và rollback | 10 | 3 | 5 | 2 |

## CAT — Catalog và nội dung

Environment: `LOCAL_BROWSER+UNIT`. Source/test mapping: `packages/domain/src/dsa-catalog.ts; apps/web/src/features/PracticeCatalog.tsx; tests/unit/dsa-reference.test.ts`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-CAT-001 | P0 | HAPPY | Catalog source hiện hành | Đếm unique slug và membership 150/75; mở mỗi nhóm | 450 unique reference records, 150/75 đúng source; không gọi đây là 450 bài runnable |
| DSA-CAT-002 | P1 | HAPPY | Có catalog và VI/EN | Search title; filter topic/difficulty; chuyển locale | Kết quả đúng giao bộ lọc, nhãn đúng locale, không đổi ý nghĩa difficulty |
| DSA-CAT-003 | P0 | HAPPY | Inventory runnable đã chốt | Mở từng bài enabled qua deep link và list | Đề/constraints/examples/starter/solution/version đúng inventory; actual runner tests có evidence riêng |
| DSA-CAT-004 | P1 | BAD | Bộ lọc không khớp bài nào | Nhập query không tồn tại rồi xóa filter | Empty rõ ràng; clear filter phục hồi list; không giả lỗi backend |
| DSA-CAT-005 | P1 | BAD | Slug lạ/encoded/traversal | Mở /practice/slug không tồn tại hoặc input bất thường | Not-found an toàn, có đường về list; không crash hoặc đọc file/path nội bộ |
| DSA-CAT-006 | P0 | BAD | Entry REFERENCE_ONLY chưa có test bank | Mở bài rồi thử Run/Submit | Hiển thị đúng reference/unavailable; không chạy/chấm hoặc tăng solved |
| DSA-CAT-007 | P0 | BAD | Content fixtures thiếu constraints/examples hoặc output sai | Đưa qua validation và content review | Chặn grading-ready/publish theo policy; lỗi gắn field; không dùng placeholder để pass |
| DSA-CAT-008 | P0 | BAD | Nội dung bị sửa thành HTML/script hoặc external URL nguy hiểm | Render preview/public reader và mở source link | Text được render an toàn; URL theo policy; không script/exfiltration |
| DSA-CAT-009 | P1 | RECOVERY | Catalog fetch bị từ chối/timeout | Mất mạng rồi thử tải lại | Loading kết thúc bằng lỗi có recovery; không dùng zero như dữ liệu xác minh |
| DSA-CAT-010 | P0 | RECOVERY | Bài v1 đang mở, v2 được publish/unpublish | Reload và điều hướng từ link version cũ | Policy version nhất quán; draft/submission v1 giữ được; không âm thầm chấm bằng tests v2 |

## MAP — Roadmap và enrollment

Environment: `LOCAL_BROWSER+EMU`. Source/test mapping: `apps/web/src/features/DsaRoadmap.tsx; apps/web/src/hooks/useGraphViewport.ts; functions/src/index.ts; tests/e2e/graph-gestures.spec.ts`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-MAP-001 | P0 | HAPPY | 18-topic graph và collection được chọn | Kiểm DAG, prerequisite links và đổi Core150/Essentials75/all | Không cycle/dangling; số bài từng topic đúng source và đúng set |
| DSA-MAP-002 | P1 | HAPPY | Desktop/mobile và keyboard | Pan/zoom/reset bằng pointer, wheel và keyboard | Bounds hợp lệ; focus còn sử dụng được; reset về viewport hợp lý |
| DSA-MAP-003 | P0 | HAPPY | Published roadmap v1, learner A | Enroll rồi reload progress/next actions | Một enrollment đúng owner/version; active plan durable; next actions theo evidence policy |
| DSA-MAP-004 | P1 | BAD | URL có topic không tồn tại | Mở deep link, Escape, Back/Forward | Không modal trống gây kẹt; có thông báo/đường phục hồi và URL nhất quán |
| DSA-MAP-005 | P0 | BAD | Guest/anonymous hoặc roadmap unpublished | Gọi enrollment trực tiếp và qua UI | Server từ chối đúng trạng thái; không tạo enrollment hoặc báo thành công |
| DSA-MAP-006 | P0 | BAD | Hai click và requestId replay | Enroll đồng thời/replay; đổi payload cùng requestId | Không enroll trùng; payload conflict bị từ chối; không làm lệch active plan |
| DSA-MAP-007 | P0 | BAD | Client sửa ownerUid/version/prerequisite status | Gửi request giả và tự khai VERIFIED | Không enroll hộ; version hợp lệ được kiểm server; self-report không unlock trusted prerequisite |
| DSA-MAP-008 | P1 | BAD | Reduced motion/200% zoom/narrow screen | Mở drawer qua keyboard và đổi prerequisite | Focus không lọt nền; nút close reachable; không cắt nội dung hoặc page overflow |
| DSA-MAP-009 | P0 | RECOVERY | Enrollment timeout sau server commit | Retry cùng logical request và reload | Reconcile outcome; một enrollment; không báo thất bại thành thành công khi chưa readback |
| DSA-MAP-010 | P0 | RECOVERY | Roadmap v2 thay topology | Tiếp tục learner pin v1 rồi chọn upgrade theo policy | Giữ evidence/enrollment cũ; migration không tự xóa hoặc remap mastery |

## AUTH — Identity, quyền và riêng tư

Environment: `EMU+STAGING`. Source/test mapping: `apps/web/src/session.tsx; apps/web/src/firebase.ts; functions/src/index.ts; firestore.rules; tests/rules/access.test.ts`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-AUTH-001 | P0 | HAPPY | Approved production được duyệt với Google và App Check | Người dùng tự đăng nhập, refresh và logout | Actual Firebase identity/session đúng; logout xóa view riêng; SDK load không được tính OAuth pass |
| DSA-AUTH-002 | P0 | HAPPY | Learner A có draft/bookmark/submission | Read/update các resource owner được phép | A chỉ thấy dữ liệu của A; server-only verdict không writable |
| DSA-AUTH-003 | P1 | HAPPY | Guest chưa auth và draft local | Soạn mã rồi đăng nhập theo in-context flow | Giữ buffer theo policy rõ ràng; không tự upload guest code hoặc mất route |
| DSA-AUTH-004 | P0 | BAD | Guest/anonymous | Gọi enroll/submit/status của job cần tài khoản | Server từ chối; không tạo job/quota receipt/result trái quyền |
| DSA-AUTH-005 | P0 | BAD | Learner B biết ID resource của A | Đọc/sửa/list draft/job/submission/progress của A | Từ chối object-level access cả callable và Rules; không lộ code/verdict của A |
| DSA-AUTH-006 | P0 | BAD | Missing/invalid/expired App Check token ở production được duyệt | Gọi protected callable bằng direct request | Từ chối đúng backend; không bypass qua UI flag hoặc public SDK config |
| DSA-AUTH-007 | P0 | BAD | Đã đăng nhập nhưng role/account bị revoke | Gọi action/retry sau revocation | Kiểm authority hiện hành trước mutation/provider I/O; fail closed không dùng cached grant |
| DSA-AUTH-008 | P0 | BAD | Request thêm forged uid/role/verdict hoặc invalid shape | Gửi unknown fields/oversize từ direct client | Strict server validation; không nhận actor hoặc trusted fields từ client |
| DSA-AUTH-009 | P0 | RECOVERY | Request A đang pending rồi chuyển account B | Chuyển nhanh account, đợi response cũ | Không render/apply dữ liệu A vào B; không ghi dưới UID mới từ snapshot cũ |
| DSA-AUTH-010 | P0 | RECOVERY | Session hết hạn trong lúc save/submit | Re-auth rồi reconcile bằng request identity | Buffer giữ được; không duplicate dispatch; quyền được recheck trước retry |

## DRAFT — Local/cloud draft và recovery

Environment: `LOCAL_BROWSER+EMU`. Source/test mapping: `apps/web/src/features/workspace/useLocalDraft.ts; drafts.ts; CloudDraftControls.tsx; tests/unit/workspace-drafts.test.ts; tests/e2e/workspace.spec.ts`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-DRAFT-001 | P0 | HAPPY | A, bài v1, Python | Soạn mã; đợi autosave; refresh | Khôi phục đúng source và namespace; status local/cloud phản ánh đúng persistence point |
| DSA-DRAFT-002 | P0 | HAPPY | Hai bài, bốn editing languages và A/B | Đổi bài/ngôn ngữ/account qua lại | Mỗi buffer độc lập; không lẫn source/starter hoặc lộ dữ liệu account khác |
| DSA-DRAFT-003 | P0 | HAPPY | Cloud revision n và owner A | Save snapshot rồi edit tiếp trong pending và reload | Cloud lưu snapshot đã bấm; local mới giữ được; success chỉ sau ack |
| DSA-DRAFT-004 | P0 | BAD | Storage.getItem/setItem bị SecurityError hoặc quota full | Mở workspace rồi nhập mã | Workspace còn dùng được với fallback; buffer giữ; thông báo save failure đúng, không crash |
| DSA-DRAFT-005 | P0 | BAD | Stored JSON corrupt/oversize/invalid revision | Hydrate workspace | Reject dữ liệu invalid; không crash; không overwrite bản recovery hợp lệ |
| DSA-DRAFT-006 | P0 | BAD | Hai tab cùng revision và sửa khác nhau | Autosave đồng thời rồi reload từng tab | Không mất buffer mỗi tab; conflict rõ, không khẳng định CAS localStorage atomic |
| DSA-DRAFT-007 | P0 | BAD | Cloud revision thay đổi bởi thiết bị khác | Save bằng expected revision cũ | Không overwrite remote; giữ cả hai snapshot; cho compare/reconcile rõ ràng |
| DSA-DRAFT-008 | P1 | BAD | Double save/reset/load; pending request | Click lặp hoặc đổi route khi pending | Không duplicate write; reset có backup/undo; stale callback không đổi màn mới |
| DSA-DRAFT-009 | P0 | RECOVERY | Network fail/permission error trong cloud save | Khôi phục mạng và retry hoặc load latest | Phân biệt transient/terminal; không bắt reload gây mất code; không báo saved khi chưa ack |
| DSA-DRAFT-010 | P0 | RECOVERY | Đóng tab trước debounce, pagehide, refresh sau crash | Reopen và chọn restore/undo | Recovery copy hoạt động theo policy; show conflict nếu remote/local khác; giữ edit mới nhất có thể phục hồi |

## RUN — Run public/custom cases

Environment: `STAGING+APPROVED_RUNNER`. Source/test mapping: `functions/src/index.ts; packages/contracts/src/index.ts; packages/domain/src/execution.ts; apps/web/src/features/ReferenceProblem.tsx`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-RUN-001 | P0 | HAPPY | Approved runtime và published authored problem | Run correct candidate trên public case | Actual isolated execution; output/time trạng thái từ provider; không tăng solved |
| DSA-RUN-002 | P0 | HAPPY | Custom input hợp lệ của bài | Run custom case rồi đổi case | Kết quả gắn đúng source/input/problem/runtime snapshot; output chỉ public/custom |
| DSA-RUN-003 | P0 | HAPPY | Mỗi runtime enabled có wrapper và version pin | Run known correct/incorrect candidate từng runtime | Runtime IDs/version thực khớp capability; contract/cross-runtime parity được kiểm |
| DSA-RUN-004 | P0 | BAD | Runner unavailable hoặc capability mismatch | Run qua UI và direct API | Không dispatch/canned verdict; báo capability thật; buffer còn; không nhận Accepted |
| DSA-RUN-005 | P0 | BAD | JSON sai, wrong types, nested quá sâu, boundary values | Gửi custom input trực tiếp vượt giới hạn | Server validate bounds; no resource blowup; lỗi actionable theo problem policy |
| DSA-RUN-006 | P0 | BAD | Source rỗng/whitespace/oversize hoặc unsupported runtime | Gửi direct createRun | Reject trước reservation/dispatch theo contract; không silent fallback sang runtime khác |
| DSA-RUN-007 | P0 | BAD | Compile error/runtime exception | Run candidate có lỗi | Phân biệt learner error với infra error; diagnostics bounded, không lộ trusted internals |
| DSA-RUN-008 | P0 | BAD | Duplicate clicks/replay requestId/altered payload | Run đồng thời và replay | Một logical dispatch; đổi payload cùng key bị reject; quota/cost không cộng trùng |
| DSA-RUN-009 | P0 | RECOVERY | Provider timeout trước/sau nhận job, unknown receipt | Retry/reconcile với same logical request | Không blind re-dispatch; xác minh job receipt; trạng thái unknown/infrastructure rõ |
| DSA-RUN-010 | P0 | RECOVERY | Cancel đụng completion, route switch khi running | Cancel rồi chờ late event và mở lại | Terminal state monotonic; cancellation không giả thành công; result gắn đúng job snapshot |

## SUB — Submit, grading và history

Environment: `STAGING+APPROVED_RUNNER`. Source/test mapping: `functions/src/index.ts; packages/contracts/src/index.ts; packages/domain/src/execution.ts; apps/web/src/features/workspace/SubmissionHistory.tsx; firestore.rules`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-SUB-001 | P0 | HAPPY | Reviewed hidden suite và correct candidate | Submit rồi readback history trên phiên mới | Actual trusted grade Accepted; immutable source/test/runtime revision; chỉ owner đọc |
| DSA-SUB-002 | P0 | HAPPY | Known wrong variant lọt public examples | Submit hidden suite | Wrong Answer từ independent oracle; không Accepted chỉ vì examples pass |
| DSA-SUB-003 | P0 | HAPPY | History >20, timestamps có tie | Load nhiều trang rồi refresh | Stable cursor order; không mất/trùng item; owner/problem/version filter đúng |
| DSA-SUB-004 | P0 | BAD | Submit payload chứa customInput/verdict/ownerUid | Gọi direct API | Reject unknown/trusted fields; hidden suite chỉ server chọn |
| DSA-SUB-005 | P0 | BAD | Forged/unsigned callback hoặc wrong job/sourceHash | Gửi callback giả tới approved endpoint | Không ghi result/progress; security event sanitized; auth và snapshot binding bắt buộc |
| DSA-SUB-006 | P0 | BAD | Duplicate/out-of-order/late terminal events | Replay event và RUNNING sau EVALUATED | Một durable result; state không regression; không tăng solved/quota trùng |
| DSA-SUB-007 | P0 | BAD | Hidden test có input/expected bí mật và candidate in stdout | Kiểm API/UI/log/network/bundle | Không lộ hidden inputs/expected/raw hidden stdout hoặc private reference source |
| DSA-SUB-008 | P0 | BAD | Provider outage/malformed result | Submit rồi provider lỗi hoặc trả payload invalid | FAILED_INFRA/unknown rõ; không gán Wrong Answer cho infra; không mint evidence |
| DSA-SUB-009 | P0 | RECOVERY | Mất mạng sau terminal commit | Reload/retry same request; đọc history | Reconcile một submission; no duplicate billing/result; durable ack có readback |
| DSA-SUB-010 | P0 | RECOVERY | Đổi account/problem khi next page đang tải | Hoàn tất response cũ rồi mở history mới | Không append stale rows/cursor; không lộ previous owner's submission |

## SEC — Sandbox và abuse

Environment: `APPROVED_DISPOSABLE_RUNNER`. Source/test mapping: `docs/code-execution-security.md; packages/domain/src/execution.ts; future runner adapter and threat fixtures`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-SEC-001 | P0 | HAPPY | Provider approved, disposable target, limits pin | Chạy benign known fixtures từng runtime | Candidate chỉ chạy trong isolation; host/Firebase credentials không có trong sandbox |
| DSA-SEC-002 | P0 | HAPPY | Hai independent learner jobs | Chạy đồng thời với unique nonce files | Kết quả đúng job; không cross-job data/resource leakage |
| DSA-SEC-003 | P0 | HAPPY | Quota reservation và global caps được duyệt | Submit trong hạn mức rồi reconcile | Reservation/settlement idempotent; bounded concurrency; không vượt cost ceiling |
| DSA-SEC-004 | P0 | BAD | Loop/recursive runaway | Chạy hostile fixture trong approved sandbox | CPU/wall timeout enforced; cleanup; API/event loop và job khác còn hoạt động |
| DSA-SEC-005 | P0 | BAD | Memory allocation/process fork/output flood | Chạy resource-abuse fixtures | Memory/process/output/file bounds enforced; no host instability or unbounded logs |
| DSA-SEC-006 | P0 | BAD | Candidate đọc env/metadata/private net/Internet | Chạy exfiltration/SSRF fixtures | Không secret/metadata/internal network; outbound theo deny policy; có actual evidence |
| DSA-SEC-007 | P0 | BAD | Candidate path traversal/symlink/host filesystem access | Đọc/ghi ngoài workspace isolation | Không chạm host/shared files; sanitized result; no persistent cross-job artifacts |
| DSA-SEC-008 | P0 | BAD | Many identities, concurrent replay và quota exhaustion | Stress approved small capped dataset | Per-user/global limits enforced server-side; idempotent reservations; không bypass bằng UID mới |
| DSA-SEC-009 | P0 | RECOVERY | Worker killed giữa run, malformed output hoặc orphan job | Reconcile và cleanup theo bounded retry | Không fake verdict; orphan resources thu hồi; quota outcome không charge/release trùng |
| DSA-SEC-010 | P0 | RECOVERY | Kill switch/revocation trong queue và running job | Disable execution rồi thử dispatch/retry | Chặn new I/O theo policy; reconcile in-flight; không replay unknown receipts sau rollback |

## PROG — Progress, bookmark và resume

Environment: `EMU+STAGING+APPROVED_RUNNER`. Source/test mapping: `functions/src/progress.ts; packages/domain/src/progress.ts; apps/web/src/features/Progress.tsx; DsaRoadmap.tsx; BookmarkButton.tsx; firestore.rules`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-PROG-001 | P0 | HAPPY | Trusted Accepted Submit đầu tiên cho bài v1 | Commit result rồi reload progress/roadmap/history | Solved một lần, owner/version đúng; projection atomic hoặc có reconciliation chứng minh |
| DSA-PROG-002 | P1 | HAPPY | Self-reported topic status và resume destination hợp lệ | Đổi status/đọc lesson rồi refresh | Status/resume durable, ghi rõ self-reported; không tạo verified mastery |
| DSA-PROG-003 | P1 | HAPPY | Reference seeded ở demo và owner A | Star/unstar rồi refresh và mở account saved | Saved phản ánh ack; Rules owner check; không nhận success trước write hoàn tất |
| DSA-PROG-004 | P0 | BAD | Run pass, wrong answer hoặc unavailable | Kiểm progress sau từng outcome | Không tăng solved/streak/verified prerequisite từ non-Accepted Submit |
| DSA-PROG-005 | P0 | BAD | Client ghi trực tiếp progress/verdict hoặc forged VERIFIED status | Gọi Rules/callable trực tiếp | Server-only evidence được bảo vệ; enum strict; không giả mastery |
| DSA-PROG-006 | P0 | BAD | Repeated Accepted, duplicate event hoặc job retry | Replay completion nhiều lần | Một unique solved contribution; counters/daily activity không double count |
| DSA-PROG-007 | P1 | BAD | Invalid bookmark slug/resume path hoặc crafted external path | Write/call trực tiếp | Reject unknown/unsafe destination; không open redirect hoặc fake saved item |
| DSA-PROG-008 | P0 | BAD | Missing/stale/partial data hoặc query permission denied | Load dashboard/roadmap | Không hiển thị unknown thành zero/healthy; giữ self-report và verified riêng |
| DSA-PROG-009 | P0 | RECOVERY | Result commit/projection failure ở giữa transaction/job | Replay reconciliation rồi readback | Không mất Accepted; no double progress; có operator-visible repair state |
| DSA-PROG-010 | P1 | RECOVERY | Timezone đổi, DST/midnight boundary, roadmap version mới | Đọc activity/streak/resume theo frozen policy | Đúng ngày/timezone và unique activity; policy thay đổi không rewrite lịch sử ngầm |

## PUB — Studio author/review/publish

Environment: `EMU+STAGING`. Source/test mapping: `functions/src/studio.ts; studio-core.ts; packages/domain/src/studio.ts; apps/web/src/studio/PublicContent.tsx; ContentView.tsx; tests/integration/studio.test.ts`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-PUB-001 | P0 | HAPPY | DSA editor/reviewer/publisher độc lập | Create draft → save → review → approve → publish | Roles enforced; immutable publication/audit; learner mở đúng version/content |
| DSA-PUB-002 | P0 | HAPPY | Published lesson/challenge dependency v1 | Publish roadmap rồi đổi dependency thành v2 | Roadmap pin reviewed version; không âm thầm upgrade linked evidence |
| DSA-PUB-003 | P1 | HAPPY | VI/EN content bản dịch có review | Mở public reader từng locale và deep link version | Đúng locale/title/examples/links; fallback rõ khi locale chưa có |
| DSA-PUB-004 | P0 | BAD | Author tự review/publish hoặc role ngoài DSA | Gọi privileged command trực tiếp | Deny segregation/scope violation; không cập nhật public projection |
| DSA-PUB-005 | P0 | BAD | Missing content/test policy/runtime readiness | Yêu cầu publish/enable runnable | Không quảng bá grading-ready; error theo missing prerequisites; draft vẫn lưu được |
| DSA-PUB-006 | P0 | BAD | Cycle/dangling/unpublished dependencies hoặc duplicate IDs | Validate roadmap rồi review/publish | Server chặn graph invalid và stale/unreviewed dependency |
| DSA-PUB-007 | P0 | BAD | Hai editor save revision cũ, altered receipt replay | Save/publish đồng thời | CAS/idempotency đúng; giữ input local; không overwrite hoặc double publish |
| DSA-PUB-008 | P0 | BAD | Revoked role trong pending command/unknown hidden fields | Revoke rồi retry; nhét private test data vào public schema | Fresh permission check; hidden fields không lọt public content/bundle |
| DSA-PUB-009 | P0 | RECOVERY | Publish/unpublish timeout sau commit | Retry same request rồi đọc projection/history | Một outcome durable; revision/history nhất quán; không bỏ audit |
| DSA-PUB-010 | P0 | RECOVERY | Restore old version khi learner có draft/submission v2 | Restore publication rồi mở immutable v2 link | Old evidence vẫn đọc theo quyền/version; không xóa drafts/results hoặc đổi suite v2 |

## UX — UI, accessibility và product language

Environment: `LOCAL_BROWSER+STAGING`. Source/test mapping: `apps/web/src/features/DsaRoadmap.tsx; ReferenceProblem.tsx; Practice.tsx; apps/web/src/i18n.tsx; .ai/templates/product-content-review.md`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-UX-001 | P1 | HAPPY | Viewport 390/768/1280; VI/EN; light/dark | Đi hết list → drawer → workspace → history | Không page overflow/CTA bị che; đọc và thao tác chính reachable |
| DSA-UX-002 | P1 | HAPPY | Keyboard-only, focus visible và dialog | Tab/Enter/Escape; shortcut Run/Submit; mobile pane navigation | Logical focus/restore; visible labels và accessible names khớp; không keyboard trap |
| DSA-UX-003 | P1 | HAPPY | Thông báo saving/failed/accepted/self-reported | Review in-context inventory tám Human Interface principles | Purpose/Agency/Responsibility/Familiarity/Flexibility/Simplicity/Craft/Delight có evidence từng state; copy khớp durable outcome |
| DSA-UX-004 | P1 | BAD | 200% zoom/large text/long title và translated text | Duyệt roadmap/table/workspace/status | Không mất nội dung hoặc control; wrapping/read order dùng được; không dựa màu/icon đơn độc |
| DSA-UX-005 | P1 | BAD | Screen reader và repeated dynamic updates | Kiểm role/live regions/field errors/table headings | Announce đúng một lần khi phù hợp; liên kết error tới field; no competing repeated status |
| DSA-UX-006 | P1 | BAD | IME composing/Ctrl/Cmd+Enter hoặc shortcut collision | Compose text rồi nhấn shortcut; pending action | Không submit nhầm hoặc duplicate; shortcut conflict-safe và hướng dẫn rõ |
| DSA-UX-007 | P1 | BAD | Reduced motion và rapid route/modal toggles | Đổi prefers-reduced-motion, mở/đóng liên tục | Không animation cản thao tác; cleanup timers/listeners; focus ổn định |
| DSA-UX-008 | P0 | BAD | Unavailable/timeout/conflict/permission denied/success copy | Đối chiếu text với request và persistence readback | Không báo saved/graded/solved sai; có recovery thật; terminal error không retry vô ích |
| DSA-UX-009 | P1 | RECOVERY | Monaco worker/CDN/editor load lỗi | Chuyển fallback textarea, tiếp tục soạn rồi reload | Không mất buffer; editor usable; loading kết thúc và không kẹt màn |
| DSA-UX-010 | P1 | RECOVERY | Network mất rồi locale/theme/mobile keyboard đổi | Tiếp tục hành trình và restore session view | Draft còn; messages đúng locale/state; active controls không bị keyboard/safe-area che |

## PERF — Hiệu năng và độ ổn định

Environment: `LOCAL_BROWSER+APPROVED_PRODUCTION_CONTROLLED_LOAD`. Source/test mapping: `apps/web/src/features/CodeEditor.tsx; features/workspace/*; apps/web/src/studio/PublicContent.tsx; functions/src/progress.ts; future execution orchestration`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-PERF-001 | P1 | HAPPY | Hardware/network fixture và budgets được chốt | Đo cold/warm list/workspace/editor ready | Số đo có method/candidate; đáp ứng budgets được duyệt; provider latency tách UI |
| DSA-PERF-002 | P1 | HAPPY | Catalog 450 và history nhiều trang synthetic | Profile search/filter/scroll/query counts | Query bounded, pagination đúng; không N+1 hoặc download private/full suites |
| DSA-PERF-003 | P0 | HAPPY | Load concurrency trong approved caps | Đo queue delay/run/submit p50/p95 và quota | Không vượt budget/caps; response và error có backpressure; không bịa percentile |
| DSA-PERF-004 | P1 | BAD | 50 route/language/account open-close cycles | Measure models/workers/subscriptions/timers qua từng cycle | Không tăng tuyến tính resource; cleanup sau unmount; stale result không apply |
| DSA-PERF-005 | P0 | BAD | Mạng chậm/packet failure/dependency outage | Run save/load/submit dưới fault injection | Timeout/retry bounded với backoff; không busy poll hoặc request storm |
| DSA-PERF-006 | P0 | BAD | Burst duplicate requests từ nhiều users | Load approved capped fixtures | Idempotency/quota transaction chịu contention; no cross-user starvation/billing overrun |
| DSA-PERF-007 | P1 | BAD | Input/source/output ở max boundary | Measure parse/render/autosave latency và memory | Bounds enforced; event loop/UI không treo; cloud không ghi từng keystroke |
| DSA-PERF-008 | P1 | BAD | History/content listener bị mount lặp | Navigate rapidly với throttled response | Unsubscribe/abort/ignore đúng scope; số reads/polls bounded; no duplicate row accumulation |
| DSA-PERF-009 | P0 | RECOVERY | Cold start/worker restart/provider 429 | Resume queue và request statuses | Không double dispatch; bounded retry; backlog/cost có operator visibility |
| DSA-PERF-010 | P0 | RECOVERY | Overload rồi dependency hồi phục | Giảm traffic, reconcile outstanding jobs | Hết backlog theo measured capacity; không retry đồng loạt; không mất terminal result |

## OPS — Release, observability và rollback

Environment: `APPROVED_PRODUCTION_CONTROLLED+READ_ONLY_PRODUCTION`. Source/test mapping: `scripts/release-gate.mjs; firebase.json; docs/requirements-matrix.md; docs/provider-readiness.md; docs/code-execution-security.md`.

| ID | P | Type | Setup | Action | Expected |
| --- | --- | --- | --- | --- | --- |
| DSA-OPS-001 | P0 | HAPPY | Frozen source/candidate manifest và approved release scope | Chạy đủ applicable gates, fresh final review và readback artifact | Evidence current cùng candidate/environment; build/Hosting không thay provider assurance |
| DSA-OPS-002 | P0 | HAPPY | Production được duyệt cấu hình/Auth/App Check/runner đã duyệt | Readback settings và synthetic user journey | Region/runtime/capability/budget đúng authority; actual E2E tách local/mock evidence |
| DSA-OPS-003 | P0 | HAPPY | Telemetry correlation và alerts cấu hình | Inject lỗi có kiểm soát ở production được duyệt | Trace job/request lifecycle; alerts tới cơ chế được duyệt; logs không chứa source/secret/PII |
| DSA-OPS-004 | P0 | BAD | P0/P1 fail, NOT_RUN/stale hoặc hash mismatch | Chạy release qualification | NOT_READY; không sửa gate thành unconditional pass hay dùng báo cáo cũ |
| DSA-OPS-005 | P0 | BAD | Frontend/config lẫn demo và production endpoint | Inspect bundle/network/env readback | Chặn release mismatch; synthetic fixtures không ghi live project; secret không ở VITE/bundle |
| DSA-OPS-006 | P0 | BAD | Missing billing/secret/provider authority hoặc vượt spend cap | Thử activation/preflight theo policy | Fail closed; không tự bật billing/IAM/API hoặc mua provider để pass |
| DSA-OPS-007 | P0 | BAD | Retention/deletion yêu cầu và sensitive diagnostics | Review data map, logs, APIs, export/deletion fixtures | Policy xác định; không xóa dữ liệu thật tự động; logs/redaction/ACL có evidence |
| DSA-OPS-008 | P0 | BAD | Mixed old/new frontend/API/rules/runtime versions | Rolling deploy ở production được duyệt với old client | Backward compatibility; không mất old drafts/history; unsupported state rõ ràng |
| DSA-OPS-009 | P0 | RECOVERY | Rollback giữa queue và in-flight jobs | Disable dispatch, reconcile, rollback compatible artifacts | Không replay unknown jobs hoặc xóa durable evidence; old client còn đọc được |
| DSA-OPS-010 | P0 | RECOVERY | Backup/restore drill ở disposable target | Restore đúng snapshot rồi verify owner/projection/content versions | RPO/RTO theo target được duyệt; no live destructive restore; audit/readback đủ |
