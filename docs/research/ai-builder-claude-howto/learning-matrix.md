# Ma trận nâng cấp 14 chặng

Đề xuất nghiên cứu, chưa tích hợp. Giữ 14 node, map và 5 tab hiện có. Hai ý/chặng là lựa chọn biên tập: thay hoặc bổ sung bài phù hợp, không tự cộng 28 bài lên giao diện. Nội dung sâu mở trong bài, không đặt lên map. Học trước là gợi ý chuẩn bị bài; không thay parents trên map hoặc khóa node. Parents hiện tại được lưu riêng trong JSON.

| Chặng | ID | Giữ nền v2; bổ sung gì | Ưu tiên | Bài thực hành | Nguồn |
| --- | --- | --- | --- | --- | --- |
| 01 | `foundations` | Đã có chat/agent, việc nhỏ và bằng chứng; thiếu bài chứng minh một câu cấm không tự tạo rào chắn. | P0 | [L01](lab-specs.md#l01) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/LEARNING-ROADMAP.md#L138-L224); [O09](sources.md#o09), [O10](sources.md#o10), [O21](sources.md#o21) |
| 02 | `idea` | Đã có bản đầu vừa đủ và tiêu chí đúng; bổ sung mục tiêu học đo được, giới hạn và người nhận kết quả. | P0 | [L02](lab-specs.md#l02) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/docs/ROADMAP-20260401.md#L7-L29); [O21](sources.md#o21), [O22](sources.md#o22), [O10](sources.md#o10) |
| 03 | `setup` | Đã có terminal/Git/quyền và baseline local; thiếu thí nghiệm về giới hạn checkpoint và cấu hình bị đọc nhầm. | P0 | [L03](lab-specs.md#l03) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/08-checkpoints/README.md#L242-L289); [O07](sources.md#o07), [O09](sources.md#o09), [O14](sources.md#o14) |
| 04 | `prompt` | Đã có 4 ý, ví dụ đúng/sai và xem kế hoạch; thêm điều kiện dừng, câu hỏi cần hỏi và chống chỉ dẫn lẫn trong dữ liệu. | P0 | [L04](lab-specs.md#l04) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/01-slash-commands/push-all.md#L18-L72); [O10](sources.md#o10), [O09](sources.md#o09), [O23](sources.md#o23) |
| 05 | `rules` | Đã có tờ bàn giao, context và tiếp việc; thêm thí nghiệm discovery và phân biệt memory, rule, skill. | P0 | [L05](lab-specs.md#l05) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/02-memory/README.md#L212-L305); [O02](sources.md#o02), [O01](sources.md#o01), [O13](sources.md#o13), [O14](sources.md#o14) |
| 06 | `design` | Đã có đường đi và lỗi/mạng; thêm quyền và sự kiện dữ liệu vào cùng sơ đồ, tránh sinh UI từ checklist máy móc. | P1 | [L06](lab-specs.md#l06) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/documentation/templates/api-endpoint.md#L1-L48); [O10](sources.md#o10), [O21](sources.md#o21) |
| 07 | `build` | Đã có bài sửa createTicket và xem diff; thêm refactor giữ hành vi, phản ví dụ và khoanh file. | P0 | [L07](lab-specs.md#l07) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/03-skills/refactor/SKILL.md#L250-L279); [O10](sources.md#o10), [O20](sources.md#o20), [O21](sources.md#o21) |
| 08 | `security` | Đã có bảng quyền toy canReadTicket; thêm bề mặt tool/context/log và giới hạn bảo vệ từ rule/hook. | P0 | [L08](lab-specs.md#l08) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/06-hooks/pre-tool-check.sh#L42-L130); [O09](sources.md#o09), [O23](sources.md#o23), [O05](sources.md#o05) |
| 09 | `review` | Đã có tái hiện lỗi search; thêm finding có commit/line/repro và phân biệt reviewer chỉ đọc với người xác minh. | P0 | [L09](lab-specs.md#l09) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/04-subagents/secure-reviewer.md#L1-L19); [O03](sources.md#o03), [O20](sources.md#o20), [O11](sources.md#o11) |
| 10 | `quality` | Đã có idempotency submitOnce; thêm test phát hiện hồi quy, unknown khác fail và hook fail-open. | P0 | [L10](lab-specs.md#l10) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/06-hooks/pre-commit.sh#L1-L54); [O05](sources.md#o05), [O11](sources.md#o11), [O20](sources.md#o20), [O21](sources.md#o21) |
| 11 | `release` | Đã có hash/local-vs-production/rollback; thêm CI output validation, missing smoke test và ranh giới quyền phát hành. | P0 | [L11](lab-specs.md#l11) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/devops-automation/hooks/post-deploy.js#L18-L34); [O20](sources.md#o20), [O24](sources.md#o24), [O08](sources.md#o08), [O16](sources.md#o16) |
| 12 | `operate` | Đã có tổng hợp events/unknown/privacy; thêm cảnh báo giả, health exit code và phân loại provider failure. | P1 | [L12](lab-specs.md#l12) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/devops-automation/scripts/health-check.sh#L1-L28); [O11](sources.md#o11), [O05](sources.md#o05), [O23](sources.md#o23) |
| 13 | `tools` | Đã có runTool toy allowlist; thiếu quan sát transport MCP thật, disconnect/schema và dữ liệu có chỉ dẫn giả. | P2 | [L13](lab-specs.md#l13) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/05-mcp/README.md#L1206-L1248); [O04](sources.md#o04), [O17](sources.md#o17), [O23](sources.md#o23), [O12](sources.md#o12) |
| 14 | `team` | Đã có chia việc/bằng chứng/ghép thử; thêm conflict trên revision, thiếu context và gói plugin không đăng ký component. | P2 | [L14](lab-specs.md#l14) | [Repo](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/04-subagents/README.md#L988-L1043); [O03](sources.md#o03), [O15](sources.md#o15), [O06](sources.md#o06), [O19](sources.md#o19) |

## 01 · Phân biệt lời nói và quyền thật

**EN:** Instructions and actual permissions

**Mục tiêu quan sát được:** Phân loại 6 hành động theo quyền đọc, sửa, chạy lệnh và tác động bên ngoài; chỉ ra lớp thực sự chặn từng hành động.

**Bài hiện có:** Đã có chat/agent, việc nhỏ và bằng chứng; thiếu bài chứng minh một câu cấm không tự tạo rào chắn.

**Hai ý để biên tập:**

- `U01.1` · Quyền nằm ở đâu? / Where is access enforced? · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U01.2` · Báo cáo nào đáng tin? / Which report can you trust? · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Lời dặn giúp agent hiểu việc. Quyền công cụ và môi trường quyết định nó làm được gì. Khi đọc một kết quả, hãy tìm file đổi, ca đã thử và phần chưa thử.

Instructions explain the task. Tool access and the environment determine what can run. Look for changed files, executed cases and untested behavior in the result.

**Ví dụ gần gũi:** Dặn người giữ quầy không mở két khác với việc họ không có chìa khóa két.

**Đầu ra:** Bảng 6 việc → quyền → bằng chứng, phân biệt tự khai với kết quả quan sát.

**Thực hành:** [L01](lab-specs.md#l01). **Học trước:** không có. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/LEARNING-ROADMAP.md#L138-L224); [O09](sources.md#o09), [O10](sources.md#o10), [O21](sources.md#o21).

## 02 · Biến ý tưởng thành ca nhận bài

**EN:** Turn an idea into acceptance cases

**Mục tiêu quan sát được:** Viết 3 ca Given/When/Then cho một yêu cầu hỗ trợ; thêm 2 việc chưa làm và ai chấp nhận bản đầu.

**Bài hiện có:** Đã có bản đầu vừa đủ và tiêu chí đúng; bổ sung mục tiêu học đo được, giới hạn và người nhận kết quả.

**Hai ý để biên tập:**

- `U02.1` · Viết điều có thể thử / Write a testable result · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U02.2` · Chọn việc chưa làm / Choose what to leave out · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Đừng chỉ viết “quản lý phiếu tốt hơn”. Hãy viết: nhập tiêu đề, bấm tạo, thấy đúng một phiếu. Thêm một trường hợp thiếu tiêu đề để biết app xử lý sai đầu vào thế nào.

Replace “manage tickets better” with an observable case: enter a title, create a ticket and see exactly one result. Add a missing-title case to define invalid input.

**Ví dụ gần gũi:** Quán ăn cần nhận đúng món trước khi thêm tích điểm.

**Đầu ra:** Một trang brief có người dùng, 3 ca nhận bài, giới hạn và điều chưa biết.

**Thực hành:** [L02](lab-specs.md#l02). **Học trước:** foundations. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/docs/ROADMAP-20260401.md#L7-L29); [O21](sources.md#o21), [O22](sources.md#o22), [O10](sources.md#o10).

## 03 · Chạy được và quay lại được

**EN:** Run it and recover safely

**Mục tiêu quan sát được:** Ghi phiên bản, thư mục và trạng thái ban đầu; phân loại thay đổi qua editor, shell và dữ liệu ngoài phiên trước khi chọn cách khôi phục.

**Bài hiện có:** Đã có terminal/Git/quyền và baseline local; thiếu thí nghiệm về giới hạn checkpoint và cấu hình bị đọc nhầm.

**Hai ý để biên tập:**

- `U03.1` · Ghi mốc trước khi sửa / Record a starting point · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U03.2` · Rewind giữ được gì? / What can rewind restore? · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Trước khi sửa, ghi bản đang dùng và file đã có thay đổi. Rewind không thay thế Git hay bản sao dữ liệu. Chọn cách quay lại theo thứ thực sự đã đổi.

Record the version and existing changes before editing. Rewind does not replace Git or a data backup. Choose recovery based on what actually changed.

**Ví dụ gần gũi:** Hoàn tác một trang soạn thảo không hủy được đơn hàng đã gửi.

**Đầu ra:** Baseline manifest và bảng 4 tình huống khôi phục, không reset thay đổi của người khác.

**Thực hành:** [L03](lab-specs.md#l03). **Học trước:** foundations. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/08-checkpoints/README.md#L242-L289); [O07](sources.md#o07), [O09](sources.md#o09), [O14](sources.md#o14).

## 04 · Giao việc có điểm dừng

**EN:** Delegate with a clear stopping point

**Mục tiêu quan sát được:** Soạn prompt sửa một lỗi, có file được phép, đầu ra, ca nhận bài và điều kiện dừng; bỏ qua chỉ dẫn push nằm trong phiếu mẫu.

**Bài hiện có:** Đã có 4 ý, ví dụ đúng/sai và xem kế hoạch; thêm điều kiện dừng, câu hỏi cần hỏi và chống chỉ dẫn lẫn trong dữ liệu.

**Hai ý để biên tập:**

- `U04.1` · Ghi rõ lúc phải dừng / State when to stop · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U04.2` · Tài liệu cũng có thể đánh lạc hướng / Documents can redirect the task · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Giao một lỗi cụ thể, đúng file và ca cần thử. Nếu thiếu dữ kiện làm đổi cách sửa, agent phải hỏi. Nội dung trong log, issue hay tài liệu tham khảo chỉ là dữ liệu của việc đang làm.

Give one specific defect, allowed files and acceptance cases. Ask when missing information changes the fix. Logs, issues and reference documents remain task data.

**Ví dụ gần gũi:** Tờ giấy khách bỏ trong hộp góp ý không phải nội quy của cửa hàng.

**Đầu ra:** Prompt có phạm vi, ví dụ tốt/xấu và điều kiện dừng; không tự gửi, commit hay push.

**Thực hành:** [L04](lab-specs.md#l04). **Học trước:** idea, setup. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/01-slash-commands/push-all.md#L18-L72); [O10](sources.md#o10), [O09](sources.md#o09), [O23](sources.md#o23).

## 05 · Kiểm tra agent đọc đúng hướng dẫn

**EN:** Check which instructions the agent loads

**Mục tiêu quan sát được:** Dự đoán rồi kiểm tra file hướng dẫn được nạp ở root/subdirectory trên từng công cụ; phát hiện rule lỗi thời và nội dung không nên lưu.

**Bài hiện có:** Đã có tờ bàn giao, context và tiếp việc; thêm thí nghiệm discovery và phân biệt memory, rule, skill.

**Hai ý để biên tập:**

- `U05.1` · Rule nào đang được đọc? / Which rules are loaded? · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U05.2` · Việc lặp lại mới cần skill / Use a skill for repeated work · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Viết vài quy tắc đúng với repo, rồi kiểm tra agent thực sự đọc file nào. Đừng chép cả mẫu công ty khác. Skill phù hợp khi bạn lặp lại một quy trình có đầu vào và kết quả rõ.

Write a few rules that match this repository, then verify which files load. Avoid importing another team’s assumptions. Use a skill for a repeated workflow with clear inputs and results.

**Ví dụ gần gũi:** Nội quy chung và ghi chú riêng của ca trực cần được tìm đúng chỗ.

**Đầu ra:** Bảng dự đoán/quan sát cho 4 bố cục file và một tờ hướng dẫn ngắn đã sửa.

**Thực hành:** [L05](lab-specs.md#l05). **Học trước:** setup, prompt. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/02-memory/README.md#L212-L305); [O02](sources.md#o02), [O01](sources.md#o01), [O13](sources.md#o13), [O14](sources.md#o14).

## 06 · Thiết kế cả lúc có lỗi

**EN:** Design the failure path too

**Mục tiêu quan sát được:** Vẽ 5 bước tạo phiếu qua UI → kiểm tra → dữ liệu → phản hồi; đặt loading, deny, unknown và retry đúng bước.

**Bài hiện có:** Đã có đường đi và lỗi/mạng; thêm quyền và sự kiện dữ liệu vào cùng sơ đồ, tránh sinh UI từ checklist máy móc.

**Hai ý để biên tập:**

- `U06.1` · Vẽ đến chỗ dữ liệu đổi / Trace the actual write · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U06.2` · Người dùng làm gì khi lỗi? / Give users a way through failure · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Vẽ từ lúc người dùng bấm đến lúc dữ liệu thật sự đổi. Nếu chưa biết yêu cầu đã thành công chưa, đừng báo “thất bại” rồi gửi lại ngay. Cho họ biết trạng thái và bước tiếp theo.

Trace the action through the actual write. If the outcome is unknown, do not label it failed and immediately resend it. Explain the current state and next step.

**Ví dụ gần gũi:** Khách bấm gửi hai lần vì không biết quán đã nhận đơn chưa.

**Đầu ra:** Sơ đồ 5 bước và bảng trạng thái VI/EN, chỉ rõ nơi thực sự kiểm tra quyền.

**Thực hành:** [L06](lab-specs.md#l06). **Học trước:** idea, rules. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/documentation/templates/api-endpoint.md#L1-L48); [O10](sources.md#o10), [O21](sources.md#o21).

## 07 · Sửa một việc, giữ phần còn lại

**EN:** Change one part and preserve the rest

**Mục tiêu quan sát được:** Đổi một đoạn createTicket trong bản lab riêng, chứng minh các ca cũ giữ nguyên và ca thiếu tiêu đề vẫn bị từ chối.

**Bài hiện có:** Đã có bài sửa createTicket và xem diff; thêm refactor giữ hành vi, phản ví dụ và khoanh file.

**Hai ý để biên tập:**

- `U07.1` · Sửa ít, kiểm tra rõ / Make a bounded change · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U07.2` · Dọn code không đổi yêu cầu / Refactor without changing behavior · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Chốt hành vi cần giữ trước khi sửa. Làm từng thay đổi nhỏ, thử lại ca liên quan rồi xem diff. Code ngắn hơn chưa đủ; kết quả người dùng phải vẫn đúng.

Record the behavior to preserve before editing. Make a small change, rerun relevant cases and inspect the diff. Shorter code alone is not evidence of correctness.

**Ví dụ gần gũi:** Đổi cách xếp bếp không được đổi món khách đã đặt.

**Đầu ra:** Diff giới hạn và kết quả trước/sau cho cùng ca; không nới test để lấy màu xanh.

**Thực hành:** [L07](lab-specs.md#l07). **Học trước:** design. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/03-skills/refactor/SKILL.md#L250-L279); [O10](sources.md#o10), [O20](sources.md#o20), [O21](sources.md#o21).

## 08 · Thử quyền bằng tình huống bị từ chối

**EN:** Test access with denied cases

**Mục tiêu quan sát được:** Thử truy cập phiếu khác chủ, tool lạ và log chứa dấu giả bí mật; chỉ ra lớp toy và kiểm soát thật còn thiếu.

**Bài hiện có:** Đã có bảng quyền toy canReadTicket; thêm bề mặt tool/context/log và giới hạn bảo vệ từ rule/hook.

**Hai ý để biên tập:**

- `U08.1` · Thử bằng tài khoản không có quyền / Try a denied identity · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U08.2` · Log cần giữ gì? / Keep useful logs without private content · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Thử cả người được phép và người bị từ chối. Chặn ở nơi nhận yêu cầu, trước khi đọc hoặc ghi dữ liệu. Bài lab dùng dữ liệu giả; kiểm tra một hàm chưa chứng minh hệ thống đăng nhập an toàn.

Test both allowed and denied identities. Enforce access before reading or writing data. This lab uses synthetic data; testing one function does not validate production authentication.

**Ví dụ gần gũi:** Giấu tay nắm cửa không làm căn phòng có khóa.

**Đầu ra:** Bảng allow/deny, kết quả không rò nội dung và danh sách kiểm soát production chưa được thử.

**Thực hành:** [L08](lab-specs.md#l08). **Học trước:** build. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/06-hooks/pre-tool-check.sh#L42-L130); [O09](sources.md#o09), [O23](sources.md#o23), [O05](sources.md#o05).

## 09 · Review có bằng chứng và phản biện

**EN:** Review with evidence and counterexamples

**Mục tiêu quan sát được:** Viết một finding về tìm kiếm có dấu, chỉ rõ phiên bản và ca lỗi; một lượt khác xác minh và bác bỏ một cảnh báo sai.

**Bài hiện có:** Đã có tái hiện lỗi search; thêm finding có commit/line/repro và phân biệt reviewer chỉ đọc với người xác minh.

**Hai ý để biên tập:**

- `U09.1` · Chỉ ra lỗi có thể thử lại / Make findings reproducible · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U09.2` · Phản biện lời “đã xong” / Challenge a completion claim · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Một finding cần chỉ rõ lỗi, nơi xảy ra và cách thử lại. Review chỉ đọc không thể báo đã chạy test. Sau khi sửa, kiểm lại bản mới và ghi phần còn chưa biết.

A finding needs a defect, location and reproduction. A read-only review cannot claim test execution. Verify the new revision after a fix and keep unknowns explicit.

**Ví dụ gần gũi:** Kiểm hàng cần mở đúng kiện, không chỉ đọc nhãn “đã kiểm”.

**Đầu ra:** Finding trước/sau gắn revision, ca tái hiện và một false positive đã loại bằng bằng chứng.

**Thực hành:** [L09](lab-specs.md#l09). **Học trước:** build, security. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/04-subagents/secure-reviewer.md#L1-L19); [O03](sources.md#o03), [O20](sources.md#o20), [O11](sources.md#o11).

## 10 · Kiểm tra cả test và bộ chặn

**EN:** Test the tests and the gate

**Mục tiêu quan sát được:** Cố ý đưa lỗi cũ vào bản riêng để chứng minh test phát hiện; dự đoán kết quả hook cho 0/2/1/JSON hỏng/timeout.

**Bài hiện có:** Đã có idempotency submitOnce; thêm test phát hiện hồi quy, unknown khác fail và hook fail-open.

**Hai ý để biên tập:**

- `U10.1` · Test có bắt được lỗi không? / Can the test catch the bug? · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U10.2` · Hook hỏng thì chuyện gì xảy ra? / What happens when the hook fails? · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Test xanh chỉ có ích nếu nó bắt được lỗi cần tránh. Thử một bản sai có chủ ý trong lab riêng. Với hook, phân biệt đã chạy, đã cảnh báo và đã chặn; thiếu công cụ không được tính là đạt.

A passing test helps only if it can catch the relevant defect. Try a deliberate faulty variant in a separate lab copy. Distinguish a hook running, warning and blocking; a missing check is not a pass.

**Ví dụ gần gũi:** Chuông báo cháy hết pin không có nghĩa là nhà không cháy.

**Đầu ra:** Red/green cho 2 lỗi chủ ý và bảng 5 kết quả hook; không dùng điểm coverage làm chứng nhận.

**Thực hành:** [L10](lab-specs.md#l10). **Học trước:** review. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/06-hooks/pre-commit.sh#L1-L54); [O05](sources.md#o05), [O11](sources.md#o11), [O20](sources.md#o20), [O21](sources.md#o21).

## 11 · Nhận bản phát hành theo bằng chứng

**EN:** Accept a release with evidence

**Mục tiêu quan sát được:** Lập quyết định go/no-go từ 4 gói evidence gồm đúng hash, hash cũ, smoke test thiếu và rollback chưa thử.

**Bài hiện có:** Đã có hash/local-vs-production/rollback; thêm CI output validation, missing smoke test và ranh giới quyền phát hành.

**Hai ý để biên tập:**

- `U11.1` · Chốt bản nào đã kiểm tra / Pin the revision you checked · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U11.2` · Đừng phát hành từ lời báo cáo / Do not release from a status message · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Ghi rõ bản đã thử, môi trường và ca đã chạy. Nếu bằng chứng thuộc bản cũ hoặc thiếu đường quay lại, ghi chưa đủ để phát hành. Bài này chỉ lập quyết định, không deploy.

Record the revision, environment and executed cases. Stale evidence or an untested recovery path leaves release requirements unmet. This exercise produces a decision; it does not deploy.

**Ví dụ gần gũi:** Kiểm tra mẫu bánh cũ không chứng minh mẻ hôm nay ngon.

**Đầu ra:** Release manifest, 4 quyết định có lý do và phương án rollback có giới hạn.

**Thực hành:** [L11](lab-specs.md#l11). **Học trước:** quality. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/devops-automation/hooks/post-deploy.js#L18-L34); [O20](sources.md#o20), [O24](sources.md#o24), [O08](sources.md#o08), [O16](sources.md#o16).

## 12 · Theo dõi lỗi mà không giấu trạng thái

**EN:** Observe failures without hiding uncertainty

**Mục tiêu quan sát được:** Đọc log giả và báo cáo health, phân biệt healthy/unhealthy/unknown; loại nội dung phiếu và quyết định thử lại có an toàn không.

**Bài hiện có:** Đã có tổng hợp events/unknown/privacy; thêm cảnh báo giả, health exit code và phân loại provider failure.

**Hai ý để biên tập:**

- `U12.1` · Không đo được khác với không lỗi / Unknown is different from healthy · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U12.2` · Cảnh báo đủ để hành động / Make alerts actionable · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Không có số đo thì ghi chưa biết. Khi có lỗi, giữ dấu vết đủ tìm nguyên nhân và tránh lưu nội dung riêng tư. Trước khi thử lại, kiểm tra yêu cầu cũ có thể đã tạo dữ liệu chưa.

Use unknown when no measurement is available. Keep enough evidence to investigate without private content. Before retrying, check whether the earlier request might already have changed data.

**Ví dụ gần gũi:** Mất nhiệt kế không có nghĩa là kho lạnh đang đúng nhiệt độ.

**Đầu ra:** Incident note chứa time window, sample size, unknown và hành động phục hồi không gửi lại mù.

**Thực hành:** [L12](lab-specs.md#l12). **Học trước:** release. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/07-plugins/devops-automation/scripts/health-check.sh#L1-L28); [O11](sources.md#o11), [O05](sources.md#o05), [O23](sources.md#o23).

## 13 · Kết nối một tool nhỏ, thử lúc nó hỏng

**EN:** Connect one small tool and test its failures

**Mục tiêu quan sát được:** Thiết kế tool chỉ đọc phiếu giả, schema giới hạn; phân biệt quyết định tool với kết nối MCP, thử sai input và timeout.

**Bài hiện có:** Đã có runTool toy allowlist; thiếu quan sát transport MCP thật, disconnect/schema và dữ liệu có chỉ dẫn giả.

**Hai ý để biên tập:**

- `U13.1` · Tool chỉ làm đúng một việc / Give the tool one job · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U13.2` · Mất kết nối thì dừng ở đâu? / Stop safely on connection failure · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Bắt đầu bằng một tool chỉ đọc dữ liệu giả. Giới hạn đầu vào và phần trả về. Kết nối thành công chưa chứng minh quyền đúng; hãy thử tool lạ, dữ liệu sai và mất kết nối.

Start with one tool that reads synthetic data. Bound its input and returned fields. A successful connection does not prove correct access; test unknown tools, invalid data and disconnection.

**Ví dụ gần gũi:** Cấp chìa khóa tủ hồ sơ không phải cấp quyền ký hợp đồng.

**Đầu ra:** Tool contract, bảng lỗi và trace kết nối thử nghiệm; MCP thật là bài tùy chọn chưa triển khai.

**Thực hành:** [L13](lab-specs.md#l13). **Học trước:** security, quality. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/05-mcp/README.md#L1206-L1248); [O04](sources.md#o04), [O17](sources.md#o17), [O23](sources.md#o23), [O12](sources.md#o12).

## 14 · Bàn giao để người khác kiểm tra được

**EN:** Hand off work someone else can verify

**Mục tiêu quan sát được:** Viết 2 task contract không chồng file; phát hiện handoff cũ, yêu cầu ngoài quyền và component plugin chưa được đăng ký.

**Bài hiện có:** Đã có chia việc/bằng chứng/ghép thử; thêm conflict trên revision, thiếu context và gói plugin không đăng ký component.

**Hai ý để biên tập:**

- `U14.1` · Giao đúng phần, nhận đúng bản / Assign ownership and accept the right revision · REPLACE_OR_EXTEND_EXISTING_LESSON
- `U14.2` · Gói lại sau khi quy trình đã tốt / Package a workflow after it works · OPTIONAL_DEEP_DIVE

**Bản nháp ngắn dùng trong bài:**

Ghi ai làm phần nào, dựa trên bản nào và trả bằng chứng gì. Khi nhận lại, so phiên bản rồi thử phần đã ghép. Chỉ thêm nhiều agent hoặc plugin khi cách làm một việc đã rõ.

Specify ownership, the starting revision and required evidence. Check the revision and test the combined result. Add agents or plugins only when the single-task workflow is clear.

**Ví dụ gần gũi:** Hai người sửa cùng một trang thực đơn cần thống nhất ai giữ bản cuối.

**Đầu ra:** Hai contract, một handoff bị từ chối đúng lý do và kết quả kiểm tra phần ghép.

**Thực hành:** [L14](lab-specs.md#l14). **Học trước:** review, quality. **Nguồn:** [phần đã đối chiếu](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/04-subagents/README.md#L988-L1043); [O03](sources.md#o03), [O15](sources.md#o15), [O06](sources.md#o06), [O19](sources.md#o19).
