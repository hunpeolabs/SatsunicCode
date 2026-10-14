import { algorithmProblem as p, text as t } from "./schema";
export const slidingWindow = [
  p(
    "best-time-to-buy-and-sell-stock",
    "Lợi nhuận của một lần mua bán",
    t(
      "Input {prices} lists a price for each day. Buy once and sell on a strictly later day, or make no trade. Return the largest possible nonnegative profit.",
      "Đầu vào {prices} cho giá theo từng ngày. Mua một lần rồi bán vào ngày muộn hơn, hoặc không giao dịch. Trả lợi nhuận không âm lớn nhất.",
    ),
    t(
      "0..1000 integer prices in [0,1000000].",
      "Có 0..1000 giá nguyên trong [0,1000000].",
    ),
    [
      { input: { prices: [7, 2, 5, 1, 4] }, output: 3 },
      { input: { prices: [4, 3, 1] }, output: 0 },
      { input: { prices: [] }, output: 0 },
    ],
    t(
      "Track the cheapest earlier day before considering a sale.",
      "Giữ giá thấp nhất của các ngày trước khi xét bán.",
    ),
    t(
      "Scan prices, updating the best sale profit and the minimum price seen. O(n) time and O(1) space.",
      "Duyệt giá, cập nhật lợi nhuận bán tốt nhất và giá thấp nhất đã gặp. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "contains-duplicate-ii",
    "Số trùng nằm đủ gần",
    t(
      "Input {values,k}. Return whether distinct indices i,j have equal values and |i-j|<=k. k=0 never permits distinct indices.",
      "Đầu vào {values,k}. Trả về liệu có hai chỉ số khác nhau i,j với giá trị bằng nhau và |i-j|<=k hay không. k=0 không cho phép hai chỉ số khác nhau.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; integer k in [0,1000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [0,1000].",
    ),
    [
      { input: { values: [4, 2, 4], k: 2 }, output: true },
      { input: { values: [4, 2, 4], k: 1 }, output: false },
      { input: { values: [1, 1], k: 0 }, output: false },
    ],
    t(
      "The most recent previous occurrence is the closest one.",
      "Lần xuất hiện trước gần nhất là lần có khoảng cách nhỏ nhất.",
    ),
    t(
      "Map each value to its latest index and compare the new distance before replacing it. Expected O(n) time and O(n) space.",
      "Ánh xạ từng giá trị đến chỉ số gần nhất, so khoảng cách mới trước khi ghi đè. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold",
    "Đếm cửa sổ đạt mức trung bình",
    t(
      "Input {values,k,threshold}. Count length-k contiguous subarrays whose arithmetic mean is at least threshold. Return 0 if no length-k window exists.",
      "Đầu vào {values,k,threshold}. Đếm các đoạn liên tiếp dài k có trung bình cộng ít nhất bằng threshold. Trả 0 nếu không có cửa sổ dài k.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; integer k in [1,1000]; integer threshold in [-1000000,1000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [1,1000]; threshold nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [1, 3, 5], k: 2, threshold: 3 }, output: 1 },
      { input: { values: [-2, 0], k: 2, threshold: -1 }, output: 1 },
      { input: { values: [], k: 1, threshold: 0 }, output: 0 },
    ],
    t(
      "Compare the sum with k*threshold to avoid dividing.",
      "So tổng với k*threshold để khỏi chia số thực.",
    ),
    t(
      "Maintain a rolling length-k sum, subtracting the departed value and adding the arriving one. O(n) time and O(1) space.",
      "Giữ tổng trượt dài k, trừ số rời cửa sổ và cộng số mới vào. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "longest-substring-without-repeating-characters",
    "Đoạn dài nhất không lặp ký tự",
    t(
      "Input {text}. Return the length of the longest contiguous substring with no repeated character. Spaces and punctuation count; character comparison is case-sensitive.",
      "Đầu vào {text}. Trả độ dài đoạn liên tiếp dài nhất không lặp ký tự. Tính cả khoảng trắng và dấu câu; phân biệt hoa thường.",
    ),
    t(
      "text has 0..1000 printable ASCII characters (codes 32..126).",
      "text có 0..1000 ký tự ASCII in được (mã 32..126).",
    ),
    [
      { input: { text: "abcaef" }, output: 5 },
      { input: { text: "AAa" }, output: 2 },
      { input: { text: "" }, output: 0 },
    ],
    t(
      "Move the left boundary past a character's previous occurrence inside the window.",
      "Dịch biên trái qua lần xuất hiện trước nằm trong cửa sổ.",
    ),
    t(
      "Track last indices and a left boundary that never moves backward. O(n) time and O(95) alphabet space.",
      "Giữ chỉ số cuối và biên trái không bao giờ lùi. Thời gian O(n), bộ nhớ bảng chữ O(95).",
    ),
  ),
  p(
    "longest-repeating-character-replacement",
    "Đoạn đồng nhất sau khi thay chữ",
    t(
      "Input {text,k}. You may replace at most k characters in a chosen substring with uppercase letters. Return the largest substring length that can become a single repeated letter.",
      "Đầu vào {text,k}. Được thay tối đa k ký tự của một đoạn con thành chữ hoa. Trả độ dài đoạn lớn nhất có thể trở thành một chữ lặp lại.",
    ),
    t(
      "text has 0..1000 uppercase ASCII letters; integer k in [0,1000].",
      "text có 0..1000 chữ cái ASCII hoa; k nguyên trong [0,1000].",
    ),
    [
      { input: { text: "AABA", k: 1 }, output: 4 },
      { input: { text: "ABCD", k: 0 }, output: 1 },
      { input: { text: "", k: 4 }, output: 0 },
    ],
    t(
      "A window needs its length minus its most frequent letter count replacements.",
      "Số chữ cần thay bằng độ dài cửa sổ trừ số lần xuất hiện của chữ nhiều nhất.",
    ),
    t(
      "Maintain a sliding letter-count window and the largest frequency seen while growing it. Shrink when window length minus that frequency exceeds k. O(n) time and O(26) space.",
      "Giữ cửa sổ đếm chữ và tần suất lớn nhất đã gặp khi mở rộng. Thu hẹp khi độ dài trừ tần suất đó vượt k. Thời gian O(n), bộ nhớ O(26).",
    ),
  ),
  p(
    "permutation-in-string",
    "Có cửa sổ là hoán vị của mẫu",
    t(
      "Input {text,pattern}. Return whether text contains a contiguous substring with exactly the same letter multiplicities as pattern. An empty pattern always matches.",
      "Đầu vào {text,pattern}. Trả về liệu text có đoạn liên tiếp chứa đúng các chữ và số lần xuất hiện như pattern hay không. Mẫu rỗng luôn khớp.",
    ),
    t(
      "text and pattern each have 0..1000 lowercase ASCII letters.",
      "text và pattern đều có 0..1000 chữ cái ASCII thường.",
    ),
    [
      { input: { text: "xxbacy", pattern: "abc" }, output: true },
      { input: { text: "abac", pattern: "aab" }, output: true },
      { input: { text: "", pattern: "a" }, output: false },
    ],
    t(
      "A matching window must have exactly pattern.length characters.",
      "Cửa sổ khớp phải có đúng pattern.length ký tự.",
    ),
    t(
      "Compare 26 letter counts while sliding a fixed-length window. O(text.length+pattern.length) time and O(26) space.",
      "So 26 bộ đếm chữ khi trượt cửa sổ có độ dài cố định. Thời gian O(text.length+pattern.length), bộ nhớ O(26).",
    ),
  ),
  p(
    "frequency-of-the-most-frequent-element",
    "Tăng số để có nhiều giá trị bằng nhau",
    t(
      "Input {values,k}. Each operation increases one chosen element by exactly 1; perform at most k operations. Return the largest achievable occurrence count of one value, or 0 for an empty array.",
      "Đầu vào {values,k}. Mỗi thao tác tăng một phần tử chọn được lên đúng 1; dùng tối đa k thao tác. Trả số lần xuất hiện lớn nhất có thể của một giá trị, hoặc 0 nếu mảng rỗng.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; integer k in [0,1000000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [0,1000000000].",
    ),
    [
      { input: { values: [1, 2, 4], k: 5 }, output: 3 },
      { input: { values: [1, 3, 3], k: 0 }, output: 2 },
      { input: { values: [], k: 7 }, output: 0 },
    ],
    t(
      "After sorting, raise a window to its rightmost value.",
      "Sau khi sắp xếp, nâng các số trong cửa sổ lên bằng số bên phải.",
    ),
    t(
      "Sort a copy and slide a window whose target*length minus sum is at most k. O(n log n) time and O(n) copy space.",
      "Sắp bản sao rồi trượt cửa sổ có target*length trừ tổng không vượt k. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "fruit-into-baskets",
    "Đoạn có tối đa hai loại quả",
    t(
      "Input {fruits} contains integer fruit-type labels in tree order. Choose one contiguous segment containing at most two distinct labels. Return its maximum possible length.",
      "Đầu vào {fruits} chứa mã nguyên của loại quả theo thứ tự cây. Chọn một đoạn liên tiếp có tối đa hai mã khác nhau. Trả độ dài lớn nhất có thể.",
    ),
    t(
      "0..1000 integer labels in [-1000000,1000000].",
      "Có 0..1000 mã nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { fruits: [1, 2, 1, 3, 3] }, output: 3 },
      { input: { fruits: [5, 5] }, output: 2 },
      { input: { fruits: [] }, output: 0 },
    ],
    t(
      "Shrink the left end whenever a third fruit type enters.",
      "Thu đầu trái khi có loại quả thứ ba đi vào.",
    ),
    t(
      "Maintain counts in a sliding window with at most two distinct types. O(n) time and O(1) bounded map space.",
      "Giữ số đếm trong cửa sổ có tối đa hai loại. Thời gian O(n), bộ nhớ bảng bị chặn O(1).",
    ),
  ),
  p(
    "maximum-number-of-vowels-in-a-substring-of-given-length",
    "Cửa sổ có nhiều nguyên âm nhất",
    t(
      "Input {text,k}. Among all length-k contiguous substrings, return the greatest count of vowels a,e,i,o,u. Return 0 when k exceeds the text length.",
      "Đầu vào {text,k}. Trong các đoạn liên tiếp dài k, trả số nguyên âm a,e,i,o,u nhiều nhất. Trả 0 nếu k vượt độ dài chuỗi.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters; integer k in [1,1000].",
      "text có 0..1000 chữ cái ASCII thường; k nguyên trong [1,1000].",
    ),
    [
      { input: { text: "aezzio", k: 3 }, output: 2 },
      { input: { text: "bcdf", k: 2 }, output: 0 },
      { input: { text: "a", k: 2 }, output: 0 },
    ],
    t(
      "A fixed-size window only changes the arriving and departing letters.",
      "Cửa sổ cố định chỉ thay chữ đi vào và đi ra.",
    ),
    t(
      "Roll a vowel count over length-k windows and retain the maximum. O(n) time and O(1) space.",
      "Trượt bộ đếm nguyên âm qua các cửa sổ dài k và giữ lớn nhất. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "minimum-number-of-flips-to-make-the-binary-string-alternating",
    "Xoay và lật để bit xen kẽ",
    t(
      "Input {bits}. Rotate left any number of times at no cost, then flip chosen bits individually. Return the fewest flips needed to obtain an alternating string, with adjacent bits different. Empty and one-character strings need 0 flips.",
      "Đầu vào {bits}. Xoay trái tùy lần không tốn phí rồi lật từng bit chọn được. Trả số lần lật ít nhất để được chuỗi xen kẽ, hai bit kề nhau khác nhau. Chuỗi rỗng hoặc một ký tự cần 0 lần lật.",
    ),
    t("bits has 0..1000 characters 0 or 1.", "bits có 0..1000 ký tự 0 hoặc 1."),
    [
      { input: { bits: "001" }, output: 0 },
      { input: { bits: "111" }, output: 1 },
      { input: { bits: "" }, output: 0 },
    ],
    t(
      "Every rotation is a length-n window of bits concatenated with itself.",
      "Mỗi phép xoay là một cửa sổ dài n trong bits nối với chính nó.",
    ),
    t(
      "Slide a length-n window over the doubled string, tracking mismatches to both alternating patterns. O(n) time and O(1) auxiliary space by modular access.",
      "Trượt cửa sổ dài n qua chuỗi nhân đôi, đếm số lệch với cả hai mẫu xen kẽ. Thời gian O(n), bộ nhớ phụ O(1) nhờ truy cập lấy dư.",
    ),
  ),
  p(
    "minimum-size-subarray-sum",
    "Đoạn ngắn nhất đạt tổng mục tiêu",
    t(
      "Input {values,target}, with positive values. Return the shortest nonempty contiguous subarray length whose sum is at least target, or 0 if no such subarray exists.",
      "Đầu vào {values,target}, mọi giá trị dương. Trả độ dài đoạn liên tiếp không rỗng ngắn nhất có tổng ít nhất target, hoặc 0 nếu không có.",
    ),
    t(
      "0..1000 integer values in [1,1000000]; integer target in [1,1000000000].",
      "Có 0..1000 số nguyên trong [1,1000000]; target nguyên trong [1,1000000000].",
    ),
    [
      { input: { values: [2, 3, 1, 2, 4, 3], target: 7 }, output: 2 },
      { input: { values: [1, 1], target: 3 }, output: 0 },
      { input: { values: [], target: 1 }, output: 0 },
    ],
    t(
      "Positive values let a sufficient window shrink from the left.",
      "Các số dương cho phép thu cửa sổ đủ tổng từ bên trái.",
    ),
    t(
      "Expand the right boundary, then repeatedly shrink while the sum reaches target. O(n) time and O(1) space.",
      "Mở biên phải rồi liên tục thu lại khi tổng còn đạt target. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "find-k-closest-elements",
    "Chọn k số gần x nhất",
    t(
      "Input {values,k,x}, with values sorted non-decreasingly. Select k elements by increasing absolute distance to x, breaking distance ties by the smaller value. Duplicates count separately. Return the selected values sorted ascending.",
      "Đầu vào {values,k,x}, values đã tăng không giảm. Chọn k phần tử theo khoảng cách tuyệt đối đến x tăng dần, hòa thì ưu tiên số nhỏ hơn. Các lần xuất hiện trùng được tính riêng. Trả các số đã chọn theo thứ tự tăng.",
    ),
    t(
      "0..1000 sorted integers in [-1000000,1000000]; integer k in [0,values.length]; integer x in [-1000000,1000000].",
      "Có 0..1000 số nguyên đã sắp trong [-1000000,1000000]; k nguyên trong [0,values.length]; x nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [1, 2, 4, 5], k: 2, x: 3 }, output: [2, 4] },
      { input: { values: [1, 2, 3, 4], k: 2, x: 3 }, output: [2, 3] },
      { input: { values: [], k: 0, x: 0 }, output: [] },
    ],
    t(
      "The selected values form a consecutive sorted window.",
      "Các số được chọn tạo thành cửa sổ liên tiếp trong mảng đã sắp.",
    ),
    t(
      "Binary search the start of a length-k window by comparing the two excluded edge distances. O(log(n-k+1)+k) time and O(k) result space.",
      "Tìm nhị phân đầu cửa sổ dài k bằng cách so khoảng cách ở hai biên loại bỏ. Thời gian O(log(n-k+1)+k), bộ nhớ kết quả O(k).",
    ),
  ),
  p(
    "minimum-operations-to-reduce-x-to-zero",
    "Bỏ hai đầu để tổng bằng x",
    t(
      "Input {values,x}, with positive values. Each operation removes either the first or last remaining element and subtracts it from x. Return the fewest operations to reach exactly 0, or -1 if impossible. Starting at x=0 needs 0 operations.",
      "Đầu vào {values,x}, mọi giá trị dương. Mỗi lần bỏ phần tử đầu hoặc cuối còn lại và trừ khỏi x. Trả số lần ít nhất để x đúng bằng 0, hoặc -1 nếu không thể. x=0 ban đầu cần 0 lần.",
    ),
    t(
      "0..1000 integers in [1,1000000]; integer x in [0,1000000000].",
      "Có 0..1000 số nguyên trong [1,1000000]; x nguyên trong [0,1000000000].",
    ),
    [
      { input: { values: [1, 1, 4, 2, 3], x: 5 }, output: 2 },
      { input: { values: [3, 3], x: 5 }, output: -1 },
      { input: { values: [], x: 0 }, output: 0 },
    ],
    t(
      "Keep the longest middle subarray with sum total-x.",
      "Giữ đoạn giữa dài nhất có tổng bằng tổng mảng trừ x.",
    ),
    t(
      "Use a positive-value sliding window to find the longest remaining middle with sum total-x; an empty middle is permitted. Return n minus its length. O(n) time and O(1) space.",
      "Dùng cửa sổ số dương tìm đoạn giữa còn lại dài nhất có tổng total-x; được giữ đoạn rỗng. Trả n trừ độ dài đó. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "minimum-window-substring",
    "Cửa sổ ngắn nhất chứa đủ mẫu",
    t(
      "Input {text,pattern}. Return the shortest contiguous substring of text containing every pattern character with at least its required multiplicity. Order is irrelevant; comparison is case-sensitive. Break length ties by earliest start. Return '' if impossible or pattern is empty.",
      "Đầu vào {text,pattern}. Trả đoạn liên tiếp ngắn nhất của text chứa mọi ký tự của pattern với đủ số lần yêu cầu. Không cần cùng thứ tự; phân biệt hoa thường. Hòa độ dài thì chọn bắt đầu sớm nhất. Trả '' nếu không thể hoặc mẫu rỗng.",
    ),
    t(
      "text and pattern each have 0..1000 printable ASCII characters (codes 32..126).",
      "text và pattern đều có 0..1000 ký tự ASCII in được (mã 32..126).",
    ),
    [
      { input: { text: "zzabca", pattern: "aa" }, output: "abca" },
      { input: { text: "abxxba", pattern: "ab" }, output: "ab" },
      { input: { text: "a", pattern: "aa" }, output: "" },
    ],
    t(
      "Count how many required character occurrences remain missing.",
      "Đếm còn thiếu bao nhiêu lần xuất hiện của ký tự cần có.",
    ),
    t(
      "Expand until all required occurrences are present, then shrink while valid and record strict length improvements. O(text.length+pattern.length) time and O(95) alphabet space.",
      "Mở rộng đến khi đủ mọi lần xuất hiện cần có, rồi thu khi còn hợp lệ và chỉ ghi khi độ dài giảm hẳn. Thời gian O(text.length+pattern.length), bộ nhớ bảng chữ O(95).",
    ),
  ),
  p(
    "sliding-window-maximum",
    "Giá trị lớn nhất trong mỗi cửa sổ",
    t(
      "Input {values,k}. Return the maximum value of each length-k contiguous window, from left to right. Return [] if k exceeds the array length.",
      "Đầu vào {values,k}. Trả giá trị lớn nhất của mỗi cửa sổ liên tiếp dài k, từ trái sang phải. Trả [] nếu k vượt độ dài mảng.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; integer k in [1,1000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [1,1000].",
    ),
    [
      { input: { values: [1, 3, -1, 2, 5], k: 3 }, output: [3, 3, 5] },
      { input: { values: [-2, -1], k: 1 }, output: [-2, -1] },
      { input: { values: [], k: 1 }, output: [] },
    ],
    t(
      "Keep candidate maximum indices in decreasing value order and discard expired indices.",
      "Giữ chỉ số ứng viên theo giá trị giảm dần, bỏ các chỉ số đã ra khỏi cửa sổ.",
    ),
    t(
      "Maintain a monotonic deque of indices, removing smaller tail values and expired heads. O(n) time and O(k) auxiliary space besides output.",
      "Giữ deque đơn điệu chứa chỉ số, bỏ số nhỏ ở đuôi và chỉ số hết hạn ở đầu. Thời gian O(n), bộ nhớ phụ O(k) ngoài kết quả.",
    ),
  ),
];
