# Current continuation boundary

The earlier UX review below is historical. Latest customer design proxy:37 unique cases,111/111 browser runs passed with zero retries/skips/flaky tests; current Feedcode palette/brand/focus/checkbox styling inspected in four screenshots. New Google desktop probe has genuine SCORE/NOCAPTCHA/human PASSED and Admin-verified AppCheck in both loader orders. This closes those desktop subchecks only. Full S0/S1 remains NOT_READY, pending the sequencing decision and live device/AT/resilience/calibration/cost gates. Latest evidence: [live-s0.json](recaptcha-risk-v1-live-s0.json), [completion report](recaptcha-risk-v1-completion.md).

# Review mức gián đoạn — reCAPTCHA risk v1

Ngày: 2026-10-12 America/Chicago. Phạm vi đang review: standalone prototype và acceptance contract của triển khai tương lai. Không phải nghiên cứu người dùng, không chứng nhận Google/production và không hứa mọi người sẽ không bao giờ thấy challenge.

## Kết luận ban đầu và kế hoạch sửa nhỏ

Ba lỗi trải nghiệm được quan sát và tái hiện trong regression:

| Luồng | Hiện tại | Sửa trong phạm vi hardening đã duyệt | Cần giữ |
| --- | --- | --- | --- |
| Mất mạng/giới hạn/lỗi/hết hạn/kết quả chưa rõ | Cùng tiêu đề “Xác minh để gửi”, dễ khiến người thật tưởng mình phải giải CAPTCHA để sửa lỗi mạng/quota | Tiêu đề riêng đúng trạng thái, VI/EN; dùng nội dung đã có | Không đưa ra retry vô ích; không thay score/auth/quota |
| Đóng unknown/verifying rồi kiểm tra lại | CTA “Gửi đánh giá” mở lại unknown, rồi cần bấm “Kiểm tra kết quả” lần nữa | CTA ngoài form là “Kiểm tra kết quả”; một lần bấm bắt đầu recovering cùng intent chưa rõ | Không tạo submission mới, không báo success, không bỏ qua receipt |

Đây là chỉnh copy và bỏ một thao tác thừa trong prototype, theo phê duyệt hardening có sẵn và yêu cầu tiếp tục review UX của người dùng. Không thay kiến trúc host/modal, tích hợp Google, luồng app/backend, provider config hoặc ceiling chi phí. Đường dẫn sửa: HTML, test design, inventory/content review, catalog/evidence/report cùng prefix đã duyệt. Không cần dependency hoặc runtime chung.

Kế hoạch kiểm thử trước/sau: thêm regression cho tiêu đề đúng lỗi; CTA recovery một lần; sau cancel không tự mở popup khi gõ/đổi locale/theme; low-risk đọc/nhập không popup; repeat click không khởi động lại verifying; unknown vẫn giữ draft và không acknowledgement. Cập nhật hai assertion recovery cũ từ unknown sang recovering, giữ assertion không success. Chạy trước sửa để tái hiện, chạy focused sau sửa rồi regression ba engine + strict TS/JS/copy/schema/hash + review cuối.

Bổ sung sau focused review: tra kết quả cũ bị disabled nếu checkbox chính sách bỏ chọn. Sửa để lookup chỉ tra outcome chưa rõ và không ép acknowledgement mới; giữ chặn Send mới khi chưa xác nhận. RP36 kiểm tra cả hai vế và focus return. Đây không phải bypass xác thực hoặc gửi contribution không đồng ý.

## Hợp đồng trải nghiệm khi triển khai thật

