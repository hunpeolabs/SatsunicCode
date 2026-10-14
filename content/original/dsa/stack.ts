import { algorithmProblem as p, text as t } from "./schema";

// Independently authored unpublished drafts. Catalog metadata supplies identity only.
export const stack = [
  p(
    "valid-parentheses",
    "Kiểm tra cặp ngoặc",
    t(
      "Input {text} contains only (), [] and {}. Return whether every closing bracket matches the most recent unmatched opening bracket and all brackets are matched. The empty string is valid.",
      "Đầu vào {text} chỉ chứa (), [] và {}. Trả về liệu mỗi ngoặc đóng có khớp với ngoặc mở gần nhất chưa ghép và mọi ngoặc đều được ghép hay không. Chuỗi rỗng hợp lệ.",
    ),
    t(
      "text has 0..1000 characters from ()[]{}; no extra input fields.",
      "text có 0..1000 ký tự thuộc ()[]{}; không có trường đầu vào khác.",
    ),
    [
      { input: { text: "{[()]}()" }, output: true },
      { input: { text: "([)]" }, output: false },
      { input: { text: "" }, output: true },
    ],
    t(
      "Count alone cannot detect crossed bracket pairs.",
      "Chỉ đếm số ngoặc không phát hiện được cặp ngoặc bắt chéo.",
    ),
    t(
      "Push opening brackets. A closing bracket must match the top before it is removed; finish with an empty stack. O(n) time and O(n) space.",
      "Đưa ngoặc mở vào ngăn xếp. Ngoặc đóng phải khớp với đỉnh trước khi lấy đỉnh ra; cuối cùng ngăn xếp phải rỗng. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "baseball-game",
    "Tính tổng bảng điểm",
    t(
      "Input {rounds} is a list of score instructions. An integer string appends that score; D appends twice the latest active score; + appends the sum of the latest two active scores; C removes the latest active score. Return the sum of scores still active after all instructions. C, D and + always have enough earlier active scores.",
      "Đầu vào {rounds} là danh sách lệnh ghi điểm. Chuỗi số nguyên thêm điểm đó; D thêm gấp đôi điểm còn hiệu lực gần nhất; + thêm tổng hai điểm còn hiệu lực gần nhất; C xóa điểm còn hiệu lực gần nhất. Trả tổng các điểm còn hiệu lực sau mọi lệnh. C, D và + luôn có đủ điểm trước đó để xử lý.",
    ),
    t(
      "0..1000 instructions. Integer tokens use canonical decimal notation, range [-1000,1000]. Every derived score has absolute value <=1000000. No extra fields.",
      "Có 0..1000 lệnh. Chuỗi số nguyên viết ở dạng thập phân chuẩn, trong [-1000,1000]. Trị tuyệt đối của từng điểm tính ra không vượt 1000000. Không có trường khác.",
    ),
    [
      { input: { rounds: ["8", "-3", "+", "C", "D"] }, output: -1 },
      { input: { rounds: ["4", "C"] }, output: 0 },
      { input: { rounds: [] }, output: 0 },
    ],
    t(
      "Cancel only the latest score that is still active.",
      "Chỉ hủy điểm còn hiệu lực gần nhất.",
    ),
    t(
      "Keep active scores in a stack and update a running total when appending or canceling. O(n) time and O(n) space.",
      "Giữ điểm còn hiệu lực trong ngăn xếp, cập nhật tổng khi thêm hoặc hủy. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "implement-stack-using-queues",
    "Dùng hàng đợi mô phỏng ngăn xếp",
    t(
      "Input {operations} describes an initially empty integer stack. Use queue operations to implement it: enqueue at the back, dequeue or peek at the front, and read queue size. {op:'push',value} returns null; {op:'pop'} removes and returns the latest value, or null if empty; {op:'top'} returns the latest value without removing it, or null; {op:'empty'} returns a boolean. Return one result per operation in input order.",
      "Đầu vào {operations} mô tả ngăn xếp số nguyên ban đầu rỗng. Dùng thao tác hàng đợi để cài đặt: thêm cuối, lấy hoặc xem đầu, và đọc kích thước hàng đợi. {op:'push',value} trả null; {op:'pop'} lấy và trả giá trị thêm gần nhất, hoặc null nếu rỗng; {op:'top'} xem giá trị gần nhất mà không xóa, hoặc null; {op:'empty'} trả giá trị boolean. Trả một kết quả cho mỗi lệnh theo thứ tự đầu vào.",
    ),
    t(
      "0..1000 operations; push values are integers in [-1000000,1000000]. Objects contain only the stated keys.",
      "Có 0..1000 lệnh; giá trị push là số nguyên trong [-1000000,1000000]. Đối tượng chỉ có các khóa đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "push", value: 6 },
            { op: "push", value: 2 },
            { op: "pop" },
            { op: "top" },
          ],
        },
        output: [null, null, 2, 6],
      },
      {
        input: { operations: [{ op: "pop" }, { op: "empty" }] },
        output: [null, true],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "After each push, rotate the earlier queue entries behind the new value.",
      "Sau mỗi push, chuyển các phần tử cũ của hàng đợi ra sau giá trị mới.",
    ),
    t(
      "Enqueue the new value, then dequeue and enqueue each earlier value once. The front is always the stack top. Push is O(n); other operations are O(1) with a queue, with O(n) space.",
      "Thêm giá trị mới vào cuối, rồi lần lượt lấy và thêm lại từng giá trị cũ. Đầu hàng đợi luôn là đỉnh ngăn xếp. Push tốn O(n); các lệnh khác O(1) khi dùng hàng đợi, bộ nhớ O(n).",
    ),
  ),
  p(
    "min-stack",
    "Ngăn xếp truy vấn giá trị nhỏ nhất",
    t(
      "Input {operations} starts with an empty stack. {op:'push',value} appends a value and returns null. {op:'pop'} removes and returns the top, {op:'top'} reads it, and {op:'min'} reads the smallest stored value. These three operations return null on an empty stack and leave it empty. Return one result per operation, preserving order. Aim for O(1) time per operation.",
      "Đầu vào {operations} bắt đầu với ngăn xếp rỗng. {op:'push',value} thêm giá trị và trả null. {op:'pop'} lấy và trả đỉnh, {op:'top'} xem đỉnh, {op:'min'} xem giá trị nhỏ nhất đang lưu. Ba lệnh này trả null khi ngăn xếp rỗng và giữ nguyên trạng thái rỗng. Trả một kết quả cho mỗi lệnh theo thứ tự. Mục tiêu là O(1) cho mỗi lệnh.",
    ),
    t(
      "0..1000 operations; integer push values in [-1000000,1000000]. Only the stated object keys are allowed.",
      "Có 0..1000 lệnh; giá trị push nguyên trong [-1000000,1000000]. Chỉ cho phép các khóa đối tượng đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "push", value: 7 },
            { op: "push", value: 3 },
            { op: "pop" },
            { op: "min" },
          ],
        },
        output: [null, null, 3, 7],
      },
      {
        input: { operations: [{ op: "min" }, { op: "top" }] },
        output: [null, null],
      },
      {
        input: {
          operations: [
            { op: "push", value: -2 },
            { op: "push", value: -2 },
            { op: "pop" },
            { op: "min" },
          ],
        },
        output: [null, null, -2, -2],
      },
    ],
    t(
      "Store the minimum so far alongside every pushed value.",
      "Lưu giá trị nhỏ nhất đến thời điểm đó cùng mỗi giá trị được thêm.",
    ),
    t(
      "Each stack entry holds its value and the minimum through that entry. Popping restores the previous minimum automatically. O(1) per operation and O(n) space.",
      "Mỗi phần tử giữ giá trị và giá trị nhỏ nhất đến phần tử đó. Lấy đỉnh ra sẽ tự khôi phục giá trị nhỏ nhất trước đó. Mỗi lệnh O(1), bộ nhớ O(n).",
    ),
  ),
  p(
    "evaluate-reverse-polish-notation",
    "Tính biểu thức hậu tố",
    t(
      "Input {tokens} is one valid postfix integer expression. A number pushes its value. Each operator +, -, * or / consumes the last two values: the earlier is the left operand. Division truncates toward zero. Return the one remaining integer. No division by zero occurs.",
      "Đầu vào {tokens} là một biểu thức hậu tố số nguyên hợp lệ. Số được đưa vào ngăn xếp. Mỗi toán tử +, -, * hoặc / dùng hai giá trị cuối: giá trị trước là toán hạng trái. Phép chia cắt phần lẻ về phía 0. Trả số nguyên duy nhất còn lại. Không có phép chia cho 0.",
    ),
    t(
      "1..199 tokens; numeric tokens are canonical decimal integers in [-1000,1000]. Every intermediate result has absolute value <=1000000000. Operators always have two operands; the expression finishes with exactly one value. No extra fields.",
      "Có 1..199 token; token số là số nguyên thập phân chuẩn trong [-1000,1000]. Trị tuyệt đối của mọi kết quả trung gian không vượt 1000000000. Toán tử luôn có hai toán hạng; biểu thức kết thúc với đúng một giá trị. Không có trường khác.",
    ),
    [
      { input: { tokens: ["-7", "2", "/"] }, output: -3 },
      { input: { tokens: ["9", "4", "-", "3", "*"] }, output: 15 },
      { input: { tokens: ["0"] }, output: 0 },
    ],
    t(
      "For subtraction and division, preserve the order of the two popped values.",
      "Với trừ và chia, giữ đúng thứ tự hai giá trị được lấy ra.",
    ),
    t(
      "Scan tokens with a value stack. Pop right then left, evaluate, and push the result. O(n) time and O(n) space.",
      "Duyệt token bằng ngăn xếp giá trị. Lấy toán hạng phải rồi trái, tính và thêm kết quả. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "removing-stars-from-a-string",
    "Xóa chữ bên trái dấu sao",
    t(
      "Input {text} contains lowercase letters and *. Read left to right: a letter is appended; a star removes the latest retained letter. Every star has a letter available to remove. Return the retained letters in their original order.",
      "Đầu vào {text} chứa chữ thường và *. Đọc từ trái sang phải: thêm chữ; dấu sao xóa chữ còn giữ gần nhất bên trái. Mỗi dấu sao luôn có chữ để xóa. Trả các chữ còn lại theo thứ tự ban đầu.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters or stars. In every prefix, stars do not outnumber letters. No extra fields.",
      "text có 0..1000 chữ ASCII thường hoặc dấu sao. Trong mọi tiền tố, số dấu sao không vượt số chữ. Không có trường khác.",
    ),
    [
      { input: { text: "ab*c**de" }, output: "de" },
      { input: { text: "xy**" }, output: "" },
      { input: { text: "" }, output: "" },
    ],
    t(
      "The letter removed is the latest one that survived earlier stars.",
      "Chữ bị xóa là chữ gần nhất còn tồn tại sau các dấu sao trước.",
    ),
    t(
      "Append letters to a stack and pop once per star, then join the stack. O(n) time and O(n) space.",
      "Thêm chữ vào ngăn xếp, lấy một chữ ra cho mỗi dấu sao, rồi nối ngăn xếp. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "validate-stack-sequences",
    "Kiểm tra thứ tự lấy khỏi ngăn xếp",
    t(
      "Input {pushed,popped} lists distinct values to push in a fixed order and a proposed pop order. You may pop between pushes. Return whether an initially empty stack can produce exactly popped and finish empty. Empty lists are valid; a different value set is impossible.",
      "Đầu vào {pushed,popped} cho các giá trị khác nhau sẽ thêm theo thứ tự cố định và thứ tự lấy ra đề xuất. Có thể lấy ra xen giữa các lần thêm. Trả về liệu ngăn xếp ban đầu rỗng có tạo đúng popped rồi kết thúc rỗng hay không. Hai danh sách rỗng hợp lệ; khác tập giá trị thì không thể.",
    ),
    t(
      "Both arrays have equal length 0..1000; each has distinct integers in [-1000000,1000000]. No extra fields.",
      "Hai mảng cùng độ dài 0..1000; mỗi mảng chứa số nguyên khác nhau trong [-1000000,1000000]. Không có trường khác.",
    ),
    [
      { input: { pushed: [4, 8, 2], popped: [8, 2, 4] }, output: true },
      { input: { pushed: [4, 8, 2], popped: [2, 4, 8] }, output: false },
      { input: { pushed: [], popped: [] }, output: true },
    ],
    t(
      "Pop immediately whenever the top equals the next requested value.",
      "Lấy ra ngay khi đỉnh bằng giá trị tiếp theo cần lấy.",
    ),
    t(
      "Push each input value and greedily consume matching pop values. Success requires consuming the entire proposed sequence. O(n) time and O(n) space.",
      "Thêm từng giá trị rồi lần lượt lấy ra khi khớp. Thành công khi dùng hết thứ tự lấy ra đề xuất. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "generate-parentheses",
    "Liệt kê cách ghép ngoặc tròn",
    t(
      "Input {pairs}. Return all distinct strings containing exactly pairs opening and pairs closing parentheses, with no prefix having more closing than opening parentheses. Sort the strings lexicographically, with '(' before ')'. For pairs=0, return [''].",
      "Đầu vào {pairs}. Trả mọi chuỗi khác nhau có đúng pairs ngoặc mở và pairs ngoặc đóng, không tiền tố nào có nhiều ngoặc đóng hơn ngoặc mở. Sắp chuỗi theo thứ tự từ điển, '(' trước ')'. Khi pairs=0, trả [''].",
    ),
    t(
      "pairs is an integer in [0,6]. No extra fields.",
      "pairs là số nguyên trong [0,6]. Không có trường khác.",
    ),
    [
      { input: { pairs: 2 }, output: ["(())", "()()"] },
      { input: { pairs: 1 }, output: ["()"] },
      { input: { pairs: 0 }, output: [""] },
    ],
    t(
      "Add an opening bracket while any remain; add a closing bracket only when an unmatched opening exists.",
      "Thêm ngoặc mở khi còn lượt; chỉ thêm ngoặc đóng khi còn ngoặc mở chưa ghép.",
    ),
    t(
      "Backtrack with counts of opened and closed brackets, exploring '(' first. Emit only complete strings. For C valid strings of length 2n, time is O(n*C) and auxiliary recursion space O(n), excluding output.",
      "Quay lui theo số ngoặc mở và đóng, xét '(' trước. Chỉ ghi chuỗi hoàn chỉnh. Với C chuỗi hợp lệ dài 2n, thời gian O(n*C), bộ nhớ đệ quy O(n), chưa tính đầu ra.",
    ),
  ),
  p(
    "asteroid-collision",
    "Các vật thể va chạm trên một đường",
    t(
      "Input {bodies} lists nonzero signed masses from left to right. All move at the same speed: positive moves right, negative moves left. When a right-moving body meets a left-moving body, the smaller absolute mass disappears; equal masses both disappear. Resolve all collisions and return survivors from left to right. Bodies moving apart never collide.",
      "Đầu vào {bodies} cho khối lượng có dấu, khác 0, theo thứ tự trái sang phải. Mọi vật cùng tốc độ: số dương đi phải, số âm đi trái. Khi vật đi phải gặp vật đi trái, vật nhẹ hơn theo trị tuyệt đối biến mất; bằng nhau thì cả hai biến mất. Xử lý hết va chạm, trả các vật còn lại từ trái sang phải. Hai vật đi xa nhau không va chạm.",
    ),
    t(
      "0..1000 integers; each mass has absolute value in [1,1000000]. No extra fields.",
      "Có 0..1000 số nguyên; trị tuyệt đối mỗi khối lượng trong [1,1000000]. Không có trường khác.",
    ),
    [
      { input: { bodies: [6, 2, -4, -9] }, output: [-9] },
      { input: { bodies: [-3, 5] }, output: [-3, 5] },
      { input: { bodies: [7, -7] }, output: [] },
    ],
    t(
      "Only a positive survivor at the top and a new negative body can meet.",
      "Chỉ vật dương ở đỉnh và vật âm mới đến mới có thể gặp nhau.",
    ),
    t(
      "Keep survivors in a stack. Resolve a new negative body against positive tops until it disappears or can be appended. Every body enters and leaves at most once: O(n) time and O(n) space.",
      "Giữ vật còn lại trong ngăn xếp. Cho vật âm mới va chạm với các đỉnh dương đến khi nó biến mất hoặc được thêm vào. Mỗi vật vào và ra tối đa một lần: thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "daily-temperatures",
    "Chờ ngày ấm hơn",
    t(
      "Input {temperatures} lists integer daily temperatures. For each day, return the number of days until the first later day with a strictly higher temperature. Return 0 when no such day exists. Output positions match input days; equal temperature is not warmer.",
      "Đầu vào {temperatures} liệt kê nhiệt độ nguyên theo ngày. Với mỗi ngày, trả số ngày chờ đến ngày muộn hơn đầu tiên có nhiệt độ cao hơn hẳn. Trả 0 nếu không có. Vị trí đầu ra khớp ngày đầu vào; nhiệt độ bằng nhau không tính là ấm hơn.",
    ),
    t(
      "0..1000 integer temperatures in [-100,100]. No extra fields.",
      "Có 0..1000 nhiệt độ nguyên trong [-100,100]. Không có trường khác.",
    ),
    [
      {
        input: { temperatures: [14, 14, 16, 13, 17] },
        output: [2, 1, 2, 1, 0],
      },
      { input: { temperatures: [8, 5, 1] }, output: [0, 0, 0] },
      { input: { temperatures: [] }, output: [] },
    ],
    t(
      "Keep indices of days still waiting for a warmer day.",
      "Giữ chỉ số các ngày vẫn đang chờ ngày ấm hơn.",
    ),
    t(
      "Maintain a decreasing-temperature index stack. A warmer day resolves consecutive smaller tops with the index difference. O(n) time and O(n) space.",
      "Giữ ngăn xếp chỉ số có nhiệt độ giảm dần. Ngày ấm hơn xử lý các đỉnh nhỏ hơn liên tiếp bằng hiệu chỉ số. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "online-stock-span",
    "Độ dài chuỗi giá không cao hơn hôm nay",
    t(
      "Input {prices} arrives in day order. For each day, return the length of the longest consecutive segment ending that day in which every price is <= today's price. The current day counts; equal earlier prices count too. Return spans in day order.",
      "Đầu vào {prices} đến theo thứ tự ngày. Với mỗi ngày, trả độ dài đoạn liên tiếp dài nhất kết thúc hôm đó mà mọi giá đều <= giá hôm nay. Tính cả hôm nay và các giá bằng nhau trước đó. Trả độ dài theo thứ tự ngày.",
    ),
    t(
      "0..1000 integer prices in [1,1000000]. No extra fields.",
      "Có 0..1000 giá nguyên trong [1,1000000]. Không có trường khác.",
    ),
    [
      { input: { prices: [9, 6, 6, 8, 10] }, output: [1, 1, 2, 3, 5] },
      { input: { prices: [4, 3, 2] }, output: [1, 1, 1] },
      { input: { prices: [] }, output: [] },
    ],
    t(
      "Store a price with the span it already represents.",
      "Lưu mỗi giá cùng độ dài đoạn mà nó đã đại diện.",
    ),
    t(
      "Maintain decreasing pairs (price,span). Merge pairs with price <= the new price into its span. Amortized O(1) per day, O(n) total time and space.",
      "Giữ các cặp (giá,độ dài) giảm dần. Gộp những cặp có giá <= giá mới vào độ dài mới. Mỗi cặp được thêm và lấy ra tối đa một lần: tổng thời gian O(n), tương đương chi phí khấu hao O(1) mỗi ngày; bộ nhớ O(n).",
    ),
  ),
  p(
    "car-fleet",
    "Đếm nhóm xe tới đích",
    t(
      "Input {target,cars}, where each car is {position,speed}, describes cars moving toward target on one lane. A faster rear car cannot pass; once it catches a car or group, they continue at that group's speed. Cars meeting exactly at target belong to one fleet. Return the number of fleets reaching target. All starting positions are distinct; input order is arbitrary.",
      "Đầu vào {target,cars}, mỗi xe là {position,speed}, mô tả xe đi tới target trên một làn. Xe nhanh phía sau không được vượt; khi bắt kịp xe hoặc nhóm, nó đi tiếp cùng tốc độ nhóm đó. Xe gặp nhau đúng tại đích thuộc cùng một nhóm. Trả số nhóm tới đích. Vị trí ban đầu khác nhau; thứ tự đầu vào tùy ý.",
    ),
    t(
      "Integer target in [1,1000000]; 0..1000 cars; integer position in [0,target-1], integer speed in [1,1000000]. No extra fields on either object level.",
      "target nguyên trong [1,1000000]; có 0..1000 xe; position nguyên trong [0,target-1], speed nguyên trong [1,1000000]. Không có trường khác ở cả hai cấp đối tượng.",
    ),
    [
      {
        input: {
          target: 12,
          cars: [
            { position: 0, speed: 3 },
            { position: 8, speed: 1 },
          ],
        },
        output: 1,
      },
      {
        input: {
          target: 20,
          cars: [
            { position: 15, speed: 5 },
            { position: 5, speed: 2 },
          ],
        },
        output: 2,
      },
      { input: { target: 8, cars: [] }, output: 0 },
    ],
    t(
      "Compare arrival times from the car closest to the target backward. Cross-multiply integer distances and speeds to compare exactly.",
      "So thời gian tới đích từ xe gần đích nhất về sau. Nhân chéo khoảng cách và tốc độ nguyên để so chính xác.",
    ),
    t(
      "Sort a copy by decreasing position. A car starts a new fleet only if its free arrival time is strictly greater than the last fleet's time; otherwise it joins that fleet. Use exact fraction comparisons. O(n log n) time and O(n) copy space.",
      "Sắp bản sao theo vị trí giảm dần. Xe tạo nhóm mới chỉ khi thời gian tự đi tới đích lớn hơn hẳn thời gian nhóm cuối; nếu không thì nhập nhóm đó. So phân số chính xác. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "simplify-path",
    "Rút gọn đường dẫn tuyệt đối",
    t(
      "Input {path} is an absolute Unix-style path. Consecutive slashes separate no component; '.' stays in the same directory; '..' removes the previous directory if one exists and otherwise stays at root. Every other component, including '...' or '.cache', is an ordinary name. Return the canonical absolute path with one slash between names and no trailing slash except for '/'. Do not resolve symbolic links.",
      "Đầu vào {path} là đường dẫn tuyệt đối kiểu Unix. Nhiều dấu / liền nhau không tạo thư mục; '.' giữ nguyên thư mục; '..' bỏ thư mục trước nếu có, nếu không thì giữ ở gốc. Mọi thành phần khác, kể cả '...' hoặc '.cache', là tên thông thường. Trả đường dẫn tuyệt đối chuẩn, một dấu / giữa các tên và không có / cuối trừ '/'. Không xử lý liên kết tượng trưng.",
    ),
    t(
      "path has 1..1000 ASCII characters from lowercase letters, digits, '.', '_', '-', '/'; starts with '/'. No extra fields.",
      "path có 1..1000 ký tự ASCII thuộc chữ thường, chữ số, '.', '_', '-', '/'; bắt đầu bằng '/'. Không có trường khác.",
    ),
    [
      { input: { path: "/work//notes/../.cache/" }, output: "/work/.cache" },
      { input: { path: "/../../" }, output: "/" },
      { input: { path: "/a/..././b" }, output: "/a/.../b" },
    ],
    t(
      "Only the complete components '.' and '..' have special meaning.",
      "Chỉ thành phần đầy đủ '.' và '..' có nghĩa đặc biệt.",
    ),
    t(
      "Split on slashes, skip empty components and '.', pop for '..', and push ordinary names. Join retained names after a leading slash. O(n) time and O(n) space.",
      "Tách theo /, bỏ thành phần rỗng và '.', lấy đỉnh ra với '..', thêm tên thông thường. Nối các tên còn lại sau dấu / đầu. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "decode-string",
    "Giải mã nhóm lặp lồng nhau",
    t(
      "Input {encoded} uses lowercase letters and repetition groups count[sequence]. A count is a decimal integer from 1 to 20 without leading zeros; the bracketed sequence is nonempty and may contain nested groups. Decode by repeating each group's decoded sequence count times and concatenating all pieces. The whole input may be empty; return the decoded string. Bare digits and unmatched brackets are invalid inputs.",
      "Đầu vào {encoded} dùng chữ thường và nhóm lặp count[sequence]. count là số thập phân từ 1 đến 20, không có số 0 đầu; phần trong ngoặc không rỗng và có thể lồng nhóm. Giải mã bằng cách lặp nội dung đã giải mã của mỗi nhóm count lần rồi nối các phần. Toàn bộ đầu vào có thể rỗng; trả chuỗi đã giải mã. Chữ số đứng riêng và ngoặc không khớp là đầu vào không hợp lệ.",
    ),
    t(
      "encoded length 0..1000; lowercase ASCII letters, digits and brackets only; nesting depth <=10; decoded length <=1000. No extra fields.",
      "encoded dài 0..1000; chỉ chữ ASCII thường, chữ số và ngoặc vuông; độ sâu lồng <=10; chuỗi giải mã dài <=1000. Không có trường khác.",
    ),
    [
      { input: { encoded: "2[ab3[c]]d" }, output: "abcccabcccd" },
      { input: { encoded: "12[q]" }, output: "qqqqqqqqqqqq" },
      { input: { encoded: "" }, output: "" },
    ],
    t(
      "Save the current prefix and full multi-digit count when entering a group.",
      "Lưu phần chuỗi đang có và toàn bộ số lặp nhiều chữ số khi vào nhóm.",
    ),
    t(
      "Use frames containing the earlier prefix and repeat count. On ']', repeat the current group and append it to the saved prefix. With input length n, decoded length L and depth d, time is O(n+d*L), space O(n+d*L).",
      "Dùng khung lưu tiền tố trước đó và số lần lặp. Khi gặp ']', lặp nhóm hiện tại rồi nối vào tiền tố đã lưu. Với đầu vào dài n, đầu ra dài L, độ sâu d, thời gian O(n+d*L), bộ nhớ O(n+d*L).",
    ),
  ),
  p(
    "remove-k-digits",
    "Xóa k chữ số để số nhỏ nhất",
    t(
      "Input {digits,k}. Delete exactly k digits while retaining the relative order of the rest to obtain the smallest nonnegative integer value. Return its decimal string after stripping leading zeros; return '0' if all retained digits are zero or no digit remains. The input may already have leading zeros.",
      "Đầu vào {digits,k}. Xóa đúng k chữ số, giữ thứ tự tương đối của phần còn lại để được giá trị số nguyên không âm nhỏ nhất. Trả chuỗi thập phân sau khi bỏ số 0 đầu; trả '0' nếu phần còn lại toàn 0 hoặc không còn chữ số. Đầu vào có thể có sẵn số 0 đầu.",
    ),
    t(
      "digits has 1..1000 ASCII decimal digits; integer k in [0,digits.length]. No extra fields.",
      "digits có 1..1000 chữ số thập phân ASCII; k nguyên trong [0,digits.length]. Không có trường khác.",
    ),
    [
      { input: { digits: "53021", k: 2 }, output: "21" },
      { input: { digits: "00140", k: 2 }, output: "0" },
      { input: { digits: "8", k: 1 }, output: "0" },
    ],
    t(
      "A smaller incoming digit can replace a larger earlier digit while deletions remain.",
      "Khi còn lượt xóa, chữ số mới nhỏ hơn có thể thay chữ số lớn hơn đứng trước.",
    ),
    t(
      "Keep a nondecreasing digit stack, popping larger tops while possible. Remove any unused deletion quota from the end, then normalize zeros. O(n) time and O(n) space.",
      "Giữ ngăn xếp chữ số không giảm, lấy các đỉnh lớn hơn ra khi còn lượt. Nếu còn lượt xóa, xóa từ cuối rồi chuẩn hóa số 0. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "remove-all-adjacent-duplicates-in-string-ii",
    "Xóa nhóm k chữ giống nhau",
    t(
      "Input {text,k}. Repeatedly remove the leftmost block of k adjacent equal letters, joining the remaining sides, until no such block exists. A longer run may lose several blocks. Return the final string; newly adjacent letters can trigger further removals.",
      "Đầu vào {text,k}. Liên tục xóa khối k chữ giống nhau liền kề nằm trái nhất, nối hai phần còn lại, đến khi không còn khối như vậy. Một dãy dài có thể mất nhiều khối. Trả chuỗi cuối; chữ mới đứng cạnh nhau có thể tạo lần xóa tiếp theo.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters; integer k in [2,50]. No extra fields.",
      "text có 0..1000 chữ ASCII thường; k nguyên trong [2,50]. Không có trường khác.",
    ),
    [
      { input: { text: "abbbaa", k: 3 }, output: "" },
      { input: { text: "aaaaa", k: 2 }, output: "a" },
      { input: { text: "abc", k: 4 }, output: "abc" },
    ],
    t(
      "Track the letter and count at the current end, so a removed run can expose an earlier run.",
      "Giữ chữ và số lần lặp ở cuối hiện tại, để dãy bị xóa làm lộ dãy trước đó.",
    ),
    t(
      "Use a stack of (letter,count) runs. Increment matching tops and remove a top when its count reaches k. O(n) time and O(n) space.",
      "Dùng ngăn xếp các dãy (chữ,số lần). Tăng số lần khi khớp đỉnh và xóa đỉnh lúc đạt k. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "132-pattern",
    "Tìm bộ ba theo mẫu 132",
    t(
      "Input {values}. Return whether there are indices i<j<k with values[i]<values[k]<values[j]. All comparisons are strict; equal values do not satisfy either inequality. Arrays shorter than three return false.",
      "Đầu vào {values}. Trả về liệu có chỉ số i<j<k sao cho values[i]<values[k]<values[j] hay không. Mọi so sánh đều nghiêm ngặt; giá trị bằng nhau không thỏa bất đẳng thức. Mảng dưới ba phần tử trả false.",
    ),
    t(
      "0..200 integers in [-1000000,1000000]. No extra fields.",
      "Có 0..200 số nguyên trong [-1000000,1000000]. Không có trường khác.",
    ),
    [
      { input: { values: [2, 6, 4] }, output: true },
      { input: { values: [1, 2, 2] }, output: false },
      { input: { values: [3, 1] }, output: false },
    ],
    t(
      "Scan right to left and retain a candidate middle value already below a larger value.",
      "Duyệt phải sang trái, giữ ứng viên giá trị giữa đã đứng sau một giá trị lớn hơn.",
    ),
    t(
      "Maintain a decreasing stack and the largest popped value that can act as '2'. A new value smaller than that candidate completes the pattern. Each value enters and leaves once: O(n) time and O(n) space.",
      "Giữ ngăn xếp giảm dần và giá trị lớn nhất đã lấy ra có thể làm '2'. Giá trị mới nhỏ hơn ứng viên đó hoàn thành mẫu. Mỗi giá trị vào và ra một lần: thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-frequency-stack",
    "Lấy giá trị xuất hiện nhiều nhất",
    t(
      "Input {operations} starts empty. {op:'push',value} stores one occurrence and returns null. {op:'pop'} removes and returns a value with the highest current occurrence count. On a tie, choose the value whose latest still-stored push is most recent, then remove that occurrence. An empty pop returns null. Return one result per operation in order.",
      "Đầu vào {operations} bắt đầu rỗng. {op:'push',value} lưu một lần xuất hiện và trả null. {op:'pop'} lấy và trả giá trị có số lần xuất hiện hiện tại nhiều nhất. Nếu hòa, chọn giá trị có lần push còn lưu gần đây nhất rồi xóa lần đó. Pop khi rỗng trả null. Trả một kết quả cho mỗi lệnh theo thứ tự.",
    ),
    t(
      "0..1000 operations; integer push values in [-1000000,1000000]. Only the stated object keys are allowed.",
      "Có 0..1000 lệnh; giá trị push nguyên trong [-1000000,1000000]. Chỉ cho phép các khóa đối tượng đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "push", value: 4 },
            { op: "push", value: 9 },
            { op: "push", value: 4 },
            { op: "push", value: 9 },
            { op: "pop" },
            { op: "pop" },
            { op: "pop" },
          ],
        },
        output: [null, null, null, null, 9, 4, 9],
      },
      { input: { operations: [{ op: "pop" }] }, output: [null] },
      {
        input: {
          operations: [
            { op: "push", value: 3 },
            { op: "push", value: 1 },
            { op: "pop" },
          ],
        },
        output: [null, null, 1],
      },
    ],
    t(
      "For each frequency, keep the order in which values reached it.",
      "Với mỗi tần suất, giữ thứ tự các giá trị đạt tần suất đó.",
    ),
    t(
      "Map values to counts and frequencies to stacks. Push into the new frequency bucket; pop from the highest nonempty bucket and lower the value's count. O(1) expected time per operation and O(n) space.",
      "Ánh xạ giá trị tới số lần và tần suất tới ngăn xếp. Thêm vào nhóm tần suất mới; lấy từ nhóm không rỗng cao nhất rồi giảm số lần của giá trị. Thời gian kỳ vọng O(1) mỗi lệnh, bộ nhớ O(n).",
    ),
  ),
  p(
    "largest-rectangle-in-histogram",
    "Hình chữ nhật lớn nhất dưới biểu đồ cột",
    t(
      "Input {heights} gives nonnegative integer heights of adjacent bars, each width 1. Choose a contiguous set of bars and a rectangle no taller than any chosen bar. Return the greatest rectangle area, or 0 for an empty histogram. Equal heights may form one wider rectangle.",
      "Đầu vào {heights} cho chiều cao nguyên không âm của các cột liền nhau, mỗi cột rộng 1. Chọn các cột liên tiếp và một hình chữ nhật không cao hơn bất kỳ cột được chọn nào. Trả diện tích lớn nhất, hoặc 0 nếu biểu đồ rỗng. Các cột bằng nhau có thể tạo hình rộng hơn.",
    ),
    t(
      "0..1000 integer heights in [0,1000000]. No extra fields. Area is an exact integer <=1000000000.",
      "Có 0..1000 chiều cao nguyên trong [0,1000000]. Không có trường khác. Diện tích là số nguyên chính xác <=1000000000.",
    ),
    [
      { input: { heights: [3, 1, 4, 4, 2] }, output: 8 },
      { input: { heights: [2, 2, 2] }, output: 6 },
      { input: { heights: [] }, output: 0 },
    ],
    t(
      "When a shorter bar arrives, it fixes the right boundary for taller bars waiting in the stack.",
      "Khi cột thấp hơn xuất hiện, nó xác định biên phải cho các cột cao hơn đang chờ trong ngăn xếp.",
    ),
    t(
      "Keep increasing heights with their earliest starting indices. Pop taller entries at each new bar and compute height times available width; finish with a zero-height sentinel. O(n) time and O(n) space.",
      "Giữ chiều cao tăng dần cùng chỉ số bắt đầu sớm nhất. Khi gặp cột mới, lấy các cột cao hơn ra và tính chiều cao nhân độ rộng; kết thúc bằng cột lính canh cao 0. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
];
