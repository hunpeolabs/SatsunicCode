# SATSCODE-RECAPTCHA-RISK-v1 — nghiên cứu và plan

Ngày: 2026-10-12. Trạng thái: **PROPOSED — chưa được duyệt triển khai**.
Phạm vi hiện tại: nghiên cứu, thiết kế và prototype độc lập. Không sửa ứng dụng, gọi assessment thật, bật billing, thay đổi IAM, cấu hình provider hay deploy.

## 1. Quyết định đề xuất

Dùng **reCAPTCHA Enterprise score-based cho kiểm tra ngầm theo thao tác**, kết hợp **policy-based challenge cho xác minh bổ sung**. Giữ App Check hiện có như một lớp độc lập. Người đọc nội dung, học bài, chuyển trang và gõ nội dung không thấy popup CAPTCHA. Chỉ thao tác gửi có rủi ro mới cần xác minh.

V3 mà bạn nhớ đúng là chạy ngầm, nhưng bản score-based tự nó không có thử thách. Policy-based challenge đáp ứng phần chỉ thách thức khi cần. Google còn có Universal key/Policy Engine mới hơn, hiện được tài liệu gắn **Preview**; chưa chọn làm phụ thuộc cho v1. So sánh này được kiểm tra qua tài liệu chính thức ngày 2026-10-12, không suy ra từ tên sản phẩm.

Không thể hứa “không ảnh hưởng trải nghiệm” tuyệt đối: có độ trễ mạng và khả năng nhận diện nhầm. Mục tiêu là không thêm bước tương tác vào luồng ít rủi ro, giữ nội dung và đo mức gián đoạn trước khi mở rộng.

| Phương án | Trải nghiệm | Quyết định |
| --- | --- | --- |
| Checkbox v2 | Bắt tương tác ở luồng bình thường | Không chọn |
| V3 / Enterprise score-only | Không có puzzle; cần tự xử lý điểm rủi ro | Dùng cho đánh giá ngầm |
| Policy-based challenge | Google quyết định thách thức theo ngưỡng | Dùng khi cần xác minh bổ sung |
| App Check Enterprise | Chứng thực ứng dụng, không cung cấp popup giải challenge | Giữ nguyên lớp hiện có |
| Universal/Policy Engine | Chính sách linh hoạt; Preview, thêm thay đổi tích hợp mạng | Để sau, đánh giá riêng |

## 2. Repository Intelligence Brief và bằng chứng hiện tại

- HEAD: `d72dfb0605416752da8590206e33a932a673e9c0`. Worktree có nhiều WIP của task khác; không phải baseline sạch.
- Gate đã chạy; cả CodeGraph và CocoIndex health check pass nhưng metadata stale. Đã thử incremental refresh một lần; gate vẫn **DEGRADED**. Không coi index là bằng chứng đầy đủ về impact.
- Thứ tự tra cứu: CodeGraph structural query → CocoIndex semantic query → `rg` và đọc source có giới hạn. Không cài hoặc nâng cấp tool.
- CodeGraph tìm được các bề mặt community/support và luồng gọi; CocoIndex dẫn tới `docs/provider-readiness.md`. Tài liệu readiness là lịch sử, không chứng minh cấu hình cloud hiện tại.
- Shared context `.ai/context/repository-map.md`, `architecture.md` là placeholder. Kết luận kỹ thuật dưới đây dựa vào source, không điền giả các TODO.
- Cuối phiên phát hiện 5 file baseline thay đổi song song: community API, progress backend, Functions index và Firestore rules/indexes. Đã đọc lại wrapper Community, App Check options và catch-all rules: các điểm plan dựa vào còn đúng; API progress nay re-export từ learner module, ngoài scope v1. Không chỉnh các thay đổi đó. Trước triển khai phải freeze candidate mới và đọc lại dependency/approval evidence; plan không phải chứng nhận cho toàn bộ WIP đang chuyển động.

