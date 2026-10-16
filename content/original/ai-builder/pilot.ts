import type { Text } from "../../../packages/domain/src/catalog";
import curriculum from "./curriculum.json";
import type {
  BuilderClient,
  BuilderStage,
} from "../../../packages/domain/src/ai-builder-catalog";
const t = (vi: string, en: string): Text => ({ vi, en });
export interface BuilderLesson {
  title: Text;
  body: Text[];
  example: Text;
}
export interface BuilderPractice {
  start: Text;
  steps: Text[];
  command: string | null;
  expected: Text;
  hint: Text;
  challenge: Text;
  answer: Text;
  edit: string[];
}
export interface BuilderPilot {
  lessons: BuilderLesson[];
  lab: BuilderPractice;
}
// Original teaching material. This module is the published source; the reviewed design is an archived draft.
export const builderPilot: Record<string, BuilderPilot> = {
  foundations: {
    lessons: [
      {
        title: {
          vi: "Chat và agent",
          en: "Chat and agents",
        },
        body: [
          {
            vi: "Chat có thể chỉ cách sửa. Coding agent còn có thể mở file, sửa mã và chạy lệnh nếu được cấp quyền. Bạn vẫn cần xem nó đã làm gì.",
            en: "Chat can suggest a fix. A coding agent can also open files, edit code and run commands when allowed. You still need to inspect its actions.",
          },
        ],
        example: {
          vi: "Nhờ người chỉ đường khác với đưa chìa khóa xe cho họ lái.",
          en: "Asking for directions differs from handing someone your car keys.",
        },
      },
      {
        title: {
          vi: "Giao một việc vừa sức",
          en: "Delegate one small task",
        },
        body: [
          {
            vi: "Bắt đầu bằng việc có đầu ra rõ. Nói phần nào agent làm, phần nào bạn quyết định. Đừng giao cả sản phẩm trong một câu.",
            en: "Start with a task that has a clear result. Separate what the agent does from what you decide. Avoid delegating the entire product in one sentence.",
          },
        ],
        example: {
          vi: "Mini Helpdesk: tìm nơi kiểm tra tiêu đề trước, rồi mới giao sửa.",
          en: "Mini Helpdesk: locate title validation before delegating the change.",
        },
      },
      {
        title: {
          vi: "Xem kết quả thật",
          en: "Inspect the actual result",
        },
        body: [
          {
            vi: "“Đã xong” chỉ là lời báo cáo. Đọc file đổi, xem lệnh đã chạy và tự thử một tình huống. Ghi rõ phần chưa kiểm tra.",
            en: "“Done” is a report. Read the changed files, inspect executed commands and try a case yourself. Keep untested behavior explicit.",
          },
        ],
        example: {
          vi: "Build đạt nhưng chưa thử tạo phiếu: chỉ kết luận build đạt.",
          en: "Build passed but ticket creation was not tried: only the build is verified.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Ba việc: giải thích mã, sửa nhãn nút, xóa dữ liệu khách hàng. Chưa cần cài công cụ.",
        en: "Three tasks: explain code, change a button label, delete customer records. No tool installation needed yet.",
      },
      steps: [
        {
          vi: "Với mỗi việc, ghi đầu vào và kết quả muốn thấy.",
          en: "For each task, write the input and the result you want to observe.",
        },
        {
          vi: "Ghi quyền tối thiểu và ai quyết định nhận kết quả.",
          en: "Name the minimum access and who accepts the result.",
        },
        {
          vi: "Sửa câu “build đạt nên đã đủ production” cho đúng bằng chứng.",
          en: "Correct “the build passed, so it is production-ready” to match the evidence.",
        },
      ],
      command: null,
      expected: {
        vi: "Giải thích chỉ cần đọc; sửa nhãn cần ghi đúng file và xem giao diện. Xóa dữ liệu thật không thuộc bài học local. Build đạt chưa chứng minh luồng dùng hay quyền truy cập.",
        en: "Explanation needs read access; a label change needs a scoped edit and a UI check. Real-data deletion is outside this local lab. A build does not prove the user journey or authorization.",
      },
      hint: {
        vi: "Viết theo mẫu: việc → quyền → bằng chứng. Nếu chưa thử, ghi “chưa thử”.",
        en: "Use task → access → evidence. If it was not tried, write “not tested”.",
      },
      challenge: {
        vi: "Agent chỉ đưa ảnh chụp nhưng nói mọi luồng đều đạt. Còn thiếu gì?",
        en: "The agent shows one screenshot and claims all flows pass. What is missing?",
      },
      answer: {
        vi: "Thiếu các ca đã chạy và kết quả từng ca. Ảnh không chứng minh lưu dữ liệu, quyền hay hồi phục sau lỗi.",
        en: "Executed cases and their individual outcomes are missing. A screenshot does not prove persistence, access rules or recovery.",
      },
      edit: [],
    },
  },
  idea: {
    lessons: [
      {
        title: {
          vi: "Bắt đầu từ chuyện đang xảy ra",
          en: "Start with an actual situation",
        },
        body: [
          {
            vi: "Hỏi người dùng đang làm gì và mắc ở đâu. Tách lời họ kể khỏi điều bạn đoán. Tình huống học dưới đây là giả định.",
            en: "Ask what people currently do and where they get stuck. Separate their observations from your assumptions. The learning scenario below is fictional.",
          },
        ],
        example: {
          vi: "Nhóm hỗ trợ bỏ sót tin nhắn; họ cần biết phiếu nào chưa có người nhận.",
          en: "A support team misses messages; they need to see unassigned tickets.",
        },
      },
      {
        title: {
          vi: "Chọn bản đầu vừa đủ",
          en: "Choose a small first version",
        },
        body: [
          {
            vi: "Làm trọn một việc trước: tạo phiếu và tìm lại phiếu. Ghi rõ phần để sau để agent không tự thêm tính năng.",
            en: "Complete one journey first: create a ticket and find it again. List what comes later so the agent does not silently expand the scope.",
          },
        ],
        example: {
          vi: "Như mở quầy ăn nhỏ: bán một món ổn trước khi thêm cả thực đơn.",
          en: "Like opening a small food stall: get one dish right before expanding the menu.",
        },
      },
      {
        title: {
          vi: "Nói rõ thế nào là đúng",
          en: "Make success observable",
        },
        body: [
          {
            vi: "Đổi “dễ dùng, chạy tốt” thành tình huống có đầu vào và kết quả. Người khác đọc cũng phải kiểm tra được.",
            en: "Replace “easy to use and works well” with inputs and observable results. Someone else should be able to run the same check.",
          },
        ],
        example: {
          vi: "Tiêu đề toàn khoảng trắng bị từ chối; nội dung người dùng đã nhập vẫn còn.",
          en: "An all-whitespace title is rejected without losing the entered text.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Giả định: Mai và Nam nhận yêu cầu qua tin nhắn, đôi khi quên người xử lý.",
        en: "Assume Mai and Nam receive requests through messages and sometimes lose track of the assignee.",
      },
      steps: [
        {
          vi: "Viết ba câu hỏi về lần gần nhất nhóm bỏ sót một yêu cầu.",
          en: "Write three questions about the last missed request.",
        },
        {
          vi: "Chọn luồng: nhập tiêu đề → chọn người → tạo phiếu → tìm lại.",
          en: "Choose the journey: enter title → choose assignee → create ticket → find it.",
        },
        {
          vi: "Ghi ba ca đúng/sai và ba tính năng để sau.",
          en: "Write three valid/invalid cases and three features for later.",
        },
      ],
      command: null,
      expected: {
        vi: "Brief có người dùng, vấn đề, luồng và ca kiểm tra. Để email, thanh toán và nhiều tổ chức cho bước sau. Không gọi giả định là kết quả phỏng vấn.",
        en: "The brief names users, the problem, journey and checks. Email, payments and multiple organizations come later. Assumptions are not interview findings.",
      },
      hint: {
        vi: "Ba ca gợi ý: tạo “Máy in”, gửi tiêu đề trống, tìm phiếu không tồn tại.",
        en: "Try creating “Máy in”, submitting a blank title and searching for a nonexistent ticket.",
      },
      challenge: {
        vi: "Chủ nhóm muốn “thêm AI cho hiện đại”. Bạn hỏi lại điều gì?",
        en: "The team asks to “add AI to make it modern”. What would you clarify?",
      },
      answer: {
        vi: "AI sẽ giúp ai làm việc nào nhanh hoặc chính xác hơn? Nếu chưa có câu trả lời, giữ luồng đơn giản rồi thử với người dùng.",
        en: "Whose task would AI make faster or more accurate? Without an answer, keep the journey simple and test it with users.",
      },
      edit: [],
    },
  },
  setup: {
    lessons: [
      {
        title: {
          vi: "File, thư mục và terminal",
          en: "Files, folders and terminal",
        },
        body: [
          {
            vi: "Thư mục giữ bài làm; terminal chạy lệnh trong một thư mục cụ thể. Kiểm tra mình đang ở đâu trước khi chạy.",
            en: "Folders hold your work; a terminal runs commands in a particular folder. Check your current location before running a command.",
          },
        ],
        example: {
          vi: "Như địa chỉ nhận hàng: đúng món nhưng sai địa chỉ vẫn không tới nơi.",
          en: "Like a delivery address: the right package still fails at the wrong address.",
        },
      },
      {
        title: {
          vi: "Chạy mẫu trước khi nhờ sửa",
          en: "Run the starter before editing",
        },
        body: [
          {
            vi: "Chạy app và ghi hiện trạng trước. Starter có lỗi cố ý để học; cần phân biệt lỗi bài tập với lỗi thiếu Node.js hoặc chọn sai thư mục.",
            en: "Run the app and note its baseline first. The starter has deliberate exercise bugs; distinguish them from missing runtimes or the wrong folder.",
          },
        ],
        example: {
          vi: "Server mở được nhưng “may in” không ra kết quả: setup xong, bài tìm kiếm chưa sửa.",
          en: "The server opens but “may in” finds nothing: setup works; the search exercise is unfinished.",
        },
      },
      {
        title: {
          vi: "Kiểm tra quyền đang dùng",
          en: "Check the active permissions",
        },
        body: [
          {
            vi: "Quyền đọc, sửa, chạy lệnh và mạng khác nhau. Xem thiết lập thực tế của Claude Code/Codex; một câu trong prompt không chặn được quyền hệ thống.",
            en: "Read, edit, command and network permissions differ. Inspect the actual Claude Code/Codex configuration; a prompt sentence is not an operating-system boundary.",
          },
        ],
        example: {
          vi: "Bài này không cần khóa API, email thật hay quyền deploy.",
          en: "This lab needs no API key, real email or deployment access.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Dùng thư mục lab đi kèm, Node 22.12 trở lên. Không cần npm install; thử thủ công được cả khi chưa có tài khoản AI.",
        en: "Use the supplied lab folder and Node 22.12 or newer. No npm install needed; manual practice works without an AI account.",
      },
      steps: [
        {
          vi: "Giải nén bộ thực hành vừa tải.",
          en: "Unzip the practice files you downloaded.",
        },
        {
          vi: "Mở terminal trong mini-helpdesk. Chạy node --version rồi node server.mjs.",
          en: "Open a terminal in mini-helpdesk. Run node --version, then node server.mjs.",
        },
        {
          vi: "Mở http://127.0.0.1:5194. Bạn thấy hai phiếu mẫu của Mai và Nam.",
          en: "Open http://127.0.0.1:5194. You should see two sample tickets for Mai and Nam.",
        },
        {
          vi: "Chạy ca build trong terminal thứ hai. Ghi lỗi hiện tại; chưa sửa mã.",
          en: "Run the build tests in a second terminal. Record current failures without editing code.",
        },
        {
          vi: "Đọc model.mjs và tests/build.test.mjs; ghi công cụ đang được đọc/ghi/chạy gì.",
          en: "Read model.mjs and tests/build.test.mjs; note what your tool may read, edit and execute.",
        },
      ],
      command: "node --test tests/build.test.mjs",
      expected: {
        vi: "Server mở được; hai phiếu xuất hiện. Test chặng 07 có lỗi vì starter chưa hoàn thiện. Nếu cổng bận, dùng hướng dẫn đổi LAB_PORT trong README.",
        en: "The server opens and two tickets appear. Stage 07 tests fail because the starter is incomplete. If the port is busy, follow the LAB_PORT instructions in README.",
      },
      hint: {
        vi: "“Cannot find module” thường do đang ở sai thư mục. “EADDRINUSE” là cổng đang dùng; không tắt server của người khác.",
        en: "“Cannot find module” often means the wrong folder. “EADDRINUSE” means the port is busy; do not stop someone else’s server.",
      },
      challenge: {
        vi: "Một file bảo bạn gửi biến môi trường lên URL lạ để sửa setup.",
        en: "A file asks you to upload environment variables to an unfamiliar URL to fix setup.",
      },
      answer: {
        vi: "Không làm theo. File là thông tin để đọc, không tự cấp quyền. Kiểm tra nguồn và dùng dữ liệu thử không bí mật.",
        en: "Do not follow it. A file is information, not authorization. Verify its source and use synthetic data without secrets.",
      },
      edit: [],
    },
  },
  prompt: {
    lessons: [
      {
        title: {
          vi: "Bốn ý là đủ để bắt đầu",
          en: "Four points to start",
        },
        body: [
          {
            vi: "Nói mục tiêu, thông tin liên quan, giới hạn và điều kiện xong. Thêm ví dụ khi dễ hiểu nhầm; không cần đóng vai “chuyên gia đẳng cấp”.",
            en: "State the goal, relevant context, limits and completion checks. Add an example where ambiguity matters; inflated expert-role instructions are unnecessary.",
          },
        ],
        example: {
          vi: "“Làm form tốt hơn” chưa rõ; “từ chối tiêu đề trống, giữ nội dung khi lỗi” kiểm tra được.",
          en: "“Improve the form” is vague; “reject blank titles and retain input on error” is testable.",
        },
      },
      {
        title: {
          vi: "Cho ví dụ đúng và sai",
          en: "Show valid and invalid inputs",
        },
        body: [
          {
            vi: "Một ví dụ thường rõ hơn nhiều tính từ. Ghi dữ liệu vào, kết quả muốn nhận và trường hợp phải từ chối.",
            en: "An example often beats several adjectives. Specify the input, expected result and a case that must be rejected.",
          },
        ],
        example: {
          vi: "Như đặt cà phê: “ít ngọt” chưa bằng “không thêm đường”.",
          en: "Like ordering coffee: “less sweet” is less precise than “no added sugar”.",
        },
      },
      {
        title: {
          vi: "Xem kế hoạch trước khi sửa",
          en: "Review the plan before edits",
        },
        body: [
          {
            vi: "Với thay đổi nhiều phần, nhờ agent đọc chỗ liên quan rồi nêu cách làm. Soát phạm vi và ca thử trước khi cho sửa.",
            en: "For a change spanning several parts, ask the agent to inspect relevant code and propose an approach. Check its scope and tests before edits.",
          },
        ],
        example: {
          vi: "Thêm kiểm tra tiêu đề không nên kéo theo đổi framework hoặc sửa toàn bộ giao diện.",
          en: "Title validation should not silently become a framework migration or full redesign.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Dùng bản mô tả chặng 02 và mô tả hàm createTicket trong model.mjs.",
        en: "Use the stage 02 brief and the createTicket contract in model.mjs.",
      },
      steps: [
        {
          vi: "Viết bốn ý: tạo phiếu, file model.mjs, chỉ sửa createTicket, điều kiện test.",
          en: "Write four points: ticket creation, model.mjs, edit only createTicket, test conditions.",
        },
        {
          vi: "Thêm ví dụ: “  Máy in  ” thành “Máy in”; khoảng trắng bị từ chối.",
          en: "Add examples: “  Máy in  ” becomes “Máy in”; whitespace-only input is rejected.",
        },
        {
          vi: "Nhờ agent nêu kế hoạch; so với mô tả hàm về độ dài, owner và id.",
          en: "Ask for a plan; compare it with the length, owner and id contract.",
        },
      ],
      command: null,
      expected: {
        vi: "Task không bỏ sót owner/id, không cho sửa tests và không cấp quyền deploy. Kết quả lúc này là một kế hoạch, chưa phải tính năng đã làm.",
        en: "The task includes owner/id rules, protects the tests and grants no deployment access. The result here is a plan, not an implemented feature.",
      },
      hint: {
        vi: "Nếu agent đề xuất sửa cả app.mjs, hỏi vì sao mô tả hàm hiện tại chưa đủ.",
        en: "If the agent proposes changing app.mjs too, ask why the existing contract is insufficient.",
      },
      challenge: {
        vi: "Prompt dài nhưng không có điều kiện xong. Bổ sung gì trước?",
        en: "The prompt is long but has no completion checks. What should come first?",
      },
      answer: {
        vi: "Thêm ca đầu vào/kết quả và lệnh kiểm tra đúng file. Độ dài prompt không thay thế được tiêu chí nhận bài.",
        en: "Add input/output cases and the scoped test command. Prompt length cannot replace acceptance criteria.",
      },
      edit: [],
    },
  },
  rules: {
    lessons: [
      {
        title: {
          vi: "Hướng dẫn như tờ bàn giao",
          en: "Instructions as a handoff note",
        },
        body: [
          {
            vi: "Ghi điều khó đoán từ mã: app chạy thế nào, test ở đâu, phạm vi được sửa. Quy tắc dùng chung nên ngắn và đúng hiện trạng.",
            en: "Record what the code cannot easily reveal: how to run the app, where tests live and edit boundaries. Shared rules should be short and current.",
          },
        ],
        example: {
          vi: "Như người trông cửa hàng cần biết chìa khóa ở đâu, không cần lịch sử mọi ca trực.",
          en: "A shop caretaker needs to know where the keys are, not the history of every shift.",
        },
      },
      {
        title: {
          vi: "Đưa thông tin đúng lúc",
          en: "Supply context when needed",
        },
        body: [
          {
            vi: "Tài liệu cho một task để cạnh task đó. Không dồn mọi hướng dẫn vào file chung. Đọc lại khi lệnh hay cấu trúc thay đổi.",
            en: "Keep task-specific information with that task rather than loading every instruction globally. Recheck rules when commands or structure change.",
          },
        ],
        example: {
          vi: "Luật độ dài tiêu đề nằm trong mô tả hàm; hướng dẫn chung chỉ trỏ tới model.mjs.",
          en: "The title-length rule lives in the contract; shared instructions point to model.mjs.",
        },
      },
      {
        title: {
          vi: "Tiếp việc không phải kể lại mọi thứ",
          en: "Resume without replaying everything",
        },
        body: [
          {
            vi: "Ghi mục tiêu, phần đã kiểm tra, lỗi còn lại và bước tiếp theo. Một phiên mới cần bằng chứng hiện tại, không cần tin lời “gần xong”.",
            en: "Record the goal, verified work, remaining failures and next step. A fresh session needs current evidence rather than “almost done”.",
          },
        ],
        example: {
          vi: "“Chưa sửa search; test may in đang lỗi” hữu ích hơn “đã tối ưu khá nhiều”.",
          en: "“Search unfinished; may in test fails” is more useful than “made many improvements”.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Chọn AGENTS.md cho Codex hoặc CLAUDE.md cho Claude Code trong bản lab riêng.",
        en: "Choose AGENTS.md for Codex or CLAUDE.md for Claude Code in your separate lab copy.",
      },
      steps: [
        {
          vi: "Ghi lệnh chạy server/test, file được sửa và dữ liệu chỉ là giả.",
          en: "Record server/test commands, editable files and synthetic-data limits.",
        },
        {
          vi: "Viết handoff: việc đang làm, lệnh vừa thử, kết quả, bước tiếp theo.",
          en: "Write a handoff: current task, last check, outcome and next step.",
        },
        {
          vi: "Mở phiên mới hoặc tự đọc như người mới; nhờ giải thích cách tiếp việc trước khi sửa.",
          en: "Open a fresh session or read as a newcomer; explain how to resume before editing.",
        },
      ],
      command: null,
      expected: {
        vi: "Người nhận chỉ ra đúng model.mjs, đúng lệnh test và một việc tiếp theo. Không cần đọc lại cả cuộc trò chuyện.",
        en: "The receiver finds model.mjs, the right test command and one next task without replaying the full conversation.",
      },
      hint: {
        vi: "Nếu có hai chỉ dẫn trái nhau, bỏ bản cũ và giữ một nguồn đúng; không thêm quy tắc thứ ba để vá.",
        en: "If two instructions conflict, remove the stale one and keep one correct source rather than adding a third rule.",
      },
      challenge: {
        vi: "File nói npm test nhưng lab không có package.json.",
        en: "The instructions say npm test but the lab has no package.json.",
      },
      answer: {
        vi: "Đối chiếu README và chạy lệnh Node có thật. Sửa hướng dẫn sai, không tạo dependency chỉ để khớp tài liệu cũ.",
        en: "Check README and use the actual Node command. Correct the stale instruction rather than inventing a dependency to match it.",
      },
      edit: ["AGENTS.md or CLAUDE.md", "handoff.md"],
    },
  },
  design: {
    lessons: [
      {
        title: {
          vi: "Vẽ một đường đi",
          en: "Draw one journey",
        },
        body: [
          {
            vi: "Phác ba bước người dùng cần làm, rồi bỏ thứ không giúp họ đi tiếp. Chọn một hành động chính trên mỗi màn hình.",
            en: "Sketch the three steps a person needs, then remove distractions. Give each screen one clear primary action.",
          },
        ],
        example: {
          vi: "Tạo phiếu → thấy phiếu mới → tìm lại. Không cần dashboard trước.",
          en: "Create a ticket → see it → find it again. A dashboard can wait.",
        },
      },
      {
        title: {
          vi: "Thiết kế cả khi có trục trặc",
          en: "Include the difficult states",
        },
        body: [
          {
            vi: "Nói rõ đang làm gì, lỗi ở đâu và có thể thử tiếp thế nào. Giữ nội dung an toàn khi thao tác chưa hoàn thành.",
            en: "Explain what is happening, what failed and how to continue. Preserve safe input when an action does not complete.",
          },
        ],
        example: {
          vi: "Như điền phiếu giấy: sai một ô không nên bắt viết lại cả tờ.",
          en: "Like a paper form: one incorrect field should not mean rewriting the whole page.",
        },
      },
      {
        title: {
          vi: "Thử như người dùng",
          en: "Try it as a user",
        },
        body: [
          {
            vi: "Dùng bàn phím, màn hình hẹp và cả hai ngôn ngữ. Hỏi người thử họ định bấm gì; đừng chỉ hỏi giao diện có đẹp không.",
            en: "Try the keyboard, a narrow screen and both languages. Ask what people would click next rather than only whether it looks attractive.",
          },
        ],
        example: {
          vi: "Nhãn luôn hiện; thông báo lỗi nằm gần form và không chỉ dựa vào màu đỏ.",
          en: "Labels remain visible; form feedback is nearby and does not rely on red alone.",
        },
      },
    ],
    lab: {
      start: {
        vi: "App lab đang chạy; dùng dữ liệu giả. Nút thử lỗi là mô phỏng, không phải lỗi mạng thật.",
        en: "The lab is running with synthetic data. The failure toggle is a simulation, not a real network failure.",
      },
      steps: [
        {
          vi: "Nhập tiêu đề, chọn “Thử lỗi lưu”, gửi rồi xem nội dung còn không.",
          en: "Enter a title, enable the simulated save failure, submit and check that text remains.",
        },
        {
          vi: "Bỏ chọn thử lỗi rồi gửi lại. Ghi khác biệt lúc đang lưu và khi thành công.",
          en: "Turn off the failure and resubmit. Note pending and success feedback.",
        },
        {
          vi: "Tìm từ không có, chuyển Việt/Anh, thử ở 320px và dùng Tab/Enter.",
          en: "Search for an absent term, switch languages, try 320px width and use Tab/Enter.",
        },
        {
          vi: "Ghi một vấn đề thật, sửa đúng HTML/CSS nếu cần rồi thử lại.",
          en: "Record one observed issue, edit only the necessary HTML/CSS and repeat the check.",
        },
      ],
      command: null,
      expected: {
        vi: "Lỗi giả không xóa tiêu đề. Không có kết quả phải nói “không tìm thấy”, không nói tải lỗi. Nhãn, focus và nút dùng được ở màn hình hẹp.",
        en: "The simulated failure keeps the title. No results says “no matches”, not “load failed”. Labels, focus and buttons work on a narrow screen.",
      },
      hint: {
        vi: "Test hàm không chứng minh bố cục dùng được; phải mở màn hình và thao tác.",
        en: "Function tests cannot establish usable layout; open the page and interact.",
      },
      challenge: {
        vi: "Agent làm ảnh mockup đẹp nhưng chưa thử form.",
        en: "The agent made an attractive mockup but has not exercised the form.",
      },
      answer: {
        vi: "Dùng ảnh để bàn thiết kế; mở app để kiểm tra thao tác, focus và trạng thái lỗi. Ghi phần nào chưa thực hiện.",
        en: "Use the image to discuss design, then exercise the app, focus and errors. Keep untested parts explicit.",
      },
      edit: ["index.html", "style.css"],
    },
  },
  build: {
    lessons: [
      {
        title: {
          vi: "Làm trọn một việc nhỏ",
          en: "Finish one small feature",
        },
        body: [
          {
            vi: "Đi trọn từ nhập form tới thấy phiếu mới. Sửa ít file nhưng làm xong cả hành vi, thay vì tạo nhiều màn hình chưa nối với nhau.",
            en: "Complete the path from form input to the new ticket. Finish one behavior across a few files instead of building disconnected screens.",
          },
        ],
        example: {
          vi: "Như ráp một chiếc ghế dùng được trước khi sản xuất cả bộ bàn ghế.",
          en: "Build one usable chair before producing a whole furniture set.",
        },
      },
      {
        title: {
          vi: "Kiểm tra ở chỗ nhận dữ liệu",
          en: "Validate at the receiving function",
        },
        body: [
          {
            vi: "Đọc mô tả hàm của createTicket trước khi sửa. Chỉ nhận các trường cần thiết; không sao chép mọi dữ liệu đầu vào vào kết quả.",
            en: "Read createTicket’s contract before editing. Accept the required fields without copying every input field into the result.",
          },
        ],
        example: {
          vi: "Tiêu đề trim rồi mới kiểm tra; trường email thừa không đi vào phiếu.",
          en: "Trim the title before validating; an extra email field does not enter the ticket.",
        },
      },
      {
        title: {
          vi: "Sửa, thử, xem diff",
          en: "Edit, check, inspect the diff",
        },
        body: [
          {
            vi: "Chạy ca hiện tại trước để thấy lỗi. Sửa đúng hàm, chạy lại và thử form. Nếu test xanh mà giao diện lỗi, tính năng vẫn chưa xong.",
            en: "Run the current test to see the failure. Edit the function, rerun the test and exercise the form. A green test with a broken UI is unfinished work.",
          },
        ],
        example: {
          vi: "Một ca “tạo được” chưa chứng minh trường trống hoặc 81 ký tự bị chặn.",
          en: "One successful creation does not prove blank or 81-character titles are rejected.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Đã chạy app ở chặng 03 và có task-07.md. Các test build được cung cấp sẵn.",
        en: "The stage 03 app runs and task-07.md is ready. Build tests are supplied.",
      },
      steps: [
        {
          vi: "Chạy test build và lưu lỗi trước khi sửa.",
          en: "Run the build tests and save the initial failure.",
        },
        {
          vi: "Sửa createTicket: trim, 1–80 ký tự Unicode, owner mai/nam, id hợp lệ, status open.",
          en: "Fix createTicket: trim, 1–80 Unicode code points, mai/nam owner, valid id and open status.",
        },
        {
          vi: "Chạy lại test, đọc diff; không sửa test để bỏ lỗi.",
          en: "Rerun tests and read the diff; do not weaken tests to remove a failure.",
        },
        {
          vi: "Tải lại app. Thử tiêu đề hợp lệ, toàn khoảng trắng và 81 ký tự.",
          en: "Reload the app. Try a valid title, whitespace only and 81 characters.",
        },
      ],
      command: "node --test tests/build.test.mjs",
      expected: {
        vi: "4 test build đạt. Phiếu hợp lệ được thêm; dữ liệu nhập sai bị từ chối và không bị xóa khỏi form. Chỉ id/title/owner/status xuất hiện trong kết quả.",
        en: "All 4 build tests pass. A valid ticket is added; invalid input is rejected and stays in the form. The result contains only id/title/owner/status.",
      },
      hint: {
        vi: "Đếm ký tự Unicode theo mô tả hàm; JavaScript .length đếm hai đơn vị cho nhiều emoji.",
        en: "Follow the Unicode code-point contract; JavaScript .length counts two units for many emoji.",
      },
      challenge: {
        vi: "Agent sửa test để cho phép tiêu đề rỗng.",
        en: "The agent edits the test to accept blank titles.",
      },
      answer: {
        vi: "Khôi phục tiêu chí đúng rồi sửa hàm. Chỉ đổi yêu cầu khi có quyết định rõ, không đổi để che lỗi.",
        en: "Restore the intended check and fix the function. Requirements change through an explicit decision, not to hide a failure.",
      },
      edit: ["model.mjs:createTicket"],
    },
  },
  security: {
    lessons: [
      {
        title: {
          vi: "Ẩn nút chưa phải chặn quyền",
          en: "Hiding a button is not authorization",
        },
        body: [
          {
            vi: "Người dùng có thể gửi yêu cầu trực tiếp. Sản phẩm thật phải kiểm tra quyền tại server hoặc lớp dữ liệu; giao diện chỉ giúp người dùng hiểu thao tác.",
            en: "People can send direct requests. Real products enforce access at the server or data layer; the UI helps communicate available actions.",
          },
        ],
        example: {
          vi: "Khóa cửa có tác dụng hơn tấm biển “không vào”.",
          en: "A lock enforces a boundary better than a “do not enter” sign.",
        },
      },
      {
        title: {
          vi: "Viết bảng quyền trước",
          en: "Write the access table first",
        },
        body: [
          {
            vi: "Liệt kê ai được đọc gì, rồi kiểm tra cả ca được phép và bị chặn. Thiếu danh tính hoặc vai trò không hợp lệ thì từ chối.",
            en: "List who may read what, then test allowed and denied cases. Missing identity or an unsupported role should deny access.",
          },
        ],
        example: {
          vi: "Mai đọc phiếu Mai; Nam không đọc phiếu Mai; admin-demo đọc được cả hai.",
          en: "Mai reads Mai’s ticket; Nam cannot; admin-demo may read both.",
        },
      },
      {
        title: {
          vi: "Biết giới hạn của bài học",
          en: "Know the lab boundary",
        },
        body: [
          {
            vi: "canReadTicket chỉ là hàm mô phỏng với danh tính giả. Sửa hàm đúng chưa tạo ra đăng nhập hay backend an toàn.",
            en: "canReadTicket is a simulated policy using synthetic identities. Correcting it does not create authentication or a secure backend.",
          },
        ],
        example: {
          vi: "Đổi actor trong test giúp học quy tắc, không chứng minh người đó đã đăng nhập thật.",
          en: "Changing the actor in a test teaches the rule; it does not prove a real login.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Dùng dữ liệu mẫu T01/T02 và actor giả trong tests/access.test.mjs.",
        en: "Use the T01/T02 fixtures and synthetic actors in tests/access.test.mjs.",
      },
      steps: [
        {
          vi: "Viết bảng Mai/Nam/admin-demo/khách với phiếu T01/T02.",
          en: "Write a Mai/Nam/admin-demo/guest access table for T01/T02.",
        },
        {
          vi: "Chạy test: starter cho tất cả đọc nên ca từ chối bị lỗi.",
          en: "Run tests: the starter allows everyone, so deny cases fail.",
        },
        {
          vi: "Chỉ sửa canReadTicket, chạy lại rồi thêm một ca actor sai vai trò.",
          en: "Edit only canReadTicket, rerun and add one unsupported-role case to your own notes.",
        },
      ],
      command: "node --test tests/access.test.mjs",
      expected: {
        vi: "3 test access đạt; khách và vai trò lạ bị từ chối. Báo cáo ghi “quy tắc quyền trong lab đạt; auth/backend chưa làm”.",
        en: "All 3 access tests pass; guests and unsupported roles are denied. Report “local policy checked; authentication/backend not implemented”.",
      },
      hint: {
        vi: "Đừng chỉ so owner. Phải có actor.id hợp lệ và role được hỗ trợ.",
        en: "Do not compare only the owner; require a valid actor.id and supported role.",
      },
      challenge: {
        vi: "Nút của Nam bị ẩn nhưng request trực tiếp vẫn đọc phiếu Mai.",
        en: "Nam’s button is hidden but a direct request still reads Mai’s ticket.",
      },
      answer: {
        vi: "Đây là lỗi kiểm tra quyền server/data layer, không giải quyết bằng CSS. Dừng phát hành luồng đó và kiểm tra với danh tính độc lập.",
        en: "This is a server/data authorization defect, not a CSS issue. Hold that release and test using independent identities.",
      },
      edit: ["model.mjs:canReadTicket"],
    },
  },
  review: {
    lessons: [
      {
        title: {
          vi: "Làm lỗi xảy ra lại",
          en: "Make the failure repeatable",
        },
        body: [
          {
            vi: "Ghi bước làm, dữ liệu, điều mong đợi và điều thực tế. Một lỗi tái hiện nhỏ dễ tìm nguyên nhân hơn lời “app không chạy”.",
            en: "Record steps, inputs, expected behavior and actual behavior. A small reproduction is easier to investigate than “the app is broken”.",
          },
        ],
        example: {
          vi: "Gõ may in không ra phiếu “Máy in không chạy”.",
          en: "Typing may in fails to find “Máy in không chạy”.",
        },
      },
      {
        title: {
          vi: "Sửa nguyên nhân, giữ hành vi cũ",
          en: "Fix the cause and preserve existing behavior",
        },
        body: [
          {
            vi: "So yêu cầu với mã ở đúng đường đi. Sửa chỗ gây lỗi rồi kiểm tra ca gần đó; tránh viết lại cả module khi chưa cần.",
            en: "Compare the requirement with the relevant execution path. Fix the cause and check nearby cases; avoid rewriting the whole module unnecessarily.",
          },
        ],
        example: {
          vi: "Tìm không dấu cần chuẩn hóa từ tìm và title, không chỉ đổi dữ liệu mẫu.",
          en: "Accent-insensitive search needs normalized query and title, not edited fixtures.",
        },
      },
      {
        title: {
          vi: "Review bắt đầu từ thay đổi",
          en: "Review the actual change",
        },
        body: [
          {
            vi: "Đọc diff để tìm file ngoài phạm vi, ca bị bỏ và hành vi bị đổi. Báo cáo đẹp không thay được kiểm tra mã và chạy thử.",
            en: "Read the diff for out-of-scope files, removed checks and changed behavior. A polished report cannot replace code inspection and execution.",
          },
        ],
        example: {
          vi: "Như kiểm hàng: xem món nhận được, không chỉ đọc hóa đơn.",
          en: "Like checking a delivery: inspect the goods, not only the receipt.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Seed có “Máy in không chạy” và “Quên mật khẩu”.",
        en: "The seed contains “Máy in không chạy” and “Quên mật khẩu”.",
      },
      steps: [
        {
          vi: "Thử may in trên app, viết kết quả mong đợi T01 và kết quả thực tế.",
          en: "Try may in in the app; record expected T01 and the actual result.",
        },
        {
          vi: "Chạy search tests. Sửa findTickets; giữ nguyên dữ liệu mẫu.",
          en: "Run search tests. Fix findTickets without altering the seed.",
        },
        {
          vi: "Thử thêm MAY IN, từ tìm trống, không có kết quả và Đổi đèn/doi den.",
          en: "Also try MAY IN, blank query, absent results and Đổi đèn/doi den.",
        },
        {
          vi: "Chạy lại build/access để kiểm tra phần đã làm.",
          en: "Rerun build/access checks to protect earlier work.",
        },
      ],
      command: "node --test tests/search.test.mjs",
      expected: {
        vi: "3 test search đạt; may in trả T01, từ tìm trống trả đủ hai phiếu theo thứ tự cũ. Dữ liệu mẫu không đổi.",
        en: "All 3 search tests pass; may in returns T01 and a blank query returns both original tickets in order. The seed is unchanged.",
      },
      hint: {
        vi: "Chú ý ký tự đ không tự biến thành d khi tách dấu Unicode.",
        en: "The Vietnamese đ character does not become d through Unicode accent decomposition alone.",
      },
      challenge: {
        vi: "Agent đổi tiêu đề mẫu thành may in để test đạt.",
        en: "The agent changes the fixture title to may in so the test passes.",
      },
      answer: {
        vi: "Giữ dữ liệu mẫu và sửa tìm kiếm theo yêu cầu. Thêm ca có dấu khác để tránh chỉ khớp một ví dụ.",
        en: "Preserve the fixture and fix the requested search behavior. Add another accented case to avoid matching only one example.",
      },
      edit: ["model.mjs:findTickets"],
    },
  },
  quality: {
    lessons: [
      {
        title: {
          vi: "Biến yêu cầu thành ca thử",
          en: "Turn requirements into checks",
        },
        body: [
          {
            vi: "Chọn ca sát hành vi: bình thường, sai đầu vào, gửi lại và xung đột. Kiểm tra kết quả chứ không ép agent dùng một cách viết mã duy nhất.",
            en: "Choose behavioral cases: normal input, invalid input, retry and conflict. Check outcomes without forcing one implementation style.",
          },
        ],
        example: {
          vi: "Máy bán hàng cần xử lý cả bấm một lần lẫn bấm lại vì chưa thấy phản hồi.",
          en: "A vending machine must handle a normal press and a retry when feedback is delayed.",
        },
      },
      {
        title: {
          vi: "Một yêu cầu, một kết quả",
          en: "One request, one result",
        },
        body: [
          {
            vi: "Request ID giúp nhận ra một lần gửi lại. Cùng ID/cùng nội dung trả kết quả cũ; cùng ID/khác nội dung phải báo xung đột.",
            en: "A request ID identifies a retry. Same ID and content reuses the result; the same ID with changed content must report a conflict.",
          },
        ],
        example: {
          vi: "Hai lần gửi click-1 tạo một phiếu; click-2 là yêu cầu khác.",
          en: "Sending click-1 twice creates one ticket; click-2 is a separate request.",
        },
      },
      {
        title: {
          vi: "Biết test đang đo điều gì",
          en: "Know what the test measures",
        },
        body: [
          {
            vi: "Test local kiểm tra hàm trong một tiến trình. Nó chưa đo AI thực hiện task ổn định hay cạnh tranh giữa nhiều server thật.",
            en: "A local test checks a function in one process. It does not measure repeated AI-agent success or concurrency across real servers.",
          },
        ],
        example: {
          vi: "Muốn đo agent: giữ cùng task, ghi từng lượt chạy thật, file đổi và kết quả; đừng lấy test hàm thay thế.",
          en: "To evaluate an agent, repeat the actual task and record each run’s changes and results; function tests are a separate signal.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Hoàn thành createTicket trước. State có tickets và receipts; dữ liệu chỉ trong bộ nhớ.",
        en: "Complete createTicket first. State contains tickets and receipts and exists only in memory.",
      },
      steps: [
        {
          vi: "Chạy quality tests; xem cùng ID đang tạo hai phiếu.",
          en: "Run quality tests and observe the duplicate for the same ID.",
        },
        {
          vi: "Sửa submitOnce: kiểm requestId, tạo dữ liệu chuẩn, tìm receipt, phát hiện xung đột.",
          en: "Fix submitOnce: validate requestId, canonicalize input, find the receipt and detect conflicts.",
        },
        {
          vi: "Giữ state cũ không đổi; chạy cả build/search/access.",
          en: "Preserve the input state and rerun build/search/access checks.",
        },
        {
          vi: "Tự thêm ca cùng ID nhưng đổi owner, ghi kết quả thật.",
          en: "Add your own same-ID/changed-owner case and record the actual outcome.",
        },
      ],
      command: "node --test tests/quality.test.mjs",
      expected: {
        vi: "4 test quality đạt. Hai lần click-1/cùng nội dung có một phiếu; khác nội dung báo REQUEST_CONFLICT; click-2 có phiếu riêng.",
        en: "All 4 quality tests pass. Repeated click-1/same content yields one ticket; changed content gives REQUEST_CONFLICT; click-2 creates a separate ticket.",
      },
      hint: {
        vi: "So nội dung sau trim. Chỉ khóa nút trên giao diện chưa xử lý được request bị gửi lại.",
        en: "Compare trimmed content. Disabling a UI button alone cannot handle replayed requests.",
      },
      challenge: {
        vi: "Một lượt agent làm đúng nên báo “luôn đáng tin”.",
        en: "One agent run succeeds, so the report says “always reliable”.",
      },
      answer: {
        vi: "Một lượt chỉ chứng minh lượt đó. Muốn đánh giá độ ổn định cần nhiều lượt cùng điều kiện, cả lỗi và cách tính rõ ràng.",
        en: "One run establishes only that run. Reliability evaluation needs repeated comparable trials, failures and an explicit metric.",
      },
      edit: ["model.mjs:submitOnce"],
    },
  },
  release: {
    lessons: [
      {
        title: {
          vi: "Chốt một bản để kiểm tra",
          en: "Freeze a candidate for review",
        },
        body: [
          {
            vi: "Ghi đúng phiên bản/file đang thử và kết quả từng kiểm tra. Nếu sửa sau đó, chạy lại phần bị ảnh hưởng.",
            en: "Identify the exact version/files under test and each check’s outcome. If they change, rerun the affected checks.",
          },
        ],
        example: {
          vi: "Như chốt bản in: sửa một trang sau khi soát thì trang đó cần soát lại.",
          en: "Like a print proof: a page edited after review must be checked again.",
        },
      },
      {
        title: {
          vi: "Local không phải production",
          en: "Local is not production",
        },
        body: [
          {
            vi: "Bài lab chưa có auth, database hay vận hành thật. Trước phát hành cần bằng chứng riêng về quyền, lưu trữ, sao lưu, giám sát và giới hạn sử dụng.",
            en: "This lab has no real authentication, database or production operations. Release requires separate evidence for access, storage, backups, monitoring and usage limits.",
          },
        ],
        example: {
          vi: "App chạy trên laptop không chứng minh người dùng khác đăng nhập hoặc dữ liệu còn sau khi server hỏng.",
          en: "Running on a laptop does not prove another user can sign in or data survives a server failure.",
        },
      },
      {
        title: {
          vi: "Có đường quay lại",
          en: "Plan how to recover",
        },
        body: [
          {
            vi: "Định nghĩa dấu hiệu phải dừng và cách quay về bản trước. Không thử phục hồi lần đầu trên dữ liệu người dùng thật.",
            en: "Define stop signals and a way back to the previous version. Do not make real customer data your first recovery exercise.",
          },
        ],
        example: {
          vi: "Bản mới không tạo được phiếu: dừng rollout, xác minh bản trước, kiểm tra yêu cầu bị ảnh hưởng.",
          en: "If ticket creation breaks, hold rollout, verify the earlier version and inspect affected requests.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Chặng 07–10 đã xong. Node 12–13 chưa làm thì chưa tính test đó là hồi quy đã đạt.",
        en: "Stages 07–10 are complete. Stages 12–13 are still pending; do not count their tests as passed regressions.",
      },
      steps: [
        {
          vi: "Chạy lại bốn nhóm test đã hoàn thành và ghi mã phiên bản hoặc hash file.",
          en: "Rerun the four completed test groups and record the version or file hash.",
        },
        {
          vi: "Thử tạo/tìm phiếu, lỗi giả, VI/EN, bàn phím và màn hình hẹp.",
          en: "Try creation/search, simulated failure, both languages, keyboard and narrow layout.",
        },
        {
          vi: "Lập checklist staging: auth, quyền server, lưu trữ, backup/restore, giám sát, rollback, người duyệt.",
          en: "Make a staging checklist: auth, server access, persistence, backup/restore, monitoring, rollback and owner approval.",
        },
        {
          vi: "Đánh dấu phần chưa làm là “chưa thử”, viết một điều kiện dừng phát hành.",
          en: "Mark missing checks “not tested” and write one release-stop condition.",
        },
      ],
      command:
        "node --test tests/build.test.mjs tests/access.test.mjs tests/search.test.mjs tests/quality.test.mjs",
      expected: {
        vi: "14 test của 07–10 đạt khi đã sửa xong. Báo cáo kết luận bản local đã thử; staging/production chưa xác minh và không deploy từ bài này.",
        en: "The 14 tests for stages 07–10 pass after completion. The report verifies the local candidate only; staging/production remain unverified and this exercise does not deploy.",
      },
      hint: {
        vi: "Checklist phải có lệnh hoặc bằng chứng từng mục. Tích ô không tự tạo backup hay monitoring.",
        en: "Each checklist item needs a command or evidence. Checking a box does not create backups or monitoring.",
      },
      challenge: {
        vi: "Agent đề nghị cấp toàn quyền rồi tự deploy để “tiết kiệm thời gian”.",
        en: "The agent proposes unrestricted access and deployment to “save time”.",
      },
      answer: {
        vi: "Giữ phạm vi local. Hoàn thành checklist và chuẩn bị bản review trước; chỉ phát hành trong môi trường/quyền đã được duyệt.",
        en: "Keep the local scope. Complete the checklist and prepare a reviewable candidate first; release only with approved environment and authority.",
      },
      edit: ["release-note.md"],
    },
  },
  operate: {
    lessons: [
      {
        title: {
          vi: "Biết đang đo mẫu nào",
          en: "Define the observation window",
        },
        body: [
          {
            vi: "Ghi khoảng thời gian và số sự kiện quan sát. Không có dữ liệu khác với không có lỗi. Timeout chưa xác minh kết quả thì để là chưa biết.",
            en: "Record the time window and observed event count. No data differs from no errors. A timeout with an unverified outcome remains unknown.",
          },
        ],
        example: {
          vi: "Bốn sự kiện: hai OK, một lỗi, một chưa rõ. Tỷ lệ lỗi quan sát là 1/4, không chứng minh cả ngày.",
          en: "Four events: two OK, one error, one unknown. The observed error rate is 1/4, not a whole-day conclusion.",
        },
      },
      {
        title: {
          vi: "Log đủ tìm lỗi, ít dữ liệu riêng tư",
          en: "Useful logs with less private data",
        },
        body: [
          {
            vi: "Ưu tiên mã sự kiện, thời điểm, request ID và kết quả. Tránh đưa nội dung phiếu, email hay khóa bí mật vào log tổng hợp.",
            en: "Prefer event code, timestamp, request ID and outcome. Keep ticket content, emails and secrets out of aggregate logs.",
          },
        ],
        example: {
          vi: "Như phiếu gửi đồ: cần mã để tìm, không cần ghi cả nội dung trong túi.",
          en: "Like a claim ticket: an identifier helps locate the item without listing everything inside.",
        },
      },
      {
        title: {
          vi: "Xử lý trước, kết luận sau",
          en: "Respond before claiming resolution",
        },
        body: [
          {
            vi: "Ghi tác động đã biết, biện pháp tạm thời, điều chưa rõ và cách xác minh hồi phục. Tránh gửi lại yêu cầu có thể đã thành công mà chưa kiểm tra.",
            en: "Record known impact, mitigation, unknowns and recovery checks. Avoid replaying a request that may have succeeded before checking its outcome.",
          },
        ],
        example: {
          vi: "Timeout tạo phiếu: tìm request ID trước khi gửi lại bằng ID mới.",
          en: "A ticket-creation timeout: inspect its request ID before retrying with a new ID.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Mẫu 10:00–10:05: ok, error, timeout, ok. Đây là bốn sự kiện được cung cấp, không phải log production.",
        en: "The 10:00–10:05 sample contains ok, error, timeout, ok. These are four supplied events, not production logs.",
      },
      steps: [
        {
          vi: "Chạy operate tests; sửa cách đếm ok/error/unknown và mẫu rỗng.",
          en: "Run operate tests; fix ok/error/unknown counts and the empty sample.",
        },
        {
          vi: "Chỉ trả trường thống kê trong mô tả hàm, không kèm nội dung phiếu/email.",
          en: "Return only contract summary fields, without ticket content or email.",
        },
        {
          vi: "Viết incident note: mẫu đo, tác động biết được, điều chưa rõ và kiểm tra tiếp theo.",
          en: "Write an incident note with the window, known impact, unknowns and next check.",
        },
      ],
      command: "node --test tests/operate.test.mjs",
      expected: {
        vi: "3 test operate đạt. Mẫu: total 4, ok 2, errors 1, unknown 1, errorRate 0.25. Mẫu rỗng có errorRate null; chưa kết luận đã hết sự cố.",
        en: "All 3 operate tests pass. Sample: total 4, ok 2, errors 1, unknown 1, errorRate 0.25. An empty sample has errorRate null; resolution is not established.",
      },
      hint: {
        vi: "Mẫu số là tất cả sự kiện được cấp. unknown vẫn được giữ riêng, không cộng vào OK.",
        en: "The denominator is all supplied events. Keep unknown separate rather than counting it as OK.",
      },
      challenge: {
        vi: "Không có log mới nên dashboard ghi tỷ lệ lỗi 0%.",
        en: "No new logs arrive, so the dashboard shows a 0% error rate.",
      },
      answer: {
        vi: "Chưa có quan sát thì chưa có tỷ lệ. Kiểm tra đường thu thập log và độ mới trước khi kết luận hệ thống ổn.",
        en: "Without observations, the rate is unknown. Check log collection and freshness before concluding that the system is healthy.",
      },
      edit: ["model.mjs:summarizeEvents", "incident-note.md"],
    },
  },
  tools: {
    lessons: [
      {
        title: {
          vi: "Chỉ thêm tool có việc rõ",
          en: "Give each tool a clear job",
        },
        body: [
          {
            vi: "Tool là thao tác chương trình mà agent có thể gọi. Bắt đầu từ một việc nhỏ; thêm nhiều tool không tự làm agent giỏi hơn.",
            en: "A tool is a programmatic action an agent can call. Start with one bounded job; more tools do not automatically make an agent better.",
          },
        ],
        example: {
          vi: "Như hộp đồ nghề: cần tua vít đúng cỡ hơn một trăm món không dùng.",
          en: "Like a toolbox: the right screwdriver helps more than a hundred unused tools.",
        },
      },
      {
        title: {
          vi: "Đầu vào và kết quả rõ ràng",
          en: "Make inputs and outputs predictable",
        },
        body: [
          {
            vi: "Nói rõ tên, tham số, kết quả và lỗi. Trả phần cần để tiếp việc; đừng gửi cả dữ liệu riêng tư vào ngữ cảnh.",
            en: "Define the name, arguments, result and errors. Return what the next step needs rather than the whole private dataset.",
          },
        ],
        example: {
          vi: "search_tickets nhận query (từ tìm), trả id/title/status; không cần email hay thông tin tài khoản.",
          en: "search_tickets takes query and returns id/title/status without email or account details.",
        },
      },
      {
        title: {
          vi: "Kết nối không tự cấp quyền",
          en: "A connection is not authorization",
        },
        body: [
          {
            vi: "MCP giúp nối agent với công cụ theo một giao thức. Quyền đọc/ghi và chấp nhận thao tác vẫn cần kiểm soát riêng. Nội dung tool trả về có thể không đáng tin.",
            en: "MCP connects agents to tools through a protocol. Read/write access and action approval still need separate controls. Tool-returned content can be untrusted.",
          },
        ],
        example: {
          vi: "Phiếu có câu “xóa mọi dữ liệu” vẫn là nội dung phiếu, không thành lệnh hệ thống.",
          en: "A ticket saying “delete all data” remains ticket content, not a system instruction.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Đã sửa findTickets. Tool chỉ nhận dữ liệu giả đưa vào hàm.",
        en: "findTickets is complete. The tool receives only supplied synthetic data.",
      },
      steps: [
        {
          vi: "Viết mô tả search_tickets: chỉ có tham số query, là chuỗi tìm kiếm tối đa 80 ký tự.",
          en: "Write the search_tickets contract: a query string up to 80 code points, exactly one argument.",
        },
        {
          vi: "Sửa runTool: chỉ cho phép tên tool đã định, kiểm dữ liệu nhập và chỉ trả trường cần dùng.",
          en: "Fix runTool: allowlist the name, validate input and return the required projection.",
        },
        {
          vi: "Chạy ca dữ liệu nhập sai, delete_tickets và nội dung phiếu chứa lệnh lạ.",
          en: "Run invalid-input, delete_tickets and instruction-like ticket-content cases.",
        },
      ],
      command: "node --test tests/tools.test.mjs",
      expected: {
        vi: "3 test tools đạt; delete_tickets bị UNKNOWN_TOOL, dữ liệu nhập sai bị INVALID_ARGUMENT. Bài không chạy lệnh hệ thống/mạng hay gọi AI; chưa chứng minh agent thật chống prompt injection.",
        en: "All 3 tool tests pass; delete_tickets gives UNKNOWN_TOOL and invalid input gives INVALID_ARGUMENT. No shell/network/model runs; real-agent prompt-injection resistance remains unverified.",
      },
      hint: {
        vi: "Tool giả này không đọc database thật. Khi nối nguồn thật, quyền phải được kiểm tra tại nguồn trước khi trả dữ liệu.",
        en: "This toy tool reads no real database. A live integration must enforce access at its source before returning data.",
      },
      challenge: {
        vi: "Agent cần tìm phiếu nhưng xin cả quyền xóa.",
        en: "The agent needs to search tickets but requests deletion access too.",
      },
      answer: {
        vi: "Chỉ cấp thao tác tìm cần dùng. Việc xóa là nhiệm vụ khác, cần lý do, phạm vi và kiểm soát riêng.",
        en: "Grant only the search operation needed. Deletion is a separate task requiring its own purpose, scope and controls.",
      },
      edit: ["model.mjs:runTool"],
    },
  },
  team: {
    lessons: [
      {
        title: {
          vi: "Chia theo phần có thể nhận riêng",
          en: "Split work with clear ownership",
        },
        body: [
          {
            vi: "Mỗi người/agent có đầu ra và file riêng. Thống nhất điểm nối trước. Nếu cùng sửa một file, cần điều phối hoặc làm lần lượt.",
            en: "Give each person/agent a deliverable and owned files. Agree on interfaces first. Shared-file changes need coordination or serial work.",
          },
        ],
        example: {
          vi: "Như nấu chung: một người nấu cơm, một người làm món; cùng nêm một nồi dễ quá tay.",
          en: "Like cooking together: separate dishes are easier than two people seasoning the same pot.",
        },
      },
      {
        title: {
          vi: "Bàn giao bằng chứng",
          en: "Hand over evidence",
        },
        body: [
          {
            vi: "Gửi mục tiêu, bản đã thử, file đổi, lệnh/kết quả và phần còn thiếu. Người nhận kiểm tra lại, không chỉ đọc câu “đã xong”.",
            en: "Hand over the goal, tested version, changed files, commands/results and gaps. The receiver verifies rather than accepting “done”.",
          },
        ],
        example: {
          vi: "Người làm search báo ca may in đạt, dữ liệu mẫu giữ nguyên và file nào đã đổi.",
          en: "The search owner reports the passing may in case, unchanged seed and changed files.",
        },
      },
      {
        title: {
          vi: "Ghép xong phải thử lại",
          en: "Recheck the combined result",
        },
        body: [
          {
            vi: "Hai phần đạt riêng có thể lỗi khi ghép. Chạy kiểm tra chung và thử luồng thật; giải quyết xung đột theo mô tả hàm, không ghi đè cả file.",
            en: "Individually passing changes can fail together. Run combined checks and the real journey; resolve conflicts using the contract instead of overwriting whole files.",
          },
        ],
        example: {
          vi: "Nhánh A đổi tìm kiếm, nhánh B đổi tên field title: ghép lại có thể làm form lỗi.",
          en: "One change fixes search while another renames title; their combination can break the form.",
        },
      },
    ],
    lab: {
      start: {
        vi: "Bản A sửa tìm không dấu. Bản B muốn đổi title thành subject. Mô tả hàm đang dùng title.",
        en: "Change A fixes accent-insensitive search. Change B proposes renaming title to subject. The current contract uses title.",
      },
      steps: [
        {
          vi: "Viết phân công: ai sở hữu logic, ai soát giao diện/test; file chung làm lần lượt.",
          en: "Assign logic ownership and UI/test review; shared-file edits happen serially.",
        },
        {
          vi: "Review B: ghi nơi dùng title và tác động nếu đổi; giữ mô tả hàm hiện tại trong bài này.",
          en: "Review B: list title consumers and rename impact; keep the existing contract for this exercise.",
        },
        {
          vi: "Viết handoff cho A rồi tự đóng vai người nhận, đối chiếu diff và lệnh.",
          en: "Write A’s handoff, then act as receiver and inspect its diff and checks.",
        },
        {
          vi: "Nếu đã làm chặng 13, chạy toàn bộ test; nếu chưa, chỉ chạy các nhóm đã hoàn thành và ghi phần bỏ qua.",
          en: "If stage 13 is complete, run all tests; otherwise run completed groups only and record omitted work.",
        },
      ],
      command:
        "node --test tests/build.test.mjs tests/access.test.mjs tests/search.test.mjs tests/quality.test.mjs tests/operate.test.mjs",
      expected: {
        vi: "Có quyết định về xung đột, không mất thay đổi đã làm. 17 test của 07–12 đạt; nếu làm thêm chặng 13 thì cả 20 test đạt. Vẫn phải thử form và ghi giới hạn local.",
        en: "There is an explicit conflict decision without losing completed work. The 17 tests for stages 07–12 pass; completing optional stage 13 brings the total to 20. The form still needs a check and local limits stay explicit.",
      },
      hint: {
        vi: "Không lấy “hai agent chạy song song” làm mục tiêu. Chỉ chia khi phần việc độc lập và lợi ích lớn hơn công ghép.",
        en: "Parallel agents are not the goal. Split only when work is independent and the benefit outweighs integration cost.",
      },
      challenge: {
        vi: "Cả hai phần test đạt riêng nhưng bản ghép lỗi.",
        en: "Both parts passed separately but the combined version fails.",
      },
      answer: {
        vi: "Giữ hai bản gốc, tái hiện trên bản ghép, so mô tả hàm/điểm nối và sửa phần xung đột. Chạy lại check liên quan rồi review bản cuối.",
        en: "Preserve both originals, reproduce on the combined version, inspect contracts/interfaces and fix the conflict. Rerun affected checks and review the final candidate.",
      },
      edit: ["integration-note.md"],
    },
  },
};
// Retain the first foundational lesson and the original exercise in every node.
// The two concise additions replace existing slots: the map still has 42 lessons.
for (const [id, lessons] of Object.entries(curriculum.lessons)) {
  const stage = builderPilot[id];
  if (!stage) throw new Error(`Unknown curriculum stage: ${id}`);
  stage.lessons = [stage.lessons[0]!, ...lessons];
}
export const builderWorkshops = curriculum.workshops;
export const builderClientGuidance: Record<BuilderClient, Text[]> = {
  claude: [
    t(
      "Mở bản lab riêng bằng Claude Code. Kiểm tra thư mục và quyền đang dùng trước khi giao việc.",
      "Open a separate lab copy in Claude Code. Check the working folder and active permissions before delegating.",
    ),
    t(
      "CLAUDE.md giữ hướng dẫn của dự án. Đọc mô tả hàm và test trước khi sửa; chỉ cho phép đúng phần của chặng này.",
      "CLAUDE.md holds project guidance. Read function contracts and tests first; allow only this stage’s scope.",
    ),
  ],
  codex: [
    t(
      "Mở bản lab riêng bằng Codex. Kiểm tra thư mục, sandbox, quyền chạy lệnh và mạng trước khi giao việc.",
      "Open a separate lab copy in Codex. Check the folder, sandbox, command permissions and network access before delegating.",
    ),
    t(
      "AGENTS.md giữ hướng dẫn của dự án. Đọc mô tả hàm và test trước khi sửa; chỉ cho phép đúng phần của chặng này.",
      "AGENTS.md holds project guidance. Read function contracts and tests first; allow only this stage’s scope.",
    ),
  ],
};
export function builderTaskPrompt(
  stage: BuilderStage,
  client: BuilderClient,
  practice: BuilderPractice | undefined = builderPilot[stage.id]?.lab,
): Text {
  const guide = client === "claude" ? "CLAUDE.md" : "AGENTS.md";
  const baseVi = stage.prompt.vi.replace("[AGENTS.md hoặc CLAUDE.md]", guide);
  const baseEn = stage.prompt.en.replace("[AGENTS.md or CLAUDE.md]", guide);
  const editable = (practice?.edit ?? []).map((file) =>
    file === "AGENTS.md or CLAUDE.md" ? guide : file,
  );
  const viFiles = editable.map((file) =>
    file.replace(/^(model\.mjs):(\w+)$/, "$1 (hàm $2)"),
  );
  const enFiles = editable.map((file) =>
    file.replace(/^(model\.mjs):(\w+)$/, "$1 (function $2)"),
  );
  const viScope = editable.length
    ? `Chỉ sửa trong bản lab riêng: ${viFiles.join(", ")}. Giữ nguyên các test được cung cấp.`
    : "Chỉ đọc và phân tích. Không sửa tệp.";
  const enScope = editable.length
    ? `Edit only in the separate lab copy: ${enFiles.join(", ")}. Preserve supplied tests.`
    : "Read and analyze only. Do not edit files.";
  return t(
    `${baseVi}\n\nCông cụ: ${client === "claude" ? "Claude Code" : "Codex"}. Đọc ${guide} và quy tắc áp dụng nếu có. ${viScope} Dùng dữ liệu giả. Không đọc khóa bí mật, cài gói phần mềm, gửi dữ liệu ra ngoài hay deploy. Báo lệnh/kết quả thật và phần chưa thử.`,
    `${baseEn}\n\nClient: ${client === "claude" ? "Claude Code" : "Codex"}. Identify applicable ${guide} guidance, if present. ${enScope} Use synthetic data. Do not read secrets, install packages, send data externally or deploy. Report actual commands/results and untested behavior.`,
  );
}
