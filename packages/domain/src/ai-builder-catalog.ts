import type { Text } from "./catalog";
export type BuilderClient = "claude" | "codex";
export interface BuilderStage {
  id: string;
  n: string;
  phase: number;
  optional?: boolean;
  parents: string[];
  x: number;
  y: number;
  title: Text;
  outcome: Text;
  lessons: { vi: string[]; en: string[] };
  lab: Text;
  artifact: string;
  checks: { vi: string[]; en: string[] };
  prompt: Text;
  sources: string[];
}
export const builderVersion = "ai-builder-curriculum-v3";
export const builderCheckedAt = "2026-10-13";
export const builderLabDownload = "/downloads/ai-builder-lab.zip";
export const builderPhases: Text[] = [
  {
    vi: "Xác định vấn đề",
    en: "Define the problem",
  },
  {
    vi: "Chuẩn bị",
    en: "Prepare",
  },
  {
    vi: "Thiết kế",
    en: "Design",
  },
  {
    vi: "Xây dựng",
    en: "Build",
  },
  {
    vi: "Kiểm chứng",
    en: "Verify",
  },
  {
    vi: "Phát hành & vận hành",
    en: "Release & operate",
  },
];
export const builderSources: Record<
  string,
  { title: string; publisher: string; url: string }
> = {
  F: {
    title: "AI Fluency foundations",
    publisher: "Claude Academy",
    url: "https://academy.claude.com/courses/ai-fluency-framework-foundations",
  },
  C101: {
    title: "Claude Code 101",
    publisher: "Claude Academy",
    url: "https://academy.claude.com/courses/claude-code-101",
  },
  CW: {
    title: "Explore → plan → code → commit",
    publisher: "Claude Academy",
    url: "https://academy.claude.com/courses/claude-code-101/the-explore-plan-code-commit-workflow",
  },
  CB: {
    title: "Claude Code best practices",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/best-practices",
  },
  CS: {
    title: "Claude Code security",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/security",
  },
  CV: {
    title: "Verifying unsupervised runs",
    publisher: "Claude Academy",
    url: "https://academy.claude.com/courses/claude-code-in-action/trust-it-verifying-unsupervised-runs",
  },
  CC: {
    title: "Effective context engineering",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
  },
  LH: {
    title: "Effective harnesses for long-running agents · Justin Young",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents",
  },
  HD: {
    title: "Harness design for long-running apps · Prithvi Rajasekaran",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/harness-design-long-running-apps",
  },
  EV: {
    title: "Demystifying evals for AI agents",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
  },
  BA: {
    title: "Building effective agents",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/building-effective-agents",
  },
  WT: {
    title: "Writing effective tools for agents",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/writing-tools-for-agents",
  },
  MCP: {
    title: "Introduction to MCP",
    publisher: "Claude Academy",
    url: "https://academy.claude.com/courses/introduction-to-model-context-protocol",
  },
  OB: {
    title: "Codex best practices",
    publisher: "ChatGPT Learn",
    url: "https://learn.chatgpt.com/guides/best-practices",
  },
  OA: {
    title: "Custom instructions with AGENTS.md",
    publisher: "ChatGPT Learn",
    url: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
  },
  OS: {
    title: "Agent approvals & security",
    publisher: "ChatGPT Learn",
    url: "https://learn.chatgpt.com/docs/agent-approvals-security",
  },
  OL: {
    title: "Run long horizon tasks with Codex · Derrick Choi",
    publisher: "OpenAI Developers",
    url: "https://developers.openai.com/blog/run-long-horizon-tasks-with-codex",
  },
  OE: {
    title: "Testing Agent Skills with Evals · Dominik Kundel, Gabriel Chua",
    publisher: "OpenAI Developers",
    url: "https://developers.openai.com/blog/eval-skills",
  },
  OP: {
    title: "Rethinking skills and prompts · Eric Provencher",
    publisher: "OpenAI Developers",
    url: "https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra",
  },
};
export const builderStages: BuilderStage[] = [
  {
    id: "foundations",
    n: "01",
    phase: 0,
    parents: [],
    x: 450,
    y: 40,
    title: {
      vi: "Hiểu AI agent",
      en: "Understand AI agents",
    },
    outcome: {
      vi: "Biết việc nào giao cho agent và cách kiểm tra.",
      en: "Choose what to delegate and how to check it.",
    },
    lessons: {
      vi: ["Chat và agent", "Giao một việc vừa sức", "Xem kết quả thật"],
      en: [
        "Chat and agents",
        "Delegate one small task",
        "Inspect the actual result",
      ],
    },
    lab: {
      vi: "Chia ba việc trước khi giao cho agent.",
      en: "Break down three tasks before delegating.",
    },
    artifact: "delegation-note.md",
    checks: {
      vi: [
        "Mỗi việc có quyền và cách đối chiếu.",
        "Phần chưa thử được ghi riêng.",
      ],
      en: [
        "Every task has an access limit and a check.",
        "Untested behavior is explicit.",
      ],
    },
    prompt: {
      vi: "Chỉ phân tích ba việc trong delegation-note.md. Chỉ ra quyền tối thiểu, bằng chứng cần có và kết luận nào vượt quá bằng chứng. Chưa sửa file.",
      en: "Only analyze the three tasks in delegation-note.md. Identify minimum access, required evidence and unsupported conclusions. Do not edit files yet.",
    },
    sources: ["F", "C101"],
  },
  {
    id: "idea",
    n: "02",
    phase: 0,
    parents: ["foundations"],
    x: 450,
    y: 150,
    title: {
      vi: "Chốt ý tưởng",
      en: "Shape the idea",
    },
    outcome: {
      vi: "Chọn một vấn đề nhỏ và một luồng cần làm.",
      en: "Choose one small problem and one journey.",
    },
    lessons: {
      vi: [
        "Bắt đầu từ chuyện đang xảy ra",
        "Chọn bản đầu vừa đủ",
        "Nói rõ thế nào là đúng",
      ],
      en: [
        "Start with an actual situation",
        "Choose a small first version",
        "Make success observable",
      ],
    },
    lab: {
      vi: "Viết brief một trang cho Mini Helpdesk.",
      en: "Write a one-page Mini Helpdesk brief.",
    },
    artifact: "product-brief.md",
    checks: {
      vi: [
        "Một luồng có đầu vào và kết quả rõ.",
        "Giả định và phần để sau được ghi riêng.",
      ],
      en: [
        "One journey has clear inputs and results.",
        "Assumptions and later work are separate.",
      ],
    },
    prompt: {
      vi: "Đọc product-brief.md. Tìm chỗ mơ hồ, đề xuất ba ca chấp nhận và cắt phạm vi về một luồng. Không tự thêm email, thanh toán hoặc chatbot. Chỉ phân tích.",
      en: "Read product-brief.md. Find ambiguity, suggest three acceptance cases and reduce scope to one journey. Do not add email, payments or a chatbot. Analysis only.",
    },
    sources: ["F", "OB"],
  },
  {
    id: "setup",
    n: "03",
    phase: 1,
    parents: ["idea"],
    x: 250,
    y: 280,
    title: {
      vi: "Chuẩn bị chỗ làm",
      en: "Set up your workspace",
    },
    outcome: {
      vi: "Chạy app mẫu và biết công cụ được quyền làm gì.",
      en: "Run the starter and understand tool permissions.",
    },
    lessons: {
      vi: [
        "File, thư mục và terminal",
        "Chạy mẫu trước khi nhờ sửa",
        "Kiểm tra quyền đang dùng",
      ],
      en: [
        "Files, folders and terminal",
        "Run the starter before editing",
        "Check the active permissions",
      ],
    },
    lab: {
      vi: "Mở Mini Helpdesk trên máy và ghi lại hiện trạng.",
      en: "Open Mini Helpdesk locally and record the baseline.",
    },
    artifact: "setup-note.md",
    checks: {
      vi: [
        "App mở được, biết lỗi nào là bài tập.",
        "Ghi quyền thực tế; không cấp quyền rộng để thử.",
      ],
      en: [
        "The app opens; exercise failures are identified.",
        "Actual permissions are recorded without granting broad access.",
      ],
    },
    prompt: {
      vi: "Chỉ đọc README.md, model.mjs và tests/build.test.mjs trong lab. Giải thích luồng tạo phiếu bằng lời dễ hiểu; phân biệt lỗi setup với lỗi có chủ ý. Chưa sửa mã hay chạy cài đặt.",
      en: "Read only README.md, model.mjs and tests/build.test.mjs in lab. Explain ticket creation plainly; distinguish setup problems from deliberate bugs. Do not edit code or install anything.",
    },
    sources: ["C101", "CS", "OS"],
  },
  {
    id: "prompt",
    n: "04",
    phase: 1,
    parents: ["setup"],
    x: 600,
    y: 280,
    title: {
      vi: "Giao việc rõ ràng",
      en: "Give a clear task",
    },
    outcome: {
      vi: "Viết prompt mà người khác cũng biết cách kiểm tra.",
      en: "Write a prompt someone else can verify.",
    },
    lessons: {
      vi: [
        "Bốn ý là đủ để bắt đầu",
        "Cho ví dụ đúng và sai",
        "Xem kế hoạch trước khi sửa",
      ],
      en: [
        "Four points to start",
        "Show valid and invalid inputs",
        "Review the plan before edits",
      ],
    },
    lab: {
      vi: "Chuẩn bị task chặng 07; chưa thực hiện thay đổi.",
      en: "Prepare the stage 07 task without implementing it.",
    },
    artifact: "task-07.md",
    checks: {
      vi: [
        "Đủ mục tiêu, ngữ cảnh, giới hạn và ca thử.",
        "Kế hoạch khớp mô tả hàm; chưa nói đã sửa xong.",
      ],
      en: [
        "Goal, context, limits and checks are present.",
        "The plan matches the contract without claiming completion.",
      ],
    },
    prompt: {
      vi: "Đọc model.mjs và tests/build.test.mjs. Lập kế hoạch hoàn thiện createTicket: trim, tiêu đề 1–80 ký tự Unicode, owner mai/nam, id hợp lệ, chỉ trả trường theo mô tả hàm. Nêu ca thử và file cần sửa. Chưa chỉnh file.",
      en: "Read model.mjs and tests/build.test.mjs. Plan createTicket: trim, 1–80 Unicode code-point title, mai/nam owner, valid id, contract fields only. Name tests and files to edit. Do not edit yet.",
    },
    sources: ["OB", "CB", "CW"],
  },
  {
    id: "rules",
    n: "05",
    phase: 2,
    parents: ["prompt"],
    x: 250,
    y: 420,
    title: {
      vi: "Giữ quy tắc gọn",
      en: "Keep project rules clear",
    },
    outcome: {
      vi: "Agent mới vào vẫn biết cách tiếp việc.",
      en: "A fresh session can pick up the work.",
    },
    lessons: {
      vi: [
        "Hướng dẫn như tờ bàn giao",
        "Đưa thông tin đúng lúc",
        "Tiếp việc không phải kể lại mọi thứ",
      ],
      en: [
        "Instructions as a handoff note",
        "Supply context when needed",
        "Resume without replaying everything",
      ],
    },
    lab: {
      vi: "Viết hướng dẫn dự án và thử bàn giao.",
      en: "Write project instructions and try a handoff.",
    },
    artifact: "AGENTS.md / CLAUDE.md + handoff.md",
    checks: {
      vi: [
        "Lệnh trong hướng dẫn chạy được.",
        "Phiên mới biết lỗi còn lại và bước tiếp theo.",
      ],
      en: [
        "Documented commands work.",
        "A fresh session can identify remaining failures and the next step.",
      ],
    },
    prompt: {
      vi: "Đọc README.md. Chỉ tạo [AGENTS.md hoặc CLAUDE.md] và handoff.md trong lab: lệnh chạy/test, phạm vi sửa, trạng thái chưa xong. Không lặp mô tả hàm từ model.mjs, không thêm công cụ.",
      en: "Read README.md. Create only [AGENTS.md or CLAUDE.md] and handoff.md inside lab: run/test commands, edit boundaries and unfinished work. Do not duplicate model.mjs contracts or add tools.",
    },
    sources: ["CC", "OA", "OP"],
  },
  {
    id: "design",
    n: "06",
    phase: 2,
    parents: ["rules"],
    x: 600,
    y: 420,
    title: {
      vi: "Thiết kế luồng dễ dùng",
      en: "Design a usable journey",
    },
    outcome: {
      vi: "Biểu mẫu rõ cả lúc đúng, rỗng và lỗi.",
      en: "Make the form clear in success, empty and error states.",
    },
    lessons: {
      vi: [
        "Vẽ một đường đi",
        "Thiết kế cả khi có trục trặc",
        "Thử như người dùng",
      ],
      en: [
        "Draw one journey",
        "Include the difficult states",
        "Try it as a user",
      ],
    },
    lab: {
      vi: "Soát luồng tạo phiếu trước khi thêm tính năng.",
      en: "Review ticket creation before extending it.",
    },
    artifact: "ui-check.md + index.html/style.css if needed",
    checks: {
      vi: [
        "Lỗi giữ nội dung; thông báo đúng trạng thái.",
        "VI/EN, bàn phím và màn hình hẹp dùng được.",
      ],
      en: [
        "Errors preserve input and feedback matches the state.",
        "Both languages, keyboard and narrow layout are usable.",
      ],
    },
    prompt: {
      vi: "Soát luồng tạo phiếu trong lab ở màn hình hẹp và bằng bàn phím. Chỉ sửa index.html/style.css để giải quyết lỗi quan sát được. Giữ id của ô nhập/nút, quy tắc dữ liệu và logic. Báo ca đã thử, ca chưa thử.",
      en: "Review lab ticket creation on a narrow screen and with keyboard input. Edit only index.html/style.css for observed issues. Preserve control IDs, contracts and logic. Report tested and untested cases.",
    },
    sources: ["HD"],
  },
  {
    id: "build",
    n: "07",
    phase: 3,
    parents: ["design"],
    x: 250,
    y: 560,
    title: {
      vi: "Làm tính năng đầu tiên",
      en: "Build the first feature",
    },
    outcome: {
      vi: "Tạo được phiếu hợp lệ và chặn dữ liệu sai.",
      en: "Create a valid ticket and reject invalid data.",
    },
    lessons: {
      vi: [
        "Làm trọn một việc nhỏ",
        "Kiểm tra ở chỗ nhận dữ liệu",
        "Sửa, thử, xem diff",
      ],
      en: [
        "Finish one small feature",
        "Validate at the receiving function",
        "Edit, check, inspect the diff",
      ],
    },
    lab: {
      vi: "Hoàn thiện createTicket trong model.mjs.",
      en: "Complete createTicket in model.mjs.",
    },
    artifact: "model.mjs + build-check.md",
    checks: {
      vi: [
        "4 test đạt với test gốc; diff chỉ đúng phạm vi.",
        "Đã thử cả dữ liệu đúng và sai trên form.",
      ],
      en: [
        "All 4 original tests pass; the diff stays in scope.",
        "Valid and invalid inputs were exercised in the form.",
      ],
    },
    prompt: {
      vi: "Thực hiện task-07.md. Chỉ sửa createTicket trong model.mjs theo mô tả hàm. Giữ tests nguyên, chạy node --test tests/build.test.mjs rồi báo kết quả và phần giao diện chưa thử. Không thêm dependency.",
      en: "Implement task-07.md. Edit only createTicket in model.mjs according to its contract. Preserve tests, run node --test tests/build.test.mjs and report results plus untested UI behavior. Add no dependency.",
    },
    sources: ["CW", "CB", "LH"],
  },
  {
    id: "security",
    n: "08",
    phase: 3,
    parents: ["build"],
    x: 600,
    y: 560,
    title: {
      vi: "Kiểm tra quyền",
      en: "Check access rules",
    },
    outcome: {
      vi: "Thử được ca cho phép và ca phải từ chối.",
      en: "Test both allowed and denied access.",
    },
    lessons: {
      vi: [
        "Ẩn nút chưa phải chặn quyền",
        "Viết bảng quyền trước",
        "Biết giới hạn của bài học",
      ],
      en: [
        "Hiding a button is not authorization",
        "Write the access table first",
        "Know the lab boundary",
      ],
    },
    lab: {
      vi: "Sửa chính sách đọc phiếu và tự thử ca bị chặn.",
      en: "Fix ticket-read policy and try a denied case.",
    },
    artifact: "model.mjs + access-matrix.md",
    checks: {
      vi: [
        "Đủ ca owner, người khác, admin và khách.",
        "Không gọi quy tắc quyền trong lab là bảo mật production.",
      ],
      en: [
        "Owner, other member, admin and guest cases are covered.",
        "Local policy is not presented as production security.",
      ],
    },
    prompt: {
      vi: "Chỉ sửa canReadTicket trong model.mjs: owner/member và admin có id hợp lệ được đọc; người khác hoặc actor thiếu/sai bị chặn. Giữ test gốc, chạy test access. Nêu rõ bài chưa có auth/backend thật.",
      en: "Edit only canReadTicket in model.mjs: owner/member and an admin with a valid id may read; others or missing/invalid actors deny. Preserve original tests and run access tests. State that this lab has no real auth/backend.",
    },
    sources: ["CS", "OS"],
  },
  {
    id: "review",
    n: "09",
    phase: 4,
    parents: ["security"],
    x: 250,
    y: 700,
    title: {
      vi: "Tìm và sửa lỗi",
      en: "Find and fix a bug",
    },
    outcome: {
      vi: "Tái hiện lỗi trước, sửa có bằng chứng.",
      en: "Reproduce the bug, then verify the fix.",
    },
    lessons: {
      vi: [
        "Làm lỗi xảy ra lại",
        "Sửa nguyên nhân, giữ hành vi cũ",
        "Review bắt đầu từ thay đổi",
      ],
      en: [
        "Make the failure repeatable",
        "Fix the cause and preserve existing behavior",
        "Review the actual change",
      ],
    },
    lab: {
      vi: "Sửa tìm kiếm không dấu, không phân biệt hoa/thường.",
      en: "Fix case- and accent-insensitive search.",
    },
    artifact: "model.mjs + bug-note.md",
    checks: {
      vi: [
        "Có bước tái hiện trước và kết quả sau sửa.",
        "Search và các test trước vẫn đạt.",
      ],
      en: [
        "Before/after reproduction evidence is recorded.",
        "Search and earlier checks still pass.",
      ],
    },
    prompt: {
      vi: "Tái hiện lỗi may in không tìm thấy T01. Chỉ sửa findTickets trong model.mjs để tìm substring không phân biệt hoa/dấu, đ khớp d; trim từ tìm, giữ thứ tự và dữ liệu mẫu. Chạy search rồi build/access tests.",
      en: "Reproduce may in failing to find T01. Edit only findTickets in model.mjs for case/accent-insensitive substring search, including đ/d; trim query and preserve order/seed. Run search, then build/access tests.",
    },
    sources: ["CV"],
  },
  {
    id: "quality",
    n: "10",
    phase: 4,
    parents: ["review"],
    x: 600,
    y: 700,
    title: {
      vi: "Thử cả lúc có lỗi",
      en: "Test beyond the happy path",
    },
    outcome: {
      vi: "Gửi lại một yêu cầu không tạo phiếu trùng.",
      en: "Retrying a request does not create a duplicate ticket.",
    },
    lessons: {
      vi: [
        "Biến yêu cầu thành ca thử",
        "Một yêu cầu, một kết quả",
        "Biết test đang đo điều gì",
      ],
      en: [
        "Turn requirements into checks",
        "One request, one result",
        "Know what the test measures",
      ],
    },
    lab: {
      vi: "Hoàn thiện submitOnce theo mô tả hàm.",
      en: "Complete submitOnce according to its contract.",
    },
    artifact: "model.mjs + quality-cases.md",
    checks: {
      vi: [
        "Replay, conflict và hai ID khác nhau đều được thử.",
        "Test hàm và đánh giá agent được phân biệt.",
      ],
      en: [
        "Replay, conflict and distinct request IDs are tested.",
        "Function checks and agent evaluation are distinguished.",
      ],
    },
    prompt: {
      vi: "Chỉ sửa submitOnce trong model.mjs theo mô tả hàm, giữ tests gốc. Cùng requestId và nội dung sau chuẩn hóa thì trả kết quả đã ghi; khác nội dung báo REQUEST_CONFLICT. Không thay đổi state cũ. Chạy quality và các ca trước; báo giới hạn một tiến trình và dữ liệu trong bộ nhớ.",
      en: "Edit only submitOnce in model.mjs, preserving original tests. Same requestId/canonical input replays the receipt; changed input throws REQUEST_CONFLICT; do not mutate state. Run quality and earlier checks; report the single-process/in-memory limit.",
    },
    sources: ["EV", "OE"],
  },
  {
    id: "release",
    n: "11",
    phase: 5,
    parents: ["quality"],
    x: 250,
    y: 840,
    title: {
      vi: "Chuẩn bị phát hành",
      en: "Prepare a release",
    },
    outcome: {
      vi: "Biết bản local đã thử gì và còn thiếu gì trước khi đưa lên thật.",
      en: "Know what is verified locally and what a real release still needs.",
    },
    lessons: {
      vi: [
        "Chốt một bản để kiểm tra",
        "Local không phải production",
        "Có đường quay lại",
      ],
      en: [
        "Freeze a candidate for review",
        "Local is not production",
        "Plan how to recover",
      ],
    },
    lab: {
      vi: "Lập báo cáo bản local; chưa deploy.",
      en: "Prepare a local candidate report without deploying.",
    },
    artifact: "release-note.md",
    checks: {
      vi: [
        "Bằng chứng gắn với đúng bản đã thử.",
        "Production còn thiếu gì được ghi rõ; chưa deploy.",
      ],
      en: [
        "Evidence identifies the tested candidate.",
        "Production gaps are explicit; nothing was deployed.",
      ],
    },
    prompt: {
      vi: "Chỉ đọc mã/test của lab và viết release-note.md. Ghi lệnh/kết quả thật, phần giao diện đã thử, phần chưa có bằng chứng, điều kiện dừng và rollback đề xuất. Không deploy, không cấu hình cloud, không tự kết luận production-ready.",
      en: "Read lab code/tests and write only release-note.md. Record actual commands/results, exercised UI, missing evidence, stop signals and a proposed rollback. Do not deploy, configure cloud services or claim production readiness.",
    },
    sources: ["CV", "OL"],
  },
  {
    id: "operate",
    n: "12",
    phase: 5,
    parents: ["release"],
    x: 600,
    y: 840,
    title: {
      vi: "Theo dõi và xử lý sự cố",
      en: "Observe and respond",
    },
    outcome: {
      vi: "Đọc log có giới hạn và viết hướng xử lý rõ.",
      en: "Interpret bounded logs and write a clear response.",
    },
    lessons: {
      vi: [
        "Biết đang đo mẫu nào",
        "Log đủ tìm lỗi, ít dữ liệu riêng tư",
        "Xử lý trước, kết luận sau",
      ],
      en: [
        "Define the observation window",
        "Useful logs with less private data",
        "Respond before claiming resolution",
      ],
    },
    lab: {
      vi: "Sửa summarizeEvents và viết incident note từ dữ liệu giả.",
      en: "Fix summarizeEvents and write an incident note from synthetic events.",
    },
    artifact: "model.mjs + incident-note.md",
    checks: {
      vi: [
        "Rỗng, lỗi và chưa rõ không bị trộn với OK.",
        "Có cách xác minh hồi phục; không lộ dữ liệu riêng tư.",
      ],
      en: [
        "Empty, error and unknown are not treated as OK.",
        "Recovery checks are explicit without exposing private payloads.",
      ],
    },
    prompt: {
      vi: "Chỉ sửa summarizeEvents trong model.mjs theo mô tả hàm, chạy operate tests và viết incident-note.md cho mẫu bốn sự kiện. Giữ unknown, mẫu rỗng errorRate=null, không chép nội dung riêng tư. Nêu điều chưa biết; không báo đã hồi phục khi chưa có bằng chứng.",
      en: "Edit only summarizeEvents in model.mjs, run operate tests and write incident-note.md for the four-event sample. Preserve unknown, empty rate=null and exclude private payloads. State unknowns; do not claim recovery without evidence.",
    },
    sources: ["LH", "OL"],
  },
  {
    id: "tools",
    n: "13",
    phase: 6,
    optional: true,
    parents: ["rules"],
    x: 20,
    y: 550,
    title: {
      vi: "Thêm công cụ khi cần",
      en: "Add tools when needed",
    },
    outcome: {
      vi: "Một tool tìm phiếu có mô tả hàm và giới hạn rõ.",
      en: "A ticket-search tool has a clear contract and limits.",
    },
    lessons: {
      vi: [
        "Chỉ thêm tool có việc rõ",
        "Đầu vào và kết quả rõ ràng",
        "Kết nối không tự cấp quyền",
      ],
      en: [
        "Give each tool a clear job",
        "Make inputs and outputs predictable",
        "A connection is not authorization",
      ],
    },
    lab: {
      vi: "Hoàn thiện một tool tìm kiếm local, chưa nối AI/MCP thật.",
      en: "Complete one local search tool without a live AI/MCP connection.",
    },
    artifact: "model.mjs + tool-contract.md",
    checks: {
      vi: [
        "Tên lạ và dữ liệu nhập sai bị từ chối.",
        "Không coi test tool local là eval agent thật.",
      ],
      en: [
        "Unknown names and invalid arguments are rejected.",
        "Local tool checks are not presented as live-agent evaluation.",
      ],
    },
    prompt: {
      vi: "Chỉ sửa runTool trong model.mjs theo mô tả hàm. Dùng findTickets, chỉ cho phép search_tickets, kiểm query và tham số thừa, chỉ trả id/title/status. Giữ tests, chạy tools tests. Không thêm MCP server, khóa API, lệnh hệ thống hay kết nối mạng.",
      en: "Edit only runTool in model.mjs according to its contract. Use findTickets, allowlist search_tickets, validate query/extra keys and return only id/title/status. Preserve tests and run tool checks. Add no MCP server, API key, shell or network access.",
    },
    sources: ["BA", "WT", "MCP"],
  },
  {
    id: "team",
    n: "14",
    phase: 6,
    optional: true,
    parents: ["review"],
    x: 850,
    y: 800,
    title: {
      vi: "Chia việc và bàn giao",
      en: "Split work and hand it over",
    },
    outcome: {
      vi: "Ghép thay đổi mà không mất việc của người khác.",
      en: "Combine changes without losing someone else’s work.",
    },
    lessons: {
      vi: [
        "Chia theo phần có thể nhận riêng",
        "Bàn giao bằng chứng",
        "Ghép xong phải thử lại",
      ],
      en: [
        "Split work with clear ownership",
        "Hand over evidence",
        "Recheck the combined result",
      ],
    },
    lab: {
      vi: "Thực hành review/handoff bằng hai thay đổi giả định. Không cần chạy nhiều agent.",
      en: "Practice review and handoff with two hypothetical changes. Multiple agents are not required.",
    },
    artifact: "handoff.md + integration-note.md",
    checks: {
      vi: [
        "Phân công, mô tả hàm và quyết định xung đột rõ.",
        "Kết quả sau ghép được kiểm tra lại, không kế thừa pass cũ.",
      ],
      en: [
        "Ownership, contract and conflict decisions are explicit.",
        "The combined result is rechecked rather than inheriting earlier passes.",
      ],
    },
    prompt: {
      vi: "Chỉ review model.mjs và mô tả hàm hiện tại. So hai đề xuất A: sửa search; B: đổi title thành subject. Viết integration-note.md: tác động, phân công, quyết định giữ title, check sau ghép. Không đổi mã, không tạo agent hay commit.",
      en: "Review only model.mjs and its current contract. Compare A: fix search, B: rename title to subject. Write integration-note.md with impact, ownership, decision to retain title and combined checks. Do not edit code, spawn agents or commit.",
    },
    sources: ["HD", "OE"],
  },
];
export const availableBuilderStages = new Set(
  builderStages.map((stage) => stage.id),
);
export function findBuilderStage(id: string | null) {
  return builderStages.find((stage) => stage.id === id);
}
export function searchBuilderStages(query: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase();
  const q = normalize(query.trim());
  return builderStages.filter((stage) =>
    normalize(
      [
        stage.n,
        stage.title.vi,
        stage.title.en,
        stage.outcome.vi,
        stage.outcome.en,
        ...stage.lessons.vi,
        ...stage.lessons.en,
        ...stage.checks.vi,
        ...stage.checks.en,
      ].join(" "),
    ).includes(q),
  );
}