| Source đã đọc | Quan sát đã xác minh | Ý nghĩa với plan |
| --- | --- | --- |
| `apps/web/src/firebase.ts:35` | Có `ReCaptchaEnterpriseProvider`, tự refresh khi có site key và môi trường production | Không thêm một App Check initializer thứ hai |
| `functions/src/community.ts:40`, `functions/src/index.ts:14`, `functions/src/studio-core.ts:21` | Callable enforce App Check ngoài emulator | CAPTCHA không thay thế hoặc tắt enforcement |
| `functions/src/community.ts:165` | `runCommunity`: auth, validate, receipt, fingerprint, transaction; quota 30 thay đổi/giờ, moderation 120 | Xác minh trước side effect, giữ idempotency và quota hiện có |
| `apps/web/src/features/community/api.ts:25` | `changeCommunity` giữ requestId theo UID + digest khi retry | Giữ nguyên requestId qua challenge và timeout |
| `packages/contracts/src/community.ts:134` | Request dùng Zod strict discriminated union | Tách security envelope trước domain parse; không bỏ strict validation |
| `apps/web/src/features/community/shared.tsx:56` | `Dialog` dùng `showModal()` và `onClose` gọi callback | Google overlay có nguy cơ bị top layer che; không đóng form bằng callback thông thường |
| `apps/web/src/features/community/community.css:572` | Modal có nền mờ 3px, token light/dark | Dùng cùng ngôn ngữ thiết kế, không thiết kế lại shell |
| `apps/web/src/features/community/Forms.tsx:131,572` | Gửi review/salary từ bước cuối, chỉ đóng khi save thành công | Chèn bảo vệ vào lần gửi cuối, không vào Next hoặc preview |
| `apps/web/src/features/community/CompanyProfile.tsx:258` | Upload logo trước gửi profile | Upload là side effect riêng, cần bảo vệ riêng |
| `functions/src/community.ts:736` | Upload kiểm tra owner, ảnh và quota 10/giờ | Giữ các kiểm tra, token upload không dùng lại cho profile |
| `functions/src/index.ts:100` | Runner/assistant chưa hoạt động thật, có fail-closed | Không quảng bá CAPTCHA là kích hoạt AI/runner |
| `apps/web/src/session.tsx`, `google-one-tap.ts` | Google sign-in và session được quản lý riêng | Client CAPTCHA không chứng minh đã bảo vệ endpoint đăng nhập Google |

Stack được nhận diện: React 19, TypeScript 7, Vite 8, Firebase JS 12, Functions Node 22, Firestore/Storage, npm workspaces; Vitest, Playwright, axe. Profile áp dụng khi triển khai: `typescript-javascript`, `web-app`, `api`, `product-content`, `visual-design`; kiểm tra privacy/security theo source. Không đổi dependency hàng loạt.

## 3. Phạm vi rollout đề xuất

| Bề mặt | Chính sách v1 |
| --- | --- |
| Đọc homepage, roadmap, lesson, company/review/salary công khai | Không action assessment, không popup mới |
| Gõ form, Next, preview, thao tác với code local | Không CAPTCHA |
| `saveReview` với `draft:false`, `saveSalary`, `report`, `suggestCompanyProfile` | Đánh giá ngầm ở lần gửi, xác minh bổ sung nếu rủi ro |
| `uploadCompanyLogo` trong luồng đề xuất công ty | Đánh giá trước storage write; giới hạn và owner check giữ nguyên |
| Rút đóng góp, xóa logo chưa gửi, sửa draft, progress | Không thêm puzzle v1; giữ auth/quota/rules hiện có |
| Google One Tap/sign-in | Giữ luồng hiện tại; tích hợp Auth-level anti-abuse cần plan riêng |
| Learner support, project submission, AI, runner, Studio management | Candidate phase 2, sau khi có readiness và impact review riêng |

CAPTCHA không cho phép publish trực tiếp: review, salary và company vẫn qua moderation như hiện tại. Không sửa quyền hoặc vòng đời nghiệp vụ. V1 bảo vệ các endpoint ghi đã liệt kê; không tuyên bố chống scraping toàn bộ public reads.

## 4. Luồng trải nghiệm

```mermaid
flowchart TD
    A[Người dùng bấm Gửi] --> B[Validate form và chụp intent]
    B --> C[Lấy token score ngầm]
    C --> D[Backend xác thực, validate, quota, đánh giá]
    D -->|Ít rủi ro| E[Transaction ghi một lần]
    D -->|Cần xác minh| F[Popup giữa màn hình, nền mờ]
    F --> G[Google xác minh theo policy]
    G --> H[Backend kiểm tra token mới và intent cũ]
    H --> E
    F -->|Đóng| I[Quay lại form, giữ nội dung]
    C -->|Mạng hoặc provider lỗi| J[Giữ nội dung, cho thử lại]
    H -->|Không đạt hoặc hết hạn| J
    E --> K[Thông báo kết quả nghiệp vụ đã được xác nhận]
```

