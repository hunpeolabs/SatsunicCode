import { algorithmProblem as p, text as t } from "./schema";
export const mathGeometry = [
  p(
    "excel-sheet-column-title",
    "Tên cột bảng tính",
    t(
      "Input {number}. Number columns from 1 using A..Z, then AA..AZ, BA..BZ, and so on. Return the uppercase column label. There is no zero column.",
      "Đầu vào {number}. Đánh số cột từ 1 bằng A..Z, tiếp đến AA..AZ, BA..BZ và tiếp tục như vậy. Trả tên cột viết hoa. Không có cột số 0.",
    ),
    t(
      "Integer number in [1,2147483647]; no extra keys.",
      "number nguyên trong [1,2147483647]; không có khóa khác.",
    ),
    [
      { input: { number: 53 }, output: "BA" },
      { input: { number: 28 }, output: "AB" },
      { input: { number: 1 }, output: "A" },
    ],
    t(
      "Each position uses digits 1 through 26 rather than 0 through 25.",
      "Mỗi vị trí dùng chữ số từ 1 đến 26, thay vì từ 0 đến 25.",
    ),
    t(
      "Subtract one before taking each base-26 remainder, prepend its letter, and divide by 26. O(log26(number)) time and output space.",
      "Trừ 1 trước mỗi lần lấy dư cơ số 26, thêm chữ tương ứng ở đầu rồi chia cho 26. Thời gian và bộ nhớ kết quả O(log26(number)).",
    ),
  ),
  p(
    "greatest-common-divisor-of-strings",
    "Khối lặp chung dài nhất",
    t(
      "Input {a,b}. Return the longest nonempty uppercase string that can be repeated a positive whole number of times to produce each of a and b. Return an empty string if no such block exists.",
      "Đầu vào {a,b}. Trả chuỗi chữ hoa không rỗng dài nhất mà khi lặp một số nguyên dương lần sẽ tạo được cả a và b. Không có khối như vậy thì trả chuỗi rỗng.",
    ),
    t(
      "a and b contain 1..200 ASCII uppercase letters each; no extra keys.",
      "a và b mỗi chuỗi có 1..200 chữ hoa ASCII; không có khóa khác.",
    ),
    [
      { input: { a: "ABABABAB", b: "ABAB" }, output: "ABAB" },
      { input: { a: "XYXY", b: "XY" }, output: "XY" },
      { input: { a: "ABAB", b: "ABAC" }, output: "" },
    ],
    t(
      "Two strings made from the same repeated block commute under concatenation.",
      "Hai chuỗi tạo từ cùng một khối lặp sẽ cho cùng kết quả khi đổi thứ tự nối.",
    ),
    t(
      "If a+b differs from b+a, return empty. Otherwise return the prefix with length gcd(a.length,b.length). O(a.length+b.length) time and temporary string space.",
      "Nếu a+b khác b+a, trả rỗng. Nếu bằng nhau, lấy tiền tố có độ dài gcd(a.length,b.length). Thời gian và bộ nhớ chuỗi tạm O(a.length+b.length).",
    ),
  ),
  p(
    "count-odd-numbers-in-an-interval-range",
    "Đếm số lẻ trong đoạn đóng",
    t(
      "Input {low,high}. Count odd integers in the inclusive interval [low,high], including both endpoints when odd.",
      "Đầu vào {low,high}. Đếm số nguyên lẻ trong đoạn đóng [low,high], tính cả đầu mút nếu là số lẻ.",
    ),
    t(
      "Integer 0 <= low <= high <= 1000000000; no extra keys.",
      "low,high nguyên và 0 <= low <= high <= 1000000000; không có khóa khác.",
    ),
    [
      { input: { low: 3, high: 7 }, output: 3 },
      { input: { low: 0, high: 0 }, output: 0 },
      { input: { low: 8, high: 14 }, output: 3 },
    ],
    t(
      "Count odds up to each endpoint and subtract the prefix before low.",
      "Đếm số lẻ tới mỗi đầu mút rồi trừ phần trước low.",
    ),
    t(
      "Return floor((high+1)/2)-floor(low/2). O(1) time and space with exact integer arithmetic under these bounds.",
      "Trả floor((high+1)/2)-floor(low/2). Thời gian và bộ nhớ O(1); các phép tính nguyên chính xác trong giới hạn đã nêu.",
    ),
  ),
  p(
    "matrix-diagonal-sum",
    "Tổng hai đường chéo",
    t(
      "Input {matrix} is a square integer matrix. Sum cells on either main or anti-diagonal. Count their shared center only once. Empty matrix returns 0.",
      "Đầu vào {matrix} là ma trận vuông số nguyên. Cộng các ô thuộc đường chéo chính hoặc phụ. Ô giữa chung chỉ tính một lần. Ma trận rỗng trả 0.",
    ),
    t(
      "Side length 0..30; each row has the same length as the number of rows; cells in [-10000,10000]; no extra keys.",
      "Cạnh dài 0..30; độ dài mỗi hàng bằng số hàng; ô thuộc [-10000,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [2, 3, 4],
            [5, 9, 7],
            [8, 1, 6],
          ],
        },
        output: 29,
      },
      {
        input: {
          matrix: [
            [1, 2],
            [3, 4],
          ],
        },
        output: 10,
      },
      { input: { matrix: [] }, output: 0 },
    ],
    t(
      "A center cell is shared exactly when the side length is odd.",
      "Chỉ ma trận có cạnh lẻ mới có ô giữa thuộc cả hai đường chéo.",
    ),
    t(
      "Visit both diagonal positions in every row and skip the second when the columns coincide. O(n) time and O(1) extra space.",
      "Duyệt hai vị trí chéo của mỗi hàng, bỏ vị trí thứ hai khi cùng cột. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "max-points-on-a-line",
    "Nhiều điểm thẳng hàng nhất",
    t(
      "Input {points} lists [x,y] integer coordinates. Return the largest number of listed occurrences lying on one infinite straight line. Repeated coordinates count with their multiplicity. Empty input returns 0; a single distinct location can lie on any line.",
      "Đầu vào {points} liệt kê tọa độ nguyên [x,y]. Trả số lần xuất hiện lớn nhất cùng nằm trên một đường thẳng vô hạn. Tọa độ lặp được tính đủ số lần. Đầu vào rỗng trả 0; một vị trí phân biệt có thể nằm trên bất kỳ đường thẳng nào.",
    ),
    t(
      "0..60 points; x,y in [-1000000000,1000000000]; each point has exactly two integers; no extra keys.",
      "Có 0..60 điểm; x,y trong [-1000000000,1000000000]; mỗi điểm có đúng hai số nguyên; không có khóa khác.",
    ),
    [
      {
        input: {
          points: [
            [0, 0],
            [2, 2],
            [4, 4],
            [0, 1],
          ],
        },
        output: 3,
      },
      {
        input: {
          points: [
            [0, 0],
            [0, 0],
            [1, 1],
            [2, 0],
          ],
        },
        output: 3,
      },
      {
        input: {
          points: [
            [-1000000000, -1000000000],
            [1000000000, 999999999],
            [999999999, 999999998],
          ],
        },
        output: 2,
      },
    ],
    t(
      "For each anchor, group normalized integer directions; count coincident points separately.",
      "Với mỗi điểm gốc, nhóm hướng nguyên đã rút gọn; đếm riêng các điểm trùng tọa độ.",
    ),
    t(
      "For every anchor reduce (dx,dy) by their gcd and choose a common sign; the largest direction group plus coincident occurrences gives its answer. Use exact integer arithmetic for direction normalization. O(n^2 log C) arithmetic time and O(n) groups.",
      "Với mỗi gốc, chia (dx,dy) cho gcd rồi thống nhất dấu; nhóm hướng lớn nhất cộng các điểm trùng là đáp án tại gốc. Dùng phép tính nguyên chính xác để chuẩn hóa hướng. Thời gian số học O(n^2 log C), lưu O(n) nhóm.",
    ),
  ),
  p(
    "rotate-image",
    "Xoay ma trận vuông sang phải",
    t(
      "Input {matrix} is a square integer matrix. Return its 90-degree clockwise rotation, with output[r][c] = input[n-1-c][r]. Empty input returns [].",
      "Đầu vào {matrix} là ma trận vuông số nguyên. Trả ma trận xoay 90 độ theo chiều kim đồng hồ, với output[r][c] = input[n-1-c][r]. Đầu vào rỗng trả [].",
    ),
    t(
      "Side length 0..20; exactly n cells per row; cells in [-10000,10000]; no extra keys.",
      "Cạnh dài 0..20; mỗi hàng có đúng n ô; ô trong [-10000,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [2, 5],
            [7, 9],
          ],
        },
        output: [
          [7, 2],
          [9, 5],
        ],
      },
      { input: { matrix: [[4]] }, output: [[4]] },
      { input: { matrix: [] }, output: [] },
    ],
    t(
      "A clockwise rotation is a transpose followed by reversing each row.",
      "Xoay theo chiều kim đồng hồ bằng chuyển vị rồi đảo từng hàng.",
    ),
    t(
      "Copy the matrix, swap across the main diagonal, then reverse each row. O(n^2) time, O(n^2) returned matrix storage and O(1) working space beyond that copy.",
      "Sao chép ma trận, đổi chỗ qua đường chéo chính rồi đảo mỗi hàng. Thời gian O(n^2), lưu ma trận trả về O(n^2), bộ nhớ làm việc O(1) ngoài bản sao đó.",
    ),
  ),
  p(
    "spiral-matrix",
    "Đọc ma trận theo vòng xoắn",
    t(
      "Input {matrix} is rectangular. Return every cell once in clockwise spiral order, starting at the top-left and initially moving right. Empty rows or zero columns give [].",
      "Đầu vào {matrix} hình chữ nhật. Trả mỗi ô đúng một lần theo vòng xoắn chiều kim đồng hồ, bắt đầu ở trên trái và đi sang phải trước. Không có hàng hoặc không có cột thì trả [].",
    ),
    t(
      "0..20 rows and columns; equal row lengths; integer cells in [-10000,10000]; no extra keys.",
      "Có 0..20 hàng và cột; các hàng cùng độ dài; ô nguyên trong [-10000,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [1, 4, 7],
            [2, 5, 8],
          ],
        },
        output: [1, 4, 7, 8, 5, 2],
      },
      { input: { matrix: [[9], [8], [7]] }, output: [9, 8, 7] },
      { input: { matrix: [] }, output: [] },
    ],
    t(
      "After reading an outer edge, shrink its boundary before reading the opposite edge.",
      "Sau khi đọc một cạnh ngoài, thu biên đó trước khi đọc cạnh đối diện.",
    ),
    t(
      "Track top,bottom,left,right boundaries and read each surviving edge in order, checking for a remaining row/column. O(rows*columns) time and output space, O(1) working space.",
      "Giữ biên trên,dưới,trái,phải, đọc lần lượt các cạnh còn lại và kiểm tra còn hàng/cột. Thời gian và đầu ra O(rows*columns), bộ nhớ làm việc O(1).",
    ),
  ),
  p(
    "spiral-matrix-ii",
    "Điền số theo vòng xoắn",
    t(
      "Input {size}. Return a size-by-size matrix containing integers 1 through size^2 in clockwise spiral order, starting at the top-left and initially moving right. Size 0 returns [].",
      "Đầu vào {size}. Trả ma trận size-by-size chứa các số nguyên từ 1 đến size^2 theo vòng xoắn chiều kim đồng hồ, bắt đầu trên trái và đi sang phải trước. size bằng 0 trả [].",
    ),
    t(
      "Integer size in [0,20]; no extra keys.",
      "size nguyên trong [0,20]; không có khóa khác.",
    ),
    [
      {
        input: { size: 2 },
        output: [
          [1, 2],
          [4, 3],
        ],
      },
      { input: { size: 1 }, output: [[1]] },
      { input: { size: 0 }, output: [] },
    ],
    t(
      "A boundary or an already-filled next cell means it is time to turn right.",
      "Gặp biên hoặc ô đã điền thì đổi hướng sang phải.",
    ),
    t(
      "Allocate the result, walk right/down/left/up and turn when the next cell is invalid or filled. O(size^2) time and result space.",
      "Tạo ma trận kết quả, đi phải/xuống/trái/lên và rẽ khi ô tiếp không hợp lệ hoặc đã điền. Thời gian và bộ nhớ kết quả O(size^2).",
    ),
  ),
  p(
    "set-matrix-zeroes",
    "Xóa hàng và cột có số không",
    t(
      "Input {matrix}. Return a matrix where every row and column that contained a zero in the original input becomes all zero. Zeros created during this process do not trigger further clearing. Other cells keep their value. Empty dimensions preserve the input shape.",
      "Đầu vào {matrix}. Trả ma trận mà mỗi hàng và cột từng chứa số 0 trong đầu vào ban đầu đều thành 0. Số 0 mới tạo không làm xóa thêm hàng/cột. Các ô khác giữ nguyên. Có chiều rỗng thì giữ nguyên hình dạng đầu vào.",
    ),
    t(
      "Rectangular 0..20 rows and columns; integer cells in [-10000,10000]; no extra keys.",
      "Hình chữ nhật, 0..20 hàng và cột; ô nguyên trong [-10000,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [1, 0, 3],
            [4, 5, 6],
          ],
        },
        output: [
          [0, 0, 0],
          [4, 0, 6],
        ],
      },
      { input: { matrix: [[0]] }, output: [[0]] },
      { input: { matrix: [] }, output: [] },
    ],
    t(
      "The first row and column can record which original rows and columns need clearing.",
      "Hàng và cột đầu có thể đánh dấu hàng/cột ban đầu cần xóa.",
    ),
    t(
      "On a result copy remember whether the first row/column originally had zeros, mark other zeros in those borders, clear interior cells, then clear the remembered borders. O(rows*columns) time and O(1) working space beyond the returned copy.",
      "Trên bản sao kết quả, nhớ hàng/cột đầu có 0 ban đầu không, đánh dấu số 0 khác vào hai biên đó, xóa phần trong rồi xóa biên đã nhớ. Thời gian O(rows*columns), bộ nhớ làm việc O(1) ngoài bản sao trả về.",
    ),
  ),
  p(
    "happy-number",
    "Chuỗi tổng bình phương chữ số",
    t(
      "Input {number}. Repeatedly replace a positive integer by the sum of the squares of its decimal digits. Return whether this process eventually reaches 1. Reaching a repeating cycle without 1 returns false.",
      "Đầu vào {number}. Liên tục thay số nguyên dương bằng tổng bình phương các chữ số thập phân. Trả liệu quá trình có tới 1 hay không. Nếu lặp thành chu kỳ không có 1 thì trả false.",
    ),
    t(
      "Integer number in [1,2147483647]; no extra keys.",
      "number nguyên trong [1,2147483647]; không có khóa khác.",
    ),
    [
      { input: { number: 7 }, output: true },
      { input: { number: 20 }, output: false },
      { input: { number: 1 }, output: true },
    ],
    t(
      "Once two speeds meet in the digit-square sequence, a cycle has been found.",
      "Hai tốc độ gặp nhau trong chuỗi tổng bình phương chữ số nghĩa là đã gặp chu kỳ.",
    ),
    t(
      "Use slow and fast digit-square transforms until fast reaches 1 or both states meet. O(D+S) time, O(1) space, where D is initial digits and S is the finite sequence length before repetition.",
      "Dùng hai trạng thái chậm/nhanh của phép biến đổi đến khi nhanh tới 1 hoặc hai trạng thái gặp nhau. Thời gian O(D+S), bộ nhớ O(1), D là số chữ ban đầu, S là độ dài chuỗi trước khi lặp.",
    ),
  ),
  p(
    "plus-one",
    "Tăng số dạng dãy chữ số",
    t(
      "Input {digits} is a nonnegative decimal integer stored most-significant digit first. Return the digits of that integer plus one, keeping canonical representation with no leading zeros except the single digit [0].",
      "Đầu vào {digits} lưu số nguyên thập phân không âm, chữ số hàng cao nhất đứng trước. Trả dãy chữ số của số đó cộng một, giữ dạng chuẩn không có số 0 đầu trừ dãy một chữ số [0].",
    ),
    t(
      "1..100 integer digits in [0,9]; first digit nonzero unless length=1; no extra keys.",
      "Có 1..100 chữ số nguyên trong [0,9]; chữ đầu khác 0 trừ khi độ dài bằng 1; không có khóa khác.",
    ),
    [
      { input: { digits: [4, 9, 9] }, output: [5, 0, 0] },
      { input: { digits: [0] }, output: [1] },
      { input: { digits: [9, 9] }, output: [1, 0, 0] },
    ],
    t(
      "Carry continues only while a digit was nine.",
      "Nhớ tiếp chỉ khi chữ số đang xét là 9.",
    ),
    t(
      "Copy digits and propagate a carry from the last digit; prepend 1 if it survives all positions. O(n) time and returned space, O(1) working space.",
      "Sao chép dãy và truyền nhớ từ cuối; thêm 1 ở đầu nếu nhớ đi qua hết các vị trí. Thời gian và kết quả O(n), bộ nhớ làm việc O(1).",
    ),
  ),
  p(
    "palindrome-number",
    "Số nguyên đối xứng",
    t(
      "Input {number}. Return whether its canonical decimal notation reads the same in both directions. Negative numbers are false because the minus sign appears only at the front. Zero is true.",
      "Đầu vào {number}. Trả liệu dạng viết thập phân chuẩn đọc xuôi và ngược có giống nhau không. Số âm trả false vì dấu trừ chỉ đứng đầu. Số 0 trả true.",
    ),
    t(
      "Integer number in [-2147483648,2147483647]; no extra keys.",
      "number nguyên trong [-2147483648,2147483647]; không có khóa khác.",
    ),
    [
      { input: { number: -44 }, output: false },
      { input: { number: 1331 }, output: true },
      { input: { number: 10 }, output: false },
    ],
    t(
      "Reverse only half of a nonnegative number, after rejecting a nonzero trailing zero.",
      "Chỉ đảo nửa số không âm, sau khi loại số khác 0 có chữ số cuối bằng 0.",
    ),
    t(
      "Reject negatives and nonzero trailing-zero values. Build the reversed lower half until it meets the remaining upper half, then compare with or without the middle digit. O(log10(|number|+1)) time and O(1) space.",
      "Loại số âm và số khác 0 tận cùng bằng 0. Dựng nửa dưới đảo ngược tới khi gặp nửa trên, rồi so sánh có hoặc bỏ chữ số giữa. Thời gian O(log10(|number|+1)), bộ nhớ O(1).",
    ),
  ),
  p(
    "ugly-number",
    "Chỉ có thừa số hai, ba, năm",
    t(
      "Input {number}. Return whether number is positive and all of its prime factors belong to {2,3,5}. The number 1 qualifies because it has no prime factors. Zero and negative numbers are false.",
      "Đầu vào {number}. Trả liệu number dương và mọi thừa số nguyên tố đều thuộc {2,3,5} không. Số 1 đạt vì không có thừa số nguyên tố. Số 0 và số âm trả false.",
    ),
    t(
      "Integer number in [-2147483648,2147483647]; no extra keys.",
      "number nguyên trong [-2147483648,2147483647]; không có khóa khác.",
    ),
    [
      { input: { number: 30 }, output: true },
      { input: { number: 14 }, output: false },
      { input: { number: 1 }, output: true },
    ],
    t(
      "Remove every factor of 2, 3 and 5; anything left above 1 is forbidden.",
      "Chia hết mọi thừa số 2, 3, 5; phần còn lại lớn hơn 1 là không được phép.",
    ),
    t(
      "For a positive value repeatedly divide by 2,3,5 while divisible and test whether the residue is 1. O(log(number)) time and O(1) space.",
      "Với số dương, chia liên tục cho 2,3,5 khi chia hết rồi kiểm tra phần còn lại bằng 1. Thời gian O(log(number)), bộ nhớ O(1).",
    ),
  ),
  p(
    "shift-2d-grid",
    "Dịch vòng toàn bộ lưới",
    t(
      "Input {grid,shift}. One shift moves each cell to the next position in row-major order; the last cell wraps to the top-left. Return the grid after shift such moves. Empty rows or zero columns leave the grid unchanged.",
      "Đầu vào {grid,shift}. Một lần dịch đưa mỗi ô sang vị trí kế theo thứ tự từng hàng; ô cuối quay về trên trái. Trả lưới sau shift lần như vậy. Không có hàng hoặc cột thì lưới giữ nguyên.",
    ),
    t(
      "Rectangular 0..20 rows and columns; cells in [-10000,10000]; integer shift in [0,1000000000]; no extra keys.",
      "Hình chữ nhật, 0..20 hàng và cột; ô trong [-10000,10000]; shift nguyên trong [0,1000000000]; không có khóa khác.",
    ),
    [
      {
        input: {
          grid: [
            [1, 2, 3],
            [4, 5, 6],
          ],
          shift: 2,
        },
        output: [
          [5, 6, 1],
          [2, 3, 4],
        ],
      },
      { input: { grid: [[7]], shift: 19 }, output: [[7]] },
      { input: { grid: [], shift: 4 }, output: [] },
    ],
    t(
      "Treat the grid as one circular row-major sequence, not independent circular rows.",
      "Coi toàn lưới là một dãy vòng theo thứ tự từng hàng, không phải mỗi hàng là một vòng riêng.",
    ),
    t(
      "Reduce shift modulo the number of cells and map every flattened source index to its shifted destination. O(rows*columns) time and result space.",
      "Lấy shift dư theo tổng số ô rồi ánh xạ từng chỉ số phẳng sang đích đã dịch. Thời gian và bộ nhớ kết quả O(rows*columns).",
    ),
  ),
  p(
    "roman-to-integer",
    "Đọc số La Mã chuẩn",
    t(
      "Input {roman} is the canonical uppercase Roman numeral for an integer 1..3999. Return that integer. Canonical notation uses I,V,X,L,C,D,M with subtractive pairs IV,IX,XL,XC,CD,CM.",
      "Đầu vào {roman} là số La Mã chữ hoa dạng chuẩn của một số nguyên 1..3999. Trả số nguyên đó. Dạng chuẩn dùng I,V,X,L,C,D,M với các cặp trừ IV,IX,XL,XC,CD,CM.",
    ),
    t(
      "Nonempty canonical Roman numeral, length at most 15, representing 1..3999; invalid/noncanonical forms are outside the input domain; no extra keys.",
      "Số La Mã chuẩn không rỗng, dài tối đa 15, biểu diễn 1..3999; dạng sai hoặc không chuẩn nằm ngoài miền đầu vào; không có khóa khác.",
    ),
    [
      { input: { roman: "XLIV" }, output: 44 },
      { input: { roman: "DCCIII" }, output: 703 },
      { input: { roman: "IX" }, output: 9 },
    ],
    t(
      "A symbol smaller than the following symbol is subtracted.",
      "Ký hiệu nhỏ hơn ký hiệu đứng sau được trừ.",
    ),
    t(
      "Scan adjacent symbol values, subtracting a symbol when followed by a larger value and adding otherwise. O(length) time and O(1) space.",
      "Duyệt giá trị các ký hiệu kề nhau, trừ ký hiệu nếu sau nó lớn hơn, còn lại thì cộng. Thời gian O(length), bộ nhớ O(1).",
    ),
  ),
  p(
    "integer-to-roman",
    "Viết số La Mã chuẩn",
    t(
      "Input {number}. Return its canonical uppercase Roman numeral using the subtractive pairs IV,IX,XL,XC,CD,CM and the ordinary symbols I,V,X,L,C,D,M.",
      "Đầu vào {number}. Trả số La Mã chữ hoa dạng chuẩn, dùng cặp trừ IV,IX,XL,XC,CD,CM và ký hiệu thường I,V,X,L,C,D,M.",
    ),
    t(
      "Integer number in [1,3999]; no extra keys.",
      "number nguyên trong [1,3999]; không có khóa khác.",
    ),
    [
      { input: { number: 14 }, output: "XIV" },
      { input: { number: 944 }, output: "CMXLIV" },
      { input: { number: 3008 }, output: "MMMVIII" },
    ],
    t(
      "Include subtractive pairs in the descending list of available values.",
      "Thêm các cặp trừ vào danh sách giá trị xếp giảm dần.",
    ),
    t(
      "Greedily emit the largest symbol or subtractive pair that fits the remaining value. The bounded domain gives O(1) time and space; work is proportional to emitted symbols.",
      "Lần lượt xuất ký hiệu hoặc cặp trừ lớn nhất còn vừa giá trị chưa viết. Miền đã chặn cho thời gian và bộ nhớ O(1); công việc tỉ lệ số ký hiệu xuất ra.",
    ),
  ),
  p(
    "powx-n",
    "Lũy thừa phân số chính xác",
    t(
      "Input {numerator,denominator,exponent} represents base numerator/denominator and an integer exponent. Return its exact power as {numerator,denominator}, both canonical decimal strings in lowest terms with positive denominator. Zero power, including 0^0, is 1/1. A zero base with negative exponent is invalid input.",
      "Đầu vào {numerator,denominator,exponent} biểu diễn cơ số numerator/denominator và số mũ nguyên. Trả lũy thừa chính xác dạng {numerator,denominator}, hai chuỗi thập phân chuẩn đã tối giản, mẫu dương. Mũ 0, kể cả 0^0, là 1/1. Cơ số 0 với mũ âm là đầu vào không hợp lệ.",
    ),
    t(
      "Integer numerator in [-1000,1000], denominator in [1,1000], exponent in [-128,128]; exclude numerator=0 with exponent<0; no extra keys. Numerator output may start with minus; zero is 0/1.",
      "numerator nguyên trong [-1000,1000], denominator trong [1,1000], exponent trong [-128,128]; loại numerator=0 với exponent<0; không có khóa khác. Tử kết quả có thể có dấu trừ; số 0 viết 0/1.",
    ),
    [
      {
        input: { numerator: 2, denominator: 3, exponent: -3 },
        output: { numerator: "27", denominator: "8" },
      },
      {
        input: { numerator: -3, denominator: 2, exponent: 4 },
        output: { numerator: "81", denominator: "16" },
      },
      {
        input: { numerator: 0, denominator: 7, exponent: 0 },
        output: { numerator: "1", denominator: "1" },
      },
    ],
    t(
      "A negative exponent swaps numerator and denominator; repeated squaring handles the absolute exponent.",
      "Mũ âm đổi chỗ tử và mẫu; bình phương liên tiếp xử lý trị tuyệt đối số mũ.",
    ),
    t(
      "Reduce the base, exponentiate numerator and denominator by squaring with exact integers, swap for a negative exponent and normalize the sign. O(log(|exponent|+1)) big-integer multiplications plus gcd work; output size depends on the integer bit length.",
      "Rút gọn cơ số, nâng tử và mẫu bằng bình phương liên tiếp trên số nguyên chính xác, đổi chỗ khi mũ âm và chuẩn hóa dấu. Có O(log(|exponent|+1)) phép nhân số nguyên lớn cùng công việc gcd; kích thước kết quả tùy số bit.",
    ),
  ),
  p(
    "multiply-strings",
    "Nhân hai chuỗi thập phân",
    t(
      "Input {a,b} contains two canonical nonnegative decimal integers. Return their exact product as a canonical decimal string, even when it does not fit machine integers.",
      "Đầu vào {a,b} chứa hai số nguyên thập phân không âm dạng chuẩn. Trả tích chính xác dưới dạng chuỗi thập phân chuẩn, kể cả khi vượt số nguyên máy.",
    ),
    t(
      "Each input has 1..120 ASCII digits and no leading zeros except the single string 0; no extra keys. Output follows the same canonical rule.",
      "Mỗi chuỗi có 1..120 chữ số ASCII, không có số 0 đầu trừ chuỗi 0; không có khóa khác. Kết quả giữ cùng quy tắc chuẩn.",
    ),
    [
      { input: { a: "48", b: "27" }, output: "1296" },
      { input: { a: "0", b: "304" }, output: "0" },
      { input: { a: "101", b: "11" }, output: "1111" },
    ],
    t(
      "Store each pair of digit products in its position, then carry toward more significant digits.",
      "Ghi tích của từng cặp chữ số vào đúng vị trí rồi truyền nhớ sang hàng cao hơn.",
    ),
    t(
      "Use a length a.length+b.length digit accumulator for grade-school multiplication and normalize carries right to left. O(a.length*b.length) digit operations and O(a.length+b.length) space.",
      "Dùng bộ tích lũy dài a.length+b.length để nhân từng chữ số rồi truyền nhớ từ phải sang trái. Có O(a.length*b.length) phép tính chữ số, bộ nhớ O(a.length+b.length).",
    ),
  ),
  p(
    "detect-squares",
    "Đếm hình vuông theo luồng điểm",
    t(
      "Input {operations} begins with an empty multiset of points. {op:'add',point:[x,y]} inserts one occurrence and returns null. {op:'count',point:[x,y]} returns the number of positive-area axis-aligned squares formed using the query as one vertex and three stored point occurrences. The query need not be stored. Duplicate occurrences multiply the number of choices; squares may extend in any direction. Return one result per operation.",
      "Đầu vào {operations} bắt đầu với đa tập điểm rỗng. {op:'add',point:[x,y]} thêm một lần xuất hiện và trả null. {op:'count',point:[x,y]} trả số hình vuông diện tích dương có cạnh song song trục, dùng điểm hỏi làm một đỉnh và ba lần xuất hiện đã lưu làm các đỉnh còn lại. Điểm hỏi không cần đã lưu. Các lần lặp nhân số cách chọn; hình vuông được nằm ở mọi hướng. Trả một kết quả cho mỗi lệnh.",
    ),
    t(
      "0..200 strict add/count operations; each point is exactly two integers in [-1000,1000]; no extra keys on root or operations.",
      "Có 0..200 lệnh add/count đúng cấu trúc; mỗi điểm đúng hai số nguyên trong [-1000,1000]; không có khóa khác ở gốc hay trong lệnh.",
    ),
    [
      {
        input: {
          operations: [
            { op: "add", point: [0, 1] },
            { op: "add", point: [1, 0] },
            { op: "add", point: [1, 1] },
            { op: "count", point: [0, 0] },
          ],
        },
        output: [null, null, null, 1],
      },
      {
        input: {
          operations: [
            { op: "add", point: [0, 1] },
            { op: "add", point: [0, 1] },
            { op: "add", point: [1, 0] },
            { op: "add", point: [1, 1] },
            { op: "count", point: [0, 0] },
          ],
        },
        output: [null, null, null, null, 2],
      },
      { input: { operations: [{ op: "count", point: [2, 2] }] }, output: [0] },
    ],
    t(
      "Every opposite diagonal point fixes the other two vertices.",
      "Mỗi điểm ở đầu đối diện đường chéo xác định hai đỉnh còn lại.",
    ),
    t(
      "Store coordinate multiplicities. For each query inspect stored diagonal locations with equal nonzero horizontal/vertical distance and multiply the counts at the three required vertices. O(A) per query for A distinct stored locations, O(A) space.",
      "Lưu số lần xuất hiện mỗi tọa độ. Với mỗi truy vấn, xét vị trí chéo có khoảng cách ngang/dọc bằng nhau và khác 0, nhân số lần tại ba đỉnh cần có. Mỗi truy vấn O(A), bộ nhớ O(A), A là số vị trí đã lưu khác nhau.",
    ),
  ),
  p(
    "robot-bounded-in-circle",
    "Robot có ở trong miền hữu hạn",
    t(
      "Input {instructions}. A robot starts at (0,0) facing north. G moves one unit forward, L turns left 90 degrees, R turns right 90 degrees. It repeats the complete instruction string forever. Return whether all visited positions fit inside some finite circle. Empty instructions are bounded.",
      "Đầu vào {instructions}. Robot bắt đầu tại (0,0), hướng bắc. G tiến một đơn vị, L quay trái 90 độ, R quay phải 90 độ. Robot lặp toàn bộ chuỗi lệnh mãi mãi. Trả liệu mọi vị trí đã đi qua có nằm trong một hình tròn hữu hạn nào đó không. Chuỗi rỗng được xem là có giới hạn.",
    ),
    t(
      "0..1000 ASCII characters from G,L,R; no extra keys.",
      "Có 0..1000 ký tự ASCII G,L,R; không có khóa khác.",
    ),
    [
      { input: { instructions: "GGL" }, output: true },
      { input: { instructions: "GG" }, output: false },
      { input: { instructions: "" }, output: true },
    ],
    t(
      "A changed heading after one cycle prevents repeated displacement in one fixed direction.",
      "Đổi hướng sau một lượt ngăn độ dời cứ lặp theo cùng một hướng cố định.",
    ),
    t(
      "Simulate one instruction cycle. The path is bounded exactly when it returns to the origin or finishes facing a direction other than north. O(length) time and O(1) space.",
      "Mô phỏng một lượt lệnh. Đường đi có giới hạn khi về gốc hoặc kết thúc với hướng khác bắc. Thời gian O(length), bộ nhớ O(1).",
    ),
  ),
  p(
    "zigzag-conversion",
    "Đọc chữ theo hàng chữ chi",
    t(
      "Input {text,rows}. Write text characters down rows and then diagonally up repeatedly, starting at the first row. Return the rows concatenated from top to bottom. One row or rows at least text.length leaves text unchanged.",
      "Đầu vào {text,rows}. Viết ký tự của text đi xuống qua rows hàng rồi chéo lên, lặp lại và bắt đầu tại hàng đầu. Trả các hàng nối từ trên xuống. Một hàng hoặc rows ít nhất bằng text.length thì giữ nguyên text.",
    ),
    t(
      "text has 0..200 ASCII letters A..Z or a..z; integer rows in [1,200]; no extra keys.",
      "text có 0..200 chữ ASCII A..Z hoặc a..z; rows nguyên trong [1,200]; không có khóa khác.",
    ),
    [
      { input: { text: "abcdefgh", rows: 3 }, output: "aebdfhcg" },
      { input: { text: "Grid", rows: 1 }, output: "Grid" },
      { input: { text: "", rows: 5 }, output: "" },
    ],
    t(
      "Row direction changes only at the top and bottom rows.",
      "Hướng đi qua hàng chỉ đổi tại hàng đầu và cuối.",
    ),
    t(
      "Append to row buckets while bouncing a row index between 0 and rows-1, then concatenate. O(text.length+rows) time and output storage.",
      "Thêm ký tự vào từng hàng, cho chỉ số hàng đổi chiều giữa 0 và rows-1 rồi nối lại. Thời gian và bộ nhớ kết quả O(text.length+rows).",
    ),
  ),
  {
    ...p(
      "find-missing-observations",
      "Điền các lần gieo xúc xắc còn thiếu",
      t(
        "Input {rolls,mean,missing}. rolls lists observed outcomes of a six-sided die; missing is the number of unobserved outcomes. The mean of all observed and missing outcomes must equal the integer mean exactly. Return any list of missing integer outcomes in [1,6] achieving that mean, in any order. If impossible return []. For missing=0 the output is [] in every case.",
        "Đầu vào {rolls,mean,missing}. rolls liệt kê kết quả đã biết của xúc xắc sáu mặt; missing là số kết quả chưa biết. Trung bình của tất cả kết quả đã biết và thiếu phải bằng mean nguyên một cách chính xác. Trả bất kỳ danh sách missing số nguyên trong [1,6] thỏa trung bình, thứ tự tùy ý. Không thể thì trả []. Với missing=0, kết quả luôn là [].",
      ),
      t(
        "rolls has 0..100 integer values in [1,6]; mean integer in [1,6]; missing integer in [0,100]; no extra keys.",
        "rolls có 0..100 số nguyên trong [1,6]; mean nguyên trong [1,6]; missing nguyên trong [0,100]; không có khóa khác.",
      ),
      [
        { input: { rolls: [6, 6], mean: 4, missing: 2 }, output: [1, 3] },
        { input: { rolls: [1], mean: 6, missing: 1 }, output: [] },
        { input: { rolls: [], mean: 3, missing: 3 }, output: [2, 3, 4] },
      ],
      t(
        "Subtract the observed sum from mean times the total number of rolls.",
        "Lấy mean nhân tổng số lần gieo rồi trừ tổng đã biết.",
      ),
      t(
        "Compute the required missing sum S. It is feasible exactly when missing <= S <= 6*missing. Divide S evenly and distribute the remainder to any entries. O(rolls.length+missing) time and O(missing) output space.",
        "Tính tổng S cần điền. Có thể khi và chỉ khi missing <= S <= 6*missing. Chia S đều rồi phân phần dư cho các vị trí tùy ý. Thời gian O(rolls.length+missing), đầu ra O(missing).",
      ),
    ),
    comparison: "missing-dice-rolls-v1" as const,
  },
];
