// Independently authored contracts; intentionally unpublished pending full qualification.
import { algorithmProblem as p, text as t } from "./schema";
export const arraysC = [
  p(
    "find-the-index-of-the-first-occurrence-in-a-string",
    "Vị trí xuất hiện đầu tiên",
    t(
      "Input {text,needle}. Return the smallest zero-based index where needle appears contiguously in text, or -1 if absent. An empty needle starts at index 0.",
      "Đầu vào {text,needle}. Trả về chỉ số từ 0 nhỏ nhất nơi needle xuất hiện liên tiếp trong text, hoặc -1 nếu không có. needle rỗng bắt đầu ở chỉ số 0.",
    ),
    t(
      "text and needle contain 0..1000 lowercase ASCII letters each.",
      "text và needle đều có từ 0 đến 1000 chữ cái ASCII thường.",
    ),
    [
      { input: { text: "bananana", needle: "nana" }, output: 2 },
      { input: { text: "abc", needle: "d" }, output: -1 },
      { input: { text: "", needle: "" }, output: 0 },
    ],
    t(
      "Reuse the matched prefix when a comparison fails.",
      "Tận dụng phần tiền tố đã khớp khi so sánh thất bại.",
    ),
    t(
      "Build needle's prefix table, then scan text with KMP. O(text.length + needle.length) time and O(needle.length) space.",
      "Lập bảng tiền tố của needle rồi duyệt text bằng KMP. Thời gian O(text.length + needle.length), bộ nhớ O(needle.length).",
    ),
  ),
  p(
    "wiggle-sort",
    "Sắp xếp xen kẽ",
    t(
      "Input {values}. Return any rearrangement as a new array satisfying a0 <= a1 >= a2 <= a3 and so on. Preserve every value and its multiplicity. Every valid arrangement is accepted; examples show one possible output.",
      "Đầu vào {values}. Trả một cách sắp lại thành mảng mới thỏa a0 <= a1 >= a2 <= a3 và tiếp tục xen kẽ. Giữ mọi giá trị và số lần xuất hiện. Mọi cách xếp hợp lệ đều được chấp nhận; ví dụ là một kết quả có thể.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]. Input must remain unchanged.",
      "Có 0..1000 số nguyên trong [-1000000,1000000]. Giữ nguyên đầu vào.",
    ),
    [
      { input: { values: [3, 1, 2] }, output: [1, 3, 2] },
      { input: { values: [1, 2, 3, 4] }, output: [1, 3, 2, 4] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "After each swap, the previously established inequality still holds.",
      "Sau mỗi lần đổi, quan hệ vừa tạo ở cặp trước vẫn được giữ.",
    ),
    t(
      "Copy the array and conditionally swap each adjacent pair once. O(n) time, O(1) auxiliary space besides the returned copy.",
      "Sao chép mảng rồi xét đổi mỗi cặp kề nhau đúng một lần. Thời gian O(n), bộ nhớ phụ O(1), chưa tính bản sao trả về.",
    ),
    "wiggle-permutation-v1",
  ),
  p(
    "largest-number",
    "Ghép thành số lớn nhất",
    t(
      "Input {values}. Arrange all nonnegative integers so their decimal strings form the largest possible concatenation. Return that string, without leading zeros; return '0' when every element is zero, and '' for an empty array.",
      "Đầu vào {values}. Sắp xếp các số nguyên không âm để chuỗi chữ số ghép lại lớn nhất. Trả về chuỗi đó, bỏ số 0 thừa ở đầu; trả về '0' nếu mọi phần tử là 0 và '' nếu mảng rỗng.",
    ),
    t(
      "0..1000 integers in [0,1000000000]. Decimal representations have no leading zeros.",
      "Có 0..1000 số nguyên trong [0,1000000000]. Dạng thập phân từng số không có số 0 thừa ở đầu.",
    ),
    [
      { input: { values: [8, 81, 89] }, output: "89881" },
      { input: { values: [0, 0] }, output: "0" },
      { input: { values: [] }, output: "" },
    ],
    t(
      "Compare the two possible concatenations of each pair of strings.",
      "So sánh hai cách ghép của từng cặp chuỗi số.",
    ),
    t(
      "Sort strings by whether a+b exceeds b+a, then concatenate. With at most 10 digits per value, O(n log n) comparisons and O(n) strings plus output space.",
      "Sắp xếp theo việc a+b lớn hơn b+a, rồi ghép chuỗi. Mỗi số tối đa 10 chữ số, cần O(n log n) phép so sánh và O(n) chuỗi ngoài kết quả.",
    ),
  ),
  p(
    "continuous-subarray-sum",
    "Đoạn liên tiếp chia hết",
    t(
      "Input {values,k}. Return whether a contiguous subarray of at least two elements has a sum divisible by k. For k=0, require the subarray sum to be exactly zero. Negative k has the same divisibility meaning as its absolute value.",
      "Đầu vào {values,k}. Trả về liệu có đoạn liên tiếp ít nhất hai phần tử với tổng chia hết cho k hay không. Nếu k=0, tổng phải đúng bằng 0. k âm có ý nghĩa chia hết giống giá trị tuyệt đối của nó.",
    ),
    t(
      "0..1000 integer values in [-1000,1000]; integer k in [-1000,1000].",
      "Có 0..1000 số nguyên trong [-1000,1000]; k nguyên trong [-1000,1000].",
    ),
    [
      { input: { values: [2, 4], k: 3 }, output: true },
      { input: { values: [5], k: 5 }, output: false },
      { input: { values: [3, -3], k: 0 }, output: true },
    ],
    t(
      "Equal prefix remainders describe a divisible difference; retain the earliest index.",
      "Hai tổng tiền tố có cùng số dư tạo hiệu chia hết; giữ chỉ số sớm nhất.",
    ),
    t(
      "Map normalized prefix remainders to their first indices, or exact prefix sums when k is zero. Require index distance at least two. Expected O(n) time and O(n) space.",
      "Lưu chỉ số đầu tiên của từng số dư tiền tố đã chuẩn hóa, hoặc tổng tiền tố khi k bằng 0. Khoảng cách chỉ số phải ít nhất hai. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "push-dominoes",
    "Domino ngã đồng thời",
    t(
      "Input {dominoes} uses L for a left-falling domino, R for a right-falling domino and . for an upright one. Each second, only upright dominoes change: a right-falling left neighbor pushes right, and a left-falling right neighbor pushes left. Opposing simultaneous pushes cancel. Fallen dominoes never change. Return the final stable string.",
      "Đầu vào {dominoes} dùng L cho quân ngã trái, R cho quân ngã phải và . cho quân đứng. Mỗi giây chỉ quân đứng thay đổi: quân bên trái ngã phải đẩy sang phải, quân bên phải ngã trái đẩy sang trái. Hai lực đồng thời đối nhau triệt tiêu. Quân đã ngã không đổi. Trả về chuỗi ổn định cuối cùng.",
    ),
    t(
      "0..1000 characters, each L, R or .; all changes within a second are simultaneous.",
      "Có 0..1000 ký tự L, R hoặc .; mọi thay đổi trong một giây diễn ra đồng thời.",
    ),
    [
      { input: { dominoes: "R...L" }, output: "RR.LL" },
      { input: { dominoes: "L...R" }, output: "L...R" },
      { input: { dominoes: "R..." }, output: "RRRR" },
    ],
    t(
      "Examine the two non-upright boundaries around each run of dots.",
      "Xét hai quân đã ngã ở hai đầu mỗi dãy dấu chấm.",
    ),
    t(
      "Scan intervals between forces, using virtual L and R boundaries. Equal forces fill the gap; R...L fills inward and may leave a center dot; L...R stays upright. O(n) time, O(n) output space.",
      "Duyệt các khoảng giữa lực, thêm biên ảo L và R. Hai lực cùng chiều lấp cả khoảng; R...L lấp từ hai phía và có thể giữ dấu chấm giữa; L...R giữ nguyên. Thời gian O(n), bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "repeated-dna-sequences",
    "Đoạn DNA xuất hiện lặp",
    t(
      "Input {dna}. Return each length-10 contiguous DNA substring that occurs at least twice, including overlapping occurrences. Include each repeated string once, in ascending ASCII order.",
      "Đầu vào {dna}. Trả về từng đoạn DNA liên tiếp dài 10 xuất hiện ít nhất hai lần, kể cả các lần chồng nhau. Mỗi đoạn lặp chỉ xuất hiện một lần trong kết quả, sắp tăng theo ASCII.",
    ),
    t(
      "dna contains 0..1000 uppercase characters from A,C,G,T.",
      "dna có 0..1000 ký tự hoa thuộc A,C,G,T.",
    ),
    [
      { input: { dna: "AAAAAAAAAAA" }, output: ["AAAAAAAAAA"] },
      { input: { dna: "ACGT" }, output: [] },
      {
        input: { dna: "ACGTACGTACGTACGTACGT" },
        output: ["ACGTACGTAC", "CGTACGTACG", "GTACGTACGT", "TACGTACGTA"],
      },
    ],
    t(
      "Track which windows have been seen once and which have repeated.",
      "Theo dõi cửa sổ đã gặp một lần và cửa sổ đã lặp.",
    ),
    t(
      "Scan fixed-length windows with seen and repeated sets, then sort repeated windows. O(n + r log r) time and O(n) space; window size is fixed at 10.",
      "Duyệt cửa sổ cố định bằng tập đã gặp và tập đã lặp, rồi sắp xếp các đoạn lặp. Thời gian O(n + r log r), bộ nhớ O(n); độ dài cửa sổ cố định là 10.",
    ),
  ),
  p(
    "insert-delete-getrandom-o1",
    "Tập hợp với phép lấy mẫu",
    t(
      "Input {operations} starts an empty integer set stored in a dense array. insert(value) appends absent values and returns true, otherwise false. remove(value) returns false when absent; otherwise move the last value into the removed slot, remove the last slot and return true. random(draw) returns array[floor(draw*size)], or null for an empty set. Each draw is a supplied unit random sample, making the trace reproducible. Return one result per operation.",
      "Đầu vào {operations} bắt đầu với tập số nguyên rỗng lưu trong mảng đặc. insert(value) thêm cuối nếu chưa có và trả true, nếu đã có trả false. remove(value) trả false khi không có; nếu có, chuyển phần tử cuối vào vị trí xóa, bỏ ô cuối và trả true. random(draw) trả array[floor(draw*size)], hoặc null nếu rỗng. draw là mẫu ngẫu nhiên đơn vị được cấp sẵn để tái hiện đúng chuỗi thao tác. Trả một kết quả cho mỗi thao tác.",
    ),
    t(
      "0..1000 operations. Values are integers in [-1000000,1000000]. draw is a finite JSON number with 0 <= draw < 1. Interpret draw and draw*size using IEEE 754 binary64 (ordinary double precision), then take floor. Implement insert,remove and sampling in expected O(1) time; do not use external randomness.",
      "Có 0..1000 thao tác. Giá trị nguyên trong [-1000000,1000000]. draw là số JSON hữu hạn với 0 <= draw < 1. Dùng số thực double theo IEEE 754 binary64 cho draw và phép nhân draw*size rồi lấy phần nguyên dưới. Cài đặt thêm, xóa và lấy mẫu trong thời gian kỳ vọng O(1); không dùng nguồn ngẫu nhiên bên ngoài.",
    ),
    [
      {
        input: {
          operations: [
            { op: "insert", value: 7 },
            { op: "insert", value: 9 },
            { op: "random", draw: 0.75 },
            { op: "remove", value: 7 },
            { op: "random", draw: 0 },
          ],
        },
        output: [true, true, 9, true, 9],
      },
      {
        input: {
          operations: [
            { op: "insert", value: 2 },
            { op: "insert", value: 2 },
            { op: "remove", value: 3 },
          ],
        },
        output: [true, false, false],
      },
      { input: { operations: [{ op: "random", draw: 0.5 }] }, output: [null] },
    ],
    t(
      "Maintain both a dense array and a value-to-index map.",
      "Duy trì mảng đặc cùng bảng ánh xạ từ giá trị sang chỉ số.",
    ),
    t(
      "Use a hash map for membership and indices, and swap the tail into a removed slot. Uniform draws select uniform array indices. Expected O(q) total time and O(q) space for q operations.",
      "Dùng bảng băm lưu vị trí và chuyển phần tử cuối vào ô bị xóa. Mẫu đơn vị đều chọn chỉ số mảng đều. Tổng thời gian kỳ vọng O(q), bộ nhớ O(q) với q thao tác.",
    ),
  ),
  p(
    "check-if-a-string-contains-all-binary-codes-of-size-k",
    "Đủ mọi mã nhị phân",
    t(
      "Input {bits,k}. Return whether every possible binary string of length k appears as a contiguous substring of bits. Overlapping windows count.",
      "Đầu vào {bits,k}. Trả về liệu mọi chuỗi nhị phân độ dài k đều xuất hiện liên tiếp trong bits hay không. Các cửa sổ chồng nhau vẫn được tính.",
    ),
    t(
      "bits contains 0..1000 characters 0 or 1; integer k is 1..15.",
      "bits có 0..1000 ký tự 0 hoặc 1; k nguyên từ 1 đến 15.",
    ),
    [
      { input: { bits: "00110", k: 2 }, output: true },
      { input: { bits: "000", k: 1 }, output: false },
      { input: { bits: "", k: 3 }, output: false },
    ],
    t(
      "There must be at least 2^k windows; encode a window as an integer.",
      "Phải có ít nhất 2^k cửa sổ; mã hóa từng cửa sổ thành số nguyên.",
    ),
    t(
      "Reject when there are too few windows. Otherwise roll a k-bit mask and count distinct masks. O(n) time and O(min(n,2^k)) space.",
      "Loại ngay nếu thiếu cửa sổ. Nếu đủ, trượt mặt nạ k bit và đếm mặt nạ khác nhau. Thời gian O(n), bộ nhớ O(min(n,2^k)).",
    ),
  ),
  p(
    "range-sum-query-2d-immutable",
    "Tổng hình chữ nhật bất biến",
    t(
      "Input {matrix,queries}. Each query [top,left,bottom,right] uses inclusive zero-based row and column bounds. Return the sum in each rectangle, in query order. No updates occur.",
      "Đầu vào {matrix,queries}. Mỗi truy vấn [top,left,bottom,right] dùng chỉ số hàng, cột từ 0 và gồm cả hai biên. Trả tổng trong từng hình chữ nhật theo thứ tự truy vấn. Không có cập nhật.",
    ),
    t(
      "matrix is rectangular with 0..30 rows and 0..30 columns; integer cells in [-1000,1000]. At most 1000 queries with top<=bottom and left<=right inside the matrix. An empty dimension permits no queries.",
      "matrix là hình chữ nhật có 0..30 hàng, 0..30 cột; ô nguyên trong [-1000,1000]. Tối đa 1000 truy vấn với top<=bottom, left<=right nằm trong ma trận. Nếu có chiều rỗng thì không có truy vấn.",
    ),
    [
      {
        input: {
          matrix: [
            [1, 2],
            [3, 4],
          ],
          queries: [
            [0, 1, 1, 1],
            [0, 0, 1, 1],
          ],
        },
        output: [6, 10],
      },
      { input: { matrix: [[-2]], queries: [[0, 0, 0, 0]] }, output: [-2] },
      { input: { matrix: [], queries: [] }, output: [] },
    ],
    t(
      "Use four prefix sums to isolate a rectangle.",
      "Dùng bốn tổng tiền tố để tách một hình chữ nhật.",
    ),
    t(
      "Build a padded two-dimensional prefix-sum table. Inclusion-exclusion answers each query in O(1). O(rows*columns + q) time and O(rows*columns) space.",
      "Lập bảng tổng tiền tố hai chiều có hàng và cột đệm. Bù trừ trả lời mỗi truy vấn trong O(1). Thời gian O(rows*columns + q), bộ nhớ O(rows*columns).",
    ),
  ),
  p(
    "non-decreasing-array",
    "Sửa tối đa một số để tăng không giảm",
    t(
      "Input {values}. Return whether changing at most one element to an integer in the allowed value range can make the array non-decreasing. The input is not modified.",
      "Đầu vào {values}. Trả về liệu có thể đổi tối đa một phần tử thành số nguyên trong miền cho phép để mảng tăng không giảm hay không. Không sửa đầu vào.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]. Equal neighbors are allowed.",
      "Có 0..1000 số nguyên trong [-1000000,1000000]. Hai phần tử kề nhau được phép bằng nhau.",
    ),
    [
      { input: { values: [4, 2, 3] }, output: true },
      { input: { values: [3, 4, 2, 3] }, output: false },
      { input: { values: [] }, output: true },
    ],
    t(
      "At an inversion, decide whether lowering the left or raising the right preserves the previous boundary.",
      "Khi gặp cặp giảm, xét hạ số trái hay nâng số phải để giữ quan hệ với phần trước.",
    ),
    t(
      "Scan a copy and repair each inversion by lowering the left value when safe, otherwise raising the right. A second repair proves failure. O(n) time and O(n) copy space.",
      "Duyệt bản sao, sửa cặp giảm bằng cách hạ số trái nếu an toàn, nếu không thì nâng số phải. Cần sửa lần thứ hai nghĩa là thất bại. Thời gian O(n), bộ nhớ bản sao O(n).",
    ),
  ),
  p(
    "first-missing-positive",
    "Số dương nhỏ nhất còn thiếu",
    t(
      "Input {values}. Return the smallest strictly positive integer absent from the array. Duplicates and nonpositive values are allowed; preserve the input.",
      "Đầu vào {values}. Trả về số nguyên dương nhỏ nhất không có trong mảng. Được có số trùng và số không dương; giữ nguyên đầu vào.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [3, 4, -1, 1] }, output: 2 },
      { input: { values: [1, 2, 2] }, output: 3 },
      { input: { values: [] }, output: 1 },
    ],
    t(
      "Only values from 1 to the array length need their own slots.",
      "Chỉ các số từ 1 đến độ dài mảng cần vị trí riêng.",
    ),
    t(
      "On a copy, cyclically move each in-range value v into slot v-1, skipping duplicates. The first mismatched slot determines the answer. O(n) time and O(1) auxiliary space besides the copy.",
      "Trên bản sao, chuyển mỗi số v trong miền vào ô v-1, bỏ qua số trùng. Ô đầu tiên không khớp xác định đáp án. Thời gian O(n), bộ nhớ phụ O(1) ngoài bản sao.",
    ),
  ),
  p(
    "sign-of-the-product-of-an-array",
    "Dấu của tích",
    t(
      "Input {values}. Return -1,0 or 1 for the sign of the product of all elements. The empty product is 1. Do not compute a potentially overflowing full product.",
      "Đầu vào {values}. Trả -1,0 hoặc 1 biểu thị dấu của tích mọi phần tử. Tích rỗng bằng 1. Không tính toàn bộ tích có thể tràn số.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000].",
      "Có 0..1000 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { values: [-2, 3, -4] }, output: 1 },
      { input: { values: [5, 0, -1] }, output: 0 },
      { input: { values: [] }, output: 1 },
    ],
    t(
      "A zero dominates; otherwise only negative-count parity matters.",
      "Có số 0 thì tích bằng 0; nếu không chỉ cần tính chẵn lẻ của số lượng số âm.",
    ),
    t(
      "Return zero on a zero; flip a sign bit for each negative. O(n) time and O(1) auxiliary space.",
      "Trả 0 khi gặp số 0; đổi dấu mỗi lần gặp số âm. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "find-the-difference-of-two-arrays",
    "Các giá trị chỉ có ở một mảng",
    t(
      "Input {a,b}. Return [onlyA,onlyB], where onlyA contains distinct values present in a but absent from b, and onlyB reverses the roles. Sort each result in ascending numeric order.",
      "Đầu vào {a,b}. Trả [onlyA,onlyB], trong đó onlyA gồm các giá trị khác nhau có trong a nhưng không có trong b, onlyB làm ngược lại. Sắp từng mảng kết quả tăng theo giá trị số.",
    ),
    t(
      "Each array has 0..1000 integers in [-1000000,1000000].",
      "Mỗi mảng có 0..1000 số nguyên trong [-1000000,1000000].",
    ),
    [
      { input: { a: [1, 2, 2], b: [2, 3] }, output: [[1], [3]] },
      { input: { a: [4], b: [4] }, output: [[], []] },
      { input: { a: [], b: [-2, -2] }, output: [[], [-2]] },
    ],
    t(
      "Use sets for membership, then sort the two differences.",
      "Dùng tập hợp kiểm tra phần tử rồi sắp xếp hai hiệu tập hợp.",
    ),
    t(
      "Create two sets, filter by membership in the other, then sort. Expected O(a.length+b.length+r log r) time and O(a.length+b.length) space.",
      "Tạo hai tập hợp, lọc theo việc không thuộc tập kia rồi sắp xếp. Thời gian kỳ vọng O(a.length+b.length+r log r), bộ nhớ O(a.length+b.length).",
    ),
  ),
  p(
    "design-parking-system",
    "Quản lý chỗ đỗ theo loại",
    t(
      "Input {capacity,cars}. capacity gives big,medium and small space counts. Car types 1,2,3 mean big,medium,small respectively. For each arriving car, reserve one space of that exact type and return true if available, otherwise false. Spaces are not interchangeable and no car leaves. Each input starts a fresh parking system.",
      "Đầu vào {capacity,cars}. capacity cho số chỗ big,medium,small. Loại xe 1,2,3 lần lượt là lớn,vừa,nhỏ. Với mỗi xe đến, giữ một chỗ đúng loại và trả true nếu còn, nếu hết trả false. Không đổi loại chỗ và không có xe rời đi. Mỗi đầu vào bắt đầu bãi đỗ mới.",
    ),
    t(
      "Each capacity is an integer 0..1000; cars has 0..1000 integers from 1,2,3.",
      "Mỗi sức chứa là số nguyên 0..1000; cars có 0..1000 số nguyên thuộc 1,2,3.",
    ),
    [
      {
        input: {
          capacity: { big: 1, medium: 0, small: 1 },
          cars: [1, 2, 3, 1],
        },
        output: [true, false, true, false],
      },
      {
        input: { capacity: { big: 2, medium: 2, small: 0 }, cars: [3, 3] },
        output: [false, false],
      },
      {
        input: { capacity: { big: 0, medium: 0, small: 0 }, cars: [] },
        output: [],
      },
    ],
    t(
      "Keep one remaining-space counter for each exact car type.",
      "Giữ một bộ đếm chỗ còn lại cho từng loại xe.",
    ),
    t(
      "Decrement the matching counter only after a successful arrival. O(q) time and O(1) auxiliary space besides the result.",
      "Chỉ giảm bộ đếm đúng loại khi nhận xe thành công. Thời gian O(q), bộ nhớ phụ O(1) ngoài kết quả.",
    ),
  ),
  p(
    "number-of-zero-filled-subarrays",
    "Đếm đoạn toàn số 0",
    t(
      "Input {values}. Count nonempty contiguous subarrays containing only zeros. Different index intervals count separately.",
      "Đầu vào {values}. Đếm các đoạn liên tiếp không rỗng chỉ chứa số 0. Các khoảng chỉ số khác nhau được tính riêng.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]. Answer is at most 500500.",
      "Có 0..1000 số nguyên trong [-1000000,1000000]. Đáp án không vượt quá 500500.",
    ),
    [
      { input: { values: [0, 0, 2, 0] }, output: 4 },
      { input: { values: [1, 2] }, output: 0 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "A zero extending a run of length r contributes r new intervals.",
      "Số 0 kéo dài dãy thành độ dài r tạo thêm r đoạn mới.",
    ),
    t(
      "Track the current zero-run length and add it to the answer at each zero. Reset on nonzero values. O(n) time and O(1) space.",
      "Giữ độ dài dãy 0 hiện tại và cộng vào kết quả khi gặp số 0. Đặt lại khi gặp số khác 0. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "optimal-partition-of-string",
    "Chia chuỗi không trùng chữ",
    t(
      "Input {text}. Partition the whole string into the fewest nonempty contiguous pieces so no piece contains a repeated letter. Return that minimum piece count; an empty string needs zero pieces.",
      "Đầu vào {text}. Chia toàn bộ chuỗi thành ít đoạn liên tiếp không rỗng nhất sao cho mỗi đoạn không lặp chữ. Trả số đoạn tối thiểu; chuỗi rỗng cần 0 đoạn.",
    ),
    t(
      "text has 0..1000 lowercase ASCII letters.",
      "text có 0..1000 chữ cái ASCII thường.",
    ),
    [
      { input: { text: "abac" }, output: 2 },
      { input: { text: "aaaa" }, output: 4 },
      { input: { text: "" }, output: 0 },
    ],
    t(
      "Keep extending the current piece until the next letter repeats.",
      "Tiếp tục kéo dài đoạn hiện tại đến khi chữ tiếp theo bị lặp.",
    ),
    t(
      "Greedily start a new piece exactly when the next letter already occurs in the current piece. O(n) time and O(26) space.",
      "Tham lam mở đoạn mới đúng khi chữ tiếp theo đã có trong đoạn hiện tại. Thời gian O(n), bộ nhớ O(26).",
    ),
  ),
  p(
    "design-underground-system",
    "Theo dõi hành trình và thời gian trung bình",
    t(
      "Input {operations} starts a fresh transit log. checkIn(id,station,time) opens a trip; checkOut(id,station,time) closes it. Both return null. average(from,to) returns {totalTime,tripCount} for completed trips on that directed route, or null if none; average duration is exactly totalTime/tripCount. Ongoing trips do not count. Return results in operation order.",
      "Đầu vào {operations} bắt đầu sổ hành trình mới. checkIn(id,station,time) mở chuyến; checkOut(id,station,time) đóng chuyến. Cả hai trả null. average(from,to) trả {totalTime,tripCount} của các chuyến đã hoàn tất theo đúng chiều, hoặc null nếu chưa có; thời gian trung bình bằng chính xác totalTime/tripCount. Chuyến chưa kết thúc không được tính. Trả kết quả theo thứ tự thao tác.",
    ),
    t(
      "0..1000 operations. IDs are integers 0..1000000. Station names have 1..20 ASCII letters and are case-sensitive. Check-in/out times are integers 0..1000000, globally non-decreasing. A passenger has at most one active trip; checkout requires an active trip and a strictly later time. The same passenger may travel again after checkout.",
      "Có 0..1000 thao tác. ID nguyên 0..1000000. Tên ga có 1..20 chữ cái ASCII, phân biệt hoa thường. Thời điểm vào/ra nguyên 0..1000000, không giảm trên toàn chuỗi. Mỗi khách tối đa một chuyến đang mở; ra ga cần chuyến đang mở và thời điểm lớn hơn lúc vào. Khách được đi lại sau khi kết thúc chuyến.",
    ),
    [
      {
        input: {
          operations: [
            { op: "checkIn", id: 1, station: "A", time: 2 },
            { op: "checkOut", id: 1, station: "B", time: 7 },
            { op: "average", from: "A", to: "B" },
          ],
        },
        output: [null, null, { totalTime: 5, tripCount: 1 }],
      },
      {
        input: { operations: [{ op: "average", from: "A", to: "B" }] },
        output: [null],
      },
      {
        input: {
          operations: [
            { op: "checkIn", id: 2, station: "B", time: 0 },
            { op: "average", from: "B", to: "A" },
          ],
        },
        output: [null, null],
      },
    ],
    t(
      "Separate active passengers from aggregate completed-route statistics.",
      "Tách khách đang đi khỏi thống kê của tuyến đã hoàn thành.",
    ),
    t(
      "Map IDs to active check-ins and directed station pairs to duration totals and counts. Each operation takes expected O(1); total space O(q). Return exact integer aggregates to avoid floating-point rounding.",
      "Ánh xạ ID đến lần vào ga đang mở, cặp ga có hướng đến tổng thời gian và số chuyến. Mỗi thao tác có thời gian kỳ vọng O(1), tổng bộ nhớ O(q). Trả tổng và số lượng nguyên để tránh sai số số thực.",
    ),
  ),
  p(
    "minimum-penalty-for-a-shop",
    "Giờ đóng cửa ít phạt nhất",
    t(
      "Input {customers} gives one Y or N for each hour. Closing at integer hour j in [0,n] keeps hours before j open and later hours closed. Each open N hour and each closed Y hour costs one penalty. Return the earliest closing hour achieving minimum penalty.",
      "Đầu vào {customers} cho Y hoặc N theo từng giờ. Đóng lúc j nguyên trong [0,n] nghĩa là mở các giờ trước j và đóng các giờ từ j. Mỗi giờ N khi mở và mỗi giờ Y khi đóng bị phạt một điểm. Trả giờ đóng sớm nhất đạt phạt nhỏ nhất.",
    ),
    t(
      "customers has 0..1000 characters Y or N. n is its length.",
      "customers có 0..1000 ký tự Y hoặc N. n là độ dài chuỗi.",
    ),
    [
      { input: { customers: "YYNY" }, output: 2 },
      { input: { customers: "NY" }, output: 0 },
      { input: { customers: "" }, output: 0 },
    ],
    t(
      "Moving closing time one hour changes only that hour's penalty.",
      "Dời giờ đóng thêm một giờ chỉ thay đổi điểm phạt của đúng giờ đó.",
    ),
    t(
      "Start with all Y hours penalized, then scan boundaries, adding one for N and subtracting one for Y. Update the best hour only on strict improvement. O(n) time and O(1) space.",
      "Bắt đầu với điểm phạt bằng số giờ Y, rồi duyệt biên, cộng một khi qua N và trừ một khi qua Y. Chỉ đổi giờ tốt nhất nếu điểm giảm hẳn. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "text-justification",
    "Căn đều dòng chữ",
    t(
      "Input {words,width}. Greedily place as many words as fit on each line using at least one space between words. Fully justify every non-final line: distribute spaces as evenly as possible, with extra spaces in leftmost gaps. A single-word line and the final line use single spaces between words and trailing spaces to reach width. Return the lines; empty words gives []. Preserve word order.",
      "Đầu vào {words,width}. Tham lam đặt nhiều từ nhất vừa mỗi dòng, ít nhất một khoảng trắng giữa hai từ. Căn đều các dòng chưa phải cuối: chia khoảng trắng đều nhất, phần dư ưu tiên khe bên trái. Dòng một từ và dòng cuối dùng một khoảng trắng giữa từ, thêm khoảng trắng cuối cho đủ width. Trả các dòng; words rỗng cho []. Giữ thứ tự từ.",
    ),
    t(
      "width is an integer 1..100. There are 0..100 nonempty lowercase ASCII words, each at most width characters; total word characters <=1000.",
      "width nguyên 1..100. Có 0..100 từ ASCII thường không rỗng, mỗi từ dài tối đa width; tổng ký tự của các từ <=1000.",
    ),
    [
      {
        input: { words: ["a", "bb", "c", "dd"], width: 6 },
        output: ["a bb c", "dd    "],
      },
      {
        input: { words: ["ab", "cd", "e"], width: 5 },
        output: ["ab cd", "e    "],
      },
      { input: { words: [], width: 3 }, output: [] },
    ],
    t(
      "Choose the line's words before distributing its spaces.",
      "Chọn xong các từ của dòng rồi mới chia khoảng trắng.",
    ),
    t(
      "Greedily pack each line. For non-final multiword lines divide width minus letter count by gap count and put remainders leftmost. O(total input characters + output characters) time and output-sized space.",
      "Tham lam xếp từng dòng. Với dòng nhiều từ chưa cuối, chia width trừ số chữ cho số khe và đặt phần dư bên trái. Thời gian O(tổng ký tự đầu vào + ký tự đầu ra), bộ nhớ theo kích thước đầu ra.",
    ),
  ),
  p(
    "naming-a-company",
    "Đổi chữ đầu để tạo hai tên mới",
    t(
      "Input {ideas} contains distinct lowercase names. Choose an ordered pair of different ideas and swap their first letters. Count pairs for which both resulting names are absent from the original ideas. The two selection orders count separately.",
      "Đầu vào {ideas} chứa các tên chữ thường khác nhau. Chọn một cặp có thứ tự gồm hai tên khác nhau rồi đổi chữ đầu. Đếm các cặp mà cả hai tên mới đều không có trong ideas ban đầu. Hai thứ tự chọn được tính riêng.",
    ),
    t(
      "0..100 unique lowercase ASCII names, each length 1..20; total length <=1000.",
      "Có 0..100 tên ASCII thường khác nhau, mỗi tên dài 1..20; tổng độ dài <=1000.",
    ),
    [
      { input: { ideas: ["ax", "by"] }, output: 2 },
      { input: { ideas: ["ax", "bx"] }, output: 0 },
      { input: { ideas: [] }, output: 0 },
    ],
    t(
      "Group suffixes by first letter and remove shared suffixes from both groups.",
      "Nhóm các hậu tố theo chữ đầu và bỏ hậu tố chung khỏi cả hai nhóm.",
    ),
    t(
      "For each pair of first-letter groups, count common suffixes c and add 2*(sizeA-c)*(sizeB-c). Expected O(total characters + 26*n) time and O(total characters) space.",
      "Với mỗi cặp nhóm chữ đầu, đếm c hậu tố chung rồi cộng 2*(sizeA-c)*(sizeB-c). Thời gian kỳ vọng O(tổng ký tự + 26*n), bộ nhớ O(tổng ký tự).",
    ),
  ),
];
