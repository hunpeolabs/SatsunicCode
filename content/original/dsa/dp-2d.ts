import { algorithmProblem as p, text as t } from "./schema";
export const dp2d = [
  p(
    "unique-paths",
    "Đếm đường đi phải và xuống",
    t(
      "Input {rows,columns}. Starting at the top-left cell of a rows-by-columns grid, move one cell right or down until the bottom-right cell. Return the exact number of paths as a canonical decimal string. A one-cell grid has one empty-move path.",
      "Đầu vào {rows,columns}. Từ ô trên trái của bảng rows-by-columns, mỗi bước đi một ô sang phải hoặc xuống để tới ô dưới phải. Trả số đường chính xác dưới dạng chuỗi thập phân chuẩn. Bảng một ô có một đường không cần bước.",
    ),
    t(
      "Integer rows and columns in [1,100]; no extra keys. Decimal output has no leading zeros except '0'.",
      "rows,columns nguyên trong [1,100]; không có khóa khác. Chuỗi kết quả không có số 0 đầu trừ '0'.",
    ),
    [
      { input: { rows: 2, columns: 4 }, output: "4" },
      { input: { rows: 1, columns: 7 }, output: "1" },
      { input: { rows: 1, columns: 1 }, output: "1" },
    ],
    t(
      "Every non-start cell receives paths from above and from the left.",
      "Mỗi ô ngoài ô đầu nhận đường từ trên và bên trái.",
    ),
    t(
      "Maintain one row of exact-integer counts, adding the left count while scanning. O(rows*columns) time and O(columns) count storage; serialize the final integer as decimal.",
      "Giữ một hàng số đếm nguyên chính xác, cộng số bên trái khi duyệt. Thời gian O(rows*columns), lưu O(columns) số đếm; xuất số cuối thành chuỗi thập phân.",
    ),
  ),
  p(
    "unique-paths-ii",
    "Đếm đường tránh ô bị chặn",
    t(
      "Input {obstacles} is a nonempty rectangular 0/1 grid, where 1 blocks a cell and 0 is open. Count top-left to bottom-right paths moving only right/down. A blocked start or destination permits zero paths. Return the exact count as a canonical decimal string.",
      "Đầu vào {obstacles} là bảng 0/1 hình chữ nhật không rỗng, 1 chặn ô, 0 cho đi. Đếm đường từ trên trái tới dưới phải, chỉ đi phải/xuống. Đầu hoặc đích bị chặn thì không có đường. Trả số đếm chính xác dạng chuỗi thập phân chuẩn.",
    ),
    t(
      "1..20 rows and columns; integer cells 0 or 1; no extra keys.",
      "Có 1..20 hàng và cột; ô là số nguyên 0 hoặc 1; không có khóa khác.",
    ),
    [
      {
        input: {
          obstacles: [
            [0, 0, 0],
            [0, 1, 0],
          ],
        },
        output: "1",
      },
      { input: { obstacles: [[1]] }, output: "0" },
      { input: { obstacles: [[0]] }, output: "1" },
    ],
    t(
      "A blocked cell resets its path count to zero.",
      "Ô bị chặn đưa số đường tới nó về 0.",
    ),
    t(
      "Use a rolling row of exact counts; blocked cells become zero, open cells add above and left counts. O(R*C) time and O(C) count storage.",
      "Dùng một hàng số đếm chính xác; ô chặn thành 0, ô mở cộng đường từ trên và trái. Thời gian O(R*C), lưu O(C) số đếm.",
    ),
  ),
  p(
    "longest-common-subsequence",
    "Độ dài dãy con chung dài nhất",
    t(
      "Input {a,b}. Return the length of the longest sequence obtainable by deleting characters from each string without reordering the rest. Selected characters need not be contiguous. Empty strings are allowed.",
      "Đầu vào {a,b}. Trả độ dài dãy dài nhất nhận được bằng cách xóa chữ trong mỗi chuỗi, không đổi thứ tự phần còn lại. Chữ được chọn không cần liền nhau. Cho phép chuỗi rỗng.",
    ),
    t(
      "Each string has 0..80 lowercase ASCII letters; no extra keys.",
      "Mỗi chuỗi có 0..80 chữ ASCII thường; không có khóa khác.",
    ),
    [
      { input: { a: "axbxc", b: "abc" }, output: 3 },
      { input: { a: "aaa", b: "aa" }, output: 2 },
      { input: { a: "", b: "a" }, output: 0 },
    ],
    t(
      "Match the last characters or skip one string's last character.",
      "Ghép hai chữ cuối hoặc bỏ chữ cuối của một chuỗi.",
    ),
    t(
      "Compute prefix LCS lengths with a rolling row, preserving the previous diagonal value. O(|a|*|b|) time and O(|b|) space.",
      "Tính độ dài LCS tiền tố bằng một hàng, giữ giá trị chéo trước. Thời gian O(|a|*|b|), bộ nhớ O(|b|).",
    ),
  ),
  p(
    "longest-palindromic-subsequence",
    "Dãy con đối xứng dài nhất",
    t(
      "Input {text}. Return the maximum length of a palindromic subsequence, retaining original character order but allowing deletions between chosen characters. Empty text returns 0.",
      "Đầu vào {text}. Trả độ dài lớn nhất của dãy con đối xứng, giữ thứ tự chữ gốc nhưng được xóa chữ giữa các chữ chọn. Chuỗi rỗng trả 0.",
    ),
    t(
      "text has 0..80 lowercase ASCII letters; no extra keys.",
      "text có 0..80 chữ ASCII thường; không có khóa khác.",
    ),
    [
      { input: { text: "agbdba" }, output: 5 },
      { input: { text: "" }, output: 0 },
      { input: { text: "aaaa" }, output: 4 },
    ],
    t(
      "Equal interval endpoints can surround the best inner subsequence.",
      "Hai đầu đoạn bằng nhau có thể bao quanh dãy con tốt nhất bên trong.",
    ),
    t(
      "Fill interval lengths from short to long: matching endpoints contribute two plus the inner result, otherwise discard either endpoint. O(n²) time and space.",
      "Điền độ dài đoạn từ ngắn tới dài: đầu mút bằng nhau góp hai cùng kết quả bên trong, nếu không bỏ một đầu. Thời gian và bộ nhớ O(n²).",
    ),
  ),
  p(
    "last-stone-weight-ii",
    "Khối lượng đá nhỏ nhất còn lại",
    t(
      "Input {stones} has positive weights. Repeatedly choose any two stones, remove equal weights or replace unequal ones by their absolute difference. Choose collision order to minimize the final weight; no remaining stone means 0. Return that minimum.",
      "Đầu vào {stones} có khối lượng dương. Mỗi lần chọn hai viên bất kỳ, bỏ cả hai nếu bằng nhau hoặc thay bằng hiệu tuyệt đối nếu khác. Chọn thứ tự va chạm để khối lượng cuối nhỏ nhất; không còn viên nào tính là 0. Trả mức nhỏ nhất đó.",
    ),
    t(
      "0..24 integer weights in [1,100]; no extra keys.",
      "Có 0..24 khối lượng nguyên trong [1,100]; không có khóa khác.",
    ),
    [
      { input: { stones: [10, 9, 8, 7, 6] }, output: 2 },
      { input: { stones: [4, 4] }, output: 0 },
      { input: { stones: [] }, output: 0 },
    ],
    t(
      "View the final difference as two groups with sums as close as possible.",
      "Xem hiệu cuối là hai nhóm có tổng gần nhau nhất.",
    ),
    t(
      "Use 0/1 subset-sum reachability up to half the total and return total-2*largest reachable half. O(n*S) time and O(S) space for total S.",
      "Dùng khả năng đạt tổng tập con 0/1 tới nửa tổng, trả total-2*tổng lớn nhất đạt được. Thời gian O(n*S), bộ nhớ O(S), với S là tổng.",
    ),
  ),
  p(
    "best-time-to-buy-and-sell-stock-with-cooldown",
    "Lợi nhuận khi phải nghỉ sau bán",
    t(
      "Input {prices} lists daily nonnegative prices. Hold at most one share, buy before selling, and make any number of completed trades. After selling on day i, buying is forbidden on day i+1. Return maximum realized profit; you may make no trade.",
      "Đầu vào {prices} cho giá không âm theo ngày. Giữ tối đa một cổ phần, mua trước bán, có thể giao dịch nhiều lần hoàn tất. Sau bán ngày i, không được mua ngày i+1. Trả lợi nhuận đã chốt lớn nhất; có thể không giao dịch.",
    ),
    t(
      "0..120 integer prices in [0,10000]; no extra keys.",
      "Có 0..120 giá nguyên trong [0,10000]; không có khóa khác.",
    ),
    [
      { input: { prices: [1, 4, 2, 5] }, output: 4 },
      { input: { prices: [7, 3, 1] }, output: 0 },
      { input: { prices: [] }, output: 0 },
    ],
    t(
      "Distinguish holding, selling today, and resting without a share.",
      "Phân biệt đang giữ, bán hôm nay và nghỉ không giữ cổ phần.",
    ),
    t(
      "Update hold/sold/rest from the previous day's states. Only a prior rest state can buy. O(n) time and O(1) space.",
      "Cập nhật hold/sold/rest từ trạng thái hôm trước. Chỉ rest trước đó được mua. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "coin-change-ii",
    "Đếm tổ hợp tiền dùng không giới hạn",
    t(
      "Input {coins,amount} has distinct positive denominations with unlimited supply. Count combinations summing to amount; ordering coins does not create a new combination. amount=0 has one empty combination. Return the exact count as a canonical decimal string.",
      "Đầu vào {coins,amount} có mệnh giá dương khác nhau, dùng không giới hạn. Đếm tổ hợp tổng bằng amount; đổi thứ tự đồng không tạo tổ hợp mới. amount=0 có một tổ hợp rỗng. Trả số đếm chính xác dạng chuỗi thập phân chuẩn.",
    ),
    t(
      "0..12 distinct integer coins in [1,300]; integer amount in [0,300]; no extra keys.",
      "Có 0..12 mệnh giá nguyên khác nhau trong [1,300]; amount nguyên trong [0,300]; không có khóa khác.",
    ),
    [
      { input: { coins: [1, 2], amount: 3 }, output: "2" },
      { input: { coins: [], amount: 0 }, output: "1" },
      { input: { coins: [4], amount: 3 }, output: "0" },
    ],
    t(
      "Process denominations outside the amount loop to avoid counting orders.",
      "Duyệt mệnh giá ngoài vòng tổng tiền để không đếm thứ tự.",
    ),
    t(
      "Start ways[0]=1 and, for each denomination, add ways[s-coin] into ways[s] in increasing s order. Use exact integers. O(coins*amount) time and O(amount) count storage.",
      "Bắt đầu ways[0]=1; với mỗi mệnh giá, cộng ways[s-coin] vào ways[s] theo s tăng. Dùng số nguyên chính xác. Thời gian O(số mệnh giá*amount), lưu O(amount) số đếm.",
    ),
  ),
  p(
    "target-sum",
    "Đếm cách gán dấu để đạt tổng",
    t(
      "Input {values,target}. Independently assign + or - to every input occurrence and sum the signed values. Count assignments producing target, including distinct signs on zero occurrences. Empty input has one assignment for target=0 and none otherwise. Return an exact canonical decimal string.",
      "Đầu vào {values,target}. Gán độc lập + hoặc - cho mỗi vị trí rồi cộng giá trị có dấu. Đếm cách cho tổng target, tính riêng hai dấu ở mỗi số 0. Đầu vào rỗng có một cách khi target=0, ngoài ra không có. Trả chuỗi thập phân chuẩn chính xác.",
    ),
    t(
      "0..80 integers in [0,20]; integer target in [-1600,1600]; no extra keys.",
      "Có 0..80 số nguyên trong [0,20]; target nguyên trong [-1600,1600]; không có khóa khác.",
    ),
    [
      { input: { values: [0, 1], target: 1 }, output: "2" },
      { input: { values: [1, 1, 1], target: 1 }, output: "3" },
      { input: { values: [], target: 0 }, output: "1" },
    ],
    t(
      "Carry a count for every reachable signed total, rather than just marking it reachable.",
      "Giữ số cách cho mỗi tổng có dấu đạt được, không chỉ đánh dấu có thể đạt.",
    ),
    t(
      "For each value, send every current count to sum+value and sum-value using a fresh map. O(n*S) bounded-state time and O(S) counts for total absolute sum S, including the zero-sum state.",
      "Với mỗi giá trị, chuyển số cách hiện tại tới sum+value và sum-value qua ánh xạ mới. Thời gian trạng thái bị chặn O(n*S), lưu O(S) số đếm với S là tổng trị tuyệt đối, gồm trạng thái tổng 0.",
    ),
  ),
  p(
    "interleaving-string",
    "Ghép xen kẽ hai chuỗi giữ thứ tự",
    t(
      "Input {a,b,text}. Return whether every character of text can be taken from either a or b while preserving the order within each source and using all source characters exactly once. Length mismatch returns false; empty sources and text are allowed.",
      "Đầu vào {a,b,text}. Trả về liệu mọi chữ của text có thể lấy từ a hoặc b, giữ thứ tự trong từng nguồn và dùng đủ chữ nguồn đúng một lần hay không. Khác tổng độ dài trả false; cho phép nguồn và đích rỗng.",
    ),
    t(
      "a,b each have 0..60 lowercase ASCII letters; text has 0..120; no extra keys.",
      "a,b mỗi chuỗi có 0..60 chữ ASCII thường; text có 0..120; không có khóa khác.",
    ),
    [
      { input: { a: "ab", b: "cd", text: "bacd" }, output: false },
      { input: { a: "ab", b: "cd", text: "acbd" }, output: true },
      { input: { a: "", b: "", text: "" }, output: true },
    ],
    t(
      "A state records how many characters have been consumed from each source.",
      "Trạng thái ghi số chữ đã dùng từ mỗi nguồn.",
    ),
    t(
      "Fill prefix reachability for (i,j), matching the next character from a or b against text[i+j-1]. O(|a|*|b|) time and O(|b|) rolling space.",
      "Điền khả năng đạt tiền tố (i,j), ghép chữ tiếp từ a hoặc b với text[i+j-1]. Thời gian O(|a|*|b|), bộ nhớ trượt O(|b|).",
    ),
  ),
  p(
    "stone-game",
    "Trò lấy đá ở hai đầu với chơi tối ưu",
    t(
      "Input {piles}. Two players alternate taking one entire end pile, first player moving first. Both maximize their own total. Return whether the first player can finish with strictly more stones; a tie or empty game returns false. This contract permits any pile count, so the game may be won, lost, or tied.",
      "Đầu vào {piles}. Hai người lần lượt lấy trọn một đống ở một trong hai đầu, người thứ nhất đi trước. Cả hai tối đa hóa tổng của mình. Trả về liệu người đầu có thể kết thúc nhiều đá hơn hẳn; hòa hoặc rỗng trả false. Hợp đồng cho phép mọi số đống nên có thể thắng, thua hoặc hòa.",
    ),
    t(
      "0..80 positive integer piles in [1,10000]; no extra keys.",
      "Có 0..80 đống nguyên dương trong [1,10000]; không có khóa khác.",
    ),
    [
      { input: { piles: [7, 12, 2, 6] }, output: true },
      { input: { piles: [2, 2] }, output: false },
      { input: { piles: [] }, output: false },
    ],
    t(
      "Track the current player's best score advantage on an interval.",
      "Giữ chênh lệch điểm tốt nhất của người đang đi trên một đoạn.",
    ),
    t(
      "Use advantage[l,r]=max(piles[l]-advantage[l+1,r],piles[r]-advantage[l,r-1]). Return whether the full advantage is positive. O(n²) time and space.",
      "Dùng advantage[l,r]=max(piles[l]-advantage[l+1,r],piles[r]-advantage[l,r-1]). Trả liệu chênh lệch toàn đoạn dương. Thời gian và bộ nhớ O(n²).",
    ),
  ),
  p(
    "minimum-path-sum",
    "Tổng nhỏ nhất trên đường phải xuống",
    t(
      "Input {grid} is a nonempty rectangular grid of nonnegative costs. Move right/down from top-left to bottom-right, counting both endpoint cells. Return the smallest total cost.",
      "Đầu vào {grid} là bảng chi phí không âm hình chữ nhật không rỗng. Đi phải/xuống từ trên trái tới dưới phải, tính cả hai ô đầu mút. Trả tổng chi phí nhỏ nhất.",
    ),
    t(
      "1..25 rows/columns; integer cells in [0,10000]; no extra keys.",
      "Có 1..25 hàng/cột; ô nguyên trong [0,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          grid: [
            [1, 1, 50],
            [2, 50, 50],
            [2, 2, 1],
          ],
        },
        output: 8,
      },
      { input: { grid: [[7]] }, output: 7 },
      { input: { grid: [[0, 2, 3]] }, output: 5 },
    ],
    t(
      "The cheapest route into a cell comes from above or the left.",
      "Đường rẻ nhất tới một ô tới từ trên hoặc bên trái.",
    ),
    t(
      "Use a rolling row of minimum totals, adding each cell to the smaller predecessor. O(R*C) time and O(C) space.",
      "Dùng một hàng tổng nhỏ nhất, cộng ô vào tiền nhiệm nhỏ hơn. Thời gian O(R*C), bộ nhớ O(C).",
    ),
  ),
  p(
    "longest-increasing-path-in-a-matrix",
    "Đường tăng nghiêm ngặt dài nhất",
    t(
      "Input {matrix}. Find a longest path through horizontal/vertical neighbors with strictly increasing values at every step. Return its number of cells, or 0 when there are no cells. Equal values and diagonal moves do not extend a path.",
      "Đầu vào {matrix}. Tìm đường dài nhất qua ô kề ngang/dọc, giá trị tăng nghiêm ngặt mỗi bước. Trả số ô trên đường, hoặc 0 khi không có ô. Giá trị bằng nhau và đi chéo không nối dài đường.",
    ),
    t(
      "Rectangular matrix with 0..15 rows/columns; integer cells in [-10000,10000]; no extra keys.",
      "Bảng hình chữ nhật có 0..15 hàng/cột; ô nguyên trong [-10000,10000]; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [3, 4],
            [2, 1],
          ],
        },
        output: 4,
      },
      { input: { matrix: [[5, 5]] }, output: 1 },
      { input: { matrix: [] }, output: 0 },
    ],
    t(
      "Strict increase makes the cell graph acyclic.",
      "Tăng nghiêm ngặt làm đồ thị ô không có chu trình.",
    ),
    t(
      "Memoize the longest increasing suffix from each cell, exploring only larger four-neighbors. Each cell and edge is computed once: O(R*C) time and space.",
      "Ghi nhớ đường tăng dài nhất từ mỗi ô, chỉ xét bốn ô kề lớn hơn. Mỗi ô và cạnh tính một lần: thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "maximal-square",
    "Diện tích hình vuông toàn số một",
    t(
      "Input {matrix} is a rectangular integer 0/1 grid. Return the area, not side length, of the largest axis-aligned square containing only 1 cells. Empty or all-zero grids return 0.",
      "Đầu vào {matrix} là bảng số nguyên 0/1 hình chữ nhật. Trả diện tích, không phải cạnh, của hình vuông theo trục lớn nhất chỉ chứa ô 1. Bảng rỗng hoặc toàn 0 trả 0.",
    ),
    t(
      "0..30 rows/columns; cells are integer 0/1; no extra keys.",
      "Có 0..30 hàng/cột; ô là số nguyên 0/1; không có khóa khác.",
    ),
    [
      {
        input: {
          matrix: [
            [1, 1],
            [1, 1],
          ],
        },
        output: 4,
      },
      { input: { matrix: [[0, 1, 0]] }, output: 1 },
      { input: { matrix: [] }, output: 0 },
    ],
    t(
      "A square ending at a 1 cell depends on squares ending above, left and diagonally above-left.",
      "Hình vuông kết thúc tại ô 1 phụ thuộc các hình kết thúc trên, trái và chéo trên trái.",
    ),
    t(
      "Use side=1+min(up,left,diagonal) for 1 cells and 0 for 0 cells; track maximum side and square it. O(R*C) time and O(C) space.",
      "Dùng side=1+min(trên,trái,chéo) cho ô 1, bằng 0 cho ô 0; giữ cạnh lớn nhất rồi bình phương. Thời gian O(R*C), bộ nhớ O(C).",
    ),
  ),
  p(
    "ones-and-zeroes",
    "Chọn nhiều chuỗi nhất trong ngân sách bit",
    t(
      "Input {words,zeros,ones} contains binary strings. Select the largest number of input occurrences whose total 0 count<=zeros and total 1 count<=ones. Each occurrence may be used once; duplicate strings are separate choices. Return that maximum count.",
      "Đầu vào {words,zeros,ones} chứa chuỗi nhị phân. Chọn nhiều lần xuất hiện nhất có tổng số 0<=zeros và tổng số 1<=ones. Mỗi vị trí dùng một lần; chuỗi trùng là lựa chọn riêng. Trả số lượng lớn nhất.",
    ),
    t(
      "0..16 nonempty binary strings, length 1..12 each; integer zeros,ones in [0,40]; no extra keys.",
      "Có 0..16 chuỗi nhị phân không rỗng, mỗi chuỗi dài 1..12; zeros,ones nguyên trong [0,40]; không có khóa khác.",
    ),
    [
      { input: { words: ["0"], zeros: 2, ones: 0 }, output: 1 },
      { input: { words: ["0", "1", "01"], zeros: 1, ones: 1 }, output: 2 },
      { input: { words: [], zeros: 0, ones: 0 }, output: 0 },
    ],
    t(
      "Process both budgets downward so one string cannot be selected again in the same pass.",
      "Duyệt cả hai ngân sách giảm để một chuỗi không được chọn lại trong cùng lượt.",
    ),
    t(
      "Count each word's zeros/ones and update a 2D capacity table in descending budget order. O(words*zeros*ones+characters) time and O(zeros*ones) space.",
      "Đếm 0/1 của mỗi từ, cập nhật bảng sức chứa 2D theo ngân sách giảm. Thời gian O(số từ*zeros*ones+số chữ), bộ nhớ O(zeros*ones).",
    ),
  ),
  p(
    "maximum-alternating-subsequence-sum",
    "Tổng dãy con cộng trừ xen kẽ lớn nhất",
    t(
      "Input {values} has nonnegative numbers. Choose any subsequence and sum selected terms with signs +,-,+,-,... beginning with +. Return the greatest sum; choosing none gives 0. Signs depend on selected position, not original index.",
      "Đầu vào {values} có số không âm. Chọn dãy con, cộng các phần tử theo dấu+,-,+,-,... bắt đầu bằng+. Trả tổng lớn nhất; không chọn cho 0. Dấu theo vị trí được chọn, không theo chỉ số gốc.",
    ),
    t(
      "0..1000 integers in [0,1000000]; no extra keys.",
      "Có 0..1000 số nguyên trong [0,1000000]; không có khóa khác.",
    ),
    [
      { input: { values: [5, 1, 2, 1] }, output: 6 },
      { input: { values: [0, 0] }, output: 0 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Track best totals for an odd and even number of selected elements.",
      "Giữ tổng tốt nhất khi số phần tử đã chọn lẻ hoặc chẵn.",
    ),
    t(
      "Update odd=max(oldOdd,oldEven+value), even=max(oldEven,oldOdd-value), with empty even 0. O(n) time and O(1) space.",
      "Cập nhật odd=max(oldOdd,oldEven+value), even=max(oldEven,oldOdd-value), khởi đầu even 0 rỗng. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "distinct-subsequences",
    "Đếm cách chọn vị trí tạo chuỗi đích",
    t(
      "Input {source,target}. Count increasing source-index sequences whose characters spell target. Different index choices count separately even when their resulting text is equal. Empty target has one empty choice. Return an exact canonical decimal string.",
      "Đầu vào {source,target}. Đếm dãy chỉ số nguồn tăng có chữ ghép thành target. Lựa chọn chỉ số khác nhau tính riêng dù văn bản tạo ra giống nhau. Đích rỗng có một lựa chọn rỗng. Trả chuỗi thập phân chuẩn chính xác.",
    ),
    t(
      "source length 0..120,target length 0..60; lowercase ASCII letters; no extra keys.",
      "source dài 0..120,target dài 0..60; chữ ASCII thường; không có khóa khác.",
    ),
    [
      { input: { source: "aaa", target: "aa" }, output: "3" },
      { input: { source: "abc", target: "" }, output: "1" },
      { input: { source: "", target: "a" }, output: "0" },
    ],
    t(
      "For a matching source character, update target-prefix counts backward.",
      "Với chữ nguồn khớp, cập nhật số cách tiền tố đích từ sau về trước.",
    ),
    t(
      "Initialize ways[0]=1. For each source character, add ways[j-1] to ways[j] on a match, scanning j downward. O(source*target) time and O(target) exact counts.",
      "Khởi tạo ways[0]=1. Với mỗi chữ nguồn, cộng ways[j-1] vào ways[j] khi khớp, duyệt j giảm. Thời gian O(source*target), lưu O(target) số đếm chính xác.",
    ),
  ),
  p(
    "edit-distance",
    "Số phép sửa chữ ít nhất",
    t(
      "Input {a,b}. Transform a into b using insert, delete or replace one character, each cost 1. Return the minimum total cost. Matching equal characters costs 0; operations may be applied any number of times.",
      "Đầu vào {a,b}. Đổi a thành b bằng chèn, xóa hoặc thay một chữ, mỗi phép tốn 1. Trả tổng chi phí nhỏ nhất. Ghép chữ bằng nhau tốn 0; được dùng các phép tùy lần.",
    ),
    t(
      "a,b each have 0..40 lowercase ASCII letters; no extra keys.",
      "a,b mỗi chuỗi có 0..40 chữ ASCII thường; không có khóa khác.",
    ),
    [
      { input: { a: "cat", b: "cut" }, output: 1 },
      { input: { a: "", b: "abc" }, output: 3 },
      { input: { a: "ab", b: "ba" }, output: 2 },
    ],
    t(
      "A prefix state considers deleting, inserting, or matching/replacing its final characters.",
      "Trạng thái tiền tố xét xóa, chèn hoặc ghép/thay chữ cuối.",
    ),
    t(
      "Fill Levenshtein prefix costs with a rolling row and saved diagonal. O(|a|*|b|) time and O(|b|) space.",
      "Điền chi phí Levenshtein tiền tố bằng một hàng và ô chéo lưu lại. Thời gian O(|a|*|b|), bộ nhớ O(|b|).",
    ),
  ),
  p(
    "count-vowels-permutation",
    "Đếm chuỗi nguyên âm theo quy tắc nối",
    t(
      "Input {length}. Count vowel strings with transitions a->e; e->a or i; i->a,e,o or u; o->i or u; u->a. Return the count modulo 1000000007. Length 0 has one empty string.",
      "Đầu vào {length}. Đếm chuỗi nguyên âm theo chuyển a->e; e->a hoặc i; i->a,e,o hoặc u; o->i hoặc u; u->a. Trả số đếm chia dư 1000000007. Độ dài 0 có một chuỗi rỗng.",
    ),
    t(
      "Integer length in [0,2000]; no extra keys.",
      "length nguyên trong [0,2000]; không có khóa khác.",
    ),
    [
      { input: { length: 2 }, output: 10 },
      { input: { length: 1 }, output: 5 },
      { input: { length: 0 }, output: 1 },
    ],
    t(
      "Keep one count per final vowel and use only its allowed incoming transitions.",
      "Giữ một số đếm cho mỗi nguyên âm cuối, chỉ dùng chuyển vào được phép.",
    ),
    t(
      "Roll five exact modular counts through each length, reducing after additions. O(length) time and O(1) count storage.",
      "Chuyển năm số đếm nguyên theo modulo qua từng độ dài, chia dư sau cộng. Thời gian O(length), lưu số đếm O(1).",
    ),
  ),
  p(
    "burst-balloons",
    "Chọn thứ tự nổ bóng để điểm lớn nhất",
    t(
      "Input {values} lists balloon values. Bursting one earns its value times its currently nearest surviving left/right values; a missing neighbor contributes 1. Remove it and continue until all are gone. Return maximum total points; zero balloons earn 0.",
      "Đầu vào {values} cho giá trị bóng. Làm nổ một bóng nhận giá trị của nó nhân hai giá trị còn sống gần nhất bên trái/phải; thiếu hàng xóm tính là 1. Bỏ bóng rồi tiếp tục tới hết. Trả tổng điểm lớn nhất; không có bóng được 0.",
    ),
    t(
      "0..12 integer values in [0,20]; no extra keys.",
      "Có 0..12 giá trị nguyên trong [0,20]; không có khóa khác.",
    ),
    [
      { input: { values: [2, 4, 3] }, output: 33 },
      { input: { values: [0, 5] }, output: 5 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Choose which balloon is last inside an interval; its boundary neighbors then remain fixed.",
      "Chọn bóng nổ cuối trong một đoạn; lúc đó hai hàng xóm biên đã cố định.",
    ),
    t(
      "Add boundary 1 values and use interval DP over the final balloon, combining independent left/right intervals. O(n³) time and O(n²) space.",
      "Thêm giá trị biên 1, dùng DP đoạn theo bóng cuối, ghép hai đoạn trái/phải độc lập. Thời gian O(n³), bộ nhớ O(n²).",
    ),
  ),
  p(
    "number-of-ways-to-rearrange-sticks-with-k-sticks-visible",
    "Đếm thứ tự que có k que nhìn thấy",
    t(
      "Input {n,k}. Arrange distinct heights 1..n in a row. A stick is visible from the left iff it is taller than every earlier stick. Count arrangements with exactly k visible sticks, modulo 1000000007. For n=0,k=0 there is one empty arrangement.",
      "Đầu vào {n,k}. Xếp chiều cao khác nhau 1..n thành hàng. Que nhìn thấy từ trái khi cao hơn mọi que trước. Đếm thứ tự có đúng k que nhìn thấy, chia dư 1000000007. n=0,k=0 có một cách rỗng.",
    ),
    t(
      "Integer 0<=n<=40 and 0<=k<=n; no extra keys.",
      "n,k nguyên,0<=n<=40 và 0<=k<=n; không có khóa khác.",
    ),
    [
      { input: { n: 4, k: 2 }, output: 11 },
      { input: { n: 4, k: 4 }, output: 1 },
      { input: { n: 0, k: 0 }, output: 1 },
    ],
    t(
      "Placing the shortest stick first adds a visible record; any other position does not.",
      "Đặt que thấp nhất đầu hàng thêm một que thấy; đặt ở vị trí khác không thêm.",
    ),
    t(
      "Use ways(n,k)=ways(n-1,k-1)+(n-1)*ways(n-1,k), reducing exactly modulo the stated modulus. O(n*k) time and O(k) counts.",
      "Dùng ways(n,k)=ways(n-1,k-1)+(n-1)*ways(n-1,k), chia dư chính xác theo modulo đã nêu. Thời gian O(n*k), lưu O(k) số đếm.",
    ),
  ),
  p(
    "regular-expression-matching",
    "Khớp toàn chuỗi với chấm và sao",
    t(
      "Input {text,pattern}. Pattern atoms are lowercase letters or '.', each optionally followed by '*'. Dot matches exactly one letter; star repeats only its preceding atom zero or more times. Return whether the pattern matches the entire text. No substring match or other regex syntax is supported.",
      "Đầu vào {text,pattern}. Mẫu gồm chữ thường hoặc '.', mỗi phần có thể có '*' theo sau. Chấm khớp đúng một chữ; sao lặp riêng phần trước nó từ 0 lần trở lên. Trả liệu mẫu khớp toàn bộ text. Không khớp riêng chuỗi con hay hỗ trợ cú pháp regex khác.",
    ),
    t(
      "text has 0..60 lowercase ASCII letters; pattern length 0..60 and grammar([a-z.] followed by optional *)*. No leading/orphan/consecutive stars; no extra keys.",
      "text có 0..60 chữ ASCII thường; pattern dài 0..60 theo ngữ pháp([a-z.] rồi tùy chọn *)*. Không có sao đầu/lẻ/liên tiếp; không có khóa khác.",
    ),
    [
      { input: { text: "aaab", pattern: "a*b" }, output: true },
      { input: { text: "ab", pattern: "a" }, output: false },
      { input: { text: "", pattern: "a*b*" }, output: true },
    ],
    t(
      "A starred atom can be skipped or consume one matching character and stay active.",
      "Phần có sao được bỏ qua hoặc dùng một chữ khớp rồi vẫn còn hiệu lực.",
    ),
    t(
      "Fill text/pattern prefix DP, treating star as either zero copies or a matching repeated copy. O(text*pattern) time and space; evaluate the full ending state only.",
      "Điền DP tiền tố text/pattern, xem sao là 0 bản hoặc thêm một bản khớp. Thời gian và bộ nhớ O(text*pattern); chỉ xét trạng thái kết thúc toàn phần.",
    ),
  ),
  p(
    "stone-game-ii",
    "Trò lấy tối đa hai lần M đống đá",
    t(
      "Input {piles}. Players alternate taking the first X remaining piles, where 1<=X<=2*M; M starts at 1 and becomes max(M,X) after each move. Both play optimally to maximize their own total. Return the first player's stone total. Empty piles returns 0.",
      "Đầu vào {piles}. Hai người lần lượt lấy X đống đầu còn lại,1<=X<=2*M; M ban đầu 1, sau mỗi lượt thành max(M,X). Cả hai chơi tối ưu để tối đa tổng của mình. Trả tổng đá người đầu. Danh sách rỗng trả 0.",
    ),
    t(
      "0..60 positive integer piles in [1,10000]; no extra keys.",
      "Có 0..60 đống nguyên dương trong [1,10000]; không có khóa khác.",
    ),
    [
      { input: { piles: [1, 8, 2, 9] }, output: 10 },
      { input: { piles: [] }, output: 0 },
      { input: { piles: [5] }, output: 5 },
    ],
    t(
      "After a move, the opponent's best total is subtracted from all stones remaining before the move.",
      "Sau một lượt, tổng tốt nhất của đối thủ được trừ khỏi toàn bộ đá còn trước lượt đó.",
    ),
    t(
      "Memoize best(index,M) using suffix sums and every permitted X, returning suffix[index]-opponentBest. O(n³) worst-case time and O(n²) memo space.",
      "Ghi nhớ best(index,M) bằng tổng hậu tố và mọi X hợp lệ, trả suffix[index]-tốt nhất của đối thủ. Thời gian xấu nhất O(n³), bộ nhớ ghi nhớ O(n²).",
    ),
  ),
  p(
    "flip-string-to-monotone-increasing",
    "Lật ít bit nhất để không giảm",
    t(
      "Input {bits}. Flip individual bits 0<->1 so the final string consists of zero or more 0s followed by zero or more 1s. Return the fewest flips. All-zero, all-one and empty strings are valid monotone strings.",
      "Đầu vào {bits}. Lật từng bit 0<->1 để kết quả gồm một số 0 rồi một số 1, mỗi nhóm có thể rỗng. Trả số lần lật ít nhất. Toàn 0,toàn 1 và rỗng đều không giảm hợp lệ.",
    ),
    t(
      "bits has 0..1000 characters 0/1; no extra keys.",
      "bits có 0..1000 ký tự 0/1; không có khóa khác.",
    ),
    [
      { input: { bits: "00110" }, output: 1 },
      { input: { bits: "111000" }, output: 3 },
      { input: { bits: "" }, output: 0 },
    ],
    t(
      "When a 0 arrives after 1s, either flip this 0 or flip all earlier 1s.",
      "Khi 0 tới sau các 1, hoặc lật 0 này hoặc lật mọi 1 trước.",
    ),
    t(
      "Maintain earlier-one count and minimum flips for the prefix. On 0, flips=min(flips+1,ones). O(n) time and O(1) space.",
      "Giữ số 1 trước và số lật tối thiểu của tiền tố. Gặp 0 thì flips=min(flips+1,ones). Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "maximum-value-of-k-coins-from-piles",
    "Giá trị lớn nhất khi lấy đúng k đồng đầu chồng",
    t(
      "Input {piles,k}; each pile lists coin values from top to bottom. Take exactly k coins in total, only taking a prefix of each pile. Return the largest value sum. You may skip piles; k=0 returns 0.",
      "Đầu vào {piles,k}; mỗi chồng liệt kê giá trị từ trên xuống. Lấy đúng k đồng tổng cộng, chỉ được lấy tiền tố của mỗi chồng. Trả tổng giá trị lớn nhất. Được bỏ chồng; k=0 trả 0.",
    ),
    t(
      "0..8 piles of 0..8 integer values in [1,10000]; total coin count<=40; integer k in [0,total count]. No extra keys.",
      "Có 0..8 chồng, mỗi chồng 0..8 giá trị nguyên trong [1,10000]; tổng số đồng<=40; k nguyên trong [0,tổng số đồng]. Không có khóa khác.",
    ),
    [
      { input: { piles: [[1, 20], [5]], k: 2 }, output: 21 },
      { input: { piles: [], k: 0 }, output: 0 },
      {
        input: {
          piles: [
            [9, 1],
            [7, 7],
          ],
          k: 3,
        },
        output: 23,
      },
    ],
    t(
      "For each pile, precompute the value of taking 0,1,... top coins.",
      "Với mỗi chồng, tính trước giá trị lấy 0,1,... đồng đầu.",
    ),
    t(
      "Combine pile prefix sums with a DP indexed by exact total coins, marking unreachable states. O(piles*k*max pile length) time and O(k) space.",
      "Ghép tổng tiền tố của chồng bằng DP theo đúng số đồng đã lấy, đánh dấu trạng thái không đạt. Thời gian O(số chồng*k*độ dài chồng lớn nhất), bộ nhớ O(k).",
    ),
  ),
  p(
    "number-of-music-playlists",
    "Đếm playlist dùng đủ bài và chờ phát lại",
    t(
      "Input {songs,length,cooldown}. Use songs distinct labeled songs to form a playlist of exact length. Every song must appear at least once; a repeated song requires at least cooldown other songs since its previous play. Count valid playlists modulo 1000000007. With zero songs, only length 0 has one playlist.",
      "Đầu vào {songs,length,cooldown}. Dùng songs bài có nhãn khác nhau để tạo playlist đúng length. Mọi bài phải xuất hiện ít nhất một lần; phát lại cần ít nhất cooldown bài khác từ lần trước. Đếm playlist hợp lệ chia dư 1000000007. Không có bài thì chỉ độ dài 0 có một playlist.",
    ),
    t(
      "Integer songs in [0,30],length in [0,50],cooldown in [0,songs]; no extra keys.",
      "songs nguyên trong [0,30],length trong [0,50],cooldown trong [0,songs]; không có khóa khác.",
    ),
    [
      { input: { songs: 2, length: 3, cooldown: 0 }, output: 6 },
      { input: { songs: 3, length: 2, cooldown: 0 }, output: 0 },
      { input: { songs: 0, length: 0, cooldown: 0 }, output: 1 },
    ],
    t(
      "Track how many distinct songs have appeared, separating new-song choices from eligible replays.",
      "Giữ số bài khác nhau đã dùng, tách lựa chọn bài mới và phát lại hợp lệ.",
    ),
    t(
      "DP over playlist length and distinct songs: add a new song in songs-used ways or replay in max(used-cooldown,0) ways. Reduce exact counts modulo the stated modulus. O(length*songs) time and O(songs) space.",
      "DP theo độ dài và số bài khác nhau: thêm bài mới có songs-used cách, phát lại có max(used-cooldown,0) cách. Chia dư số đếm chính xác theo modulo đã nêu. Thời gian O(length*songs), bộ nhớ O(songs).",
    ),
  ),
  p(
    "number-of-ways-to-form-a-target-string-given-a-dictionary",
    "Đếm cách ghép đích theo cột từ điển",
    t(
      "Input {words,target} has equal-width lowercase words. Form target left to right by choosing strictly increasing column indices; at each chosen column, choose one input word occurrence supplying the required letter there. A word may be chosen repeatedly at later columns. Different word occurrences count separately, even if their text is equal. Return count modulo 1000000007; empty target has one choice.",
      "Đầu vào {words,target} có các từ thường cùng độ dài. Ghép target từ trái sang phải bằng chỉ số cột tăng nghiêm ngặt; mỗi cột chọn một lần xuất hiện từ có chữ cần ở đó. Có thể chọn lại từ ở cột sau. Vị trí từ khác nhau tính riêng dù văn bản bằng nhau. Trả số cách chia dư 1000000007; đích rỗng có một cách.",
    ),
    t(
      "0..50 equal-length words of 0..30 lowercase letters; target length 0..30; no extra keys. Empty dictionary can form only empty target.",
      "Có 0..50 từ cùng độ dài 0..30 chữ thường; target dài 0..30; không có khóa khác. Từ điển rỗng chỉ tạo được đích rỗng.",
    ),
    [
      { input: { words: ["ab", "ab"], target: "ab" }, output: 4 },
      { input: { words: ["ab", "ab"], target: "aa" }, output: 0 },
      { input: { words: [], target: "" }, output: 1 },
    ],
    t(
      "Count each letter per column, then decide whether to use that column for the next target character.",
      "Đếm từng chữ theo cột, rồi quyết định dùng cột cho chữ đích tiếp hay không.",
    ),
    t(
      "Build column frequencies and update target-prefix counts backward once per column, multiplying by that column's matching frequency. O(dictionary characters+width*target length) time and O(width*26+target length) space.",
      "Dựng tần suất cột, cập nhật số cách tiền tố đích từ sau về trước mỗi cột, nhân tần suất chữ khớp ở cột đó. Thời gian O(số chữ từ điển+độ rộng*độ dài đích), bộ nhớ O(độ rộng*26+độ dài đích).",
    ),
  ),
  p(
    "profitable-schemes",
    "Đếm tập việc đủ lợi nhuận trong sức người",
    t(
      "Input {workers,minProfit,groups,profits}. Job i requires groups[i] workers and yields profits[i]; select each job at most once. Count job-index subsets using at most workers and earning at least minProfit, modulo 1000000007. The empty subset counts when minProfit=0; job order does not create extra schemes.",
      "Đầu vào {workers,minProfit,groups,profits}. Việc i cần groups[i] người và cho profits[i]; mỗi việc chọn tối đa một lần. Đếm tập chỉ số việc dùng không quá workers, đạt ít nhất minProfit, chia dư 1000000007. Tập rỗng được tính khi minProfit=0; thứ tự việc không tạo phương án mới.",
    ),
    t(
      "Equal array length 0..30; integer workers,minProfit in [0,40]; group entries in [1,40],profits in [0,40]. No extra keys.",
      "Hai mảng cùng độ dài 0..30; workers,minProfit nguyên trong [0,40]; groups trong [1,40],profits trong [0,40]. Không có khóa khác.",
    ),
    [
      {
        input: { workers: 2, minProfit: 2, groups: [2, 2], profits: [1, 3] },
        output: 1,
      },
      {
        input: { workers: 0, minProfit: 0, groups: [], profits: [] },
        output: 1,
      },
      {
        input: { workers: 2, minProfit: 0, groups: [1, 1], profits: [0, 0] },
        output: 4,
      },
    ],
    t(
      "Profit states above the threshold can share one capped state.",
      "Trạng thái lợi nhuận trên ngưỡng có thể gộp vào một trạng thái chặn.",
    ),
    t(
      "Use worker-count and capped-profit DP, updating each job once with exact modular counts. Sum states up to the worker limit at the threshold. O(jobs*workers*minProfit) time and O(workers*minProfit) states, treating zero dimensions as one state.",
      "Dùng DP số người và lợi nhuận chặn, cập nhật mỗi việc một lần bằng số đếm modulo chính xác. Cộng trạng thái không quá sức người tại ngưỡng. Thời gian O(số việc*workers*minProfit), O(workers*minProfit) trạng thái, chiều 0 tính là một trạng thái.",
    ),
  ),
  p(
    "minimum-cost-to-cut-a-stick",
    "Chi phí cắt thanh nhỏ nhất",
    t(
      "Input {length,cuts}. Make every distinct required cut on a stick spanning 0..length. Each cut costs the length of the current piece being cut. Choose cut order to minimize total cost; return that minimum, or 0 for no cuts.",
      "Đầu vào {length,cuts}. Thực hiện mọi điểm cắt khác nhau trên thanh từ 0 tới length. Mỗi lần tốn độ dài mảnh đang cắt. Chọn thứ tự để tổng chi phí nhỏ nhất; trả mức đó, hoặc 0 khi không cần cắt.",
    ),
    t(
      "Integer length in [1,1000000];0..12 distinct integer cuts strictly between 0 and length; no extra keys.",
      "length nguyên trong [1,1000000]; có 0..12 điểm cắt nguyên khác nhau, nằm hẳn giữa 0 và length; không có khóa khác.",
    ),
    [
      { input: { length: 10, cuts: [2, 7] }, output: 17 },
      { input: { length: 8, cuts: [3] }, output: 8 },
      { input: { length: 5, cuts: [] }, output: 0 },
    ],
    t(
      "Once the first cut in a segment is chosen, the two resulting segments are independent.",
      "Khi chọn lần cắt đầu trong một đoạn, hai đoạn tạo ra độc lập.",
    ),
    t(
      "Sort cuts with boundary 0/length and fill interval DP: segment length plus the smallest pair of subinterval costs. O(cuts³) time and O(cuts²) space.",
      "Sắp điểm cắt cùng biên 0/length, điền DP đoạn: độ dài đoạn cộng cặp chi phí đoạn con nhỏ nhất. Thời gian O(số cắt³), bộ nhớ O(số cắt²).",
    ),
  ),
];