| Gate | Điều kiện nghiệm thu | Evidence cần có |
| --- | --- | --- |
| UX01 — Không gián đoạn bình thường | Đọc, gõ, Next/preview, lưu draft và các action ngoài v1 không tải thêm action challenge hoặc mở modal; kiểm tra ngầm khi bấm gửi, không đổi route | RP01/RP33 trong proxy; RB34/RL06/RL15 thật vẫn NOT_RUN |
| UX02 — Đúng lý do mở popup | Popup challenge chỉ do server yêu cầu step-up sau submit hợp lệ; timeout/offline/auth/quota không được suy thành bot hoặc tự gọi challenge | RB02/RB25–RB32/RB46; SDK thật NOT_RUN |
| UX03 — Giữ quyền đóng | X/Back/Escape giữ form và route; không tự mở lại do timer/passive events; callback muộn không gửi sau hủy | RP02/RP04/RP14/RP32; RL16 thật NOT_RUN |
| UX04 — Không bắt giải lại vì retry | Cùng intent đã commit trả receipt; grant còn hợp lệ của đúng intent được resume theo server policy; không dùng score cũ buộc giải vô hạn | RB03/RB04/RB21/RB23/RB24; NOT_RUN backend |
| UX05 — Phục hồi ít thao tác | Kết quả chưa rõ dùng “Kiểm tra kết quả”, một lần bấm; giữ requestId và draft; không tự submit mới hoặc giả thành công | RP05–RP07/RP24/RP31/RP35; RB24 thật NOT_RUN |
| UX06 — Chờ có lối thoát | Silent assessment không mở modal; pending có text, không duplicate click; chỉ status message bổ sung khi chờ lâu, không fake progress; timeout chuyển recovery phù hợp, không spinner vô hạn | RP12/RP19/RP34; timeout/cold/warm/SDK thật NOT_RUN |
| UX07 — Lỗi có bước tiếp theo phù hợp | Mạng/quota/auth không yêu cầu giải puzzle để sửa; inline trước khi challenge mở; nếu lỗi xảy ra trong challenge thì giữ context, có Back và copy đúng lỗi | RP08–RP11/RP30; inline app routing NOT_RUN, không được suy từ proxy toolbar |
| UX08 — Không loại nhầm người thật | VPN/shared-IP/privacy/browser/keyboard không đủ để kết luận bot; observe/calibration trước enforce; không dùng luôn-challenge threshold | RL09/RL14 và Google assessment guidance; NOT_RUN live |
| UX09 — Tương thích/đọc được | Mobile, EN dài hơn, dark/light, keyboard/reduced motion, assistive tech/audio/native zoom; Google iframe không bị overlay/inert/focus trap che | RP14/RP18/RP20/RP21/RP25; RL02/RL07/RL17 thật NOT_RUN |
| UX10 — Đo trải nghiệm trước rollout | Mục tiêu đã duyệt >=98% silent-pass và warm p95 phần tăng <=700ms; đo cold riêng, completion/abandonment/repeat-challenge/timeout theo action; không coi target là kết quả | RL09/RL15/RO03/RO07; NOT_RUN; baseline và rollout decision phải có owner |

Không cấp pass vĩnh viễn theo UID hoặc `localStorage.captchaPassed`; retry cùng intent và quyền server hiện tại phải được phân biệt với action mới. Không tắt App Check/rate limit để đạt chỉ số UX. SDK “NOCAPTCHA” có thể không đưa ra puzzle, nhưng app phải verify token/verdict hợp lệ. Tài liệu Google không bảo đảm puzzle sẽ nằm trong card của app.

## Review đường đi của người dùng

