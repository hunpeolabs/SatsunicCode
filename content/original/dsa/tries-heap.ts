import { algorithmProblem as p, text as t } from "./schema";
// Proposed comparison IDs below require root-owned policy integration before registry use.
export const triesHeap = [
  p(
    "implement-trie-prefix-tree",
    "Cây tiền tố theo vết lệnh",
    t(
      "Input {operations} starts with an empty trie of lowercase words. {op:'insert',word} stores a nonempty word and returns null; repeated inserts are idempotent. {op:'search',word} returns whether the entire word was inserted. {op:'startsWith',prefix} returns whether any stored word begins with prefix; empty prefix returns true even before insertion. Empty search returns false. Return one result per operation.",
      "Đầu vào {operations} bắt đầu với trie rỗng chứa từ chữ thường. {op:'insert',word} lưu từ không rỗng và trả null; thêm lại không đổi tập từ. {op:'search',word} cho biết cả từ đã được thêm chưa. {op:'startsWith',prefix} cho biết có từ đã lưu bắt đầu bằng prefix không; tiền tố rỗng trả true cả khi chưa thêm từ. Search rỗng trả false. Trả một kết quả mỗi lệnh.",
    ),
    t(
      "0..500 operations; insert words have 1..20 lowercase ASCII letters; search words and prefixes have 0..20. Only stated keys.",
      "Có 0..500 lệnh; từ insert có 1..20 chữ ASCII thường; từ search và tiền tố có 0..20 chữ. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "insert", word: "cabin" },
            { op: "search", word: "cab" },
            { op: "startsWith", prefix: "cab" },
            { op: "search", word: "cabin" },
          ],
        },
        output: [null, false, true, true],
      },
      {
        input: {
          operations: [
            { op: "startsWith", prefix: "" },
            { op: "search", word: "" },
          ],
        },
        output: [true, false],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "A path and a completed word are different states.",
      "Một đường đi và một từ hoàn chỉnh là hai trạng thái khác nhau.",
    ),
    t(
      "Store character edges and a terminal flag. Insert follows/creates edges; search requires the terminal flag while prefix search only needs the path. O(L) per operation and O(total inserted characters) space.",
      "Lưu cạnh theo chữ và cờ kết thúc từ. Insert đi theo/tạo cạnh; search cần cờ kết thúc, tìm tiền tố chỉ cần đường đi. Mỗi lệnh O(L), bộ nhớ O(tổng số chữ đã thêm).",
    ),
  ),
  p(
    "design-add-and-search-words-data-structure",
    "Tìm từ với ký tự đại diện",
    t(
      "Input {operations} starts with an empty word dictionary. {op:'addWord',word} adds a nonempty lowercase word and returns null. {op:'search',pattern} returns whether a stored whole word matches: each '.' matches exactly one lowercase letter, while letters match themselves. No other wildcard exists; an empty pattern matches nothing. Duplicate additions do not create extra words. Return one result per operation; this JSON trace is not a class API.",
      "Đầu vào {operations} bắt đầu với từ điển rỗng. {op:'addWord',word} thêm từ chữ thường không rỗng và trả null. {op:'search',pattern} cho biết có cả từ đã lưu khớp hay không: mỗi '.' khớp đúng một chữ thường, chữ thường khớp chính nó. Không có ký tự đại diện khác; mẫu rỗng không khớp. Thêm trùng không tạo từ mới. Trả một kết quả mỗi lệnh; vết JSON không phải API lớp.",
    ),
    t(
      "0..300 operations; word length 1..12; pattern length 0..12; lowercase ASCII letters and pattern dots only. No extra keys.",
      "Có 0..300 lệnh; từ dài 1..12; mẫu dài 0..12; chỉ chữ ASCII thường và dấu chấm trong mẫu. Không có khóa khác.",
    ),
    [
      {
        input: {
          operations: [
            { op: "addWord", word: "map" },
            { op: "search", pattern: "m.p" },
            { op: "search", pattern: "m." },
            { op: "search", pattern: "..." },
          ],
        },
        output: [null, true, false, true],
      },
      {
        input: { operations: [{ op: "search", pattern: "" }] },
        output: [false],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "At a dot, explore all outgoing trie edges without changing pattern length.",
      "Tại dấu chấm, xét mọi cạnh đi ra của trie mà không đổi độ dài mẫu.",
    ),
    t(
      "Insert into a trie. Match a pattern recursively over trie nodes: one edge for a letter, all edges for '.'. A match must end at a terminal node. Search is O(visited trie nodes), bounded by the stored trie; space includes the trie and O(pattern length) recursion.",
      "Thêm từ vào trie. Khớp mẫu đệ quy trên nút: một cạnh cho chữ, mọi cạnh cho '.'. Kết thúc phải ở nút cuối từ. Tìm kiếm O(số nút trie đã xét), bị chặn bởi trie đã lưu; bộ nhớ gồm trie và ngăn xếp O(độ dài mẫu).",
    ),
  ),
  p(
    "extra-characters-in-a-string",
    "Ít chữ thừa nhất khi tách từ",
    t(
      "Input {text,dictionary}. Select non-overlapping contiguous substrings that are dictionary words; each word may be reused. Characters outside selected substrings are extra. Return the fewest extra characters. Word order follows the text; you may skip individual characters. Empty text needs zero extras and duplicate dictionary words have no effect.",
      "Đầu vào {text,dictionary}. Chọn các đoạn liên tiếp không chồng nhau là từ trong dictionary; mỗi từ được dùng lại. Chữ ngoài các đoạn được chọn là chữ thừa. Trả số chữ thừa ít nhất. Thứ tự từ theo chuỗi; có thể bỏ qua từng chữ. Chuỗi rỗng không có chữ thừa, từ điển trùng không ảnh hưởng.",
    ),
    t(
      "text has 0..200 lowercase ASCII letters; dictionary has 0..100 words of 1..20 such letters. Only stated keys.",
      "text có 0..200 chữ ASCII thường; dictionary có 0..100 từ dài 1..20 chữ như vậy. Chỉ có khóa đã nêu.",
    ),
    [
      { input: { text: "abca", dictionary: ["abc", "ab", "ca"] }, output: 0 },
      { input: { text: "xcaty", dictionary: ["cat"] }, output: 2 },
      { input: { text: "", dictionary: [] }, output: 0 },
    ],
    t(
      "At each position, compare skipping one character with ending every dictionary path starting there.",
      "Tại mỗi vị trí, so bỏ qua một chữ với mọi từ trong từ điển bắt đầu ở đó.",
    ),
    t(
      "Build a word trie and a suffix DP. Default to one extra character plus the next suffix cost; follow trie edges and use the next suffix cost whenever a terminal is reached. O(dictionary characters+n*max word length) time, O(dictionary characters+n) space.",
      "Dựng trie và DP hậu tố. Mặc định thêm một chữ thừa cùng chi phí hậu tố kế; đi theo cạnh trie, dùng chi phí hậu tố sau mỗi nút kết thúc từ. Thời gian O(số chữ từ điển+n*độ dài từ lớn nhất), bộ nhớ O(số chữ từ điển+n).",
    ),
  ),
  {
    ...p(
      "word-search-ii",
      "Tìm các từ trên bảng chữ",
      t(
        "Input {board,words}. board is a rectangular grid of lowercase letters. A word is found along a path through horizontal or vertical neighboring cells, using each cell at most once within that word's path. Return every distinct found dictionary word exactly once, in any order. Paths may be reused between different words. Empty board or dictionary yields [].",
        "Đầu vào {board,words}. board là bảng chữ thường hình chữ nhật. Một từ được tìm thấy trên đường đi qua các ô kề ngang hoặc dọc, mỗi ô tối đa một lần trong đường đi của từ đó. Trả mỗi từ khác nhau tìm thấy đúng một lần, thứ tự tùy ý. Các từ khác nhau có thể dùng lại đường đi. Bảng hoặc từ điển rỗng cho [].",
      ),
      t(
        "0..6 rows and 0..6 columns; all rows equal length; cells are single lowercase ASCII letters. 0..100 words of length 1..8. No extra keys.",
        "Có 0..6 hàng và 0..6 cột; mọi hàng cùng độ dài; mỗi ô là một chữ ASCII thường. Có 0..100 từ dài 1..8. Không có khóa khác.",
      ),
      [
        {
          input: {
            board: [
              ["a", "b"],
              ["c", "d"],
            ],
            words: ["ab", "ac", "aba", "bd", "ab"],
          },
          output: ["ab", "ac", "bd"],
        },
        { input: { board: [["a"]], words: ["aa", "a"] }, output: ["a"] },
        { input: { board: [], words: ["a"] }, output: [] },
      ],
      t(
        "A shared trie path lets one board search pursue many dictionary words.",
        "Đường đi trie chung cho phép một lượt tìm trên bảng xét nhiều từ.",
      ),
      t(
        "Build a trie with terminal words. DFS from each cell, following trie edges and marking cells on the current path; collect terminal words in a set. For B cells and longest word L, worst-case O(dictionary characters+B*4*3^(L-1)) path work, O(dictionary characters+B+L) space.",
        "Dựng trie lưu từ ở nút kết thúc. DFS từ mỗi ô theo cạnh trie, đánh dấu ô trong đường đi hiện tại; thu từ vào tập hợp. Với B ô và từ dài nhất L, số bước xấu nhất O(số chữ từ điển+B*4*3^(L-1)), bộ nhớ O(số chữ từ điển+B+L).",
      ),
    ),
    comparison: "word-search-set-v1" as const,
  },
  p(
    "kth-largest-element-in-a-stream",
    "Giá trị lớn thứ k trong luồng",
    t(
      "Input {k,initial,additions} starts a multiset with initial values. Append each additions value in order and return the kth largest value after that append, counting duplicate occurrences separately. Return null while fewer than k values exist. Return one result per addition; this is a JSON stream trace, not an object API.",
      "Đầu vào {k,initial,additions} bắt đầu đa tập bằng initial. Thêm lần lượt từng giá trị additions, trả giá trị lớn thứ k sau lần thêm đó, tính riêng các lần xuất hiện trùng. Trả null khi chưa đủ k giá trị. Trả một kết quả mỗi lần thêm; đây là vết luồng JSON, không phải API đối tượng.",
    ),
    t(
      "Integer k in [1,1000]; initial/additions each length 0..500, integers in [-1000000,1000000]. No extra keys.",
      "k nguyên trong [1,1000]; initial/additions mỗi mảng dài 0..500, số nguyên trong [-1000000,1000000]. Không có khóa khác.",
    ),
    [
      { input: { k: 2, initial: [4, 4], additions: [1, 5] }, output: [4, 4] },
      {
        input: { k: 3, initial: [], additions: [8, 2, 5] },
        output: [null, null, 2],
      },
      { input: { k: 1, initial: [], additions: [] }, output: [] },
    ],
    t(
      "Keep only the k greatest occurrences in a min-heap.",
      "Chỉ giữ k lần xuất hiện lớn nhất trong heap nhỏ nhất.",
    ),
    t(
      "Push each value into a min-heap and remove its minimum when size exceeds k. The root is kth largest when size=k. O((n+m)log(k+1)) time and O(k) space.",
      "Thêm từng giá trị vào heap nhỏ nhất, lấy giá trị nhỏ nhất ra khi kích thước vượt k. Gốc là lớn thứ k khi đủ k phần tử. Thời gian O((n+m)log(k+1)), bộ nhớ O(k).",
    ),
  ),
  p(
    "last-stone-weight",
    "Khối lượng viên đá cuối",
    t(
      "Input {stones}. Repeatedly take the two heaviest stones. Equal weights both disappear; otherwise replace them with one stone whose weight is their absolute difference. Return the last weight, or 0 if none remains. Every occurrence is a separate stone.",
      "Đầu vào {stones}. Liên tục lấy hai viên nặng nhất. Bằng nhau thì cả hai biến mất; nếu không, thay bằng một viên nặng bằng hiệu tuyệt đối. Trả khối lượng cuối, hoặc 0 nếu không còn. Mỗi lần xuất hiện là một viên riêng.",
    ),
    t(
      "0..500 integer weights in [1,1000000]; no extra keys.",
      "Có 0..500 khối lượng nguyên trong [1,1000000]; không có khóa khác.",
    ),
    [
      { input: { stones: [9, 8, 7, 6] }, output: 0 },
      { input: { stones: [11] }, output: 11 },
      { input: { stones: [] }, output: 0 },
    ],
    t(
      "The next collision always needs the two current maximum weights.",
      "Lần va chạm tiếp theo luôn cần hai khối lượng lớn nhất hiện tại.",
    ),
    t(
      "Use a max-heap, remove two roots and reinsert a positive difference. There are at most n-1 collisions: O(n log(n+1)) time and O(n) space.",
      "Dùng heap lớn nhất, lấy hai gốc rồi thêm lại hiệu dương. Có tối đa n-1 lần va chạm: thời gian O(n log(n+1)), bộ nhớ O(n).",
    ),
  ),
  {
    ...p(
      "k-closest-points-to-origin",
      "Chọn k điểm gần gốc nhất",
      t(
        "Input {points,k}, with each point [x,y]. Return any k distinct original point indices whose squared distances x*x+y*y are no greater than every unselected point's distance. Output order and boundary ties are arbitrary. Repeated coordinates at different indices are separate points. k=0 returns [].",
        "Đầu vào {points,k}, mỗi điểm là [x,y]. Trả k chỉ số điểm gốc khác nhau sao cho bình phương khoảng cách x*x+y*y của điểm được chọn không lớn hơn mọi điểm không chọn. Thứ tự đầu ra và cách chọn khi hòa ở biên tùy ý. Tọa độ trùng ở chỉ số khác nhau là điểm riêng. k=0 trả [].",
      ),
      t(
        "0..500 points; integer coordinates in [-10000,10000]; integer k in [0,points.length]; no extra keys.",
        "Có 0..500 điểm; tọa độ nguyên trong [-10000,10000]; k nguyên trong [0,points.length]; không có khóa khác.",
      ),
      [
        {
          input: {
            points: [
              [0, 8],
              [3, 0],
              [-2, 0],
            ],
            k: 2,
          },
          output: [1, 2],
        },
        {
          input: {
            points: [
              [1, 0],
              [-1, 0],
              [0, 1],
            ],
            k: 2,
          },
          output: [0, 2],
        },
        { input: { points: [], k: 0 }, output: [] },
      ],
      t(
        "Compare squared distances exactly; no square roots are needed.",
        "So bình phương khoảng cách chính xác; không cần căn bậc hai.",
      ),
      t(
        "Keep a max-heap of at most k candidate indices by squared distance. Replace the farthest when a nearer point arrives. O(n log(k+1)) time and O(k) space; any tied valid selection is accepted.",
        "Giữ heap lớn nhất có tối đa k chỉ số theo bình phương khoảng cách. Thay điểm xa nhất khi gặp điểm gần hơn. Thời gian O(n log(k+1)), bộ nhớ O(k); chấp nhận mọi lựa chọn hòa hợp lệ.",
      ),
    ),
    comparison: "closest-point-indices-v1" as const,
  },
  p(
    "kth-largest-element-in-an-array",
    "Giá trị lớn thứ k trong mảng",
    t(
      "Input {values,k}. Return the kth largest occurrence, counting duplicates separately. k=1 means the maximum; do not deduplicate.",
      "Đầu vào {values,k}. Trả lần xuất hiện lớn thứ k, tính riêng giá trị trùng. k=1 là lớn nhất; không bỏ trùng.",
    ),
    t(
      "1..1000 integers in [-1000000,1000000]; integer k in [1,values.length]; no extra keys.",
      "Có 1..1000 số nguyên trong [-1000000,1000000]; k nguyên trong [1,values.length]; không có khóa khác.",
    ),
    [
      { input: { values: [3, 3, 2], k: 2 }, output: 3 },
      { input: { values: [-4, -2, -8], k: 3 }, output: -8 },
      { input: { values: [7], k: 1 }, output: 7 },
    ],
    t(
      "A size-k min-heap discards values smaller than the current top k.",
      "Heap nhỏ nhất kích thước k bỏ những số không thuộc k số lớn nhất hiện tại.",
    ),
    t(
      "Push each occurrence, removing the minimum whenever heap size exceeds k. Return the root. O(n log(k+1)) time and O(k) space.",
      "Thêm từng lần xuất hiện, bỏ số nhỏ nhất khi heap vượt k phần tử. Trả gốc. Thời gian O(n log(k+1)), bộ nhớ O(k).",
    ),
  ),
  p(
    "task-scheduler",
    "Lịch tác vụ có thời gian chờ",
    t(
      "Input {tasks,cooldown}. Each uppercase task takes one integer time slot. Equal task labels must have at least cooldown entire slots between executions. You may reorder tasks and insert idle slots. Return the minimum total slots to finish every occurrence; an empty list needs 0 slots.",
      "Đầu vào {tasks,cooldown}. Mỗi tác vụ chữ hoa chiếm một ô thời gian nguyên. Hai lần cùng nhãn phải cách nhau ít nhất cooldown ô trọn vẹn. Có thể đổi thứ tự và chèn ô nghỉ. Trả số ô ít nhất để làm hết mọi lần xuất hiện; danh sách rỗng cần 0 ô.",
    ),
    t(
      "0..1000 single uppercase ASCII task labels; integer cooldown in [0,100]; no extra keys.",
      "Có 0..1000 nhãn tác vụ một chữ ASCII hoa; cooldown nguyên trong [0,100]; không có khóa khác.",
    ),
    [
      { input: { tasks: ["A", "A", "A", "B"], cooldown: 2 }, output: 7 },
      { input: { tasks: ["A", "B", "A"], cooldown: 0 }, output: 3 },
      { input: { tasks: [], cooldown: 8 }, output: 0 },
    ],
    t(
      "Execute the available label with the most remaining work, and track when a used label becomes available again.",
      "Làm nhãn sẵn sàng có nhiều lượt còn lại nhất, theo dõi lúc nhãn vừa dùng được phép chạy lại.",
    ),
    t(
      "Use a max-heap of ready counts and a release-time queue. After each slot, delay the used label until time+cooldown+1; jump to the next release when idle. O(n log 26) time and O(26) scheduling space.",
      "Dùng heap lớn nhất cho số lượt sẵn sàng và hàng đợi thời điểm mở lại. Sau mỗi ô, hoãn nhãn vừa dùng tới time+cooldown+1; nhảy tới lần mở tiếp khi rỗi. Thời gian O(n log 26), bộ nhớ lịch O(26).",
    ),
  ),
  p(
    "design-twitter",
    "Mô phỏng nguồn tin theo dõi",
    t(
      "Input {operations} starts with no posts or follows. {op:'post',user,tweet} publishes a globally unique tweet ID and returns null. {op:'follow',follower,followee} and {op:'unfollow',follower,followee} return null and are idempotent; self-follow changes nothing. {op:'getFeed',user} returns up to 10 newest tweet IDs from that user and currently followed users, newest first. Following includes historical posts; unfollow never removes your own posts. Operation order is posting time. Return one result per operation. This is an in-memory JSON model, not a social service or class API.",
      "Đầu vào {operations} bắt đầu chưa có bài hay theo dõi. {op:'post',user,tweet} đăng ID bài duy nhất toàn cục và trả null. {op:'follow',follower,followee} và {op:'unfollow',follower,followee} trả null, gọi lại không đổi trạng thái; tự theo dõi không làm gì. {op:'getFeed',user} trả tối đa 10 ID bài mới nhất của người đó và người đang theo dõi, mới nhất trước. Theo dõi bao gồm bài cũ; bỏ theo dõi không xóa bài của chính mình. Thứ tự lệnh là thời gian đăng. Trả một kết quả mỗi lệnh. Đây là mô hình JSON trong bộ nhớ, không phải dịch vụ xã hội hay API lớp.",
    ),
    t(
      "0..300 operations; integer user IDs in [0,100]; integer tweet IDs in [0,1000000], unique across all posts. Only stated keys.",
      "Có 0..300 lệnh; ID người nguyên trong [0,100]; ID bài nguyên trong [0,1000000], không trùng giữa mọi lần đăng. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "post", user: 1, tweet: 9 },
            { op: "getFeed", user: 1 },
          ],
        },
        output: [null, [9]],
      },
      {
        input: {
          operations: [
            { op: "post", user: 2, tweet: 7 },
            { op: "follow", follower: 1, followee: 2 },
            { op: "getFeed", user: 1 },
            { op: "unfollow", follower: 1, followee: 2 },
            { op: "getFeed", user: 1 },
          ],
        },
        output: [null, null, [7], null, []],
      },
      { input: { operations: [] }, output: [] },
    ],
    t(
      "Merge the newest ends of the eligible users' post lists rather than sorting all historical posts.",
      "Trộn các đầu mới nhất của danh sách bài thuộc người phù hợp, thay vì sắp mọi bài cũ.",
    ),
    t(
      "Keep append-only per-user posts and follow sets. Seed a max-heap with each eligible user's latest post; pop up to ten, pushing that user's previous post. Feed time O(u+10 log(u+1)) with heap construction, space O(posts+follows+u).",
      "Giữ bài mỗi người theo thứ tự thêm và tập theo dõi. Khởi tạo heap lớn nhất bằng bài cuối của từng người phù hợp; lấy tối đa mười bài, thêm bài trước của cùng người. Với dựng heap, thời gian nguồn tin O(u+10 log(u+1)), bộ nhớ O(bài+theo dõi+u).",
    ),
  ),
  p(
    "minimize-deviation-in-array",
    "Giảm chênh lệch lớn nhất và nhỏ nhất",
    t(
      "Input {values} contains positive integers. Any number of times, halve an even chosen value or double an odd chosen value. Return the smallest achievable difference between the largest and smallest values. Operations act independently on occurrences.",
      "Đầu vào {values} chứa số nguyên dương. Được làm tùy lần: chia đôi giá trị chẵn hoặc nhân đôi giá trị lẻ được chọn. Trả hiệu nhỏ nhất có thể giữa giá trị lớn nhất và nhỏ nhất. Mỗi lần xuất hiện được thao tác riêng.",
    ),
    t(
      "1..500 integers in [1,1000000]; no extra keys. Reachable values remain <=2000000.",
      "Có 1..500 số nguyên trong [1,1000000]; không có khóa khác. Giá trị đạt được không vượt 2000000.",
    ),
    [
      { input: { values: [3, 5] }, output: 1 },
      { input: { values: [2, 2] }, output: 0 },
      { input: { values: [1, 4] }, output: 0 },
    ],
    t(
      "First make every number even; thereafter shrink the current maximum while it is even.",
      "Trước hết làm mọi số thành chẵn; sau đó giảm số lớn nhất khi nó còn chẵn.",
    ),
    t(
      "Double odd inputs, track the minimum and keep a max-heap. Update the best range, halve an even maximum and reinsert it; stop at an odd maximum. O(n log M log n) time and O(n) space.",
      "Nhân đôi đầu vào lẻ, giữ số nhỏ nhất và heap lớn nhất. Cập nhật khoảng tốt nhất, chia đôi số lớn nhất chẵn rồi thêm lại; dừng khi số lớn nhất lẻ. Thời gian O(n log M log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-subsequence-score",
    "Điểm lớn nhất của đúng k chỉ số",
    t(
      "Input {first,second,k} contains equally sized arrays. Select exactly k distinct indices. The score is the sum of first at those indices multiplied by the minimum second at those same indices. Return the maximum exact integer score. Relative index order defines a subsequence but does not change this score.",
      "Đầu vào {first,second,k} chứa hai mảng cùng độ dài. Chọn đúng k chỉ số khác nhau. Điểm bằng tổng first ở các chỉ số chọn nhân giá trị second nhỏ nhất ở chính các chỉ số đó. Trả điểm nguyên chính xác lớn nhất. Thứ tự chỉ số tạo dãy con nhưng không đổi điểm này.",
    ),
    t(
      "Equal length 1..500; integer entries in [0,10000]; integer k in [1,length]. No extra keys. Scores <=50000000000.",
      "Cùng độ dài 1..500; phần tử nguyên trong [0,10000]; k nguyên trong [1,độ dài]. Không có khóa khác. Điểm <=50000000000.",
    ),
    [
      { input: { first: [10, 9, 1], second: [1, 2, 100], k: 2 }, output: 20 },
      { input: { first: [0, 0], second: [8, 3], k: 1 }, output: 0 },
      { input: { first: [4], second: [7], k: 1 }, output: 28 },
    ],
    t(
      "Process candidate minimum second values from largest to smallest and keep the k largest eligible first values.",
      "Xét giá trị second nhỏ nhất ứng viên từ lớn xuống nhỏ, giữ k giá trị first phù hợp lớn nhất.",
    ),
    t(
      "Sort index pairs by decreasing second; maintain a size-k min-heap and sum of first values. Whenever k are present, test sum*current second. O(n log n+n log k) time and O(n) space.",
      "Sắp cặp chỉ số theo second giảm dần; giữ heap nhỏ nhất kích thước k cùng tổng first. Mỗi khi đủ k số, xét tổng nhân second hiện tại. Thời gian O(n log n+n log k), bộ nhớ O(n).",
    ),
  ),
  p(
    "single-threaded-cpu",
    "Thứ tự tác vụ trên một CPU",
    t(
      "Input {tasks}, each {enqueue,duration}, assigns original zero-based task IDs. A single CPU starts at time 0 and never interrupts a running task. Whenever free, choose an available task with shortest duration, breaking ties by smaller ID. If none is available, wait for the next arrival. Return execution IDs in order; tasks arriving exactly at a completion time are available.",
      "Đầu vào {tasks}, mỗi tác vụ là {enqueue,duration}, có ID là chỉ số gốc từ 0. Một CPU bắt đầu ở thời điểm 0, không ngắt tác vụ đang chạy. Mỗi khi rảnh, chọn tác vụ đã tới có duration ngắn nhất; hòa thì ID nhỏ hơn. Nếu chưa có, chờ lần đến tiếp theo. Trả ID theo thứ tự chạy; tác vụ tới đúng lúc hoàn thành đã sẵn sàng.",
    ),
    t(
      "0..1000 tasks; integer enqueue in [0,1000000], duration in [1,1000000]. Only stated keys.",
      "Có 0..1000 tác vụ; enqueue nguyên trong [0,1000000], duration nguyên trong [1,1000000]. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          tasks: [
            { enqueue: 0, duration: 5 },
            { enqueue: 4, duration: 1 },
            { enqueue: 0, duration: 2 },
          ],
        },
        output: [2, 0, 1],
      },
      {
        input: {
          tasks: [
            { enqueue: 3, duration: 2 },
            { enqueue: 3, duration: 2 },
          ],
        },
        output: [0, 1],
      },
      { input: { tasks: [] }, output: [] },
    ],
    t(
      "Use arrival order for admission and a separate duration/ID priority queue for available work.",
      "Dùng thứ tự đến để nhận việc, hàng đợi ưu tiên duration/ID riêng cho việc sẵn sàng.",
    ),
    t(
      "Sort arrivals, push all tasks with enqueue<=time, and pop the minimum (duration,ID). Jump time to the next enqueue when the heap is empty. O(n log n) time and O(n) space.",
      "Sắp lần đến, thêm mọi tác vụ có enqueue<=time rồi lấy (duration,ID) nhỏ nhất. Nhảy tới enqueue tiếp theo khi heap rỗng. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "seat-reservation-manager",
    "Đặt ghế trống có số nhỏ nhất",
    t(
      "Input {seats,operations} starts with seats numbered 1..seats, all free. {op:'reserve'} reserves and returns the smallest free seat. {op:'unreserve',seat} frees that currently reserved seat and returns null. Traces are valid: reserve always has a free seat, and unreserve always names a reserved seat. Return one result per operation. This is a JSON trace, not a class instance.",
      "Đầu vào {seats,operations} bắt đầu với ghế 1..seats đều trống. {op:'reserve'} đặt và trả ghế trống số nhỏ nhất. {op:'unreserve',seat} trả ghế đang được đặt về trạng thái trống và trả null. Vết lệnh hợp lệ: reserve luôn còn ghế, unreserve luôn chỉ ghế đang được đặt. Trả một kết quả mỗi lệnh. Đây là vết JSON, không phải đối tượng lớp.",
    ),
    t(
      "Integer seats in [1,1000]; 0..1000 valid operations; integer seat in [1,seats]. No extra keys.",
      "seats nguyên trong [1,1000]; có 0..1000 lệnh hợp lệ; seat nguyên trong [1,seats]. Không có khóa khác.",
    ),
    [
      {
        input: {
          seats: 3,
          operations: [
            { op: "reserve" },
            { op: "reserve" },
            { op: "unreserve", seat: 2 },
            { op: "unreserve", seat: 1 },
            { op: "reserve" },
          ],
        },
        output: [1, 2, null, null, 1],
      },
      {
        input: {
          seats: 1,
          operations: [{ op: "reserve" }, { op: "unreserve", seat: 1 }],
        },
        output: [1, null],
      },
      { input: { seats: 4, operations: [] }, output: [] },
    ],
    t(
      "Never-used seats are already ordered; a heap only needs seats returned after use.",
      "Ghế chưa dùng đã có thứ tự; heap chỉ cần giữ ghế trả lại sau khi dùng.",
    ),
    t(
      "Maintain the next never-reserved number and a min-heap of returned seats. Reserve the heap root when present, otherwise take and advance the counter. O(log n) per returned-seat operation, O(n) space.",
      "Giữ số ghế chưa từng đặt kế tiếp và heap nhỏ nhất các ghế trả lại. Khi đặt, lấy gốc nếu có, nếu không lấy và tăng bộ đếm. Mỗi lệnh với ghế trả lại O(log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "process-tasks-using-servers",
    "Gán tác vụ cho máy chủ ưu tiên",
    t(
      "Input {weights,tasks}. Server IDs are zero-based indices; lower weight wins, then lower ID. Task i arrives at integer time i and takes tasks[i] units. Pending tasks are assigned in arrival order. Assign the next task immediately when at least one server is free, or wait until the earliest completion; all servers completing at that time become available before selection. Return one server ID per task.",
      "Đầu vào {weights,tasks}. ID máy chủ là chỉ số từ 0; ưu tiên weight nhỏ hơn, rồi ID nhỏ hơn. Tác vụ i tới tại thời điểm nguyên i, chạy tasks[i] đơn vị. Gán việc đang chờ theo thứ tự đến. Gán ngay khi có máy rảnh, nếu không thì chờ lần hoàn thành sớm nhất; mọi máy hoàn thành lúc đó đều sẵn sàng trước khi chọn. Trả một ID máy chủ mỗi tác vụ.",
    ),
    t(
      "1..1000 integer weights and 0..1000 integer durations, all in [1,1000000]. Only stated keys.",
      "Có 1..1000 weight nguyên và 0..1000 thời lượng nguyên, đều trong [1,1000000]. Chỉ có khóa đã nêu.",
    ),
    [
      { input: { weights: [5, 1], tasks: [2, 1, 1] }, output: [1, 0, 1] },
      { input: { weights: [2, 2], tasks: [1, 1, 1] }, output: [0, 0, 0] },
      { input: { weights: [3], tasks: [] }, output: [] },
    ],
    t(
      "Separate idle-server priority from busy-server completion time.",
      "Tách ưu tiên máy rảnh khỏi thời điểm hoàn thành của máy bận.",
    ),
    t(
      "Use an idle min-heap ordered by (weight,ID) and a busy min-heap by finish time. Release every server finishing by the assignment time before selecting an idle root. O((servers+tasks)log(servers+1)) time and O(servers) space.",
      "Dùng heap nhỏ nhất cho máy rảnh theo (weight,ID), heap bận theo thời điểm xong. Giải phóng mọi máy xong trước hoặc đúng thời điểm gán rồi chọn gốc heap rảnh. Thời gian O((số máy+số việc)log(số máy+1)), bộ nhớ O(số máy).",
    ),
  ),
  p(
    "find-the-kth-largest-integer-in-the-array",
    "Số nguyên dạng chuỗi lớn thứ k",
    t(
      "Input {numbers,k} contains canonical nonnegative decimal integer strings, with no leading zeros except '0'. Return the kth largest occurrence as a string, counting duplicates separately. Values may exceed machine integer precision; compare exactly.",
      "Đầu vào {numbers,k} chứa chuỗi số nguyên thập phân không âm chuẩn, không có số 0 đầu trừ '0'. Trả lần xuất hiện lớn thứ k dưới dạng chuỗi, tính riêng số trùng. Giá trị có thể vượt độ chính xác số nguyên máy; cần so chính xác.",
    ),
    t(
      "1..500 strings, each 1..80 ASCII digits; integer k in [1,numbers.length]; no extra keys.",
      "Có 1..500 chuỗi, mỗi chuỗi 1..80 chữ số ASCII; k nguyên trong [1,numbers.length]; không có khóa khác.",
    ),
    [
      { input: { numbers: ["9", "10", "100"], k: 2 }, output: "10" },
      { input: { numbers: ["12", "12", "1"], k: 2 }, output: "12" },
      { input: { numbers: ["0"], k: 1 }, output: "0" },
    ],
    t(
      "For canonical nonnegative integers, more digits means a greater number; equal lengths compare lexicographically.",
      "Với số nguyên không âm chuẩn, nhiều chữ số hơn nghĩa là lớn hơn; cùng độ dài thì so từ điển.",
    ),
    t(
      "Keep a size-k min-heap ordered by digit length then lexicographic order. Return its root without numeric conversion. O(n*L*log(k+1)) time and O(k) heap references.",
      "Giữ heap nhỏ nhất kích thước k, so độ dài rồi thứ tự từ điển. Trả gốc mà không đổi sang số máy. Thời gian O(n*L*log(k+1)), cần O(k) tham chiếu trong heap.",
    ),
  ),
  {
    ...p(
      "reorganize-string",
      "Sắp chữ để hai chữ kề khác nhau",
      t(
        "Input {text}. Return any permutation of exactly its character occurrences with no equal adjacent characters. Return '' if impossible; empty input validly returns ''. Any valid arrangement is accepted.",
        "Đầu vào {text}. Trả một hoán vị dùng đúng các lần xuất hiện của chữ sao cho hai chữ kề nhau khác nhau. Trả '' nếu không thể; đầu vào rỗng cũng trả '' hợp lệ. Chấp nhận mọi cách xếp hợp lệ.",
      ),
      t(
        "text has 0..200 lowercase ASCII letters; no extra keys.",
        "text có 0..200 chữ ASCII thường; không có khóa khác.",
      ),
      [
        { input: { text: "aaabbc" }, output: "ababac" },
        { input: { text: "aaaab" }, output: "" },
        { input: { text: "" }, output: "" },
      ],
      t(
        "Keep the previously used letter out of the heap until a different letter is selected.",
        "Tạm giữ chữ vừa dùng ngoài heap đến khi chọn một chữ khác.",
      ),
      t(
        "Repeatedly choose the greatest remaining count from a max-heap while withholding the prior letter. Reinsert the prior remainder after choosing. A leftover withheld count with no candidate means impossible. O(n log 26) time and O(26) auxiliary space.",
        "Liên tục chọn số lượt còn lại lớn nhất từ heap lớn nhất, giữ riêng chữ trước. Thêm lại phần còn của chữ trước sau khi chọn. Nếu còn chữ bị giữ nhưng không còn ứng viên thì không thể. Thời gian O(n log 26), bộ nhớ phụ O(26).",
      ),
    ),
    comparison: "reorganized-string-v1" as const,
  },
  {
    ...p(
      "longest-happy-string",
      "Chuỗi dài nhất không có ba chữ liền nhau",
      t(
        "Input {a,b,c} gives available counts of the letters a, b and c. Return any longest string using at most those counts and containing no three equal adjacent letters. You may leave letters unused; all-zero input returns ''. Any valid maximum-length result is accepted.",
        "Đầu vào {a,b,c} cho số chữ a, b và c sẵn có. Trả chuỗi dài nhất dùng không quá số lượng đó, không có ba chữ giống nhau liền nhau. Có thể để thừa chữ; tất cả bằng 0 thì trả ''. Chấp nhận mọi kết quả hợp lệ có độ dài lớn nhất.",
      ),
      t(
        "a,b,c are integers in [0,100] with a+b+c<=100; no extra keys.",
        "a,b,c là số nguyên trong [0,100], a+b+c<=100; không có khóa khác.",
      ),
      [
        { input: { a: 4, b: 1, c: 0 }, output: "aabaa" },
        { input: { a: 0, b: 0, c: 5 }, output: "cc" },
        { input: { a: 0, b: 0, c: 0 }, output: "" },
      ],
      t(
        "Use the most frequent remaining letter unless it would complete a forbidden triple.",
        "Dùng chữ còn nhiều nhất trừ khi nó tạo bộ ba bị cấm.",
      ),
      t(
        "Maintain a max-heap of three counts. If its root would make a triple, use the next candidate or stop if none exists. Reinsert positive remainders. O(output length) time and O(1) auxiliary space.",
        "Giữ heap lớn nhất của ba số lượng. Nếu gốc tạo bộ ba, dùng ứng viên kế hoặc dừng nếu không còn. Thêm lại phần dư dương. Thời gian O(độ dài đầu ra), bộ nhớ phụ O(1).",
      ),
    ),
    comparison: "longest-happy-string-v1" as const,
  },
  p(
    "car-pooling",
    "Kiểm tra sức chứa trên các chặng xe",
    t(
      "Input {trips,capacity}, each trip {passengers,start,end}, carries its passengers from start inclusive to end exclusive along increasing positions. Drop-offs happen before pickups at the same position. Return whether one vehicle can complete all trips without ever exceeding capacity. Trips may overlap and occur in arbitrary input order.",
      "Đầu vào {trips,capacity}, mỗi chuyến {passengers,start,end}, chở khách từ start có tính tới end không tính theo chiều vị trí tăng. Khách xuống trước khi đón khách tại cùng vị trí. Trả về liệu một xe có hoàn thành mọi chuyến mà không lúc nào vượt capacity hay không. Chuyến có thể chồng nhau, thứ tự đầu vào tùy ý.",
    ),
    t(
      "0..1000 trips; integer passengers in [1,1000000]; integer 0<=start<end<=1000000; integer capacity in [0,1000000000]. No extra keys.",
      "Có 0..1000 chuyến; passengers nguyên trong [1,1000000]; start,end nguyên, 0<=start<end<=1000000; capacity nguyên trong [0,1000000000]. Không có khóa khác.",
    ),
    [
      {
        input: {
          trips: [
            { passengers: 2, start: 0, end: 2 },
            { passengers: 2, start: 2, end: 5 },
          ],
          capacity: 2,
        },
        output: true,
      },
      {
        input: {
          trips: [
            { passengers: 3, start: 0, end: 5 },
            { passengers: 2, start: 1, end: 3 },
          ],
          capacity: 4,
        },
        output: false,
      },
      { input: { trips: [], capacity: 0 }, output: true },
    ],
    t(
      "Aggregate all passenger changes at each position before checking the next segment's load.",
      "Gộp mọi thay đổi số khách tại mỗi vị trí trước khi kiểm tra số khách trên đoạn kế.",
    ),
    t(
      "Add positive pickup and negative drop-off deltas, sort positions, and sweep cumulative load. O(n log n) time and O(n) space.",
      "Cộng độ tăng khi đón, độ giảm khi trả khách, sắp vị trí rồi duyệt tổng tích lũy. Thời gian O(n log n), bộ nhớ O(n).",
    ),
  ),
  p(
    "find-median-from-data-stream",
    "Trung vị chính xác của luồng số",
    t(
      "Input {operations} starts empty. {op:'add',value} inserts an occurrence and returns null. {op:'median'} returns null if empty, otherwise {numerator,denominator} representing the exact median in lowest terms with denominator 1 or 2. For even size, median is the arithmetic mean of the two middle sorted occurrences; duplicates count separately. Return one result per operation. This JSON trace is not a class API.",
      "Đầu vào {operations} bắt đầu rỗng. {op:'add',value} thêm một lần xuất hiện và trả null. {op:'median'} trả null nếu rỗng, nếu không trả {numerator,denominator} là trung vị chính xác tối giản, denominator bằng 1 hoặc 2. Với số phần tử chẵn, trung vị là trung bình cộng hai phần tử giữa sau khi sắp; tính riêng số trùng. Trả một kết quả mỗi lệnh. Vết JSON không phải API lớp.",
    ),
    t(
      "0..1000 operations; integer add values in [-1000000,1000000]; no extra keys. Numerator has absolute value <=2000000.",
      "Có 0..1000 lệnh; value thêm là số nguyên trong [-1000000,1000000]; không có khóa khác. Trị tuyệt đối numerator <=2000000.",
    ),
    [
      {
        input: {
          operations: [
            { op: "add", value: 1 },
            { op: "add", value: 4 },
            { op: "median" },
          ],
        },
        output: [null, null, { numerator: 5, denominator: 2 }],
      },
      { input: { operations: [{ op: "median" }] }, output: [null] },
      {
        input: {
          operations: [
            { op: "add", value: -3 },
            { op: "add", value: -1 },
            { op: "median" },
          ],
        },
        output: [null, null, { numerator: -2, denominator: 1 }],
      },
    ],
    t(
      "Keep the lower half in a max-heap and the upper half in a min-heap.",
      "Giữ nửa nhỏ trong heap lớn nhất, nửa lớn trong heap nhỏ nhất.",
    ),
    t(
      "Balance heaps so the lower has the same size or one extra. Read one root for odd size or sum both roots for even size, reducing an even numerator by 2. Add O(log n), median O(1), space O(n).",
      "Cân bằng để nửa nhỏ bằng kích thước hoặc hơn một phần tử. Đọc một gốc khi lẻ, cộng hai gốc khi chẵn, chia cả tử và mẫu cho 2 nếu tử chẵn. Thêm O(log n), trung vị O(1), bộ nhớ O(n).",
    ),
  ),
  p(
    "maximum-performance-of-a-team",
    "Hiệu suất đội tối đa với tối đa k người",
    t(
      "Input {speeds,efficiencies,k} pairs one speed and efficiency per engineer. Choose a nonempty team of at most k engineers. Performance is total speed multiplied by the minimum team efficiency. Maximize the exact performance first, then return that maximum modulo 1000000007. Choosing fewer than k is allowed.",
      "Đầu vào {speeds,efficiencies,k} ghép tốc độ và hiệu suất cho mỗi kỹ sư. Chọn đội không rỗng có tối đa k người. Điểm đội bằng tổng tốc độ nhân hiệu suất nhỏ nhất trong đội. Tối đa hóa điểm chính xác trước, rồi trả phần dư của điểm lớn nhất khi chia 1000000007. Được chọn ít hơn k người.",
    ),
    t(
      "Equal array length 1..500; integer speeds/efficiencies in [1,10000]; integer k in [1,length]. No extra keys. Exact pre-modulo score <=50000000000.",
      "Hai mảng cùng độ dài 1..500; speeds/efficiencies nguyên trong [1,10000]; k nguyên trong [1,độ dài]. Không có khóa khác. Điểm chính xác trước chia dư <=50000000000.",
    ),
    [
      {
        input: { speeds: [10, 9, 1], efficiencies: [1, 2, 100], k: 2 },
        output: 100,
      },
      { input: { speeds: [2, 5], efficiencies: [9, 2], k: 1 }, output: 18 },
      {
        input: { speeds: [10000], efficiencies: [10000], k: 1 },
        output: 100000000,
      },
    ],
    t(
      "Sweep efficiency downward; for each candidate minimum, retain at most k largest eligible speeds.",
      "Duyệt hiệu suất giảm dần; với mỗi mức nhỏ nhất ứng viên, giữ tối đa k tốc độ phù hợp lớn nhất.",
    ),
    t(
      "Sort by decreasing efficiency, maintain a size-k min-heap of speeds and its sum, and test sum*current efficiency after every engineer. Apply modulo only after finding the exact maximum. O(n log n+n log k) time and O(n) space.",
      "Sắp theo hiệu suất giảm dần, giữ heap nhỏ nhất tối đa k tốc độ cùng tổng, xét tổng nhân hiệu suất hiện tại sau mỗi người. Chỉ chia dư sau khi tìm cực đại chính xác. Thời gian O(n log n+n log k), bộ nhớ O(n).",
    ),
  ),
  p(
    "ipo",
    "Chọn dự án để vốn cuối lớn nhất",
    t(
      "Input {capital,profits,requirements,k}. Project i can be chosen once when current capital>=requirements[i]. Completing it instantly adds profits[i] to capital; the requirement is eligibility, not a deducted cost. Choose at most k projects to maximize final capital and return that exact integer. You may stop when none is affordable or useful.",
      "Đầu vào {capital,profits,requirements,k}. Dự án i được chọn một lần khi vốn hiện tại>=requirements[i]. Hoàn thành ngay cộng profits[i] vào vốn; requirement là điều kiện, không phải chi phí bị trừ. Chọn tối đa k dự án để vốn cuối lớn nhất, trả số nguyên chính xác đó. Có thể dừng khi không có dự án phù hợp hoặc có ích.",
    ),
    t(
      "Equal profit/requirement lengths 0..1000; integer profits in [0,1000000], requirements and initial capital in [0,1000000000]; integer k in [0,1000]. No extra keys. Final capital <=2000000000.",
      "Hai mảng lợi nhuận/điều kiện cùng độ dài 0..1000; profits nguyên trong [0,1000000], requirements và vốn đầu trong [0,1000000000]; k nguyên trong [0,1000]. Không có khóa khác. Vốn cuối <=2000000000.",
    ),
    [
      {
        input: {
          capital: 0,
          profits: [1, 5, 10],
          requirements: [0, 0, 5],
          k: 2,
        },
        output: 15,
      },
      {
        input: { capital: 3, profits: [8], requirements: [4], k: 1 },
        output: 3,
      },
      { input: { capital: 7, profits: [], requirements: [], k: 0 }, output: 7 },
    ],
    t(
      "Unlock projects by required capital, then choose the greatest available profit.",
      "Mở dự án theo vốn yêu cầu, rồi chọn lợi nhuận lớn nhất đang có.",
    ),
    t(
      "Sort projects by requirement and push newly affordable profits into a max-heap. Repeatedly select its maximum up to k times, stopping when empty. O(n log n+k log(n+1)) time and O(n) space.",
      "Sắp dự án theo điều kiện, thêm lợi nhuận vừa đủ điều kiện vào heap lớn nhất. Liên tục chọn gốc tối đa k lần, dừng khi rỗng. Thời gian O(n log n+k log(n+1)), bộ nhớ O(n).",
    ),
  ),
];