1. Người dùng bấm CTA hiện có. Validate form trước; không tốn assessment cho form còn thiếu trường.
2. Chụp một intent bất biến gồm UID, action, requestId, nội dung hợp lệ, revision. Gửi token ngầm cùng callable hiện có. Trong lúc chờ chỉ CTA pending; không có modal kiểm tra ngầm.
3. Backend quyết định. Luồng ít rủi ro vẫn một business callable, không thêm endpoint preflight bắt buộc.
4. Nếu cần xác minh, trả lỗi có details typed `CHALLENGE_REQUIRED` và attempt ID ngẫu nhiên. Chưa ghi contribution hay gọi storage side effect. Metadata bảo vệ riêng được phép ghi.
5. Popup giải thích ngắn, nút “Xác minh và gửi” kích hoạt policy-based integration được Google hỗ trợ. Có thể Google tự cho qua mà không có puzzle; không ép thêm checkbox.
6. Token mới gửi lại **cùng requestId và payload**. Backend xác minh rồi commit một lần; popup tự đóng, dùng thông báo “đã gửi, đang chờ duyệt” hiện có.
7. Đóng popup hủy intent đang chờ, không gửi ngầm sau đó. Nội dung vẫn trong bộ nhớ của form, không tuyên bố đã lưu lên cloud hoặc an toàn sau khi reload.
8. Lần gửi timeout có kết quả chưa rõ phải đọc/replay receipt cùng requestId; không tạo requestId mới hoặc báo “chưa gửi” khi chưa biết.

## 5. Thiết kế popup và trạng thái

Prototype: `docs/design/recaptcha-risk-v1.html`. Đây là bản minh họa tương tác độc lập, không tải Google script, không có challenge thật và không gửi dữ liệu.

- Popup ở giữa viewport: rộng tối đa 440px, mobile `calc(100vw - 32px)`, padding 24px desktop/20px mobile, radius 14px, CTA cao tối thiểu 44px. Nội dung dài được cuộn trong vùng khả dụng `100dvh`.
- Giữ Inter/system stack, navy `#111c35`, blue `#163cff`, token light/dark hiện có. Overlay navy trong suốt và blur 3–4px; fallback chỉ dim khi backdrop-filter không có.
- Tiêu đề: **“Xác minh để gửi”**. Mô tả: **“Hoàn thành bước xác minh để gửi nội dung. Phần đang nhập vẫn được giữ.”** Không gọi người dùng là bot.
- CTA: **“Xác minh và gửi”** / **“Verify and send”**. Secondary: **“Quay lại”** / **“Back”**. Nút X có accessible name **“Đóng xác minh”** / **“Close verification”**.
- Đang xác minh: **“Đang xác minh…”**; sau token đang commit: **“Đang gửi…”**. Hai trạng thái khác nhau; không báo success chỉ vì Google callback thành công.
- Mạng/provider: **“Chưa kết nối được bước xác minh. Phần đang nhập vẫn ở đây.”** + **“Thử lại”**. Offline: **“Bạn đang mất kết nối. Kết nối lại để gửi.”**
- Hết hạn: **“Bước xác minh đã hết hạn. Xác minh lại để gửi.”** + **“Xác minh lại”**.
- Vượt quota/giới hạn abuse: **“Chưa thể gửi lúc này. Phần đang nhập vẫn ở đây. Thử lại sau.”** Không giữ nút retry vô hạn ở trạng thái chưa thể thành công; cooldown do server xác định.
- Auth hết hạn: quay lại form và gọi đường đăng nhập hiện có; không lặp CAPTCHA để sửa lỗi quyền.
- Có branding reCAPTCHA và liên kết Privacy/Terms của Google trong luồng. V1 giữ badge mặc định; nếu muốn giấu badge phải kiểm chứng hướng dẫn branding hiện hành và toàn bộ nơi có App Check, không chỉ popup.
- Keyboard: initial focus, Escape/Quay lại, restore focus đúng CTA, live status và lỗi; không giam focus ngoài iframe Google. VoiceOver/NVDA là gate riêng, axe không thay thế screen reader.
- Không toast success riêng sau xác minh, không countdown tự đóng, không hiệu ứng ăn mừng. Reduced motion bỏ animation; background form không nhận tương tác khi challenge đang mở.

