# Đọc repo và chọn phần đáng đưa vào Feedcode

Snapshot: `065ab3734f640fd65ed7a5bb3be882d1d5d52a5a` (2026-10-11). Đây là repo hướng dẫn cộng đồng, không phải khóa Anthropic chính thức. Nội dung dưới đây là nhận xét biên tập cho AI Builder; không phải chứng nhận bảo mật hay kết quả chạy các ví dụ upstream.

Đã rà cấu trúc cả repo, các phần trong 10 README chính, đọc sâu những đoạn có ảnh hưởng đến bài học, cấu hình và failure path. Mẫu được chọn có kiểm tra tĩnh; không chạy script, cài skill/plugin, tạo webhook hoặc gọi provider. `coverage.json` phân biệt đọc sâu, đọc cấu trúc, bản dịch lấy mẫu và chỉ kiểm kê. Không tuyên bố đã đọc từng dòng của mọi bản dịch, asset và generated output.

## 01 · Slash commands

Giá trị: quy trình lặp lại có tên, đầu vào và đầu ra; mô tả trigger; phân biệt gọi thủ công với tự gọi; shell substitution có hành động thật trước khi model đọc prompt. Đọc các mẫu commit, PR, push-all, optimize, API docs, doc-refactor, CI và unit-test-expand.

Chọn cho chặng 04/05/09: viết một quy trình review chỉ đọc và thử prompt nên/không nên kích hoạt. Ưu tiên skill mới; giải thích `.claude/commands` là dạng cũ vẫn được hỗ trợ theo O01. Không dạy nhớ toàn bộ bảng lệnh hay số lượng tính năng.

Không chuyển nguyên mẫu `/pr`: nó format toàn repo rồi `git add .`. `/push-all` có xác nhận trong văn bản nhưng vẫn gom mọi thay đổi, có hướng retry pull/rebase; không phù hợp repo có nhiều người đang làm. Giữ ý tưởng review diff và chọn file, viết ví dụ Feedcode chỉ xuất báo cáo. Việc commit/push cần phạm vi cụ thể và quyền đã có; không phải bước mặc định của học review. Liên kết: U04.1/U04.2, U05.2, A01, L09.

## 02 · Memory

Giá trị: file hướng dẫn dự án, cá nhân, thư mục; thông tin ổn định khác dữ liệu hiện thời; auto memory khác nội quy; imports tổ chức thông tin nhưng vẫn tốn context; kiểm tra discovery thay vì chỉ tạo file.

Chọn cho chặng 03/05: bảng dự đoán rồi quan sát nguồn hướng dẫn ở root/subdirectory. O02 xác nhận Claude có hỗ trợ AGENTS có điều kiện; O14 mô tả Codex riêng. Không dạy “đổi tên file là hai tool hoạt động như nhau”.

Các mẫu project/API có stack, deadline, JWT lifetime, Redis, rate limit và coverage giả định. Chỉ dùng làm bài tìm giả định sai; không biến thành chuẩn chung. Phần khuyên bỏ verification reminders ở dòng 1031–1037 là khẳng định phụ thuộc model/đo lường, không đủ cơ sở để bỏ tiêu chí nhận bài của Feedcode. Phân biệt nhắc chung lặp lại với ca kiểm tra có lý do, không kiểm lại vô hạn. Liên kết: L03, L05, A01.

## 03 · Skills

Giá trị: mô tả rõ lúc dùng, nội dung tải theo nhu cầu, references/templates, invocation control, kiểm tra skill có chạy đúng hay không. Đọc các skill review/refactor/claude-md và cấu trúc blog/brand/doc-generator; các script metrics/refactor được xem theo parser và kết quả báo cáo, không chạy.

Chọn cho chặng 05/07/09: skill review model.mjs có phạm vi nhỏ; đánh giá bằng ca trigger, không-trigger, ngoài quyền và finding có repro. Refactor dùng bước nhỏ, giữ hành vi, có baseline và ca hồi quy.

