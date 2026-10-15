// Original specifications/examples. No third-party statements, solutions or tests copied.
import { algorithmProblem as p, text as t } from "./schema";
export const arraysA = [
  p(
    "contains-duplicate",
    "Phát hiện phần tử trùng",
    t(
      "Input {values} contains integer event codes. Return true if any value occurs at least twice; otherwise return false.",
      "Đầu vào {values} chứa các mã sự kiện nguyên. Trả về true nếu có giá trị xuất hiện ít nhất hai lần; nếu không trả về false.",
    ),
    t(
      "0 ≤ values.length ≤ 1000; values are integers in [-1000000,1000000].",
      "0 ≤ values.length ≤ 1000; mỗi giá trị là số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [7, 3, 7] }, output: true },
      { input: { values: [-1, 0, 2] }, output: false },
      { input: { values: [] }, output: false },
    ],
    t(
      "Remember the values already encountered.",
      "Ghi nhớ những giá trị đã gặp.",
    ),
    t(
      "Scan with a set. A value already present proves a duplicate. Expected O(n) time and O(n) space.",
      "Duyệt bằng một tập hợp. Giá trị đã có trong tập hợp chứng minh có phần tử trùng. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "valid-anagram",
    "Kiểm tra hoán vị ký tự",
    t(
      "Input {a,b} contains two words. Return whether they contain exactly the same letters with the same multiplicities. Letter order does not matter.",
      "Đầu vào {a,b} chứa hai từ. Trả về liệu hai từ có cùng các chữ cái và cùng số lần xuất hiện hay không. Thứ tự chữ cái không ảnh hưởng kết quả.",
    ),
    t(
      "a and b contain only lowercase ASCII letters; each length is 0..1000.",
      "a và b chỉ chứa chữ cái ASCII thường; độ dài mỗi từ từ 0 đến 1000.",
    ),
    [
      { input: { a: "stone", b: "tones" }, output: true },
      { input: { a: "aab", b: "abb" }, output: false },
      { input: { a: "", b: "" }, output: true },
    ],
    t(
      "Compare counts rather than the positions of letters.",
      "So sánh số lần xuất hiện thay vì vị trí chữ cái.",
    ),
    t(
      "Count the 26 letters in each word and compare all counts. O(a.length+b.length) time, O(1) auxiliary space.",
      "Đếm 26 chữ cái trong mỗi từ rồi so sánh các bộ đếm. Thời gian O(a.length+b.length), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "concatenation-of-array",
    "Nối mảng với chính nó",
    t(
      "Input {values}. Return a new array consisting of values followed by a second copy in the same order.",
      "Đầu vào {values}. Trả về mảng mới gồm values nối với một bản sao nữa theo đúng thứ tự.",
    ),
    t(
      "0 ≤ values.length ≤ 1000; integer elements in [-1000000,1000000].",
      "0 ≤ values.length ≤ 1000; phần tử nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [8, 2] }, output: [8, 2, 8, 2] },
      { input: { values: [-3] }, output: [-3, -3] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Where does original position i appear in the result?",
      "Vị trí i của mảng gốc xuất hiện ở đâu trong kết quả?",
    ),
    t(
      "Allocate 2n positions and copy element i to i and i+n. O(n) time and output space.",
      "Tạo 2n vị trí rồi chép phần tử i vào i và i+n. Thời gian và bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "replace-elements-with-greatest-element-on-right-side",
    "Giá trị lớn nhất bên phải",
    t(
      "Input {values}. For each position, return the greatest value strictly to its right. Use null when no position exists to the right.",
      "Đầu vào {values}. Với mỗi vị trí, trả về giá trị lớn nhất nằm hẳn bên phải nó. Dùng null nếu không có vị trí nào bên phải.",
    ),
    t(
      "0 ≤ values.length ≤ 1000; integer elements in [-1000000,1000000]. null is not an input element.",
      "0 ≤ values.length ≤ 1000; phần tử nguyên trong [-1000000,1000000]. Đầu vào không có null.",
    ),
    [
      { input: { values: [4, 9, 2, 7] }, output: [9, 7, 7, null] },
      { input: { values: [-8, -3] }, output: [-3, null] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Read from the end and maintain the greatest value seen so far.",
      "Duyệt từ cuối và giữ giá trị lớn nhất đã gặp.",
    ),
    t(
      "Write the current suffix maximum before incorporating the current element. O(n) time; O(1) auxiliary space excluding output.",
      "Ghi giá trị lớn nhất của đoạn bên phải trước khi cập nhật bằng phần tử hiện tại. Thời gian O(n), bộ nhớ phụ O(1), chưa tính kết quả.",
    ),
  ),
  p(
    "is-subsequence",
    "Kiểm tra dãy con",
    t(
      "Input {small,large}. Return whether deleting zero or more letters from large, without reordering, can produce small.",
      "Đầu vào {small,large}. Trả về liệu có thể xóa một số chữ cái trong large (có thể không xóa chữ cái nào) để được small, đồng thời giữ nguyên thứ tự hay không.",
    ),
    t(
      "Both strings use lowercase ASCII letters; lengths are 0..1000.",
      "Hai chuỗi chỉ dùng chữ cái ASCII thường; độ dài từ 0 đến 1000.",
    ),
    [
      { input: { small: "ace", large: "abcde" }, output: true },
      { input: { small: "ca", large: "abc" }, output: false },
      { input: { small: "", large: "abc" }, output: true },
    ],
    t(
      "Only advance the next required letter when it matches.",
      "Chỉ chuyển sang chữ cần tìm tiếp theo khi gặp chữ khớp.",
    ),
    t(
      "Scan large once with a pointer into small. Accept when every required letter was matched. O(large.length) time, O(1) space.",
      "Duyệt large một lần với con trỏ trong small. Thành công khi đã khớp hết chữ cần tìm. Thời gian O(large.length), bộ nhớ O(1).",
    ),
  ),
  p(
    "length-of-last-word",
    "Độ dài từ cuối",
    t(
      "Input {text} contains words separated by ASCII spaces. Return the length of its last nonempty word, ignoring trailing spaces. Return 0 if there is no word.",
      "Đầu vào {text} chứa các từ phân cách bằng dấu cách ASCII. Trả về độ dài từ cuối không rỗng, bỏ qua dấu cách ở cuối. Trả về 0 nếu không có từ nào.",
    ),
    t(
      "0 ≤ text.length ≤ 1000; only ASCII letters and space U+0020.",
      "0 ≤ text.length ≤ 1000; chỉ có chữ cái ASCII và dấu cách U+0020.",
    ),
    [
      { input: { text: "red green  " }, output: 5 },
      { input: { text: "a" }, output: 1 },
      { input: { text: "   " }, output: 0 },
    ],
    t(
      "Skip spaces at the end before counting letters.",
      "Bỏ dấu cách cuối chuỗi trước khi đếm chữ.",
    ),
    t(
      "Move backwards past spaces, then count until the next space or start. O(n) time, O(1) space.",
      "Đi ngược qua các dấu cách rồi đếm đến dấu cách tiếp theo hoặc đầu chuỗi. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "two-sum",
    "Tìm cặp có tổng cho trước",
    t(
      "Input {values,target}. Return indices [i,j] with i<j and values[i]+values[j]=target. If several pairs exist, choose the lexicographically smallest index pair. Return null when none exists.",
      "Đầu vào {values,target}. Trả về chỉ số [i,j] sao cho i<j và values[i]+values[j]=target. Nếu có nhiều cặp, chọn cặp chỉ số nhỏ nhất theo thứ tự từ điển. Không có cặp thì trả về null.",
    ),
    t(
      "0 ≤ values.length ≤ 1000; values and target are integers in [-1000000,1000000].",
      "0 ≤ values.length ≤ 1000; values và target là số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [4, 7, 1, 10], target: 11 }, output: [0, 1] },
      { input: { values: [3, 3], target: 6 }, output: [0, 1] },
      { input: { values: [1], target: 2 }, output: null },
    ],
    t(
      "Store the earliest index of each value; keep the best pair instead of stopping at the first match.",
      "Lưu chỉ số đầu tiên của mỗi giá trị; giữ cặp tốt nhất thay vì dừng ở lần khớp đầu.",
    ),
    t(
      "For each j look up target-values[j] among earlier values. Compare every found pair by i then j. Expected O(n) time and O(n) space.",
      "Với mỗi j, tìm target-values[j] trong các giá trị trước đó. So sánh các cặp tìm được theo i rồi j. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "longest-common-prefix",
    "Tiền tố chung dài nhất",
    t(
      "Input {words}. Return the longest string that is a prefix of every word. An empty list or any empty word gives the empty string.",
      "Đầu vào {words}. Trả về chuỗi dài nhất là tiền tố của mọi từ. Danh sách rỗng hoặc có từ rỗng thì trả về chuỗi rỗng.",
    ),
    t(
      "0..100 lowercase ASCII words; each length 0..100; total letters ≤1000.",
      "Có từ 0 đến 100 từ ASCII thường; mỗi từ dài 0..100; tổng số chữ không quá 1000.",
    ),
    [
      { input: { words: ["clear", "clean", "clerk"] }, output: "cle" },
      { input: { words: ["a", ""] }, output: "" },
      { input: { words: [] }, output: "" },
    ],
    t(
      "Every valid prefix must also be a prefix of the first word.",
      "Tiền tố hợp lệ cũng phải là tiền tố của từ đầu tiên.",
    ),
    t(
      "Compare characters at each position across all words, stopping at the first mismatch or end. O(total letters) time, O(1) auxiliary space.",
      "So sánh từng vị trí giữa các từ, dừng khi khác nhau hoặc gặp cuối từ. Thời gian O(tổng số chữ), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "group-anagrams",
    "Nhóm các từ hoán vị",
    t(
      "Input {words}. Group words with identical letter counts. Sort words within each group by ASCII order, then sort groups lexicographically as arrays; retain duplicate words.",
      "Đầu vào {words}. Nhóm các từ có cùng số lần xuất hiện của từng chữ cái. Sắp xếp từ trong mỗi nhóm theo ASCII, rồi sắp xếp các nhóm theo thứ tự từ điển của mảng; giữ các từ trùng.",
    ),
    t(
      "0..100 lowercase ASCII words; each length 0..100; total letters ≤1000. Array comparison checks first differing word, then shorter length.",
      "Có từ 0 đến 100 từ ASCII thường; mỗi từ dài 0..100; tổng số chữ không quá 1000. So sánh mảng theo từ khác nhau đầu tiên, rồi theo độ dài ngắn hơn.",
    ),
    [
      {
        input: { words: ["tea", "eat", "tan", "ate"] },
        output: [["ate", "eat", "tea"], ["tan"]],
      },
      { input: { words: ["", ""] }, output: [["", ""]] },
      { input: { words: [] }, output: [] },
    ],
    t(
      "A count vector is the same for every permutation of a word.",
      "Mọi hoán vị của một từ đều có cùng véc-tơ đếm chữ.",
    ),
    t(
      "Bucket by letter-count vector, sort each bucket, then sort the resulting arrays with the defined comparator. Counting is linear in total letters; ordering adds sorting cost.",
      "Chia nhóm bằng véc-tơ đếm chữ, sắp xếp từng nhóm rồi sắp xếp các mảng theo quy tắc đã nêu. Phần đếm tuyến tính theo tổng số chữ; phần sắp xếp có chi phí riêng.",
    ),
  ),
  p(
    "pascals-triangle",
    "Các hàng tam giác Pascal",
    t(
      "Input {rows}. Return the first rows rows of Pascal's triangle, starting with [1]. Each interior number is the sum of the two numbers above it.",
      "Đầu vào {rows}. Trả về rows hàng đầu của tam giác Pascal, bắt đầu bằng [1]. Mỗi số bên trong bằng tổng hai số phía trên nó.",
    ),
    t(
      "rows is an integer in 0..25; return an empty array for 0.",
      "rows là số nguyên từ 0 đến 25; với 0, trả về mảng rỗng.",
    ),
    [
      { input: { rows: 4 }, output: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]] },
      { input: { rows: 1 }, output: [[1]] },
      { input: { rows: 0 }, output: [] },
    ],
    t(
      "The ends of each row are 1; only the interior needs the previous row.",
      "Hai đầu mỗi hàng là 1; chỉ phần bên trong cần hàng trước.",
    ),
    t(
      "Build rows incrementally from the preceding row. O(rows²) time and output space.",
      "Tạo từng hàng từ hàng trước đó. Thời gian và bộ nhớ kết quả O(rows²).",
    ),
  ),
  p(
    "remove-element",
    "Loại bỏ một giá trị",
    t(
      "Input {values,remove}. Return a new array containing all elements unequal to remove, preserving their original order.",
      "Đầu vào {values,remove}. Trả về mảng mới gồm các phần tử khác remove, giữ nguyên thứ tự ban đầu.",
    ),
    t(
      "0 ≤ values.length ≤1000; values and remove are integers in [-1000000,1000000].",
      "0 ≤ values.length ≤ 1000; values và remove là số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [2, 1, 2, 3], remove: 2 }, output: [1, 3] },
      { input: { values: [5, 5], remove: 5 }, output: [] },
      { input: { values: [], remove: 0 }, output: [] },
    ],
    t(
      "Append only the elements you want to retain.",
      "Chỉ thêm những phần tử cần giữ lại.",
    ),
    t(
      "Scan once and append each nonmatching element. O(n) time and O(n) output space.",
      "Duyệt một lần và thêm từng phần tử khác giá trị cần loại. Thời gian O(n), bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "unique-email-addresses",
    "Đếm địa chỉ sau chuẩn hóa",
    t(
      "Input {emails}. This exercise's mail service removes dots from the local part and ignores the first plus sign and everything after it before @. The domain is unchanged. Return the number of distinct normalized addresses.",
      "Đầu vào {emails}. Dịch vụ thư trong bài bỏ dấu chấm ở phần trước @ và bỏ dấu cộng đầu tiên cùng mọi ký tự sau nó trước @. Phần tên miền được giữ nguyên. Trả về số địa chỉ khác nhau sau chuẩn hóa.",
    ),
    t(
      "0..100 addresses; local part starts with a lowercase ASCII letter and has 1..20 lowercase letters/dots/pluses; domain is 1..10 lowercase letters followed by .com. These are exercise rules, not a claim about real mail providers.",
      "Có 0..100 địa chỉ; phần trước @ bắt đầu bằng chữ ASCII thường, dài 1..20 ký tự gồm chữ thường/dấu chấm/dấu cộng; miền gồm 1..10 chữ thường và .com. Đây là quy tắc của bài, không mô tả nhà cung cấp thư thực tế.",
    ),
    [
      { input: { emails: ["a.b+news@demo.com", "ab@demo.com"] }, output: 1 },
      { input: { emails: ["a@one.com", "a@two.com"] }, output: 2 },
      { input: { emails: [] }, output: 0 },
    ],
    t(
      "Normalize local and domain separately before adding to a set.",
      "Chuẩn hóa phần trước @ và giữ riêng phần miền trước khi thêm vào tập hợp.",
    ),
    t(
      "Split at @, truncate local at its first plus, remove its dots, and deduplicate full addresses. O(total input characters) expected time and space.",
      "Tách tại @, cắt phần đầu ở dấu cộng đầu tiên, bỏ dấu chấm rồi khử trùng địa chỉ đầy đủ. Thời gian kỳ vọng và bộ nhớ O(tổng số ký tự đầu vào).",
    ),
  ),
  p(
    "isomorphic-strings",
    "Ánh xạ một-một giữa chuỗi",
    t(
      "Input {a,b}. Return whether one consistent one-to-one mapping from letters of a to letters of b transforms a into b. Different letters may not map to the same letter.",
      "Đầu vào {a,b}. Trả về liệu có một ánh xạ một-một nhất quán từ các chữ của a sang các chữ của b để biến a thành b hay không. Hai chữ khác nhau không được cùng ánh xạ tới một chữ.",
    ),
    t(
      "Lowercase ASCII strings, each length 0..1000; unequal lengths return false.",
      "Hai chuỗi ASCII thường, mỗi chuỗi dài 0..1000; khác độ dài thì trả về false.",
    ),
    [
      { input: { a: "paper", b: "title" }, output: true },
      { input: { a: "ab", b: "cc" }, output: false },
      { input: { a: "", b: "" }, output: true },
    ],
    t("Check the reverse mapping too.", "Kiểm tra cả ánh xạ ngược."),
    t(
      "Maintain mappings in both directions and reject any disagreement. O(n) time, O(1) space for the fixed alphabet.",
      "Giữ ánh xạ theo cả hai chiều và từ chối khi có mâu thuẫn. Thời gian O(n), bộ nhớ O(1) với bảng chữ cố định.",
    ),
  ),
  p(
    "can-place-flowers",
    "Trồng thêm không kề nhau",
    t(
      "Input {bed,count}. A 1 marks an occupied position,0 an empty position. Return whether count additional flowers can be planted without two occupied positions becoming adjacent. The ends are not adjacent to each other.",
      "Đầu vào {bed,count}. Số 1 chỉ vị trí đã trồng, 0 chỉ vị trí trống. Trả về liệu có thể trồng thêm count cây mà không có hai vị trí đã trồng kề nhau hay không. Hai đầu mảng không kề nhau.",
    ),
    t(
      "0 ≤ bed.length ≤1000; bed contains 0/1 and initially has no adjacent 1s; count is an integer in 0..1000.",
      "0 ≤ bed.length ≤ 1000; bed chỉ có 0/1 và ban đầu không có hai số 1 kề nhau; count là số nguyên từ 0 đến 1000.",
    ),
    [
      { input: { bed: [1, 0, 0, 0, 1], count: 1 }, output: true },
      { input: { bed: [0, 0], count: 2 }, output: false },
      { input: { bed: [], count: 0 }, output: true },
    ],
    t(
      "At an empty position, inspect both neighbors before planting.",
      "Ở vị trí trống, kiểm tra cả hai bên trước khi trồng.",
    ),
    t(
      "Greedily plant at the earliest safe position and skip its neighbor. This leaves the largest remaining suffix. O(n) time, O(1) auxiliary space.",
      "Trồng tham lam ở vị trí an toàn sớm nhất rồi bỏ qua vị trí kế bên. Cách này giữ đoạn còn lại dài nhất. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "majority-element",
    "Phần tử chiếm quá nửa",
    t(
      "Input {values}. Return the value occurring strictly more than values.length/2 times. Return null if no such value exists.",
      "Đầu vào {values}. Trả về giá trị xuất hiện nhiều hơn hẳn values.length/2 lần. Không có giá trị như vậy thì trả về null.",
    ),
    t(
      "0 ≤ values.length ≤1000; integer elements in [-1000000,1000000]. A majority is not guaranteed.",
      "0 ≤ values.length ≤ 1000; phần tử nguyên trong [-1000000,1000000]. Không đảm bảo có phần tử chiếm quá nửa.",
    ),
    [
      { input: { values: [6, 2, 6, 6] }, output: 6 },
      { input: { values: [1, 2] }, output: null },
      { input: { values: [] }, output: null },
    ],
    t(
      "Cancellation gives a candidate, but a second pass must verify it.",
      "Khử cặp cho một ứng viên, nhưng cần lượt duyệt thứ hai để xác nhận.",
    ),
    t(
      "Use Boyer–Moore cancellation and then count the candidate. O(n) time, O(1) space; verification handles arrays without a majority.",
      "Dùng phép khử cặp Boyer–Moore rồi đếm lại ứng viên. Thời gian O(n), bộ nhớ O(1); bước xác nhận xử lý trường hợp không có phần tử chiếm quá nửa.",
    ),
  ),
  p(
    "next-greater-element-i",
    "Phần tử lớn hơn tiếp theo",
    t(
      "Input {queries,values}. For each query value, return the first strictly greater value to its right in values, or null if there is none. Return answers in query order.",
      "Đầu vào {queries,values}. Với mỗi giá trị truy vấn, trả về giá trị lớn hơn hẳn đầu tiên bên phải nó trong values, hoặc null nếu không có. Kết quả theo thứ tự truy vấn.",
    ),
    t(
      "values has 0..1000 distinct integers in [-1000000,1000000]; queries has distinct members of values.",
      "values có 0..1000 số nguyên khác nhau trong [-1000000,1000000]; queries gồm các phần tử khác nhau lấy từ values.",
    ),
    [
      {
        input: { queries: [4, 1, 2], values: [1, 3, 4, 2] },
        output: [null, 3, null],
      },
      { input: { queries: [-3], values: [-3, -1] }, output: [-1] },
      { input: { queries: [], values: [] }, output: [] },
    ],
    t(
      "A decreasing stack keeps the values still waiting for an answer.",
      "Ngăn xếp giảm dần giữ những giá trị còn chờ câu trả lời.",
    ),
    t(
      "Scan values, resolving all smaller stack tops with the current value. Map results back to queries. O(n+q) time and O(n) space.",
      "Duyệt values; giá trị hiện tại trả lời cho các đỉnh ngăn xếp nhỏ hơn nó. Ánh xạ kết quả về queries. Thời gian O(n+q), bộ nhớ O(n).",
    ),
  ),
  p(
    "find-pivot-index",
    "Chỉ số cân bằng tổng",
    t(
      "Input {values}. Return the smallest index whose sum strictly to the left equals the sum strictly to the right. The current element is excluded from both sums. Return -1 if no index works.",
      "Đầu vào {values}. Trả về chỉ số nhỏ nhất có tổng bên trái bằng tổng bên phải, không tính phần tử tại chỉ số đó. Không có chỉ số phù hợp thì trả về -1.",
    ),
    t(
      "0 ≤ values.length ≤1000; integer elements in [-1000000,1000000]. Empty-side sums are 0.",
      "0 ≤ values.length ≤ 1000; phần tử nguyên trong [-1000000,1000000]. Tổng của phía rỗng bằng 0.",
    ),
    [
      { input: { values: [1, 7, 3, 6, 5, 6] }, output: 3 },
      { input: { values: [4] }, output: 0 },
      { input: { values: [] }, output: -1 },
    ],
    t(
      "Derive the right sum from the total and the running left sum.",
      "Tính tổng bên phải từ tổng toàn mảng và tổng bên trái đang có.",
    ),
    t(
      "Compute total, then test total-left-current==left before adding current to left. O(n) time and O(1) space.",
      "Tính tổng toàn mảng rồi kiểm tra total-left-current==left trước khi cộng phần tử hiện tại vào left. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "range-sum-query-immutable",
    "Tổng các đoạn cố định",
    t(
      "Input {values,queries}; each query is an inclusive index pair [left,right]. Return the sum of values[left..right] for each query, in query order.",
      "Đầu vào {values,queries}; mỗi truy vấn là cặp chỉ số [left,right] lấy cả hai đầu. Trả về tổng values[left..right] cho từng truy vấn theo đúng thứ tự.",
    ),
    t(
      "0 ≤ values.length ≤1000;0..1000 queries with 0 ≤ left ≤ right < values.length; values are integers in [-1000000,1000000]. Empty values requires no queries.",
      "0 ≤ values.length ≤ 1000; có 0..1000 truy vấn thỏa 0 ≤ left ≤ right < values.length; phần tử nguyên trong [-1000000,1000000]. Mảng rỗng thì không có truy vấn.",
    ),
    [
      {
        input: {
          values: [2, -1, 5, 3],
          queries: [
            [0, 2],
            [1, 3],
          ],
        },
        output: [6, 7],
      },
      { input: { values: [8], queries: [[0, 0]] }, output: [8] },
      { input: { values: [], queries: [] }, output: [] },
    ],
    t(
      "An extra leading zero makes prefix differences handle the first element naturally.",
      "Thêm số 0 ở đầu giúp hiệu tổng tiền tố xử lý tự nhiên cả phần tử đầu.",
    ),
    t(
      "Build prefix sums P with P[0]=0. Each answer is P[right+1]-P[left]. O(n+q) time, O(n) auxiliary space.",
      "Tạo tổng tiền tố P với P[0]=0. Mỗi kết quả là P[right+1]-P[left]. Thời gian O(n+q), bộ nhớ phụ O(n).",
    ),
  ),
  p(
    "find-all-numbers-disappeared-in-an-array",
    "Các số còn thiếu từ 1 đến n",
    t(
      "Input {values} has length n and may repeat values from 1 through n. Return every missing integer in 1..n in increasing order.",
      "Đầu vào {values} dài n và có thể lặp các giá trị từ 1 đến n. Trả về mọi số còn thiếu trong 1..n theo thứ tự tăng dần.",
    ),
    t(
      "0 ≤ n ≤1000; each value is an integer in 1..n. Empty input returns an empty array.",
      "0 ≤ n ≤ 1000; mỗi giá trị là số nguyên trong 1..n. Đầu vào rỗng trả về mảng rỗng.",
    ),
    [
      { input: { values: [4, 3, 2, 7, 8, 2, 3, 1] }, output: [5, 6] },
      { input: { values: [1, 1] }, output: [2] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "The required output universe is known from the array length.",
      "Tập giá trị cần kiểm tra được xác định bởi độ dài mảng.",
    ),
    t(
      "Mark present values, then scan 1..n for unmarked positions. O(n) time and O(n) auxiliary space.",
      "Đánh dấu giá trị đã có rồi duyệt 1..n để lấy vị trí chưa đánh dấu. Thời gian O(n), bộ nhớ phụ O(n).",
    ),
  ),
  p(
    "maximum-number-of-balloons",
    "Ghép được bao nhiêu từ balloon",
    t(
      "Input {text}. Return the greatest number of copies of the word balloon that can be formed from its letters. Each input letter may be used at most once; unused letters are allowed.",
      "Đầu vào {text}. Trả về số bản sao từ balloon nhiều nhất có thể ghép bằng các chữ trong chuỗi. Mỗi chữ đầu vào chỉ dùng một lần; có thể để dư chữ.",
    ),
    t(
      "0 ≤ text.length ≤1000; lowercase ASCII letters only.",
      "0 ≤ text.length ≤ 1000; chỉ có chữ cái ASCII thường.",
    ),
    [
      { input: { text: "balloonballoon" }, output: 2 },
      { input: { text: "balon" }, output: 0 },
      { input: { text: "" }, output: 0 },
    ],
    t(
      "Two of the required letters are needed twice per copy.",
      "Có hai chữ cần dùng hai lần cho mỗi bản sao.",
    ),
    t(
      "Count b,a,l,o,n. Take the minimum of b,a,n,floor(l/2),floor(o/2). O(n) time and O(1) space.",
      "Đếm b,a,l,o,n. Lấy nhỏ nhất của b,a,n,floor(l/2),floor(o/2). Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
];
