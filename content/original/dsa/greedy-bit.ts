import { algorithmProblem as p, text as t } from "./schema";
const c = (en: string, vi: string) =>
  t(
    en + " All numbers are integers; objects have only the stated keys.",
    vi + " Mọi số đều là số nguyên; mỗi đối tượng chỉ có các khóa đã nêu.",
  );
const values = c(
  "values has 1..1000 entries in -1000000..1000000. Sums stay within [-1000000000,1000000000].",
  "values có 1..1000 phần tử trong -1000000..1000000. Tổng nằm trong [-1000000000,1000000000].",
);
const anyValues = c(
  "values has 0..1000 entries in -1000000..1000000.",
  "values có 0..1000 phần tử trong -1000000..1000000.",
);
const jumps = c(
  "jumps has 1..1000 entries, each 0..1000. The start is index 0 and the target is the final index.",
  "jumps có 1..1000 phần tử, mỗi phần tử trong 0..1000. Bắt đầu ở chỉ số 0, đích là chỉ số cuối.",
);
const letters = c(
  "s has 0..1000 lowercase a-z characters.",
  "s có 0..1000 chữ thường a-z.",
);
const uint = c(
  "n is an unsigned 32-bit integer, 0..4294967295, represented as a JSON number. All 32 bits are significant, including leading zero bits.",
  "n là số nguyên không dấu 32 bit, 0..4294967295, biểu diễn bằng số JSON. Tính đủ 32 bit, gồm cả các bit 0 ở đầu.",
);
// Original unpublished EN/VI drafts. Metadata supplies catalog identity only.
export const greedyBit = [
  p(
    "maximum-subarray",
    "Tổng lớn nhất của đoạn con liên tiếp",
    t(
      "Input {values}. Return the largest sum of a nonempty contiguous subarray. The answer may be negative; choosing no elements is forbidden.",
      "Đầu vào {values}. Trả tổng lớn nhất của một đoạn con liên tiếp không rỗng. Kết quả có thể âm; không được bỏ chọn toàn bộ phần tử.",
    ),
    values,
    [
      { input: { values: [-8, -3, -6] }, output: -3 },
      { input: { values: [4, -6, 7, 2, -3] }, output: 9 },
      { input: { values: [0] }, output: 0 },
    ],
    t(
      "At each position, either extend the previous best ending there or start a new subarray.",
      "Ở mỗi vị trí, chọn nối đoạn tốt nhất trước đó hoặc bắt đầu đoạn mới.",
    ),
    t(
      "Maintain the best sum ending at the current index and the best seen anywhere. Initialize from the first element so all-negative inputs remain valid. O(n) time and O(1) working space.",
      "Giữ tổng tốt nhất kết thúc ở chỉ số hiện tại và tổng tốt nhất toàn cục. Khởi tạo bằng phần tử đầu để xử lý đúng mảng toàn số âm. Thời gian O(n), bộ nhớ làm việc O(1).",
    ),
  ),
  p(
    "maximum-sum-circular-subarray",
    "Tổng đoạn con lớn nhất trên mảng vòng",
    t(
      "Input {values} arranged in a circle. Return the largest sum of a nonempty consecutive segment that uses each index at most once. A segment may cross the last-to-first boundary, but may not repeat the array.",
      "Đầu vào {values} xếp thành vòng. Trả tổng lớn nhất của đoạn liên tiếp không rỗng, dùng mỗi chỉ số tối đa một lần. Đoạn có thể qua ranh giới cuối-đầu nhưng không được lặp lại mảng.",
    ),
    values,
    [
      { input: { values: [8, -9, 7] }, output: 15 },
      { input: { values: [-4, -2] }, output: -2 },
      { input: { values: [6] }, output: 6 },
    ],
    t(
      "A wrapping segment is the whole-array sum minus one interior minimum-sum segment.",
      "Đoạn quấn qua đầu mảng bằng tổng toàn mảng trừ một đoạn có tổng nhỏ nhất ở giữa.",
    ),
    t(
      "Compute total sum, maximum subarray sum and minimum subarray sum in one pass. Compare the ordinary maximum with total-minimum, excluding the empty complement when the minimum is the whole array. O(n) time and O(1) working state.",
      "Tính tổng toàn mảng, tổng đoạn lớn nhất và tổng đoạn nhỏ nhất trong một lượt. So tổng đoạn thường với tổngToànMảng-tổngNhỏNhất, bỏ trường hợp phần bù rỗng khi đoạn nhỏ nhất là cả mảng. Thời gian O(n), trạng thái làm việc O(1).",
    ),
  ),
  p(
    "longest-turbulent-subarray",
    "Đoạn con có so sánh tăng giảm xen kẽ dài nhất",
    t(
      "Input {values}. Return the maximum length of a contiguous subarray whose neighboring comparisons alternate strictly between < and >. Equal neighbors break turbulence. Any single element has length 1; an empty array returns 0.",
      "Đầu vào {values}. Trả độ dài lớn nhất của đoạn con liên tiếp có các phép so sánh láng giềng xen kẽ nghiêm ngặt giữa < và >. Hai giá trị bằng nhau làm đứt chuỗi. Một phần tử có độ dài 1; mảng rỗng trả 0.",
    ),
    anyValues,
    [
      { input: { values: [1, 4, 2, 5, 3] }, output: 5 },
      { input: { values: [5, 5] }, output: 1 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Track alternating runs ending with an increase and with a decrease separately.",
      "Theo dõi riêng chuỗi xen kẽ kết thúc bằng tăng và bằng giảm.",
    ),
    t(
      "Maintain up/down lengths. A rise extends the prior down run and resets down; a fall does the reverse, and equality resets both to 1. O(n) time and O(1) working state.",
      "Giữ độ dài tăng/giảm. Khi tăng, nối chuỗi giảm trước đó và đặt chuỗi giảm về 1; khi giảm làm ngược lại, khi bằng nhau đặt cả hai về 1. Thời gian O(n), trạng thái làm việc O(1).",
    ),
  ),
  p(
    "jump-game",
    "Có thể nhảy tới cuối mảng không",
    t(
      "Input {jumps}. From index i, you may move forward by any positive distance up to jumps[i]. Return whether the final index is reachable from index 0. A one-element array is already at its target, even when its value is 0.",
      "Đầu vào {jumps}. Từ chỉ số i, có thể đi tới trước một khoảng dương bất kỳ không vượt jumps[i]. Trả về liệu có tới được chỉ số cuối từ chỉ số 0 hay không. Mảng một phần tử đã ở đích, kể cả khi giá trị bằng 0.",
    ),
    jumps,
    [
      { input: { jumps: [0, 4, 0] }, output: false },
      { input: { jumps: [2, 0, 0] }, output: true },
      { input: { jumps: [0] }, output: true },
    ],
    t(
      "A large jump at an unreachable index does not help.",
      "Bước nhảy lớn ở một chỉ số không tới được sẽ không giúp ích.",
    ),
    t(
      "Scan indices while tracking the farthest reachable position. Fail when an index lies beyond that frontier; succeed when the frontier reaches the end. O(n) time and O(1) space.",
      "Quét các chỉ số và giữ vị trí xa nhất tới được. Thất bại khi chỉ số vượt biên này; thành công khi biên tới cuối mảng. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "jump-game-ii",
    "Số lần nhảy ít nhất để tới cuối mảng",
    t(
      "Input {jumps}. Each move from i advances 1..jumps[i] positions without passing the final index. Return the fewest jumps from index 0 to the final index, or -1 if unreachable. A one-element array needs 0 jumps.",
      "Đầu vào {jumps}. Mỗi lần đi từ i tiến 1..jumps[i] vị trí, không vượt chỉ số cuối. Trả số lần nhảy ít nhất từ 0 tới cuối mảng, hoặc -1 nếu không tới được. Mảng một phần tử cần 0 lần nhảy.",
    ),
    jumps,
    [
      { input: { jumps: [2, 3, 0, 1, 1] }, output: 2 },
      { input: { jumps: [2, 1, 0, 1] }, output: -1 },
      { input: { jumps: [0] }, output: 0 },
    ],
    t(
      "All positions reached with the same number of jumps form one search layer.",
      "Các vị trí tới được với cùng số lần nhảy tạo thành một tầng tìm kiếm.",
    ),
    t(
      "Track the end of the current layer and the farthest next-layer position. Increase the jump count only at a layer boundary; if the frontier cannot advance, return -1. O(n) time and O(1) space.",
      "Giữ cuối tầng hiện tại và vị trí xa nhất của tầng sau. Chỉ tăng số lần nhảy ở ranh giới tầng; nếu biên không tiến thêm được, trả -1. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "jump-game-vii",
    "Nhảy trên chuỗi nhị phân với khoảng cách giới hạn",
    t(
      "Input {s,minJump,maxJump}. Start at index 0 of the binary string. From i, jump to a zero-valued index j with minJump<=j-i<=maxJump. Ones cannot be landing positions, but may be skipped. Return whether the final index is reachable. A one-character string '0' is already at its target.",
      "Đầu vào {s,minJump,maxJump}. Bắt đầu tại chỉ số 0 của chuỗi nhị phân. Từ i, nhảy tới chỉ số j chứa 0 với minJump<=j-i<=maxJump. Không được đáp xuống 1 nhưng có thể nhảy qua nó. Trả về liệu tới được chỉ số cuối hay không. Chuỗi '0' dài một ký tự đã ở đích.",
    ),
    c(
      "s has 1..1000 characters from 0/1 and starts with 0; 1<=minJump<=maxJump<=1000.",
      "s có 1..1000 ký tự 0/1 và bắt đầu bằng 0; 1<=minJump<=maxJump<=1000.",
    ),
    [
      { input: { s: "010", minJump: 1, maxJump: 1 }, output: false },
      { input: { s: "0010", minJump: 2, maxJump: 3 }, output: true },
      { input: { s: "0", minJump: 1, maxJump: 1 }, output: true },
    ],
    t(
      "For each destination, count reachable sources in its permitted index window.",
      "Với mỗi đích, đếm nguồn tới được trong cửa sổ chỉ số cho phép.",
    ),
    t(
      "Maintain a sliding count over reachable indices [i-maxJump,i-minJump]. Index i is reachable exactly when it is zero and this count is positive, apart from the initial index. O(n) time and O(n) space.",
      "Giữ số lượng chỉ số tới được trong [i-maxJump,i-minJump]. Chỉ số i tới được khi chứa 0 và số lượng này dương, ngoại trừ chỉ số bắt đầu. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "gas-station",
    "Chọn trạm bắt đầu để đi hết vòng",
    t(
      "Input {gas,cost}, circular stations indexed 0..n-1. Your empty tank gains gas[i] at station i and spends cost[i] traveling to the next station. Capacity is unlimited. Return any starting index that completes exactly one clockwise circuit without a negative tank, or -1 if impossible. Several valid starts may exist; all are accepted.",
      "Đầu vào {gas,cost}, các trạm trên vòng có chỉ số 0..n-1. Bình ban đầu rỗng, nhận gas[i] ở trạm i rồi tiêu cost[i] để tới trạm tiếp theo. Bình không giới hạn dung tích. Trả bất kỳ chỉ số bắt đầu nào đi hết đúng một vòng theo chiều kim đồng hồ mà bình không âm, hoặc -1 nếu không thể. Có thể có nhiều điểm bắt đầu hợp lệ; đều được chấp nhận.",
    ),
    c(
      "gas and cost have equal length 1..1000; each value 0..1000000. Total difference is within [-1000000000,1000000000].",
      "gas và cost cùng dài 1..1000; mỗi giá trị trong 0..1000000. Tổng chênh lệch nằm trong [-1000000000,1000000000].",
    ),
    [
      { input: { gas: [1, 3, 1], cost: [2, 1, 2] }, output: 1 },
      { input: { gas: [2, 2, 2], cost: [2, 2, 2] }, output: 2 },
      { input: { gas: [0], cost: [1] }, output: -1 },
    ],
    t(
      "If a candidate runs out before station j, no station skipped since that candidate can start a successful circuit.",
      "Nếu một điểm thử hết nhiên liệu trước trạm j, mọi trạm đã bỏ qua từ điểm thử đó cũng không thể là điểm bắt đầu thành công.",
    ),
    t(
      "Accumulate total and current-segment gas-cost. Whenever the segment becomes negative, restart after that station. A negative overall total means impossible; otherwise the remaining candidate is feasible. O(n) time and O(1) space.",
      "Cộng tổng toàn vòng và chênh lệch gas-cost của đoạn hiện tại. Khi đoạn âm, thử lại từ trạm kế tiếp. Tổng toàn vòng âm nghĩa là không thể; nếu không, điểm thử còn lại hợp lệ. Thời gian O(n), bộ nhớ O(1).",
    ),
    "gas-station-start-v1",
  ),
  p(
    "hand-of-straights",
    "Chia bài thành nhóm số liên tiếp",
    t(
      "Input {hand,groupSize}. Return whether every card can be partitioned into groups of exactly groupSize consecutive integer values, using each card once. Duplicate values are separate cards; group order is irrelevant. An empty hand is valid for any positive groupSize.",
      "Đầu vào {hand,groupSize}. Trả về liệu có thể chia mọi lá bài thành các nhóm đúng groupSize số nguyên liên tiếp, dùng mỗi lá một lần hay không. Giá trị trùng là các lá riêng; thứ tự nhóm không ảnh hưởng. Bộ bài rỗng hợp lệ với mọi groupSize dương.",
    ),
    c(
      "hand has 0..1000 integers in -1000000..1000000; 1<=groupSize<=1000. Nondivisible lengths are valid inputs whose answer is false.",
      "hand có 0..1000 số nguyên trong -1000000..1000000; 1<=groupSize<=1000. Độ dài không chia hết vẫn là đầu vào hợp lệ, có kết quả false.",
    ),
    [
      { input: { hand: [1, 2, 3, 2, 3, 4], groupSize: 3 }, output: true },
      { input: { hand: [1, 2, 4], groupSize: 3 }, output: false },
      { input: { hand: [], groupSize: 9 }, output: true },
    ],
    t(
      "The smallest remaining card must begin a group.",
      "Lá nhỏ nhất còn lại phải bắt đầu một nhóm.",
    ),
    t(
      "Count values, scan keys increasingly, and repeatedly consume a complete consecutive group from the smallest remaining key. A missing card fails immediately. O(n log n) time and O(n) space.",
      "Đếm giá trị, quét khóa tăng dần và lần lượt lấy nhóm liên tiếp đầy đủ từ khóa nhỏ nhất còn lại. Thiếu một lá thì thất bại ngay. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "minimize-maximum-of-array",
    "Giảm giá trị lớn nhất bằng cách chuyển sang trái",
    t(
      "Input {values}, nonnegative integers. An operation chooses i>0 with values[i]>0, decreases it by 1 and increases values[i-1] by 1. After any number of operations, return the smallest achievable maximum entry. Values cannot move right and cannot become negative.",
      "Đầu vào {values}, các số nguyên không âm. Mỗi thao tác chọn i>0 có values[i]>0, giảm nó 1 rồi tăng values[i-1] thêm 1. Sau số thao tác tùy ý, trả giá trị lớn nhất nhỏ nhất có thể đạt được. Không thể chuyển giá trị sang phải hoặc làm giá trị âm.",
    ),
    c(
      "values has 1..1000 entries, each 0..1000000; prefix sums<=1000000000.",
      "values có 1..1000 phần tử, mỗi phần tử trong 0..1000000; tổng tiền tố<=1000000000.",
    ),
    [
      { input: { values: [3, 7, 1, 6] }, output: 5 },
      { input: { values: [8, 0, 0] }, output: 8 },
      { input: { values: [0] }, output: 0 },
    ],
    t(
      "Each prefix must hold its original total, so its rounded-up average is a lower bound.",
      "Mỗi tiền tố phải chứa ít nhất tổng ban đầu của nó, nên trung bình làm tròn lên là cận dưới.",
    ),
    t(
      "Compute each prefix sum and maximize ceil(prefixSum/prefixLength). These bounds are jointly attainable by moving surplus left. O(n) time and O(1) working space.",
      "Tính tổng từng tiền tố và lấy lớn nhất của ceil(tổngTiềnTố/độDàiTiềnTố). Có thể đồng thời đạt các cận này bằng cách chuyển phần dư sang trái. Thời gian O(n), bộ nhớ làm việc O(1).",
    ),
  ),
  p(
    "dota2-senate",
    "Phe thắng trong vòng cấm thượng viện",
    t(
      "Input {senate}, senators in circular seating order: R for Radiant, D for Dire. Active senators take turns clockwise, starting at index 0 and skipping banned senators. On a turn, ban the earliest active opposing senator encountered clockwise, even if that opponent has already acted in this round. The ban is permanent. Continue until only one party remains; return 'Radiant' or 'Dire'.",
      "Đầu vào {senate}, các nghị sĩ ngồi theo vòng: R thuộc Radiant, D thuộc Dire. Nghị sĩ còn quyền lần lượt hành động theo chiều kim đồng hồ từ chỉ số 0, bỏ qua người bị cấm. Mỗi lượt cấm người khác phe còn quyền gần nhất theo chiều kim đồng hồ, kể cả nếu người đó đã hành động trong vòng hiện tại. Lệnh cấm có hiệu lực vĩnh viễn. Tiếp tục tới khi còn một phe; trả 'Radiant' hoặc 'Dire'.",
    ),
    c(
      "senate has 1..1000 characters, only R/D.",
      "senate có 1..1000 ký tự, chỉ gồm R/D.",
    ),
    [
      { input: { senate: "DR" }, output: "Dire" },
      { input: { senate: "RDR" }, output: "Radiant" },
      { input: { senate: "D" }, output: "Dire" },
    ],
    t(
      "Keep a queue of upcoming turn positions for each party.",
      "Giữ hàng đợi vị trí lượt sắp tới của từng phe.",
    ),
    t(
      "Compare the two front turn indices. The earlier senator bans the other, then returns to their queue at index+n for the next round. At most n-1 bans occur. O(n) time and O(n) space.",
      "So hai chỉ số đầu hàng đợi. Người có lượt sớm hơn cấm người kia rồi vào cuối hàng đợi của mình tại chỉ số+n cho vòng sau. Có tối đa n-1 lần cấm. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-points-you-can-obtain-from-cards",
    "Điểm lớn nhất khi lấy bài từ hai đầu",
    t(
      "Input {cards,k}. Take exactly k cards, each time removing either the current leftmost or current rightmost card. Return the greatest total score. Scores may be negative; k=0 returns 0.",
      "Đầu vào {cards,k}. Lấy đúng k lá, mỗi lần lấy lá ngoài cùng bên trái hoặc bên phải đang còn. Trả tổng điểm lớn nhất. Điểm có thể âm; k=0 trả 0.",
    ),
    c(
      "cards has 0..1000 entries in -1000000..1000000; 0<=k<=cards.length. Totals remain within [-1000000000,1000000000].",
      "cards có 0..1000 phần tử trong -1000000..1000000; 0<=k<=cards.length. Tổng nằm trong [-1000000000,1000000000].",
    ),
    [
      { input: { cards: [2, 100, 2], k: 1 }, output: 2 },
      { input: { cards: [-5, -2], k: 2 }, output: -7 },
      { input: { cards: [], k: 0 }, output: 0 },
    ],
    t(
      "The cards left behind form one contiguous window of length n-k.",
      "Các lá còn lại tạo một cửa sổ liên tiếp dài n-k.",
    ),
    t(
      "Subtract the minimum sum of an n-k window from the total sum. A zero-width window leaves all cards selected. O(n) time and O(1) working state.",
      "Lấy tổng toàn bộ trừ tổng nhỏ nhất của cửa sổ dài n-k. Cửa sổ dài 0 nghĩa là chọn toàn bộ bài. Thời gian O(n), trạng thái làm việc O(1).",
    ),
  ),
  p(
    "merge-triplets-to-form-target-triplet",
    "Ghép bộ ba để tạo bộ ba đích",
    t(
      "Input {triplets,target}. Choose any nonempty subset of the triplets and merge them by taking the maximum in each of the three coordinates. Return whether the merged result can equal target exactly. Using one triplet is allowed; no triplets returns false.",
      "Đầu vào {triplets,target}. Chọn một tập con không rỗng của các bộ ba rồi ghép bằng giá trị lớn nhất ở từng tọa độ trong ba tọa độ. Trả về liệu kết quả có thể bằng chính xác target hay không. Có thể chỉ dùng một bộ ba; không có bộ ba thì trả false.",
    ),
    c(
      "0..1000 triplets, each exactly three integers in -1000000..1000000; target has the same three-value format.",
      "Có 0..1000 bộ ba, mỗi bộ gồm đúng ba số nguyên trong -1000000..1000000; target có cùng định dạng ba giá trị.",
    ),
    [
      {
        input: {
          triplets: [
            [3, 9, 0],
            [0, 3, 3],
          ],
          target: [3, 3, 3],
        },
        output: false,
      },
      {
        input: {
          triplets: [
            [3, 1, 1],
            [1, 3, 1],
            [1, 1, 3],
          ],
          target: [3, 3, 3],
        },
        output: true,
      },
      { input: { triplets: [], target: [0, 0, 0] }, output: false },
    ],
    t(
      "A triplet exceeding the target in one coordinate can never be repaired by taking maxima.",
      "Bộ ba vượt đích ở một tọa độ không thể sửa lại bằng phép lấy lớn nhất.",
    ),
    t(
      "Discard triplets that overshoot any coordinate. Among the rest, mark which target coordinates are achieved. All three must be covered. O(n) time and O(1) state.",
      "Bỏ bộ ba vượt đích ở bất kỳ tọa độ nào. Với phần còn lại, đánh dấu tọa độ đích đã đạt được. Cần phủ đủ cả ba. Thời gian O(n), trạng thái O(1).",
    ),
  ),
  p(
    "partition-labels",
    "Chia chuỗi để mỗi chữ chỉ nằm trong một phần",
    t(
      "Input {s}. Split the string into the greatest possible number of nonempty contiguous parts so every distinct letter occurs in only one part. Return the part lengths in their original order. An empty string returns [].",
      "Đầu vào {s}. Chia chuỗi thành nhiều phần liên tiếp không rỗng nhất có thể, sao cho mỗi chữ khác nhau chỉ xuất hiện trong một phần. Trả độ dài các phần theo thứ tự ban đầu. Chuỗi rỗng trả [].",
    ),
    letters,
    [
      { input: { s: "abacdd" }, output: [3, 1, 2] },
      { input: { s: "" }, output: [] },
      { input: { s: "zzzz" }, output: [4] },
    ],
    t(
      "A part cannot end before the final occurrence of any letter already inside it.",
      "Một phần không thể kết thúc trước lần xuất hiện cuối của mọi chữ đang nằm trong phần đó.",
    ),
    t(
      "Record last occurrences. Scan while extending the current endpoint to the farthest last occurrence seen; close a part exactly at that endpoint. O(n) time and O(26) letter state plus output.",
      "Ghi lần xuất hiện cuối. Khi quét, kéo điểm cuối phần hiện tại tới lần xuất hiện cuối xa nhất đã gặp; chốt phần khi tới điểm đó. Thời gian O(n), trạng thái chữ O(26) cộng đầu ra.",
    ),
  ),
  p(
    "valid-parenthesis-string",
    "Chuỗi ngoặc với dấu sao có thể hợp lệ không",
    t(
      "Input {s}, containing (, ) and *. Each * may independently become (, ), or the empty string. Return whether some replacement produces a balanced parenthesis sequence: no prefix has more closing than opening brackets and the final counts match. The empty string is valid.",
      "Đầu vào {s}, gồm (, ) và *. Mỗi * có thể độc lập thay bằng (, ) hoặc chuỗi rỗng. Trả về liệu có cách thay tạo chuỗi ngoặc cân bằng hay không: không tiền tố nào có nhiều ngoặc đóng hơn ngoặc mở, và tổng cuối cùng bằng nhau. Chuỗi rỗng hợp lệ.",
    ),
    c("s has 0..1000 characters from ()*.", "s có 0..1000 ký tự thuộc ()*."),
    [
      { input: { s: ")(" }, output: false },
      { input: { s: "(*)" }, output: true },
      { input: { s: "" }, output: true },
    ],
    t(
      "Track the smallest and largest possible unmatched-opening counts after each prefix.",
      "Theo dõi số ngoặc mở chưa ghép nhỏ nhất và lớn nhất có thể sau mỗi tiền tố.",
    ),
    t(
      "Update a feasible balance interval for each character, clamping its lower end to 0. A negative upper end is impossible; finish successfully when the lower end is 0. O(n) time and O(1) space.",
      "Cập nhật khoảng số dư khả thi cho từng ký tự, chặn cận dưới ở 0. Cận trên âm nghĩa là không thể; cuối cùng thành công khi cận dưới bằng 0. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "eliminate-maximum-number-of-monsters",
    "Hạ nhiều quái vật nhất trước khi chúng tới nơi",
    t(
      "Input {dist,speed}, parallel arrays for monsters traveling toward you at constant positive speed. Monster i arrives at real time dist[i]/speed[i]. You may eliminate one remaining monster at each integer minute 0,1,2,... . If any remaining monster arrives at or before the firing time, you lose before firing. Return how many can be eliminated before losing, or the full count if all can be eliminated.",
      "Đầu vào {dist,speed}, hai mảng tương ứng các quái vật tiến về phía bạn với tốc độ dương không đổi. Quái vật i tới lúc dist[i]/speed[i]. Có thể hạ một con còn lại ở mỗi phút nguyên 0,1,2,... . Nếu có con còn lại tới trước hoặc đúng lúc bắn, bạn thua trước khi bắn. Trả số con hạ được trước khi thua, hoặc toàn bộ số con nếu hạ hết.",
    ),
    c(
      "Equal array lengths 0..1000; distances and speeds 1..1000000000. Arrival comparisons must be exact; equality at firing time is a loss.",
      "Hai mảng cùng dài 0..1000; khoảng cách và tốc độ trong 1..1000000000. So thời điểm đến phải chính xác; bằng lúc bắn là thua.",
    ),
    [
      { input: { dist: [1, 3, 4], speed: [1, 1, 1] }, output: 3 },
      { input: { dist: [1, 1], speed: [1, 1] }, output: 1 },
      { input: { dist: [], speed: [] }, output: 0 },
    ],
    t(
      "Its last safe integer firing minute is floor((dist-1)/speed).",
      "Phút nguyên cuối cùng còn bắn kịp là floor((dist-1)/speed).",
    ),
    t(
      "Compute exact integer deadlines with integer division, sort them, and assign the ith shot to minute i. The first deadline below i ends the schedule. O(n log n) time and O(n) space; no approximate arrival division is needed.",
      "Tính hạn phút nguyên chính xác bằng chia nguyên, sắp chúng rồi gán phát thứ i vào phút i. Hạn đầu tiên nhỏ hơn i kết thúc lịch bắn. Thời gian O(n log n), bộ nhớ O(n); không cần chia thời điểm đến xấp xỉ.",
    ),
  ),
  p(
    "two-city-scheduling",
    "Chia người đi hai thành phố với tổng giá nhỏ nhất",
    t(
      "Input {costs}; each pair [toA,toB] gives one person's travel cost. Send exactly half the people to each city and return the minimum total cost. Return 0 for no people. Only the total is required, so tied optimal assignments are all compatible.",
      "Đầu vào {costs}; mỗi cặp [tớiA,tớiB] là chi phí đi của một người. Đưa đúng một nửa số người tới mỗi thành phố rồi trả tổng chi phí nhỏ nhất. Không có người thì trả 0. Chỉ cần tổng, nên các cách chia tối ưu hòa nhau đều phù hợp.",
    ),
    c(
      "costs has an even length 0..1000; each pair has two values 0..1000000. Total<=1000000000.",
      "costs có độ dài chẵn 0..1000; mỗi cặp có hai giá trị 0..1000000. Tổng<=1000000000.",
    ),
    [
      {
        input: {
          costs: [
            [1, 9],
            [2, 8],
          ],
        },
        output: 9,
      },
      { input: { costs: [] }, output: 0 },
      {
        input: {
          costs: [
            [5, 5],
            [5, 5],
          ],
        },
        output: 10,
      },
    ],
    t(
      "Compare the extra cost of sending each person to A instead of B.",
      "So chi phí chênh lệch khi đưa từng người tới A thay vì B.",
    ),
    t(
      "Sort by costA-costB. Send the first half to A and the remainder to B; an exchange argument rules out a better split. O(n log n) time and O(n) copied ordering space.",
      "Sắp theo chiPhíA-chiPhíB. Đưa nửa đầu tới A, nửa còn lại tới B; lập luận hoán đổi cho thấy không có cách chia tốt hơn. Thời gian O(n log n), bộ nhớ O(n) cho thứ tự sao chép.",
    ),
  ),
  p(
    "maximum-length-of-pair-chain",
    "Chuỗi cặp không chạm nhau dài nhất",
    t(
      "Input {pairs}; every pair [left,right] has left<right. Choose and reorder a subset into a chain where the previous right endpoint is strictly less than the next left endpoint. Return the greatest number of pairs in such a chain. Touching endpoints cannot follow each other; an empty list returns 0.",
      "Đầu vào {pairs}; mỗi cặp [trái,phải] có trái<phải. Chọn và sắp một tập con thành chuỗi sao cho đầu phải trước nhỏ hơn nghiêm ngặt đầu trái sau. Trả số cặp lớn nhất trong chuỗi. Hai đầu chạm nhau không được nối tiếp; danh sách rỗng trả 0.",
    ),
    c(
      "0..1000 pairs; endpoints -1000000..1000000, left<right. Duplicate pairs are allowed.",
      "Có 0..1000 cặp; đầu mút trong -1000000..1000000, trái<phải. Cho phép cặp trùng.",
    ),
    [
      {
        input: {
          pairs: [
            [1, 2],
            [2, 3],
          ],
        },
        output: 1,
      },
      {
        input: {
          pairs: [
            [1, 2],
            [3, 4],
            [6, 8],
          ],
        },
        output: 3,
      },
      { input: { pairs: [] }, output: 0 },
    ],
    t(
      "Finishing earlier leaves at least as much room for all future pairs.",
      "Kết thúc sớm hơn để lại ít nhất cùng lượng chỗ cho các cặp phía sau.",
    ),
    t(
      "Sort by right endpoint and greedily take a pair when its left endpoint exceeds the last selected right endpoint. O(n log n) time and O(n) copied ordering space.",
      "Sắp theo đầu phải rồi lấy cặp khi đầu trái lớn hơn đầu phải đã chọn gần nhất. Thời gian O(n log n), bộ nhớ O(n) cho thứ tự sao chép.",
    ),
  ),
  p(
    "minimum-deletions-to-make-character-frequencies-unique",
    "Xóa ít ký tự nhất để các tần suất khác nhau",
    t(
      "Input {s}. Delete individual characters so no two remaining distinct letters have the same positive frequency. Letters deleted completely do not share a forbidden frequency of 0. Return the fewest deletions; character order does not matter.",
      "Đầu vào {s}. Xóa từng ký tự để không có hai chữ khác nhau còn lại có cùng tần suất dương. Các chữ bị xóa hết không tạo tần suất 0 bị cấm. Trả số lần xóa ít nhất; thứ tự ký tự không ảnh hưởng.",
    ),
    letters,
    [
      { input: { s: "aaabbbccc" }, output: 3 },
      { input: { s: "aabb" }, output: 1 },
      { input: { s: "" }, output: 0 },
    ],
    t(
      "Reducing one duplicated frequency can collide with a smaller frequency already used.",
      "Giảm một tần suất trùng có thể lại đụng tần suất nhỏ hơn đã dùng.",
    ),
    t(
      "Sort positive frequencies descending. Keep each as large as possible below the previously kept frequency, allowing 0 for complete deletion. O(n+26 log 26) time and O(26) space.",
      "Sắp các tần suất dương giảm dần. Giữ từng tần suất lớn nhất có thể nhưng nhỏ hơn tần suất đã giữ trước, cho phép 0 để xóa hết. Thời gian O(n+26 log 26), bộ nhớ O(26).",
    ),
  ),
  p(
    "candy",
    "Số kẹo ít nhất theo đánh giá láng giềng",
    t(
      "Input {values}, children's ratings in a line. Give each child at least one candy. A child with a strictly higher rating than an immediate neighbor must receive more candies than that neighbor. Equal ratings impose no extra relation. Return the minimum total candies; no children returns 0.",
      "Đầu vào {values}, đánh giá của trẻ đứng thành hàng. Mỗi trẻ nhận ít nhất một viên kẹo. Trẻ có đánh giá cao hơn nghiêm ngặt một láng giềng trực tiếp phải nhận nhiều kẹo hơn người đó. Đánh giá bằng nhau không tạo ràng buộc thêm. Trả tổng kẹo ít nhất; không có trẻ thì trả 0.",
    ),
    anyValues,
    [
      { input: { values: [3, 2, 1] }, output: 6 },
      { input: { values: [1, 1] }, output: 2 },
      { input: { values: [] }, output: 0 },
    ],
    t(
      "Left-neighbor and right-neighbor requirements must both be satisfied.",
      "Phải thỏa đồng thời yêu cầu từ láng giềng trái và phải.",
    ),
    t(
      "Compute increasing-run requirements left to right, then scan right to left and add the larger of both requirements at each position. O(n) time and O(n) space; total<=500500 for n<=1000.",
      "Tính yêu cầu của chuỗi tăng từ trái sang phải, rồi quét từ phải sang trái và cộng yêu cầu lớn hơn của hai hướng tại mỗi vị trí. Thời gian O(n), bộ nhớ O(n); tổng<=500500 với n<=1000.",
    ),
  ),
  p(
    "single-number",
    "Số xuất hiện đúng một lần",
    t(
      "Input {values}, signed 32-bit integers. Exactly one distinct value occurs once; every other distinct value occurs exactly twice. Return the value that occurs once, preserving its signed meaning.",
      "Đầu vào {values}, các số nguyên có dấu 32 bit. Đúng một giá trị khác nhau xuất hiện một lần; mọi giá trị khác xuất hiện đúng hai lần. Trả giá trị xuất hiện một lần, giữ đúng ý nghĩa có dấu.",
    ),
    c(
      "1..1001 values, each -2147483648..2147483647; exactly one distinct value occurs once and every other distinct value occurs twice.",
      "Có 1..1001 giá trị, mỗi giá trị trong -2147483648..2147483647; đúng một giá trị xuất hiện một lần, mọi giá trị khác xuất hiện hai lần.",
    ),
    [
      { input: { values: [5, -2, 5] }, output: -2 },
      { input: { values: [0] }, output: 0 },
      { input: { values: [-2147483648, 7, 7] }, output: -2147483648 },
    ],
    t(
      "Equal bit patterns cancel under XOR, including negative signed 32-bit values.",
      "Hai mẫu bit giống nhau triệt tiêu khi XOR, kể cả số âm có dấu 32 bit.",
    ),
    t(
      "XOR all values starting from 0. Paired values cancel and the remaining signed 32-bit pattern is the singleton. O(n) time and O(1) space.",
      "XOR mọi giá trị từ 0. Các cặp triệt tiêu, mẫu bit có dấu 32 bit còn lại là giá trị đơn. Thời gian O(n), bộ nhớ O(1).",
    ),
  ),
  p(
    "number-of-1-bits",
    "Đếm bit 1 trong số không dấu 32 bit",
    t(
      "Input {n}. Return the number of set bits in n's unsigned 32-bit representation. The highest bit has weight 2147483648 and must not be discarded by interpreting n as negative.",
      "Đầu vào {n}. Trả số bit 1 trong biểu diễn không dấu 32 bit của n. Bit cao nhất có trọng số 2147483648, không được bỏ qua vì hiểu n thành số âm.",
    ),
    uint,
    [
      { input: { n: 2147483648 }, output: 1 },
      { input: { n: 0 }, output: 0 },
      { input: { n: 4294967295 }, output: 32 },
    ],
    t(
      "Clearing the lowest set bit removes exactly one 1 at a time.",
      "Xóa bit 1 thấp nhất sẽ loại đúng một bit 1 mỗi lần.",
    ),
    t(
      "Repeatedly replace bits with bits AND (bits-1), counting iterations. Use unsigned or exact-integer semantics for the full domain. At most 32 iterations and O(1) state for this fixed width.",
      "Lặp bits AND (bits-1), đếm số lần thực hiện. Dùng ý nghĩa không dấu hoặc số nguyên chính xác cho toàn miền. Tối đa 32 lượt, trạng thái O(1) với độ rộng cố định này.",
    ),
  ),
  p(
    "counting-bits",
    "Đếm bit 1 cho mọi số từ 0 tới n",
    t(
      "Input {n}. Return an array whose index i contains the number of 1 bits in the ordinary nonnegative binary representation of i, for every i from 0 through n inclusive. The representation of 0 contains no 1 bits.",
      "Đầu vào {n}. Trả mảng mà phần tử i là số bit 1 trong biểu diễn nhị phân không âm thông thường của i, cho mọi i từ 0 tới n, gồm cả n. Biểu diễn của 0 không có bit 1.",
    ),
    c(
      "0<=n<=10000. Return exactly n+1 entries.",
      "0<=n<=10000. Trả đúng n+1 phần tử.",
    ),
    [
      { input: { n: 5 }, output: [0, 1, 1, 2, 1, 2] },
      { input: { n: 0 }, output: [0] },
      { input: { n: 8 }, output: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
    ],
    t(
      "Removing the lowest binary digit leaves floor(i/2).",
      "Bỏ chữ số nhị phân thấp nhất còn lại floor(i/2).",
    ),
    t(
      "Set count[0]=0 and count[i]=count[floor(i/2)]+i%2. Each result uses an earlier result. O(n) time and O(n) result space.",
      "Đặt count[0]=0 và count[i]=count[floor(i/2)]+i%2. Mỗi kết quả dùng một kết quả trước đó. Thời gian O(n), lưu đầu ra O(n).",
    ),
  ),
  p(
    "reverse-bits",
    "Đảo thứ tự đủ 32 bit",
    t(
      "Input {n}. Reverse all 32 positions of its unsigned 32-bit binary representation and return the resulting unsigned integer as a JSON number. Leading zero bits participate in the reversal; this is not reversing only the shortest printed binary string.",
      "Đầu vào {n}. Đảo đủ 32 vị trí trong biểu diễn nhị phân không dấu 32 bit rồi trả số nguyên không dấu kết quả dưới dạng số JSON. Các bit 0 ở đầu cũng được đảo; không chỉ đảo chuỗi nhị phân ngắn nhất được in ra.",
    ),
    uint,
    [
      { input: { n: 1 }, output: 2147483648 },
      { input: { n: 0 }, output: 0 },
      { input: { n: 4294967295 }, output: 4294967295 },
    ],
    t(
      "Consume the input's low bit and append it to the output exactly 32 times.",
      "Lấy bit thấp của đầu vào rồi nối vào đầu ra đúng 32 lần.",
    ),
    t(
      "Use a fixed 32-step loop, shifting output left and reading input's low bit before shifting input right. Maintain unsigned/exact width and return a value in 0..4294967295. O(32) time and O(1) state.",
      "Dùng vòng lặp cố định 32 bước, dịch đầu ra sang trái và đọc bit thấp trước khi dịch đầu vào sang phải. Giữ độ rộng không dấu/chính xác, trả giá trị trong 0..4294967295. Thời gian O(32), trạng thái O(1).",
    ),
  ),
  p(
    "missing-number",
    "Số còn thiếu trong đoạn từ 0 tới n",
    t(
      "Input {values}, n distinct numbers drawn from 0..n. Exactly one member of that inclusive range is absent. Return the missing number. An empty array has n=0 and is missing 0.",
      "Đầu vào {values}, n số khác nhau lấy từ 0..n. Đúng một số trong đoạn đóng đó vắng mặt. Trả số còn thiếu. Mảng rỗng có n=0 và thiếu 0.",
    ),
    c(
      "0..1000 entries; each is in 0..values.length and entries are distinct.",
      "Có 0..1000 phần tử; mỗi phần tử trong 0..values.length, các phần tử khác nhau.",
    ),
    [
      { input: { values: [0, 2, 3] }, output: 1 },
      { input: { values: [] }, output: 0 },
      { input: { values: [0, 1, 2] }, output: 3 },
    ],
    t(
      "XOR the full inclusive range with the supplied values.",
      "XOR toàn đoạn gồm cả hai đầu với các giá trị đã cho.",
    ),
    t(
      "Initialize the accumulator to n, then XOR each index and its value. Every present value cancels, leaving the missing one. O(n) time and O(1) space; this bounded range is safe for 32-bit XOR.",
      "Khởi tạo bộ tích lũy bằng n rồi XOR từng chỉ số và giá trị của nó. Mọi số có mặt triệt tiêu, để lại số thiếu. Thời gian O(n), bộ nhớ O(1); miền giới hạn này an toàn với XOR 32 bit.",
    ),
  ),
  p(
    "shuffle-the-array",
    "Xen kẽ hai nửa mảng",
    t(
      "Input {values,n}, where values consists of n first-half values followed by n second-half values. Return [first[0],second[0],first[1],second[1],...] without changing either half's internal order. n=0 returns [].",
      "Đầu vào {values,n}, trong đó values gồm n giá trị nửa đầu rồi n giá trị nửa sau. Trả [đầu[0],sau[0],đầu[1],sau[1],...] mà giữ thứ tự trong mỗi nửa. n=0 trả [].",
    ),
    c(
      "0<=n<=500; values.length=2*n, each value -1000000..1000000.",
      "0<=n<=500; values.length=2*n, mỗi giá trị trong -1000000..1000000.",
    ),
    [
      { input: { values: [1, 2, 7, 8], n: 2 }, output: [1, 7, 2, 8] },
      { input: { values: [-3, 6], n: 1 }, output: [-3, 6] },
      { input: { values: [], n: 0 }, output: [] },
    ],
    t(
      "The partner of first-half index i is at n+i.",
      "Phần tử ghép với chỉ số i của nửa đầu nằm ở n+i.",
    ),
    t(
      "Append values[i] and values[n+i] for each i from 0 to n-1. O(n) time and O(n) output space.",
      "Nối values[i] và values[n+i] cho mỗi i từ 0 tới n-1. Thời gian O(n), lưu đầu ra O(n).",
    ),
  ),
  p(
    "add-to-array-form-of-integer",
    "Cộng số nguyên vào mảng chữ số",
    t(
      "Input {digits,k}. digits lists a nonnegative integer's decimal digits from most to least significant. k is a canonical nonnegative decimal string. Return the canonical decimal digit array of their exact sum, without converting either whole input into a bounded machine number. Zero is [0].",
      "Đầu vào {digits,k}. digits liệt kê chữ số thập phân của số nguyên không âm từ hàng cao tới hàng thấp. k là chuỗi thập phân không âm chuẩn. Trả mảng chữ số chuẩn của tổng chính xác, không chuyển toàn bộ đầu vào thành số máy giới hạn. Số 0 là [0].",
    ),
    c(
      "digits has 1..1000 entries in 0..9 and no leading 0 unless it is [0]. k has 1..1000 ASCII digits and matches 0|[1-9][0-9]*. Output has at most 1001 digits.",
      "digits có 1..1000 phần tử trong 0..9, không có 0 ở đầu trừ [0]. k có 1..1000 chữ số ASCII, khớp 0|[1-9][0-9]*. Đầu ra có tối đa 1001 chữ số.",
    ),
    [
      { input: { digits: [9, 9], k: "1" }, output: [1, 0, 0] },
      { input: { digits: [0], k: "0" }, output: [0] },
      { input: { digits: [3, 0, 5], k: "17" }, output: [3, 2, 2] },
    ],
    t(
      "Add from the right, carrying at most one into the next decimal column.",
      "Cộng từ phải sang trái, nhớ tối đa một sang cột thập phân tiếp theo.",
    ),
    t(
      "Walk both inputs right to left, adding two digits and carry. Store remainder modulo 10 and carry floor(sum/10), then reverse the result. O(max(digits.length,k.length)) time and result space.",
      "Đi hai đầu vào từ phải sang trái, cộng hai chữ số với số nhớ. Lưu phần dư cho 10 và nhớ floor(tổng/10), sau đó đảo kết quả. Thời gian và lưu đầu ra O(max(digits.length,k.length)).",
    ),
  ),
  p(
    "sum-of-two-integers",
    "Cộng hai số có dấu theo độ rộng 32 bit",
    t(
      "Input {a,b}, signed 32-bit integers. Compute their sum with bit operations, without arithmetic + or - for the addition itself. Return the signed 32-bit two's-complement result modulo 2^32. Overflow wraps: 2147483647+1 becomes -2147483648. Languages with unbounded integers must mask intermediate bit patterns to 32 bits.",
      "Đầu vào {a,b}, hai số nguyên có dấu 32 bit. Tính tổng bằng phép toán bit, không dùng + hoặc - số học cho chính phép cộng. Trả kết quả bù hai có dấu 32 bit theo modulo 2^32. Tràn sẽ quay vòng: 2147483647+1 thành -2147483648. Ngôn ngữ có số nguyên không giới hạn phải che mẫu bit trung gian còn 32 bit.",
    ),
    c(
      "a and b are in -2147483648..2147483647. Output is in the same signed range. This task intentionally uses modular 32-bit addition, not unbounded mathematical addition.",
      "a và b trong -2147483648..2147483647. Đầu ra trong cùng miền có dấu. Bài này chủ ý dùng cộng modulo 32 bit, không phải phép cộng toán học không giới hạn.",
    ),
    [
      { input: { a: 2147483647, b: 1 }, output: -2147483648 },
      { input: { a: -1, b: 1 }, output: 0 },
      { input: { a: -2147483648, b: -2147483648 }, output: 0 },
    ],
    t(
      "XOR adds without carry; shifted AND produces the carry for the next iteration.",
      "XOR cộng chưa nhớ; AND dịch trái tạo phần nhớ cho lượt tiếp theo.",
    ),
    t(
      "Repeat unsigned32 sumBits=a XOR b and carryBits=(a AND b)<<1, masking to 32 bits, until carry is 0. Interpret the final pattern as signed. At most 32 carry shifts and O(1) fixed-width state.",
      "Lặp tổngBit=a XOR b và nhớBit=(a AND b)<<1 theo không dấu 32 bit, che còn 32 bit tới khi phần nhớ bằng 0. Hiểu mẫu cuối theo có dấu. Tối đa 32 lần dịch phần nhớ, trạng thái độ rộng cố định O(1).",
    ),
  ),
  p(
    "reverse-integer",
    "Đảo chữ số nguyên có dấu và kiểm tra tràn",
    t(
      "Input {x}, a signed 32-bit integer. Reverse its decimal digits, preserve its sign, and discard zeros that become leading zeros. Return 0 if the reversed mathematical value lies outside the signed 32-bit range. Overflow does not wrap in this task.",
      "Đầu vào {x}, một số nguyên có dấu 32 bit. Đảo các chữ số thập phân, giữ dấu và bỏ số 0 trở thành số đầu. Trả 0 nếu giá trị toán học sau đảo nằm ngoài miền có dấu 32 bit. Bài này không quay vòng khi tràn.",
    ),
    c(
      "-2147483648<=x<=2147483647. A valid reversed result must be within that same inclusive range.",
      "-2147483648<=x<=2147483647. Kết quả đảo hợp lệ phải nằm trong cùng đoạn đóng đó.",
    ),
    [
      { input: { x: 120 }, output: 21 },
      { input: { x: -907 }, output: -709 },
      { input: { x: 1534236469 }, output: 0 },
    ],
    t(
      "Check whether appending the next digit would exceed the sign-specific bound before multiplying by 10.",
      "Trước khi nhân 10, kiểm tra việc nối chữ số tiếp theo có vượt cận theo dấu không.",
    ),
    t(
      "Consume magnitude digits with remainder/division by 10, checking against 2147483647 for positive results or 2147483648 for negative magnitudes. Apply the sign at the end. O(d) time and O(1) space, d<=10.",
      "Lấy chữ số của trị tuyệt đối bằng dư/chia cho 10, so với 2147483647 cho kết quả dương hoặc 2147483648 cho trị tuyệt đối âm. Gắn dấu ở cuối. Thời gian O(d), bộ nhớ O(1), d<=10.",
    ),
  ),
  p(
    "add-binary",
    "Cộng hai chuỗi nhị phân chính xác",
    t(
      "Input {a,b}, canonical nonnegative binary strings. Return the canonical binary string for their exact sum, with no leading zero unless the result is '0'. Input lengths can exceed machine integer widths; preserve every bit.",
      "Đầu vào {a,b}, hai chuỗi nhị phân không âm chuẩn. Trả chuỗi nhị phân chuẩn của tổng chính xác, không có 0 ở đầu trừ kết quả '0'. Đầu vào có thể dài hơn độ rộng số máy; giữ mọi bit.",
    ),
    c(
      "a and b each have 1..1000 characters and match 0|1[01]*. Output length<=1001.",
      "a và b đều có 1..1000 ký tự, khớp 0|1[01]*. Độ dài đầu ra<=1001.",
    ),
    [
      { input: { a: "11", b: "1" }, output: "100" },
      { input: { a: "0", b: "0" }, output: "0" },
      { input: { a: "1010", b: "101" }, output: "1111" },
    ],
    t(
      "Each binary column adds at most three 1s, including the incoming carry.",
      "Mỗi cột nhị phân cộng tối đa ba bit 1, gồm cả phần nhớ vào.",
    ),
    t(
      "Scan right to left, append sum%2 and carry floor(sum/2), then reverse the output. O(max(a.length,b.length)) time and result space.",
      "Quét từ phải sang trái, thêm tổng%2 và nhớ floor(tổng/2), rồi đảo đầu ra. Thời gian và lưu đầu ra O(max(a.length,b.length)).",
    ),
  ),
];
