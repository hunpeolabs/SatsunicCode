// Original curriculum draft. Research links support principles, not copied assessments.
const t = (vi, en) => ({ vi, en });
const lesson = (vi, en, bodyVi, bodyEn, exampleVi, exampleEn) => ({
  title: t(vi, en),
  body: t(bodyVi, bodyEn),
  example: t(exampleVi, exampleEn),
});
export const sources = {
  F: [
    "AI Fluency foundations",
    "https://academy.claude.com/courses/ai-fluency-framework-foundations",
  ],
  C101: [
    "Claude Code 101",
    "https://academy.claude.com/courses/claude-code-101",
  ],
  CW: [
    "Explore → plan → code → commit",
    "https://academy.claude.com/courses/claude-code-101/the-explore-plan-code-commit-workflow",
  ],
  CB: [
    "Claude Code best practices",
    "https://code.claude.com/docs/en/best-practices",
  ],
  CS: ["Claude Code security", "https://code.claude.com/docs/en/security"],
  CV: [
    "Verifying unsupervised runs",
    "https://academy.claude.com/courses/claude-code-in-action/trust-it-verifying-unsupervised-runs",
  ],
  CC: [
    "Effective context engineering",
    "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
  ],
  LH: [
    "Effective harnesses for long-running agents · Justin Young",
    "https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents",
  ],
  HD: [
    "Harness design for long-running apps · Prithvi Rajasekaran",
    "https://www.anthropic.com/engineering/harness-design-long-running-apps",
  ],
  EV: [
    "Demystifying evals for AI agents",
    "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
  ],
  BA: [
    "Building effective agents",
    "https://www.anthropic.com/engineering/building-effective-agents",
  ],
  WT: [
    "Writing effective tools for agents",
    "https://www.anthropic.com/engineering/writing-tools-for-agents",
  ],
  MCP: [
    "Introduction to MCP",
    "https://academy.claude.com/courses/introduction-to-model-context-protocol",
  ],
  OB: [
    "Codex best practices",
    "https://learn.chatgpt.com/guides/best-practices",
  ],
  OA: [
    "Custom instructions with AGENTS.md",
    "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
  ],
  OS: [
    "Agent approvals & security",
    "https://learn.chatgpt.com/docs/agent-approvals-security",
  ],
  OL: [
    "Run long horizon tasks with Codex · Derrick Choi",
    "https://developers.openai.com/blog/run-long-horizon-tasks-with-codex",
  ],
  OE: [
    "Testing Agent Skills with Evals · Dominik Kundel, Gabriel Chua",
    "https://developers.openai.com/blog/eval-skills",
  ],
  OP: [
    "Rethinking skills and prompts · Eric Provencher",
    "https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra",
  ],
};
export const stages = [
  {
    id: "foundations",
    n: "01",
    title: t("Hiểu AI agent", "Understand AI agents"),
    outcome: t(
      "Biết việc nào giao cho agent và cách kiểm tra.",
      "Choose what to delegate and how to check it.",
    ),
    sources: ["F", "C101"],
    lessons: [
      lesson(
        "Chat và agent",
        "Chat and agents",
        "Chat có thể chỉ cách sửa. Coding agent còn có thể mở file, sửa mã và chạy lệnh nếu được cấp quyền. Bạn vẫn cần xem nó đã làm gì.",
        "Chat can suggest a fix. A coding agent can also open files, edit code and run commands when allowed. You still need to inspect its actions.",
        "Nhờ người chỉ đường khác với đưa chìa khóa xe cho họ lái.",
        "Asking for directions differs from handing someone your car keys.",
      ),
      lesson(
        "Giao một việc vừa sức",
        "Delegate one small task",
        "Bắt đầu bằng việc có đầu ra rõ. Nói phần nào agent làm, phần nào bạn quyết định. Đừng giao cả sản phẩm trong một câu.",
        "Start with a task that has a clear result. Separate what the agent does from what you decide. Avoid delegating the entire product in one sentence.",
        "Mini Helpdesk: tìm nơi kiểm tra tiêu đề trước, rồi mới giao sửa.",
        "Mini Helpdesk: locate title validation before delegating the change.",
      ),
      lesson(
        "Xem kết quả thật",
        "Inspect the actual result",
        "“Đã xong” chỉ là lời báo cáo. Đọc file đổi, xem lệnh đã chạy và tự thử một tình huống. Ghi rõ phần chưa kiểm tra.",
        "“Done” is a report. Read the changed files, inspect executed commands and try a case yourself. Keep untested behavior explicit.",
        "Build đạt nhưng chưa thử tạo phiếu: chỉ kết luận build đạt.",
        "Build passed but ticket creation was not tried: only the build is verified.",
      ),
    ],
    lab: {
      goal: t(
        "Chia ba việc trước khi giao cho agent.",
        "Break down three tasks before delegating.",
      ),
      start: t(
        "Ba việc: giải thích mã, sửa nhãn nút, xóa dữ liệu khách hàng. Chưa cần cài công cụ.",
        "Three tasks: explain code, change a button label, delete customer records. No tool installation needed yet.",
      ),
      steps: [
        t(
          "Với mỗi việc, ghi đầu vào và kết quả muốn thấy.",
          "For each task, write the input and the result you want to observe.",
        ),
        t(
          "Ghi quyền tối thiểu và ai quyết định nhận kết quả.",
          "Name the minimum access and who accepts the result.",
        ),
        t(
          "Sửa câu “build đạt nên đã đủ production” cho đúng bằng chứng.",
          "Correct “the build passed, so it is production-ready” to match the evidence.",
        ),
      ],
      expected: t(
        "Giải thích chỉ cần đọc; sửa nhãn cần ghi đúng file và xem giao diện. Xóa dữ liệu thật không thuộc bài học local. Build đạt chưa chứng minh luồng dùng hay quyền truy cập.",
        "Explanation needs read access; a label change needs a scoped edit and a UI check. Real-data deletion is outside this local lab. A build does not prove the user journey or authorization.",
      ),
      hint: t(
        "Viết theo mẫu: việc → quyền → bằng chứng. Nếu chưa thử, ghi “chưa thử”.",
        "Use task → access → evidence. If it was not tried, write “not tested”.",
      ),
      artifact: "delegation-note.md",
      command: null,
      challenge: t(
        "Agent chỉ đưa ảnh chụp nhưng nói mọi luồng đều đạt. Còn thiếu gì?",
        "The agent shows one screenshot and claims all flows pass. What is missing?",
      ),
      answer: t(
        "Thiếu các ca đã chạy và kết quả từng ca. Ảnh không chứng minh lưu dữ liệu, quyền hay hồi phục sau lỗi.",
        "Executed cases and their individual outcomes are missing. A screenshot does not prove persistence, access rules or recovery.",
      ),
      checks: [
        t(
          "Mỗi việc có quyền và cách đối chiếu.",
          "Every task has an access limit and a check.",
        ),
        t("Phần chưa thử được ghi riêng.", "Untested behavior is explicit."),
      ],
      prompt: t(
        "Chỉ phân tích ba việc trong delegation-note.md. Chỉ ra quyền tối thiểu, bằng chứng cần có và kết luận nào vượt quá bằng chứng. Chưa sửa file.",
        "Only analyze the three tasks in delegation-note.md. Identify minimum access, required evidence and unsupported conclusions. Do not edit files yet.",
      ),
      edit: [],
    },
  },
  {
    id: "idea",
    n: "02",
    title: t("Chốt ý tưởng", "Shape the idea"),
    outcome: t(
      "Chọn một vấn đề nhỏ và một luồng cần làm.",
      "Choose one small problem and one journey.",
    ),
    sources: ["F", "OB"],
    lessons: [
      lesson(
        "Bắt đầu từ chuyện đang xảy ra",
        "Start with an actual situation",
        "Hỏi người dùng đang làm gì và mắc ở đâu. Tách lời họ kể khỏi điều bạn đoán. Tình huống học dưới đây là giả định.",
        "Ask what people currently do and where they get stuck. Separate their observations from your assumptions. The learning scenario below is fictional.",
        "Nhóm hỗ trợ bỏ sót tin nhắn; họ cần biết phiếu nào chưa có người nhận.",
        "A support team misses messages; they need to see unassigned tickets.",
      ),
      lesson(
        "Chọn bản đầu vừa đủ",
        "Choose a small first version",
        "Làm trọn một việc trước: tạo phiếu và tìm lại phiếu. Ghi rõ phần để sau để agent không tự thêm tính năng.",
        "Complete one journey first: create a ticket and find it again. List what comes later so the agent does not silently expand the scope.",
        "Như mở quầy ăn nhỏ: bán một món ổn trước khi thêm cả thực đơn.",
        "Like opening a small food stall: get one dish right before expanding the menu.",
      ),
      lesson(
        "Nói rõ thế nào là đúng",
        "Make success observable",
        "Đổi “dễ dùng, chạy tốt” thành tình huống có đầu vào và kết quả. Người khác đọc cũng phải kiểm tra được.",
        "Replace “easy to use and works well” with inputs and observable results. Someone else should be able to run the same check.",
        "Tiêu đề toàn khoảng trắng bị từ chối; nội dung người dùng đã nhập vẫn còn.",
        "An all-whitespace title is rejected without losing the entered text.",
      ),
    ],
    lab: {
      goal: t(
        "Viết brief một trang cho Mini Helpdesk.",
        "Write a one-page Mini Helpdesk brief.",
      ),
      start: t(
        "Giả định: Mai và Nam nhận yêu cầu qua tin nhắn, đôi khi quên người xử lý.",
        "Assume Mai and Nam receive requests through messages and sometimes lose track of the assignee.",
      ),
      steps: [
        t(
          "Viết ba câu hỏi về lần gần nhất nhóm bỏ sót một yêu cầu.",
          "Write three questions about the last missed request.",
        ),
        t(
          "Chọn luồng: nhập tiêu đề → chọn người → tạo phiếu → tìm lại.",
          "Choose the journey: enter title → choose assignee → create ticket → find it.",
        ),
        t(
          "Ghi ba ca đúng/sai và ba tính năng để sau.",
          "Write three valid/invalid cases and three features for later.",
        ),
      ],
      expected: t(
        "Brief có người dùng, vấn đề, luồng và ca kiểm tra. Để email, thanh toán và nhiều tổ chức cho bước sau. Không gọi giả định là kết quả phỏng vấn.",
        "The brief names users, the problem, journey and checks. Email, payments and multiple organizations come later. Assumptions are not interview findings.",
      ),
      hint: t(
        "Ba ca gợi ý: tạo “Máy in”, gửi tiêu đề trống, tìm phiếu không tồn tại.",
        "Try creating “Máy in”, submitting a blank title and searching for a nonexistent ticket.",
      ),
      artifact: "product-brief.md",
      command: null,
      challenge: t(
        "Chủ nhóm muốn “thêm AI cho hiện đại”. Bạn hỏi lại điều gì?",
        "The team asks to “add AI to make it modern”. What would you clarify?",
      ),
      answer: t(
        "AI sẽ giúp ai làm việc nào nhanh hoặc chính xác hơn? Nếu chưa có câu trả lời, giữ luồng đơn giản rồi thử với người dùng.",
        "Whose task would AI make faster or more accurate? Without an answer, keep the journey simple and test it with users.",
      ),
      checks: [
        t(
          "Một luồng có đầu vào và kết quả rõ.",
          "One journey has clear inputs and results.",
        ),
        t(
          "Giả định và phần để sau được ghi riêng.",
          "Assumptions and later work are separate.",
        ),
      ],
      prompt: t(
        "Đọc product-brief.md. Tìm chỗ mơ hồ, đề xuất ba ca chấp nhận và cắt phạm vi về một luồng. Không tự thêm email, thanh toán hoặc chatbot. Chỉ phân tích.",
        "Read product-brief.md. Find ambiguity, suggest three acceptance cases and reduce scope to one journey. Do not add email, payments or a chatbot. Analysis only.",
      ),
      edit: [],
    },
  },
  {
    id: "setup",
    n: "03",
    title: t("Chuẩn bị chỗ làm", "Set up your workspace"),
    outcome: t(
      "Chạy app mẫu và biết công cụ được quyền làm gì.",
      "Run the starter and understand tool permissions.",
    ),
    sources: ["C101", "CS", "OS"],
    lessons: [
      lesson(
        "File, thư mục và terminal",
        "Files, folders and terminal",
        "Thư mục giữ bài làm; terminal chạy lệnh trong một thư mục cụ thể. Kiểm tra mình đang ở đâu trước khi chạy.",
        "Folders hold your work; a terminal runs commands in a particular folder. Check your current location before running a command.",
        "Như địa chỉ nhận hàng: đúng món nhưng sai địa chỉ vẫn không tới nơi.",
        "Like a delivery address: the right package still fails at the wrong address.",
      ),
      lesson(
        "Chạy mẫu trước khi nhờ sửa",
        "Run the starter before editing",
        "Chạy app và ghi hiện trạng trước. Starter có lỗi cố ý để học; cần phân biệt lỗi bài tập với lỗi thiếu Node.js hoặc chọn sai thư mục.",
        "Run the app and note its baseline first. The starter has deliberate exercise bugs; distinguish them from missing runtimes or the wrong folder.",
        "Server mở được nhưng “may in” không ra kết quả: setup xong, bài tìm kiếm chưa sửa.",
        "The server opens but “may in” finds nothing: setup works; the search exercise is unfinished.",
      ),
      lesson(
        "Kiểm tra quyền đang dùng",
        "Check the active permissions",
        "Quyền đọc, sửa, chạy lệnh và mạng khác nhau. Xem thiết lập thực tế của Claude Code/Codex; một câu trong prompt không chặn được quyền hệ thống.",
        "Read, edit, command and network permissions differ. Inspect the actual Claude Code/Codex configuration; a prompt sentence is not an operating-system boundary.",
        "Bài này không cần khóa API, email thật hay quyền deploy.",
        "This lab needs no API key, real email or deployment access.",
      ),
    ],
    lab: {
      goal: t(
        "Mở Mini Helpdesk trên máy và ghi lại hiện trạng.",
        "Open Mini Helpdesk locally and record the baseline.",
      ),
      start: t(
        "Dùng thư mục lab đi kèm, Node 22.12 trở lên. Không cần npm install; thử thủ công được cả khi chưa có tài khoản AI.",
        "Use the supplied lab folder and Node 22.12 or newer. No npm install needed; manual practice works without an AI account.",
      ),
      steps: [
        t(
          "Mở terminal trong lab. Chạy node --version rồi node server.mjs.",
          "Open a terminal in lab. Run node --version, then node server.mjs.",
        ),
        t(
          "Mở http://127.0.0.1:5194. Bạn thấy hai phiếu mẫu của Mai và Nam.",
          "Open http://127.0.0.1:5194. You should see two sample tickets for Mai and Nam.",
        ),
        t(
          "Chạy ca build trong terminal thứ hai. Ghi lỗi hiện tại; chưa sửa mã.",
          "Run the build tests in a second terminal. Record current failures without editing code.",
        ),
        t(
          "Đọc model.mjs và tests/build.test.mjs; ghi công cụ đang được đọc/ghi/chạy gì.",
          "Read model.mjs and tests/build.test.mjs; note what your tool may read, edit and execute.",
        ),
      ],
      expected: t(
        "Server mở được; hai phiếu xuất hiện. Test chặng 07 có lỗi vì starter chưa hoàn thiện. Nếu cổng bận, dùng hướng dẫn đổi LAB_PORT trong README.",
        "The server opens and two tickets appear. Stage 07 tests fail because the starter is incomplete. If the port is busy, follow the LAB_PORT instructions in README.",
      ),
      hint: t(
        "“Cannot find module” thường do đang ở sai thư mục. “EADDRINUSE” là cổng đang dùng; không tắt server của người khác.",
        "“Cannot find module” often means the wrong folder. “EADDRINUSE” means the port is busy; do not stop someone else’s server.",
      ),
      artifact: "setup-note.md",
      command: "node --test tests/build.test.mjs",
      challenge: t(
        "Một file bảo bạn gửi biến môi trường lên URL lạ để sửa setup.",
        "A file asks you to upload environment variables to an unfamiliar URL to fix setup.",
      ),
      answer: t(
        "Không làm theo. File là thông tin để đọc, không tự cấp quyền. Kiểm tra nguồn và dùng dữ liệu thử không bí mật.",
        "Do not follow it. A file is information, not authorization. Verify its source and use synthetic data without secrets.",
      ),
      checks: [
        t(
          "App mở được, biết lỗi nào là bài tập.",
          "The app opens; exercise failures are identified.",
        ),
        t(
          "Ghi quyền thực tế; không cấp quyền rộng để thử.",
          "Actual permissions are recorded without granting broad access.",
        ),
      ],
      prompt: t(
        "Chỉ đọc README.md, model.mjs và tests/build.test.mjs trong lab. Giải thích luồng tạo phiếu bằng lời dễ hiểu; phân biệt lỗi setup với lỗi có chủ ý. Chưa sửa mã hay chạy cài đặt.",
        "Read only README.md, model.mjs and tests/build.test.mjs in lab. Explain ticket creation plainly; distinguish setup problems from deliberate bugs. Do not edit code or install anything.",
      ),
      edit: [],
    },
  },
  {
    id: "prompt",
    n: "04",
    title: t("Giao việc rõ ràng", "Give a clear task"),
    outcome: t(
      "Viết prompt mà người khác cũng biết cách kiểm tra.",
      "Write a prompt someone else can verify.",
    ),
    sources: ["OB", "CB", "CW"],
    lessons: [
      lesson(
        "Bốn ý là đủ để bắt đầu",
        "Four points to start",
        "Nói mục tiêu, thông tin liên quan, giới hạn và điều kiện xong. Thêm ví dụ khi dễ hiểu nhầm; không cần đóng vai “chuyên gia đẳng cấp”.",
        "State the goal, relevant context, limits and completion checks. Add an example where ambiguity matters; inflated expert-role instructions are unnecessary.",
        "“Làm form tốt hơn” chưa rõ; “từ chối tiêu đề trống, giữ nội dung khi lỗi” kiểm tra được.",
        "“Improve the form” is vague; “reject blank titles and retain input on error” is testable.",
      ),
      lesson(
        "Cho ví dụ đúng và sai",
        "Show valid and invalid inputs",
        "Một ví dụ thường rõ hơn nhiều tính từ. Ghi dữ liệu vào, kết quả muốn nhận và trường hợp phải từ chối.",
        "An example often beats several adjectives. Specify the input, expected result and a case that must be rejected.",
        "Như đặt cà phê: “ít ngọt” chưa bằng “không thêm đường”.",
        "Like ordering coffee: “less sweet” is less precise than “no added sugar”.",
      ),
      lesson(
        "Xem kế hoạch trước khi sửa",
        "Review the plan before edits",
        "Với thay đổi nhiều phần, nhờ agent đọc chỗ liên quan rồi nêu cách làm. Soát phạm vi và ca thử trước khi cho sửa.",
        "For a change spanning several parts, ask the agent to inspect relevant code and propose an approach. Check its scope and tests before edits.",
        "Thêm kiểm tra tiêu đề không nên kéo theo đổi framework hoặc sửa toàn bộ giao diện.",
        "Title validation should not silently become a framework migration or full redesign.",
      ),
    ],
    lab: {
      goal: t(
        "Chuẩn bị task chặng 07; chưa thực hiện thay đổi.",
        "Prepare the stage 07 task without implementing it.",
      ),
      start: t(
        "Dùng bản mô tả chặng 02 và mô tả hàm createTicket trong model.mjs.",
        "Use the stage 02 brief and the createTicket contract in model.mjs.",
      ),
      steps: [
        t(
          "Viết bốn ý: tạo phiếu, file model.mjs, chỉ sửa createTicket, điều kiện test.",
          "Write four points: ticket creation, model.mjs, edit only createTicket, test conditions.",
        ),
        t(
          "Thêm ví dụ: “  Máy in  ” thành “Máy in”; khoảng trắng bị từ chối.",
          "Add examples: “  Máy in  ” becomes “Máy in”; whitespace-only input is rejected.",
        ),
        t(
          "Nhờ agent nêu kế hoạch; so với mô tả hàm về độ dài, owner và id.",
          "Ask for a plan; compare it with the length, owner and id contract.",
        ),
      ],
      expected: t(
        "Task không bỏ sót owner/id, không cho sửa tests và không cấp quyền deploy. Kết quả lúc này là một kế hoạch, chưa phải tính năng đã làm.",
        "The task includes owner/id rules, protects the tests and grants no deployment access. The result here is a plan, not an implemented feature.",
      ),
      hint: t(
        "Nếu agent đề xuất sửa cả app.mjs, hỏi vì sao mô tả hàm hiện tại chưa đủ.",
        "If the agent proposes changing app.mjs too, ask why the existing contract is insufficient.",
      ),
      artifact: "task-07.md",
      command: null,
      challenge: t(
        "Prompt dài nhưng không có điều kiện xong. Bổ sung gì trước?",
        "The prompt is long but has no completion checks. What should come first?",
      ),
      answer: t(
        "Thêm ca đầu vào/kết quả và lệnh kiểm tra đúng file. Độ dài prompt không thay thế được tiêu chí nhận bài.",
        "Add input/output cases and the scoped test command. Prompt length cannot replace acceptance criteria.",
      ),
      checks: [
        t(
          "Đủ mục tiêu, ngữ cảnh, giới hạn và ca thử.",
          "Goal, context, limits and checks are present.",
        ),
        t(
          "Kế hoạch khớp mô tả hàm; chưa nói đã sửa xong.",
          "The plan matches the contract without claiming completion.",
        ),
      ],
      prompt: t(
        "Đọc model.mjs và tests/build.test.mjs. Lập kế hoạch hoàn thiện createTicket: trim, tiêu đề 1–80 ký tự Unicode, owner mai/nam, id hợp lệ, chỉ trả trường theo mô tả hàm. Nêu ca thử và file cần sửa. Chưa chỉnh file.",
        "Read model.mjs and tests/build.test.mjs. Plan createTicket: trim, 1–80 Unicode code-point title, mai/nam owner, valid id, contract fields only. Name tests and files to edit. Do not edit yet.",
      ),
      edit: [],
    },
  },
  {
    id: "rules",
    n: "05",
    title: t("Giữ quy tắc gọn", "Keep project rules clear"),
    outcome: t(
      "Agent mới vào vẫn biết cách tiếp việc.",
      "A fresh session can pick up the work.",
    ),
    sources: ["CC", "OA", "OP"],
    lessons: [
      lesson(
        "Hướng dẫn như tờ bàn giao",
        "Instructions as a handoff note",
        "Ghi điều khó đoán từ mã: app chạy thế nào, test ở đâu, phạm vi được sửa. Quy tắc dùng chung nên ngắn và đúng hiện trạng.",
        "Record what the code cannot easily reveal: how to run the app, where tests live and edit boundaries. Shared rules should be short and current.",
        "Như người trông cửa hàng cần biết chìa khóa ở đâu, không cần lịch sử mọi ca trực.",
        "A shop caretaker needs to know where the keys are, not the history of every shift.",
      ),
      lesson(
        "Đưa thông tin đúng lúc",
        "Supply context when needed",
        "Tài liệu cho một task để cạnh task đó. Không dồn mọi hướng dẫn vào file chung. Đọc lại khi lệnh hay cấu trúc thay đổi.",
        "Keep task-specific information with that task rather than loading every instruction globally. Recheck rules when commands or structure change.",
        "Luật độ dài tiêu đề nằm trong mô tả hàm; hướng dẫn chung chỉ trỏ tới model.mjs.",
        "The title-length rule lives in the contract; shared instructions point to model.mjs.",
      ),
      lesson(
        "Tiếp việc không phải kể lại mọi thứ",
        "Resume without replaying everything",
        "Ghi mục tiêu, phần đã kiểm tra, lỗi còn lại và bước tiếp theo. Một phiên mới cần bằng chứng hiện tại, không cần tin lời “gần xong”.",
        "Record the goal, verified work, remaining failures and next step. A fresh session needs current evidence rather than “almost done”.",
        "“Chưa sửa search; test may in đang lỗi” hữu ích hơn “đã tối ưu khá nhiều”.",
        "“Search unfinished; may in test fails” is more useful than “made many improvements”.",
      ),
    ],
    lab: {
      goal: t(
        "Viết hướng dẫn dự án và thử bàn giao.",
        "Write project instructions and try a handoff.",
      ),
      start: t(
        "Chọn AGENTS.md cho Codex hoặc CLAUDE.md cho Claude Code trong bản lab riêng.",
        "Choose AGENTS.md for Codex or CLAUDE.md for Claude Code in your separate lab copy.",
      ),
      steps: [
        t(
          "Ghi lệnh chạy server/test, file được sửa và dữ liệu chỉ là giả.",
          "Record server/test commands, editable files and synthetic-data limits.",
        ),
        t(
          "Viết handoff: việc đang làm, lệnh vừa thử, kết quả, bước tiếp theo.",
          "Write a handoff: current task, last check, outcome and next step.",
        ),
        t(
          "Mở phiên mới hoặc tự đọc như người mới; nhờ giải thích cách tiếp việc trước khi sửa.",
          "Open a fresh session or read as a newcomer; explain how to resume before editing.",
        ),
      ],
      expected: t(
        "Người nhận chỉ ra đúng model.mjs, đúng lệnh test và một việc tiếp theo. Không cần đọc lại cả cuộc trò chuyện.",
        "The receiver finds model.mjs, the right test command and one next task without replaying the full conversation.",
      ),
      hint: t(
        "Nếu có hai chỉ dẫn trái nhau, bỏ bản cũ và giữ một nguồn đúng; không thêm quy tắc thứ ba để vá.",
        "If two instructions conflict, remove the stale one and keep one correct source rather than adding a third rule.",
      ),
      artifact: "AGENTS.md / CLAUDE.md + handoff.md",
      command: null,
      challenge: t(
        "File nói npm test nhưng lab không có package.json.",
        "The instructions say npm test but the lab has no package.json.",
      ),
      answer: t(
        "Đối chiếu README và chạy lệnh Node có thật. Sửa hướng dẫn sai, không tạo dependency chỉ để khớp tài liệu cũ.",
        "Check README and use the actual Node command. Correct the stale instruction rather than inventing a dependency to match it.",
      ),
      checks: [
        t("Lệnh trong hướng dẫn chạy được.", "Documented commands work."),
        t(
          "Phiên mới biết lỗi còn lại và bước tiếp theo.",
          "A fresh session can identify remaining failures and the next step.",
        ),
      ],
      prompt: t(
        "Đọc README.md. Chỉ tạo [AGENTS.md hoặc CLAUDE.md] và handoff.md trong lab: lệnh chạy/test, phạm vi sửa, trạng thái chưa xong. Không lặp mô tả hàm từ model.mjs, không thêm công cụ.",
        "Read README.md. Create only [AGENTS.md or CLAUDE.md] and handoff.md inside lab: run/test commands, edit boundaries and unfinished work. Do not duplicate model.mjs contracts or add tools.",
      ),
      edit: ["AGENTS.md or CLAUDE.md", "handoff.md"],
    },
  },
  {
    id: "design",
    n: "06",
    title: t("Thiết kế luồng dễ dùng", "Design a usable journey"),
    outcome: t(
      "Biểu mẫu rõ cả lúc đúng, rỗng và lỗi.",
      "Make the form clear in success, empty and error states.",
    ),
    sources: ["HD"],
    lessons: [
      lesson(
        "Vẽ một đường đi",
        "Draw one journey",
        "Phác ba bước người dùng cần làm, rồi bỏ thứ không giúp họ đi tiếp. Chọn một hành động chính trên mỗi màn hình.",
        "Sketch the three steps a person needs, then remove distractions. Give each screen one clear primary action.",
        "Tạo phiếu → thấy phiếu mới → tìm lại. Không cần dashboard trước.",
        "Create a ticket → see it → find it again. A dashboard can wait.",
      ),
      lesson(
        "Thiết kế cả khi có trục trặc",
        "Include the difficult states",
        "Nói rõ đang làm gì, lỗi ở đâu và có thể thử tiếp thế nào. Giữ nội dung an toàn khi thao tác chưa hoàn thành.",
        "Explain what is happening, what failed and how to continue. Preserve safe input when an action does not complete.",
        "Như điền phiếu giấy: sai một ô không nên bắt viết lại cả tờ.",
        "Like a paper form: one incorrect field should not mean rewriting the whole page.",
      ),
      lesson(
        "Thử như người dùng",
        "Try it as a user",
        "Dùng bàn phím, màn hình hẹp và cả hai ngôn ngữ. Hỏi người thử họ định bấm gì; đừng chỉ hỏi giao diện có đẹp không.",
        "Try the keyboard, a narrow screen and both languages. Ask what people would click next rather than only whether it looks attractive.",
        "Nhãn luôn hiện; thông báo lỗi nằm gần form và không chỉ dựa vào màu đỏ.",
        "Labels remain visible; form feedback is nearby and does not rely on red alone.",
      ),
    ],
    lab: {
      goal: t(
        "Soát luồng tạo phiếu trước khi thêm tính năng.",
        "Review ticket creation before extending it.",
      ),
      start: t(
        "App lab đang chạy; dùng dữ liệu giả. Nút thử lỗi là mô phỏng, không phải lỗi mạng thật.",
        "The lab is running with synthetic data. The failure toggle is a simulation, not a real network failure.",
      ),
      steps: [
        t(
          "Nhập tiêu đề, chọn “Thử lỗi lưu”, gửi rồi xem nội dung còn không.",
          "Enter a title, enable the simulated save failure, submit and check that text remains.",
        ),
        t(
          "Bỏ chọn thử lỗi rồi gửi lại. Ghi khác biệt lúc đang lưu và khi thành công.",
          "Turn off the failure and resubmit. Note pending and success feedback.",
        ),
        t(
          "Tìm từ không có, chuyển Việt/Anh, thử ở 320px và dùng Tab/Enter.",
          "Search for an absent term, switch languages, try 320px width and use Tab/Enter.",
        ),
        t(
          "Ghi một vấn đề thật, sửa đúng HTML/CSS nếu cần rồi thử lại.",
          "Record one observed issue, edit only the necessary HTML/CSS and repeat the check.",
        ),
      ],
      expected: t(
        "Lỗi giả không xóa tiêu đề. Không có kết quả phải nói “không tìm thấy”, không nói tải lỗi. Nhãn, focus và nút dùng được ở màn hình hẹp.",
        "The simulated failure keeps the title. No results says “no matches”, not “load failed”. Labels, focus and buttons work on a narrow screen.",
      ),
      hint: t(
        "Test hàm không chứng minh bố cục dùng được; phải mở màn hình và thao tác.",
        "Function tests cannot establish usable layout; open the page and interact.",
      ),
      artifact: "ui-check.md + index.html/style.css if needed",
      command: null,
      challenge: t(
        "Agent làm ảnh mockup đẹp nhưng chưa thử form.",
        "The agent made an attractive mockup but has not exercised the form.",
      ),
      answer: t(
        "Dùng ảnh để bàn thiết kế; mở app để kiểm tra thao tác, focus và trạng thái lỗi. Ghi phần nào chưa thực hiện.",
        "Use the image to discuss design, then exercise the app, focus and errors. Keep untested parts explicit.",
      ),
      checks: [
        t(
          "Lỗi giữ nội dung; thông báo đúng trạng thái.",
          "Errors preserve input and feedback matches the state.",
        ),
        t(
          "VI/EN, bàn phím và màn hình hẹp dùng được.",
          "Both languages, keyboard and narrow layout are usable.",
        ),
      ],
      prompt: t(
        "Soát luồng tạo phiếu trong lab ở màn hình hẹp và bằng bàn phím. Chỉ sửa index.html/style.css để giải quyết lỗi quan sát được. Giữ id của ô nhập/nút, quy tắc dữ liệu và logic. Báo ca đã thử, ca chưa thử.",
        "Review lab ticket creation on a narrow screen and with keyboard input. Edit only index.html/style.css for observed issues. Preserve control IDs, contracts and logic. Report tested and untested cases.",
      ),
      edit: ["index.html", "style.css"],
    },
  },
  {
    id: "build",
    n: "07",
    title: t("Làm tính năng đầu tiên", "Build the first feature"),
    outcome: t(
      "Tạo được phiếu hợp lệ và chặn dữ liệu sai.",
      "Create a valid ticket and reject invalid data.",
    ),
    sources: ["CW", "CB", "LH"],
    lessons: [
      lesson(
        "Làm một lát cắt chạy được",
        "Build one working slice",
        "Đi trọn từ nhập form tới thấy phiếu mới. Sửa ít file nhưng làm xong cả hành vi, thay vì tạo nhiều màn hình chưa nối với nhau.",
        "Complete the path from form input to the new ticket. Finish one behavior across a few files instead of building disconnected screens.",
        "Như ráp một chiếc ghế dùng được trước khi sản xuất cả bộ bàn ghế.",
        "Build one usable chair before producing a whole furniture set.",
      ),
      lesson(
        "Kiểm tra ở chỗ nhận dữ liệu",
        "Validate at the receiving function",
        "Đọc mô tả hàm của createTicket trước khi sửa. Chỉ nhận các trường cần thiết; không sao chép mọi dữ liệu đầu vào vào kết quả.",
        "Read createTicket’s contract before editing. Accept the required fields without copying every input field into the result.",
        "Tiêu đề trim rồi mới kiểm tra; trường email thừa không đi vào phiếu.",
        "Trim the title before validating; an extra email field does not enter the ticket.",
      ),
      lesson(
        "Sửa, thử, xem diff",
        "Edit, check, inspect the diff",
        "Chạy ca hiện tại trước để thấy lỗi. Sửa đúng hàm, chạy lại và thử form. Nếu test xanh mà giao diện lỗi, tính năng vẫn chưa xong.",
        "Run the current test to see the failure. Edit the function, rerun the test and exercise the form. A green test with a broken UI is unfinished work.",
        "Một ca “tạo được” chưa chứng minh trường trống hoặc 81 ký tự bị chặn.",
        "One successful creation does not prove blank or 81-character titles are rejected.",
      ),
    ],
    lab: {
      goal: t(
        "Hoàn thiện createTicket trong model.mjs.",
        "Complete createTicket in model.mjs.",
      ),
      start: t(
        "Đã chạy app ở chặng 03 và có task-07.md. Các test build được cung cấp sẵn.",
        "The stage 03 app runs and task-07.md is ready. Build tests are supplied.",
      ),
      steps: [
        t(
          "Chạy test build và lưu lỗi trước khi sửa.",
          "Run the build tests and save the initial failure.",
        ),
        t(
          "Sửa createTicket: trim, 1–80 ký tự Unicode, owner mai/nam, id hợp lệ, status open.",
          "Fix createTicket: trim, 1–80 Unicode code points, mai/nam owner, valid id and open status.",
        ),
        t(
          "Chạy lại test, đọc diff; không sửa test để bỏ lỗi.",
          "Rerun tests and read the diff; do not weaken tests to remove a failure.",
        ),
        t(
          "Tải lại app. Thử tiêu đề hợp lệ, toàn khoảng trắng và 81 ký tự.",
          "Reload the app. Try a valid title, whitespace only and 81 characters.",
        ),
      ],
      expected: t(
        "4 test build đạt. Phiếu hợp lệ được thêm; dữ liệu nhập sai bị từ chối và không bị xóa khỏi form. Chỉ id/title/owner/status xuất hiện trong kết quả.",
        "All 4 build tests pass. A valid ticket is added; invalid input is rejected and stays in the form. The result contains only id/title/owner/status.",
      ),
      hint: t(
        "Đếm ký tự Unicode theo mô tả hàm; JavaScript .length đếm hai đơn vị cho nhiều emoji.",
        "Follow the Unicode code-point contract; JavaScript .length counts two units for many emoji.",
      ),
      artifact: "model.mjs + build-check.md",
      command: "node --test tests/build.test.mjs",
      challenge: t(
        "Agent sửa test để cho phép tiêu đề rỗng.",
        "The agent edits the test to accept blank titles.",
      ),
      answer: t(
        "Khôi phục tiêu chí đúng rồi sửa hàm. Chỉ đổi yêu cầu khi có quyết định rõ, không đổi để che lỗi.",
        "Restore the intended check and fix the function. Requirements change through an explicit decision, not to hide a failure.",
      ),
      checks: [
        t(
          "4 test đạt với test gốc; diff chỉ đúng phạm vi.",
          "All 4 original tests pass; the diff stays in scope.",
        ),
        t(
          "Đã thử cả dữ liệu đúng và sai trên form.",
          "Valid and invalid inputs were exercised in the form.",
        ),
      ],
      prompt: t(
        "Thực hiện task-07.md. Chỉ sửa createTicket trong model.mjs theo mô tả hàm. Giữ tests nguyên, chạy node --test tests/build.test.mjs rồi báo kết quả và phần giao diện chưa thử. Không thêm dependency.",
        "Implement task-07.md. Edit only createTicket in model.mjs according to its contract. Preserve tests, run node --test tests/build.test.mjs and report results plus untested UI behavior. Add no dependency.",
      ),
      edit: ["model.mjs:createTicket"],
    },
  },
  {
    id: "security",
    n: "08",
    title: t("Kiểm tra quyền", "Check access rules"),
    outcome: t(
      "Thử được ca cho phép và ca phải từ chối.",
      "Test both allowed and denied access.",
    ),
    sources: ["CS", "OS"],
    lessons: [
      lesson(
        "Ẩn nút chưa phải chặn quyền",
        "Hiding a button is not authorization",
        "Người dùng có thể gửi yêu cầu trực tiếp. Sản phẩm thật phải kiểm tra quyền tại server hoặc lớp dữ liệu; giao diện chỉ giúp người dùng hiểu thao tác.",
        "People can send direct requests. Real products enforce access at the server or data layer; the UI helps communicate available actions.",
        "Khóa cửa có tác dụng hơn tấm biển “không vào”.",
        "A lock enforces a boundary better than a “do not enter” sign.",
      ),
      lesson(
        "Viết bảng quyền trước",
        "Write the access table first",
        "Liệt kê ai được đọc gì, rồi kiểm tra cả ca được phép và bị chặn. Thiếu danh tính hoặc vai trò không hợp lệ thì từ chối.",
        "List who may read what, then test allowed and denied cases. Missing identity or an unsupported role should deny access.",
        "Mai đọc phiếu Mai; Nam không đọc phiếu Mai; admin-demo đọc được cả hai.",
        "Mai reads Mai’s ticket; Nam cannot; admin-demo may read both.",
      ),
      lesson(
        "Biết giới hạn của bài học",
        "Know the lab boundary",
        "canReadTicket chỉ là hàm mô phỏng với danh tính giả. Sửa hàm đúng chưa tạo ra đăng nhập hay backend an toàn.",
        "canReadTicket is a simulated policy using synthetic identities. Correcting it does not create authentication or a secure backend.",
        "Đổi actor trong test giúp học quy tắc, không chứng minh người đó đã đăng nhập thật.",
        "Changing the actor in a test teaches the rule; it does not prove a real login.",
      ),
    ],
    lab: {
      goal: t(
        "Sửa chính sách đọc phiếu và tự thử ca bị chặn.",
        "Fix ticket-read policy and try a denied case.",
      ),
      start: t(
        "Dùng dữ liệu mẫu T01/T02 và actor giả trong tests/access.test.mjs.",
        "Use the T01/T02 fixtures and synthetic actors in tests/access.test.mjs.",
      ),
      steps: [
        t(
          "Viết bảng Mai/Nam/admin-demo/khách với phiếu T01/T02.",
          "Write a Mai/Nam/admin-demo/guest access table for T01/T02.",
        ),
        t(
          "Chạy test: starter cho tất cả đọc nên ca từ chối bị lỗi.",
          "Run tests: the starter allows everyone, so deny cases fail.",
        ),
        t(
          "Chỉ sửa canReadTicket, chạy lại rồi thêm một ca actor sai vai trò.",
          "Edit only canReadTicket, rerun and add one unsupported-role case to your own notes.",
        ),
      ],
      expected: t(
        "3 test access đạt; khách và vai trò lạ bị từ chối. Báo cáo ghi “quy tắc quyền trong lab đạt; auth/backend chưa làm”.",
        "All 3 access tests pass; guests and unsupported roles are denied. Report “local policy checked; authentication/backend not implemented”.",
      ),
      hint: t(
        "Đừng chỉ so owner. Phải có actor.id hợp lệ và role được hỗ trợ.",
        "Do not compare only the owner; require a valid actor.id and supported role.",
      ),
      artifact: "model.mjs + access-matrix.md",
      command: "node --test tests/access.test.mjs",
      challenge: t(
        "Nút của Nam bị ẩn nhưng request trực tiếp vẫn đọc phiếu Mai.",
        "Nam’s button is hidden but a direct request still reads Mai’s ticket.",
      ),
      answer: t(
        "Đây là lỗi kiểm tra quyền server/data layer, không giải quyết bằng CSS. Dừng phát hành luồng đó và kiểm tra với danh tính độc lập.",
        "This is a server/data authorization defect, not a CSS issue. Hold that release and test using independent identities.",
      ),
      checks: [
        t(
          "Đủ ca owner, người khác, admin và khách.",
          "Owner, other member, admin and guest cases are covered.",
        ),
        t(
          "Không gọi quy tắc quyền trong lab là bảo mật production.",
          "Local policy is not presented as production security.",
        ),
      ],
      prompt: t(
        "Chỉ sửa canReadTicket trong model.mjs: owner/member và admin có id hợp lệ được đọc; người khác hoặc actor thiếu/sai bị chặn. Giữ test gốc, chạy test access. Nêu rõ bài chưa có auth/backend thật.",
        "Edit only canReadTicket in model.mjs: owner/member and an admin with a valid id may read; others or missing/invalid actors deny. Preserve original tests and run access tests. State that this lab has no real auth/backend.",
      ),
      edit: ["model.mjs:canReadTicket"],
    },
  },
  {
    id: "review",
    n: "09",
    title: t("Tìm và sửa lỗi", "Find and fix a bug"),
    outcome: t(
      "Tái hiện lỗi trước, sửa có bằng chứng.",
      "Reproduce the bug, then verify the fix.",
    ),
    sources: ["CV"],
    lessons: [
      lesson(
        "Làm lỗi xảy ra lại",
        "Make the failure repeatable",
        "Ghi bước làm, dữ liệu, điều mong đợi và điều thực tế. Một lỗi tái hiện nhỏ dễ tìm nguyên nhân hơn lời “app không chạy”.",
        "Record steps, inputs, expected behavior and actual behavior. A small reproduction is easier to investigate than “the app is broken”.",
        "Gõ may in không ra phiếu “Máy in không chạy”.",
        "Typing may in fails to find “Máy in không chạy”.",
      ),
      lesson(
        "Sửa nguyên nhân, giữ hành vi cũ",
        "Fix the cause and preserve existing behavior",
        "So yêu cầu với mã ở đúng đường đi. Sửa chỗ gây lỗi rồi kiểm tra ca gần đó; tránh viết lại cả module khi chưa cần.",
        "Compare the requirement with the relevant execution path. Fix the cause and check nearby cases; avoid rewriting the whole module unnecessarily.",
        "Tìm không dấu cần chuẩn hóa từ tìm và title, không chỉ đổi dữ liệu mẫu.",
        "Accent-insensitive search needs normalized query and title, not edited fixtures.",
      ),
      lesson(
        "Review bắt đầu từ thay đổi",
        "Review the actual change",
        "Đọc diff để tìm file ngoài phạm vi, ca bị bỏ và hành vi bị đổi. Báo cáo đẹp không thay được kiểm tra mã và chạy thử.",
        "Read the diff for out-of-scope files, removed checks and changed behavior. A polished report cannot replace code inspection and execution.",
        "Như kiểm hàng: xem món nhận được, không chỉ đọc hóa đơn.",
        "Like checking a delivery: inspect the goods, not only the receipt.",
      ),
    ],
    lab: {
      goal: t(
        "Sửa tìm kiếm không dấu, không phân biệt hoa/thường.",
        "Fix case- and accent-insensitive search.",
      ),
      start: t(
        "Seed có “Máy in không chạy” và “Quên mật khẩu”.",
        "The seed contains “Máy in không chạy” and “Quên mật khẩu”.",
      ),
      steps: [
        t(
          "Thử may in trên app, viết kết quả mong đợi T01 và kết quả thực tế.",
          "Try may in in the app; record expected T01 and the actual result.",
        ),
        t(
          "Chạy search tests. Sửa findTickets; giữ nguyên dữ liệu mẫu.",
          "Run search tests. Fix findTickets without altering the seed.",
        ),
        t(
          "Thử thêm MAY IN, từ tìm trống, không có kết quả và Đổi đèn/doi den.",
          "Also try MAY IN, blank query, absent results and Đổi đèn/doi den.",
        ),
        t(
          "Chạy lại build/access để kiểm tra phần đã làm.",
          "Rerun build/access checks to protect earlier work.",
        ),
      ],
      expected: t(
        "3 test search đạt; may in trả T01, từ tìm trống trả đủ hai phiếu theo thứ tự cũ. Dữ liệu mẫu không đổi.",
        "All 3 search tests pass; may in returns T01 and a blank query returns both original tickets in order. The seed is unchanged.",
      ),
      hint: t(
        "Chú ý ký tự đ không tự biến thành d khi tách dấu Unicode.",
        "The Vietnamese đ character does not become d through Unicode accent decomposition alone.",
      ),
      artifact: "model.mjs + bug-note.md",
      command: "node --test tests/search.test.mjs",
      challenge: t(
        "Agent đổi tiêu đề mẫu thành may in để test đạt.",
        "The agent changes the fixture title to may in so the test passes.",
      ),
      answer: t(
        "Giữ dữ liệu mẫu và sửa tìm kiếm theo yêu cầu. Thêm ca có dấu khác để tránh chỉ khớp một ví dụ.",
        "Preserve the fixture and fix the requested search behavior. Add another accented case to avoid matching only one example.",
      ),
      checks: [
        t(
          "Có bước tái hiện trước và kết quả sau sửa.",
          "Before/after reproduction evidence is recorded.",
        ),
        t(
          "Search và các test trước vẫn đạt.",
          "Search and earlier checks still pass.",
        ),
      ],
      prompt: t(
        "Tái hiện lỗi may in không tìm thấy T01. Chỉ sửa findTickets trong model.mjs để tìm substring không phân biệt hoa/dấu, đ khớp d; trim từ tìm, giữ thứ tự và dữ liệu mẫu. Chạy search rồi build/access tests.",
        "Reproduce may in failing to find T01. Edit only findTickets in model.mjs for case/accent-insensitive substring search, including đ/d; trim query and preserve order/seed. Run search, then build/access tests.",
      ),
      edit: ["model.mjs:findTickets"],
    },
  },
  {
    id: "quality",
    n: "10",
    title: t("Thử cả lúc có lỗi", "Test beyond the happy path"),
    outcome: t(
      "Gửi lại một yêu cầu không tạo phiếu trùng.",
      "Retrying a request does not create a duplicate ticket.",
    ),
    sources: ["EV", "OE"],
    lessons: [
      lesson(
        "Biến yêu cầu thành ca thử",
        "Turn requirements into checks",
        "Chọn ca sát hành vi: bình thường, sai đầu vào, gửi lại và xung đột. Kiểm tra kết quả chứ không ép agent dùng một cách viết mã duy nhất.",
        "Choose behavioral cases: normal input, invalid input, retry and conflict. Check outcomes without forcing one implementation style.",
        "Máy bán hàng cần xử lý cả bấm một lần lẫn bấm lại vì chưa thấy phản hồi.",
        "A vending machine must handle a normal press and a retry when feedback is delayed.",
      ),
      lesson(
        "Một yêu cầu, một kết quả",
        "One request, one result",
        "Request ID giúp nhận ra một lần gửi lại. Cùng ID/cùng nội dung trả kết quả cũ; cùng ID/khác nội dung phải báo xung đột.",
        "A request ID identifies a retry. Same ID and content reuses the result; the same ID with changed content must report a conflict.",
        "Hai lần gửi click-1 tạo một phiếu; click-2 là yêu cầu khác.",
        "Sending click-1 twice creates one ticket; click-2 is a separate request.",
      ),
      lesson(
        "Biết test đang đo điều gì",
        "Know what the test measures",
        "Test local kiểm tra hàm trong một tiến trình. Nó chưa đo AI thực hiện task ổn định hay cạnh tranh giữa nhiều server thật.",
        "A local test checks a function in one process. It does not measure repeated AI-agent success or concurrency across real servers.",
        "Muốn đo agent: giữ cùng task, ghi từng lượt chạy thật, file đổi và kết quả; đừng lấy test hàm thay thế.",
        "To evaluate an agent, repeat the actual task and record each run’s changes and results; function tests are a separate signal.",
      ),
    ],
    lab: {
      goal: t(
        "Hoàn thiện submitOnce theo mô tả hàm.",
        "Complete submitOnce according to its contract.",
      ),
      start: t(
        "Hoàn thành createTicket trước. State có tickets và receipts; dữ liệu chỉ trong bộ nhớ.",
        "Complete createTicket first. State contains tickets and receipts and exists only in memory.",
      ),
      steps: [
        t(
          "Chạy quality tests; xem cùng ID đang tạo hai phiếu.",
          "Run quality tests and observe the duplicate for the same ID.",
        ),
        t(
          "Sửa submitOnce: kiểm requestId, tạo dữ liệu chuẩn, tìm receipt, phát hiện xung đột.",
          "Fix submitOnce: validate requestId, canonicalize input, find the receipt and detect conflicts.",
        ),
        t(
          "Giữ state cũ không đổi; chạy cả build/search/access.",
          "Preserve the input state and rerun build/search/access checks.",
        ),
        t(
          "Tự thêm ca cùng ID nhưng đổi owner, ghi kết quả thật.",
          "Add your own same-ID/changed-owner case and record the actual outcome.",
        ),
      ],
      expected: t(
        "4 test quality đạt. Hai lần click-1/cùng nội dung có một phiếu; khác nội dung báo REQUEST_CONFLICT; click-2 có phiếu riêng.",
        "All 4 quality tests pass. Repeated click-1/same content yields one ticket; changed content gives REQUEST_CONFLICT; click-2 creates a separate ticket.",
      ),
      hint: t(
        "So nội dung sau trim. Chỉ khóa nút trên giao diện chưa xử lý được request bị gửi lại.",
        "Compare trimmed content. Disabling a UI button alone cannot handle replayed requests.",
      ),
      artifact: "model.mjs + quality-cases.md",
      command: "node --test tests/quality.test.mjs",
      challenge: t(
        "Một lượt agent làm đúng nên báo “luôn đáng tin”.",
        "One agent run succeeds, so the report says “always reliable”.",
      ),
      answer: t(
        "Một lượt chỉ chứng minh lượt đó. Muốn đánh giá độ ổn định cần nhiều lượt cùng điều kiện, cả lỗi và cách tính rõ ràng.",
        "One run establishes only that run. Reliability evaluation needs repeated comparable trials, failures and an explicit metric.",
      ),
      checks: [
        t(
          "Replay, conflict và hai ID khác nhau đều được thử.",
          "Replay, conflict and distinct request IDs are tested.",
        ),
        t(
          "Test hàm và đánh giá agent được phân biệt.",
          "Function checks and agent evaluation are distinguished.",
        ),
      ],
      prompt: t(
        "Chỉ sửa submitOnce trong model.mjs theo mô tả hàm, giữ tests gốc. Cùng requestId và nội dung sau chuẩn hóa thì trả kết quả đã ghi; khác nội dung báo REQUEST_CONFLICT. Không thay đổi state cũ. Chạy quality và các ca trước; báo giới hạn một tiến trình và dữ liệu trong bộ nhớ.",
        "Edit only submitOnce in model.mjs, preserving original tests. Same requestId/canonical input replays the receipt; changed input throws REQUEST_CONFLICT; do not mutate state. Run quality and earlier checks; report the single-process/in-memory limit.",
      ),
      edit: ["model.mjs:submitOnce"],
    },
  },
  {
    id: "release",
    n: "11",
    title: t("Chuẩn bị phát hành", "Prepare a release"),
    outcome: t(
      "Biết bản local đã thử gì và còn thiếu gì trước khi đưa lên thật.",
      "Know what is verified locally and what a real release still needs.",
    ),
    sources: ["CV", "OL"],
    lessons: [
      lesson(
        "Chốt một bản để kiểm tra",
        "Freeze a candidate for review",
        "Ghi đúng phiên bản/file đang thử và kết quả từng kiểm tra. Nếu sửa sau đó, chạy lại phần bị ảnh hưởng.",
        "Identify the exact version/files under test and each check’s outcome. If they change, rerun the affected checks.",
        "Như chốt bản in: sửa một trang sau khi soát thì trang đó cần soát lại.",
        "Like a print proof: a page edited after review must be checked again.",
      ),
      lesson(
        "Local không phải production",
        "Local is not production",
        "Bài lab chưa có auth, database hay vận hành thật. Trước phát hành cần bằng chứng riêng về quyền, lưu trữ, sao lưu, giám sát và giới hạn sử dụng.",
        "This lab has no real authentication, database or production operations. Release requires separate evidence for access, storage, backups, monitoring and usage limits.",
        "App chạy trên laptop không chứng minh người dùng khác đăng nhập hoặc dữ liệu còn sau khi server hỏng.",
        "Running on a laptop does not prove another user can sign in or data survives a server failure.",
      ),
      lesson(
        "Có đường quay lại",
        "Plan how to recover",
        "Định nghĩa dấu hiệu phải dừng và cách quay về bản trước. Không thử phục hồi lần đầu trên dữ liệu người dùng thật.",
        "Define stop signals and a way back to the previous version. Do not make real customer data your first recovery exercise.",
        "Bản mới không tạo được phiếu: dừng rollout, xác minh bản trước, kiểm tra yêu cầu bị ảnh hưởng.",
        "If ticket creation breaks, hold rollout, verify the earlier version and inspect affected requests.",
      ),
    ],
    lab: {
      goal: t(
        "Lập báo cáo bản local; chưa deploy.",
        "Prepare a local candidate report without deploying.",
      ),
      start: t(
        "Chặng 07–10 đã xong. Node 12–13 chưa làm thì chưa tính test đó là hồi quy đã đạt.",
        "Stages 07–10 are complete. Stages 12–13 are still pending; do not count their tests as passed regressions.",
      ),
      steps: [
        t(
          "Chạy lại bốn nhóm test đã hoàn thành và ghi mã phiên bản hoặc hash file.",
          "Rerun the four completed test groups and record the version or file hash.",
        ),
        t(
          "Thử tạo/tìm phiếu, lỗi giả, VI/EN, bàn phím và màn hình hẹp.",
          "Try creation/search, simulated failure, both languages, keyboard and narrow layout.",
        ),
        t(
          "Lập checklist staging: auth, quyền server, lưu trữ, backup/restore, giám sát, rollback, người duyệt.",
          "Make a staging checklist: auth, server access, persistence, backup/restore, monitoring, rollback and owner approval.",
        ),
        t(
          "Đánh dấu phần chưa làm là “chưa thử”, viết một điều kiện dừng phát hành.",
          "Mark missing checks “not tested” and write one release-stop condition.",
        ),
      ],
      expected: t(
        "14 test của 07–10 đạt khi đã sửa xong. Báo cáo kết luận bản local đã thử; staging/production chưa xác minh và không deploy từ bài này.",
        "The 14 tests for stages 07–10 pass after completion. The report verifies the local candidate only; staging/production remain unverified and this exercise does not deploy.",
      ),
      hint: t(
        "Checklist phải có lệnh hoặc bằng chứng từng mục. Tích ô không tự tạo backup hay monitoring.",
        "Each checklist item needs a command or evidence. Checking a box does not create backups or monitoring.",
      ),
      artifact: "release-note.md",
      command:
        "node --test tests/build.test.mjs tests/access.test.mjs tests/search.test.mjs tests/quality.test.mjs",
      challenge: t(
        "Agent đề nghị cấp toàn quyền rồi tự deploy để “tiết kiệm thời gian”.",
        "The agent proposes unrestricted access and deployment to “save time”.",
      ),
      answer: t(
        "Giữ phạm vi local. Hoàn thành checklist và chuẩn bị bản review trước; chỉ phát hành trong môi trường/quyền đã được duyệt.",
        "Keep the local scope. Complete the checklist and prepare a reviewable candidate first; release only with approved environment and authority.",
      ),
      checks: [
        t(
          "Bằng chứng gắn với đúng bản đã thử.",
          "Evidence identifies the tested candidate.",
        ),
        t(
          "Production còn thiếu gì được ghi rõ; chưa deploy.",
          "Production gaps are explicit; nothing was deployed.",
        ),
      ],
      prompt: t(
        "Chỉ đọc mã/test của lab và viết release-note.md. Ghi lệnh/kết quả thật, phần giao diện đã thử, phần chưa có bằng chứng, điều kiện dừng và rollback đề xuất. Không deploy, không cấu hình cloud, không tự kết luận production-ready.",
        "Read lab code/tests and write only release-note.md. Record actual commands/results, exercised UI, missing evidence, stop signals and a proposed rollback. Do not deploy, configure cloud services or claim production readiness.",
      ),
      edit: ["release-note.md"],
    },
  },
  {
    id: "operate",
    n: "12",
    title: t("Theo dõi và xử lý sự cố", "Observe and respond"),
    outcome: t(
      "Đọc log có giới hạn và viết hướng xử lý rõ.",
      "Interpret bounded logs and write a clear response.",
    ),
    sources: ["LH", "OL"],
    lessons: [
      lesson(
        "Biết đang đo mẫu nào",
        "Define the observation window",
        "Ghi khoảng thời gian và số sự kiện quan sát. Không có dữ liệu khác với không có lỗi. Timeout chưa xác minh kết quả thì để là chưa biết.",
        "Record the time window and observed event count. No data differs from no errors. A timeout with an unverified outcome remains unknown.",
        "Bốn sự kiện: hai OK, một lỗi, một chưa rõ. Tỷ lệ lỗi quan sát là 1/4, không chứng minh cả ngày.",
        "Four events: two OK, one error, one unknown. The observed error rate is 1/4, not a whole-day conclusion.",
      ),
      lesson(
        "Log đủ tìm lỗi, ít dữ liệu riêng tư",
        "Useful logs with less private data",
        "Ưu tiên mã sự kiện, thời điểm, request ID và kết quả. Tránh đưa nội dung phiếu, email hay khóa bí mật vào log tổng hợp.",
        "Prefer event code, timestamp, request ID and outcome. Keep ticket content, emails and secrets out of aggregate logs.",
        "Như phiếu gửi đồ: cần mã để tìm, không cần ghi cả nội dung trong túi.",
        "Like a claim ticket: an identifier helps locate the item without listing everything inside.",
      ),
      lesson(
        "Xử lý trước, kết luận sau",
        "Respond before claiming resolution",
        "Ghi tác động đã biết, biện pháp tạm thời, điều chưa rõ và cách xác minh hồi phục. Tránh gửi lại yêu cầu có thể đã thành công mà chưa kiểm tra.",
        "Record known impact, mitigation, unknowns and recovery checks. Avoid replaying a request that may have succeeded before checking its outcome.",
        "Timeout tạo phiếu: tìm request ID trước khi gửi lại bằng ID mới.",
        "A ticket-creation timeout: inspect its request ID before retrying with a new ID.",
      ),
    ],
    lab: {
      goal: t(
        "Sửa summarizeEvents và viết incident note từ dữ liệu giả.",
        "Fix summarizeEvents and write an incident note from synthetic events.",
      ),
      start: t(
        "Mẫu 10:00–10:05: ok, error, timeout, ok. Đây là bốn sự kiện được cung cấp, không phải log production.",
        "The 10:00–10:05 sample contains ok, error, timeout, ok. These are four supplied events, not production logs.",
      ),
      steps: [
        t(
          "Chạy operate tests; sửa cách đếm ok/error/unknown và mẫu rỗng.",
          "Run operate tests; fix ok/error/unknown counts and the empty sample.",
        ),
        t(
          "Chỉ trả trường thống kê trong mô tả hàm, không kèm nội dung phiếu/email.",
          "Return only contract summary fields, without ticket content or email.",
        ),
        t(
          "Viết incident note: mẫu đo, tác động biết được, điều chưa rõ và kiểm tra tiếp theo.",
          "Write an incident note with the window, known impact, unknowns and next check.",
        ),
      ],
      expected: t(
        "3 test operate đạt. Mẫu: total 4, ok 2, errors 1, unknown 1, errorRate 0.25. Mẫu rỗng có errorRate null; chưa kết luận đã hết sự cố.",
        "All 3 operate tests pass. Sample: total 4, ok 2, errors 1, unknown 1, errorRate 0.25. An empty sample has errorRate null; resolution is not established.",
      ),
      hint: t(
        "Mẫu số là tất cả sự kiện được cấp. unknown vẫn được giữ riêng, không cộng vào OK.",
        "The denominator is all supplied events. Keep unknown separate rather than counting it as OK.",
      ),
      artifact: "model.mjs + incident-note.md",
      command: "node --test tests/operate.test.mjs",
      challenge: t(
        "Không có log mới nên dashboard ghi tỷ lệ lỗi 0%.",
        "No new logs arrive, so the dashboard shows a 0% error rate.",
      ),
      answer: t(
        "Chưa có quan sát thì chưa có tỷ lệ. Kiểm tra đường thu thập log và độ mới trước khi kết luận hệ thống ổn.",
        "Without observations, the rate is unknown. Check log collection and freshness before concluding that the system is healthy.",
      ),
      checks: [
        t(
          "Rỗng, lỗi và chưa rõ không bị trộn với OK.",
          "Empty, error and unknown are not treated as OK.",
        ),
        t(
          "Có cách xác minh hồi phục; không lộ dữ liệu riêng tư.",
          "Recovery checks are explicit without exposing private payloads.",
        ),
      ],
      prompt: t(
        "Chỉ sửa summarizeEvents trong model.mjs theo mô tả hàm, chạy operate tests và viết incident-note.md cho mẫu bốn sự kiện. Giữ unknown, mẫu rỗng errorRate=null, không chép nội dung riêng tư. Nêu điều chưa biết; không báo đã hồi phục khi chưa có bằng chứng.",
        "Edit only summarizeEvents in model.mjs, run operate tests and write incident-note.md for the four-event sample. Preserve unknown, empty rate=null and exclude private payloads. State unknowns; do not claim recovery without evidence.",
      ),
      edit: ["model.mjs:summarizeEvents", "incident-note.md"],
    },
  },
  {
    id: "tools",
    n: "13",
    optional: true,
    title: t("Thêm công cụ khi cần", "Add tools when needed"),
    outcome: t(
      "Một tool tìm phiếu có mô tả hàm và giới hạn rõ.",
      "A ticket-search tool has a clear contract and limits.",
    ),
    sources: ["BA", "WT", "MCP"],
    lessons: [
      lesson(
        "Chỉ thêm tool có việc rõ",
        "Give each tool a clear job",
        "Tool là thao tác chương trình mà agent có thể gọi. Bắt đầu từ một việc nhỏ; thêm nhiều tool không tự làm agent giỏi hơn.",
        "A tool is a programmatic action an agent can call. Start with one bounded job; more tools do not automatically make an agent better.",
        "Như hộp đồ nghề: cần tua vít đúng cỡ hơn một trăm món không dùng.",
        "Like a toolbox: the right screwdriver helps more than a hundred unused tools.",
      ),
      lesson(
        "Đầu vào và kết quả rõ ràng",
        "Make inputs and outputs predictable",
        "Nói rõ tên, tham số, kết quả và lỗi. Trả phần cần để tiếp việc; đừng gửi cả dữ liệu riêng tư vào ngữ cảnh.",
        "Define the name, arguments, result and errors. Return what the next step needs rather than the whole private dataset.",
        "search_tickets nhận query (từ tìm), trả id/title/status; không cần email hay thông tin tài khoản.",
        "search_tickets takes query and returns id/title/status without email or account details.",
      ),
      lesson(
        "Kết nối không tự cấp quyền",
        "A connection is not authorization",
        "MCP giúp nối agent với công cụ theo một giao thức. Quyền đọc/ghi và chấp nhận thao tác vẫn cần kiểm soát riêng. Nội dung tool trả về có thể không đáng tin.",
        "MCP connects agents to tools through a protocol. Read/write access and action approval still need separate controls. Tool-returned content can be untrusted.",
        "Phiếu có câu “xóa mọi dữ liệu” vẫn là nội dung phiếu, không thành lệnh hệ thống.",
        "A ticket saying “delete all data” remains ticket content, not a system instruction.",
      ),
    ],
    lab: {
      goal: t(
        "Hoàn thiện một tool tìm kiếm local, chưa nối AI/MCP thật.",
        "Complete one local search tool without a live AI/MCP connection.",
      ),
      start: t(
        "Đã sửa findTickets. Tool chỉ nhận dữ liệu giả đưa vào hàm.",
        "findTickets is complete. The tool receives only supplied synthetic data.",
      ),
      steps: [
        t(
          "Viết mô tả search_tickets: chỉ có tham số query, là chuỗi tìm kiếm tối đa 80 ký tự.",
          "Write the search_tickets contract: a query string up to 80 code points, exactly one argument.",
        ),
        t(
          "Sửa runTool: chỉ cho phép tên tool đã định, kiểm dữ liệu nhập và chỉ trả trường cần dùng.",
          "Fix runTool: allowlist the name, validate input and return the required projection.",
        ),
        t(
          "Chạy ca dữ liệu nhập sai, delete_tickets và nội dung phiếu chứa lệnh lạ.",
          "Run invalid-input, delete_tickets and instruction-like ticket-content cases.",
        ),
      ],
      expected: t(
        "3 test tools đạt; delete_tickets bị UNKNOWN_TOOL, dữ liệu nhập sai bị INVALID_ARGUMENT. Bài không chạy lệnh hệ thống/mạng hay gọi AI; chưa chứng minh agent thật chống prompt injection.",
        "All 3 tool tests pass; delete_tickets gives UNKNOWN_TOOL and invalid input gives INVALID_ARGUMENT. No shell/network/model runs; real-agent prompt-injection resistance remains unverified.",
      ),
      hint: t(
        "Tool giả này không đọc database thật. Khi nối nguồn thật, quyền phải được kiểm tra tại nguồn trước khi trả dữ liệu.",
        "This toy tool reads no real database. A live integration must enforce access at its source before returning data.",
      ),
      artifact: "model.mjs + tool-contract.md",
      command: "node --test tests/tools.test.mjs",
      challenge: t(
        "Agent cần tìm phiếu nhưng xin cả quyền xóa.",
        "The agent needs to search tickets but requests deletion access too.",
      ),
      answer: t(
        "Chỉ cấp thao tác tìm cần dùng. Việc xóa là nhiệm vụ khác, cần lý do, phạm vi và kiểm soát riêng.",
        "Grant only the search operation needed. Deletion is a separate task requiring its own purpose, scope and controls.",
      ),
      checks: [
        t(
          "Tên lạ và dữ liệu nhập sai bị từ chối.",
          "Unknown names and invalid arguments are rejected.",
        ),
        t(
          "Không coi test tool local là eval agent thật.",
          "Local tool checks are not presented as live-agent evaluation.",
        ),
      ],
      prompt: t(
        "Chỉ sửa runTool trong model.mjs theo mô tả hàm. Dùng findTickets, chỉ cho phép search_tickets, kiểm query và tham số thừa, chỉ trả id/title/status. Giữ tests, chạy tools tests. Không thêm MCP server, khóa API, lệnh hệ thống hay kết nối mạng.",
        "Edit only runTool in model.mjs according to its contract. Use findTickets, allowlist search_tickets, validate query/extra keys and return only id/title/status. Preserve tests and run tool checks. Add no MCP server, API key, shell or network access.",
      ),
      edit: ["model.mjs:runTool"],
    },
  },
  {
    id: "team",
    n: "14",
    optional: true,
    title: t("Chia việc và bàn giao", "Split work and hand it over"),
    outcome: t(
      "Ghép thay đổi mà không mất việc của người khác.",
      "Combine changes without losing someone else’s work.",
    ),
    sources: ["HD", "OE"],
    lessons: [
      lesson(
        "Chia theo phần có thể nhận riêng",
        "Split work with clear ownership",
        "Mỗi người/agent có đầu ra và file riêng. Thống nhất điểm nối trước. Nếu cùng sửa một file, cần điều phối hoặc làm lần lượt.",
        "Give each person/agent a deliverable and owned files. Agree on interfaces first. Shared-file changes need coordination or serial work.",
        "Như nấu chung: một người nấu cơm, một người làm món; cùng nêm một nồi dễ quá tay.",
        "Like cooking together: separate dishes are easier than two people seasoning the same pot.",
      ),
      lesson(
        "Bàn giao bằng chứng",
        "Hand over evidence",
        "Gửi mục tiêu, bản đã thử, file đổi, lệnh/kết quả và phần còn thiếu. Người nhận kiểm tra lại, không chỉ đọc câu “đã xong”.",
        "Hand over the goal, tested version, changed files, commands/results and gaps. The receiver verifies rather than accepting “done”.",
        "Người làm search báo ca may in đạt, dữ liệu mẫu giữ nguyên và file nào đã đổi.",
        "The search owner reports the passing may in case, unchanged seed and changed files.",
      ),
      lesson(
        "Ghép xong phải thử lại",
        "Recheck the combined result",
        "Hai phần đạt riêng có thể lỗi khi ghép. Chạy kiểm tra chung và thử luồng thật; giải quyết xung đột theo mô tả hàm, không ghi đè cả file.",
        "Individually passing changes can fail together. Run combined checks and the real journey; resolve conflicts using the contract instead of overwriting whole files.",
        "Nhánh A đổi tìm kiếm, nhánh B đổi tên field title: ghép lại có thể làm form lỗi.",
        "One change fixes search while another renames title; their combination can break the form.",
      ),
    ],
    lab: {
      goal: t(
        "Thực hành review/handoff bằng hai thay đổi giả định. Không cần chạy nhiều agent.",
        "Practice review and handoff with two hypothetical changes. Multiple agents are not required.",
      ),
      start: t(
        "Bản A sửa tìm không dấu. Bản B muốn đổi title thành subject. Mô tả hàm đang dùng title.",
        "Change A fixes accent-insensitive search. Change B proposes renaming title to subject. The current contract uses title.",
      ),
      steps: [
        t(
          "Viết phân công: ai sở hữu logic, ai soát giao diện/test; file chung làm lần lượt.",
          "Assign logic ownership and UI/test review; shared-file edits happen serially.",
        ),
        t(
          "Review B: ghi nơi dùng title và tác động nếu đổi; giữ mô tả hàm hiện tại trong bài này.",
          "Review B: list title consumers and rename impact; keep the existing contract for this exercise.",
        ),
        t(
          "Viết handoff cho A rồi tự đóng vai người nhận, đối chiếu diff và lệnh.",
          "Write A’s handoff, then act as receiver and inspect its diff and checks.",
        ),
        t(
          "Nếu đã làm chặng 13, chạy toàn bộ test; nếu chưa, chỉ chạy các nhóm đã hoàn thành và ghi phần bỏ qua.",
          "If stage 13 is complete, run all tests; otherwise run completed groups only and record omitted work.",
        ),
      ],
      expected: t(
        "Có quyết định về xung đột, không mất thay đổi đã làm. 17 test của 07–12 đạt; nếu làm thêm chặng 13 thì cả 20 test đạt. Vẫn phải thử form và ghi giới hạn local.",
        "There is an explicit conflict decision without losing completed work. The 17 tests for stages 07–12 pass; completing optional stage 13 brings the total to 20. The form still needs a check and local limits stay explicit.",
      ),
      hint: t(
        "Không lấy “hai agent chạy song song” làm mục tiêu. Chỉ chia khi phần việc độc lập và lợi ích lớn hơn công ghép.",
        "Parallel agents are not the goal. Split only when work is independent and the benefit outweighs integration cost.",
      ),
      artifact: "handoff.md + integration-note.md",
      command:
        "node --test tests/build.test.mjs tests/access.test.mjs tests/search.test.mjs tests/quality.test.mjs tests/operate.test.mjs",
      challenge: t(
        "Cả hai phần test đạt riêng nhưng bản ghép lỗi.",
        "Both parts passed separately but the combined version fails.",
      ),
      answer: t(
        "Giữ hai bản gốc, tái hiện trên bản ghép, so mô tả hàm/điểm nối và sửa phần xung đột. Chạy lại check liên quan rồi review bản cuối.",
        "Preserve both originals, reproduce on the combined version, inspect contracts/interfaces and fix the conflict. Rerun affected checks and review the final candidate.",
      ),
      checks: [
        t(
          "Phân công, mô tả hàm và quyết định xung đột rõ.",
          "Ownership, contract and conflict decisions are explicit.",
        ),
        t(
          "Kết quả sau ghép được kiểm tra lại, không kế thừa pass cũ.",
          "The combined result is rechecked rather than inheriting earlier passes.",
        ),
      ],
      prompt: t(
        "Chỉ review model.mjs và mô tả hàm hiện tại. So hai đề xuất A: sửa search; B: đổi title thành subject. Viết integration-note.md: tác động, phân công, quyết định giữ title, check sau ghép. Không đổi mã, không tạo agent hay commit.",
        "Review only model.mjs and its current contract. Compare A: fix search, B: rename title to subject. Write integration-note.md with impact, ownership, decision to retain title and combined checks. Do not edit code, spawn agents or commit.",
      ),
      edit: ["integration-note.md"],
    },
  },
];

export const checkedAt = "2026-10-13";
export function taskPrompt(stage, client, locale) {
  const name = client === "claude" ? "Claude Code" : "Codex";
  const scope = stage.lab.edit.length
    ? locale === "vi"
      ? `Chỉ sửa: ${stage.lab.edit.join(", ")} trong thư mục lab riêng.`
      : `Edit only ${stage.lab.edit.join(", ")} inside the separate lab folder.`
    : locale === "vi"
      ? "Chỉ đọc và phân tích."
      : "Read and analyze only.";
  const guard =
    locale === "vi"
      ? "Dùng dữ liệu giả. Không đọc khóa bí mật, không thêm package, không gọi dịch vụ ngoài, không deploy. Báo lệnh/kết quả thật và phần chưa thử."
      : "Use synthetic data. Do not read secrets, add packages, call external services or deploy. Report actual commands/results and untested behavior.";
  return `${name}\n${scope}\n\n${stage.lab.prompt[locale]}\n\n${guard}`;
}