// Research-backed official references; no third-party course is represented as certification.
Object.assign(builderSources, {
  O01: {
    title: "Claude skills",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/skills",
  },
  O02: {
    title: "Claude memory",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/memory",
  },
  O03: {
    title: "Claude subagents",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/sub-agents",
  },
  O04: {
    title: "Claude MCP",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/mcp",
  },
  O05: {
    title: "Claude hooks",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/hooks",
  },
  O06: {
    title: "Claude plugin manifest",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/plugins-reference",
  },
  O07: {
    title: "Claude checkpoints",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/checkpointing",
  },
  O08: {
    title: "Claude CLI",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/cli-reference",
  },
  O09: {
    title: "Claude permissions",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/permissions",
  },
  O10: {
    title: "Claude best practices",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/best-practices",
  },
  O11: {
    title: "Anthropic agent evaluations",
    publisher: "Anthropic Engineering",
    url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
  },
  O12: {
    title: "MCP reference servers",
    publisher: "Model Context Protocol maintainers",
    url: "https://github.com/modelcontextprotocol/servers",
  },
  O13: {
    title: "Codex skills",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/build-skills",
  },
  O14: {
    title: "Codex instructions",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
  },
  O15: {
    title: "Codex subagents",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/agent-configuration/subagents",
  },
  O16: {
    title: "Codex non-interactive",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/non-interactive-mode",
  },
  O17: {
    title: "Codex MCP",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/extend/mcp?surface=cli",
  },
  O18: {
    title: "Codex hooks",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/hooks",
  },
  O19: {
    title: "Codex plugins",
    publisher: "OpenAI Docs",
    url: "https://learn.chatgpt.com/docs/plugins",
  },
  O20: {
    title: "OpenAI iterative repair loop",
    publisher: "OpenAI Docs",
    url: "https://developers.openai.com/cookbook/examples/codex/build_iterative_repair_loops_with_codex",
  },
  O21: {
    title: "CMU assessment alignment",
    publisher: "CMU Eberly Center",
    url: "https://www.cmu.edu/teaching/assessment/basics/alignment.html",
  },
  O22: {
    title: "CMU potential assessments",
    publisher: "CMU Eberly Center",
    url: "https://www.cmu.edu/teaching/designteach/design/assessments.html",
  },
  O23: {
    title: "MCP security practices",
    publisher: "Model Context Protocol",
    url: "https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices",
  },
  O24: {
    title: "GitHub Actions secure use",
    publisher: "GitHub Docs",
    url: "https://docs.github.com/en/actions/reference/security/secure-use",
  },
  O25: {
    title: "Claude programmatic runs",
    publisher: "Claude Code Docs",
    url: "https://code.claude.com/docs/en/headless",
  },
});
const additions: Record<string, string[]> = {
  foundations: ["O09", "O10", "O21"],
  idea: ["O21", "O22", "O10"],
  setup: ["O07", "O09", "O14"],
  prompt: ["O10", "O09", "O23"],
  rules: ["O02", "O01", "O13", "O14"],
  design: ["O10", "O21"],
  build: ["O10", "O20", "O21"],
  security: ["O09", "O23", "O05"],
  review: ["O03", "O20", "O11"],
  quality: ["O05", "O11", "O20", "O21"],
  release: ["O20", "O24", "O08", "O16"],
  operate: ["O11", "O05", "O23"],
  tools: ["O04", "O17", "O23", "O12"],
  team: ["O03", "O15", "O06", "O19"],
};
for (const stage of builderStages) {
  stage.sources = [
    ...new Set([...stage.sources, ...(additions[stage.id] ?? [])]),
  ];
}
