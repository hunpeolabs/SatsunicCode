import { algorithmProblem as p, text as t } from "./schema";
// Original JSON contracts; no mutation of inputs, publication or runtime qualification.
const numbers = t(
  "0..1000 integer values in [-1000000,1000000].",
  "Có 0..1000 số nguyên trong [-1000000,1000000].",
);
export const twoPointers = [
  p(
    "valid-palindrome",
    "Đối xứng khi chỉ giữ chữ và số",
    t(
      "Input {text}. Keep only ASCII letters and digits, ignoring letter case. Return whether the resulting character sequence reads the same forward and backward. An empty sequence is a palindrome.",
      "Đầu vào {text}. Chỉ giữ chữ cái và chữ số ASCII, không phân biệt hoa thường. Trả về liệu dãy còn lại đọc xuôi và ngược giống nhau hay không. Dãy rỗng là đối xứng.",
    ),
    t(
      "text has 0..1000 printable ASCII characters (codes 32..126).",
      "text có 0..1000 ký tự ASCII in được (mã 32..126).",
    ),
    [
      { input: { text: "Ab, ba!" }, output: true },
      { input: { text: "ab12" }, output: false },
      { input: { text: "!? " }, output: true },
    ],
    t(
      "Advance both ends past characters that do not count.",
      "Bỏ qua ký tự không được tính ở cả hai đầu.",
    ),
    t(
      "Use two pointers, skipping non-alphanumeric characters and comparing lowercase letters. O(n) time and O(1) auxiliary space.",
      "Dùng hai con trỏ, bỏ ký tự không phải chữ hoặc số rồi so sánh dạng chữ thường. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "valid-palindrome-ii",
    "Đối xứng khi xóa tối đa một chữ",
    t(
      "Input {text}. Return whether deleting at most one character makes the whole string a palindrome. All remaining characters count; no reordering is allowed.",
      "Đầu vào {text}. Trả về liệu xóa tối đa một ký tự có làm toàn bộ chuỗi đối xứng hay không. Tính mọi ký tự còn lại và không được đổi thứ tự.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters.",
      "text có 0..1000 chữ cái ASCII thường.",
    ),
    [
      { input: { text: "abca" }, output: true },
      { input: { text: "abc" }, output: false },
      { input: { text: "" }, output: true },
    ],
    t(
      "At the first mismatch, try deleting either of its two characters.",
      "Ở cặp lệch đầu tiên, thử bỏ một trong hai ký tự.",
    ),
    t(
      "Move inward while characters match. At one mismatch, check each remaining interval after skipping one end. O(n) time and O(1) space.",
      "Tiến vào giữa khi hai chữ khớp. Khi lệch, kiểm tra hai đoạn còn lại sau khi bỏ từng đầu. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "minimum-difference-between-highest-and-lowest-of-k-scores",
    "Chọn nhóm điểm ít chênh nhất",
    t(
      "Input {scores,k}. Select exactly k distinct indices. Return the smallest possible difference between the highest and lowest selected scores.",
      "Đầu vào {scores,k}. Chọn đúng k chỉ số khác nhau. Trả độ chênh nhỏ nhất có thể giữa điểm cao nhất và thấp nhất trong nhóm.",
    ),
    t(
      "scores has 1..1000 integers in [-1000000,1000000]; integer k is 1..scores.length.",
      "scores có 1..1000 số nguyên trong [-1000000,1000000]; k nguyên từ 1 đến scores.length.",
    ),
    [
      { input: { scores: [8, 1, 5, 3], k: 2 }, output: 2 },
      { input: { scores: [-4, 6], k: 1 }, output: 0 },
      { input: { scores: [2, 2, 2], k: 3 }, output: 0 },
    ],
    t(
      "After sorting, an optimal group can be a consecutive window.",
      "Sau khi sắp xếp, có thể chọn nhóm tối ưu là một cửa sổ liên tiếp.",
    ),
    t(
      "Sort a copy and minimize sorted[i+k-1]-sorted[i] across all length-k windows. O(n log n) time and O(n) copy space.",
      "Sắp bản sao rồi lấy nhỏ nhất của sorted[i+k-1]-sorted[i] trên các cửa sổ dài k. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "merge-strings-alternately",
    "Xen kẽ hai chuỗi",
    t(
      "Input {a,b}. Build a new string by taking one character from a, then one from b, repeatedly. Append the unused suffix of the longer string in its original order.",
      "Đầu vào {a,b}. Tạo chuỗi mới bằng cách lấy một chữ từ a rồi một chữ từ b, lặp lại. Nối phần đuôi chưa dùng của chuỗi dài hơn theo thứ tự cũ.",
    ),
    t(
      "a and b each have 0..1000 lowercase ASCII letters.",
      "a và b đều có 0..1000 chữ cái ASCII thường.",
    ),
    [
      { input: { a: "abc", b: "xy" }, output: "axbyc" },
      { input: { a: "a", b: "xyz" }, output: "axyz" },
      { input: { a: "", b: "" }, output: "" },
    ],
    t(
      "Advance one index in each string when its character is available.",
      "Tiến chỉ số của từng chuỗi khi còn ký tự.",
    ),
    t(
      "Append available characters at each shared index. O(a.length+b.length) time and output-sized space.",
      "Nối các ký tự còn có ở từng chỉ số chung. Thời gian O(a.length+b.length), bộ nhớ theo kết quả.",
    ),
  ),
  p(
    "reverse-string",
    "Đảo thứ tự ký tự",
    t(
      "Input {text}. Return a new string containing all characters in reverse order. Preserve every character, including spaces and punctuation.",
      "Đầu vào {text}. Trả chuỗi mới gồm mọi ký tự theo thứ tự ngược. Giữ mọi ký tự, kể cả khoảng trắng và dấu câu.",
    ),
    t(
      "text has 0..1000 printable ASCII characters (codes 32..126).",
      "text có 0..1000 ký tự ASCII in được (mã 32..126).",
    ),
    [
      { input: { text: "ab!" }, output: "!ba" },
      { input: { text: "a b" }, output: "b a" },
      { input: { text: "" }, output: "" },
    ],
    t(
      "Swap mirrored positions in a character-array copy.",
      "Đổi các vị trí đối xứng trong bản sao mảng ký tự.",
    ),
    t(
      "Swap from both ends toward the center, then join. O(n) time and O(n) result/copy space.",
      "Đổi từ hai đầu vào giữa rồi ghép lại. Thời gian O(n), bộ nhớ kết quả và bản sao O(n).",
    ),
  ),
  p(
    "merge-sorted-array",
    "Trộn hai mảng đã sắp",
    t(
      "Input {a,b}, two non-decreasing arrays. Return a new non-decreasing array containing every element from both, with all duplicates retained. Neither input has spare placeholder slots.",
      "Đầu vào {a,b} là hai mảng tăng không giảm. Trả mảng mới tăng không giảm chứa mọi phần tử của cả hai, giữ tất cả số trùng. Đầu vào không có ô đệm.",
    ),
    t(
      "Each array has 0..1000 integers in [-1000000,1000000], already in non-decreasing order.",
      "Mỗi mảng có 0..1000 số nguyên trong [-1000000,1000000], đã tăng không giảm.",
    ),
    [
      { input: { a: [1, 3, 3], b: [2, 3] }, output: [1, 2, 3, 3, 3] },
      { input: { a: [], b: [-1] }, output: [-1] },
      { input: { a: [], b: [] }, output: [] },
    ],
    t(
      "Compare the next unused value from each array.",
      "So sánh phần tử chưa dùng tiếp theo của từng mảng.",
    ),
    t(
      "Merge with two indices and append the remaining suffix when one input ends. O(a.length+b.length) time and output-sized space.",
      "Trộn bằng hai chỉ số, nối phần còn lại khi một mảng hết. Thời gian O(a.length+b.length), bộ nhớ theo kết quả.",
    ),
  ),
  p(
    "move-zeroes",
    "Chuyển số 0 về cuối",
    t(
      "Input {values}. Return a new array with all nonzero elements in their original relative order followed by all zero elements. Preserve length and multiplicities.",
      "Đầu vào {values}. Trả mảng mới gồm các số khác 0 theo thứ tự tương đối cũ, sau đó là mọi số 0. Giữ nguyên độ dài và số lần xuất hiện.",
    ),
    numbers,
    [
      { input: { values: [0, 3, 0, 2] }, output: [3, 2, 0, 0] },
      { input: { values: [0, 0] }, output: [0, 0] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Write each nonzero value into the next free output slot.",
      "Ghi mỗi số khác 0 vào ô kết quả trống tiếp theo.",
    ),
    t(
      "Copy nonzero values forward and fill the remaining slots with zeros. O(n) time and O(1) auxiliary space besides the returned array.",
      "Ghi các số khác 0 lên trước rồi điền 0 vào các ô còn lại. Thời gian O(n), bộ nhớ phụ O(1) ngoài mảng kết quả.",
    ),
  ),
  p(
    "remove-duplicates-from-sorted-array",
    "Giữ một bản của mỗi số",
    t(
      "Input {values}, sorted non-decreasingly. Return a new sorted array containing each distinct value exactly once; preserve the input.",
      "Đầu vào {values} đã tăng không giảm. Trả mảng mới đã sắp chứa đúng một bản của mỗi giá trị; giữ nguyên đầu vào.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000], sorted non-decreasingly.",
      "Có 0..1000 số nguyên trong [-1000000,1000000], đã tăng không giảm.",
    ),
    [
      { input: { values: [1, 1, 2, 2, 3] }, output: [1, 2, 3] },
      { input: { values: [-1, -1] }, output: [-1] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Equal values form consecutive runs.",
      "Các giá trị bằng nhau nằm thành dãy liên tiếp.",
    ),
    t(
      "Append only the first element of each run. O(n) time and output-sized space.",
      "Chỉ nối phần tử đầu của mỗi dãy bằng nhau. Thời gian O(n), bộ nhớ theo kết quả.",
    ),
  ),
  p(
    "remove-duplicates-from-sorted-array-ii",
    "Giữ tối đa hai bản của mỗi số",
    t(
      "Input {values}, sorted non-decreasingly. Return a new sorted array retaining at most two occurrences of each value, with the other occurrences removed.",
      "Đầu vào {values} đã tăng không giảm. Trả mảng mới đã sắp, giữ tối đa hai lần xuất hiện của mỗi giá trị và bỏ các lần còn lại.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000], sorted non-decreasingly.",
      "Có 0..1000 số nguyên trong [-1000000,1000000], đã tăng không giảm.",
    ),
    [
      { input: { values: [1, 1, 1, 2, 2, 3] }, output: [1, 1, 2, 2, 3] },
      { input: { values: [4, 4, 4, 4] }, output: [4, 4] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "The value two output positions behind reveals whether two copies already exist.",
      "Giá trị cách hai ô trong kết quả cho biết đã giữ đủ hai bản chưa.",
    ),
    t(
      "Append when fewer than two output values exist or the value differs from output[length-2]. O(n) time and output-sized space.",
      "Nối nếu kết quả chưa có hai phần tử hoặc số hiện tại khác output[length-2]. Thời gian O(n), bộ nhớ theo kết quả.",
    ),
  ),
  p(
    "two-sum-ii-input-array-is-sorted",
    "Cặp tổng trong mảng đã sắp",
    t(
      "Input {values,target}, with values sorted non-decreasingly. Return zero-based indices [i,j] with i<j and values[i]+values[j]=target. If several pairs exist, choose the lexicographically smallest index pair (smallest i, then smallest j). Return null if none.",
      "Đầu vào {values,target}, values đã tăng không giảm. Trả chỉ số từ 0 [i,j] với i<j và values[i]+values[j]=target. Nếu có nhiều cặp, chọn cặp chỉ số nhỏ nhất theo thứ tự từ điển (i nhỏ nhất rồi j nhỏ nhất). Không có thì trả null.",
    ),
    t(
      "0..1000 sorted integers in [-1000000,1000000]; integer target in [-2000000,2000000].",
      "Có 0..1000 số nguyên đã sắp trong [-1000000,1000000]; target nguyên trong [-2000000,2000000].",
    ),
    [
      { input: { values: [1, 2, 2, 4], target: 4 }, output: [1, 2] },
      { input: { values: [1, 4, 4, 9], target: 5 }, output: [0, 1] },
      { input: { values: [], target: 0 }, output: null },
    ],
    t(
      "Move the low or high end according to the sum; handle duplicate high values at a match.",
      "Dịch đầu thấp hoặc cao theo tổng; khi khớp, xử lý các số trùng phía cao.",
    ),
    t(
      "Scan with two pointers. On a match, move the high pointer left across equal values without crossing low, then return. O(n) time and O(1) auxiliary space.",
      "Duyệt bằng hai con trỏ. Khi khớp, dịch con trỏ cao sang trái qua các giá trị bằng nhau nhưng không vượt đầu thấp rồi trả cặp. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "3sum",
    "Bộ ba có tổng bằng 0",
    t(
      "Input {values}. Return every distinct value triple [a,b,c] with a<=b<=c and a+b+c=0 that can be chosen from three distinct indices. Sort triples lexicographically; index multiplicity matters but duplicate triples appear once.",
      "Đầu vào {values}. Trả mọi bộ ba giá trị khác nhau [a,b,c] với a<=b<=c, a+b+c=0, chọn được từ ba chỉ số khác nhau. Sắp các bộ theo thứ tự từ điển; cần đủ số lần xuất hiện nhưng mỗi bộ chỉ xuất hiện một lần.",
    ),
    t(
      "0..100 integers in [-1000000,1000000].",
      "Có 0..100 số nguyên trong [-1000000,1000000].",
    ),
    [
      {
        input: { values: [-2, 0, 1, 1, 2] },
        output: [
          [-2, 0, 2],
          [-2, 1, 1],
        ],
      },
      { input: { values: [0, 0, 0, 0] }, output: [[0, 0, 0]] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Sort, fix the first value, and search the remaining pair with two pointers.",
      "Sắp xếp, cố định số đầu rồi tìm cặp còn lại bằng hai con trỏ.",
    ),
    t(
      "For each distinct first value, scan a two-pointer pair and skip duplicate values after each match. O(n^2) time and O(n) sorting-copy space plus results.",
      "Với mỗi số đầu khác nhau, duyệt cặp bằng hai con trỏ và bỏ giá trị trùng sau khi khớp. Thời gian O(n^2), bộ nhớ bản sao sắp xếp O(n) ngoài kết quả.",
    ),
  ),
  p(
    "4sum",
    "Bộ bốn có tổng cho trước",
    t(
      "Input {values,target}. Return each distinct sorted value quadruple using four distinct indices whose sum equals target. Return quadruples in lexicographic order; do not repeat equivalent quadruples.",
      "Đầu vào {values,target}. Trả mỗi bộ bốn giá trị đã sắp khác nhau, lấy từ bốn chỉ số khác nhau và có tổng bằng target. Sắp các bộ theo thứ tự từ điển, không lặp bộ tương đương.",
    ),
    t(
      "0..40 integers in [-1000000,1000000]; integer target in [-4000000,4000000].",
      "Có 0..40 số nguyên trong [-1000000,1000000]; target nguyên trong [-4000000,4000000].",
    ),
    [
      {
        input: { values: [-2, -1, 0, 0, 1, 2], target: 0 },
        output: [
          [-2, -1, 1, 2],
          [-2, 0, 0, 2],
          [-1, 0, 0, 1],
        ],
      },
      { input: { values: [2, 2, 2, 2, 2], target: 8 }, output: [[2, 2, 2, 2]] },
      { input: { values: [], target: 0 }, output: [] },
    ],
    t(
      "Fix two sorted values, then search a pair while skipping duplicate choices.",
      "Cố định hai giá trị đã sắp rồi tìm cặp, bỏ các lựa chọn trùng.",
    ),
    t(
      "Sort a copy, use two fixed indices and a two-pointer pair, skipping equal fixed values and matched pair values. O(n^3) time and O(n) copy space plus results.",
      "Sắp bản sao, dùng hai chỉ số cố định cùng một cặp hai con trỏ, bỏ số cố định bằng nhau và số trùng sau khi khớp. Thời gian O(n^3), bộ nhớ bản sao O(n) ngoài kết quả.",
    ),
  ),
  p(
    "container-with-most-water",
    "Hai vách chứa nhiều nước nhất",
    t(
      "Input {heights}. Walls stand at consecutive integer positions with the given heights. Choose two different positions i<j; their container holds (j-i)*min(heights[i],heights[j]). Return the largest area, or 0 with fewer than two positions.",
      "Đầu vào {heights}. Các vách ở vị trí nguyên liên tiếp có chiều cao tương ứng. Chọn i<j; sức chứa là (j-i)*min(heights[i],heights[j]). Trả diện tích lớn nhất, hoặc 0 nếu chưa đủ hai vị trí.",
    ),
    t(
      "0..1000 integer heights in [0,1000000].",
      "Có 0..1000 chiều cao nguyên trong [0,1000000].",
    ),
    [
      { input: { heights: [3, 1, 3] }, output: 6 },
      { input: { heights: [5] }, output: 0 },
      { input: { heights: [0, 0] }, output: 0 },
    ],
    t(
      "Moving the taller end cannot help while the shorter end remains fixed.",
      "Dịch đầu cao hơn không có lợi khi đầu thấp vẫn cố định.",
    ),
    t(
      "Evaluate the two ends and move the shorter one inward. O(n) time and O(1) space.",
      "Tính sức chứa ở hai đầu rồi dịch đầu thấp vào trong. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "number-of-subsequences-that-satisfy-the-given-sum-condition",
    "Đếm dãy con thỏa tổng hai đầu giá trị",
    t(
      "Input {values,target}. Count nonempty subsequences for which minimum value plus maximum value is at most target. A subsequence chooses distinct indices in original order; different index selections count separately, even with equal values. Return the count modulo 1000000007.",
      "Đầu vào {values,target}. Đếm dãy con không rỗng có giá trị nhỏ nhất cộng lớn nhất không vượt target. Dãy con chọn các chỉ số khác nhau theo thứ tự gốc; các cách chọn chỉ số được tính riêng dù giá trị bằng nhau. Trả số đếm lấy dư 1000000007.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; integer target in [-2000000,2000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; target nguyên trong [-2000000,2000000].",
    ),
    [
      { input: { values: [3, 5, 6, 7], target: 9 }, output: 4 },
      { input: { values: [0, 0], target: 0 }, output: 3 },
      { input: { values: [], target: 0 }, output: 0 },
    ],
    t(
      "After sorting, fixing the selected minimum leaves a power-of-two choice of eligible indices.",
      "Sau khi sắp xếp, cố định số nhỏ nhất được chọn tạo số cách dạng lũy thừa hai từ các chỉ số còn hợp lệ.",
    ),
    t(
      "Sort a copy a and precompute powers of two modulo 1000000007. Use two pointers: if a[low]+a[high] <= target, add 2^(high-low) and advance low; otherwise decrease high. O(n log n) time and O(n) space.",
      "Sắp bản sao a, tính trước lũy thừa hai lấy dư 1000000007. Dùng hai con trỏ: nếu a[low]+a[high] <= target, cộng 2^(high-low) và tăng low; nếu không giảm high. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "rotate-array",
    "Xoay mảng sang phải",
    t(
      "Input {values,k}. Return a new array after k right rotations, where one rotation moves the last element to the front. An empty array stays empty.",
      "Đầu vào {values,k}. Trả mảng mới sau k lần xoay phải, mỗi lần đưa phần tử cuối lên đầu. Mảng rỗng vẫn rỗng.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; integer k in [0,1000000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [0,1000000000].",
    ),
    [
      { input: { values: [1, 2, 3, 4], k: 1 }, output: [4, 1, 2, 3] },
      { input: { values: [1, 2], k: 4 }, output: [1, 2] },
      { input: { values: [], k: 7 }, output: [] },
    ],
    t(
      "Only k modulo the length matters for a nonempty array.",
      "Nếu mảng không rỗng thì chỉ cần k lấy dư độ dài.",
    ),
    t(
      "Reduce k modulo n, reverse a copy, then reverse the first k and the remaining n-k positions. O(n) time and O(1) auxiliary space besides the copy.",
      "Lấy k dư n, đảo bản sao rồi đảo k vị trí đầu và n-k vị trí còn lại. Thời gian O(n), bộ nhớ phụ O(1) ngoài bản sao.",
    ),
  ),
  p(
    "array-with-elements-not-equal-to-average-of-neighbors",
    "Xếp số khác trung bình hai hàng xóm",
    t(
      "Input {values} contains distinct integers. Return any rearrangement as a new array in which no interior value equals the average of its two neighbors: 2*a[i] != a[i-1]+a[i+1] for every interior index. Preserve all values. Every valid arrangement is accepted; examples show one possible output.",
      "Đầu vào {values} chứa các số nguyên khác nhau. Trả một cách sắp lại thành mảng mới, sao cho không phần tử ở giữa nào bằng trung bình hai hàng xóm: 2*a[i] != a[i-1]+a[i+1] tại mọi chỉ số trong. Giữ mọi giá trị. Mọi cách xếp hợp lệ đều được chấp nhận; ví dụ là một kết quả có thể.",
    ),
    t(
      "0..1000 distinct integers in [-1000000,1000000]. Preserve the input.",
      "Có 0..1000 số nguyên khác nhau trong [-1000000,1000000]. Giữ nguyên đầu vào.",
    ),
    [
      { input: { values: [4, 1, 3, 2] }, output: [1, 3, 2, 4] },
      { input: { values: [2, 1] }, output: [1, 2] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Alternating strict peaks and valleys rules out neighbor averages.",
      "Các đỉnh và đáy xen kẽ nghiêm ngặt loại bỏ việc bằng trung bình hai bên.",
    ),
    t(
      "One solution sorts a copy and swaps positions 1 and 2, 3 and 4, and so on. Distinct values make interior positions strict peaks or valleys. O(n log n) time and O(n) copy space.",
      "Một cách làm là sắp bản sao rồi đổi vị trí 1 và 2, 3 và 4, tiếp tục như vậy. Các giá trị khác nhau tạo đỉnh hoặc đáy nghiêm ngặt ở vị trí trong. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
    "non-average-permutation-v1",
  ),
  p(
    "boats-to-save-people",
    "Ít thuyền nhất để chở mọi người",
    t(
      "Input {weights,limit}. Each boat carries at most two people and total weight at most limit. Everyone must travel exactly once. Return the minimum number of boats; nobody exceeds limit individually.",
      "Đầu vào {weights,limit}. Mỗi thuyền chở tối đa hai người với tổng cân nặng không vượt limit. Mỗi người phải đi đúng một lần. Trả số thuyền tối thiểu; riêng từng người đều không vượt limit.",
    ),
    t(
      "0..1000 positive integer weights; integer limit in [1,1000]; each weight<=limit.",
      "Có 0..1000 cân nặng nguyên dương; limit nguyên trong [1,1000]; mỗi cân nặng<=limit.",
    ),
    [
      { input: { weights: [3, 2, 2, 1], limit: 3 }, output: 3 },
      { input: { weights: [1, 1], limit: 2 }, output: 1 },
      { input: { weights: [], limit: 5 }, output: 0 },
    ],
    t(
      "The heaviest remaining person needs a boat; pair with the lightest if possible.",
      "Người nặng nhất còn lại cần một thuyền; ghép với người nhẹ nhất nếu được.",
    ),
    t(
      "Sort weights and use two pointers. Always consume the heaviest; consume the lightest too when they fit together. O(n log n) time and O(n) copy space.",
      "Sắp cân nặng, dùng hai con trỏ. Luôn đưa người nặng nhất đi; đưa thêm người nhẹ nhất nếu vừa. Thời gian O(n log n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "trapping-rain-water",
    "Nước mưa đọng giữa các cột",
    t(
      "Input {heights} gives unit-width columns at consecutive positions. After rain, each position holds max(0,min(highest column at or left,highest column at or right)-its height). Return total trapped water.",
      "Đầu vào {heights} cho các cột rộng một đơn vị ở vị trí liên tiếp. Sau mưa, mỗi vị trí giữ max(0,min(cột cao nhất từ bên trái,cột cao nhất từ bên phải)-chiều cao tại đó). Trả tổng nước đọng.",
    ),
    t(
      "0..1000 integer heights in [0,1000000].",
      "Có 0..1000 chiều cao nguyên trong [0,1000000].",
    ),
    [
      { input: { heights: [3, 0, 2, 0, 3] }, output: 7 },
      { input: { heights: [1, 2, 3] }, output: 0 },
      { input: { heights: [] }, output: 0 },
    ],
    t(
      "The smaller known boundary determines water on its side.",
      "Biên đã biết thấp hơn xác định nước ở phía đó.",
    ),
    t(
      "Move two pointers inward, maintaining left and right maxima and settling the side with the smaller bound. O(n) time and O(1) space.",
      "Dịch hai con trỏ vào trong, giữ cực đại trái và phải, tính phía có biên thấp hơn. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
];
