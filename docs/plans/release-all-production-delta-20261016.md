# Release toàn bộ code — phần cần xử lý trước production

Ngày: 2026-10-16. Trạng thái: APPROVED bởi người dùng qua tin nhắn “apporved”; production vẫn BLOCKED đến khi có đủ bằng chứng.

## Phạm vi đã thực hiện

Yêu cầu của người dùng cho phép commit, push và release toàn bộ code. Bản tích hợp dựa trên main a1de9a5e50dd770dffb14af8f4ccd2d82a97b56c, nhập source local bằng allowlist, giữ sửa lỗi remote, giải quyết conflict, bảo toàn workspace gốc. Không dùng force push. Cache, output, log và bằng chứng provider cũ không được nhập làm source hoặc dùng lại như quyền deploy.

## Blocker đã xác minh

1. `tests/e2e/live-algorithm-visualizer.spec.ts` và `tests/e2e/workspace-editor-experience.spec.ts` chưa có lane trong `tests/release/e2e/inventory.json`. Năm release tests fail UNASSIGNED_SPEC. Hai spec cần ứng dụng build thật và editor workers; không thể gán vào component fixture rồi coi là chạy đủ.
2. GitHub Environment production chưa có `VITE_FEEDCODE_GROWTH_ENABLED`, `VITE_FEEDCODE_ACHIEVEMENTS_ENABLED`, `VITE_FEEDCODE_FEEDBACK_ENABLED`. Source mới yêu cầu chính xác `false`, không tự mặc định hay activate.
3. Metadata GET trực tiếp xác nhận Secret Manager `FEEDCODE_GROWTH_CAPABILITY_KEY` NOT_FOUND. Không đọc payload secret.
4. `scripts/release/bootstrap.mjs` hiện chỉ chấp nhận requiredSecrets rỗng; `issue-bootstrap.mjs` phát hành đúng danh sách rỗng. Manifest mới chứa 36 Growth functions có secret và hai Auth trigger Gen1. Cần thiết kế đường release đầy đủ cho metadata, numeric version pin, IAM và source readback; không được bỏ qua bootstrap/admission guard. Gen1 generateDownloadUrl là POST, cần phân biệt với chế độ qualification GET-only hiện hữu.
5. CI main gần nhất 38944510152 fail tám cặp E2E; kiểm tra của candidate mới chưa thay thế được whole-product acceptance, browser content review, rollback hoặc DSA production qualification.

## Đề xuất thay đổi cụ thể cần duyệt

- `tests/release/e2e/{inventory.json,runtime.cjs,run-lane.cjs,evidence.cjs,playwright.config.cjs}` và `scripts/release/e2e-ci.mjs`: thêm lane sở hữu riêng cho Visualizer/editor; build app/worker thật, cổng và thư mục tạm riêng, cleanup và provenance cho từng browser. Cập nhật contract tests theo inventory thật; không skip test, không bớt browser, không tăng timeout để che lỗi. Chạy focused rồi toàn bộ matrix để chẩn đoán các lỗi còn lại; mọi sửa hành vi ứng dụng ngoài phạm vi này cần delta plan riêng.
- `scripts/release/{bootstrap.mjs,issue-bootstrap.mjs,admission.mjs,functions-stage.mjs,public-app-rollout.mjs}` và release tests: bổ sung quy trình ký/verify readiness cho đúng secret list, immutable numeric version, runtime principal và Gen1/Gen2; giữ các kiểm tra recovery, IAM, source hash, credential isolation và unknown-outcome reconciliation. Review đường đọc archive Gen1 có POST trước khi cho phép trong qualification.
- Cấu hình production sau khi plan được duyệt: tạo ba public flags bằng `false`; tính lại config digest từ Environment authoritative và đồng bộ policy đúng candidate. Tạo secret duy nhất nếu vẫn chưa tồn tại, sinh giá trị ngẫu nhiên không in/log/commit; pin numeric version và cấp Secret Accessor đúng runtime principal ở cấp secret. Không rotate hay overwrite secret nếu có resource xuất hiện giữa chừng; reconcile rồi dừng khi drift.
- Chuẩn bị manifest, kế hoạch rollback/safe-off cho candidate mới; xác minh lại trạng thái deployment hiện hữu, các resource/receipt/DSA qualification. Chỉ deploy qua workflow hiện có sau full CI, signed admission và final review hợp lệ. Không tái sử dụng bằng chứng của SHA/cửa sổ cũ.

## Acceptance

Compile/build/unit/release-contract/Rules/E2E phải có kết quả hiện hành của đúng candidate. Product content phải được kiểm tra trong ứng dụng cho các bề mặt đã thay đổi. Secret chỉ kiểm tra metadata, IAM và pinned version; không xuất giá trị. Sau deploy phải đọc lại Functions, Rules, indexes, Hosting, nguồn/hash/runtime/secret bindings và browser smoke. Deploy status không được suy từ push hay local tests.

## Rủi ro và ranh giới

Rủi ro cao: production secret/IAM, Auth triggers, toàn bộ backend và rollback. Ba flags giữ false; đưa code lên không đồng nghĩa bật Growth hoặc DSA. Không đổi billing/provider budget, không xóa dữ liệu, không force push hay vô hiệu hóa guard. Các quyền production mới và chỉnh workflow/bootstrap nêu trên cần approval theo `.ai/workflows/plan-existing-system-change.md`, bước 15: "Stop and request developer-team approval."

## Bổ sung sau kiểm tra Python

110 Python checks đạt; 9 WIF checks lỗi vì tests/release/wif-immutable-subject.test.py gọi load_approved() phụ thuộc các file approval/provider snapshot lịch sử không được đưa vào candidate. Đề xuất tách fixture synthetic cho unit tests và giữ nguyên kiểm tra approval/hash trước mutation thật. Không sao chép hoặc giả mạo approval production cũ để làm test xanh.