Điểm cần sửa khi biên tập: README dòng 96 nói personal thắng project, dòng 682 nói project thắng mặc định. O01 hiện mô tả enterprise → personal → project cho cùng tên và có quy tắc nested/plugin riêng. `allowed-tools` là cấp quyền không cần hỏi trong turn tương ứng, không phải danh sách duy nhất công cụ được dùng. Không dùng một frontmatter để hứa sandbox. Script `analyze-metrics.py` đếm regex keyword, không phải phép đo tổng quát cyclomatic complexity; literal/string/comment có thể gây đếm sai. Không dạy ngưỡng số dòng/coverage thành chứng minh chất lượng. Liên kết: U05.1/U05.2, L07/L09, A01.

## 04 · Subagents

Giá trị: task contract, tool scope, output rõ, tập trung review, phân tách ngữ cảnh và bàn giao. Đọc cấu hình, chain/resume, memory, background/worktree/fork/teams, output scanning và các mẫu reviewer/debugger/tester/documentation/implementation/performance.

Chọn cho chặng 09/14: reviewer chỉ đọc phải ghi chưa chạy test; writer nhận file cụ thể; kết quả gắn revision; check sau ghép. Làm một agent trước; thêm agent khi nhiệm vụ độc lập rõ, có ngân sách và người học đồng ý.

Phần clean context và fork full history cùng tồn tại trong README, cần nêu đúng mode thay vì hứa mọi subagent luôn “fresh” hoặc luôn “inherit”. `memory: user/project/local` xác định nơi lưu memory của subagent, không có nghĩa lọc toàn bộ nội quy theo tier như chú thích trong phần memory. Worktree tách checkout nhưng không tự tách port, database, credentials hay service. Teams/experimental settings không phải prerequisite cho người mới. Liên kết: L09/L14, U14.1; compatibility matrix trong kế hoạch.

## 05 · MCP

Giá trị: tools/resources/prompts, transport stdio/HTTP, scope, auth, tool search, payload giới hạn, debug từ lỗi kết nối; phân biệt dữ liệu thời điểm hiện tại với ghi nhớ cũ. Đọc cả 4 JSON và các ví dụ DB/filesystem/GitHub/multi-service, enterprise/subagent scope, output limits và code-execution pattern.

Chọn cho chặng 08/13: một tool chỉ đọc dữ liệu giả, allowlist, input/result schema, disconnect/timeout, chỉ dẫn giả trong result. A03 mới là kết nối MCP thực; hàm runTool v2 vẫn được mô tả là toy function.

JSON DB gọi `@modelcontextprotocol/server-database`: chưa xác minh package tồn tại/được duy trì, không dùng. GitHub/Slack reference servers cũ đã ở danh sách archive O12, không đưa thành lệnh cài hiện hành. Multi-MCP có bước post Slack và dữ liệu DB; thay bằng preview payload local. Tên “MCP” không chứng minh secure authentication, freshness hay authorization. Code execution tiết kiệm context là một trade-off của bài cụ thể, không nhân bản con số % tiết kiệm vào lời hứa sản phẩm. Liên kết: L08/L13, A03.

## 06 · Hooks

Giá trị: automation theo event, payload JSON, stdout/stderr/exit status, pre khác post, debug matcher, hook lifecycle. Rà event/type/config; đọc sâu scripts pre-tool, pre-commit, format, prompt validation, security scan, dependency check, log, notification, session end, hai context tracker.

Chọn cho chặng 08/10/12: học một command hook nhỏ qua harness trước khi đăng ký. Test cả JSON lỗi, thiếu trường, dấu quote, crash, timeout và event không thể ngăn side effect đã xảy ra. O05 có quy tắc theo event và failure policy, không dạy “mọi nonzero đều block”.

Mẫu pre-tool parse JSON bằng sed, lưu nguyên command vào audit và cảnh báo rồi allow lệnh như reset/force push/SQL drop. Pre-commit không tự đọc/filter Bash command dù comment nói có; nếu matcher rộng, nó có thể chạy test trên mọi Bash call. Dependency-check có thể in passed khi scanner không có; security-scan bỏ kết quả scanner ngoài và exit 0. Notify-team không lọc push trong implementation và không kiểm HTTP response trước câu sent. SessionEnd đọc `/dev/tty` và ghi file HOME, không hợp headless/concurrent nếu bê nguyên. Context trackers dùng ước lượng transcript, không phải số token context thực hoặc hóa đơn. Liên kết: L10/L12, A02.

## 07 · Plugins

