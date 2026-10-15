import { algorithmProblem as p, text as t } from "./schema";
// Independently authored exact-result DP drafts; no publication or learner qualification.
export const dp1d = [
  p(
    "climbing-stairs",
    "Đếm cách lên cầu thang",
    t(
      'Input {steps}. Start at height 0 and take steps of size 1 or 2 until reaching exactly steps. Different step orders count separately; steps=0 has one empty route. Return the exact count as a canonical decimal string: no leading zeros except "0".',
      'Đầu vào {steps}. Bắt đầu ở độ cao 0, mỗi lần đi 1 hoặc 2 bậc để đến đúng steps. Thứ tự bước khác nhau được đếm riêng; steps=0 có một cách không đi bước nào. Trả số đếm chính xác bằng chuỗi thập phân chuẩn: không có số 0 đầu, trừ "0".',
    ),
    t("steps is an integer 0..2000.", "steps là số nguyên 0..2000."),
    [
      { input: { steps: 5 }, output: "8" },
      { input: { steps: 0 }, output: "1" },
      { input: { steps: 2 }, output: "2" },
    ],
    t(
      "The last move came from one or two steps below.",
      "Bước cuối đến từ dưới một hoặc hai bậc.",
    ),
    t(
      "Add the previous two counts using exact integer arithmetic, keeping two states. O(steps) arithmetic operations and output-sized integers.",
      "Cộng hai số đếm trước bằng số nguyên chính xác, giữ hai trạng thái. Có O(steps) phép toán, số nguyên lớn theo độ dài kết quả.",
    ),
  ),
  p(
    "min-cost-climbing-stairs",
    "Chi phí thấp nhất để lên hết bậc",
    t(
      "Input {cost}. Start on step 0 or 1 without paying yet. To leave step i, pay cost[i] and move one or two positions upward. Return the least cost to reach position cost.length, just past the last step.",
      "Đầu vào {cost}. Bắt đầu ở bậc 0 hoặc 1, chưa trả phí. Để rời bậc i, trả cost[i] rồi đi lên một hoặc hai vị trí. Trả phí ít nhất để đến vị trí cost.length, ngay sau bậc cuối.",
    ),
    t(
      "cost has 2..256 integers in 0..1000000.",
      "cost có 2..256 số nguyên trong 0..1000000.",
    ),
    [
      { input: { cost: [4, 1, 5, 2] }, output: 3 },
      { input: { cost: [0, 0] }, output: 0 },
      { input: { cost: [9, 2] }, output: 2 },
    ],
    t(
      "The top can be reached from either of the preceding two steps.",
      "Có thể đến đỉnh từ một trong hai bậc trước.",
    ),
    t(
      "DP minimum cost to each position from the previous two paid departures. O(n) time and O(1) extra space.",
      "Tính phí thấp nhất đến từng vị trí từ hai lần rời bậc trước. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "house-robber",
    "Chọn nhà không kề nhau",
    t(
      "Input {values}. Choose any set of indices with no two adjacent; return the maximum sum. Choosing none is allowed and has sum 0.",
      "Đầu vào {values}. Chọn các chỉ số không có hai chỉ số kề nhau; trả tổng lớn nhất. Có thể không chọn gì, tổng là 0.",
    ),
    t(
      "0..256 integers in 0..1000000.",
      "Có 0..256 số nguyên trong 0..1000000.",
    ),
    [
      { input: { values: [4, 1, 2, 7] }, output: 11 },
      { input: { values: [] }, output: 0 },
      { input: { values: [5] }, output: 5 },
    ],
    t(
      "Either skip the last house or take it and skip its neighbor.",
      "Bỏ nhà cuối, hoặc lấy nó và bỏ nhà kề.",
    ),
    t(
      "Keep best sums for prefixes of lengths i-1 and i-2. O(n) time, O(1) space.",
      "Giữ tổng tốt nhất của hai tiền tố dài i-1 và i-2. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "house-robber-ii",
    "Chọn nhà trên một vòng tròn",
    t(
      "Input {values}, houses in circular order. Maximize the sum of selected values with no neighboring houses selected, including the first/last pair. A single house may be selected; empty input returns 0.",
      "Đầu vào {values} là các nhà theo vòng tròn. Tối đa tổng giá trị được chọn, không chọn hai nhà kề nhau, kể cả cặp đầu/cuối. Có thể chọn nhà duy nhất; mảng rỗng trả 0.",
    ),
    t(
      "0..256 integers in 0..1000000.",
      "Có 0..256 số nguyên trong 0..1000000.",
    ),
    [
      { input: { values: [6, 1, 6] }, output: 6 },
      { input: { values: [] }, output: 0 },
      { input: { values: [3, 8, 4, 5] }, output: 13 },
    ],
    t(
      "With at least two houses, an answer excludes the first or the last.",
      "Khi có ít nhất hai nhà, đáp án bỏ nhà đầu hoặc nhà cuối.",
    ),
    t(
      "Solve the two linear ranges excluding one endpoint; take their maximum, handling lengths 0 and 1 separately. O(n) time, O(1) space.",
      "Giải hai đoạn thẳng bỏ một đầu rồi lấy lớn nhất; xử lý riêng độ dài 0 và 1. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "longest-palindromic-substring",
    "Chuỗi con đối xứng dài nhất",
    t(
      'Input {text}. Return ANY longest contiguous substring that reads the same forward and backward. Multiple equally long answers are accepted. Empty input returns "".',
      'Đầu vào {text}. Trả một chuỗi con liên tiếp đối xứng dài nhất BẤT KỲ. Chấp nhận nhiều đáp án cùng độ dài. Chuỗi rỗng trả "".',
    ),
    t(
      "text has 0..256 lowercase ASCII letters.",
      "text có 0..256 chữ ASCII thường.",
    ),
    [
      { input: { text: "abacdc" }, output: "aba" },
      { input: { text: "" }, output: "" },
      { input: { text: "xyyxz" }, output: "xyyx" },
    ],
    t(
      "Expand around both odd and even centers.",
      "Mở rộng quanh tâm lẻ và tâm chẵn.",
    ),
    t(
      "Try every center and expand while characters agree; retain any maximum-length interval. O(n^2) time, O(1) auxiliary space plus result.",
      "Thử mọi tâm, mở rộng khi chữ khớp; giữ một đoạn dài nhất bất kỳ. Thời gian O(n^2), bộ nhớ phụ O(1) cộng kết quả.",
    ),
    "longest-palindrome-substring-v1",
  ),
  p(
    "palindromic-substrings",
    "Đếm các lần xuất hiện chuỗi con đối xứng",
    t(
      "Input {text}. Count nonempty contiguous palindromic substrings by their start/end indices. Equal text at different positions counts separately. Empty input returns 0.",
      "Đầu vào {text}. Đếm chuỗi con liên tiếp đối xứng không rỗng theo chỉ số đầu/cuối. Cùng nội dung ở vị trí khác nhau được đếm riêng. Chuỗi rỗng trả 0.",
    ),
    t(
      "text has 0..512 lowercase ASCII letters.",
      "text có 0..512 chữ ASCII thường.",
    ),
    [
      { input: { text: "aaa" }, output: 6 },
      { input: { text: "abca" }, output: 4 },
      { input: { text: "" }, output: 0 },
    ],
    t(
      "Every successful center expansion identifies one occurrence.",
      "Mỗi lần mở rộng tâm thành công xác định một lần xuất hiện.",
    ),
    t(
      "Expand odd/even centers and count each matched interval. O(n^2) time, O(1) extra space.",
      "Mở rộng tâm lẻ/chẵn, đếm từng đoạn khớp. Thời gian O(n^2), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "decode-ways",
    "Đếm cách giải mã chữ số",
    t(
      'Input {digits}. Partition the whole message into codes 1..26 mapping to letters A..Z. A code cannot start with 0; 10 and 20 are valid. Return the exact count as a canonical decimal string: no leading zeros except "0".',
      'Đầu vào {digits}. Chia toàn bộ thông điệp thành mã 1..26 ứng với chữ A..Z. Mã không được bắt đầu bằng 0; 10 và 20 hợp lệ. Trả số đếm chính xác bằng chuỗi thập phân chuẩn: không có số 0 đầu, trừ "0".',
    ),
    t("digits has 1..256 ASCII digits.", "digits có 1..256 chữ số ASCII."),
    [
      { input: { digits: "111" }, output: "3" },
      { input: { digits: "101" }, output: "1" },
      { input: { digits: "30" }, output: "0" },
    ],
    t(
      "The final code has one or two digits.",
      "Mã cuối có một hoặc hai chữ số.",
    ),
    t(
      "DP prefix counts, adding the one-digit and valid two-digit extensions using exact integers. O(n) arithmetic operations and O(1) count states.",
      "Tính số cách của tiền tố, cộng phần mở rộng một chữ số và hai chữ số hợp lệ bằng số nguyên chính xác. Có O(n) phép toán, O(1) trạng thái đếm.",
    ),
  ),
  p(
    "coin-change",
    "Ít đồng xu nhất để đủ tổng",
    t(
      "Input {coins,amount}. Each denomination is reusable without limit. Return the minimum number of coins summing exactly to amount, or -1 if impossible. Amount 0 needs 0 coins.",
      "Đầu vào {coins,amount}. Mỗi mệnh giá được dùng không giới hạn. Trả số đồng ít nhất có tổng đúng amount, hoặc -1 nếu không thể. Tổng 0 cần 0 đồng.",
    ),
    t(
      "coins has 0..30 distinct integer denominations 1..1000; amount is integer 0..10000.",
      "coins có 0..30 mệnh giá nguyên khác nhau 1..1000; amount nguyên 0..10000.",
    ),
    [
      { input: { coins: [2, 5], amount: 11 }, output: 4 },
      { input: { coins: [4], amount: 3 }, output: -1 },
      { input: { coins: [], amount: 0 }, output: 0 },
    ],
    t(
      "For each total, try the denomination of its last coin.",
      "Với mỗi tổng, thử mệnh giá của đồng cuối.",
    ),
    t(
      "Bottom-up minimum-coin DP from total 0; keep unreachable totals separate. O(amount*coins.length) time, O(amount) space.",
      "DP số đồng ít nhất từ tổng 0, giữ riêng trạng thái không đến được. Thời gian O(amount*coins.length), bộ nhớ O(amount).",
    ),
  ),
  p(
    "maximum-product-subarray",
    "Tích lớn nhất của đoạn liên tiếp",
    t(
      'Input {values}, nonempty. Return the maximum product of a nonempty contiguous subarray as an exact signed decimal string. Zero is "0"; no leading zeros or plus sign.',
      'Đầu vào {values} không rỗng. Trả tích lớn nhất của một đoạn liên tiếp không rỗng bằng chuỗi thập phân có dấu chính xác. Số 0 là "0"; không có số 0 đầu hay dấu cộng.',
    ),
    t("1..128 integers in -10..10.", "Có 1..128 số nguyên trong -10..10."),
    [
      { input: { values: [-2, 3, -4] }, output: "24" },
      { input: { values: [0, -5] }, output: "0" },
      { input: { values: [-4] }, output: "-4" },
    ],
    t(
      "A negative value swaps the roles of the best and worst ending products.",
      "Số âm đổi vai trò tích lớn nhất và nhỏ nhất kết thúc tại vị trí trước.",
    ),
    t(
      "Maintain maximum/minimum products ending at each position using exact integers. O(n) arithmetic operations and two product states.",
      "Giữ tích lớn nhất/nhỏ nhất kết thúc tại từng vị trí bằng số nguyên chính xác. Có O(n) phép toán và hai trạng thái tích.",
    ),
  ),
  p(
    "word-break",
    "Ghép toàn bộ chuỗi từ từ điển",
    t(
      "Input {text,words}. Return whether text can be segmented into one or more dictionary words; words may be reused. The empty text is valid with zero words. Order inside each word is preserved.",
      "Đầu vào {text,words}. Trả liệu text được chia thành các từ trong từ điển hay không; có thể dùng lại từ. Chuỗi rỗng hợp lệ với 0 từ. Giữ thứ tự chữ trong mỗi từ.",
    ),
    t(
      "text has 0..256 lowercase ASCII letters; words has 0..64 unique words of 1..32 lowercase ASCII letters.",
      "text có 0..256 chữ ASCII thường; words có 0..64 từ khác nhau dài 1..32 chữ ASCII thường.",
    ),
    [
      { input: { text: "aaab", words: ["aa", "aaa", "b"] }, output: true },
      { input: { text: "abac", words: ["ab", "a"] }, output: false },
      { input: { text: "", words: [] }, output: true },
    ],
    t(
      "Remember which prefix boundaries can be reached.",
      "Ghi nhớ các ranh giới tiền tố đến được.",
    ),
    t(
      "DP reachable prefix positions and extend each by matching words. O(n*total dictionary character work) bounded time, O(n) state.",
      "Tính vị trí tiền tố đến được rồi mở rộng bằng từ khớp. Thời gian bị chặn bởi O(n*tổng độ dài từ điển), trạng thái O(n).",
    ),
  ),
  p(
    "longest-increasing-subsequence",
    "Dãy con tăng nghiêm ngặt dài nhất",
    t(
      "Input {values}. Return the maximum length of a subsequence with strictly increasing values; selected indices stay in original order and need not be consecutive. Empty input returns 0.",
      "Đầu vào {values}. Trả độ dài lớn nhất của dãy con tăng nghiêm ngặt; chỉ số giữ thứ tự gốc, không cần liên tiếp. Mảng rỗng trả 0.",
    ),
    t(
      "0..512 integers in [-1000000,1000000].",
      "Có 0..512 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [2, 2, 3] }, output: 2 },
      { input: { values: [5, 1, 4, 2, 3] }, output: 3 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Store the smallest ending value for each attainable length.",
      "Giữ số cuối nhỏ nhất cho mỗi độ dài đạt được.",
    ),
    t(
      "Binary-search the first tail >= each value and replace/append it. O(n log n) time and O(n) space.",
      "Tìm nhị phân phần tử đuôi đầu tiên >= giá trị, thay hoặc nối thêm. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "partition-equal-subset-sum",
    "Chia thành hai nhóm tổng bằng nhau",
    t(
      "Input {values}. Assign every occurrence to one of two subsets with equal sums. Return whether this is possible. Empty input allows two empty subsets. Indices, not distinct values, are the items.",
      "Đầu vào {values}. Xếp mọi lần xuất hiện vào một trong hai nhóm có tổng bằng nhau. Trả liệu làm được không. Mảng rỗng cho phép hai nhóm rỗng. Phần tử là từng chỉ số, không phải từng giá trị khác nhau.",
    ),
    t(
      "0..64 positive integers in 1..100.",
      "Có 0..64 số nguyên dương trong 1..100.",
    ),
    [
      { input: { values: [1, 2, 5] }, output: false },
      { input: { values: [2, 2, 4] }, output: true },
      { input: { values: [] }, output: true },
    ],
    t(
      "An equal partition requires a reachable subset sum of half the total.",
      "Cần một tổng nhóm đạt được bằng nửa tổng mảng.",
    ),
    t(
      "Reject odd totals, then update a subset-sum bitset once per occurrence. O(n*sum/wordSize) bit work, O(sum) bits.",
      "Loại tổng lẻ, cập nhật bitset tổng nhóm một lần cho mỗi phần tử. Có O(n*tổng/kích thước từ) thao tác bit, bộ nhớ O(tổng) bit.",
    ),
  ),
  p(
    "triangle",
    "Đường có tổng nhỏ nhất qua tam giác",
    t(
      "Input {triangle}. Start at its top. From column j on one row move to j or j+1 on the next. Return the smallest sum of a full top-to-bottom path. Empty triangle returns 0.",
      "Đầu vào {triangle}. Bắt đầu ở đỉnh; từ cột j đi xuống cột j hoặc j+1 của hàng sau. Trả tổng nhỏ nhất của đường từ đỉnh đến hàng cuối. Tam giác rỗng trả 0.",
    ),
    t(
      "0..100 rows; row i has exactly i+1 integers in [-1000000,1000000].",
      "Có 0..100 hàng; hàng i có đúng i+1 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { triangle: [[2], [1, 9], [9, 9, 1]] }, output: 12 },
      { input: { triangle: [[5], [-2, 3], [4, 1, 2]] }, output: 4 },
      { input: { triangle: [] }, output: 0 },
    ],
    t(
      "At a cell, choose the cheaper of its two continuations.",
      "Ở mỗi ô, chọn đường tiếp rẻ hơn trong hai con.",
    ),
    t(
      "Copy the last row and fold costs upward in one array. O(total cells) time and O(rows) auxiliary space.",
      "Sao chép hàng cuối rồi gộp chi phí từ dưới lên trong một mảng. Thời gian O(tổng ô), bộ nhớ phụ O(số hàng).",
    ),
  ),
  p(
    "delete-and-earn",
    "Chọn giá trị để nhận điểm",
    t(
      "Input {values}. Selecting a value x earns x times its frequency and prevents selecting x-1 and x+1. Return the maximum score. Equal occurrences contribute together; input order does not matter.",
      "Đầu vào {values}. Chọn giá trị x nhận x nhân số lần xuất hiện, đồng thời không được chọn x-1 và x+1. Trả điểm lớn nhất. Các lần trùng đóng góp cùng nhau; không xét thứ tự đầu vào.",
    ),
    t("0..512 integers in 1..10000.", "Có 0..512 số nguyên trong 1..10000."),
    [
      { input: { values: [2, 2, 3, 4] }, output: 8 },
      { input: { values: [] }, output: 0 },
      { input: { values: [1, 1, 2] }, output: 2 },
    ],
    t(
      "Aggregate points by value, then neighboring values act like adjacent houses.",
      "Gom điểm theo giá trị; các giá trị kề nhau giống các nhà kề nhau.",
    ),
    t(
      "Build value buckets and run take/skip DP over numerical values. O(n+maxValue) time and O(maxValue) space.",
      "Tạo nhóm theo giá trị, chạy DP lấy/bỏ dọc trục số. Thời gian O(n+giá trị lớn nhất), bộ nhớ O(giá trị lớn nhất).",
    ),
  ),
  p(
    "paint-house",
    "Sơn nhà với ba màu",
    t(
      "Input {costs}; each row lists the costs of colors 0,1,2 for one house. Paint every house exactly once, with neighboring houses different colors. Return the minimum total cost; empty input costs 0.",
      "Đầu vào {costs}; mỗi hàng là phí sơn màu 0,1,2 của một nhà. Sơn mỗi nhà đúng một màu, hai nhà kề khác màu. Trả tổng phí thấp nhất; mảng rỗng có phí 0.",
    ),
    t(
      "0..256 rows, each exactly three integers in 0..1000000.",
      "Có 0..256 hàng, mỗi hàng đúng ba số nguyên trong 0..1000000.",
    ),
    [
      {
        input: {
          costs: [
            [1, 8, 9],
            [1, 3, 9],
          ],
        },
        output: 4,
      },
      { input: { costs: [] }, output: 0 },
      { input: { costs: [[7, 2, 5]] }, output: 2 },
    ],
    t(
      "The previous house must use one of the other two colors.",
      "Nhà trước phải dùng một trong hai màu còn lại.",
    ),
    t(
      "Track three best costs for the previous row and update each color. O(n) time, O(1) extra space.",
      "Giữ ba phí tốt nhất của hàng trước rồi cập nhật từng màu. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "combination-sum-iv",
    "Đếm dãy có thứ tự đạt tổng",
    t(
      'Input {numbers,target}. Form finite ordered sequences of numbers, reusing entries without limit, whose sum is target. Different orders count separately; target 0 has one empty sequence. Return the exact count as a canonical decimal string: no leading zeros except "0".',
      'Đầu vào {numbers,target}. Tạo dãy có thứ tự từ các số, được dùng lại không giới hạn, tổng bằng target. Thứ tự khác được đếm riêng; target 0 có một dãy rỗng. Trả số đếm chính xác bằng chuỗi thập phân chuẩn: không có số 0 đầu, trừ "0".',
    ),
    t(
      "numbers has 0..12 distinct integers in 1..50; target integer 0..200.",
      "numbers có 0..12 số nguyên khác nhau trong 1..50; target nguyên 0..200.",
    ),
    [
      { input: { numbers: [1, 3], target: 4 }, output: "3" },
      { input: { numbers: [2], target: 3 }, output: "0" },
      { input: { numbers: [], target: 0 }, output: "1" },
    ],
    t(
      "Choose the last number of each ordered sequence.",
      "Chọn số cuối của từng dãy có thứ tự.",
    ),
    t(
      "For each total, sum exact counts for total-number. O(target*numbers.length) arithmetic operations, O(target) count states.",
      "Với mỗi tổng, cộng số đếm chính xác của tổng trừ từng số. Có O(target*numbers.length) phép toán, O(target) trạng thái đếm.",
    ),
  ),
  p(
    "perfect-squares",
    "Ít số chính phương nhất để đủ tổng",
    t(
      "Input {value}. Return the fewest positive perfect squares whose sum is value, with repetition allowed. Value 0 needs zero terms.",
      "Đầu vào {value}. Trả số lượng ít nhất các số chính phương dương có tổng bằng value, cho phép lặp. Giá trị 0 cần 0 số hạng.",
    ),
    t("value integer 0..10000.", "value nguyên 0..10000."),
    [
      { input: { value: 12 }, output: 3 },
      { input: { value: 13 }, output: 2 },
      { input: { value: 0 }, output: 0 },
    ],
    t(
      "Try every square as the final term.",
      "Thử từng số chính phương làm số hạng cuối.",
    ),
    t(
      "Minimum-count DP over totals using squares <=value. O(value*sqrt(value)) time, O(value) space.",
      "DP số lượng ít nhất theo tổng, dùng các bình phương <=value. Thời gian O(value*sqrt(value)), bộ nhớ O(value).",
    ),
  ),
  p(
    "check-if-there-is-a-valid-partition-for-the-array",
    "Chia mảng thành các khối hợp lệ",
    t(
      "Input {values}. Partition all values into consecutive blocks of either two equal numbers, three equal numbers, or three strictly consecutive increasing numbers. Return whether such a partition exists. Empty input permits zero blocks.",
      "Đầu vào {values}. Chia hết mảng thành các khối liên tiếp: hai số bằng nhau, ba số bằng nhau, hoặc ba số tăng liên tiếp đúng 1. Trả liệu có cách chia. Mảng rỗng cho phép 0 khối.",
    ),
    t(
      "0..512 integers in [-1000000,1000000].",
      "Có 0..512 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [] }, output: true },
      { input: { values: [4, 5, 6] }, output: true },
      { input: { values: [2, 2, 3] }, output: false },
    ],
    t(
      "Only block lengths 2 and 3 can end a valid prefix.",
      "Chỉ khối dài 2 hoặc 3 có thể kết thúc tiền tố hợp lệ.",
    ),
    t(
      "DP valid prefix lengths and test the final pair/triple. O(n) time and O(n) space.",
      "Tính độ dài tiền tố chia được, kiểm tra cặp/bộ ba cuối. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-subarray-min-product",
    "Tích tổng đoạn với số nhỏ nhất",
    t(
      "Input {values}, positive integers. For each nonempty contiguous subarray, multiply its sum by its minimum value. Choose the largest product before reduction, then return its remainder modulo 1000000007 as a number.",
      "Đầu vào {values} gồm số nguyên dương. Với mỗi đoạn liên tiếp không rỗng, nhân tổng đoạn với giá trị nhỏ nhất. Chọn tích lớn nhất trước, rồi trả số dư khi chia cho 1000000007 bằng kiểu số.",
    ),
    t(
      "1..256 integers in 1..1000000000.",
      "Có 1..256 số nguyên trong 1..1000000000.",
    ),
    [
      { input: { values: [2, 3, 1] }, output: 10 },
      { input: { values: [4] }, output: 16 },
      { input: { values: [1000000000, 1, 1000000000] }, output: 49 },
    ],
    t(
      "Treat each value as a minimum and find how far its range can extend.",
      "Xem từng giá trị là số nhỏ nhất rồi tìm đoạn mở rộng được đến đâu.",
    ),
    t(
      "Use monotonic-stack ranges and exact prefix sums to maximize the unreduced product; apply modulo 1000000007 only to that maximum. O(n) arithmetic operations and O(n) storage.",
      "Dùng đoạn từ ngăn xếp đơn điệu và tổng tiền tố chính xác để tìm tích lớn nhất chưa lấy dư; chỉ lấy modulo 1000000007 sau khi tìm xong. Có O(n) phép toán, bộ nhớ O(n).",
    ),
  ),
  p(
    "minimum-cost-for-tickets",
    "Chi phí vé đi lại thấp nhất",
    t(
      "Input {days,costs}. Travel days are calendar days 1..365. costs correspond to 1-,7-,30-day passes, each covering consecutive days from its purchase day. Return the least cost covering every listed travel day. No travel costs 0.",
      "Đầu vào {days,costs}. Ngày đi là ngày lịch 1..365. costs ứng với vé 1,7,30 ngày, phủ các ngày liên tiếp từ ngày mua. Trả phí thấp nhất phủ mọi ngày đã liệt kê. Không đi thì phí 0.",
    ),
    t(
      "days has 0..365 strictly increasing integers in 1..365; costs has exactly three integers in 0..1000000.",
      "days có 0..365 số nguyên tăng nghiêm ngặt trong 1..365; costs có đúng ba số nguyên trong 0..1000000.",
    ),
    [
      { input: { days: [1, 2, 8], costs: [3, 5, 12] }, output: 8 },
      { input: { days: [], costs: [2, 7, 9] }, output: 0 },
      { input: { days: [1, 7, 8], costs: [2, 7, 9] }, output: 6 },
    ],
    t(
      "Calendar days with no trip carry the previous best cost.",
      "Ngày không đi giữ phí tốt nhất của ngày trước.",
    ),
    t(
      "Calendar DP considers passes ending at each travel day. O(365) time and space.",
      "DP theo lịch xét vé kết thúc ở từng ngày đi. Thời gian và bộ nhớ O(365).",
    ),
  ),
  p(
    "integer-break",
    "Tách số để tích lớn nhất",
    t(
      "Input {value}. Split value into at least two positive integer terms and maximize their product. Return the exact product as a canonical decimal string. Term order does not matter.",
      "Đầu vào {value}. Tách value thành ít nhất hai số nguyên dương để tích lớn nhất. Trả tích chính xác bằng chuỗi thập phân chuẩn. Không xét thứ tự số hạng.",
    ),
    t("value must be an integer from 2 to 200, inclusive; no extra keys.", "value là số nguyên từ 2 đến 200, gồm cả hai đầu; không có khóa khác."),
    [
      { input: { value: 8 }, output: "18" },
      { input: { value: 2 }, output: "1" },
      { input: { value: 7 }, output: "12" },
    ],
    t(
      "At a split, either side may remain whole or be split further.",
      "Ở một lần tách, mỗi phía có thể giữ nguyên hoặc tách tiếp.",
    ),
    t(
      "DP exact best products over all first splits, enforcing at least two terms at the top. O(value^2) arithmetic operations and O(value) states.",
      "DP tích chính xác tốt nhất qua mọi lần tách đầu, bắt buộc ít nhất hai số hạng ở bước cuối. Có O(value^2) phép toán, O(value) trạng thái.",
    ),
  ),
  p(
    "number-of-longest-increasing-subsequence",
    "Đếm dãy con tăng dài nhất",
    t(
      'Input {values}. Count index-distinct strictly increasing subsequences whose length is maximum. Equal value sequences using different indices count separately. Empty input has count 0. Return the exact count as a canonical decimal string: no leading zeros except "0".',
      'Đầu vào {values}. Đếm dãy con tăng nghiêm ngặt có độ dài lớn nhất, phân biệt theo chỉ số. Dùng chỉ số khác dù cùng dãy giá trị vẫn đếm riêng. Mảng rỗng có số đếm 0. Trả số đếm chính xác bằng chuỗi thập phân chuẩn: không có số 0 đầu, trừ "0".',
    ),
    t(
      "0..256 integers in [-1000000,1000000].",
      "Có 0..256 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [1, 3, 2, 4] }, output: "2" },
      { input: { values: [2, 2, 2] }, output: "3" },
      { input: { values: [] }, output: "0" },
    ],
    t(
      "Track both best length and number of ways ending at each index.",
      "Giữ cả độ dài tốt nhất và số cách kết thúc tại từng chỉ số.",
    ),
    t(
      "Quadratic DP merges counts only from predecessors achieving the best length. O(n^2) exact operations and O(n) states.",
      "DP bậc hai chỉ cộng số cách từ các nút trước đạt độ dài tốt nhất. Có O(n^2) phép toán chính xác, O(n) trạng thái.",
    ),
  ),
  p(
    "stickers-to-spell-word",
    "Ít nhãn chữ nhất để ghép từ",
    t(
      "Input {stickers,target}. Each sticker may be used any number of times; cut and rearrange its lowercase letters and discard leftovers. Return the fewest stickers supplying every target letter occurrence, or -1 if impossible. Empty target needs 0.",
      "Đầu vào {stickers,target}. Mỗi nhãn được dùng nhiều lần; cắt, đổi thứ tự chữ thường và bỏ chữ dư. Trả số nhãn ít nhất cung cấp đủ từng lần xuất hiện của chữ trong target, hoặc -1 nếu không thể. Target rỗng cần 0.",
    ),
    t(
      "0..30 stickers of 1..20 lowercase ASCII letters; target has 0..15 lowercase ASCII letters.",
      "Có 0..30 nhãn dài 1..20 chữ ASCII thường; target có 0..15 chữ ASCII thường.",
    ),
    [
      {
        input: { stickers: ["abcd", "abe", "cdf"], target: "abcdef" },
        output: 2,
      },
      { input: { stickers: ["ab"], target: "c" }, output: -1 },
      { input: { stickers: [], target: "" }, output: 0 },
    ],
    t(
      "Represent only the remaining letter multiset.",
      "Chỉ biểu diễn số lượng chữ còn thiếu.",
    ),
    t(
      "Memoize remaining letters and try useful stickers containing the first missing letter. At most 2^target.length multiset states; bounded sticker/count work per state.",
      "Ghi nhớ bộ chữ còn thiếu, thử nhãn hữu ích có chữ thiếu đầu tiên. Tối đa 2^độ dài target trạng thái bộ chữ; công việc nhãn/số đếm mỗi trạng thái bị chặn.",
    ),
  ),
  p(
    "n-th-tribonacci-number",
    "Số Tribonacci thứ n",
    t(
      "Input {n}. T0=0, T1=1, T2=1; each later term is the sum of the preceding three. Return Tn as a canonical decimal string.",
      "Đầu vào {n}. T0=0, T1=1, T2=1; mỗi số sau bằng tổng ba số trước. Trả Tn bằng chuỗi thập phân chuẩn.",
    ),
    t("n must be an integer from 0 to 1000, inclusive; no extra keys.", "n là số nguyên từ 0 đến 1000, gồm cả hai đầu; không có khóa khác."),
    [
      { input: { n: 4 }, output: "4" },
      { input: { n: 0 }, output: "0" },
      { input: { n: 6 }, output: "13" },
    ],
    t("Keep only the last three terms.", "Chỉ giữ ba số hạng cuối."),
    t(
      "Iterate the recurrence using exact integers. O(n) arithmetic operations and three count states.",
      "Lặp hệ thức bằng số nguyên chính xác. Có O(n) phép toán và ba trạng thái đếm.",
    ),
  ),
  p(
    "uncrossed-lines",
    "Nối các giá trị bằng nhau không cắt nhau",
    t(
      "Input {a,b}. Match equal values across the two arrays using each index at most once and keeping both matched index sequences increasing. Return the maximum number of matches; lines may share no endpoint.",
      "Đầu vào {a,b}. Nối giá trị bằng nhau giữa hai mảng, mỗi chỉ số dùng tối đa một lần, hai dãy chỉ số được nối đều tăng. Trả số cặp lớn nhất; các đường không dùng chung đầu.",
    ),
    t(
      "a,b each have 0..200 integers in [-1000000,1000000].",
      "a,b đều có 0..200 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { a: [1, 2], b: [2, 1] }, output: 1 },
      { input: { a: [1, 1], b: [1, 1, 1] }, output: 2 },
      { input: { a: [], b: [1] }, output: 0 },
    ],
    t(
      "This is the longest common subsequence length.",
      "Đây là độ dài dãy con chung dài nhất.",
    ),
    t(
      "DP prefix pairs, taking a matching diagonal or skipping either endpoint. O(a.length*b.length) time and O(b.length) rolling space.",
      "DP cặp tiền tố, lấy đường chéo khi khớp hoặc bỏ một đầu. Thời gian O(a.length*b.length), bộ nhớ cuốn O(b.length).",
    ),
  ),
  p(
    "solving-questions-with-brainpower",
    "Chọn câu hỏi để tổng điểm lớn nhất",
    t(
      "Input {questions}, each [points,skip]. Solving index i earns points and forces skipping the next skip questions, continuing at i+skip+1. Skipping a question voluntarily earns nothing and moves to i+1. Return the maximum score.",
      "Đầu vào {questions}, mỗi mục [points,skip]. Giải câu i nhận points và phải bỏ skip câu tiếp, đến i+skip+1. Tự bỏ câu không nhận điểm và đến i+1. Trả điểm lớn nhất.",
    ),
    t(
      "0..1000 questions; points integer 0..1000000, skip integer 0..1000.",
      "Có 0..1000 câu; points nguyên 0..1000000, skip nguyên 0..1000.",
    ),
    [
      {
        input: {
          questions: [
            [5, 1],
            [8, 0],
            [4, 0],
          ],
        },
        output: 12,
      },
      { input: { questions: [] }, output: 0 },
      { input: { questions: [[7, 8]] }, output: 7 },
    ],
    t(
      "Compare solving now with skipping now.",
      "So sánh giải ngay với bỏ ngay.",
    ),
    t(
      "Backward DP takes max(next question,points+first allowed future state). O(n) time and space.",
      "DP từ phải sang trái lấy max(bỏ sang câu kế,points+trạng thái sau đầu tiên được phép). Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "count-ways-to-build-good-strings",
    "Đếm chuỗi nhị phân tạo từ hai khối",
    t(
      "Input {low,high,zero,one}. Start empty; append either zero copies of character 0 or one copies of character 1 each operation. Count distinct resulting binary strings whose lengths are in [low,high]. Empty is included when low=0. Return the count modulo 1000000007 as a number.",
      "Đầu vào {low,high,zero,one}. Bắt đầu rỗng; mỗi lần nối zero chữ 0 hoặc one chữ 1. Đếm chuỗi nhị phân khác nhau có độ dài trong [low,high]. Tính chuỗi rỗng khi low=0. Trả số đếm modulo 1000000007 bằng kiểu số.",
    ),
    t(
      "0<=low<=high<=1000; zero and one are integers 1..1000.",
      "0<=low<=high<=1000; zero và one là số nguyên 1..1000.",
    ),
    [
      { input: { low: 2, high: 3, zero: 1, one: 1 }, output: 12 },
      { input: { low: 0, high: 0, zero: 2, one: 3 }, output: 1 },
      { input: { low: 40, high: 40, zero: 1, one: 1 }, output: 511620083 },
    ],
    t(
      "Count each length from the two possible last blocks.",
      "Đếm mỗi độ dài từ hai khối cuối có thể.",
    ),
    t(
      "Count strings exactly with DP over lengths, sum the requested interval, then return the total modulo 1000000007. O(high) arithmetic operations, O(high) states.",
      "DP đếm chính xác theo độ dài, cộng số đếm trong khoảng hỏi rồi lấy modulo 1000000007. Có O(high) phép toán, O(high) trạng thái.",
    ),
  ),
  p(
    "new-21-game",
    "Xác suất dừng trong ngưỡng điểm",
    t(
      "Input {n,k,maxPts}. Start score 0; while score<k, independently draw a uniform integer from 1..maxPts and add it. Stop at score>=k. Return the exact probability final score<=n as {numerator,denominator}, reduced nonnegative canonical decimal strings with positive denominator. Use 0/1 and 1/1 for certainty boundaries.",
      "Đầu vào {n,k,maxPts}. Bắt đầu điểm 0; khi điểm<k, rút độc lập một số nguyên đồng đều từ 1..maxPts rồi cộng. Dừng khi điểm>=k. Trả xác suất chính xác điểm cuối<=n bằng {numerator,denominator}, hai chuỗi thập phân chuẩn không âm đã rút gọn, mẫu dương. Dùng 0/1 và 1/1 cho hai biên chắc chắn.",
    ),
    t(
      "n integer 0..400, k integer 0..200, maxPts integer 1..20. k may exceed n; k=0 stops immediately.",
      "n nguyên 0..400, k nguyên 0..200, maxPts nguyên 1..20. k có thể lớn hơn n; k=0 dừng ngay.",
    ),
    [
      {
        input: { n: 2, k: 2, maxPts: 2 },
        output: { numerator: "3", denominator: "4" },
      },
      {
        input: { n: 0, k: 0, maxPts: 5 },
        output: { numerator: "1", denominator: "1" },
      },
      {
        input: { n: 2, k: 3, maxPts: 2 },
        output: { numerator: "0", denominator: "1" },
      },
    ],
    t(
      "Only scores below k can produce another draw.",
      "Chỉ điểm dưới k mới sinh lượt rút tiếp.",
    ),
    t(
      "Forward probability DP with a sliding sum; use denominator maxPts^k to keep masses exact, then reduce the final fraction. O(k+maxPts) exact operations and score states.",
      "DP xác suất tiến với tổng cửa sổ; dùng mẫu maxPts^k để khối lượng luôn nguyên chính xác rồi rút gọn phân số cuối. Có O(k+maxPts) phép toán chính xác và trạng thái điểm.",
    ),
  ),
  p(
    "best-team-with-no-conflicts",
    "Đội có tổng điểm lớn nhất không xung đột",
    t(
      "Input {scores,ages}, parallel arrays of players. A selected younger player must not have a strictly higher score than an older selected player. Same-age players never conflict. Return the maximum total score; empty team is allowed.",
      "Đầu vào {scores,ages} là hai mảng song song của cầu thủ. Cầu thủ trẻ được chọn không được có điểm cao hơn hẳn cầu thủ lớn tuổi được chọn. Cùng tuổi không xung đột. Trả tổng điểm lớn nhất; cho phép đội rỗng.",
    ),
    t(
      "Equal lengths 0..128; scores integer 1..1000000, ages integer 1..1000.",
      "Hai mảng cùng độ dài 0..128; điểm nguyên 1..1000000, tuổi nguyên 1..1000.",
    ),
    [
      { input: { scores: [4, 5, 6], ages: [2, 1, 2] }, output: 11 },
      { input: { scores: [9, 3], ages: [1, 2] }, output: 9 },
      { input: { scores: [], ages: [] }, output: 0 },
    ],
    t(
      "Sort by age and then score so equal ages can coexist.",
      "Sắp theo tuổi rồi điểm để cùng tuổi có thể cùng đội.",
    ),
    t(
      "Weighted nondecreasing-score subsequence DP after sorting. O(n^2) time and O(n) states.",
      "DP dãy con điểm tăng không giảm có trọng số sau sắp. Thời gian O(n^2), O(n) trạng thái.",
    ),
  ),
  p(
    "stone-game-iii",
    "Người thắng khi lần lượt lấy đá",
    t(
      'Input {values}. Alice and Bob alternate taking 1,2 or 3 remaining values from the left, adding them to their own score. Both play optimally to maximize final score. Return "Alice", "Bob" or "Tie" by the final comparison. Empty input is a tie.',
      'Đầu vào {values}. Alice và Bob luân phiên lấy 1,2 hoặc 3 giá trị còn lại bên trái, cộng vào điểm riêng. Cả hai chơi tối ưu để tối đa điểm cuối. Trả "Alice", "Bob" hoặc "Tie" theo so sánh cuối. Mảng rỗng hòa.',
    ),
    t(
      "0..256 integers in [-1000,1000].",
      "Có 0..256 số nguyên trong [-1000,1000].",
    ),
    [
      { input: { values: [-3, -3, -3, 2, -3] }, output: "Bob" },
      { input: { values: [] }, output: "Tie" },
      { input: { values: [4] }, output: "Alice" },
    ],
    t(
      "Use the best score difference the current player can force.",
      "Dùng độ chênh điểm tốt nhất người đang chơi có thể bảo đảm.",
    ),
    t(
      "Backward minimax DP: each take gives its sum minus the opponent future advantage. O(n) time and space.",
      "DP minimax từ phải sang trái: mỗi lượt cho tổng lấy trừ lợi thế tương lai của đối thủ. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "concatenated-words",
    "Tìm từ ghép từ các từ ngắn hơn",
    t(
      "Input {words}, distinct nonempty words. Return every word that can be formed by concatenating at least two dictionary words, reusing words if needed. The whole word by itself is insufficient. Return qualifying words once each in ANY order.",
      "Đầu vào {words} là các từ không rỗng khác nhau. Trả mọi từ ghép được từ ít nhất hai từ trong từ điển, cho phép dùng lại. Chỉ dùng nguyên từ đó một lần là chưa đủ. Trả mỗi từ đủ điều kiện một lần theo thứ tự BẤT KỲ.",
    ),
    t(
      "0..64 unique lowercase ASCII words of length 1..24.",
      "Có 0..64 từ ASCII thường khác nhau dài 1..24.",
    ),
    [
      {
        input: { words: ["sun", "rise", "sunrise", "risesun"] },
        output: ["sunrise", "risesun"],
      },
      { input: { words: [] }, output: [] },
      { input: { words: ["a", "aa", "aaa"] }, output: ["aa", "aaa"] },
    ],
    t(
      "Track the number of pieces rather than plain segmentability.",
      "Giữ số mảnh ghép thay vì chỉ kiểm tra ghép được.",
    ),
    t(
      "For each word, DP maximum piece count over prefix boundaries; qualify when at least two pieces reach the end. O(total bounded prefix/dictionary work), O(maxWordLength) states per word.",
      "Với mỗi từ, DP số mảnh lớn nhất theo ranh giới tiền tố; đủ điều kiện khi ít nhất hai mảnh đến cuối. Thời gian theo tổng công việc tiền tố/từ điển bị chặn, O(độ dài từ lớn nhất) trạng thái mỗi từ.",
    ),
    "json-result-set-v1",
  ),
  p(
    "maximize-score-after-n-operations",
    "Ghép cặp để tổng điểm thao tác lớn nhất",
    t(
      "Input {numbers}, positive values at an even number of indices. For operation i=1..numbers.length/2, choose two unused indices and earn i*gcd(their values), removing both. Maximize total score. Pair order and operation order are both choices.",
      "Đầu vào {numbers} có số lượng chẵn giá trị dương. Ở thao tác i=1..numbers.length/2, chọn hai chỉ số chưa dùng, nhận i*gcd(hai giá trị) rồi bỏ cả hai. Tối đa tổng điểm. Có thể chọn cả cách ghép lẫn thứ tự thao tác.",
    ),
    t(
      "Even length 2..14; each integer 1..1000000.",
      "Độ dài chẵn 2..14; mỗi số nguyên 1..1000000.",
    ),
    [
      { input: { numbers: [2, 4] }, output: 2 },
      { input: { numbers: [2, 3, 4, 9] }, output: 8 },
      { input: { numbers: [5, 5, 5, 5] }, output: 15 },
    ],
    t(
      "A mask identifies used indices and determines the next operation number.",
      "Mặt nạ xác định chỉ số đã dùng và số thứ tự thao tác tiếp.",
    ),
    t(
      "Bitmask DP tries every unused pair at each mask, with precomputed gcd values. O(2^m*m^2) time, O(2^m+m^2) space.",
      "DP mặt nạ thử mọi cặp chưa dùng, tính gcd trước. Thời gian O(2^m*m^2), bộ nhớ O(2^m+m^2).",
    ),
  ),
  p(
    "find-the-longest-valid-obstacle-course-at-each-position",
    "Độ dài đường chướng ngại kết thúc tại từng vị trí",
    t(
      "Input {values}. For every index i, return the longest non-decreasing subsequence ending exactly at i using only indices <=i. Equal heights may be consecutive in the course. Return lengths in input order.",
      "Đầu vào {values}. Với mỗi chỉ số i, trả độ dài dãy con tăng không giảm dài nhất kết thúc đúng tại i, chỉ dùng chỉ số <=i. Có thể dùng liên tiếp chiều cao bằng nhau. Trả độ dài theo thứ tự đầu vào.",
    ),
    t(
      "0..512 integers in [-1000000,1000000].",
      "Có 0..512 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [3, 1, 2, 2] }, output: [1, 1, 2, 3] },
      { input: { values: [] }, output: [] },
      { input: { values: [5, 5, 5] }, output: [1, 2, 3] },
    ],
    t(
      "Use the first tail strictly greater than the current value.",
      "Dùng phần tử đuôi đầu tiên lớn hơn hẳn giá trị hiện tại.",
    ),
    t(
      "Upper-bound patience tails gives each ending length before replacement. O(n log n) time and O(n) space.",
      "Cận trên trên các phần tử đuôi cho độ dài kết thúc trước khi thay. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "count-all-valid-pickup-and-delivery-options",
    "Đếm thứ tự nhận và giao hợp lệ",
    t(
      "Input {n}, n labeled orders. Arrange all pickup/delivery events so each pickup precedes its matching delivery. Other interleavings are allowed. n=0 has one empty arrangement. Return the count modulo 1000000007 as a number.",
      "Đầu vào {n} gồm n đơn có nhãn. Sắp mọi sự kiện nhận/giao sao cho mỗi lần nhận đứng trước lần giao tương ứng. Cho phép các kiểu xen kẽ khác. n=0 có một cách rỗng. Trả số đếm modulo 1000000007 bằng kiểu số.",
    ),
    t("n must be an integer from 0 to 200, inclusive; no extra keys.", "n là số nguyên từ 0 đến 200, gồm cả hai đầu; không có khóa khác."),
    [
      { input: { n: 2 }, output: 6 },
      { input: { n: 0 }, output: 1 },
      { input: { n: 8 }, output: 729647433 },
    ],
    t(
      "Inserting the next pair multiplies the count by n*(2*n-1).",
      "Chèn cặp tiếp theo làm số đếm nhân n*(2*n-1).",
    ),
    t(
      "Multiply the insertion factors using exact integers, then return the count modulo 1000000007. O(n) arithmetic operations; account for the exact integer bit size.",
      "Nhân các hệ số chèn bằng số nguyên chính xác rồi lấy modulo 1000000007. Có O(n) phép toán; tính cả kích thước bit của số nguyên chính xác.",
    ),
  ),
];
