import { algorithmProblem as p, text as t } from "./schema";

// JSON serializations of linked structures; no claim of third-party object-API parity.
const linear = (en: string, vi: string) =>
  t(
    en +
      " Here values serializes a singly linked list: node i has value values[i] and next=i+1, the last next is null; the head is node 0 or null when empty. Node IDs are original zero-based indices, distinct even when values repeat.",
    vi +
      " Ở đây values biểu diễn danh sách liên kết đơn: nút i có giá trị values[i] và next=i+1, next cuối là null; đầu danh sách là nút 0 hoặc null khi rỗng. ID nút là chỉ số gốc từ 0, vẫn khác nhau khi giá trị trùng.",
  );
const bounds = t(
  "0..1000 integer values in [-1000000,1000000]. Input objects have only the stated keys.",
  "Có 0..1000 giá trị nguyên trong [-1000000,1000000]. Đối tượng đầu vào chỉ có các khóa đã nêu.",
);
export const linkedList = [
  p(
    "reverse-linked-list",
    "Đảo chiều danh sách liên kết",
    linear(
      "Input {values}. Reverse every next link and return the original node IDs in the new head-to-tail order.",
      "Đầu vào {values}. Đảo mọi liên kết next và trả ID nút gốc theo thứ tự từ đầu mới đến cuối.",
    ),
    bounds,
    [
      { input: { values: [5, 5, 2] }, output: [2, 1, 0] },
      { input: { values: [] }, output: [] },
      { input: { values: [9] }, output: [0] },
    ],
    t(
      "Save the next node before redirecting its link.",
      "Lưu nút tiếp theo trước khi đổi liên kết.",
    ),
    t(
      "Walk the list with previous, current and saved-next pointers, redirecting current.next toward previous. Serialize IDs from the new head. O(n) time, O(1) auxiliary pointer space excluding input/output.",
      "Duyệt bằng con trỏ trước, hiện tại và nút kế đã lưu, đổi current.next về nút trước. Xuất ID từ đầu mới. Thời gian O(n), bộ nhớ con trỏ phụ O(1), chưa tính đầu vào/đầu ra.",
    ),
  ),
  p(
    "merge-two-sorted-lists",
    "Trộn hai danh sách đã sắp xếp",
    t(
      "Input {a,b} serializes two disjoint acyclic singly linked lists as head-to-tail value arrays; consecutive entries are connected by next links. Each list is nondecreasing. Merge their nodes into one nondecreasing list and return its head-to-tail values, retaining every occurrence. Equal-valued node order is not distinguished by this JSON output.",
      "Đầu vào {a,b} biểu diễn hai danh sách liên kết đơn không chung nút, không chu trình, bằng mảng giá trị từ đầu đến cuối; các phần tử liên tiếp nối qua next. Mỗi danh sách không giảm. Trộn các nút thành một danh sách không giảm và trả giá trị từ đầu đến cuối, giữ đủ số lần xuất hiện. Đầu ra JSON này không phân biệt thứ tự nút có giá trị bằng nhau.",
    ),
    t(
      "Each array has 0..1000 integers in [-1000000,1000000]; combined length <=1000. Both are nondecreasing. No extra keys.",
      "Mỗi mảng có 0..1000 số nguyên trong [-1000000,1000000]; tổng độ dài <=1000. Cả hai không giảm. Không có khóa khác.",
    ),
    [
      { input: { a: [1, 4, 4], b: [2, 4] }, output: [1, 2, 4, 4, 4] },
      { input: { a: [], b: [-1, 3] }, output: [-1, 3] },
      { input: { a: [], b: [] }, output: [] },
    ],
    t(
      "The next output node is at one of the two current heads.",
      "Nút tiếp theo của đầu ra nằm ở một trong hai đầu hiện tại.",
    ),
    t(
      "Use a dummy head and append the smaller current node, then attach the remaining suffix. O(n+m) time and O(1) auxiliary pointer space.",
      "Dùng nút đầu giả, nối nút hiện tại nhỏ hơn rồi nối phần còn lại. Thời gian O(n+m), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "palindrome-linked-list",
    "Danh sách liên kết đối xứng",
    linear(
      "Input {values}. Return whether the list's head-to-tail value sequence equals its reversal. Empty and one-node lists are palindromes. Node identity does not affect value equality.",
      "Đầu vào {values}. Trả về liệu dãy giá trị từ đầu đến cuối có bằng dãy đảo ngược hay không. Danh sách rỗng hoặc một nút là đối xứng. ID nút không ảnh hưởng so sánh giá trị.",
    ),
    bounds,
    [
      { input: { values: [2, -1, 2] }, output: true },
      { input: { values: [2, 2, 3] }, output: false },
      { input: { values: [] }, output: true },
    ],
    t(
      "Find the midpoint and compare one half with the reversed other half.",
      "Tìm điểm giữa rồi so một nửa với nửa kia đã đảo.",
    ),
    t(
      "Use slow/fast pointers, reverse the second half of a private reconstructed list, and compare paired values. O(n) time and O(1) auxiliary pointer space.",
      "Dùng con trỏ chậm/nhanh, đảo nửa sau của danh sách dựng riêng rồi so các cặp giá trị. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "remove-linked-list-elements",
    "Bỏ nút có giá trị cần xóa",
    linear(
      "Input {values,target}. Unlink every node whose value equals target. Return IDs of retained nodes in their original relative order.",
      "Đầu vào {values,target}. Bỏ liên kết tới mọi nút có giá trị bằng target. Trả ID các nút còn lại theo thứ tự tương đối ban đầu.",
    ),
    t(
      "0..1000 integer values and integer target in [-1000000,1000000]. No extra keys.",
      "Có 0..1000 giá trị nguyên và target nguyên trong [-1000000,1000000]. Không có khóa khác.",
    ),
    [
      { input: { values: [4, 1, 4, 2], target: 4 }, output: [1, 3] },
      { input: { values: [8, 8], target: 8 }, output: [] },
      { input: { values: [], target: 0 }, output: [] },
    ],
    t(
      "A dummy head lets the first node be removed in the same way as later nodes.",
      "Nút đầu giả giúp xóa nút đầu giống các nút khác.",
    ),
    t(
      "Keep a predecessor pointer. Skip matching successors without advancing it; otherwise advance. O(n) time and O(1) auxiliary pointer space.",
      "Giữ con trỏ nút trước. Bỏ qua nút kế khớp mà chưa dịch con trỏ; nếu không khớp thì đi tiếp. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "remove-duplicates-from-sorted-list",
    "Giữ một lần mỗi giá trị đã sắp xếp",
    linear(
      "Input {values} is nondecreasing. Unlink repeated adjacent nodes so each value occurs once. Return retained head-to-tail values. Equal-valued retained node identity is intentionally absent from the output.",
      "Đầu vào {values} không giảm. Bỏ các nút trùng liền kề để mỗi giá trị chỉ còn một lần. Trả giá trị từ đầu đến cuối. Đầu ra không phân biệt ID của nút được giữ trong nhóm bằng nhau.",
    ),
    t(
      "0..1000 nondecreasing integers in [-1000000,1000000]; no extra keys.",
      "Có 0..1000 số nguyên không giảm trong [-1000000,1000000]; không có khóa khác.",
    ),
    [
      { input: { values: [-2, -2, 0, 0, 3] }, output: [-2, 0, 3] },
      { input: { values: [7, 7, 7] }, output: [7] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "In a sorted list, every duplicate belongs to the current equal-value run.",
      "Trong danh sách đã sắp xếp, mọi bản trùng thuộc dãy giá trị bằng nhau hiện tại.",
    ),
    t(
      "Compare a node with its successor and bypass equal successors until their values differ. O(n) time and O(1) auxiliary pointer space.",
      "So nút với nút kế và bỏ qua các nút kế bằng nhau đến khi khác giá trị. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "middle-of-the-linked-list",
    "Nút giữa danh sách liên kết",
    linear(
      "Input {values}. Return the middle node's original ID, or null for an empty list. With two middle nodes, choose the second one from the head.",
      "Đầu vào {values}. Trả ID gốc của nút giữa, hoặc null nếu rỗng. Khi có hai nút giữa, chọn nút thứ hai tính từ đầu.",
    ),
    bounds,
    [
      { input: { values: [6, 7, 6, 9] }, output: 2 },
      { input: { values: [8] }, output: 0 },
      { input: { values: [] }, output: null },
    ],
    t(
      "Advance one pointer by one link and another by two links.",
      "Cho một con trỏ đi một liên kết, con trỏ kia đi hai.",
    ),
    t(
      "Move slow once and fast twice while fast and fast.next exist. Slow stops at the second middle. O(n) time and O(1) pointer space.",
      "Dịch chậm một bước, nhanh hai bước khi nhanh và nhanh.next còn tồn tại. Con trỏ chậm dừng ở nút giữa thứ hai. Thời gian O(n), bộ nhớ con trỏ O(1).",
    ),
  ),
  p(
    "intersection-of-two-linked-lists",
    "Tìm nút chung của hai danh sách",
    t(
      "Input {values,next,headA,headB}. Node i has value values[i] and next pointer next[i], an index or null. Each head is an index or null. Both head paths are acyclic and together reach every node. Return the ID of the first shared node, or null. Intersection means the same node ID, never merely equal values. Shared nodes have one shared next link, so the remainder is a shared tail.",
      "Đầu vào {values,next,headA,headB}. Nút i có giá trị values[i], con trỏ next[i] là chỉ số hoặc null. Mỗi đầu là chỉ số hoặc null. Hai đường đi từ đầu không có chu trình và cùng đi qua mọi nút. Trả ID nút chung đầu tiên, hoặc null. Chung nút nghĩa là cùng ID, không chỉ bằng giá trị. Nút chung có một next dùng chung nên phần còn lại là đuôi chung.",
    ),
    t(
      "0..1000 values in [-1000000,1000000]; next has the same length. Non-null IDs are integers in [0,values.length-1]. All nodes must be reachable from at least one head; no cycles or extra keys.",
      "Có 0..1000 giá trị trong [-1000000,1000000]; next cùng độ dài. ID khác null là số nguyên trong [0,values.length-1]. Mọi nút phải tới được từ ít nhất một đầu; không chu trình hay khóa khác.",
    ),
    [
      {
        input: { values: [7, 7, 2], next: [2, 2, null], headA: 0, headB: 1 },
        output: 2,
      },
      {
        input: { values: [5, 5], next: [null, null], headA: 0, headB: 1 },
        output: null,
      },
      {
        input: { values: [], next: [], headA: null, headB: null },
        output: null,
      },
    ],
    t(
      "Switch each pointer to the other head after it reaches null.",
      "Chuyển mỗi con trỏ sang đầu kia khi nó tới null.",
    ),
    t(
      "Walk A then B with one pointer and B then A with the other. They traverse equal total lengths and meet at the common node or null. Compare node identity. O(n+m) path time and O(1) auxiliary pointer space.",
      "Một con trỏ đi A rồi B, con trỏ kia đi B rồi A. Tổng quãng đường bằng nhau, chúng gặp tại nút chung hoặc null. So ID nút. Thời gian theo đường đi O(n+m), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "reorder-list",
    "Đan xen đầu và cuối danh sách",
    linear(
      "Input {values}. Relink nodes in order first, last, second, second-last, and so on, using each node exactly once. Return original node IDs in that order; do not exchange node values.",
      "Đầu vào {values}. Nối lại theo thứ tự đầu, cuối, thứ hai, áp cuối, rồi tiếp tục, mỗi nút đúng một lần. Trả ID nút gốc theo thứ tự đó; không đổi giá trị giữa nút.",
    ),
    bounds,
    [
      { input: { values: [9, 8, 7, 6, 5] }, output: [0, 4, 1, 3, 2] },
      { input: { values: [1, 1, 1, 1] }, output: [0, 3, 1, 2] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Split near the middle, reverse the second half, then weave the halves.",
      "Chia gần giữa, đảo nửa sau rồi đan hai nửa.",
    ),
    t(
      "Find the first-half tail using slow/fast pointers, detach and reverse its suffix, and alternate nodes from both halves. O(n) time and O(1) auxiliary pointer space.",
      "Tìm cuối nửa đầu bằng con trỏ chậm/nhanh, tách và đảo đuôi rồi nối xen kẽ hai nửa. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "maximum-twin-sum-of-a-linked-list",
    "Tổng cặp đối xứng lớn nhất",
    linear(
      "Input {values} has positive even length n. Nodes at positions i and n-1-i are twins. Return the maximum sum of a twin pair; signed values are allowed.",
      "Đầu vào {values} có độ dài chẵn n lớn hơn 0. Nút ở vị trí i và n-1-i là một cặp đối xứng. Trả tổng cặp lớn nhất; giá trị có thể âm.",
    ),
    t(
      "Even length 2..1000; integer values in [-1000000,1000000]; no extra keys.",
      "Độ dài chẵn 2..1000; giá trị nguyên trong [-1000000,1000000]; không có khóa khác.",
    ),
    [
      { input: { values: [1, 100, 2, 3] }, output: 102 },
      { input: { values: [-5, -2, -3, -4] }, output: -5 },
      { input: { values: [4, 4] }, output: 8 },
    ],
    t(
      "After reversing the second half, twin nodes line up.",
      "Sau khi đảo nửa sau, các nút đối xứng nằm tương ứng.",
    ),
    t(
      "Find and reverse the second half of a reconstructed list, then scan both halves and keep the largest sum. Initialize from a real pair so negative totals work. O(n) time and O(1) auxiliary pointer space.",
      "Tìm và đảo nửa sau của danh sách dựng riêng, duyệt hai nửa và giữ tổng lớn nhất. Khởi tạo bằng cặp thực để xử lý tổng âm. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "remove-nth-node-from-end-of-list",
    "Xóa nút thứ n từ cuối",
    linear(
      "Input {values,n}. Unlink the nth node counting from the tail with n=1 meaning the tail. Return retained original node IDs in head-to-tail order.",
      "Đầu vào {values,n}. Bỏ nút thứ n tính từ cuối, n=1 là nút cuối. Trả ID nút gốc còn lại từ đầu đến cuối.",
    ),
    t(
      "1..1000 integer values in [-1000000,1000000]; integer n in [1,values.length]; no extra keys.",
      "Có 1..1000 giá trị nguyên trong [-1000000,1000000]; n nguyên trong [1,values.length]; không có khóa khác.",
    ),
    [
      { input: { values: [8, 3, 8, 1], n: 2 }, output: [0, 1, 3] },
      { input: { values: [5], n: 1 }, output: [] },
      { input: { values: [2, 7, 1], n: 3 }, output: [1, 2] },
    ],
    t(
      "Keep two pointers separated by n links, starting from a dummy head.",
      "Giữ hai con trỏ cách nhau n liên kết, bắt đầu ở nút đầu giả.",
    ),
    t(
      "Advance a lead pointer n steps, then move it and a predecessor together until lead reaches the tail. Bypass predecessor.next. O(n) time and O(1) auxiliary pointer space.",
      "Dịch con trỏ dẫn n bước, rồi dịch nó và con trỏ trước cùng lúc đến khi con trỏ dẫn tới cuối. Bỏ qua predecessor.next. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "swapping-nodes-in-a-linked-list",
    "Đổi giá trị hai nút đối xứng theo k",
    linear(
      "Input {values,k}. Exchange the values of the kth node from the head and the kth node from the tail, counting from 1. Keep all next links and node identities unchanged. Return the resulting head-to-tail values. If both positions identify one node, nothing changes.",
      "Đầu vào {values,k}. Đổi giá trị của nút thứ k từ đầu và nút thứ k từ cuối, đếm từ 1. Giữ mọi next và ID nút. Trả dãy giá trị từ đầu đến cuối. Nếu hai vị trí là cùng một nút thì không đổi.",
    ),
    t(
      "1..1000 integer values in [-1000000,1000000]; integer k in [1,values.length]; no extra keys.",
      "Có 1..1000 giá trị nguyên trong [-1000000,1000000]; k nguyên trong [1,values.length]; không có khóa khác.",
    ),
    [
      { input: { values: [5, 6, 7, 8], k: 1 }, output: [8, 6, 7, 5] },
      { input: { values: [2, 4, 2], k: 2 }, output: [2, 4, 2] },
      { input: { values: [3], k: 1 }, output: [3] },
    ],
    t(
      "Locate the first node, then use a trailing pointer to locate its partner.",
      "Tìm nút thứ nhất, rồi dùng con trỏ đi sau để tìm nút còn lại.",
    ),
    t(
      "Advance to the kth node. From there advance a lead pointer to the tail while another starts at the head; the second ends at kth-from-tail. Swap their values. O(n) time and O(1) auxiliary pointer space.",
      "Đi tới nút thứ k. Từ đó cho con trỏ dẫn đi tới cuối, đồng thời một con trỏ khác bắt đầu ở đầu; con trỏ sau dừng ở nút thứ k từ cuối. Đổi giá trị. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "lfu-cache",
    "Bộ nhớ đệm loại mục ít dùng nhất",
    t(
      "Input {capacity,operations} simulates an initially empty LFU cache. {op:'get',key} returns the stored value or -1; a hit increases frequency and makes the key most recently used. {op:'put',key,value} returns null. Inserting starts frequency 1; updating an existing key also increases frequency and refreshes recency. Before inserting at full capacity, evict lowest frequency, breaking ties by least recent successful get or put. Missing gets change nothing. Capacity 0 stores nothing. Return one result per operation. This is a JSON trace, not an object/class API.",
      "Đầu vào {capacity,operations} mô phỏng cache LFU ban đầu rỗng. {op:'get',key} trả giá trị đang lưu hoặc -1; khi tìm thấy, tăng tần suất và đánh dấu dùng gần nhất. {op:'put',key,value} trả null. Thêm mới bắt đầu tần suất 1; cập nhật khóa có sẵn cũng tăng tần suất và cập nhật lần dùng. Trước khi thêm vào cache đầy, loại tần suất thấp nhất; nếu hòa, loại khóa có get thành công hoặc put lâu nhất. Get không tìm thấy không đổi trạng thái. Capacity 0 không lưu gì. Trả một kết quả mỗi lệnh. Đây là vết lệnh JSON, không phải API đối tượng/lớp.",
    ),
    t(
      "Integer capacity in [0,100]; 0..1000 operations; integer keys in [0,1000], values in [0,1000000]. Only stated keys are allowed.",
      "Capacity nguyên trong [0,100]; có 0..1000 lệnh; key nguyên trong [0,1000], value nguyên trong [0,1000000]. Chỉ cho phép khóa đã nêu.",
    ),
    [
      {
        input: {
          capacity: 2,
          operations: [
            { op: "put", key: 1, value: 10 },
            { op: "put", key: 2, value: 20 },
            { op: "get", key: 1 },
            { op: "get", key: 1 },
            { op: "get", key: 2 },
            { op: "put", key: 3, value: 30 },
            { op: "get", key: 1 },
            { op: "get", key: 2 },
          ],
        },
        output: [null, null, 10, 10, 20, null, 10, -1],
      },
      {
        input: {
          capacity: 0,
          operations: [
            { op: "put", key: 4, value: 8 },
            { op: "get", key: 4 },
          ],
        },
        output: [null, -1],
      },
      {
        input: {
          capacity: 2,
          operations: [
            { op: "put", key: 1, value: 5 },
            { op: "put", key: 2, value: 6 },
            { op: "put", key: 3, value: 7 },
            { op: "get", key: 1 },
            { op: "get", key: 2 },
          ],
        },
        output: [null, null, null, -1, 6],
      },
    ],
    t(
      "Group entries by frequency and maintain a doubly linked recency list within each group.",
      "Nhóm mục theo tần suất, giữ danh sách liên kết đôi theo lần dùng trong từng nhóm.",
    ),
    t(
      "Use key-to-node lookup, frequency-to-linked-bucket lookup and the minimum live frequency. Move a touched node to the newest end of its next frequency bucket; evict the oldest node in the minimum bucket. Expected O(1) per operation, O(capacity) live space.",
      "Dùng tra cứu khóa tới nút, tần suất tới nhóm liên kết và tần suất nhỏ nhất còn tồn tại. Chuyển nút được dùng tới cuối mới nhất của nhóm tần suất kế; loại nút cũ nhất ở nhóm nhỏ nhất. Thời gian kỳ vọng O(1) mỗi lệnh, bộ nhớ đang lưu O(capacity).",
    ),
  ),
  p(
    "copy-list-with-random-pointer",
    "Sao chép danh sách có con trỏ random",
    t(
      "Input {nodes,head}. Node IDs are indices; each node is {value,next,random}, whose pointers are node IDs or null. Following next from head visits every node exactly once and ends at null; random may target any node, itself, or null. Construct a structurally independent copy. Return {values,random} in copy head-to-tail order, renumbering copied nodes 0..n-1; random contains these new IDs or null.",
      "Đầu vào {nodes,head}. ID nút là chỉ số; mỗi nút có {value,next,random}, con trỏ là ID nút hoặc null. Đi theo next từ head qua mọi nút đúng một lần rồi tới null; random có thể trỏ nút bất kỳ, chính nó hoặc null. Tạo bản sao độc lập về cấu trúc. Trả {values,random} theo thứ tự đầu tới cuối của bản sao, đánh số lại 0..n-1; random dùng ID mới hoặc null.",
    ),
    t(
      "0..500 nodes; integer values in [-1000000,1000000]; pointer IDs in [0,nodes.length-1] or null. next forms one complete acyclic chain from head; empty requires null head. No extra keys.",
      "Có 0..500 nút; value nguyên trong [-1000000,1000000]; ID con trỏ trong [0,nodes.length-1] hoặc null. next tạo một chuỗi không chu trình qua đủ nút từ head; rỗng yêu cầu head null. Không có khóa khác.",
    ),
    [
      {
        input: {
          nodes: [
            { value: 4, next: 1, random: 2 },
            { value: 8, next: null, random: 1 },
            { value: 4, next: 0, random: null },
          ],
          head: 2,
        },
        output: { values: [4, 4, 8], random: [null, 0, 2] },
      },
      {
        input: { nodes: [{ value: 9, next: null, random: 0 }], head: 0 },
        output: { values: [9], random: [0] },
      },
      { input: { nodes: [], head: null }, output: { values: [], random: [] } },
    ],
    t(
      "Map every original node identity to one copied node before wiring either pointer.",
      "Ánh xạ mỗi ID nút gốc tới một nút sao chép trước khi nối hai loại con trỏ.",
    ),
    t(
      "Allocate one copy per original node, then set copied next/random through the map. Traverse the copied next chain to assign canonical output indices and serialize random targets. O(n) time and O(n) space.",
      "Cấp phát một bản sao mỗi nút gốc, rồi nối next/random qua ánh xạ. Duyệt next của bản sao để gán chỉ số đầu ra chuẩn và xuất đích random. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "design-linked-list",
    "Thiết kế danh sách liên kết theo vết lệnh",
    t(
      "Input {operations} starts with an empty singly linked list. {op:'get',index} returns the value at zero-based index, or -1 if invalid. {op:'addHead',value}, {op:'addTail',value}, {op:'addIndex',index,value} and {op:'deleteIndex',index} return null. addIndex inserts before index; negative index means 0, index=size appends, index>size does nothing. deleteIndex removes only an existing index. Return {results,values}, with one result per operation and final head-to-tail values. This JSON trace does not expose a class instance or physical nodes.",
      "Đầu vào {operations} bắt đầu với danh sách liên kết đơn rỗng. {op:'get',index} trả giá trị ở chỉ số từ 0, hoặc -1 nếu không hợp lệ. {op:'addHead',value}, {op:'addTail',value}, {op:'addIndex',index,value} và {op:'deleteIndex',index} trả null. addIndex chèn trước index; index âm tính là 0, index=size thêm cuối, index>size không làm gì. deleteIndex chỉ xóa chỉ số đang tồn tại. Trả {results,values}, một kết quả mỗi lệnh và giá trị cuối từ đầu đến cuối. Vết lệnh JSON không cung cấp đối tượng lớp hay nút vật lý.",
    ),
    t(
      "0..1000 operations; integer indices in [-1000,1000]; integer values in [0,1000000], so -1 unambiguously means missing. Only stated keys.",
      "Có 0..1000 lệnh; index nguyên trong [-1000,1000]; value nguyên trong [0,1000000], nên -1 chỉ rõ không tìm thấy. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          operations: [
            { op: "addTail", value: 4 },
            { op: "addHead", value: 2 },
            { op: "addIndex", index: 1, value: 7 },
            { op: "get", index: 1 },
            { op: "deleteIndex", index: 0 },
          ],
        },
        output: { results: [null, null, null, 7, null], values: [7, 4] },
      },
      {
        input: {
          operations: [
            { op: "addIndex", index: -2, value: 5 },
            { op: "addIndex", index: 5, value: 9 },
            { op: "get", index: 3 },
          ],
        },
        output: { results: [null, null, -1], values: [5] },
      },
      { input: { operations: [] }, output: { results: [], values: [] } },
    ],
    t(
      "Use a dummy head, a tail pointer and a size counter; traverse only when an index requires it.",
      "Dùng nút đầu giả, con trỏ cuối và số nút; chỉ duyệt khi cần tìm chỉ số.",
    ),
    t(
      "Normalize insertion indices, locate predecessors for indexed edits, and maintain tail/size on every change. Head/tail insertions are O(1); indexed operations O(n); live space O(n).",
      "Chuẩn hóa chỉ số chèn, tìm nút trước cho sửa theo chỉ số và cập nhật cuối/số nút mỗi lần đổi. Thêm đầu/cuối O(1); lệnh theo chỉ số O(n); bộ nhớ đang lưu O(n).",
    ),
  ),
  p(
    "design-browser-history",
    "Lịch sử duyệt trang với quay lại và tiến tới",
    t(
      "Input {homepage,operations} starts at homepage. {op:'visit',url} moves to a new page, removes all forward history, and returns null. {op:'back',steps} and {op:'forward',steps} move up to steps links without passing the oldest/newest page and return the current page. Return results in order. Page strings are opaque labels; no network requests occur. This is a serialized history trace, not a browser or class API.",
      "Đầu vào {homepage,operations} bắt đầu tại homepage. {op:'visit',url} tới trang mới, xóa toàn bộ lịch sử phía trước và trả null. {op:'back',steps} và {op:'forward',steps} đi tối đa steps liên kết, không vượt trang cũ nhất/mới nhất, rồi trả trang hiện tại. Trả kết quả theo thứ tự. Chuỗi trang là nhãn, không phát sinh truy cập mạng. Đây là vết lịch sử được xuất, không phải trình duyệt hay API lớp.",
    ),
    t(
      "0..500 operations; homepage/url are 1..32 ASCII characters from a-z, 0-9, ':', '/', '.', '_', '-'; integer steps in [0,1000]. No extra keys.",
      "Có 0..500 lệnh; homepage/url có 1..32 ký tự ASCII thuộc a-z, 0-9, ':', '/', '.', '_', '-'; steps nguyên trong [0,1000]. Không có khóa khác.",
    ),
    [
      {
        input: {
          homepage: "home",
          operations: [
            { op: "visit", url: "a" },
            { op: "visit", url: "b" },
            { op: "back", steps: 1 },
            { op: "visit", url: "c" },
            { op: "forward", steps: 7 },
          ],
        },
        output: [null, null, "a", null, "c"],
      },
      {
        input: {
          homepage: "home",
          operations: [
            { op: "back", steps: 9 },
            { op: "forward", steps: 0 },
          ],
        },
        output: ["home", "home"],
      },
      { input: { homepage: "start", operations: [] }, output: [] },
    ],
    t(
      "A new visit replaces the current page's forward link.",
      "Lượt tới trang mới thay liên kết tiến tới của trang hiện tại.",
    ),
    t(
      "Store a doubly linked page chain and current pointer. On visit, attach one new successor and discard the old forward suffix. Follow predecessor/successor links for navigation. Visit O(1); movement O(min(steps,available)); O(visits) space.",
      "Lưu chuỗi trang liên kết đôi và con trỏ hiện tại. Khi visit, nối một nút kế mới và bỏ đuôi phía trước cũ. Đi theo liên kết trước/sau khi điều hướng. Visit O(1); di chuyển O(min(steps,số bước có thể)); bộ nhớ O(số lượt visit).",
    ),
  ),
  p(
    "add-two-numbers",
    "Cộng hai số lưu theo chữ số đảo",
    t(
      "Input {a,b} serializes two nonempty acyclic singly linked lists of decimal digits, least significant digit at the head. Each represents a nonnegative integer without redundant most-significant zeros, except [0]. Add them and return digits of the result in the same linked-list traversal order. Every digit becomes one output node; do not convert to a limited-width machine integer.",
      "Đầu vào {a,b} biểu diễn hai danh sách liên kết đơn không rỗng, không chu trình, chứa chữ số thập phân, chữ số hàng thấp nhất ở đầu. Mỗi danh sách biểu diễn số nguyên không âm, không có số 0 dư ở hàng cao nhất trừ [0]. Cộng hai số và trả chữ số theo cùng thứ tự duyệt danh sách. Mỗi chữ số là một nút đầu ra; không đổi sang số nguyên máy có độ rộng giới hạn.",
    ),
    t(
      "Each list has 1..1000 integer digits in [0,9]; final digit is nonzero unless the list is [0]. No extra keys.",
      "Mỗi danh sách có 1..1000 chữ số nguyên trong [0,9]; chữ số cuối khác 0 trừ danh sách [0]. Không có khóa khác.",
    ),
    [
      { input: { a: [8, 9], b: [7, 1] }, output: [5, 1, 1] },
      { input: { a: [0], b: [0] }, output: [0] },
      { input: { a: [1], b: [9, 9] }, output: [0, 0, 1] },
    ],
    t(
      "Add current digits and the carry, emitting one digit at a time.",
      "Cộng hai chữ số hiện tại và số nhớ, xuất từng chữ số.",
    ),
    t(
      "Traverse both lists with a carry, append sum%10 and retain floor(sum/10), continuing while either node or carry remains. O(n+m) time and O(1) auxiliary space excluding result nodes.",
      "Duyệt hai danh sách cùng số nhớ, thêm sum%10 và giữ floor(sum/10), tiếp tục khi còn nút hoặc số nhớ. Thời gian O(n+m), bộ nhớ phụ O(1), chưa tính nút kết quả.",
    ),
  ),
  p(
    "linked-list-cycle",
    "Phát hiện chu trình liên kết",
    t(
      "Input {values,tailNext} defines nodes 0..n-1: each i<n-1 points to i+1; the tail points to tailNext, an existing node ID or null. The head is 0 when nonempty, otherwise null. Return whether repeated next traversal from the head ever revisits a node. Equal node values alone do not create a cycle.",
      "Đầu vào {values,tailNext} định nghĩa nút 0..n-1: mỗi i<n-1 trỏ i+1; nút cuối trỏ tailNext là ID nút hiện có hoặc null. Đầu là 0 khi có nút, nếu không là null. Trả về liệu đi theo next từ đầu có gặp lại một nút hay không. Giá trị nút trùng không tự tạo chu trình.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; tailNext is null or integer in [0,n-1]. Empty list requires null. No extra keys.",
      "Có 0..1000 giá trị nguyên trong [-1000000,1000000]; tailNext là null hoặc số nguyên trong [0,n-1]. Danh sách rỗng yêu cầu null. Không có khóa khác.",
    ),
    [
      { input: { values: [2, 2], tailNext: 0 }, output: true },
      { input: { values: [4, 4], tailNext: null }, output: false },
      { input: { values: [], tailNext: null }, output: false },
    ],
    t(
      "In a cycle, a pointer moving twice as fast eventually meets the slower pointer by node identity.",
      "Trong chu trình, con trỏ nhanh gấp đôi cuối cùng gặp con trỏ chậm tại cùng ID nút.",
    ),
    t(
      "Construct the stated next links and use Floyd's slow/fast traversal. Return true on an identity meeting, false when fast reaches null. O(n) time and O(1) auxiliary pointer space.",
      "Dựng next đã nêu rồi dùng con trỏ chậm/nhanh Floyd. Trả true khi gặp cùng nút, false khi con trỏ nhanh tới null. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "find-the-duplicate-number",
    "Tìm giá trị lặp qua chu trình chỉ số",
    t(
      "Input {values} has n+1 integers in [1,n]. Exactly one distinct value occurs more than once; it may occur more than twice. Return that value. Treat index-to-value as a next-pointer function to solve without modifying the array and with constant auxiliary space.",
      "Đầu vào {values} có n+1 số nguyên trong [1,n]. Đúng một giá trị khác nhau xuất hiện nhiều hơn một lần; nó có thể xuất hiện hơn hai lần. Trả giá trị đó. Xem chỉ số tới giá trị như hàm con trỏ next để giải mà không sửa mảng và chỉ dùng bộ nhớ phụ hằng số.",
    ),
    t(
      "2..1001 entries; n=values.length-1; exactly one value has multiplicity >1. No extra keys.",
      "Có 2..1001 phần tử; n=values.length-1; đúng một giá trị có số lần xuất hiện >1. Không có khóa khác.",
    ),
    [
      { input: { values: [2, 2, 2, 3] }, output: 2 },
      { input: { values: [1, 1] }, output: 1 },
      { input: { values: [3, 1, 4, 2, 4] }, output: 4 },
    ],
    t(
      "Start from index 0, find a cycle meeting, then find the cycle's entry.",
      "Bắt đầu ở chỉ số 0, tìm điểm gặp trong chu trình rồi tìm lối vào chu trình.",
    ),
    t(
      "Use Floyd on next(i)=values[i]. After the first meeting, restart one pointer at 0 and move both one step until they meet at the duplicate value. O(n) time and O(1) auxiliary space.",
      "Dùng Floyd với next(i)=values[i]. Sau lần gặp đầu, đưa một con trỏ về 0, dịch cả hai một bước đến khi gặp tại giá trị lặp. Thời gian O(n), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "swap-nodes-in-pairs",
    "Đổi chỗ từng cặp nút",
    linear(
      "Input {values}. Relink each consecutive pair of nodes in swapped order; a final unpaired node stays last. Return original node IDs in resulting order. Exchange links, not node values.",
      "Đầu vào {values}. Nối lại mỗi cặp nút liên tiếp theo thứ tự đổi chỗ; nút lẻ cuối giữ ở cuối. Trả ID nút gốc theo thứ tự kết quả. Đổi liên kết, không đổi giá trị nút.",
    ),
    bounds,
    [
      { input: { values: [5, 5, 2] }, output: [1, 0, 2] },
      { input: { values: [4, 3, 2, 1] }, output: [1, 0, 3, 2] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "A predecessor pointer reconnects the swapped pair to the earlier prefix.",
      "Con trỏ nút trước nối cặp đã đổi vào phần đứng trước.",
    ),
    t(
      "From a dummy head, identify first and second, redirect predecessor to second, second to first, and first to the next pair. O(n) time and O(1) auxiliary pointer space.",
      "Từ nút đầu giả, xác định nút một và hai, nối nút trước tới hai, hai tới một, một tới cặp tiếp theo. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "sort-list",
    "Sắp xếp danh sách liên kết",
    linear(
      "Input {values}. Sort the list in nondecreasing value order and return its head-to-tail values, retaining all occurrences. Equal-valued node identities are not distinguished by the output. Aim for O(n log n) list sorting.",
      "Đầu vào {values}. Sắp danh sách theo giá trị không giảm, trả giá trị từ đầu đến cuối và giữ đủ số lần xuất hiện. Đầu ra không phân biệt ID các nút bằng nhau. Mục tiêu sắp danh sách trong O(n log n).",
    ),
    bounds,
    [
      { input: { values: [4, -1, 4, 0] }, output: [-1, 0, 4, 4] },
      { input: { values: [2] }, output: [2] },
      { input: { values: [] }, output: [] },
    ],
    t(
      "Split with slow/fast pointers, sort each half, then merge links.",
      "Chia bằng con trỏ chậm/nhanh, sắp mỗi nửa rồi trộn liên kết.",
    ),
    t(
      "Merge-sort the linked list by detaching halves and merging their sorted node chains. O(n log n) time and O(log n) recursion space.",
      "Dùng merge sort cho danh sách: tách hai nửa và trộn chuỗi nút đã sắp. Thời gian O(n log n), bộ nhớ đệ quy O(log n).",
    ),
  ),
  p(
    "partition-list",
    "Chia danh sách quanh giá trị mốc",
    linear(
      "Input {values,pivot}. Relink all nodes with value<pivot before all nodes with value>=pivot. Preserve the original relative order within each group. Return original node IDs from the new head.",
      "Đầu vào {values,pivot}. Nối mọi nút có giá trị<pivot trước mọi nút có giá trị>=pivot. Giữ thứ tự tương đối ban đầu trong từng nhóm. Trả ID nút gốc từ đầu mới.",
    ),
    t(
      "0..1000 integer values and integer pivot in [-1000000,1000000]; no extra keys.",
      "Có 0..1000 giá trị nguyên và pivot nguyên trong [-1000000,1000000]; không có khóa khác.",
    ),
    [
      { input: { values: [3, 1, 3, 2, 0], pivot: 3 }, output: [1, 3, 4, 0, 2] },
      { input: { values: [], pivot: 4 }, output: [] },
      { input: { values: [2, 2], pivot: 2 }, output: [0, 1] },
    ],
    t(
      "Append nodes to two chains instead of pushing them at the front.",
      "Thêm nút vào cuối hai chuỗi, thay vì chèn vào đầu.",
    ),
    t(
      "Detach each node and append it to a less-than or remaining chain, then join the chains. O(n) time and O(1) auxiliary pointer space.",
      "Tách từng nút rồi thêm cuối chuỗi nhỏ hơn hoặc chuỗi còn lại, sau đó nối hai chuỗi. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "rotate-list",
    "Xoay danh sách sang phải",
    linear(
      "Input {values,k}. Rotate the list right by k places: each step moves the tail node to the head. Return original node IDs in the resulting order. An empty list stays empty.",
      "Đầu vào {values,k}. Xoay danh sách sang phải k vị trí: mỗi bước đưa nút cuối lên đầu. Trả ID nút gốc theo thứ tự kết quả. Danh sách rỗng vẫn rỗng.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; integer k in [0,1000000000]; no extra keys.",
      "Có 0..1000 giá trị nguyên trong [-1000000,1000000]; k nguyên trong [0,1000000000]; không có khóa khác.",
    ),
    [
      { input: { values: [3, 4, 5, 6], k: 5 }, output: [3, 0, 1, 2] },
      { input: { values: [9], k: 1000000000 }, output: [0] },
      { input: { values: [], k: 5 }, output: [] },
    ],
    t(
      "Only k modulo the list length matters.",
      "Chỉ k chia dư cho độ dài danh sách ảnh hưởng kết quả.",
    ),
    t(
      "Find length and tail, form a temporary ring, then cut after length-(k%length) nodes. O(n) time and O(1) auxiliary pointer space.",
      "Tìm độ dài và cuối, nối thành vòng tạm rồi cắt sau length-(k%length) nút. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "reverse-linked-list-ii",
    "Đảo một đoạn liên kết",
    linear(
      "Input {values,left,right}. Reverse next links only between positions left and right inclusive, counted from 1. Return original node IDs in the resulting head-to-tail order.",
      "Đầu vào {values,left,right}. Chỉ đảo liên kết trong đoạn từ vị trí left đến right, tính cả hai đầu và đếm từ 1. Trả ID nút gốc từ đầu đến cuối sau khi đổi.",
    ),
    t(
      "1..1000 integer values in [-1000000,1000000]; integer 1<=left<=right<=values.length. No extra keys.",
      "Có 1..1000 giá trị nguyên trong [-1000000,1000000]; left,right nguyên, 1<=left<=right<=values.length. Không có khóa khác.",
    ),
    [
      {
        input: { values: [7, 1, 1, 8], left: 2, right: 4 },
        output: [0, 3, 2, 1],
      },
      { input: { values: [9], left: 1, right: 1 }, output: [0] },
      { input: { values: [5, 2, 4], left: 1, right: 2 }, output: [1, 0, 2] },
    ],
    t(
      "Keep the predecessor of the reversed region and its original first node.",
      "Giữ nút trước đoạn đảo và nút đầu ban đầu của đoạn.",
    ),
    t(
      "Locate the region's predecessor, repeatedly move the next region node to the region front, then serialize the final links. O(n) time and O(1) auxiliary pointer space.",
      "Tìm nút trước đoạn, liên tục đưa nút kế trong đoạn lên đầu đoạn rồi xuất liên kết cuối. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "design-circular-queue",
    "Hàng đợi vòng có sức chứa cố định",
    t(
      "Input {capacity,operations} starts with an empty fixed-capacity FIFO queue. {op:'enQueue',value} returns false without change if full, otherwise appends and returns true. {op:'deQueue'} returns false if empty, otherwise removes the front and returns true. {op:'Front'} and {op:'Rear'} read a value or -1 when empty. {op:'isEmpty'} and {op:'isFull'} return booleans. Return one result per operation. The capacity is the number of usable slots, including capacity=1; this JSON trace is not a class API.",
      "Đầu vào {capacity,operations} bắt đầu với hàng đợi FIFO rỗng có sức chứa cố định. {op:'enQueue',value} trả false và không đổi nếu đầy, nếu không thì thêm cuối và trả true. {op:'deQueue'} trả false nếu rỗng, nếu không thì bỏ đầu và trả true. {op:'Front'} và {op:'Rear'} xem giá trị hoặc -1 khi rỗng. {op:'isEmpty'} và {op:'isFull'} trả boolean. Trả một kết quả mỗi lệnh. Capacity là số ô dùng được, kể cả capacity=1; vết lệnh JSON không phải API lớp.",
    ),
    t(
      "Integer capacity in [1,100]; 0..1000 operations; enQueue values are integers in [0,1000000]. Only stated keys.",
      "Capacity nguyên trong [1,100]; có 0..1000 lệnh; giá trị enQueue nguyên trong [0,1000000]. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          capacity: 2,
          operations: [
            { op: "enQueue", value: 5 },
            { op: "enQueue", value: 8 },
            { op: "enQueue", value: 9 },
            { op: "Front" },
            { op: "deQueue" },
            { op: "enQueue", value: 3 },
            { op: "Rear" },
            { op: "isFull" },
          ],
        },
        output: [true, true, false, 5, true, true, 3, true],
      },
      {
        input: {
          capacity: 1,
          operations: [
            { op: "deQueue" },
            { op: "Front" },
            { op: "enQueue", value: 0 },
            { op: "Rear" },
          ],
        },
        output: [false, -1, true, 0],
      },
      { input: { capacity: 2, operations: [] }, output: [] },
    ],
    t(
      "Track the front index and a count so full and empty never need a wasted slot.",
      "Giữ chỉ số đầu và số phần tử để phân biệt đầy/rỗng mà không bỏ phí ô.",
    ),
    t(
      "Use a capacity-sized ring buffer. Insert at (front+count)%capacity and advance front modulo capacity on removal. O(1) per operation and O(capacity) space; a circular linked-node queue is also valid.",
      "Dùng bộ đệm vòng đúng capacity ô. Thêm tại (front+count)%capacity, dịch front theo modulo khi lấy ra. Mỗi lệnh O(1), bộ nhớ O(capacity); hàng đợi bằng nút liên kết vòng cũng hợp lệ.",
    ),
  ),
  p(
    "insertion-sort-list",
    "Sắp danh sách bằng chèn từng nút",
    linear(
      "Input {values}. Use insertion sort on list nodes: take the next unsorted node and splice it into the sorted prefix by value. Return the final nondecreasing head-to-tail values with all occurrences. Equal-valued node order is not distinguished by JSON; output alone does not certify the required algorithm.",
      "Đầu vào {values}. Dùng insertion sort trên nút: lấy nút chưa sắp tiếp theo, chèn vào phần đầu đã sắp theo giá trị. Trả dãy giá trị không giảm cuối cùng, giữ đủ số lần xuất hiện. JSON không phân biệt thứ tự nút bằng nhau; chỉ đầu ra không chứng nhận được thuật toán yêu cầu.",
    ),
    t(
      "0..500 integer values in [-1000000,1000000]; no extra keys.",
      "Có 0..500 giá trị nguyên trong [-1000000,1000000]; không có khóa khác.",
    ),
    [
      { input: { values: [6, 0, 6, -2] }, output: [-2, 0, 6, 6] },
      { input: { values: [] }, output: [] },
      { input: { values: [3] }, output: [3] },
    ],
    t(
      "Keep a dummy head for the sorted prefix and search for each insertion predecessor.",
      "Giữ nút đầu giả cho phần đã sắp và tìm nút trước vị trí chèn.",
    ),
    t(
      "Detach the next unsorted node, scan the sorted chain to its insertion point, and reconnect both links. O(n²) worst-case time and O(1) auxiliary pointer space.",
      "Tách nút chưa sắp tiếp theo, duyệt chuỗi đã sắp tới vị trí chèn và nối lại hai liên kết. Thời gian xấu nhất O(n²), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
  p(
    "split-linked-list-in-parts",
    "Chia danh sách thành các phần cân bằng",
    linear(
      "Input {values,parts}. Cut the list into exactly parts consecutive parts, preserving order. Part lengths differ by at most 1; earlier parts are never shorter than later ones. Return an array of original-node-ID arrays, one per part. Empty parts are [] and remain in the output.",
      "Đầu vào {values,parts}. Cắt danh sách thành đúng parts phần liên tiếp, giữ thứ tự. Độ dài chênh tối đa 1; phần đứng trước không ngắn hơn phần sau. Trả mảng các mảng ID nút gốc, mỗi phần một mảng. Phần rỗng là [] và vẫn có trong đầu ra.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; integer parts in [1,1000]; no extra keys.",
      "Có 0..1000 giá trị nguyên trong [-1000000,1000000]; parts nguyên trong [1,1000]; không có khóa khác.",
    ),
    [
      {
        input: { values: [7, 8, 9, 1, 2], parts: 3 },
        output: [[0, 1], [2, 3], [4]],
      },
      { input: { values: [2, 3], parts: 4 }, output: [[0], [1], [], []] },
      { input: { values: [], parts: 2 }, output: [[], []] },
    ],
    t(
      "Every part gets floor(n/parts) nodes; the first n%parts get one extra.",
      "Mỗi phần nhận floor(n/parts) nút; n%parts phần đầu nhận thêm một nút.",
    ),
    t(
      "Count nodes, compute the base and remainder, then walk and cut each part's last next link. O(n+parts) time and O(1) auxiliary pointer space excluding output.",
      "Đếm nút, tính độ dài cơ sở và số dư, rồi duyệt và cắt next cuối mỗi phần. Thời gian O(n+parts), bộ nhớ con trỏ phụ O(1), chưa tính đầu ra.",
    ),
  ),
  p(
    "lru-cache",
    "Bộ nhớ đệm loại mục lâu chưa dùng",
    t(
      "Input {capacity,operations} starts with an empty LRU cache. {op:'get',key} returns the stored value or -1; a hit makes the key most recently used. {op:'put',key,value} inserts or updates, makes the key most recently used, and returns null. A new key at full capacity evicts the least recently used key. A missing get changes nothing; capacity 0 stores nothing. Return one result per operation. This is a JSON trace, not a class instance.",
      "Đầu vào {capacity,operations} bắt đầu với cache LRU rỗng. {op:'get',key} trả giá trị đang lưu hoặc -1; khi tìm thấy, khóa trở thành dùng gần nhất. {op:'put',key,value} thêm hoặc cập nhật, đánh dấu dùng gần nhất và trả null. Khóa mới khi đầy loại khóa lâu chưa dùng nhất. Get không tìm thấy không đổi gì; capacity 0 không lưu gì. Trả một kết quả mỗi lệnh. Đây là vết lệnh JSON, không phải đối tượng lớp.",
    ),
    t(
      "Integer capacity in [0,100]; 0..1000 operations; integer keys in [0,1000] and values in [0,1000000]. Only stated keys.",
      "Capacity nguyên trong [0,100]; có 0..1000 lệnh; key nguyên trong [0,1000], value nguyên trong [0,1000000]. Chỉ có khóa đã nêu.",
    ),
    [
      {
        input: {
          capacity: 2,
          operations: [
            { op: "put", key: 1, value: 10 },
            { op: "put", key: 2, value: 20 },
            { op: "get", key: 1 },
            { op: "put", key: 3, value: 30 },
            { op: "get", key: 2 },
            { op: "get", key: 1 },
          ],
        },
        output: [null, null, 10, null, -1, 10],
      },
      {
        input: {
          capacity: 0,
          operations: [
            { op: "put", key: 1, value: 2 },
            { op: "get", key: 1 },
          ],
        },
        output: [null, -1],
      },
      {
        input: {
          capacity: 2,
          operations: [
            { op: "put", key: 1, value: 1 },
            { op: "put", key: 2, value: 2 },
            { op: "put", key: 1, value: 7 },
            { op: "put", key: 3, value: 3 },
            { op: "get", key: 1 },
          ],
        },
        output: [null, null, null, null, 7],
      },
    ],
    t(
      "Use a key map and a doubly linked list ordered by last successful use.",
      "Dùng ánh xạ khóa và danh sách liên kết đôi theo lần dùng thành công gần nhất.",
    ),
    t(
      "Lookup nodes by key, move hits and writes to the newest end, and unlink the oldest node when eviction is needed. Expected O(1) per operation and O(capacity) live space.",
      "Tra nút theo khóa, đưa nút được đọc/ghi tới cuối mới nhất, bỏ nút cũ nhất khi cần loại. Thời gian kỳ vọng O(1) mỗi lệnh, bộ nhớ đang lưu O(capacity).",
    ),
  ),
  p(
    "merge-k-sorted-lists",
    "Trộn nhiều danh sách đã sắp xếp",
    t(
      "Input {lists} serializes disjoint acyclic singly linked lists as head-to-tail value arrays. Each array is nondecreasing and consecutive entries are next-linked. Merge all nodes into one nondecreasing list and return its head-to-tail values with all multiplicities. Equal-valued node order is not distinguished; an empty collection or only empty lists returns [].",
      "Đầu vào {lists} biểu diễn các danh sách liên kết đơn không chung nút, không chu trình, bằng mảng giá trị từ đầu đến cuối. Mỗi mảng không giảm, phần tử liên tiếp nối qua next. Trộn mọi nút thành một danh sách không giảm và trả giá trị từ đầu tới cuối, giữ đủ số lần xuất hiện. Không phân biệt thứ tự nút bằng nhau; không có danh sách hoặc toàn danh sách rỗng thì trả [].",
    ),
    t(
      "0..30 lists; each has 0..1000 integers in [-1000000,1000000]; combined node count <=1000; each list sorted. No extra keys.",
      "Có 0..30 danh sách; mỗi danh sách có 0..1000 số nguyên trong [-1000000,1000000]; tổng số nút <=1000; mỗi danh sách đã sắp. Không có khóa khác.",
    ),
    [
      { input: { lists: [[1, 5], [], [1, 2], [3]] }, output: [1, 1, 2, 3, 5] },
      { input: { lists: [] }, output: [] },
      { input: { lists: [[], [-2, -2]] }, output: [-2, -2] },
    ],
    t(
      "Merge pairs of lists in rounds rather than repeatedly merging into one growing prefix.",
      "Trộn từng cặp theo vòng, thay vì liên tục trộn vào một phần đầu ngày càng dài.",
    ),
    t(
      "Build each node chain and merge pairs in balanced rounds until one remains. For N nodes and k lists, time is O(N log(k+1)+k), with O(k) head bookkeeping and O(1) auxiliary pointers per merge.",
      "Dựng từng chuỗi nút, trộn từng cặp theo vòng cân bằng đến khi còn một. Với N nút và k danh sách, thời gian O(N log(k+1)+k), cần O(k) đầu danh sách và O(1) con trỏ phụ mỗi lần trộn.",
    ),
  ),
  p(
    "reverse-nodes-in-k-group",
    "Đảo nút theo nhóm đủ k",
    linear(
      "Input {values,k}. Reverse links within each complete group of k consecutive nodes. Leave a final group shorter than k unchanged. Return original node IDs in final head-to-tail order; do not exchange values.",
      "Đầu vào {values,k}. Đảo liên kết trong từng nhóm đủ k nút liên tiếp. Giữ nguyên nhóm cuối ít hơn k nút. Trả ID nút gốc theo thứ tự cuối từ đầu tới cuối; không đổi giá trị.",
    ),
    t(
      "0..1000 integer values in [-1000000,1000000]; integer k in [1,1000]; no extra keys.",
      "Có 0..1000 giá trị nguyên trong [-1000000,1000000]; k nguyên trong [1,1000]; không có khóa khác.",
    ),
    [
      { input: { values: [4, 4, 6, 8, 9], k: 2 }, output: [1, 0, 3, 2, 4] },
      { input: { values: [1, 2], k: 3 }, output: [0, 1] },
      { input: { values: [], k: 1 }, output: [] },
    ],
    t(
      "Confirm that k nodes remain before reversing any links in the group.",
      "Xác nhận còn đủ k nút trước khi đảo liên kết của nhóm.",
    ),
    t(
      "From a group predecessor, locate its kth successor. If missing, stop. Reverse that complete segment toward the saved next-group head and reconnect both boundaries. O(n) time and O(1) auxiliary pointer space.",
      "Từ nút trước nhóm, tìm nút kế thứ k. Nếu thiếu thì dừng. Đảo đoạn đủ nút về đầu nhóm sau đã lưu, nối lại hai biên. Thời gian O(n), bộ nhớ con trỏ phụ O(1).",
    ),
  ),
];