Giá trị: đóng gói workflow đã tốt, manifest/component discovery, namespace, load/disable/uninstall, provenance và phiên bản. Đọc 3 bundle PR review, documentation và DevOps: manifests, commands, agent definitions, MCP JSON, hook JS, deploy/rollback/health scripts, templates.

Chọn cho chặng 14 tùy chọn: gói skill chỉ đọc, bảng component → registration → invocation, có case manifest thiếu registration. O06/O19 kiểm riêng cho từng client.

Trong các bundle mẫu, hook JS và MCP JSON nằm trong thư mục nhưng không có `hooks/hooks.json`/`.mcp.json` hoặc trường manifest tương ứng. Vì vậy không thể từ file có mặt suy ra component tự hoạt động theo mô tả README. Manifest PR review có author Anthropic nhưng không chứng minh Anthropic phát hành bundle này. DevOps health chỉ in unhealthy rồi tiếp tục, smoke test là TODO; không lấy các câu Complete/Ready làm chuẩn production. Không cài/publish các plugin trong nghiên cứu. Liên kết: L11/L14, A04.

## 08 · Checkpoints

Giá trị: chọn khôi phục code, hội thoại hay tóm tắt; so Git; hiểu giới hạn Bash/external/subagent changes. Đọc README, các scenario trong checkpoint-examples và cấu hình retention.

Chọn cho chặng 03/07/11: phân loại thứ bị thay đổi trước khi chọn recovery. Dùng thử local riêng; giữ WIP của người khác. Rewind không hủy API đã gọi, message đã gửi hoặc DB đã ghi. Phiên bản và cấu hình có thể đổi phạm vi tracked edits; lesson phải trỏ O07 và gắn version manifest, không hứa “luôn quay lại mọi thứ”. Liên kết: L03/L07/L11.

## 09 · Advanced features

Rà từng nhóm: plan/thinking/effort, auto mode, background/monitor/dynamic workflows, local loop/cloud schedule, permission/headless/session/fork/messaging, keyboard/accessibility/output style/status/TUI, voice/channels/Chrome, remote/web/desktop, task lists, worktrees/sandbox/managed settings/config/trust/teams. Đọc sâu planning examples, config-examples và permission-seeding script theo đường ghi settings.

Chọn plan có tiêu chí nhận, context gọn, chia nhiệm vụ, giới hạn quyền, artifact handoff. Permission-seeding script có dry-run và atomic write đáng học, nhưng allow env/printenv, find, make và package installs không đồng nghĩa “an toàn chỉ đọc”; không chạy hoặc đưa thành setup mặc định. `sandbox.failIfUnavailable: false` không phù hợp bài đang hứa bắt buộc isolation. Config nhắc nhiều script không được bundle; phải ghi cần tự viết, không copy rồi bảo chạy được.

Voice, remote control, channels, schedules, TUI/theme là tài liệu tùy chọn tra cứu; chưa cần lên đường chính. Phân biệt local loop dừng theo session với cloud schedule bền hơn; đừng dùng một dòng retention cho cả hai. Không lấy permission mode/classifier làm rào OS, hay worktree làm tách data store. Liên kết: U03.1/U04.1/U11.1/U14.1.

## 10 · CLI

Giá trị: interactive/print, stdin, output formats/schema, working directory, session, tool restrictions và timeout/budget. Đọc use cases CI/piping/batch/JSON, flags/settings/environment theo cấu trúc, troubleshoot và các ví dụ parser.

Chọn cho chặng 10/11: consumer đọc execution status và business payload riêng; invalid/partial/denied không biến thành clean. O25 xác nhận Claude JSON envelope có metadata/result; khi có schema, dữ liệu theo schema nằm trong structured_output. O16 mô tả Codex exec khác. Các ví dụ `jq '.issues[]'` trực tiếp ở envelope hoặc cú pháp `. {name,...}` không đủ làm parser mẫu. Một prompt yêu cầu JSON không thay thế schema validation và kiểm ý nghĩa.

Không chuyển hướng Permission Denied → dangerously-skip-permissions thành cách chữa lỗi mặc định. Không batch gửi mọi file/log, không overwrite test với model output. CI chỉ tạo evidence; quyền post comment, merge hay deploy phải xét riêng. Liên kết: L10/L11, A05.

## Các phần còn lại