### Giới hạn quan trọng về popup Google

App kiểm soát **khung giải thích và nền mờ**; Google kiểm soát iframe, puzzle, lựa chọn audio khi có và vị trí overlay của họ. Không hứa puzzle sẽ nằm hoàn toàn trong card 440px hoặc tự vẽ lại ảnh của Google. Tài liệu policy integration công bố cách bind vào button, không công bố API tùy biến toàn bộ modal/challenge-open lifecycle.

**Gate S0 bắt buộc:** thử trên staging key thực để chọn cách phối hợp overlay. Native `showModal()` của form có thể che overlay được Google chèn ở body. Candidate là tạm suspend top layer của form nhưng giữ component/data mounted, tách internal suspension khỏi `onClose`, và dùng host phù hợp với provider. Không dùng z-index như cách chữa top layer; không di chuyển iframe, query vào DOM riêng của Google, hoặc áp focus trap cứng làm challenge không bấm được. Việc tạm suspend cũng không được làm Google iframe inert hoặc bị aria-hidden.

Chỉ chốt host sau khi chứng minh center/blur, keyboard, Escape, audio, screen reader, Safari/mobile. Nếu SDK không hỗ trợ trải nghiệm này một cách ổn định, giữ `NOT_VERIFIED` và xin duyệt delta thiết kế; không ship bản giống mockup nhưng mất khả năng hoàn thành challenge.

## 6. Kiến trúc và điều kiện backend

Ba loại key riêng theo mục đích: (1) App Check SCORE đã có, (2) action SCORE mới, (3) POLICY_BASED_CHALLENGE mới. Tách staging/production, domain allowlist và chính sách action. Không thay App Check key bằng challenge key; không xem App Check token là điểm rủi ro của từng thao tác. Kiểm chứng cùng tồn tại SDK và chi phí tại S0.

`protection` là security envelope additive, có `stage: score|challenge`, token, attemptId khi cần. Tách duy nhất field đã định nghĩa khỏi command, sau đó dùng domain schema strict hiện có; unknown field vẫn bị từ chối. Tính fingerprint trên command nghiệp vụ **không gồm token/attemptId**, giữ chính xác Zod output + JSON serialization hiện có để receipt cũ vẫn khớp; không đưa thuật toán canonicalization mới vào v1. Action provider được map từ callable/domain action tại server, không tin tên action, score hoặc “passed” do browser khai báo. Ví dụ: `community_review_send`, `community_salary_send`, `community_report_send`, `community_company_send`, `community_logo_upload`.

Thứ tự đề xuất:

1. Enforce App Check → auth/availability/ownership và validate kích thước/schema → tra receipt theo UID + requestId và fingerprint. Receipt đã commit trả kết quả sau kiểm tra quyền, không bắt assessment lại.
2. Kiểm tra quota nghiệp vụ và limiter đánh giá ngắn hạn; lỗi quota không mở CAPTCHA. Limiter assessment chạy trước external I/O, dùng server time, multi-instance safe, giới hạn theo UID và tổng project. Không dựa vào bộ nhớ process.
3. Tạo assessment bằng attached service account có quyền tối thiểu. Có timeout, abort, bounded retries; không gọi Google bên trong Firestore transaction có thể chạy lại.
4. Kiểm tra `tokenProperties.valid`, key/project/hostname allowlist, action khớp expectedAction, thời gian token và verdict. Token là single-use, hết hạn sau hai phút theo Google; tạo khi bấm gửi, không cache token theo session.
5. Điểm thấp/đáng ngờ tạo attempt bound với UID, action, requestId, payload digest, revision, environment, policy version và expiry đề xuất 5 phút. Không lưu raw token, nội dung review, salary hay IP thô vào attempt/log.
6. Resume phải có attempt còn hạn và command không đổi. Thay payload, đổi account/logout, đổi revision hoặc action đều làm attempt không dùng được. Google `PASSED` vẫn cần auth/quota/ownership; không kiểm tra lại score cũ rồi buộc cùng người giải lặp vô hạn.
7. REST reference hiện dùng enum `PASSED`/`FAILED`/`NOCAPTCHA`; guide diễn giải ghi `PASS`/`FAIL`. Adapter phải theo version API/SDK thực tế, test fixture chính xác; unknown verdict fail-closed. `NOCAPTCHA` chỉ được chấp nhận khi token hợp lệ, score đạt policy resume và không có hard abuse signal.
8. Sau xác minh, tạo authorization bảo vệ nội bộ TTL ngắn bound intent; transaction đọc grant/attempt, receipt và quota hiện tại, consume atomically cùng domain writes. Hai request cạnh tranh chỉ một ghi. Receipt replay cho cùng command trả đúng kết quả; không dùng consumed grant cho command khác.
9. Storage upload có intent/digest riêng và phải được guard trước `savePrivateLogo`; dùng uploadId ổn định làm operation ID trong namespace upload, không áp schema requestId của contribution lên upload cũ. Giữ state `PENDING/READY/DELETED` và retry uploadId hiện có. Token upload và profile không tái sử dụng.

