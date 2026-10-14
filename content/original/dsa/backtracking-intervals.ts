import { algorithmProblem as p, text as t } from "./schema";
// Proposed unordered-result policy must be integrated by the root writer before registry use.
const q = (...args: Parameters<typeof p>) => ({
  ...p(...args),
  comparison: "json-result-set-v1" as const,
});
export const backtrackingIntervals = [
  q(
    "subsets",
    "Mọi tập con của các giá trị khác nhau",
    t(
      "Input {values} contains distinct integers. Return every subset exactly once, including the empty subset. Represent each subset as an ascending value array. The outer array may use any order.",
      "Đầu vào {values} chứa số nguyên khác nhau. Trả mọi tập con đúng một lần, gồm tập rỗng. Biểu diễn mỗi tập con bằng mảng giá trị tăng dần. Thứ tự mảng ngoài tùy ý.",
    ),
    t(
      "0..10 distinct integers in [-20,20]; no extra input keys.",
      "Có 0..10 số nguyên khác nhau trong [-20,20]; không có khóa đầu vào khác.",
    ),
    [
      { input: { values: [2, -1] }, output: [[], [-1], [2], [-1, 2]] },
      { input: { values: [] }, output: [[]] },
      { input: { values: [5] }, output: [[], [5]] },
    ],
    t(
      "Each input value has an include or exclude choice.",
      "Mỗi giá trị có hai lựa chọn: lấy hoặc bỏ.",
    ),
    t(
      "Sort a copy, backtrack over include/exclude decisions, and emit each path. O(n*2^n) output time and O(n) recursion space, excluding results.",
      "Sắp bản sao, quay lui theo lựa chọn lấy/bỏ, ghi từng đường chọn. Thời gian xuất O(n*2^n), bộ nhớ đệ quy O(n), chưa tính kết quả.",
    ),
  ),
  q(
    "combination-sum",
    "Tổ hợp tổng đích với số dùng lại",
    t(
      "Input {candidates,target} has distinct positive candidate values. Return every different multiset whose sum is target; each candidate may be used any number of times. Represent each combination in nondecreasing order, with no duplicate combinations; outer order is arbitrary. target=0 yields [[]].",
      "Đầu vào {candidates,target} có các giá trị ứng viên dương khác nhau. Trả mọi đa tập khác nhau có tổng bằng target; mỗi ứng viên được dùng tùy lần. Mỗi tổ hợp viết theo thứ tự không giảm, không lặp tổ hợp; thứ tự ngoài tùy ý. target=0 cho [[]].",
    ),
    t(
      "0..8 distinct integer candidates in [1,30]; integer target in [0,20]; no extra keys.",
      "Có 0..8 ứng viên nguyên khác nhau trong [1,30]; target nguyên trong [0,20]; không có khóa khác.",
    ),
    [
      {
        input: { candidates: [2, 3], target: 6 },
        output: [
          [2, 2, 2],
          [3, 3],
        ],
      },
      { input: { candidates: [], target: 0 }, output: [[]] },
      { input: { candidates: [4, 7], target: 5 }, output: [] },
    ],
    t(
      "After taking a candidate, keep its index available for reuse.",
      "Sau khi lấy một ứng viên, vẫn giữ chỉ số đó để dùng lại.",
    ),
    t(
      "Sort candidates and recursively choose a value at or after the current index, reducing the remaining target. Recurse at the same index for reuse. Time is proportional to explored search paths plus output; recursion depth <=target because values are positive.",
      "Sắp ứng viên, đệ quy chọn giá trị từ chỉ số hiện tại trở đi, giảm tổng còn thiếu. Giữ cùng chỉ số khi đệ quy để dùng lại. Thời gian theo các đường tìm đã xét và đầu ra; độ sâu <=target vì giá trị dương.",
    ),
  ),
  q(
    "combinations",
    "Chọn k số trong 1 đến n",
    t(
      "Input {n,k}. Return all k-element subsets of integers 1..n, each once as an ascending array. Outer order is arbitrary. k=0 returns [[]], including n=0.",
      "Đầu vào {n,k}. Trả mọi tập k phần tử từ các số nguyên 1..n, mỗi tập một lần dưới dạng mảng tăng dần. Thứ tự ngoài tùy ý. k=0 trả [[]], kể cả n=0.",
    ),
    t(
      "Integer 0<=n<=10 and 0<=k<=n; no extra keys.",
      "n,k nguyên, 0<=n<=10 và 0<=k<=n; không có khóa khác.",
    ),
    [
      {
        input: { n: 4, k: 2 },
        output: [
          [1, 2],
          [1, 3],
          [1, 4],
          [2, 3],
          [2, 4],
          [3, 4],
        ],
      },
      { input: { n: 0, k: 0 }, output: [[]] },
      { input: { n: 3, k: 3 }, output: [[1, 2, 3]] },
    ],
    t(
      "Stop choosing starts that leave fewer than the needed remaining values.",
      "Không chọn điểm bắt đầu khiến số còn lại ít hơn số cần lấy.",
    ),
    t(
      "Backtrack with the next permitted integer and remaining count, pruning insufficient suffixes. O(k*C(n,k)) output work and O(k) recursion space, with constant work for k=0.",
      "Quay lui theo số nguyên kế được phép và số lượng còn cần, cắt hậu tố không đủ. Thời gian tạo kết quả O(k*C(n,k)), bộ nhớ đệ quy O(k), k=0 chỉ cần công hằng số.",
    ),
  ),
  q(
    "permutations",
    "Mọi thứ tự của các giá trị khác nhau",
    t(
      "Input {values} contains distinct integers. Return every permutation exactly once. Order within a permutation matters; order of the permutation list is arbitrary. Empty input has one permutation, [].",
      "Đầu vào {values} chứa số nguyên khác nhau. Trả mọi hoán vị đúng một lần. Thứ tự trong hoán vị có ý nghĩa; thứ tự danh sách hoán vị tùy ý. Đầu vào rỗng có một hoán vị là [].",
    ),
    t(
      "0..6 distinct integers in [-20,20]; no extra keys.",
      "Có 0..6 số nguyên khác nhau trong [-20,20]; không có khóa khác.",
    ),
    [
      {
        input: { values: [4, 1] },
        output: [
          [4, 1],
          [1, 4],
        ],
      },
      { input: { values: [] }, output: [[]] },
      { input: { values: [7] }, output: [[7]] },
    ],
    t(
      "At each position, choose one value not already in the current path.",
      "Ở mỗi vị trí, chọn một giá trị chưa dùng trong đường hiện tại.",
    ),
    t(
      "Use a used-index array and backtrack until all values are placed. O(n*n!) time including output and O(n) recursion space.",
      "Dùng mảng đánh dấu chỉ số, quay lui đến khi đặt đủ giá trị. Thời gian gồm đầu ra O(n*n!), bộ nhớ đệ quy O(n).",
    ),
  ),
  q(
    "subsets-ii",
    "Tập con khác nhau khi có giá trị trùng",
    t(
      "Input {values} may contain duplicates. Return each different submultiset once, including empty, never using a value more times than it appears. Each result is nondecreasing; outer order is arbitrary.",
      "Đầu vào {values} có thể trùng. Trả mỗi đa tập con khác nhau một lần, gồm rỗng, không dùng giá trị quá số lần xuất hiện. Mỗi kết quả không giảm; thứ tự ngoài tùy ý.",
    ),
    t(
      "0..10 integer values in [-20,20]; no extra keys.",
      "Có 0..10 số nguyên trong [-20,20]; không có khóa khác.",
    ),
    [
      { input: { values: [1, 1] }, output: [[], [1], [1, 1]] },
      {
        input: { values: [2, 1, 2] },
        output: [[], [1], [2], [1, 2], [2, 2], [1, 2, 2]],
      },
      { input: { values: [] }, output: [[]] },
    ],
    t(
      "Equal candidates at the same recursion depth would repeat the same result.",
      "Ứng viên bằng nhau ở cùng độ sâu sẽ lặp cùng kết quả.",
    ),
    t(
      "Sort a copy, emit the current path and skip equal values at each loop depth. O(n*2^n) worst-case output work and O(n) recursion space.",
      "Sắp bản sao, ghi đường hiện tại, bỏ giá trị bằng nhau ở cùng vòng lặp đệ quy. Thời gian tạo kết quả xấu nhất O(n*2^n), bộ nhớ đệ quy O(n).",
    ),
  ),
  q(
    "combination-sum-ii",
    "Tổ hợp tổng đích không dùng lại vị trí",
    t(
      "Input {values,target} may have equal positive values. Each input occurrence can be used at most once. Return all different combinations summing to target, represented in nondecreasing order, with no duplicate combinations and arbitrary outer order. target=0 returns [[]].",
      "Đầu vào {values,target} có thể chứa giá trị dương trùng. Mỗi vị trí đầu vào được dùng tối đa một lần. Trả mọi tổ hợp khác nhau có tổng bằng target, viết không giảm, không lặp tổ hợp và thứ tự ngoài tùy ý. target=0 trả [[]].",
    ),
    t(
      "0..10 integer values in [1,30]; integer target in [0,30]; no extra keys.",
      "Có 0..10 số nguyên trong [1,30]; target nguyên trong [0,30]; không có khóa khác.",
    ),
    [
      {
        input: { values: [1, 1, 2, 3], target: 4 },
        output: [
          [1, 1, 2],
          [1, 3],
        ],
      },
      { input: { values: [], target: 0 }, output: [[]] },
      { input: { values: [5], target: 3 }, output: [] },
    ],
    t(
      "Advance past a chosen index, and skip equal values only among choices at the same depth.",
      "Đi qua chỉ số đã chọn, chỉ bỏ giá trị bằng nhau giữa các lựa chọn cùng độ sâu.",
    ),
    t(
      "Sort and backtrack with a start index and remaining target. Recurse from i+1 after taking i; skip equal alternatives in the current loop. O(n*2^n) worst-case time and O(n) recursion space.",
      "Sắp rồi quay lui bằng chỉ số bắt đầu và tổng còn thiếu. Sau khi lấy i, đệ quy từ i+1; bỏ lựa chọn bằng nhau trong vòng hiện tại. Thời gian xấu nhất O(n*2^n), bộ nhớ đệ quy O(n).",
    ),
  ),
  q(
    "permutations-ii",
    "Hoán vị khác nhau khi có giá trị trùng",
    t(
      "Input {values} may contain duplicates. Return every different permutation of all occurrences exactly once, in any outer order. Equal-valued occurrences are indistinguishable; empty input returns [[]].",
      "Đầu vào {values} có thể trùng. Trả mọi hoán vị khác nhau dùng đủ các lần xuất hiện đúng một lần, thứ tự ngoài tùy ý. Các lần xuất hiện bằng nhau không phân biệt; đầu vào rỗng trả [[]].",
    ),
    t(
      "0..6 integers in [-20,20]; no extra keys.",
      "Có 0..6 số nguyên trong [-20,20]; không có khóa khác.",
    ),
    [
      {
        input: { values: [2, 2, 1] },
        output: [
          [1, 2, 2],
          [2, 1, 2],
          [2, 2, 1],
        ],
      },
      { input: { values: [] }, output: [[]] },
      { input: { values: [3, 3] }, output: [[3, 3]] },
    ],
    t(
      "Choose a value by remaining multiplicity, rather than treating equal occurrences as different choices.",
      "Chọn giá trị theo số lần còn lại, thay vì xem phần tử bằng nhau là lựa chọn khác nhau.",
    ),
    t(
      "Maintain counts for distinct values, choose any positive count, decrement for recursion and restore afterward. O(n*P) output time for P distinct permutations, O(n) recursion space.",
      "Giữ số lần của từng giá trị khác nhau, chọn số lần dương, giảm khi đệ quy rồi khôi phục. Với P hoán vị khác nhau, thời gian xuất O(n*P), bộ nhớ đệ quy O(n).",
    ),
  ),
  p(
    "word-search",
    "Có đường đi ghép thành từ trên bảng",
    t(
      "Input {board,word}. Return whether word can be read along horizontal or vertical neighboring cells. A cell may appear at most once in one path; diagonal steps are forbidden. An empty board cannot contain the nonempty word.",
      "Đầu vào {board,word}. Trả về liệu có thể đọc word trên đường đi giữa các ô kề ngang hoặc dọc hay không. Mỗi ô tối đa một lần trong đường; không đi chéo. Bảng rỗng không chứa từ không rỗng.",
    ),
    t(
      "Rectangular board with 0..6 rows/columns, each cell one lowercase ASCII letter; word has 1..8 lowercase letters. Only stated keys.",
      "Bảng hình chữ nhật có 0..6 hàng/cột, mỗi ô một chữ ASCII thường; word có 1..8 chữ thường. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          board: [
            ["a", "b"],
            ["c", "d"],
          ],
          word: "aba",
        },
        output: false,
      },
      {
        input: {
          board: [
            ["a", "b"],
            ["c", "d"],
          ],
          word: "acdb",
        },
        output: true,
      },
      { input: { board: [], word: "a" }, output: false },
    ],
    t(
      "Mark cells only for the current search path and unmark when returning.",
      "Chỉ đánh dấu ô trong đường tìm hiện tại, bỏ dấu khi quay về.",
    ),
    t(
      "DFS from each matching start cell, matching one letter per step with path-local visited flags. For B cells and length L, worst-case O(B*4*3^(L-1)) time and O(B+L) space.",
      "DFS từ mỗi ô đầu khớp, mỗi bước khớp một chữ với đánh dấu riêng theo đường. Với B ô và độ dài L, thời gian xấu nhất O(B*4*3^(L-1)), bộ nhớ O(B+L).",
    ),
  ),
  q(
    "palindrome-partitioning",
    "Mọi cách chia chuỗi thành đoạn đối xứng",
    t(
      "Input {text}. Return every partition into nonempty contiguous palindromic substrings. Each partition's strings must concatenate to text in original order; outer order is arbitrary. Empty text has one empty partition, [].",
      "Đầu vào {text}. Trả mọi cách chia thành các đoạn liên tiếp không rỗng và đối xứng. Các đoạn trong mỗi cách phải nối lại thành text theo thứ tự gốc; thứ tự ngoài tùy ý. Chuỗi rỗng có một cách chia rỗng là [].",
    ),
    t(
      "text has 0..9 lowercase ASCII letters; no extra keys.",
      "text có 0..9 chữ ASCII thường; không có khóa khác.",
    ),
    [
      {
        input: { text: "aab" },
        output: [
          ["a", "a", "b"],
          ["aa", "b"],
        ],
      },
      { input: { text: "" }, output: [[]] },
      { input: { text: "aba" }, output: [["a", "b", "a"], ["aba"]] },
    ],
    t(
      "Precompute which substrings are palindromes, then choose the next cut.",
      "Tính trước đoạn nào đối xứng, rồi chọn điểm cắt tiếp.",
    ),
    t(
      "Use a palindrome table and backtrack over valid next segments. O(n²+n*2^n) worst-case time including output, O(n²+n) auxiliary space.",
      "Dùng bảng đối xứng, quay lui qua các đoạn tiếp hợp lệ. Thời gian xấu nhất gồm đầu ra O(n²+n*2^n), bộ nhớ phụ O(n²+n).",
    ),
  ),
  q(
    "restore-ip-addresses",
    "Đặt dấu chấm thành địa chỉ IPv4",
    t(
      "Input {digits}. Insert exactly three dots without deleting or reordering digits to form four decimal components in [0,255]. A component has no leading zeros unless it is exactly '0'. Return all distinct valid dotted addresses in any order; if impossible, return [].",
      "Đầu vào {digits}. Chèn đúng ba dấu chấm, không xóa hay đổi thứ tự chữ số, để tạo bốn phần thập phân trong [0,255]. Mỗi phần không có số 0 đầu trừ khi chính là '0'. Trả mọi địa chỉ hợp lệ khác nhau, thứ tự tùy ý; không có thì trả [].",
    ),
    t(
      "digits has 0..12 ASCII decimal digits; no extra keys.",
      "digits có 0..12 chữ số thập phân ASCII; không có khóa khác.",
    ),
    [
      { input: { digits: "010010" }, output: ["0.10.0.10", "0.100.1.0"] },
      { input: { digits: "255255255255" }, output: ["255.255.255.255"] },
      { input: { digits: "256256256256" }, output: [] },
    ],
    t(
      "Each component consumes one to three digits; remaining length limits later choices.",
      "Mỗi phần dùng một đến ba chữ số; độ dài còn lại giới hạn lựa chọn sau.",
    ),
    t(
      "Backtrack over four components, reject leading zeros and values above 255, and prune remaining lengths outside one-to-three digits per component. At most 3^4 component choices; O(1) search space under the fixed 12-digit bound, excluding output.",
      "Quay lui qua bốn phần, bỏ số 0 đầu và giá trị trên 255, cắt nhánh khi số chữ còn lại ngoài mức một đến ba mỗi phần. Tối đa 3^4 lựa chọn phần; miền tìm O(1) với giới hạn cố định 12 chữ số, chưa tính đầu ra.",
    ),
  ),
  q(
    "letter-combinations-of-a-phone-number",
    "Tổ hợp chữ từ phím điện thoại",
    t(
      "Input {digits} uses keys 2..9. Map 2=abc,3=def,4=ghi,5=jkl,6=mno,7=pqrs,8=tuv,9=wxyz. Return all strings formed by choosing one mapped letter per input digit, in any order, with no duplicates. Empty digits returns [].",
      "Đầu vào {digits} dùng phím 2..9. Ánh xạ 2=abc,3=def,4=ghi,5=jkl,6=mno,7=pqrs,8=tuv,9=wxyz. Trả mọi chuỗi chọn một chữ tương ứng mỗi chữ số, thứ tự tùy ý, không lặp. Digits rỗng trả [].",
    ),
    t(
      "digits has 0..5 characters from 2..9; no extra keys.",
      "digits có 0..5 ký tự thuộc 2..9; không có khóa khác.",
    ),
    [
      { input: { digits: "7" }, output: ["p", "q", "r", "s"] },
      {
        input: { digits: "24" },
        output: ["ag", "ah", "ai", "bg", "bh", "bi", "cg", "ch", "ci"],
      },
      { input: { digits: "" }, output: [] },
    ],
    t(
      "Extend every partial word with every letter of the next digit.",
      "Nối mỗi từ đang có với từng chữ của chữ số kế.",
    ),
    t(
      "Backtrack by digit position and append one mapped letter. For n digits and P results, time O(n*P), recursion O(n), excluding output.",
      "Quay lui theo vị trí chữ số, thêm một chữ ánh xạ. Với n chữ số và P kết quả, thời gian O(n*P), đệ quy O(n), chưa tính đầu ra.",
    ),
  ),
  p(
    "matchsticks-to-square",
    "Ghép mọi que thành hình vuông",
    t(
      "Input {sticks} gives positive stick lengths. Return whether all sticks can be assigned to four nonempty equal-sum sides of a square. Do not break sticks; each occurrence must be used exactly once. Fewer than four sticks, including empty, returns false.",
      "Đầu vào {sticks} cho độ dài que dương. Trả về liệu có thể chia mọi que vào bốn cạnh không rỗng cùng tổng để tạo hình vuông hay không. Không bẻ que; mỗi lần xuất hiện dùng đúng một lần. Ít hơn bốn que, kể cả rỗng, trả false.",
    ),
    t(
      "0..12 integer lengths in [1,1000000]; no extra keys.",
      "Có 0..12 độ dài nguyên trong [1,1000000]; không có khóa khác.",
    ),
    [
      { input: { sticks: [1, 1, 1, 5] }, output: false },
      { input: { sticks: [2, 2, 2, 2] }, output: true },
      { input: { sticks: [] }, output: false },
    ],
    t(
      "Place long sticks first, and avoid trying several sides with the same current sum.",
      "Đặt que dài trước, tránh thử nhiều cạnh đang cùng tổng.",
    ),
    t(
      "Check total divisibility and largest length, then backtrack into four target-sized buckets with equal-state pruning. Worst-case O(4^n) time, O(n) recursion space.",
      "Kiểm tra tổng chia hết và que dài nhất, rồi quay lui vào bốn nhóm bằng tổng đích, bỏ trạng thái cạnh bằng nhau. Thời gian xấu nhất O(4^n), bộ nhớ đệ quy O(n).",
    ),
  ),
  p(
    "splitting-a-string-into-descending-consecutive-values",
    "Chia chữ số thành dãy giảm đúng một",
    t(
      "Input {digits}. Return whether it can be split into at least two nonempty contiguous decimal pieces whose nonnegative integer values decrease by exactly 1 each time. Leading zeros are allowed in a piece. Use every digit in order and compare integer values exactly.",
      "Đầu vào {digits}. Trả về liệu có thể chia thành ít nhất hai đoạn thập phân liên tiếp không rỗng, có giá trị nguyên không âm giảm đúng 1 mỗi lần hay không. Mỗi đoạn được có số 0 đầu. Dùng đủ chữ số theo thứ tự, so giá trị nguyên chính xác.",
    ),
    t(
      "digits has 1..16 ASCII digits; no extra keys.",
      "digits có 1..16 chữ số ASCII; không có khóa khác.",
    ),
    [
      { input: { digits: "050403" }, output: true },
      { input: { digits: "1098" }, output: true },
      { input: { digits: "111" }, output: false },
    ],
    t(
      "After choosing the first piece, the next required numeric value is fixed.",
      "Sau khi chọn đoạn đầu, giá trị số cần tiếp theo đã cố định.",
    ),
    t(
      "Try each first cut, then build following pieces until they equal previous-1, pruning once larger. Use exact big-integer arithmetic. Exponential worst-case split search, O(n) path space under n<=16.",
      "Thử từng điểm cắt đầu, dựng đoạn tiếp đến khi bằng previous-1, cắt nhánh khi lớn hơn. Dùng số nguyên lớn chính xác. Tìm điểm cắt xấu nhất tăng theo hàm mũ, bộ nhớ đường O(n) với n<=16.",
    ),
  ),
  {
    ...p(
      "find-unique-binary-string",
      "Một chuỗi bit chưa có trong danh sách",
      t(
        "Input {words} contains n distinct binary strings, each exactly n bits. Return any n-bit binary string absent from words. Any missing string is accepted; there is no required lexicographic choice.",
        "Đầu vào {words} chứa n chuỗi bit khác nhau, mỗi chuỗi đúng n bit. Trả một chuỗi n bit bất kỳ chưa có trong words. Chấp nhận mọi chuỗi còn thiếu; không yêu cầu chọn theo thứ tự từ điển.",
      ),
      t(
        "n=words.length is in [1,12]; every word has length n and only 0/1; words are distinct. No extra keys.",
        "n=words.length trong [1,12]; mỗi từ dài n, chỉ có 0/1; các từ khác nhau. Không có khóa khác.",
      ),
      [
        { input: { words: ["00", "10"] }, output: "11" },
        { input: { words: ["1"] }, output: "0" },
        { input: { words: ["000", "111", "010"] }, output: "001" },
      ],
      t(
        "Make bit i different from bit i of input word i.",
        "Làm bit i khác bit i của từ đầu vào thứ i.",
      ),
      t(
        "Diagonalize by flipping words[i][i]. The answer differs from every input word at its own diagonal position. O(n) time and O(n) output space.",
        "Dùng đường chéo: lật words[i][i]. Kết quả khác mỗi từ đầu vào tại vị trí đường chéo riêng. Thời gian O(n), bộ nhớ đầu ra O(n).",
      ),
    ),
    comparison: "missing-binary-string-v1" as const,
  },
  p(
    "maximum-length-of-a-concatenated-string-with-unique-characters",
    "Nối chuỗi để mọi chữ khác nhau",
    t(
      "Input {words}. Select any subsequence of whole words and concatenate it in input order. Return the maximum length whose characters are all distinct, including within each chosen word. You may select none; empty words contribute zero.",
      "Đầu vào {words}. Chọn một dãy con các từ nguyên vẹn, nối theo thứ tự đầu vào. Trả độ dài lớn nhất sao cho mọi chữ đều khác nhau, kể cả trong từng từ được chọn. Có thể không chọn từ nào; từ rỗng góp độ dài 0.",
    ),
    t(
      "0..12 words, each 0..12 lowercase ASCII letters; no extra keys. Answer <=26.",
      "Có 0..12 từ, mỗi từ có 0..12 chữ ASCII thường; không có khóa khác. Kết quả <=26.",
    ),
    [
      { input: { words: ["ab", "bc"] }, output: 2 },
      { input: { words: ["aa", "bc"] }, output: 2 },
      { input: { words: [] }, output: 0 },
    ],
    t(
      "Represent each valid word by a 26-bit mask; overlapping masks cannot both be chosen.",
      "Biểu diễn mỗi từ hợp lệ bằng mặt nạ 26 bit; mặt nạ giao nhau không được cùng chọn.",
    ),
    t(
      "Discard internally repeated words and backtrack over compatible masks, tracking combined count. O(total characters+2^n) search work and O(n) path space.",
      "Bỏ từ tự lặp chữ, quay lui qua các mặt nạ tương thích, giữ tổng số chữ. Công tìm O(tổng số chữ+2^n), bộ nhớ đường O(n).",
    ),
  ),
  p(
    "partition-to-k-equal-sum-subsets",
    "Chia mọi số vào k nhóm cùng tổng",
    t(
      "Input {values,k}. Return whether every positive input occurrence can be placed into exactly k nonempty disjoint groups with equal sums. Each occurrence is used once; groups need not be contiguous.",
      "Đầu vào {values,k}. Trả về liệu có thể chia mọi lần xuất hiện dương vào đúng k nhóm không rỗng, không giao nhau và cùng tổng hay không. Mỗi phần tử dùng một lần; nhóm không cần liên tiếp.",
    ),
    t(
      "1..12 integer values in [1,1000000]; integer k in [1,values.length]; no extra keys.",
      "Có 1..12 giá trị nguyên trong [1,1000000]; k nguyên trong [1,values.length]; không có khóa khác.",
    ),
    [
      { input: { values: [1, 1, 1, 5], k: 4 }, output: false },
      { input: { values: [2, 1, 2, 1], k: 2 }, output: true },
      { input: { values: [9], k: 1 }, output: true },
    ],
    t(
      "Total divisibility is necessary but does not guarantee a packing.",
      "Tổng chia hết là cần nhưng chưa bảo đảm xếp được các nhóm.",
    ),
    t(
      "Sort descending, check target feasibility, then assign values to k sum buckets with identical-state pruning. Worst-case O(k^n) search time and O(n+k) auxiliary space.",
      "Sắp giảm dần, kiểm tra tổng đích, rồi gán số vào k nhóm tổng, bỏ trạng thái trùng. Thời gian tìm xấu nhất O(k^n), bộ nhớ phụ O(n+k).",
    ),
  ),
  q(
    "n-queens",
    "Mọi cách đặt n quân hậu",
    t(
      "Input {n}. Return the complete set of valid n-by-n boards with n queens, one per row and column, with no two sharing a diagonal. Each board is n strings of length n using Q for a queen and . otherwise, in row order. Boards may appear in any outer order; do not omit reflected or rotated solutions, and do not duplicate a board.",
      "Đầu vào {n}. Trả đầy đủ các bàn n-by-n hợp lệ có n hậu, mỗi hàng/cột một hậu, không hai hậu chung đường chéo. Mỗi bàn là n chuỗi dài n, Q là hậu, . là ô khác, theo thứ tự hàng. Thứ tự bàn tùy ý; không bỏ cách phản chiếu hay xoay, không lặp bàn.",
    ),
    t(
      "Integer n in [1,8]; no extra keys.",
      "n nguyên trong [1,8]; không có khóa khác.",
    ),
    [
      {
        input: { n: 4 },
        output: [
          [".Q..", "...Q", "Q...", "..Q."],
          ["..Q.", "Q...", "...Q", ".Q.."],
        ],
      },
      { input: { n: 1 }, output: [["Q"]] },
      { input: { n: 2 }, output: [] },
    ],
    t(
      "Track used columns and both diagonal directions while placing one queen per row.",
      "Theo dõi cột và hai hướng chéo đã dùng khi đặt mỗi hàng một hậu.",
    ),
    t(
      "Backtrack row by row with column/diagonal masks, emitting a board only after n placements. O(n!) search bound plus board serialization, O(n) recursion space excluding output.",
      "Quay lui theo hàng với mặt nạ cột/chéo, chỉ xuất bàn sau n lần đặt. Giới hạn tìm O(n!) cộng chi phí tạo bàn kết quả, bộ nhớ đệ quy O(n), chưa tính đầu ra.",
    ),
  ),
  p(
    "n-queens-ii",
    "Đếm mọi cách đặt n quân hậu",
    t(
      "Input {n}. Count all n-queen placements on an n-by-n board with one queen per row and column and no diagonal attack. Reflections and rotations count separately whenever their occupied cells differ.",
      "Đầu vào {n}. Đếm mọi cách đặt n hậu trên bàn n-by-n, mỗi hàng/cột một hậu, không tấn công chéo. Phản chiếu và xoay được tính riêng khi tập ô đặt khác nhau.",
    ),
    t(
      "Integer n in [1,9]; no extra keys.",
      "n nguyên trong [1,9]; không có khóa khác.",
    ),
    [
      { input: { n: 4 }, output: 2 },
      { input: { n: 1 }, output: 1 },
      { input: { n: 2 }, output: 0 },
    ],
    t(
      "Count complete row placements without storing full boards.",
      "Đếm cách đặt đủ hàng mà không cần lưu toàn bộ bàn.",
    ),
    t(
      "Use column and shifted diagonal bit masks to enumerate available columns for the next row, summing complete branches. O(n!) search bound and O(n) recursion space.",
      "Dùng mặt nạ cột và chéo đã dịch để liệt kê cột trống cho hàng tiếp, cộng nhánh hoàn chỉnh. Giới hạn tìm O(n!), bộ nhớ đệ quy O(n).",
    ),
  ),
  p(
    "insert-interval",
    "Chèn và hợp nhất một khoảng đóng",
    t(
      "Input {intervals,newInterval} uses closed intervals [start,end]. intervals is sorted by start and strictly disjoint, so previous end<next start. Insert newInterval and merge every overlap, including a shared endpoint. Return sorted disjoint closed intervals covering exactly the union. Consecutive integer endpoints with a gap, such as [0,1] and [2,3], do not overlap.",
      "Đầu vào {intervals,newInterval} dùng khoảng đóng [start,end]. intervals đã sắp theo start, tách rời nghiêm ngặt: end trước<start sau. Chèn newInterval, hợp mọi phần chồng nhau kể cả chung đầu mút. Trả khoảng đóng tách rời đã sắp phủ đúng hợp. Đầu mút nguyên kế nhau có khoảng hở như [0,1] và [2,3] không chồng nhau.",
    ),
    t(
      "0..1000 intervals; all endpoints integers in [-1000000,1000000], start<=end; input intervals sorted/disjoint. Only stated keys.",
      "Có 0..1000 khoảng; mọi đầu mút nguyên trong [-1000000,1000000], start<=end; khoảng đầu vào đã sắp/tách rời. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          intervals: [
            [-3, -1],
            [2, 4],
          ],
          newInterval: [-1, 2],
        },
        output: [[-3, 4]],
      },
      { input: { intervals: [], newInterval: [7, 7] }, output: [[7, 7]] },
      {
        input: {
          intervals: [
            [0, 1],
            [4, 5],
          ],
          newInterval: [2, 3],
        },
        output: [
          [0, 1],
          [2, 3],
          [4, 5],
        ],
      },
    ],
    t(
      "Separate intervals wholly before, overlapping, and wholly after the new range.",
      "Tách khoảng nằm hẳn trước, chồng lên và nằm hẳn sau khoảng mới.",
    ),
    t(
      "Append earlier intervals, grow the inserted bounds through overlaps, append it once, then append later intervals. O(n) time and O(n) output space.",
      "Thêm khoảng trước, mở rộng biên mới qua các khoảng chồng, thêm khoảng mới một lần rồi thêm phần sau. Thời gian O(n), bộ nhớ đầu ra O(n).",
    ),
  ),
  p(
    "merge-intervals",
    "Hợp các khoảng đóng chồng nhau",
    t(
      "Input {intervals} contains closed ranges in arbitrary order. Merge overlapping ranges, including shared endpoints, into sorted disjoint closed intervals covering the same union. Duplicates have no effect. Adjacent integer values alone do not make ranges overlap.",
      "Đầu vào {intervals} chứa khoảng đóng theo thứ tự tùy ý. Hợp khoảng chồng nhau, gồm chung đầu mút, thành khoảng đóng tách rời đã sắp phủ cùng hợp. Khoảng trùng không ảnh hưởng. Chỉ có giá trị nguyên kế nhau không làm khoảng chồng nhau.",
    ),
    t(
      "0..1000 intervals; integer endpoints in [-1000000,1000000], start<=end; no extra keys.",
      "Có 0..1000 khoảng; đầu mút nguyên trong [-1000000,1000000], start<=end; không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [5, 7],
            [1, 3],
            [3, 5],
          ],
        },
        output: [[1, 7]],
      },
      {
        input: {
          intervals: [
            [2, 2],
            [3, 3],
          ],
        },
        output: [
          [2, 2],
          [3, 3],
        ],
      },
      { input: { intervals: [] }, output: [] },
    ],
    t(
      "After sorting by start, only the last output interval can overlap the next interval.",
      "Sau khi sắp theo start, chỉ khoảng cuối đầu ra có thể chồng khoảng tiếp.",
    ),
    t(
      "Sort a copy and extend the last output end when next.start<=last.end; otherwise append a new interval. O(n log n) time and O(n) space.",
      "Sắp bản sao, mở rộng end cuối khi next.start<=last.end; nếu không thì thêm khoảng mới. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "non-overlapping-intervals",
    "Xóa ít khoảng nhất để không chồng",
    t(
      "Input {intervals} represents nonempty half-open intervals [start,end). Return the fewest occurrences to remove so remaining intervals do not overlap. A range ending exactly where another starts is compatible. Duplicate intervals are separate occurrences.",
      "Đầu vào {intervals} biểu diễn khoảng nửa mở không rỗng [start,end). Trả số lần xuất hiện ít nhất cần xóa để phần còn lại không chồng nhau. Khoảng kết thúc đúng nơi khoảng khác bắt đầu thì tương thích. Khoảng trùng là lần xuất hiện riêng.",
    ),
    t(
      "0..1000 intervals; integer -1000000<=start<end<=1000000; no extra keys.",
      "Có 0..1000 khoảng; start,end nguyên, -1000000<=start<end<=1000000; không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [0, 2],
            [2, 4],
          ],
        },
        output: 0,
      },
      {
        input: {
          intervals: [
            [0, 3],
            [1, 2],
            [2, 4],
          ],
        },
        output: 1,
      },
      { input: { intervals: [] }, output: 0 },
    ],
    t(
      "Keeping the earliest finishing compatible interval leaves the most room afterward.",
      "Giữ khoảng tương thích kết thúc sớm nhất để dành nhiều chỗ nhất cho phần sau.",
    ),
    t(
      "Sort by end, count intervals whose start>=last chosen end, and subtract kept count from n. O(n log n) time and O(n) copy space.",
      "Sắp theo end, đếm khoảng có start>=end đã chọn cuối, lấy n trừ số giữ. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "meeting-rooms",
    "Một người có dự đủ mọi cuộc họp",
    t(
      "Input {intervals} gives nonempty meeting times [start,end). Return whether one person can attend all meetings without overlap. A meeting may begin exactly when another ends; input order is arbitrary.",
      "Đầu vào {intervals} cho thời gian họp không rỗng [start,end). Trả về liệu một người có thể dự đủ mà không chồng giờ hay không. Họp được bắt đầu đúng lúc cuộc khác kết thúc; thứ tự đầu vào tùy ý.",
    ),
    t(
      "0..1000 intervals; integer -1000000<=start<end<=1000000; no extra keys.",
      "Có 0..1000 khoảng; start,end nguyên, -1000000<=start<end<=1000000; không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [0, 2],
            [2, 4],
          ],
        },
        output: true,
      },
      {
        input: {
          intervals: [
            [1, 4],
            [3, 5],
          ],
        },
        output: false,
      },
      { input: { intervals: [] }, output: true },
    ],
    t(
      "Sort by start and check whether each meeting starts before the previous one ends.",
      "Sắp theo giờ bắt đầu, kiểm tra cuộc kế có bắt đầu trước khi cuộc trước kết thúc không.",
    ),
    t(
      "Sort a copy and reject any adjacent pair with current.start<previous.end. O(n log n) time and O(n) copy space.",
      "Sắp bản sao, từ chối cặp kề có current.start<previous.end. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "meeting-rooms-ii",
    "Số phòng tối thiểu cho mọi cuộc họp",
    t(
      "Input {intervals} gives nonempty meeting times [start,end). Return the minimum rooms needed so overlapping meetings use different rooms. A room is available at its meeting's end time, including for a meeting starting at that exact time.",
      "Đầu vào {intervals} cho giờ họp không rỗng [start,end). Trả số phòng ít nhất để họp chồng giờ dùng phòng khác nhau. Phòng trống ngay tại giờ kết thúc, kể cả cuộc khác bắt đầu đúng lúc đó.",
    ),
    t(
      "0..1000 intervals; integer -1000000<=start<end<=1000000; no extra keys.",
      "Có 0..1000 khoảng; start,end nguyên, -1000000<=start<end<=1000000; không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [0, 2],
            [2, 4],
          ],
        },
        output: 1,
      },
      {
        input: {
          intervals: [
            [0, 4],
            [1, 3],
            [2, 5],
          ],
        },
        output: 3,
      },
      { input: { intervals: [] }, output: 0 },
    ],
    t(
      "At equal timestamps, release ending meetings before admitting starting meetings.",
      "Tại cùng thời điểm, giải phóng cuộc kết thúc trước khi nhận cuộc bắt đầu.",
    ),
    t(
      "Sort start/end events, processing negative end events before positive starts; track maximum concurrent count. O(n log n) time and O(n) space.",
      "Sắp sự kiện bắt đầu/kết thúc, xử lý sự kiện kết thúc âm trước bắt đầu dương; giữ số đồng thời lớn nhất. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "remove-covered-intervals",
    "Đếm khoảng không bị khoảng khác bao phủ",
    t(
      "Input {intervals} contains distinct nonempty closed ranges. A range [a,b] is covered if another [c,d] has c<=a and b<=d, allowing one shared endpoint. Return the number of ranges not covered by any other range.",
      "Đầu vào {intervals} chứa khoảng đóng không rỗng, khác nhau. [a,b] bị phủ nếu có khoảng khác [c,d] với c<=a và b<=d, được chung một đầu mút. Trả số khoảng không bị khoảng khác phủ.",
    ),
    t(
      "0..1000 distinct intervals; integer -1000000<=start<end<=1000000; no extra keys.",
      "Có 0..1000 khoảng khác nhau; start,end nguyên, -1000000<=start<end<=1000000; không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [1, 4],
            [1, 3],
          ],
        },
        output: 1,
      },
      {
        input: {
          intervals: [
            [0, 2],
            [1, 3],
          ],
        },
        output: 2,
      },
      { input: { intervals: [] }, output: 0 },
    ],
    t(
      "When starts tie, process the larger end first.",
      "Khi start bằng nhau, xử lý end lớn hơn trước.",
    ),
    t(
      "Sort by start ascending and end descending; count a new interval only when its end exceeds the largest end already seen. O(n log n) time and O(n) copy space.",
      "Sắp start tăng, end giảm; chỉ đếm khoảng mới khi end vượt end lớn nhất đã gặp. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "minimum-interval-to-include-each-query",
    "Khoảng ngắn nhất chứa từng điểm hỏi",
    t(
      "Input {intervals,queries} uses closed integer ranges. For each query point, return the smallest inclusive interval length end-start+1 among ranges containing it, or -1 if none. Preserve query order and repeated queries; ranges are not required to be disjoint.",
      "Đầu vào {intervals,queries} dùng khoảng nguyên đóng. Với mỗi điểm hỏi, trả độ dài tính cả hai đầu nhỏ nhất end-start+1 của khoảng chứa nó, hoặc -1 nếu không có. Giữ thứ tự và điểm hỏi lặp; khoảng không cần tách rời.",
    ),
    t(
      "0..1000 intervals and 0..1000 queries; integer endpoints/queries in [-1000000,1000000], start<=end. No extra keys.",
      "Có 0..1000 khoảng và 0..1000 điểm hỏi; đầu mút/điểm nguyên trong [-1000000,1000000], start<=end. Không có khóa khác.",
    ),
    [
      {
        input: {
          intervals: [
            [1, 4],
            [2, 2],
            [7, 9],
          ],
          queries: [2, 5, 8],
        },
        output: [1, -1, 3],
      },
      { input: { intervals: [[0, 0]], queries: [0, -1] }, output: [1, -1] },
      { input: { intervals: [], queries: [3] }, output: [-1] },
    ],
    t(
      "Process query points in sorted order while keeping eligible intervals in a length-priority heap.",
      "Xét điểm hỏi đã sắp, giữ khoảng phù hợp trong heap ưu tiên độ dài.",
    ),
    t(
      "Sort intervals by start and queries with their original indices. Add intervals that have started, discard heap roots ending before the query, and read the shortest root. O((n+q)log(n+q+1)) time and O(n+q) space.",
      "Sắp khoảng theo start và điểm hỏi kèm chỉ số gốc. Thêm khoảng đã bắt đầu, bỏ gốc heap kết thúc trước điểm hỏi, đọc gốc ngắn nhất. Thời gian O((n+q)log(n+q+1)), bộ nhớ O(n+q).",
    ),
  ),
  p(
    "data-stream-as-disjoint-intervals",
    "Tóm tắt luồng số nguyên thành khoảng rời",
    t(
      "Input {operations} starts with an empty integer set. {op:'add',value} inserts a value idempotently and returns null. {op:'getIntervals'} returns sorted maximal closed intervals of consecutive stored integers. Neighboring values such as 3 and 4 belong to one interval; gaps remain separate. Return one result per operation. This is a JSON state trace, not a class API.",
      "Đầu vào {operations} bắt đầu với tập số nguyên rỗng. {op:'add',value} thêm số, thêm lại không đổi và trả null. {op:'getIntervals'} trả khoảng đóng lớn nhất của các số nguyên liên tiếp đang lưu, đã sắp. Giá trị kề như 3 và 4 thuộc một khoảng; khoảng hở giữ tách. Trả một kết quả mỗi lệnh. Đây là vết trạng thái JSON, không phải API lớp.",
    ),
    t(
      "0..100 operations; integer add values in [0,1000]; only stated keys. This bound limits cumulative interval snapshots.",
      "Có 0..100 lệnh; value thêm nguyên trong [0,1000]; chỉ có khóa đã nêu. Giới hạn này chặn tổng kích thước các ảnh chụp khoảng.",
    ),
    [
      {
        input: {
          operations: [
            { op: "add", value: 3 },
            { op: "add", value: 4 },
            { op: "getIntervals" },
            { op: "add", value: 2 },
            { op: "getIntervals" },
            { op: "add", value: 3 },
            { op: "getIntervals" },
          ],
        },
        output: [null, null, [[3, 4]], null, [[2, 4]], null, [[2, 4]]],
      },
      { input: { operations: [{ op: "getIntervals" }] }, output: [[]] },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "A newly inserted value can extend a neighbor or bridge two intervals.",
      "Số mới có thể mở rộng khoảng bên cạnh hoặc nối hai khoảng.",
    ),
    t(
      "Maintain a sorted interval array. Binary-search the insertion position and merge touching integer neighbors; clone intervals for each query result. Array insertion/merging costs O(m), lookup O(log m), snapshot O(m), with O(m) live interval space.",
      "Giữ mảng khoảng đã sắp. Tìm nhị phân chỗ chèn, hợp các khoảng kề nhau theo số nguyên; sao chép khoảng cho từng kết quả hỏi. Chèn/hợp mảng O(m), tìm O(log m), xuất ảnh O(m), bộ nhớ khoảng đang lưu O(m).",
    ),
  ),
];