| Sự kiện | Trải nghiệm cần đạt khi triển khai | Giới hạn bằng chứng hiện tại |
| --- | --- | --- |
| Mở trang, đọc hoặc nhập | Không popup CAPTCHA, không tự focus/scroll khỏi chỗ đang nhập | Proxy đã có regression; app protected SDK path chưa triển khai |
| Bấm gửi nội dung hợp lệ, ít rủi ro | Kiểm tra ngầm; CTA pending; một lần gửi và acknowledgement nghiệp vụ hiện có | Không có đo traffic/latency/provider thật |
| Server yêu cầu step-up | Popup giữa viewport với nền mờ, một hướng dẫn ngắn; không thêm checkbox CAPTCHA riêng của app | Shell là proxy, placement của Google chưa xác minh |
| Google xác minh hợp lệ | Resume cùng intent tự động; không bắt bấm Gửi lại hoặc giải vì score cũ; chỉ success từ receipt | Contract backend/SDK chưa chạy |
| Đóng trước khi commit | Quay về đúng form, giữ nội dung; không tự mở/gửi lại | Late callback Google thật vẫn cần test |
| Đóng khi commit chưa rõ | CTA chuyển Kiểm tra kết quả; không ép acknowledgement mới, không tạo submission mới | Local interaction được test; requestId/receipt backend chưa có |
| Lỗi mạng, quota, auth trước step-up | Feedback tại form và đường phục hồi tương ứng, không đánh đồng lỗi thành bot | Inline app routing chưa triển khai |
| Lỗi khi challenge đang mở | Giữ context, heading đúng lỗi, Back luôn có; chỉ retry khi có ích | Prototype mô phỏng; offline/reconnect/SDK callbacks thật chưa chạy |

Rủi ro UX còn mở **UX-F04 / S0**: `NOCAPTCHA` hoặc provider trả nhanh có thể khiến shell xuất hiện rồi biến mất; integration bind-button đang được tài liệu hóa có thêm một thao tác chủ động. Hướng dẫn Google đã đọc không xác lập đầy đủ lifecycle challenge-open/close cho host của app. Cần kiểm chứng SDK thật để tránh flash, duplicate challenge, overlay che puzzle hoặc thêm lượt “Gửi” sau khi xác minh. Không tự chữa bằng timeout giả, di chuyển iframe, hard focus trap hoặc đổi sang Universal/AutoExecute Preview. Đây là gate trước triển khai, không phải lỗi đã được sửa bằng prototype.

## Định nghĩa chỉ số trước rollout

Các chỉ số dưới đây là acceptance cần triển khai/đo, hiện **NOT_RUN**; không dùng ảnh hoặc thời gian chạy test để suy ra chúng.

| Chỉ số | Cách đo cần giữ |
| --- | --- |
| Silent-pass | Trên cohort người thật được xác lập, intent hợp lệ được nhận mà không có popup/puzzle hoặc thao tác xác minh thêm; một requestId chỉ tính một intent. Không loại timeout khỏi mẫu để làm đẹp số |
| Step-up rate | Số intent hợp lệ cần challenge / tổng intent đủ điều kiện, phân theo action; tách nguyên nhân low score với unavailable/auth/quota |
| Repeat challenge | Cùng intent còn grant/attempt hợp lệ lại phải giải; kỳ vọng không lặp. Expiry thật/action mới có lý do riêng, không tính là bằng chứng retry cùng intent đã tối ưu |
| Abandonment/cancel | Tách hủy chủ động, quay lại chỉnh sửa, gửi thành công sau retry và bỏ dở theo cửa sổ đo có owner xác lập; không coi mọi lần đóng là churn |
| Latency | Bấm gửi tới receipt nghiệp vụ; so baseline trước bảo vệ. Warm/cold tách riêng; callback token không phải điểm kết thúc. Target tăng warm p95 <=700ms chưa có số đo |
| Error/unknown | Timeout, SDK load failure, gateway denial và unknown commit có outcome riêng; không gán score=0 hoặc thành công và không ẩn khỏi report |

Không lưu raw token/payload/PII vào metric labels. Cohort sample/retention và quyết định pilot phải được owner duyệt. Target >=98% silent-pass là tiêu chí cần kiểm chứng, không là cam kết cho mọi thiết bị/IP hoặc một tài khoản vĩnh viễn.

SDK caveat cần check ở S0: hướng dẫn policy-button của Google ghi button `g-recaptcha` đang disabled có thể được enable khi SDK tải xong. Không được chỉ dựa vào disabled UI để bảo vệ auth/quota/pending hoặc acknowledgement; callback/submit guard phải recheck intent hiện tại. RL01/RL16 và UX06 cần bằng chứng thực cho phần này; prototype không tải SDK nên không thể pass gate đó.

