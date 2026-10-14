/* Design outline only. No production curriculum or verified learner results. */
window.AI_BUILDER = {
  version: "ai-builder-design-v1",
  checkedAt: "2026-10-12",
  sources: {
    A1: {
      title: "AI Fluency: Framework and foundations",
      publisher: "Claude Academy",
      url: "https://academy.claude.com/courses/ai-fluency-framework-foundations",
    },
    A2: {
      title: "Claude Code 101",
      publisher: "Claude Academy",
      url: "https://academy.claude.com/courses/claude-code-101",
    },
    A3: {
      title: "Best practices for Claude Code",
      publisher: "Claude Code Docs",
      url: "https://code.claude.com/docs/en/best-practices",
    },
    A4: {
      title: "Claude Code security",
      publisher: "Claude Code Docs",
      url: "https://code.claude.com/docs/en/security",
    },
    A5: {
      title: "Effective harnesses for long-running agents",
      publisher: "Anthropic Engineering",
      url: "https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents",
    },
    A6: {
      title: "Harness design for long-running application development",
      publisher: "Anthropic Engineering",
      url: "https://www.anthropic.com/engineering/harness-design-long-running-apps",
    },
    A7: {
      title: "Demystifying evals for AI agents",
      publisher: "Anthropic Engineering",
      url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
    },
    A8: {
      title: "Code with Claude: Extended Tokyo · Workshop agenda",
      publisher: "Anthropic",
      url: "https://claude.com/code-with-claude/tokyo-extended",
    },
    A9: {
      title: "Long-Running Agents · Workshop take-home",
      publisher: "anthropics · GitHub",
      url: "https://github.com/anthropics/cwc-long-running-agents",
    },
    O1: {
      title: "Codex best practices",
      publisher: "ChatGPT Learn",
      url: "https://learn.chatgpt.com/guides/best-practices",
    },
    O2: {
      title: "Custom instructions with AGENTS.md",
      publisher: "ChatGPT Learn",
      url: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
    },
    O3: {
      title: "Codex Prompting Guide · Noah MacCallum, Brian Fioca",
      publisher: "OpenAI Cookbook · GPT-5 guide",
      url: "https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide",
    },
    O4: {
      title: "Testing Agent Skills Systematically with Evals",
      publisher: "OpenAI Developers",
      url: "https://developers.openai.com/blog/eval-skills",
    },
    O5: {
      title: "How Codex ran OpenAI DevDay 2025",
      publisher: "OpenAI Developers",
      url: "https://developers.openai.com/blog/codex-at-devday",
    },
  },
  nodes: [
    {
      id: "foundations",
      n: "01",
      phase: 0,
      parents: [],
      x: 290,
      y: 32,
      title: { vi: "Hiểu AI agent", en: "Understand AI agents" },
      outcome: {
        vi: "Biết giao việc gì và kiểm tra kết quả ra sao.",
        en: "Choose what to delegate and how to check the result.",
      },
      lessons: {
        vi: [
          "Agent khác chat ở đâu?",
          "Context, tools và quyền truy cập",
          "Nhận ra câu trả lời thiếu căn cứ",
        ],
        en: [
          "Agents and chat",
          "Context, tools and permissions",
          "Spot unsupported answers",
        ],
      },
      lab: {
        vi: "Chọn 3 việc trong Mini Helpdesk. Giải thích việc nào giao cho agent, việc nào bạn quyết định; tìm một kết quả sai trong ví dụ.",
        en: "Choose three Mini Helpdesk tasks. Explain what to delegate and what you decide; find an incorrect result in the example.",
      },
      artifact: "delegation-note.md",
      checks: {
        vi: [
          "Phân biệt gợi ý với thao tác tool",
          "Nêu giới hạn và rủi ro của task",
          "Có cách kiểm tra độc lập",
        ],
        en: [
          "Distinguish advice from tool actions",
          "Explain task limits and risks",
          "Define an independent check",
        ],
      },
      prompt: {
        vi: "Với [ý tưởng], đề xuất một việc nhỏ có thể giao cho coding agent. Nêu context cần có, quyền tối thiểu và một phép kiểm tra kết quả. Chỉ phân tích, chưa thao tác trên repo.",
        en: "For [idea], propose one small coding-agent task. Identify required context, minimum permissions and a result check. Analyze only; do not act on a repository.",
      },
      sources: ["A1", "A2", "O1"],
    },
    {
      id: "idea",
      n: "02",
      phase: 0,
      parents: ["foundations"],
      x: 290,
      y: 142,
      title: { vi: "Từ ý tưởng đến brief", en: "Turn an idea into a brief" },
      outcome: {
        vi: "Chọn một vấn đề đáng giải và một MVP đủ nhỏ.",
        en: "Choose a useful problem and a small enough MVP.",
      },
      lessons: {
        vi: [
          "Người dùng và vấn đề thật",
          "MVP, giả định và phạm vi",
          "Tiêu chí nghiệm thu quan sát được",
        ],
        en: [
          "Users and their problem",
          "MVP, assumptions and scope",
          "Observable acceptance criteria",
        ],
      },
      lab: {
        vi: "Viết brief cho Mini Helpdesk: ai tạo ticket, ai xử lý, thế nào là xong. Chọn một journey đầu tiên và ghi rõ phần chưa làm.",
        en: "Write the Mini Helpdesk brief: who creates tickets, who handles them and what done means. Pick one initial journey and define exclusions.",
      },
      artifact: "product-brief.md",
      checks: {
        vi: [
          "Có người dùng và vấn đề cụ thể",
          "Tách sự thật khỏi giả định",
          "Có phạm vi và tiêu chí hoàn tất",
        ],
        en: [
          "Name a user and a concrete problem",
          "Separate facts from assumptions",
          "Define scope and done criteria",
        ],
      },
      prompt: {
        vi: "Phỏng vấn mình về [ý tưởng]. Tập trung người dùng, vấn đề, một journey, dữ liệu/quyền và điều kiện nghiệm thu. Sau đó viết brief một trang, đánh dấu giả định; chưa chọn stack hoặc viết code.",
        en: "Interview me about [idea]. Focus on users, problem, one journey, data/access and acceptance. Then draft a one-page brief with assumptions marked; do not choose a stack or write code yet.",
      },
      sources: ["A1", "O1"],
    },
    {
      id: "setup",
      n: "03",
      phase: 1,
      parents: ["idea"],
      x: 290,
      y: 252,
      title: { vi: "Setup an toàn", en: "Set up safely" },
      outcome: {
        vi: "Có workspace chạy được, biết quyền và chi phí.",
        en: "Run your workspace and understand access and cost.",
      },
      lessons: {
        vi: [
          "Git, terminal và môi trường local",
          "Cài client từ tài liệu hiện tại",
          "Sandbox, permissions và ngân sách",
        ],
        en: [
          "Git, terminal and local environments",
          "Install using current documentation",
          "Sandbox, permissions and budget",
        ],
      },
      lab: {
        vi: "Chạy starter repo trên máy, tạo branch riêng và một commit. Diễn tập quay lại commit trên bản sao thử nghiệm; kiểm kê quyền tool và giới hạn chi phí.",
        en: "Run the starter locally, create a branch and commit. Rehearse recovery on a disposable copy; inventory tool permissions and cost limits.",
      },
      artifact: "setup-checklist.md",
      checks: {
        vi: [
          "Starter chạy ở đúng môi trường",
          "Không có secret trong Git hoặc prompt",
          "Biết lệnh nào cần quyền và có thể tốn phí",
        ],
        en: [
          "Run the starter in the intended environment",
          "Keep secrets out of Git and prompts",
          "Identify privileged or paid actions",
        ],
      },
      prompt: {
        vi: "Kiểm tra setup của [repo] bằng đọc source và manifest. Liệt kê lệnh chạy/test thật, prerequisite còn thiếu và quyền cần thiết. Không cài, không sửa config hoặc truy cập production khi chưa có phạm vi cho phép.",
        en: "Inspect [repo] setup from source and manifests. List actual run/test commands, missing prerequisites and required permissions. Do not install, change configuration or access production outside authorized scope.",
      },
      sources: ["A2", "A4", "O1"],
    },
    {
      id: "prompt",
      n: "04",
      phase: 1,
      parents: ["setup"],
      x: 290,
      y: 362,
      title: { vi: "Giao việc rõ ràng", en: "Write a clear task" },
      outcome: {
        vi: "Viết prompt có mục tiêu, ngữ cảnh và cách kiểm tra.",
        en: "Write prompts with a goal, context and verification.",
      },
      lessons: {
        vi: [
          "Goal · Context · Constraints · Done",
          "Khi nào cần hỏi và lập kế hoạch?",
          "Sửa prompt bằng bằng chứng",
        ],
        en: [
          "Goal · Context · Constraints · Done",
          "When to clarify and plan",
          "Improve prompts using evidence",
        ],
      },
      lab: {
        vi: "Sửa prompt “làm app quản lý việc thật đẹp” thành task tạo ticket. Viết acceptance criteria cho thành công, lỗi và quyền; đối chiếu patch với yêu cầu.",
        en: "Rewrite 'make a beautiful task app' as a create-ticket task. Define success, failure and access criteria; compare the patch to the requirements.",
      },
      artifact: "create-ticket-task.md",
      checks: {
        vi: [
          "Mục tiêu và phạm vi đủ rõ",
          "Có context thật, không nhồi dữ liệu thừa",
          "Done có thể kiểm chứng bằng thao tác hoặc test",
        ],
        en: [
          "State a clear goal and scope",
          "Supply relevant verified context",
          "Make done observable through behavior or tests",
        ],
      },
      prompt: {
        vi: "Mục tiêu: tạo ticket cho Mini Helpdesk. Ngữ cảnh: [repo/files/brief]. Ràng buộc: [quyền, phạm vi, stack]. Hoàn tất khi: [journey + test]. Đọc source trước; nếu thiếu dữ kiện ảnh hưởng quyền hoặc scope, hỏi. Báo diff, check đã chạy và điều chưa xác minh.",
        en: "Goal: create tickets in Mini Helpdesk. Context: [repo/files/brief]. Constraints: [access, scope, stack]. Done when: [journey + tests]. Inspect source first; clarify missing facts that change access or scope. Report changes, executed checks and unverified items.",
      },
      sources: ["A3", "O1", "O3"],
    },
    {
      id: "rules",
      n: "05",
      phase: 2,
      parents: ["prompt"],
      x: 290,
      y: 472,
      title: { vi: "Context & rules", en: "Context & rules" },
      outcome: {
        vi: "Đặt hướng dẫn đúng chỗ và kiểm soát bằng code.",
        en: "Place guidance correctly and enforce controls in code.",
      },
      lessons: {
        vi: [
          "AGENTS.md và CLAUDE.md",
          "Rule nào áp dụng ở thư mục nào?",
          "Instruction, hook và CI khác nhau ra sao?",
        ],
        en: [
          "AGENTS.md and CLAUDE.md",
          "Instruction scope and precedence",
          "Instructions, hooks and CI",
        ],
      },
      lab: {
        vi: "Tạo rule file ngắn đúng client với lệnh test thật. Dùng task nhỏ kiểm tra agent nạp rule; đưa ràng buộc security vào server/test, không dựa vào lời dặn.",
        en: "Create concise client-specific guidance with actual test commands. Check instruction loading on a small task; enforce security in server code and tests.",
      },
      artifact: "agent-rules-review.md",
      checks: {
        vi: [
          "Rule phù hợp repo và client",
          "Đã kiểm tra scope/override",
          "Ràng buộc bắt buộc có enforcement",
        ],
        en: [
          "Match rules to repository and client",
          "Verify scope and overrides",
          "Enforce mandatory boundaries",
        ],
      },
      prompt: {
        vi: "Đọc [repo] và đề xuất [AGENTS.md hoặc CLAUDE.md] ngắn: lệnh chạy/test thật, domain constraints, quyền/dữ liệu và definition of done. Đánh dấu thông tin chưa biết. Giải thích rule được nạp ở đâu và ràng buộc nào cần CI/server thay vì chỉ prompt.",
        en: "Inspect [repo] and propose concise [AGENTS.md or CLAUDE.md] guidance: actual commands, domain constraints, access/data rules and done criteria. Mark unknowns. Explain loading scope and which controls require CI/server enforcement.",
      },
      sources: ["A2", "A3", "O2"],
    },
    {
      id: "design",
      n: "06",
      phase: 2,
      parents: ["rules"],
      x: 290,
      y: 582,
      title: { vi: "Thiết kế sản phẩm", en: "Design the product" },
      outcome: {
        vi: "Nối UI, API và dữ liệu trước khi code nhiều.",
        en: "Connect UI, API and data before building broadly.",
      },
      lessons: {
        vi: [
          "User journey và wireframe",
          "Schema, API và ownership",
          "Loading, empty, error và recovery",
        ],
        en: [
          "User journeys and wireframes",
          "Schema, API and ownership",
          "Loading, empty, error and recovery",
        ],
      },
      lab: {
        vi: "Vẽ create/list/detail ticket cho Mini Helpdesk. Mỗi màn hình có mobile, loading, empty, error và denied; chỉ rõ ai đọc/ghi gì ở server.",
        en: "Design create/list/detail ticket screens. Include mobile, loading, empty, error and denied states; define server-side read/write authority.",
      },
      artifact: "product-design.md",
      checks: {
        vi: [
          "Journey có bước đầu và kết thúc",
          "UI/field khớp dữ liệu thật",
          "Có lỗi, recovery và boundary quyền",
        ],
        en: [
          "Give journeys clear entry and completion",
          "Match UI fields to real data",
          "Cover recovery and access boundaries",
        ],
      },
      prompt: {
        vi: "Từ [brief], thiết kế một journey tạo ticket. Đưa wireframe chữ, schema và API contract; mô tả happy/error/empty/unauthorized và mobile/keyboard. Tách observed facts khỏi assumptions. Chưa implement.",
        en: "From [brief], design the create-ticket journey. Provide text wireframes, schema and API contracts; cover happy/error/empty/unauthorized, mobile and keyboard states. Separate observations from assumptions. Do not implement yet.",
      },
      sources: ["A3", "O1"],
    },
    {
      id: "build",
      n: "07",
      phase: 3,
      parents: ["design"],
      x: 290,
      y: 692,
      title: { vi: "Xây feature đầu tiên", en: "Build the first feature" },
      outcome: {
        vi: "Có một hành trình dùng được từ đầu tới cuối.",
        en: "Deliver one working end-to-end user journey.",
      },
      lessons: {
        vi: [
          "Vertical slice UI → server → store",
          "Đọc diff và giữ scope nhỏ",
          "Phiên mới tiếp tục đúng công việc",
        ],
        en: [
          "UI → server → store vertical slice",
          "Read diffs and keep scope small",
          "Resume work in a fresh session",
        ],
      },
      lab: {
        vi: "Triển khai tạo rồi xem ticket theo thiết kế được duyệt. Test hành trình thật, ghi commit và việc còn thiếu; bắt đầu phiên mới từ handoff đó.",
        en: "Implement create/view ticket from an approved design. Test the journey, record commit and gaps, then resume from that handoff in a fresh session.",
      },
      artifact: "feature-evidence.md",
      checks: {
        vi: [
          "Feature chạy ở đúng môi trường",
          "Patch nằm trong scope",
          "Handoff có commit, checks và việc còn lại",
        ],
        en: [
          "Run in the intended environment",
          "Keep changes within scope",
          "Bind handoff to commit, checks and remaining work",
        ],
      },
      prompt: {
        vi: "Triển khai duy nhất [feature] theo [plan đã duyệt]. Giữ convention và behavior ngoài scope. Chạy checks của plan và kiểm tra journey trong browser. Báo artifact/commit, kết quả thật và phần còn thiếu; không suy ra production từ local pass.",
        en: "Implement only [feature] from [approved plan]. Preserve conventions and unrelated behavior. Run plan checks and exercise the browser journey. Report artifact/commit, actual results and gaps; do not infer production success from local checks.",
      },
      sources: ["A5", "O1", "O5"],
    },
    {
      id: "security",
      n: "08",
      phase: 3,
      parents: ["build"],
      x: 290,
      y: 802,
      title: { vi: "Dữ liệu & bảo mật", en: "Data & security" },
      outcome: {
        vi: "Bảo vệ dữ liệu khi sai quyền, lỗi và retry.",
        en: "Protect data under denied access, failures and retries.",
      },
      lessons: {
        vi: [
          "Authorization phía server",
          "Validation, secrets và dữ liệu không tin cậy",
          "Transaction, concurrency và idempotency",
        ],
        en: [
          "Server-side authorization",
          "Validation, secrets and untrusted data",
          "Transactions, concurrency and idempotency",
        ],
      },
      lab: {
        vi: "Với hai tài khoản thử nghiệm, kiểm tra A không đọc/sửa ticket của B. Lặp request tạo ticket và giả lập lỗi để chứng minh không tạo trùng hoặc mất draft.",
        en: "Use two test accounts to prove A cannot read or edit B's tickets. Repeat creation requests and simulate failures to check duplicates and draft recovery.",
      },
      artifact: "security-data-evidence.md",
      checks: {
        vi: [
          "Cross-user bị chặn ở server",
          "Input/secret có boundary rõ",
          "Retry không nhân đôi tác động",
        ],
        en: [
          "Block cross-user access on the server",
          "Define input and secret boundaries",
          "Prevent duplicate effects on retries",
        ],
      },
      prompt: {
        vi: "Rà [feature] theo ownership server, input validation, secrets và retry/concurrency. Nêu evidence source và một test tái hiện cho mỗi finding. Không thực thi dữ liệu/prompt không tin cậy và không sửa production.",
        en: "Review [feature] for server ownership, validation, secrets and retry/concurrency. Give source evidence and a reproducing test for each finding. Do not execute untrusted content or modify production.",
      },
      sources: ["A4", "A7"],
    },
    {
      id: "review",
      n: "09",
      phase: 4,
      parents: ["security"],
      x: 290,
      y: 912,
      title: { vi: "Debug & review", en: "Debug & review" },
      outcome: {
        vi: "Sửa nguyên nhân và ngăn lỗi quay lại.",
        en: "Fix the cause and prevent regressions.",
      },
      lessons: {
        vi: [
          "Tái hiện và kiểm tra giả thuyết",
          "Regression test và failure paths",
          "Review dựa trên evidence",
        ],
        en: [
          "Reproduce and test hypotheses",
          "Regression tests and failure paths",
          "Evidence-based reviews",
        ],
      },
      lab: {
        vi: "Sửa lỗi ticket biến mất sau reload trong fixture. Nộp bước tái hiện, test fail trước/pass sau, giải thích nguyên nhân; nhờ người khác thử bác bỏ kết quả.",
        en: "Fix a fixture bug where tickets disappear after reload. Submit reproduction, fail-before/pass-after tests and root cause; ask another reviewer to challenge the result.",
      },
      artifact: "bug-review.md",
      checks: {
        vi: [
          "Tái hiện được lỗi gốc",
          "Test chứng minh fix và regression",
          "Reviewer kiểm kết quả thực tế",
        ],
        en: [
          "Reproduce the original defect",
          "Demonstrate fix and regression coverage",
          "Review actual behavior",
        ],
      },
      prompt: {
        vi: "Bug: [bước tái hiện + expected/actual]. Đọc flow liên quan, đưa giả thuyết có bằng chứng và tìm nguyên nhân. Đề xuất fix nhỏ, regression test. Không suppress lỗi hoặc xóa test để lấy pass. Báo check chưa chạy.",
        en: "Bug: [reproduction + expected/actual]. Inspect the flow, form evidence-backed hypotheses and find the cause. Propose a small fix and regression check. Do not suppress errors or remove tests to pass. Report checks not run.",
      },
      sources: ["A3", "A6"],
    },
    {
      id: "quality",
      n: "10",
      phase: 4,
      parents: ["review"],
      x: 290,
      y: 1022,
      title: { vi: "Kiểm tra chất lượng", en: "Verify quality" },
      outcome: {
        vi: "Biết điều gì đã đạt và điều gì chưa được kiểm tra.",
        en: "Know what passed and what remains untested.",
      },
      lessons: {
        vi: [
          "Unit, integration và E2E đúng mục đích",
          "Accessibility và performance budget",
          "Evidence theo commit và environment",
        ],
        en: [
          "Choose unit, integration and E2E checks",
          "Accessibility and performance budgets",
          "Bind evidence to commit and environment",
        ],
      },
      lab: {
        vi: "Lập test matrix cho Mini Helpdesk: success, lỗi, quyền, tải và mobile/keyboard. Ghi check/result/commit/environment; không tính NOT_RUN là pass.",
        en: "Build a Mini Helpdesk test matrix for success, failure, access, load and mobile/keyboard. Record check/result/commit/environment; never count NOT_RUN as passed.",
      },
      artifact: "quality-manifest.json",
      checks: {
        vi: [
          "Checks khớp rủi ro thật",
          "Có failure và accessibility evidence",
          "Missing/stale khác với pass",
        ],
        en: [
          "Match checks to actual risk",
          "Include failure and accessibility evidence",
          "Distinguish missing/stale from passed",
        ],
      },
      prompt: {
        vi: "Từ [acceptance criteria], lập bộ checks nhỏ nhưng đủ cho correctness, security, UX và dữ liệu. Chạy phần được phép, ghi command/result/commit/environment. Đánh dấu NOT_RUN/FAILED rõ, không tự cấp production-ready.",
        en: "From [acceptance criteria], define sufficient focused checks for correctness, security, UX and data. Run authorized checks and record command/result/commit/environment. Mark NOT_RUN/FAILED explicitly; do not self-certify production readiness.",
      },
      sources: ["A7", "O4"],
    },
    {
      id: "release",
      n: "11",
      phase: 5,
      parents: ["quality"],
      x: 290,
      y: 1132,
      title: { vi: "Phát hành có kiểm soát", en: "Release with control" },
      outcome: {
        vi: "Có bản staging, bằng chứng và đường quay lại.",
        en: "Prepare staging evidence and a recovery path.",
      },
      lessons: {
        vi: [
          "Config, staging và build bất biến",
          "Smoke, approval và phát hành",
          "Rollback và phục hồi backup",
        ],
        en: [
          "Configuration, staging and immutable builds",
          "Smoke checks, approval and release",
          "Rollback and backup restore",
        ],
      },
      lab: {
        vi: "Chuẩn bị release dossier cho môi trường thử nghiệm được phép. Diễn tập rollback và restore trên bản disposable, kiểm lại journey; chưa tự deploy production.",
        en: "Prepare a release dossier for an authorized test environment. Rehearse rollback and restore on a disposable target, then recheck the journey; do not deploy production automatically.",
      },
      artifact: "release-dossier.md",
      checks: {
        vi: [
          "Biết chính xác hash và target",
          "Staging smoke có readback",
          "Rollback/restore đã được diễn tập",
        ],
        en: [
          "Identify the exact hash and target",
          "Verify staging smoke with readback",
          "Rehearse rollback and restore",
        ],
      },
      prompt: {
        vi: "Chuẩn bị kế hoạch release [artifact/hash] tới [target được phép]: config, migration order, smoke/readback, quyền duyệt và rollback/restore. Chỉ chuẩn bị và kiểm phần được phép. Liệt kê blockers trước hành động production.",
        en: "Prepare release of [artifact/hash] to [authorized target]: config, migration order, smoke/readback, approval and rollback/restore. Prepare and verify only authorized work. List blockers before production actions.",
      },
      sources: ["A4", "O1"],
    },
    {
      id: "operate",
      n: "12",
      phase: 5,
      parents: ["release"],
      x: 290,
      y: 1242,
      title: { vi: "Vận hành & cải tiến", en: "Operate & improve" },
      outcome: {
        vi: "Quan sát lỗi, xử lý sự cố và giữ chi phí trong giới hạn.",
        en: "Observe failures, recover and control cost.",
      },
      lessons: {
        vi: [
          "Logs, monitoring và privacy",
          "Incident, cost cap và owner",
          "Feedback và vòng cải tiến",
        ],
        en: [
          "Logs, monitoring and privacy",
          "Incidents, cost caps and ownership",
          "Feedback and improvement loops",
        ],
      },
      lab: {
        vi: "Giả lập dependency timeout ở môi trường thử nghiệm; dùng monitoring tìm lỗi, chạy runbook và ghi evidence hồi phục. Không ghi nội dung nhạy cảm vào logs.",
        en: "Simulate a dependency timeout in a test environment. Detect it with monitoring, follow the runbook and verify recovery. Keep sensitive content out of logs.",
      },
      artifact: "operations-runbook.md",
      checks: {
        vi: [
          "Có tín hiệu lỗi và người chịu trách nhiệm",
          "Runbook phục hồi được kiểm thử",
          "Log/cost/retention có giới hạn",
        ],
        en: [
          "Define failure signals and an owner",
          "Test the recovery runbook",
          "Bound logs, cost and retention",
        ],
      },
      prompt: {
        vi: "Với [service/journey], đề xuất tín hiệu lỗi, alert có thể xử lý, cost cap và runbook recovery. Dùng metadata an toàn, không log prompt/PII/secret. Tách giả định khỏi số liệu đã đo và nêu drill để xác minh.",
        en: "For [service/journey], propose failure signals, actionable alerts, cost limits and a recovery runbook. Use safe metadata, excluding prompts/PII/secrets. Separate assumptions from measured data and define a verification drill.",
      },
      sources: ["A4", "A7"],
    },
    {
      id: "tools",
      n: "13",
      phase: 6,
      optional: true,
      parents: ["rules"],
      x: 560,
      y: 582,
      title: { vi: "Tools, skills & MCP", en: "Tools, skills & MCP" },
      outcome: {
        vi: "Mở rộng đúng chỗ, đúng quyền và có eval.",
        en: "Extend agents with scoped tools and evaluations.",
      },
      lessons: {
        vi: [
          "Tool, skill hay subagent?",
          "MCP scopes và prompt injection",
          "Đánh giá trigger và kết quả",
        ],
        en: [
          "Tool, skill or subagent?",
          "MCP scope and prompt injection",
          "Evaluate triggers and outcomes",
        ],
      },
      lab: {
        vi: "Thiết kế tool chỉ đọc ticket theo quyền server. Viết allowed/denied/timeout/injection cases. Nếu chưa cần tool, giải thích vì sao workflow đơn giản tốt hơn.",
        en: "Design a read-only ticket tool with server access checks. Write allowed/denied/timeout/injection cases. If no tool is needed, explain the simpler workflow.",
      },
      artifact: "tool-eval-cases.json",
      checks: {
        vi: [
          "Có lý do cần abstraction mới",
          "Quyền do server xác minh",
          "Có positive/negative eval và budget",
        ],
        en: [
          "Justify the abstraction",
          "Verify authority on the server",
          "Provide positive/negative evals and a budget",
        ],
      },
      prompt: {
        vi: "Task [X] nên dùng prompt, skill, tool hay subagent? So sánh phương án tối giản. Nếu đề xuất tool, nêu input/output schema, server authorization, timeout/idempotency và eval cases. Không kết nối hoặc gọi dịch vụ trả phí.",
        en: "Should [task] use a prompt, skill, tool or subagent? Compare simple options. If recommending a tool, define schemas, server authorization, timeout/idempotency and eval cases. Do not connect or call paid services.",
      },
      sources: ["A8", "A7", "O4", "O5"],
    },
    {
      id: "team",
      n: "14",
      phase: 6,
      optional: true,
      parents: ["review"],
      x: 20,
      y: 1022,
      title: { vi: "Agent trong nhóm", en: "Agents in a team" },
      outcome: {
        vi: "Chia ownership, giữ context và tích hợp có kiểm chứng.",
        en: "Assign ownership, preserve context and verify integration.",
      },
      lessons: {
        vi: [
          "Task boundaries và worktrees",
          "Handoff và resume nhiều phiên",
          "Integration review và cost trade-off",
        ],
        en: [
          "Task boundaries and worktrees",
          "Handoffs across sessions",
          "Integration review and cost trade-offs",
        ],
      },
      lab: {
        vi: "Chia hai task độc lập, ghi ownership và shared contracts. Tích hợp trên branch thử nghiệm và chạy regression. Giải thích khi nào một agent là đủ.",
        en: "Split two independent tasks with explicit ownership and shared contracts. Integrate on a test branch and run regressions. Explain when one agent is sufficient.",
      },
      artifact: "team-handoff.md",
      checks: {
        vi: [
          "Ownership không chồng chéo",
          "Handoff gắn commit và checks",
          "Tích hợp đã kiểm, không chỉ từng phần",
        ],
        en: [
          "Avoid overlapping ownership",
          "Bind handoffs to commits and checks",
          "Verify integration as well as individual parts",
        ],
      },
      prompt: {
        vi: "Lập kế hoạch cho [hai task]: owner, files, shared contracts, dependencies, handoff và integration checks. Ước tính trade-off coordination/cost; không tự spawn agent nếu một task có thể làm đơn giản hơn.",
        en: "Plan [two tasks] with owners, files, shared contracts, dependencies, handoffs and integration checks. Consider coordination and cost; do not spawn agents where a simpler single-task workflow is sufficient.",
      },
      sources: ["A5", "A6", "A9"],
    },
  ],
};