| Phần | Đã xem | Quyết định |
| --- | --- | --- |
| README, INDEX, CATALOG, QUICK_REFERENCE | Cấu trúc, bảng capability/use case và đường dẫn | Tra cứu; không sao chép số lượng commands/models làm kiến thức cốt lõi |
| LEARNING-ROADMAP | Milestones, prerequisites, exercises và level scoring | Giữ dependency/scaffolding; bỏ “đã dùng → mastered”, không hứa hero trong cuối tuần |
| self-assessment + lesson-quiz | Flow, scoring, output, error paths; question bank lấy mẫu 01/02/06/10 | Dùng diagnostic gợi ý bài, không khóa node, không sao chép đề/đáp án |
| local-progress | load/save/import/export/reset và textarea handling | Chưa import vào Feedcode: session-only hiện tại khác localStorage/import; schema/size/concurrency/privacy cần delta riêng |
| scripts + tests + CI | Validator/link checker, build structure, test suites inventory và workflows phạm vi | Học content QA; tests build website/EPUB không chứng minh các hook/plugin/MCP ví dụ chạy đúng |
| docs/ROADMAP và TASKS | Vision, milestones, deliverable paths, deferred scope | Là kế hoạch upstream; không suy ra RECIPES/agent-manifest/quickstart đã tồn tại chỉ vì liệt kê |
| claude_concepts_guide | Feature comparison/integration/customer support flow và plugin schema | Có schema plugin YAML mang tính khái niệm khác manifest JSON thật; dùng bài tìm sai khác, không dùng làm config |
| clean-code-rules | Toàn bộ bộ quy tắc ngắn | Chọn naming, small changes, meaningful tests; số dòng/asserts/exceptions là heuristic theo ngữ cảnh |
| resources/resources.md | Directory, links, design system và workflow concepts | Dùng làm đầu mối; link bên ngoài chưa đọc không tính là nguồn đã kiểm |
| prompts/remotion-video | Cấu trúc workflow và các bước có side effect | Không thuộc learning path coding agent chính; không chạy hay bê auto-commit/publish |
| Coding-with-AI PDF | Text của 18 trang, case greenfield/brownfield, giới hạn slide | Chọn cách đặt yêu cầu → plan → verify; số liệu, giá/model 12/2025 và “tests free” không đưa thành thông tin hiện hành; có slide placeholder |
| Agent SDK PDF | Render và đọc 15 trang; lần extract ảnh đầu bị lỗi màu, thay bằng native PDF render | Có watermark NotebookLM; không coi là slide workshop Anthropic gốc. Chọn vòng context→action→verify dưới dạng ví dụ Feedcode, nguồn kỹ thuật dùng docs chính thức |
| vi | Lấy mẫu memory, skills, plugins; không line-by-line tất cả 107 file | Bản dịch có drift: `# remember` còn ở memory quick reference; skills ghi 2.1.283; viết VI/EN cùng meaning từ một source of truth |
| ja/uk/zh và assets | Chỉ kiểm kê/hash | Không cần cho VI/EN hiện tại; không tuyên bố đã kiểm dịch/nội dung hình |
| LICENSE/SECURITY/CONTRIBUTING/STYLE/CLAUDE | License đầy đủ; policy/structure liên quan | Metadata/tham khảo, không áp dụng nội quy external repo lên workspace của người dùng |

## Các quyết định đã sửa sau review

1. Không nhân bản 10 module thành 10 node mới: gắn 28 ý biên tập vào 14 node hiện có.
2. Không đưa mọi lab vào đường chính: 14 bài mở rộng và 5 tool lab tùy chọn; nhánh 13/14 vẫn bỏ qua được.
3. Không sao chép điểm master/proficient: assessment bằng artifact, ca sai và tình huống chuyển giao.
4. Không coi hàm toy là backend, MCP hay production auth; tách rõ capstone hệ thống thật trong kế hoạch.
5. Không chứng minh ví dụ bằng test docs/HTTP 200; mọi lab mới còn NOT_RUN.
6. Không dùng slide NotebookLM hay author field làm chứng cứ Anthropic chính thức.
7. Không hứa cấu hình portably hoạt động: ma trận Claude/Codex dùng nguồn riêng và yêu cầu smoke check version riêng.

Nguồn path/line bất biến có trong `matrix.json`, `findings.json`, `coverage.json` và `section-map.csv`. Nguồn chính thức O01–O25 nằm trong [sources.md](sources.md).
