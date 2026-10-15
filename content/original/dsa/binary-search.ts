import { algorithmProblem as p, text as t } from "./schema";
// Independently authored JSON variants; unpublished draft, grading unavailable.
export const binarySearch = [
  p(
    "binary-search",
    "Tìm vị trí bằng tìm kiếm nhị phân",
    t(
      "Input {values,target}, where values is strictly increasing. Return the zero-based index of target, or -1 when it is absent. An empty array has no match.",
      "Đầu vào {values,target}, trong đó values tăng nghiêm ngặt. Trả chỉ số bắt đầu từ 0 của target; trả -1 nếu không có. Mảng rỗng không có kết quả.",
    ),
    t(
      "values has 0..1024 integers in [-1000000,1000000], strictly increasing; target is an integer in the same range.",
      "values có 0..1024 số nguyên trong [-1000000,1000000], tăng nghiêm ngặt; target là số nguyên trong cùng khoảng.",
    ),
    [
      { input: { values: [-7, -2, 0, 9], target: 0 }, output: 2 },
      { input: { values: [-3, 4, 8], target: 2 }, output: -1 },
      { input: { values: [], target: 4 }, output: -1 },
    ],
    t(
      "Compare the middle value with the target to discard half the remaining interval.",
      "So sánh phần tử giữa với target để bỏ một nửa đoạn còn lại.",
    ),
    t(
      "Keep an inclusive search interval. Return its middle index on equality; otherwise move the appropriate boundary past the middle. O(log n) time and O(1) extra space.",
      "Giữ đoạn tìm kiếm gồm cả hai đầu. Trả chỉ số giữa khi bằng target; nếu không, dời đầu tương ứng qua vị trí giữa. Thời gian O(log n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "search-insert-position",
    "Tìm vị trí chèn giữ thứ tự",
    t(
      "Input {values,target}, with values strictly increasing. Return the first index whose value is at least target. Return values.length if every value is smaller. This is the existing index on a match and the insertion position otherwise.",
      "Đầu vào {values,target}, values tăng nghiêm ngặt. Trả chỉ số đầu tiên có giá trị lớn hơn hoặc bằng target. Nếu mọi phần tử đều nhỏ hơn, trả values.length. Đây là vị trí hiện có khi tìm thấy, hoặc vị trí chèn khi chưa có.",
    ),
    t(
      "values has 0..1024 integers in [-1000000,1000000], strictly increasing; target is an integer in the same range.",
      "values có 0..1024 số nguyên trong [-1000000,1000000], tăng nghiêm ngặt; target là số nguyên trong cùng khoảng.",
    ),
    [
      { input: { values: [1, 4, 9], target: 6 }, output: 2 },
      { input: { values: [-5, 0, 5], target: -8 }, output: 0 },
      { input: { values: [], target: 3 }, output: 0 },
    ],
    t(
      "Search for the boundary between values below target and values at least target.",
      "Tìm ranh giới giữa các giá trị nhỏ hơn target và các giá trị lớn hơn hoặc bằng target.",
    ),
    t(
      "Use a half-open binary search over [0,n). Move the lower bound past values below target; otherwise keep the middle as a possible answer. O(log n) time, O(1) space.",
      "Tìm nhị phân trên đoạn nửa mở [0,n). Dời đầu dưới qua các số nhỏ hơn target; nếu không, giữ vị trí giữa làm đáp án có thể. Thời gian O(log n), bộ nhớ O(1).",
    ),
  ),
  p(
    "guess-number-higher-or-lower",
    "Ghi lại các lần đoán cao hơn hoặc thấp hơn",
    t(
      "Comparator-trace variant. Input {n,secret}; secret is supplied so the comparison service can be simulated. Start with inclusive bounds low=1 and high=n. Repeatedly guess floor((low+high)/2). Append {guess,reply}, where reply is -1 if secret is lower, 1 if secret is higher, and 0 on equality. After -1 set high=guess-1; after 1 set low=guess+1; stop after 0. Return the trace. This JSON task does not provide a hidden callable API.",
      "Biến thể ghi lại phép so sánh. Đầu vào {n,secret}; secret được cung cấp để mô phỏng dịch vụ so sánh. Bắt đầu với low=1 và high=n, gồm cả hai đầu. Mỗi lần đoán floor((low+high)/2). Thêm {guess,reply}, với reply bằng -1 nếu secret nhỏ hơn, 1 nếu lớn hơn, 0 nếu bằng. Sau -1 đặt high=guess-1; sau 1 đặt low=guess+1; dừng sau 0. Trả toàn bộ dãy. Bài JSON này không có API gọi hàm ẩn.",
    ),
    t(
      "n is an integer in [1,1000000000]; secret is an integer in [1,n]. Return at most 30 trace entries in execution order.",
      "n là số nguyên trong [1,1000000000]; secret là số nguyên trong [1,n]. Trả tối đa 30 bước theo thứ tự thực hiện.",
    ),
    [
      {
        input: { n: 10, secret: 6 },
        output: [
          { guess: 5, reply: 1 },
          { guess: 8, reply: -1 },
          { guess: 6, reply: 0 },
        ],
      },
      { input: { n: 1, secret: 1 }, output: [{ guess: 1, reply: 0 }] },
      {
        input: { n: 8, secret: 8 },
        output: [
          { guess: 4, reply: 1 },
          { guess: 6, reply: 1 },
          { guess: 7, reply: 1 },
          { guess: 8, reply: 0 },
        ],
      },
    ],
    t(
      "The reply describes the secret relative to the guess, not the guess relative to the secret.",
      "reply mô tả secret so với số vừa đoán, không phải chiều ngược lại.",
    ),
    t(
      "Simulate the specified comparator and inclusive binary search exactly. Every nonzero reply removes the current guess and one side. O(log n) time and O(log n) output space.",
      "Mô phỏng đúng phép so sánh và tìm kiếm nhị phân với hai đầu được tính. Mỗi reply khác 0 loại số vừa đoán và một phía. Thời gian O(log n), bộ nhớ kết quả O(log n).",
    ),
  ),
  p(
    "arranging-coins",
    "Xếp đủ các hàng đồng xu",
    t(
      "Input {coins}. Row 1 needs one coin, row 2 needs two, and each later row needs one more. Return the largest number of consecutive complete rows that can be built using at most coins coins. Leftover coins do not form another complete row.",
      "Đầu vào {coins}. Hàng 1 cần một đồng, hàng 2 cần hai đồng, mỗi hàng sau cần thêm một đồng. Trả số hàng liên tiếp hoàn chỉnh lớn nhất có thể xếp với tối đa coins đồng. Đồng dư không tạo thêm một hàng hoàn chỉnh.",
    ),
    t(
      "coins is an integer in [0,1000000000].",
      "coins là số nguyên trong [0,1000000000].",
    ),
    [
      { input: { coins: 8 }, output: 3 },
      { input: { coins: 0 }, output: 0 },
      { input: { coins: 15 }, output: 5 },
    ],
    t("k complete rows use k*(k+1)/2 coins.", "k hàng đủ dùng k*(k+1)/2 đồng."),
    t(
      "Binary-search the largest k whose triangular total does not exceed coins. Use an upper bound of 44721, which covers the declared range. O(log coins) time and O(1) space.",
      "Tìm nhị phân k lớn nhất sao cho tổng tam giác không vượt coins. Cận trên 44721 bao phủ khoảng đầu vào. Thời gian O(log coins), bộ nhớ O(1).",
    ),
  ),
  p(
    "squares-of-a-sorted-array",
    "Bình phương mảng đã sắp",
    t(
      "Input {values}, a non-decreasing array. Return the square of every element in non-decreasing order, retaining duplicates. Return [] for an empty input.",
      "Đầu vào {values} tăng không giảm. Trả bình phương của mọi phần tử theo thứ tự tăng không giảm, giữ các số trùng. Mảng rỗng trả [].",
    ),
    t(
      "values has 0..1024 integers in [-1000000,1000000], non-decreasing. Squares fit exactly in safe JSON integers.",
      "values có 0..1024 số nguyên trong [-1000000,1000000], tăng không giảm. Các bình phương nằm trong khoảng số nguyên JSON chính xác.",
    ),
    [
      { input: { values: [-6, -1, 3, 7] }, output: [1, 9, 36, 49] },
      { input: { values: [] }, output: [] },
      { input: { values: [-2, -2, 0] }, output: [0, 4, 4] },
    ],
    t(
      "The largest remaining absolute value is at one of the two ends.",
      "Giá trị tuyệt đối lớn nhất còn lại nằm ở một trong hai đầu.",
    ),
    t(
      "Compare both ends and write the larger square into the last unfilled output slot. Move the chosen end inward. O(n) time and O(n) output space.",
      "So sánh hai đầu, ghi bình phương lớn hơn vào ô trống cuối của kết quả rồi tiến đầu đã chọn vào trong. Thời gian O(n), bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "valid-perfect-square",
    "Kiểm tra số chính phương",
    t(
      "Input {value}. Return whether a nonnegative integer r exists with r*r=value. Zero counts as a perfect square.",
      "Đầu vào {value}. Trả liệu có số nguyên không âm r thỏa r*r=value hay không. Số 0 được tính là số chính phương.",
    ),
    t(
      "value is an integer in [0,1000000000000].",
      "value là số nguyên trong [0,1000000000000].",
    ),
    [
      { input: { value: 0 }, output: true },
      { input: { value: 36 }, output: true },
      { input: { value: 35 }, output: false },
    ],
    t(
      "Squares increase as their nonnegative integer roots increase.",
      "Bình phương tăng theo căn nguyên không âm.",
    ),
    t(
      "Binary-search integer roots from 0 through 1000000, comparing each square with value. Return true only on exact equality. O(log value) time and O(1) space.",
      "Tìm nhị phân căn nguyên từ 0 đến 1000000, so sánh bình phương với value. Chỉ trả true khi bằng chính xác. Thời gian O(log value), bộ nhớ O(1).",
    ),
  ),
  p(
    "sqrtx",
    "Lấy phần nguyên của căn bậc hai",
    t(
      "Input {value}. Return the greatest nonnegative integer r such that r*r<=value. The result is the floor of the square root, not rounding to the nearest integer.",
      "Đầu vào {value}. Trả số nguyên không âm r lớn nhất sao cho r*r<=value. Kết quả là căn bậc hai làm tròn xuống, không làm tròn đến số gần nhất.",
    ),
    t(
      "value is an integer in [0,1000000000000].",
      "value là số nguyên trong [0,1000000000000].",
    ),
    [
      { input: { value: 0 }, output: 0 },
      { input: { value: 26 }, output: 5 },
      { input: { value: 81 }, output: 9 },
    ],
    t(
      "Keep the largest root whose square has not exceeded the input.",
      "Giữ căn lớn nhất có bình phương chưa vượt đầu vào.",
    ),
    t(
      "Binary-search roots in [0,1000000], remembering the last feasible root and moving upward on feasibility. O(log value) time, O(1) space.",
      "Tìm nhị phân căn trong [0,1000000], giữ căn hợp lệ cuối cùng rồi tìm phía lớn hơn. Thời gian O(log value), bộ nhớ O(1).",
    ),
  ),
  p(
    "single-element-in-a-sorted-array",
    "Tìm số chỉ xuất hiện một lần",
    t(
      "Input {values}, a non-decreasing array of odd length. Exactly one distinct value occurs once; every other distinct value occurs exactly twice. Return the value occurring once.",
      "Đầu vào {values} tăng không giảm, có độ dài lẻ. Đúng một giá trị xuất hiện một lần; mỗi giá trị khác xuất hiện đúng hai lần. Trả giá trị xuất hiện một lần.",
    ),
    t(
      "values has 1..1001 integers in [-1000000,1000000] and satisfies the stated frequency rule.",
      "values có 1..1001 số nguyên trong [-1000000,1000000] và thỏa quy tắc số lần xuất hiện đã nêu.",
    ),
    [
      { input: { values: [-3, -3, 1, 4, 4] }, output: 1 },
      { input: { values: [5] }, output: 5 },
      { input: { values: [0, 0, 2, 2, 8] }, output: 8 },
    ],
    t(
      "Before the single value, each pair starts at an even index.",
      "Trước số đơn lẻ, mỗi cặp bắt đầu ở chỉ số chẵn.",
    ),
    t(
      "Align the middle index to an even position. A matching pair there puts the single value to its right; a mismatch keeps the left side. O(log n) time, O(1) space.",
      "Đưa chỉ số giữa về vị trí chẵn. Nếu cặp tại đó khớp, số đơn lẻ nằm bên phải; nếu lệch, giữ nửa trái. Thời gian O(log n), bộ nhớ O(1).",
    ),
  ),
  p(
    "capacity-to-ship-packages-within-d-days",
    "Tìm tải trọng giao hàng tối thiểu",
    t(
      "Input {weights,days}. Ship packages in the given order, taking a consecutive nonempty block each used day. A day may carry total weight at most capacity. Return the smallest integer capacity that ships everything in at most days days. Unused days are allowed.",
      "Đầu vào {weights,days}. Gửi kiện theo thứ tự đã cho; mỗi ngày dùng một đoạn liên tiếp không rỗng. Tổng khối lượng mỗi ngày không vượt tải trọng. Trả tải trọng nguyên nhỏ nhất để gửi hết trong tối đa days ngày. Có thể không dùng hết số ngày.",
    ),
    t(
      "weights has 1..128 integers in [1,1024]; days is an integer in [1,128]. Weights and capacity use the same unit.",
      "weights có 1..128 số nguyên trong [1,1024]; days là số nguyên trong [1,128]. Khối lượng và tải trọng dùng cùng đơn vị.",
    ),
    [
      { input: { weights: [3, 1, 4, 2], days: 2 }, output: 6 },
      { input: { weights: [8, 2, 2], days: 3 }, output: 8 },
      { input: { weights: [2, 5, 1], days: 1 }, output: 8 },
    ],
    t(
      "For a fixed capacity, greedily fill each day before starting another.",
      "Với tải trọng cố định, xếp đầy ngày hiện tại rồi mới sang ngày khác.",
    ),
    t(
      "Binary-search capacities from the heaviest package to the total weight. A greedy scan counts required days; feasibility is monotone. O(n log S) time, O(1) extra space, where S is total weight.",
      "Tìm nhị phân tải trọng từ kiện nặng nhất đến tổng khối lượng. Quét tham lam để đếm số ngày; tính khả thi tăng theo tải trọng. Thời gian O(n log S), bộ nhớ phụ O(1), S là tổng khối lượng.",
    ),
  ),
  p(
    "find-peak-element",
    "Tìm một đỉnh cục bộ",
    t(
      "Input {values}, a nonempty array with unequal adjacent values. Return the zero-based index of any strict local peak: its value exceeds each existing immediate neighbor. Treat the missing neighbor outside either endpoint as negative infinity, so a single element is a peak. Several answers may be valid; any valid peak index is accepted.",
      "Đầu vào {values} là mảng không rỗng, hai số kề nhau luôn khác nhau. Trả chỉ số bắt đầu từ 0 của một đỉnh cục bộ nghiêm ngặt: giá trị tại đó lớn hơn từng số kề ngay bên cạnh. Xem số nằm ngoài mỗi đầu mảng là âm vô cực, nên mảng một phần tử có đỉnh ngay tại đó. Có thể có nhiều đáp án; chấp nhận mọi chỉ số đỉnh hợp lệ.",
    ),
    t(
      "values has 1..1024 integers in [-1000000,1000000]; every pair of adjacent values is unequal. The array need not be sorted or have only one peak.",
      "values có 1..1024 số nguyên trong [-1000000,1000000]; hai số kề nhau luôn khác nhau. Mảng không cần được sắp hay chỉ có một đỉnh.",
    ),
    [
      { input: { values: [2, 7, 1, 6] }, output: 1 },
      { input: { values: [8, 4, 1] }, output: 0 },
      { input: { values: [7] }, output: 0 },
    ],
    t(
      "An upward step toward the next value guarantees that some peak exists on the right.",
      "Một bước tăng về phần tử kế tiếp bảo đảm có đỉnh nào đó ở phía phải.",
    ),
    t(
      "If values[mid]<values[mid+1], move the left boundary to mid+1; otherwise move the right boundary to mid. At least one peak stays within the interval. Return its remaining index. O(log n) time, O(1) space.",
      "Nếu values[mid]<values[mid+1], dời đầu trái đến mid+1; nếu không, dời đầu phải đến mid. Luôn còn ít nhất một đỉnh trong đoạn. Trả chỉ số cuối cùng còn lại. Thời gian O(log n), bộ nhớ O(1).",
    ),
    "peak-index-v1",
  ),
  p(
    "successful-pairs-of-spells-and-potions",
    "Đếm các cặp đạt ngưỡng",
    t(
      "Input {spells,potions,success}. Each positive spell can pair independently with every potion. Return one count per spell, in the original spell order: the number of potion indices whose product with that spell is at least success. Equal potion values at different indices count separately.",
      "Đầu vào {spells,potions,success}. Mỗi phép thuật có thể ghép độc lập với từng lọ thuốc. Trả một số đếm cho mỗi phép theo thứ tự ban đầu: số chỉ số lọ thuốc có tích với phép thuật đó lớn hơn hoặc bằng success. Lọ có cùng giá trị nhưng khác chỉ số vẫn được đếm riêng.",
    ),
    t(
      "spells has 0..128 integers and potions has 0..256 integers, all in [1,1000000]; success is an integer in [1,1000000000000].",
      "spells có 0..128 số nguyên, potions có 0..256 số nguyên, đều trong [1,1000000]; success nguyên trong [1,1000000000000].",
    ),
    [
      {
        input: { spells: [2, 5, 1], potions: [1, 3, 6], success: 10 },
        output: [1, 2, 0],
      },
      { input: { spells: [3], potions: [], success: 7 }, output: [0] },
      {
        input: { spells: [4, 4], potions: [2, 2, 3], success: 8 },
        output: [3, 3],
      },
    ],
    t(
      "For each spell, successful potions form a suffix of the sorted potion list.",
      "Với mỗi phép thuật, các lọ đạt ngưỡng tạo thành đoạn cuối của danh sách thuốc đã sắp.",
    ),
    t(
      "Sort a copy of potions, then binary-search the first product at least success for each spell. Count the remaining suffix. O(m log m+n log m) time and O(m+n) copy/output space.",
      "Sắp bản sao potions, rồi tìm nhị phân tích đầu tiên đạt success với từng phép thuật. Đếm độ dài đoạn cuối. Thời gian O(m log m+n log m), bộ nhớ bản sao và kết quả O(m+n).",
    ),
  ),
  p(
    "search-a-2d-matrix",
    "Tìm số trong ma trận đã sắp",
    t(
      "Input {matrix,target}. Each nonempty row is strictly increasing, and the first value of each later row exceeds the last value of the preceding row. Return whether target occurs. Rows have equal length; matrix=[] is allowed and returns false.",
      "Đầu vào {matrix,target}. Mỗi hàng không rỗng tăng nghiêm ngặt; số đầu hàng sau lớn hơn số cuối hàng trước. Trả liệu target có xuất hiện hay không. Các hàng dài bằng nhau; matrix=[] hợp lệ và trả false.",
    ),
    t(
      "matrix has 0..32 rows, each with 1..32 integers in [-1000000,1000000], with the stated ordering; target is an integer in that range.",
      "matrix có 0..32 hàng, mỗi hàng có 1..32 số nguyên trong [-1000000,1000000], thỏa thứ tự đã nêu; target nguyên trong cùng khoảng.",
    ),
    [
      {
        input: {
          matrix: [
            [-4, 0, 3],
            [8, 12, 20],
          ],
          target: 8,
        },
        output: true,
      },
      {
        input: {
          matrix: [
            [1, 5],
            [7, 9],
          ],
          target: 6,
        },
        output: false,
      },
      { input: { matrix: [], target: 2 }, output: false },
    ],
    t(
      "A flat index i corresponds to row floor(i/columns) and column i%columns.",
      "Chỉ số phẳng i ứng với hàng floor(i/columns) và cột i%columns.",
    ),
    t(
      "Binary-search the conceptual flattened array without copying it. Convert each middle index to its row and column. O(log(rows*columns)) time and O(1) space.",
      "Tìm nhị phân trên mảng phẳng tưởng tượng, không cần sao chép. Đổi chỉ số giữa thành hàng và cột. Thời gian O(log(rows*columns)), bộ nhớ O(1).",
    ),
  ),
  p(
    "koko-eating-bananas",
    "Chọn tốc độ ăn tối thiểu",
    t(
      "Input {piles,hours}. In each hour, choose one nonempty pile and eat up to speed bananas from it; unused capacity in that hour cannot be spent on another pile. Return the smallest positive integer speed that finishes all piles in at most hours hours.",
      "Đầu vào {piles,hours}. Mỗi giờ chọn một đống chưa hết và ăn tối đa speed quả từ đó; phần sức ăn dư trong giờ không chuyển sang đống khác. Trả tốc độ nguyên dương nhỏ nhất để ăn hết trong tối đa hours giờ.",
    ),
    t(
      "piles has 1..128 integers in [1,4096]; hours is an integer in [piles.length,1000000].",
      "piles có 1..128 số nguyên trong [1,4096]; hours nguyên từ piles.length đến 1000000.",
    ),
    [
      { input: { piles: [5, 9, 13], hours: 8 }, output: 5 },
      { input: { piles: [7, 7], hours: 2 }, output: 7 },
      { input: { piles: [1, 1, 1], hours: 10 }, output: 1 },
    ],
    t(
      "A pile of size x needs ceil(x/speed) separate hours.",
      "Một đống x quả cần ceil(x/speed) giờ riêng.",
    ),
    t(
      "Binary-search speeds from 1 to the largest pile. Sum rounded-up hours for each candidate and keep the smallest feasible speed. O(n log M) time, O(1) space.",
      "Tìm nhị phân tốc độ từ 1 đến đống lớn nhất. Cộng số giờ làm tròn lên cho từng tốc độ, giữ tốc độ hợp lệ nhỏ nhất. Thời gian O(n log M), bộ nhớ O(1).",
    ),
  ),
  p(
    "minimize-the-maximum-difference-of-pairs",
    "Giảm chênh lệch lớn nhất của các cặp",
    t(
      "Input {values,pairs}. Choose exactly pairs disjoint pairs of indices; an index can be used at most once. The cost is the largest absolute value difference among the chosen pairs. Return the minimum cost. Choosing zero pairs has cost 0.",
      "Đầu vào {values,pairs}. Chọn đúng pairs cặp chỉ số rời nhau; mỗi chỉ số dùng tối đa một lần. Chi phí là độ chênh tuyệt đối lớn nhất trong các cặp đã chọn. Trả chi phí nhỏ nhất. Chọn 0 cặp có chi phí 0.",
    ),
    t(
      "values has 0..128 integers in [-1000000,1000000]; pairs is an integer in [0,floor(values.length/2)].",
      "values có 0..128 số nguyên trong [-1000000,1000000]; pairs nguyên từ 0 đến floor(values.length/2).",
    ),
    [
      { input: { values: [11, 2, 7, 4, 12], pairs: 2 }, output: 2 },
      { input: { values: [9, 1, 3], pairs: 0 }, output: 0 },
      { input: { values: [4, 4, 6, 6], pairs: 2 }, output: 0 },
    ],
    t(
      "For a proposed maximum difference, pair adjacent eligible values greedily after sorting.",
      "Với mức chênh tối đa đã chọn, sắp mảng rồi ghép tham lam các giá trị kề nhau đủ điều kiện.",
    ),
    t(
      "Sort a copy, binary-search the allowed difference, and greedily count disjoint adjacent pairs within that bound. O(n log n+n log R) time and O(n) space.",
      "Sắp bản sao, tìm nhị phân mức chênh cho phép, rồi đếm tham lam các cặp kề nhau rời nhau không vượt mức đó. Thời gian O(n log n+n log R), bộ nhớ O(n).",
    ),
  ),
  p(
    "find-minimum-in-rotated-sorted-array",
    "Tìm số nhỏ nhất trong mảng xoay",
    t(
      "Input {values}, formed by rotating a strictly increasing nonempty array by any number of positions, including zero. Return its smallest value. No value is repeated.",
      "Đầu vào {values}, tạo bằng cách xoay một mảng không rỗng tăng nghiêm ngặt một số vị trí bất kỳ, kể cả 0. Trả giá trị nhỏ nhất. Không có số trùng.",
    ),
    t(
      "values has 1..1024 distinct integers in [-1000000,1000000] and is a cyclic rotation of a strictly increasing array.",
      "values có 1..1024 số nguyên khác nhau trong [-1000000,1000000], là một lần xoay vòng của mảng tăng nghiêm ngặt.",
    ),
    [
      { input: { values: [8, 10, -3, 0, 5] }, output: -3 },
      { input: { values: [2] }, output: 2 },
      { input: { values: [-4, -1, 7] }, output: -4 },
    ],
    t(
      "Compare the middle value with the rightmost value to locate the rotation boundary.",
      "So sánh số giữa với số cuối để xác định phía chứa điểm xoay.",
    ),
    t(
      "If the middle value exceeds the rightmost one, the minimum is strictly to the right; otherwise it is at the middle or to the left. O(log n) time, O(1) space.",
      "Nếu số giữa lớn hơn số cuối, số nhỏ nhất nằm hẳn bên phải; nếu không, nó nằm tại giữa hoặc bên trái. Thời gian O(log n), bộ nhớ O(1).",
    ),
  ),
  p(
    "search-in-rotated-sorted-array",
    "Tìm vị trí trong mảng xoay",
    t(
      "Input {values,target}, where values is a cyclic rotation of a strictly increasing array; the empty array is also allowed. Return the zero-based target index in the supplied order, or -1 if absent.",
      "Đầu vào {values,target}, values là một lần xoay vòng của mảng tăng nghiêm ngặt; cho phép mảng rỗng. Trả chỉ số target bắt đầu từ 0 theo thứ tự đầu vào, hoặc -1 nếu không có.",
    ),
    t(
      "values has 0..1024 distinct integers in [-1000000,1000000] with the stated rotation property; target is an integer in that range.",
      "values có 0..1024 số nguyên khác nhau trong [-1000000,1000000], thỏa tính chất xoay đã nêu; target nguyên trong cùng khoảng.",
    ),
    [
      { input: { values: [6, 9, -2, 1, 4], target: 1 }, output: 3 },
      { input: { values: [4, 7, 0, 2], target: 6 }, output: -1 },
      { input: { values: [], target: 3 }, output: -1 },
    ],
    t(
      "At least one half of a distinct rotated interval is sorted.",
      "Ít nhất một nửa của đoạn mảng xoay không trùng là đã sắp.",
    ),
    t(
      "At each middle, identify the sorted half and check whether its range contains target; discard the other half or the sorted half accordingly. O(log n) time, O(1) space.",
      "Ở mỗi vị trí giữa, xác định nửa đã sắp và kiểm tra target có thuộc khoảng đó không để bỏ nửa phù hợp. Thời gian O(log n), bộ nhớ O(1).",
    ),
  ),
  p(
    "search-in-rotated-sorted-array-ii",
    "Kiểm tra số trong mảng xoay có trùng",
    t(
      "Input {values,target}, where values is a cyclic rotation of a non-decreasing array and may contain duplicates. Return whether target is present. An empty array returns false.",
      "Đầu vào {values,target}, values là một lần xoay vòng của mảng tăng không giảm và có thể trùng giá trị. Trả liệu target có xuất hiện hay không. Mảng rỗng trả false.",
    ),
    t(
      "values has 0..1024 integers in [-1000000,1000000] with the stated rotation property; target is an integer in that range.",
      "values có 0..1024 số nguyên trong [-1000000,1000000], thỏa tính chất xoay đã nêu; target nguyên trong cùng khoảng.",
    ),
    [
      { input: { values: [3, 3, 1, 2, 3], target: 1 }, output: true },
      { input: { values: [1, 1, 1], target: 2 }, output: false },
      { input: { values: [], target: 0 }, output: false },
    ],
    t(
      "Equal values at both bounds and the middle can hide which half is sorted.",
      "Các số bằng nhau ở hai đầu và giữa có thể che mất nửa đã sắp.",
    ),
    t(
      "Use rotated binary search, shrinking both bounds when low, middle, and high values agree. Otherwise discard a half using its sorted range. O(log n) typical time, O(n) worst case with duplicates, O(1) space.",
      "Dùng tìm kiếm nhị phân trên mảng xoay; thu cả hai đầu khi số ở đầu trái, giữa và đầu phải bằng nhau. Nếu không, bỏ một nửa dựa vào khoảng đã sắp. Thường O(log n), xấu nhất O(n) khi nhiều số trùng, bộ nhớ O(1).",
    ),
  ),
  p(
    "time-based-key-value-store",
    "Đọc giá trị theo mốc thời gian",
    t(
      'Input {operations}. A set operation is {type:"set",key,value,timestamp}; a get is {type:"get",key,timestamp}. Each set stores a new value. Set timestamps for each individual key strictly increase in operation order. A get returns the value at the greatest stored timestamp <= its query timestamp, or "" if none exists. Process in order and return one output per operation: null for set, a string for get.',
      'Đầu vào {operations}. Lệnh ghi có dạng {type:"set",key,value,timestamp}; lệnh đọc có dạng {type:"get",key,timestamp}. Mỗi lệnh ghi lưu một giá trị mới. Mốc ghi của riêng từng key tăng nghiêm ngặt theo thứ tự lệnh. Lệnh đọc lấy giá trị tại mốc đã lưu lớn nhất không vượt mốc hỏi, hoặc "" nếu chưa có. Xử lý theo thứ tự, trả một kết quả cho mỗi lệnh: null khi ghi, chuỗi khi đọc.',
    ),
    t(
      "0..256 operations. key has 1..16 lowercase ASCII letters; value has 1..32 lowercase ASCII letters. Integer timestamps are 0..1000000. Only set operations must satisfy the per-key strict timestamp rule.",
      "Có 0..256 lệnh. key có 1..16 chữ ASCII thường; value có 1..32 chữ ASCII thường. timestamp nguyên từ 0 đến 1000000. Chỉ lệnh ghi phải thỏa quy tắc mốc tăng nghiêm ngặt theo key.",
    ),
    [
      {
        input: {
          operations: [
            { type: "set", key: "tide", value: "blue", timestamp: 2 },
            { type: "get", key: "tide", timestamp: 1 },
            { type: "set", key: "tide", value: "green", timestamp: 5 },
            { type: "get", key: "tide", timestamp: 4 },
            { type: "get", key: "tide", timestamp: 5 },
          ],
        },
        output: [null, "", null, "blue", "green"],
      },
      {
        input: { operations: [{ type: "get", key: "absent", timestamp: 0 }] },
        output: [""],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "Each key has its own sorted timestamp list; a query asks for its rightmost eligible entry.",
      "Mỗi key có danh sách mốc riêng đã sắp; truy vấn cần phần tử cuối cùng đủ điều kiện.",
    ),
    t(
      "Maintain a map from key to appended timestamp/value pairs. Binary-search the first timestamp greater than the query and use the preceding entry. Set O(1), get O(log m), total storage O(q).",
      "Dùng map từ key đến các cặp mốc và giá trị được nối thêm. Tìm nhị phân mốc đầu tiên lớn hơn mốc hỏi rồi lấy phần tử trước đó. Ghi O(1), đọc O(log m), tổng bộ nhớ O(q).",
    ),
  ),
  p(
    "find-first-and-last-position-of-element-in-sorted-array",
    "Tìm đoạn xuất hiện của một số",
    t(
      "Input {values,target}, with values non-decreasing. Return [first,last], the zero-based indices of the first and last target occurrence. Return [-1,-1] when absent, including for an empty array.",
      "Đầu vào {values,target}, values tăng không giảm. Trả [first,last], là chỉ số bắt đầu từ 0 của lần xuất hiện đầu và cuối của target. Nếu không có, kể cả mảng rỗng, trả [-1,-1].",
    ),
    t(
      "values has 0..1024 integers in [-1000000,1000000], non-decreasing; target is an integer in that range.",
      "values có 0..1024 số nguyên trong [-1000000,1000000], tăng không giảm; target nguyên trong cùng khoảng.",
    ),
    [
      { input: { values: [-2, 1, 1, 1, 7], target: 1 }, output: [1, 3] },
      { input: { values: [], target: 2 }, output: [-1, -1] },
      { input: { values: [4, 4], target: 5 }, output: [-1, -1] },
    ],
    t(
      "Find the first value at least target and the first value greater than target.",
      "Tìm vị trí đầu tiên lớn hơn hoặc bằng target và vị trí đầu tiên lớn hơn target.",
    ),
    t(
      "Two boundary binary searches delimit the equal-value interval. Check that the lower bound is actually target before returning [lower,upper-1]. O(log n) time, O(1) space.",
      "Hai lần tìm nhị phân ranh giới xác định đoạn bằng target. Kiểm tra đầu dưới thực sự bằng target rồi trả [lower,upper-1]. Thời gian O(log n), bộ nhớ O(1).",
    ),
  ),
  p(
    "maximum-number-of-removable-characters",
    "Xóa nhiều nhất mà vẫn giữ dãy con",
    t(
      "Input {text,pattern,removable}. pattern is initially a subsequence of text. For k, remove exactly the characters at the first k indices of removable; indices always refer to the original text. Return the largest k for which pattern remains a subsequence. Remaining characters keep their order. An empty pattern remains a subsequence after every removal.",
      "Đầu vào {text,pattern,removable}. Ban đầu pattern là dãy con của text. Với k, xóa đúng các ký tự tại k chỉ số đầu của removable; chỉ số luôn tính trên text ban đầu. Trả k lớn nhất để pattern vẫn là dãy con. Các chữ còn lại giữ thứ tự. pattern rỗng vẫn là dãy con sau mọi lần xóa.",
    ),
    t(
      "text and pattern contain lowercase ASCII letters; text has 0..256 characters and pattern.length<=text.length. removable has 0..text.length distinct integer indices in [0,text.length-1]. pattern must initially be a subsequence.",
      "text và pattern gồm chữ ASCII thường; text dài 0..256, pattern.length<=text.length. removable có 0..text.length chỉ số nguyên khác nhau trong [0,text.length-1]. Ban đầu pattern phải là dãy con.",
    ),
    [
      {
        input: { text: "cababa", pattern: "aba", removable: [0, 2, 5] },
        output: 2,
      },
      { input: { text: "abc", pattern: "", removable: [0, 1, 2] }, output: 3 },
      { input: { text: "abc", pattern: "abc", removable: [1] }, output: 0 },
    ],
    t(
      "If pattern survives k removals, it survives every smaller prefix of removals.",
      "Nếu pattern còn sau k lần xóa, nó cũng còn sau mọi tiền tố xóa ngắn hơn.",
    ),
    t(
      "Binary-search k. Mark the removed original indices, then scan unremoved characters to match pattern in order. O((n+r) log(r+1)) time and O(n) space.",
      "Tìm nhị phân k. Đánh dấu chỉ số gốc đã xóa rồi quét các chữ còn lại để khớp pattern theo thứ tự. Thời gian O((n+r) log(r+1)), bộ nhớ O(n).",
    ),
  ),
  p(
    "populating-next-right-pointers-in-each-node",
    "Nối các nút cùng tầng của cây hoàn hảo",
    t(
      "Input {root,nodes}, a perfect binary tree represented by IDs. Each node is {id,left,right}; child fields and root are an ID or null. Every internal node has two children and all leaves have the same depth. Return [{id,next}] sorted by ascending id: next is the ID of the immediately adjacent node to its right on the same level, or null at the end of a level. The empty tree has root=null and nodes=[] and returns []. IDs do not determine horizontal order; child links do.",
      "Đầu vào {root,nodes}, một cây nhị phân hoàn hảo biểu diễn bằng ID. Mỗi nút là {id,left,right}; các trường con và root là ID hoặc null. Nút trong có đủ hai con, mọi lá cùng độ sâu. Trả [{id,next}] theo id tăng dần: next là ID của nút ngay bên phải cùng tầng, hoặc null ở cuối tầng. Cây rỗng có root=null, nodes=[] và trả []. ID không quyết định thứ tự ngang; liên kết con mới quyết định.",
    ),
    t(
      "0..255 nodes; integer IDs are distinct and in [0,1000000]. Every non-null reference exists. The root reaches every node exactly once, with no cycles or shared children, and the tree has the stated perfect shape.",
      "Có 0..255 nút; ID nguyên khác nhau trong [0,1000000]. Mọi tham chiếu khác null đều tồn tại. Từ gốc đến mỗi nút đúng một lần, không chu trình hay con dùng chung, và cây có dạng hoàn hảo đã nêu.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, left: 3, right: 8 },
            { id: 3, left: null, right: null },
            { id: 8, left: null, right: null },
          ],
        },
        output: [
          { id: 3, next: 8 },
          { id: 8, next: null },
          { id: 10, next: null },
        ],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: { root: 7, nodes: [{ id: 7, left: null, right: null }] },
        output: [{ id: 7, next: null }],
      },
    ],
    t(
      "Link the children of each level using the links already built for their parents.",
      "Nối các con ở một tầng bằng các liên kết đã tạo cho tầng cha.",
    ),
    t(
      "In a separate next-link map, connect each left child to its sibling and each right child to the next parent's left child. Walk each level through those links, then sort the result by ID. O(n log n) time including output sorting and O(n) map/output space.",
      "Trong map liên kết riêng, nối con trái sang anh em bên phải, nối con phải sang con trái của cha kế tiếp. Duyệt từng tầng bằng các liên kết đó rồi sắp kết quả theo ID. Thời gian O(n log n) gồm sắp kết quả, bộ nhớ map và kết quả O(n).",
    ),
  ),
  p(
    "search-suggestions-system",
    "Gợi ý sản phẩm theo từng tiền tố",
    t(
      "Input {products,searchWord}. For each nonempty prefix of searchWord, return up to three distinct product names beginning with that prefix, in ascending lexicographic order. Return one list per typed character. Products are unique; lowercase ASCII order is used. After a prefix has no matches, later lists are also empty.",
      "Đầu vào {products,searchWord}. Với mỗi tiền tố không rỗng của searchWord, trả tối đa ba tên sản phẩm bắt đầu bằng tiền tố đó theo thứ tự từ điển tăng. Trả một danh sách cho mỗi ký tự đã gõ. Tên sản phẩm khác nhau; dùng thứ tự chữ ASCII thường. Khi một tiền tố không khớp, các danh sách sau cũng rỗng.",
    ),
    t(
      "products has 0..300 unique names of 1..20 lowercase ASCII letters; searchWord has 0..30 lowercase ASCII letters.",
      "products có 0..300 tên khác nhau, mỗi tên gồm 1..20 chữ ASCII thường; searchWord có 0..30 chữ ASCII thường.",
    ),
    [
      {
        input: {
          products: ["fern", "ferry", "fig", "maple"],
          searchWord: "fez",
        },
        output: [["fern", "ferry", "fig"], ["fern", "ferry"], []],
      },
      { input: { products: [], searchWord: "ab" }, output: [[], []] },
      {
        input: { products: ["bee", "be", "beta", "bear"], searchWord: "be" },
        output: [
          ["be", "bear", "bee"],
          ["be", "bear", "bee"],
        ],
      },
    ],
    t(
      "The first name not smaller than a prefix is the first possible suggestion in a sorted list.",
      "Tên đầu tiên không nhỏ hơn tiền tố là gợi ý đầu tiên có thể trong danh sách đã sắp.",
    ),
    t(
      "Sort a copy of products. For each prefix, lower-bound it and inspect at most the next three names, keeping only matching prefixes. O(n log n+m log n) string comparisons, plus prefix creation and at most three prefix checks per character. O(n+m) storage excluding strings.",
      "Sắp bản sao products. Với mỗi tiền tố, tìm ranh giới dưới rồi xét tối đa ba tên kế, chỉ giữ tên khớp. Dùng O(n log n+m log n) phép so sánh chuỗi, cộng việc tạo tiền tố và tối đa ba lần kiểm tra tiền tố mỗi ký tự. Bộ nhớ O(n+m) không tính chuỗi.",
    ),
  ),
  p(
    "split-array-largest-sum",
    "Chia mảng để giảm tổng đoạn lớn nhất",
    t(
      "Input {values,parts}. Split the array into exactly parts nonempty consecutive blocks. Return the smallest possible value of the largest block sum. Values are nonnegative; their original order is preserved.",
      "Đầu vào {values,parts}. Chia mảng thành đúng parts đoạn liên tiếp không rỗng. Trả giá trị nhỏ nhất có thể của tổng đoạn lớn nhất. Các số không âm và giữ nguyên thứ tự.",
    ),
    t(
      "values has 1..100 integers in [0,1000000]; parts is an integer in [1,values.length]. All sums are safe JSON integers.",
      "values có 1..100 số nguyên trong [0,1000000]; parts nguyên từ 1 đến values.length. Mọi tổng nằm trong khoảng số nguyên JSON chính xác.",
    ),
    [
      { input: { values: [5, 1, 8, 2, 4], parts: 2 }, output: 14 },
      { input: { values: [0, 0, 0], parts: 2 }, output: 0 },
      { input: { values: [3, 9, 2], parts: 3 }, output: 9 },
    ],
    t(
      "For a maximum allowed sum, greedily form as few blocks as possible.",
      "Với tổng tối đa cho phép, chia tham lam để dùng ít đoạn nhất.",
    ),
    t(
      "Binary-search between the largest element and total sum. Greedy feasibility needs at most parts blocks; nonnegative values allow splitting further until exactly parts. O(n log(S+1)) time, O(1) space.",
      "Tìm nhị phân từ phần tử lớn nhất đến tổng mảng. Kiểm tra tham lam dùng tối đa parts đoạn; vì số không âm, có thể chia thêm đến đúng parts đoạn. Thời gian O(n log(S+1)), bộ nhớ O(1).",
    ),
  ),
  p(
    "median-of-two-sorted-arrays",
    "Trung vị của hai mảng đã sắp",
    t(
      "Input {a,b}, two non-decreasing integer arrays whose combined length is positive. Return the median of all their values: the middle value for odd length, or the arithmetic mean of the two middle values for even length. Retain duplicate occurrences. Half-integer answers are exact JSON numbers.",
      "Đầu vào {a,b} là hai mảng số nguyên tăng không giảm, có tổng độ dài lớn hơn 0. Trả trung vị của tất cả phần tử: số giữa khi độ dài lẻ, hoặc trung bình cộng hai số giữa khi chẵn. Giữ các lần xuất hiện trùng. Kết quả có phần lẻ 0.5 được biểu diễn chính xác bằng số JSON.",
    ),
    t(
      "a and b each have 0..1024 integers in [-1000000,1000000], non-decreasing; a.length+b.length>=1.",
      "a và b đều có 0..1024 số nguyên trong [-1000000,1000000], tăng không giảm; a.length+b.length>=1.",
    ),
    [
      { input: { a: [-3, 5], b: [1, 9] }, output: 3 },
      { input: { a: [], b: [7] }, output: 7 },
      { input: { a: [2, 2], b: [2] }, output: 2 },
    ],
    t(
      "Partition both arrays so the left side contains half the combined elements and no left value exceeds a right value.",
      "Chia hai mảng để phía trái chứa một nửa số phần tử và không số bên trái nào lớn hơn số bên phải.",
    ),
    t(
      "Binary-search a partition in the shorter array; derive the other partition from the required left size. Adjust using the two cross-boundary comparisons, then take the middle value or average. O(log(min(m,n)+1)) time and O(1) space.",
      "Tìm nhị phân vị trí chia trong mảng ngắn hơn; suy ra vị trí chia còn lại từ số phần tử cần ở trái. Điều chỉnh bằng hai so sánh chéo ranh giới rồi lấy số giữa hoặc trung bình. Thời gian O(log(min(m,n)+1)), bộ nhớ O(1).",
    ),
  ),
];
