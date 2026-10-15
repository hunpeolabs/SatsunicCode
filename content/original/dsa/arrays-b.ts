// Independently authored contracts; these versions are unpublished and not grading-enabled.
import { algorithmProblem as p, text as t } from "./schema";
export const arraysB = [
  p(
    "word-pattern",
    "Mẫu chữ và chuỗi từ",
    t(
      "Input {pattern,words}. Return whether each letter of pattern maps consistently to one word and different letters map to different words. The number of letters and words must be equal.",
      "Đầu vào {pattern,words}. Trả về liệu mỗi chữ trong pattern có ánh xạ nhất quán tới một từ và các chữ khác nhau có ánh xạ tới các từ khác nhau hay không. Số chữ phải bằng số từ.",
    ),
    t(
      "pattern has 0..1000 lowercase ASCII letters. words has 0..1000 nonempty lowercase ASCII words, each at most 20 letters; total word length ≤10000.",
      "pattern có 0..1000 chữ ASCII thường. words có 0..1000 từ ASCII thường không rỗng, mỗi từ dài tối đa 20 chữ; tổng độ dài không quá 10000.",
    ),
    [
      {
        input: { pattern: "abba", words: ["red", "blue", "blue", "red"] },
        output: true,
      },
      { input: { pattern: "ab", words: ["red", "red"] }, output: false },
      { input: { pattern: "", words: [] }, output: true },
    ],
    t(
      "Track both letter-to-word and word-to-letter mappings.",
      "Theo dõi cả ánh xạ chữ sang từ và từ sang chữ.",
    ),
    t(
      "Compare mappings in both directions at each position. Reject length mismatch before scanning. Expected O(total characters) time and space.",
      "So sánh ánh xạ theo cả hai chiều ở từng vị trí. Từ chối độ dài khác nhau trước khi duyệt. Thời gian kỳ vọng và bộ nhớ O(tổng số ký tự).",
    ),
  ),
  p(
    "design-hashset",
    "Tập hợp qua chuỗi thao tác",
    t(
      "Input {operations} acts on an initially empty set. Each operation has op and value: add inserts, remove deletes if present, contains tests membership. Return one result per operation: null for add/remove and a boolean for contains.",
      "Đầu vào {operations} thao tác trên tập hợp ban đầu rỗng. Mỗi thao tác có op và value: add thêm, remove xóa nếu đã có, contains kiểm tra có phần tử hay không. Trả về một kết quả cho mỗi thao tác: null với add/remove, boolean với contains.",
    ),
    t(
      "0..1000 operations; op is add,remove,contains; value is an integer in 0..1000000. Adding twice does not duplicate a member; removing an absent member is harmless.",
      "Có 0..1000 thao tác; op là add, remove hoặc contains; value là số nguyên trong 0..1000000. Thêm hai lần không tạo bản sao; xóa phần tử chưa có không làm thay đổi tập hợp.",
    ),
    [
      {
        input: {
          operations: [
            { op: "add", value: 4 },
            { op: "contains", value: 4 },
            { op: "remove", value: 4 },
            { op: "contains", value: 4 },
          ],
        },
        output: [null, true, null, false],
      },
      {
        input: {
          operations: [
            { op: "remove", value: 0 },
            { op: "contains", value: 0 },
          ],
        },
        output: [null, false],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "Membership, insertion and deletion share the same key identity.",
      "Kiểm tra, thêm và xóa dùng cùng một định danh phần tử.",
    ),
    t(
      "Use hashing with membership stored once per integer. Expected O(1) per operation and O(distinct members) space.",
      "Dùng bảng băm, lưu mỗi số nguyên một lần. Thời gian kỳ vọng O(1) cho mỗi thao tác, bộ nhớ O(số phần tử khác nhau).",
    ),
  ),
  p(
    "design-hashmap",
    "Bảng ánh xạ qua chuỗi thao tác",
    t(
      "Input {operations} acts on an initially empty integer map. put uses key and value; get/remove use key. Return null for put/remove; get returns the current value or null when missing. A later put replaces the earlier value.",
      "Đầu vào {operations} thao tác trên bảng ánh xạ số nguyên ban đầu rỗng. put có key và value; get/remove có key. Trả về null với put/remove; get trả về giá trị hiện tại hoặc null nếu chưa có. put sau thay giá trị trước.",
    ),
    t(
      "0..1000 operations; keys are integers in 0..1000000 and values in [-1000000,1000000]. Only put accepts a value field.",
      "Có 0..1000 thao tác; key nguyên trong 0..1000000, value nguyên trong [-1000000,1000000]. Chỉ put có trường value.",
    ),
    [
      {
        input: {
          operations: [
            { op: "put", key: 2, value: 0 },
            { op: "get", key: 2 },
            { op: "remove", key: 2 },
            { op: "get", key: 2 },
          ],
        },
        output: [null, 0, null, null],
      },
      {
        input: {
          operations: [
            { op: "put", key: 1, value: 3 },
            { op: "put", key: 1, value: 8 },
            { op: "get", key: 1 },
          ],
        },
        output: [null, null, 8],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "Zero is a stored value, not a missing-key marker.",
      "Số 0 là giá trị có thể lưu, không phải dấu hiệu thiếu key.",
    ),
    t(
      "Store key/value pairs with explicit membership checks. Expected O(1) per operation and O(number of stored keys) space.",
      "Lưu cặp key/value và kiểm tra rõ key có tồn tại hay không. Thời gian kỳ vọng O(1) mỗi thao tác, bộ nhớ O(số key đang lưu).",
    ),
  ),
  p(
    "sort-an-array",
    "Sắp xếp mảng số nguyên",
    t(
      "Input {values}. Return all elements in nondecreasing numeric order, retaining duplicates.",
      "Đầu vào {values}. Trả về toàn bộ phần tử theo thứ tự số không giảm, giữ cả phần tử trùng.",
    ),
    t(
      "0 ≤ values.length ≤1000; integers in [-1000000,1000000]. Numeric ordering is required, not text ordering.",
      "0 ≤ values.length ≤ 1000; số nguyên trong [-1000000,1000000]. So sánh theo giá trị số, không theo dạng chữ.",
    ),
    [
      { input: { values: [10, -2, 3, 3] }, output: [-2, 3, 3, 10] },
      { input: { values: [0] }, output: [0] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Combine two already sorted halves without sorting the combined values again.",
      "Ghép hai nửa đã sắp xếp mà không sắp xếp lại toàn bộ phần tử.",
    ),
    t(
      "Merge sort divides the array and merges ordered halves. O(n log n) time and O(n) auxiliary space.",
      "Merge sort chia mảng rồi ghép các nửa đã có thứ tự. Thời gian O(n log n), bộ nhớ phụ O(n).",
    ),
  ),
  p(
    "top-k-frequent-elements",
    "k giá trị xuất hiện nhiều nhất",
    t(
      "Input {values,k}. Return k distinct values ordered by decreasing frequency. Resolve equal frequencies by increasing numeric value.",
      "Đầu vào {values,k}. Trả về k giá trị khác nhau theo tần suất giảm dần. Nếu tần suất bằng nhau, xếp giá trị số nhỏ hơn trước.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; k is an integer from 0 to the number of distinct values.",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; k nguyên từ 0 đến số giá trị khác nhau.",
    ),
    [
      { input: { values: [5, 5, 2, 2, 8], k: 2 }, output: [2, 5] },
      { input: { values: [4, 4, 1], k: 1 }, output: [4] },
      { input: { values: [], k: 0 }, output: [] },
    ],
    t(
      "Count first, then apply both ordering rules.",
      "Đếm trước rồi áp dụng cả hai quy tắc sắp xếp.",
    ),
    t(
      "Count with a map and sort distinct entries by frequency then value. O(n+u log u) time, O(u) space for u distinct values.",
      "Đếm bằng bảng ánh xạ rồi sắp các giá trị khác nhau theo tần suất và giá trị. Thời gian O(n+u log u), bộ nhớ O(u), với u là số giá trị khác nhau.",
    ),
  ),
  p(
    "product-of-array-except-self",
    "Tích trừ chính phần tử đó",
    t(
      "Input {values}. For every position, return the product of all elements at other positions. The product of an empty collection is 1. Return an empty array for empty input.",
      "Đầu vào {values}. Với mỗi vị trí, trả về tích của mọi phần tử ở vị trí khác. Tích của tập rỗng bằng 1. Mảng đầu vào rỗng trả về mảng rỗng.",
    ),
    t(
      "0..1000 integers in [-10,10]; every required output product has absolute value ≤1000000000. Zeros and negatives are allowed.",
      "Có 0..1000 số nguyên trong [-10,10]; trị tuyệt đối của mỗi tích cần trả về không quá 1000000000. Có thể có số 0 và số âm.",
    ),
    [
      { input: { values: [2, 3, 4] }, output: [12, 8, 6] },
      { input: { values: [0, 5, 0] }, output: [0, 0, 0] },
      { input: { values: [7] }, output: [1] },
    ],
    t(
      "Separate products before and after a position; handle zero counts explicitly to avoid overflow in unused intermediates.",
      "Tách tích trước và sau mỗi vị trí; xử lý rõ số lượng số 0 để tránh tràn ở tích trung gian không cần dùng.",
    ),
    t(
      "With no zeros, combine prefix and suffix products. One zero leaves only that position nonzero; two zeros make every output zero. O(n) time and O(n) output space.",
      "Không có số 0 thì ghép tích tiền tố và hậu tố. Có một số 0 thì chỉ vị trí đó có thể khác 0; có hai số 0 thì mọi kết quả bằng 0. Thời gian O(n), bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "valid-sudoku",
    "Kiểm tra bảng Sudoku hiện tại",
    t(
      "Input {board} contains nine row strings. Return true only when no filled digit repeats in any row, column or 3×3 box. A dot is empty. You need not determine whether the board can be completed.",
      "Đầu vào {board} gồm chín chuỗi hàng. Trả về true nếu không có chữ số đã điền nào bị trùng trong hàng, cột hoặc ô 3×3. Dấu chấm là ô trống. Không cần xác định bảng có giải hoàn chỉnh được hay không.",
    ),
    t(
      "Exactly 9 strings of length 9, using only dot and digits 1..9.",
      "Đúng 9 chuỗi, mỗi chuỗi dài 9, chỉ gồm dấu chấm và chữ số 1..9.",
    ),
    [
      {
        input: {
          board: [
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
          ],
        },
        output: true,
      },
      {
        input: {
          board: [
            "11.......",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
          ],
        },
        output: false,
      },
      {
        input: {
          board: [
            "1........",
            ".........",
            ".........",
            "1........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
          ],
        },
        output: false,
      },
    ],
    t(
      "Identify a box by the row and column divided by 3.",
      "Xác định ô 3×3 bằng thương nguyên của hàng và cột khi chia cho 3.",
    ),
    t(
      "Maintain digit sets for 9 rows,9 columns and 9 boxes; reject a repeated occupied digit. O(81) time and bounded space.",
      "Giữ tập chữ số cho 9 hàng, 9 cột và 9 ô; từ chối chữ số đã có trong cùng nhóm. Thời gian O(81), bộ nhớ có giới hạn.",
    ),
  ),
  p(
    "encode-and-decode-strings",
    "Mã hóa và giải mã danh sách chuỗi",
    t(
      "Input is {mode:'encode',data:[strings]} or {mode:'decode',data:encoded}. Encode each string as its ASCII length, a colon, then its exact contents, concatenating records. Decode returns the original list, or null for a malformed record stream. Lengths have no leading zeros except 0 itself.",
      "Đầu vào là {mode:'encode',data:[các chuỗi]} hoặc {mode:'decode',data:chuỗi mã hóa}. Mỗi chuỗi được mã hóa bằng độ dài ASCII, dấu hai chấm rồi nguyên nội dung; nối các bản ghi với nhau. Giải mã trả về danh sách gốc, hoặc null nếu luồng bản ghi sai. Độ dài không có số 0 ở đầu, trừ chính số 0.",
    ),
    t(
      "Only printable ASCII U+0020..U+007E; encode has 0..20 strings totaling ≤800 characters. Decode input length ≤1000; decoded output must obey the same list bounds or return null.",
      "Chỉ dùng ASCII in được U+0020..U+007E; encode có 0..20 chuỗi, tổng dài không quá 800 ký tự. Đầu vào decode dài tối đa 1000; nếu danh sách giải mã vượt cùng giới hạn thì trả về null.",
    ),
    [
      { input: { mode: "encode", data: ["a:b", ""] }, output: "3:a:b0:" },
      { input: { mode: "decode", data: "2:ok0:" }, output: ["ok", ""] },
      { input: { mode: "decode", data: "9:small" }, output: null },
    ],
    t(
      "A delimiter alone cannot distinguish delimiters inside a string; lengths can.",
      "Chỉ dấu phân cách không phân biệt được dấu nằm trong nội dung; độ dài giải quyết được việc đó.",
    ),
    t(
      "Write length-prefixed records. Decode by validating the decimal prefix, consuming exactly that many characters and checking list bounds. O(total characters) time and output space.",
      "Ghi các bản ghi có tiền tố độ dài. Khi đọc, kiểm tra tiền tố thập phân, lấy đúng số ký tự và kiểm tra giới hạn danh sách. Thời gian và bộ nhớ kết quả O(tổng số ký tự).",
    ),
  ),
  p(
    "longest-consecutive-sequence",
    "Dãy giá trị liên tiếp dài nhất",
    t(
      "Input {values}. Return the largest number of consecutive integer values present, regardless of their input positions. Repeated values count once.",
      "Đầu vào {values}. Trả về số lượng giá trị nguyên liên tiếp dài nhất có mặt trong mảng, không phụ thuộc vị trí đầu vào. Giá trị lặp chỉ tính một lần.",
    ),
    t(
      "0..1000 integers in [-1000000,1000000]; empty input returns 0.",
      "Có 0..1000 số nguyên trong [-1000000,1000000]; đầu vào rỗng trả về 0.",
    ),
    [
      { input: { values: [8, 2, 4, 3, 2, 10] }, output: 3 },
      { input: { values: [-2, -1, 0] }, output: 3 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Only begin extending a sequence from a value with no predecessor.",
      "Chỉ mở rộng dãy từ giá trị không có phần tử liền trước.",
    ),
    t(
      "Deduplicate with a set. For each v lacking v-1, count successive values. Expected O(n) time and O(n) space.",
      "Khử trùng bằng tập hợp. Với mỗi v không có v-1, đếm các giá trị kế tiếp. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "sort-colors",
    "Sắp xếp ba màu",
    t(
      "Input {colors} uses 0,1,2 as three color labels. Return the labels in nondecreasing order, retaining every occurrence.",
      "Đầu vào {colors} dùng 0, 1, 2 làm ba nhãn màu. Trả về các nhãn theo thứ tự không giảm, giữ đủ mọi lần xuất hiện.",
    ),
    t(
      "0..1000 elements, each exactly 0,1 or 2.",
      "Có 0..1000 phần tử, mỗi phần tử chỉ là 0, 1 hoặc 2.",
    ),
    [
      { input: { colors: [2, 0, 1, 2, 0] }, output: [0, 0, 1, 2, 2] },
      { input: { colors: [1, 1] }, output: [1, 1] },
      { input: { colors: [] }, output: [] },
    ],
    t(
      "Keep separate regions for known 0s, known 1s, unknown values and known 2s.",
      "Giữ các vùng riêng cho số 0, số 1, phần chưa biết và số 2.",
    ),
    t(
      "Use Dutch-national-flag partitioning with low,current,high pointers. O(n) time and O(1) auxiliary space besides the returned array.",
      "Phân vùng bằng ba con trỏ low, current, high theo thuật toán cờ Hà Lan. Thời gian O(n), bộ nhớ phụ O(1), chưa tính mảng trả về.",
    ),
  ),
  p(
    "encode-and-decode-tinyurl",
    "Mã ngắn cho địa chỉ",
    t(
      "Input {operations} starts a fresh shortening table. encode(url) returns a stable code u/ followed by the base 36 positive insertion number, starting at 1. Encoding an existing URL returns its existing code. decode(code) returns its URL or null. Return results in operation order; no network requests are made.",
      "Đầu vào {operations} bắt đầu với bảng rút gọn rỗng. encode(url) trả về mã ổn định gồm u/ và số thứ tự thêm dạng cơ số 36, bắt đầu từ 1. Mã hóa lại URL đã có trả về mã cũ. decode(code) trả về URL hoặc null. Kết quả theo thứ tự thao tác; không gửi yêu cầu mạng.",
    ),
    t(
      "0..1000 operations. URL/code strings have 1..100 printable ASCII characters. Encoded URLs must be absolute HTTPS URLs; the scheme is case-insensitive. URL strings are exact keys and are not normalized, so differently cased strings get separate codes. Generated codes use lowercase base 36 digits without leading zeros.",
      "Có 0..1000 thao tác. Chuỗi URL/mã dài 1..100 ký tự ASCII in được. URL mã hóa phải là URL HTTPS tuyệt đối; phần giao thức không phân biệt hoa thường. Chuỗi URL được giữ nguyên làm khóa, không chuẩn hóa, nên hai chuỗi khác hoa thường nhận mã riêng. Mã sinh ra dùng chữ số cơ số 36 thường và không có số 0 ở đầu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "encode", url: "https://example.com/a" },
            { op: "decode", code: "u/1" },
          ],
        },
        output: ["u/1", "https://example.com/a"],
      },
      {
        input: {
          operations: [
            { op: "encode", url: "https://example.com/x" },
            { op: "encode", url: "https://example.com/x" },
            { op: "decode", code: "u/9" },
          ],
        },
        output: ["u/1", "u/1", null],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "Stable reuse needs mappings in both directions.",
      "Tái sử dụng mã ổn định cần ánh xạ theo cả hai chiều.",
    ),
    t(
      "Store URL-to-code and code-to-URL maps, advancing the counter only for new URLs. Expected O(1) lookup per operation, plus string handling; O(unique URLs) space.",
      "Lưu ánh xạ URL sang mã và mã sang URL; chỉ tăng bộ đếm khi gặp URL mới. Tra cứu kỳ vọng O(1) mỗi thao tác, cộng chi phí xử lý chuỗi; bộ nhớ O(số URL khác nhau).",
    ),
  ),
  p(
    "brick-wall",
    "Đường cắt qua tường gạch",
    t(
      "Input {wall}; each row lists brick widths and all rows have the same total width. Choose one vertical line strictly between the outer edges. It crosses a brick unless it lies exactly on an internal brick boundary. Return the fewest bricks it must cross; an empty wall returns 0.",
      "Đầu vào {wall}; mỗi hàng liệt kê độ rộng viên gạch và mọi hàng có cùng tổng độ rộng. Chọn một đường thẳng đứng nằm hẳn giữa hai mép ngoài. Đường cắt đi qua viên gạch trừ khi trùng đúng mép gạch bên trong. Trả về số viên ít nhất phải cắt; tường rỗng trả về 0.",
    ),
    t(
      "0..100 rows; each nonempty row has positive integer widths, total width 1..1000. A cut may have a noninteger coordinate.",
      "Có 0..100 hàng; mỗi hàng không rỗng có độ rộng nguyên dương, tổng rộng 1..1000. Tọa độ đường cắt có thể không nguyên.",
    ),
    [
      {
        input: {
          wall: [
            [1, 2],
            [2, 1],
            [1, 1, 1],
          ],
        },
        output: 1,
      },
      { input: { wall: [[1], [1]] }, output: 2 },
      { input: { wall: [] }, output: 0 },
    ],
    t(
      "Count aligned internal boundaries; the outside edges are forbidden.",
      "Đếm các mép gạch bên trong trùng nhau; không tính hai mép ngoài.",
    ),
    t(
      "Count internal prefix widths and subtract the highest frequency from the row count. O(total bricks) expected time, O(distinct internal widths) space.",
      "Đếm độ rộng tiền tố bên trong, rồi lấy số hàng trừ tần suất lớn nhất. Thời gian kỳ vọng O(tổng số viên), bộ nhớ O(số độ rộng bên trong khác nhau).",
    ),
  ),
  p(
    "best-time-to-buy-and-sell-stock-ii",
    "Lợi nhuận với nhiều giao dịch",
    t(
      "Input {prices} lists daily prices. You may buy and sell repeatedly while holding at most one share, with no fees or short selling. Return the greatest total profit, starting and ending without a share.",
      "Đầu vào {prices} là giá từng ngày. Có thể mua bán nhiều lần nhưng chỉ giữ tối đa một cổ phiếu, không phí và không bán khống. Trả về tổng lợi nhuận lớn nhất, bắt đầu và kết thúc không giữ cổ phiếu.",
    ),
    t(
      "0..1000 integer prices in 0..1000000.",
      "Có 0..1000 mức giá nguyên trong 0..1000000.",
    ),
    [
      { input: { prices: [4, 1, 5, 2, 6] }, output: 8 },
      { input: { prices: [5, 4, 3] }, output: 0 },
      { input: { prices: [] }, output: 0 },
    ],
    t(
      "A run of rising prices can be split into consecutive daily gains.",
      "Một đoạn giá tăng có thể tách thành các khoản tăng giữa hai ngày liên tiếp.",
    ),
    t(
      "Add every positive difference between adjacent prices. O(n) time and O(1) space.",
      "Cộng mọi chênh lệch dương giữa hai ngày liên tiếp. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "subarray-sum-equals-k",
    "Đếm đoạn có tổng bằng k",
    t(
      "Input {values,k}. Return the number of nonempty contiguous subarrays whose sum is k. Distinct start/end indices are distinct subarrays.",
      "Đầu vào {values,k}. Trả về số đoạn liên tục không rỗng có tổng bằng k. Cặp chỉ số đầu/cuối khác nhau được tính là đoạn khác nhau.",
    ),
    t(
      "0..1000 integers in [-1000,1000]; k is an integer in [-1000000,1000000]. Negative values are allowed.",
      "Có 0..1000 số nguyên trong [-1000,1000]; k nguyên trong [-1000000,1000000]. Có thể có số âm.",
    ),
    [
      { input: { values: [1, 1, 1], k: 2 }, output: 2 },
      { input: { values: [0, 0], k: 0 }, output: 3 },
      { input: { values: [], k: 0 }, output: 0 },
    ],
    t(
      "A subarray sum is the difference between two prefix sums.",
      "Tổng một đoạn bằng hiệu của hai tổng tiền tố.",
    ),
    t(
      "Track counts of earlier prefix sums, starting with one zero prefix. At sum s, add the count of s-k before inserting s. Expected O(n) time and O(n) space.",
      "Đếm các tổng tiền tố trước đó, bắt đầu bằng một tiền tố 0. Khi tổng là s, cộng số lần có s-k trước khi thêm s. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "unique-length-3-palindromic-subsequences",
    "Bộ ba đối xứng khác nhau",
    t(
      "Input {text}. Count distinct strings of length 3 obtainable from increasing indices that read the same forwards and backwards. Count a resulting string once even if many index triples produce it.",
      "Đầu vào {text}. Đếm các chuỗi khác nhau dài 3 lấy từ các chỉ số tăng dần và đọc xuôi/ngược như nhau. Mỗi chuỗi kết quả chỉ tính một lần dù có nhiều bộ chỉ số tạo ra nó.",
    ),
    t(
      "0..1000 lowercase ASCII letters. The three chosen indices must be distinct.",
      "Có 0..1000 chữ cái ASCII thường. Ba chỉ số chọn phải khác nhau.",
    ),
    [
      { input: { text: "abaca" }, output: 3 },
      { input: { text: "aaaa" }, output: 1 },
      { input: { text: "ab" }, output: 0 },
    ],
    t(
      "Choose an outer letter, then inspect letters between its first and last occurrences.",
      "Chọn chữ ở hai đầu, rồi xem các chữ nằm giữa lần xuất hiện đầu và cuối của nó.",
    ),
    t(
      "For each of 26 outer letters, count distinct middle letters between its extreme occurrences. O(26n) time and O(26) auxiliary space.",
      "Với mỗi chữ trong 26 chữ làm hai đầu, đếm chữ giữa khác nhau nằm giữa hai lần xuất hiện xa nhất. Thời gian O(26n), bộ nhớ phụ O(26).",
    ),
  ),
  p(
    "minimum-number-of-swaps-to-make-the-string-balanced",
    "Đổi chỗ để cân bằng ngoặc",
    t(
      "Input {brackets} contains equally many [ and ]. In one move, swap any two positions. Return the fewest swaps needed so every prefix has at least as many opening as closing brackets.",
      "Đầu vào {brackets} có số dấu [ và ] bằng nhau. Mỗi lượt được đổi chỗ hai vị trí bất kỳ. Trả về số lượt ít nhất để mọi tiền tố có số ngoặc mở không ít hơn ngoặc đóng.",
    ),
    t(
      "Even length 0..1000; only [ and ], in equal counts. Swaps need not be adjacent.",
      "Độ dài chẵn 0..1000; chỉ có [ và ], số lượng bằng nhau. Hai vị trí đổi chỗ không cần kề nhau.",
    ),
    [
      { input: { brackets: "]][[" }, output: 1 },
      { input: { brackets: "]]][[[" }, output: 2 },
      { input: { brackets: "" }, output: 0 },
    ],
    t(
      "Track the largest deficit of opening brackets across all prefixes.",
      "Theo dõi mức thiếu ngoặc mở lớn nhất trong các tiền tố.",
    ),
    t(
      "If the largest closing surplus is d, a swap can repair two units of deficit; the minimum is ceil(d/2). Scan once: O(n) time, O(1) space.",
      "Nếu mức dư ngoặc đóng lớn nhất là d, một lần đổi có thể sửa hai đơn vị thiếu; kết quả là ceil(d/2). Duyệt một lần: thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "number-of-pairs-of-interchangeable-rectangles",
    "Các cặp hình chữ nhật cùng tỉ lệ",
    t(
      "Input {rectangles} lists [width,height] pairs. Count index pairs i<j whose width/height ratios are exactly equal; rotations are not considered.",
      "Đầu vào {rectangles} liệt kê cặp [width,height]. Đếm cặp chỉ số i<j có tỉ lệ rộng/cao bằng nhau chính xác; không xoay hình.",
    ),
    t(
      "0..1000 rectangles; widths and heights are positive integers in 1..1000.",
      "Có 0..1000 hình chữ nhật; rộng và cao là số nguyên dương trong 1..1000.",
    ),
    [
      {
        input: {
          rectangles: [
            [2, 3],
            [4, 6],
            [3, 2],
          ],
        },
        output: 1,
      },
      {
        input: {
          rectangles: [
            [1, 1],
            [2, 2],
            [3, 3],
          ],
        },
        output: 3,
      },
      { input: { rectangles: [] }, output: 0 },
    ],
    t(
      "Reduce each ratio by the greatest common divisor.",
      "Rút gọn mỗi tỉ lệ bằng ước chung lớn nhất.",
    ),
    t(
      "Hash the reduced width/height pair. Each new rectangle forms as many pairs as earlier equal ratios. O(n log M) time, O(n) space.",
      "Băm cặp rộng/cao đã rút gọn. Mỗi hình mới tạo thêm số cặp bằng số hình cùng tỉ lệ đã gặp. Thời gian O(n log M), bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-product-of-the-length-of-two-palindromic-subsequences",
    "Tích độ dài hai dãy con đối xứng",
    t(
      "Input {text}. Choose two disjoint subsequences, each a palindrome, and maximize the product of their lengths. Disjoint means no index is used twice; unused indices are allowed. Return 0 when two nonempty choices do not exist.",
      "Đầu vào {text}. Chọn hai dãy con đối xứng không dùng chung chỉ số để tích độ dài lớn nhất. Có thể bỏ qua chỉ số. Trả về 0 nếu không chọn được hai dãy con không rỗng.",
    ),
    t(
      "0..12 lowercase ASCII letters; each subsequence preserves input order.",
      "Có 0..12 chữ cái ASCII thường; mỗi dãy con giữ thứ tự đầu vào.",
    ),
    [
      { input: { text: "ababa" }, output: 6 },
      { input: { text: "aa" }, output: 1 },
      { input: { text: "a" }, output: 0 },
    ],
    t(
      "A bitmask describes chosen positions; its complement describes the positions available to the other subsequence.",
      "Bitmask mô tả vị trí đã chọn; phần bù mô tả vị trí còn lại cho dãy con kia.",
    ),
    t(
      "Enumerate palindrome masks and compute the best palindrome length in every mask by subset DP. Maximize best[m]*best[all xor m]. O(n × 2^n) time and O(2^n) space.",
      "Liệt kê mask đối xứng rồi dùng quy hoạch động tập con để tìm độ dài tốt nhất trong từng mask. Tối đa hóa best[m]*best[all xor m]. Thời gian O(n × 2^n), bộ nhớ O(2^n).",
    ),
  ),
  p(
    "grid-game",
    "Hai lượt đi trên lưới hai hàng",
    t(
      "Input {grid} has two equal-length rows of nonnegative scores. Each robot moves from the top-left to bottom-right, going right or down. The first robot's visited cells become zero. The second then maximizes its collected sum. Return the smallest second-robot score the first robot can force.",
      "Đầu vào {grid} có hai hàng điểm không âm bằng độ dài. Mỗi robot đi từ trên-trái đến dưới-phải, chỉ sang phải hoặc xuống. Các ô robot đầu đi qua trở thành 0. Robot thứ hai tối đa hóa tổng điểm của mình. Trả về điểm robot thứ hai nhỏ nhất mà robot đầu có thể buộc được.",
    ),
    t(
      "Exactly 2 rows and 1..1000 columns; integer scores in 0..1000000.",
      "Đúng 2 hàng, từ 1 đến 1000 cột; điểm nguyên trong 0..1000000.",
    ),
    [
      {
        input: {
          grid: [
            [2, 5, 4],
            [1, 5, 1],
          ],
        },
        output: 4,
      },
      { input: { grid: [[9], [8]] }, output: 0 },
      {
        input: {
          grid: [
            [0, 0],
            [0, 0],
          ],
        },
        output: 0,
      },
    ],
    t(
      "The first robot chooses one column to move down; only a top suffix and a bottom prefix can remain useful.",
      "Robot đầu chọn một cột để đi xuống; chỉ một hậu tố hàng trên và tiền tố hàng dưới còn có ích.",
    ),
    t(
      "Maintain remaining top sum and preceding bottom sum. At each turn column, the second robot gets max(topSuffix,bottomPrefix); minimize that maximum. O(n) time, O(1) space.",
      "Giữ tổng hàng trên còn lại và tổng hàng dưới trước đó. Ở mỗi cột xuống, robot thứ hai lấy max(topSuffix,bottomPrefix); chọn giá trị lớn nhất nhỏ nhất. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "find-all-anagrams-in-a-string",
    "Các vị trí bắt đầu một hoán vị",
    t(
      "Input {text,pattern}. Return all starting indices where a contiguous substring of text is an anagram of pattern. Include overlapping matches and return indices in increasing order.",
      "Đầu vào {text,pattern}. Trả về mọi chỉ số bắt đầu đoạn liên tục trong text có các chữ và số lần xuất hiện giống pattern. Tính cả các lần khớp chồng lên nhau và trả chỉ số tăng dần.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters; pattern has 1..1000 lowercase ASCII letters.",
      "text có 0..1000 chữ cái ASCII thường; pattern có 1..1000 chữ cái ASCII thường.",
    ),
    [
      { input: { text: "abccba", pattern: "abc" }, output: [0, 3] },
      { input: { text: "aaaa", pattern: "aa" }, output: [0, 1, 2] },
      { input: { text: "", pattern: "a" }, output: [] },
    ],
    t(
      "Keep a letter-count window exactly as long as pattern.",
      "Giữ cửa sổ đếm chữ có đúng độ dài của pattern.",
    ),
    t(
      "Move a fixed-size window, updating counts for the arriving and departing letters; record windows with matching counts. O(text.length + pattern.length) time and O(26) auxiliary space.",
      "Dịch cửa sổ có độ dài cố định, cập nhật số đếm của chữ đi vào và đi ra; ghi lại cửa sổ có các bộ đếm khớp. Thời gian O(text.length + pattern.length), bộ nhớ phụ O(26).",
    ),
  ),
];