Không cấp “đã là người” vĩnh viễn cho UID và không dùng localStorage `captchaPassed=true`. V1 mỗi thao tác vẫn có kiểm tra ngầm; retry cùng intent đã xác minh không bắt giải lại. Khoảng miễn puzzle cho nhiều thao tác khác chỉ là candidate v2 có server TTL, scope và hạn mức riêng sau khi đo false positive. Người thật vẫn có thể cần xác minh lại nếu rủi ro mới xuất hiện; không hứa never-challenge.

**App Check caveat:** nếu App Check từ chối ở gateway, handler không chạy và popup action-level không thể cứu request. Không tắt enforcement để giải quyết. Đo/hiệu chỉnh ngưỡng App Check độc lập trong staging; nếu cần custom App Check provider phải duyệt delta kiến trúc riêng.

## 7. Risk policy, performance và privacy

- Khởi đầu ở **observe** trên staging/target đã duyệt, sau đó pilot ít action. Điểm `<0.3` là ngưỡng thử nghiệm cho step-up, không phải ngưỡng production đã chứng minh. Điểm trung gian giữ rate limit/moderation; không ban account chỉ từ một score.
- IP dùng chung, VPN, trình duyệt privacy, xử lý chậm hoặc dùng bàn phím không phải bằng chứng đủ để challenge/block. Kết hợp tín hiệu server và calibration; thiếu score do lỗi khác với score thấp.
- SDK loader một lần, reuse với App Check đúng cách, không chặn public render. Ưu tiên preload khi mở form bảo vệ, thực thi token khi gửi. Lazy load mất một phần context detection: đo trade-off này thay vì khẳng định vừa nhanh nhất vừa chính xác nhất.
- Chỉ collect signals cần thiết, không gửi nội dung salary/review, email, hoặc source code cho Google assessment. Nếu bật truyền IP/user-agent, dùng dữ liệu request đáng tin, không header proxy tùy ý; cập nhật privacy notice và retention có owner duyệt trước live.
- Metrics hữu hạn theo action/stage/outcome: challenge required rate, solved rate, abandonment, expiry, provider timeout, receipt replay, p50/p95 latency, số assessment. Không log token, PII, payload hoặc nhãn UID cardinality cao.
- Mục tiêu pilot đề xuất: ≥98% lượt gửi hợp lệ không cần giải puzzle; p95 thời gian bổ sung luồng ngầm ≤700ms trên backend warm ở vùng kiểm thử; không tăng public initial JS vì action SDK lazy. Đây là tiêu chí đo, **chưa phải kết quả**. Cold start báo riêng, phân nhóm browser/locale, không nhận diện “người thật” chỉ bằng score.
- Provider outage trong **enforce**: public read vẫn hoạt động; protected write fail-closed với nội dung còn giữ và retry chủ động. Trong **observe**, lỗi assessment mới chỉ được ghi unavailable; quyết định nghiệp vụ vẫn theo baseline đã duyệt, không coi unavailable là low risk. Không fail-open mode enforce để cải thiện conversion. Kill switch chỉ tắt **lớp mới** và quay về baseline App Check/quota đã duyệt; một rollback mode cần owner phê duyệt, không sửa enforcement gốc.

## 8. Plan file/function cụ thể sau khi duyệt