## Nguồn chính thức và giới hạn

[Google — Interpret assessments](https://docs.cloud.google.com/recaptcha/docs/interpret-assessment-website): score cần giải thích theo ngữ cảnh; nên observe trước chọn threshold; traffic trong giai đoạn đầu có thể khác dài hạn. Dùng để xác lập gate calibration, không suy ra tỉ lệ silent-pass của SatsunicCode.

[Google — Install policy-based challenge](https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages-policy): challenge theo threshold, integration bind button và callback token. Ngưỡng 1.0 tạo challenge mỗi request; không dùng chế độ này để nghiệm thu UX bình thường. Không tự chuyển sang Universal/AutoExecute Preview để né S0.

Các thay đổi local không làm đầy bằng chứng real provider. Target vẫn là project `satsuniccode`, ceiling USD5/tháng; không tạo project, activate API/key, assessment hoặc deploy trong review này.

## Kết quả thực thi

**Local UX review: PASSED trong phạm vi prototype. Full feature: BLOCKED / NOT_READY.**

- Đã sửa ba điểm gây thao tác thừa/hiểu sai: failure headings, recovery một lần bấm, tra kết quả không ép checkbox mới. Giữ nguyên chặn gửi mới khi checkbox chưa chọn.
- Regression cuối **108/108 PASS**, 36 unique cases × Chromium/Firefox/WebKit; zero skips/retries/flaky. 528 layout combinations, 27 axe scans không violation trong scope dialog; color-contrast còn incomplete ở một số trạng thái. Không là chứng nhận WCAG/AT.
- 7 regression UX mới; hai case recovery cũ cập nhật kỳ vọng unknown → recovering sau một lần bấm, vẫn giữ outcome rỗng và không có contribution mới.
- Catalog hiện **111 scenarios**: 36 proxy cases có bằng chứng; 75 backend/provider/operations NOT_RUN. Mười UX gates là hợp đồng nghiệm thu, chưa được suy thành production pass.
- Review cycles: UX1 0/3 (tái hiện heading/CTA); UX2 27/27 sau sửa; UX3 0/1 (lookup bị disabled bởi checkbox); UX4 18/18 sau sửa; UX5 104/108, bốn Firefox timeout; UX6 affected4 4/4 bằng một worker; UX7 fresh full 108/108 bằng một worker; UX8 fresh self-review local PASSED, feature BLOCKED.
- Lượt ba-worker có timeout ở setup/axe/layout, không phải failed assertion về copy hay recovery. Máy có load average cao tại thời điểm quan sát. Timeout không tái hiện ở affected run một worker; cấu hình riêng của suite giảm xuống một worker, giữ nguyên timeout/assertion. Không restart/reset/reseed runtime khác. Không khẳng định host load là nguyên nhân duy nhất.
- Focused strict TS với các flags repo, JS syntax, inventory 62 cặp exact VI/EN và schema/evidence mapping pass. Bốn screenshot hiện tại đã được tái tạo và kiểm tra; recovery CTA được xác minh bằng rendered browser assertions, không có claim screenshot riêng.
- Gate UX-F04/S0 vẫn mở: real Google lifecycle/flash/overlay/frequency/AT và đo silent-pass/latency chưa có. Không có cam kết “không bao giờ hỏi lại CAPTCHA” hoặc số đo hài lòng người dùng.
- Không tạo project, thay auth/App Check/provider config, gọi paid assessment, chỉnh app/backend hoặc deploy. Giữ ceiling USD5 và các blocker đã ghi.
- Self-review bằng skill final-implementation-review, code-review/code-quality-review/security-review và write-product-content; không có reviewer độc lập. Bằng chứng hash và mọi vòng review ở `recaptcha-risk-v1-implementation-review.json`.