| File/module dự kiến | Thay đổi nhỏ nhất | Validation |
| --- | --- | --- |
| `apps/web/src/security/recaptcha.ts` mới | Loader singleton, token score, adapter policy button, timeout/cancel/session cleanup; không DOM hack | Loader race, StrictMode, stale callback, locale, SDK coexistence |
| `apps/web/src/security/VerificationHost.tsx` và CSS mới | Coordinator một intent, modal shell, trạng thái, focus restore; host theo kết quả S0 | Desktop/mobile, VI/EN, light/dark, keyboard, screen reader |
| `apps/web/src/features/community/shared.tsx` | Dialog suspension có kiểm soát nếu S0 cần; `useAction` phân biệt challenge/cancel/unknown outcome | Không reset form, không success toast khi cancel, giữ onClose hiện có |
| `apps/web/src/features/community/api.ts::changeCommunity` | Gắn score token, typed challenge handling, retry cùng requestId; receipt recovery | Không thêm protection vào business digest; double-click/logout |
| `apps/web/src/features/community/Forms.tsx` | Chỉ wire cuối luồng Review/Salary nếu wrapper chưa đủ | Không trigger ở Next/preview; ack vẫn bắt buộc |
| `apps/web/src/features/community/CompanyProfile.tsx` | Guard upload + final send, uploadId ổn định khi retry; không reupload chỉ vì CAPTCHA | Storage pending/ready/deleted, cancel giữa upload và profile |
| `CompanyDetail.tsx`, `CommunityContributions.tsx` | Verify report callers đi qua wrapper; giữ withdraw/appeal ngoài action map v1 | Reports và retry; không đổi moderation semantics |
| `apps/web/src/firebase.ts` | Chỉ export/reuse cấu hình App Check cần thiết; không init trùng | Key thiếu, key sai, production/emulator isolation |
| `packages/contracts/src/protection.ts` mới | Strict envelope, details enums, allowlisted action map | Unknown input/field/size/verdict rejected |
| `functions/src/recaptcha.ts`, `functions/src/protection.ts` mới | Assessment adapter, limiter, attempt binding/TTL, transaction consumption helpers | Forged/mismatched/replayed tokens, races, outage, quotas |
| `functions/src/community.ts::runCommunity`, `uploadCompanyLogo` | Guard trước side effect, receipt fingerprint độc lập token | Existing community integration + new failure cases |
| `firestore.rules` | Explicit deny client access nếu các collection bảo vệ chưa được deny bởi catch-all | Owner/other/anonymous đều không đọc/ghi attempt hoặc grant |
| Runtime config/IAM provider | Hai site keys, policy observe/enforce, action allowlist, domains, server service-account role, budgets | Staging readback; production setup phê duyệt riêng |
| `functions/package.json`, lockfile | Chỉ thêm client library Google chính thức nếu adapter S0 cần và scope được duyệt | Node22/CJS compatibility, audit, pin/version/license |
| `tests/unit/recaptcha.test.ts`, `tests/integration/recaptcha.test.ts`, `tests/e2e/recaptcha.spec.ts` mới | Test logic/failure meaningful, provider adapter mock tách live evidence | Không tự giải CAPTCHA, không dùng fake PASS để certify production |
| Docs provider/readiness + privacy/operations | Ghi đúng kết quả hiện tại, incident/rollback; không nâng lịch sử thành live proof | Review và artifact/source binding |

Public API thay đổi additive nhưng enforcing mới sẽ từ chối old client thiếu token. Triển khai observe backend trước → frontend tương thích → pilot → enforcement khi đã đo version adoption. Không miễn old client vô hạn. Rollback giữ compatibility parser, không xóa receipt/attempt để chữa retry. Collection mới không cần backfill; expiry được enforce theo server time ngay cả khi TTL cleanup chậm. TTL policy/index nếu phát sinh phải nằm trong delta-reviewed config scope.

## 9. Các mốc và điều kiện chấp nhận

| Mốc | Công việc | Điều kiện đi tiếp |
| --- | --- | --- |
| S0 — thử nghiệm giới hạn | Staging keys/domain, loader với App Check, Google thật, form dialog top layer, blur/focus/audio/mobile | Chứng minh supported integration; khóa host design. Nếu thiếu quyền/provider: BLOCKED_EXTERNAL, không mock thành PASS |
| S1 — local implementation | Envelope, adapter, guard Community/upload, prototype thành component | Typecheck/build, focused units, emulator, all negative cases, product-content review |
| S2 — staging calibration | Observe score, đặt threshold/policy, failure injection, provider valid/invalid readback | Không ảnh hưởng App Check, no replay/write bypass, UI thực và screen reader pass |
| S3 — limited production pilot | Phê duyệt target, billing ceiling, IAM/config, action scope, rollout và rollback | Current source/artifact matching, metrics, budgets và owner launch approval |

Test bắt buộc khi triển khai: low-risk không modal; high-risk modal; score không có do lỗi; token giả/sai site/action/domain/hết hạn/đã dùng; bỏ qua client gọi thẳng; `PASSED`/`FAILED`/`NOCAPTCHA`/unknown; payload/revision/account đổi; provider timeout; expired auth/App Check; quota; concurrent replay; commit thành công nhưng mất response; cancel và callback muộn; refresh/unmount/logout; upload thành công nhưng final submit bị challenge; focus và overlay native dialog; VI/EN, light/dark, 360/390/768/1280px, 200% zoom, reduced motion; Chrome/Firefox/WebKit và Safari iOS thật. Live provider manual challenge khác emulator contract tests.

Commands dự kiến: `npm run typecheck`, focused `vitest run`, community integration/rules trên **emulator disposable đã phối hợp ownership**, `npm run build`, focused Playwright + axe, release gates hiện có cho production. Không restart/reset runtime chung để lấy test PASS.

## 10. Billing, unknowns và phạm vi phê duyệt

Policy-based challenge yêu cầu project liên kết billing theo tài liệu Google. Pricing hiện hành công bố 10,000 assessment miễn phí theo phạm vi tổ chức/tháng, sau đó Premium $8 cho dải 10,001–100,000 và $0.001 mỗi assessment vượt dải. Đây là giá công khai, không phải xác nhận account đủ điều kiện hoặc hóa đơn SatsunicCode. Tính thêm App Check refresh, action score và challenge assessment: ví dụ 20,000 action assessments + 400 challenge assessments + A assessments App Check = 20,400 + A, chưa gồm Functions/Firestore/Storage. Không tự bật billing; budget alert không phải hard cap, cần limiter server và ceiling được owner duyệt.

Chưa xác minh live: project billing hiện tại, keys/domain, API/IAM, App Check threshold, traffic baseline, Google challenge layout trên thiết bị thật, screen-reader real challenge, false-positive rate và spend ceiling. `docs/provider-readiness.md` có lịch sử billing-off; cần readback mới trước setup, không coi lịch sử là hiện trạng.

Rủi ro **HIGH tại integration boundary**: chặn nhầm người thật, bypass direct endpoint, replay/double writes, chi phí abuse và lỗi overlay. App UX change là scoped; không cấp thêm quyền.

Phê duyệt triển khai sau này phải ghi plan ID/version, người duyệt, task/timestamp, action/file scope và constraints theo `.ai/guards/implementation-approval-gate.yaml`. Duyệt thiết kế/local không tự cấp quyền paid assessment, setup provider, IAM, billing, cloud writes hoặc production rollout. Phiên này chỉ giao plan và mockup theo yêu cầu của bạn.

## Tài liệu chính thức đã kiểm tra

1. [reCAPTCHA v3](https://developers.google.com/recaptcha/docs/v3) — score chạy ngầm, action-level evaluation.
2. [Choose key type](https://docs.cloud.google.com/recaptcha/docs/choose-key-type) — so sánh score, checkbox và policy challenge.
3. [Install policy-based keys](https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages-policy) — billing, threshold, button binding.
4. [App Check Enterprise](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) — chỉ score-based, không challenge.
5. [Create assessments](https://docs.cloud.google.com/recaptcha/docs/create-assessment-website) — server assessment, single-use token, expiry.
6. [REST assessment reference](https://docs.cloud.google.com/recaptcha/docs/reference/rest/v1/projects.assessments) — token properties và challenge enums.
7. [Policy Engine / Universal](https://docs.cloud.google.com/recaptcha/docs/policy-engine) — Preview.
8. [Billing information](https://docs.cloud.google.com/recaptcha/docs/billing-information) — quota theo tổ chức và giá hiện hành.
9. [Google branding FAQ](https://developers.google.com/recaptcha/docs/faq) — badge và disclosure.
10. [WAI modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) — keyboard, focus và nền inert.
