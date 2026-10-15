import { algorithmProblem as p, text as t } from "./schema";
import type { Json } from "./schema";

// Catalog metadata supplies identity only. All task language/examples are independent drafts.
const tree = (
  root: number | null,
  rows: [number, number, number | null, number | null][],
): Json => ({
  root,
  nodes: rows.map(([id, value, left, right]) => ({ id, value, left, right })),
});
const empty = tree(null, []);
const contractEn =
  "A tree is {root,nodes}; nodes contain exactly {id,value,left,right}. IDs are distinct integers 0..999, values are integers -1000000..1000000, and child links are IDs or null. There are 0..1000 nodes. root is null exactly for an empty tree. Every nonroot has exactly one parent; all nodes are reachable from root and there are no cycles. Node-array order is irrelevant. All objects have only the stated fields.";
const contractVi =
  "Cây có dạng {root,nodes}; mỗi nút chỉ có {id,value,left,right}. ID là số nguyên khác nhau trong 0..999, value là số nguyên -1000000..1000000, liên kết con là ID hoặc null. Có 0..1000 nút. root là null khi và chỉ khi cây rỗng. Mỗi nút khác gốc có đúng một cha; mọi nút đều đi tới được từ gốc và cây không có chu trình. Thứ tự mảng nodes không ảnh hưởng kết quả. Mỗi đối tượng chỉ có các trường đã nêu.";
const treeConstraints = (en = "", vi = "") =>
  t(`${contractEn} ${en}`.trim(), `${contractVi} ${vi}`.trim());
const encodingEn =
  "Encode a tree in preorder: # for null, or value,leftEncoding,rightEncoding for a node, joined by commas without spaces. Integer tokens use canonical decimal notation (0 or -?[1-9][0-9]*). Left and right positions are distinct.";
const encodingVi =
  "Mã hóa cây theo thứ tự trước: # cho null, hoặc value,mãCâyTrái,mãCâyPhải cho một nút, ghép bằng dấu phẩy và không có khoảng trắng. Số nguyên viết ở dạng thập phân chuẩn (0 hoặc -?[1-9][0-9]*). Vị trí trái và phải được phân biệt.";
export const treesB = [
  p(
    "find-duplicate-subtrees",
    "Tìm cây con trùng nhau",
    t(
      "Input {tree}. Two rooted subtrees are duplicates when their node values and left/right structure are identical; their IDs do not matter. Return an array containing one root ID from each subtree form that appears at least twice. Any representative and any array order are accepted; do not return multiple IDs for the same form. An empty tree returns [].",
      "Đầu vào {tree}. Hai cây con trùng nhau khi giá trị nút và cấu trúc trái/phải giống hệt nhau; ID không ảnh hưởng. Trả mảng chứa một ID gốc đại diện cho mỗi dạng cây con xuất hiện ít nhất hai lần. Có thể chọn bất kỳ đại diện và thứ tự mảng nào; không trả nhiều ID cho cùng một dạng. Cây rỗng trả [].",
    ),
    treeConstraints(),
    [
      {
        input: {
          tree: tree(0, [
            [0, 7, 1, 2],
            [1, 4, null, null],
            [2, 8, 3, null],
            [3, 4, null, null],
          ]),
        },
        output: [1],
      },
      {
        input: {
          tree: tree(0, [
            [0, 9, 1, 2],
            [1, 2, 3, null],
            [2, 2, 4, null],
            [3, 5, null, null],
            [4, 5, null, null],
          ]),
        },
        output: [1, 3],
      },
      { input: { tree: empty }, output: [] },
    ],
    t(
      "A repeated value alone does not make two subtrees equal.",
      "Chỉ trùng giá trị chưa đủ để hai cây con giống nhau.",
    ),
    t(
      "Compute a postorder signature from (value,leftSignature,rightSignature). Intern signatures as integer codes, count each code, and keep one root for codes seen at least twice. O(n) expected time and O(n) space.",
      "Tính chữ ký theo thứ tự sau từ (giá trị,chữ ký trái,chữ ký phải). Gán mỗi chữ ký một mã số, đếm số lần xuất hiện và giữ một gốc cho mã xuất hiện ít nhất hai lần. Thời gian kỳ vọng O(n), bộ nhớ O(n).",
    ),
    "duplicate-subtree-roots-v1",
  ),
  p(
    "check-completeness-of-a-binary-tree",
    "Kiểm tra tính hoàn chỉnh của cây nhị phân",
    t(
      "Input {tree}. Return whether every level except possibly the last is full, and the last level occupies consecutive positions from the left. The empty tree is complete.",
      "Đầu vào {tree}. Trả về liệu mọi tầng trừ tầng cuối đều kín và các nút ở tầng cuối nằm liên tiếp từ trái sang phải hay không. Cây rỗng là cây hoàn chỉnh.",
    ),
    treeConstraints(),
    [
      {
        input: {
          tree: tree(4, [
            [4, 5, 2, 9],
            [2, 3, null, null],
            [9, 8, null, null],
          ]),
        },
        output: true,
      },
      {
        input: {
          tree: tree(0, [
            [0, 5, 1, 2],
            [1, 2, null, null],
            [2, 8, 3, null],
            [3, 7, null, null],
          ]),
        },
        output: false,
      },
      { input: { tree: empty }, output: true },
    ],
    t(
      "In level order, no actual node may appear after the first missing child position.",
      "Khi duyệt theo tầng, không được có nút nào xuất hiện sau vị trí con bị thiếu đầu tiên.",
    ),
    t(
      "Use breadth-first traversal including null child slots. Once a null slot is seen, every remaining slot must also be null. O(n) time and O(n) space.",
      "Duyệt theo chiều rộng, gồm cả vị trí con null. Sau khi gặp null, mọi vị trí còn lại cũng phải là null. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "construct-binary-tree-from-inorder-and-postorder-traversal",
    "Dựng cây từ thứ tự giữa và sau",
    t(
      "Input {inorder,postorder} gives two traversals of the same binary tree with distinct values. Inorder visits left, node, right; postorder visits left, right, node. Return the reconstructed tree as {root,nodes} using the flat tree format below. Any valid IDs and node-array order are accepted; the shape and values must match. Empty traversals return an empty tree.",
      "Đầu vào {inorder,postorder} là hai lượt duyệt cùng một cây nhị phân có các giá trị khác nhau. Thứ tự giữa đi trái, nút, phải; thứ tự sau đi trái, phải, nút. Trả cây dựng lại dưới dạng {root,nodes} theo định dạng phẳng bên dưới. Có thể dùng bất kỳ ID hợp lệ và thứ tự mảng nút nào; cấu trúc và giá trị phải đúng. Hai mảng rỗng trả cây rỗng.",
    ),
    treeConstraints(
      "Each traversal has 0..1000 integer values in -1000000..1000000, with equal lengths and identical distinct-value sets. They are guaranteed to describe one tree. Input contains only inorder and postorder.",
      "Mỗi mảng có 0..1000 số nguyên trong -1000000..1000000, cùng độ dài và cùng tập giá trị không trùng. Hai mảng luôn mô tả một cây hợp lệ. Đầu vào chỉ có inorder và postorder.",
    ),
    [
      {
        input: { inorder: [2, 4, 6, 8], postorder: [2, 6, 8, 4] },
        output: tree(0, [
          [0, 4, 1, 2],
          [1, 2, null, null],
          [2, 8, 3, null],
          [3, 6, null, null],
        ]),
      },
      { input: { inorder: [], postorder: [] }, output: empty },
      {
        input: { inorder: [-5], postorder: [-5] },
        output: tree(7, [[7, -5, null, null]]),
      },
    ],
    t(
      "The final postorder value is the root. Its inorder position separates the two subtrees.",
      "Giá trị cuối mảng postorder là gốc. Vị trí của nó trong inorder chia hai cây con.",
    ),
    t(
      "Map values to inorder positions. Consume postorder backward, building the right subtree before the left within each inorder interval. O(n) time and O(n) space.",
      "Lập bảng vị trí giá trị trong inorder. Đọc postorder từ cuối, dựng cây phải trước cây trái trong từng đoạn inorder. Thời gian O(n), bộ nhớ O(n).",
    ),
    "binary-tree-equivalent-v1",
  ),
  p(
    "maximum-width-of-binary-tree",
    "Độ rộng lớn nhất của cây nhị phân",
    t(
      "Input {tree}. Give root position 0; a node at position p has left position 2p and right position 2p+1 on the next level. A level's width is the last occupied position minus the first plus one, counting gaps. Return the greatest width as a canonical nonnegative decimal string. An empty tree returns '0'.",
      "Đầu vào {tree}. Gán gốc vị trí 0; nút tại p có con trái ở 2p và con phải ở 2p+1 trên tầng tiếp theo. Độ rộng một tầng bằng vị trí có nút cuối trừ vị trí có nút đầu cộng một, tính cả chỗ trống. Trả độ rộng lớn nhất dưới dạng chuỗi thập phân không âm chuẩn. Cây rỗng trả '0'.",
    ),
    treeConstraints(
      "Positions and widths may exceed 53-bit integers; preserve exact arithmetic.",
      "Vị trí và độ rộng có thể vượt số nguyên 53 bit; cần tính chính xác.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 9, 1, 2],
            [1, 4, 3, null],
            [2, 8, null, 4],
            [3, 1, null, null],
            [4, 2, null, null],
          ]),
        },
        output: "4",
      },
      {
        input: {
          tree: tree(6, [
            [6, 3, null, 8],
            [8, 7, null, 9],
            [9, 2, null, null],
          ]),
        },
        output: "1",
      },
      { input: { tree: empty }, output: "0" },
    ],
    t(
      "Count positions between the endpoints, rather than only the nodes present.",
      "Đếm vị trí giữa hai đầu tầng, không chỉ đếm số nút đang có.",
    ),
    t(
      "Traverse by levels with arbitrary-precision indices. Subtract the first index before generating children to keep indices small without changing widths. Track each level's endpoint difference. O(n) arithmetic operations and O(n) space; integer sizes grow with tree height.",
      "Duyệt theo tầng với chỉ số nguyên chính xác tùy độ lớn. Trừ chỉ số đầu tầng trước khi tạo chỉ số con để giảm kích thước số mà giữ nguyên độ rộng. Theo dõi chênh lệch hai đầu tầng. Có O(n) phép toán số học và O(n) bộ nhớ; độ dài số tăng theo chiều cao cây.",
    ),
  ),
  p(
    "time-needed-to-inform-all-employees",
    "Thời gian báo tin cho mọi nhân viên",
    t(
      "Input {head,manager,informTime}. Employees have IDs 0..n-1. manager[head] is -1; every other employee has one manager. At time 0 only head knows the message. Once employee i is informed, all of i's direct reports receive it simultaneously after informTime[i] time units. Return when the final employee receives the message, not when they finish forwarding it.",
      "Đầu vào {head,manager,informTime}. Nhân viên có ID 0..n-1. manager[head] bằng -1; mỗi người còn lại có một quản lý. Lúc 0 chỉ head biết tin. Khi nhân viên i nhận tin, mọi cấp dưới trực tiếp của i cùng nhận tin sau informTime[i] đơn vị thời gian. Trả thời điểm người cuối cùng nhận tin, không tính thời gian chuyển tiếp sau đó.",
    ),
    t(
      "1..1000 employees; manager and informTime have length n. head and manager references are valid IDs, with one root and no cycles. informTime values are integers 0..1000000; employees with no reports have time 0. Only stated fields are allowed.",
      "Có 1..1000 nhân viên; manager và informTime đều dài n. head và liên kết quản lý là ID hợp lệ; sơ đồ có một gốc và không có chu trình. informTime là số nguyên 0..1000000; người không có cấp dưới có thời gian 0. Chỉ có các trường đã nêu.",
    ),
    [
      {
        input: {
          head: 2,
          manager: [2, 2, -1, 0, 1],
          informTime: [3, 7, 4, 0, 0],
        },
        output: 11,
      },
      { input: { head: 0, manager: [-1], informTime: [0] }, output: 0 },
      {
        input: { head: 0, manager: [-1, 0, 0], informTime: [0, 0, 0] },
        output: 0,
      },
    ],
    t(
      "Different reporting branches forward the message in parallel.",
      "Các nhánh quản lý chuyển tin song song.",
    ),
    t(
      "Build manager-to-reports adjacency lists, then propagate each employee's arrival time. A child's arrival is its manager's arrival plus that manager's delay. Take the maximum arrival. O(n) time and O(n) space.",
      "Lập danh sách cấp dưới cho từng quản lý rồi truyền thời điểm nhận tin. Thời điểm của cấp dưới bằng thời điểm của quản lý cộng độ trễ của quản lý đó. Lấy thời điểm lớn nhất. Thời gian O(n), bộ nhớ O(n).",
    ),
  ),
  p(
    "count-good-nodes-in-binary-tree",
    "Đếm nút không nhỏ hơn tổ tiên",
    t(
      "Input {tree}. A node is good when its value is at least every value on the root-to-node path, including its own value. Return the number of good nodes. Equal values qualify; the root is good when present, and an empty tree returns 0.",
      "Đầu vào {tree}. Một nút đạt yêu cầu khi giá trị của nó không nhỏ hơn mọi giá trị trên đường từ gốc tới nút, gồm chính nó. Trả số nút đạt yêu cầu. Giá trị bằng nhau vẫn được tính; gốc luôn đạt nếu tồn tại, cây rỗng trả 0.",
    ),
    treeConstraints(),
    [
      {
        input: {
          tree: tree(0, [
            [0, 3, 1, 2],
            [1, 5, 3, null],
            [2, 2, null, 4],
            [3, 4, null, null],
            [4, 6, null, null],
          ]),
        },
        output: 3,
      },
      { input: { tree: empty }, output: 0 },
      {
        input: {
          tree: tree(5, [
            [5, -2, 6, 7],
            [6, -2, null, null],
            [7, -3, null, null],
          ]),
        },
        output: 2,
      },
    ],
    t(
      "The largest earlier value can occur below the root.",
      "Giá trị lớn nhất trước đó có thể nằm dưới gốc.",
    ),
    t(
      "Carry the maximum value seen on each traversal path. Count a node when its value meets that maximum, then update the maximum for its children. O(n) time, O(n) ID lookup storage, and O(h) depth-first traversal space.",
      "Mang theo giá trị lớn nhất đã gặp trên từng đường duyệt. Đếm nút khi giá trị của nó đạt mức này, rồi cập nhật mức lớn nhất cho các con. Thời gian O(n), bảng tra ID O(n), bộ nhớ duyệt sâu O(h).",
    ),
  ),
  p(
    "validate-binary-search-tree",
    "Kiểm tra cây tìm kiếm nhị phân",
    t(
      "Input {tree}. Return whether every node's entire left subtree has strictly smaller values and its entire right subtree has strictly larger values. Duplicate values are invalid. The empty tree is a valid BST.",
      "Đầu vào {tree}. Trả về liệu mọi giá trị trong toàn bộ cây con trái đều nhỏ hơn nút và mọi giá trị trong toàn bộ cây con phải đều lớn hơn nút hay không. Giá trị trùng nhau không hợp lệ. Cây rỗng là cây tìm kiếm nhị phân hợp lệ.",
    ),
    treeConstraints(),
    [
      {
        input: {
          tree: tree(0, [
            [0, 10, 1, 2],
            [1, 5, null, null],
            [2, 15, 3, null],
            [3, 6, null, null],
          ]),
        },
        output: false,
      },
      {
        input: {
          tree: tree(2, [
            [2, -3, 7, 8],
            [7, -6, null, null],
            [8, 2, null, null],
          ]),
        },
        output: true,
      },
      { input: { tree: empty }, output: true },
    ],
    t(
      "Comparing each node only with its immediate children misses ancestor restrictions.",
      "Chỉ so nút với các con trực tiếp sẽ bỏ sót giới hạn từ tổ tiên.",
    ),
    t(
      "Carry strict lower and upper bounds down the tree. A left child inherits the lower bound and gets the parent's value as its upper bound; a right child does the reverse. O(n) time, O(n) ID lookup storage, and O(h) traversal space.",
      "Truyền giới hạn dưới và trên nghiêm ngặt xuống cây. Con trái giữ giới hạn dưới và lấy giá trị cha làm giới hạn trên; con phải làm ngược lại. Thời gian O(n), bảng tra ID O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "kth-smallest-element-in-a-bst",
    "Giá trị nhỏ thứ k trong cây tìm kiếm",
    t(
      "Input {tree,k}, where tree is a nonempty strict BST. Return the kth smallest value, counting k from 1. Values are distinct.",
      "Đầu vào {tree,k}, trong đó tree là cây tìm kiếm nhị phân nghiêm ngặt, không rỗng. Trả giá trị nhỏ thứ k, tính k từ 1. Các giá trị khác nhau.",
    ),
    treeConstraints(
      "The tree has 1..1000 nodes and satisfies strict BST ordering; 1<=k<=node count.",
      "Cây có 1..1000 nút, thỏa thứ tự BST nghiêm ngặt; 1<=k<=số nút.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 10, 1, 2],
            [1, 4, 3, 4],
            [2, 15, null, null],
            [3, 2, null, null],
            [4, 7, null, null],
          ]),
          k: 3,
        },
        output: 7,
      },
      { input: { tree: tree(8, [[8, -8, null, null]]), k: 1 }, output: -8 },
      {
        input: {
          tree: tree(3, [
            [3, 1, null, 4],
            [4, 2, null, 5],
            [5, 3, null, null],
          ]),
          k: 3,
        },
        output: 3,
      },
    ],
    t(
      "Inorder traversal of a strict BST lists its values in increasing order.",
      "Duyệt giữa một BST nghiêm ngặt cho các giá trị theo thứ tự tăng.",
    ),
    t(
      "Use an inorder stack and stop on the kth visited node. After an O(n) ID lookup build, traversal takes O(h+k) time and O(h) stack space, with O(n) worst-case traversal time.",
      "Dùng ngăn xếp duyệt giữa và dừng ở nút được thăm thứ k. Sau khi lập bảng tra ID trong O(n), lượt duyệt mất O(h+k) thời gian và O(h) bộ nhớ ngăn xếp; thời gian duyệt xấu nhất O(n).",
    ),
  ),
  p(
    "construct-binary-tree-from-preorder-and-inorder-traversal",
    "Dựng cây từ thứ tự trước và giữa",
    t(
      "Input {preorder,inorder} gives two traversals of the same binary tree with distinct values. Preorder visits node, left, right; inorder visits left, node, right. Return the reconstructed flat tree. Any valid node IDs and node-array order are accepted; values and shape must match. Empty arrays return an empty tree.",
      "Đầu vào {preorder,inorder} là hai lượt duyệt cùng một cây nhị phân có các giá trị khác nhau. Thứ tự trước đi nút, trái, phải; thứ tự giữa đi trái, nút, phải. Trả cây phẳng dựng lại. Có thể dùng bất kỳ ID hợp lệ và thứ tự mảng nút nào; giá trị và cấu trúc phải đúng. Hai mảng rỗng trả cây rỗng.",
    ),
    treeConstraints(
      "Each traversal has 0..1000 integer values in -1000000..1000000, equal lengths and identical distinct-value sets. They describe one valid tree. Input contains only preorder and inorder.",
      "Mỗi mảng có 0..1000 số nguyên trong -1000000..1000000, cùng độ dài và cùng tập giá trị không trùng. Hai mảng mô tả một cây hợp lệ. Đầu vào chỉ có preorder và inorder.",
    ),
    [
      {
        input: { preorder: [4, 2, 8, 6], inorder: [2, 4, 6, 8] },
        output: tree(0, [
          [0, 4, 1, 2],
          [1, 2, null, null],
          [2, 8, 3, null],
          [3, 6, null, null],
        ]),
      },
      { input: { preorder: [], inorder: [] }, output: empty },
      {
        input: { preorder: [11], inorder: [11] },
        output: tree(9, [[9, 11, null, null]]),
      },
    ],
    t(
      "The first preorder value selects the root; its inorder position fixes subtree sizes.",
      "Giá trị đầu preorder là gốc; vị trí của nó trong inorder xác định kích thước các cây con.",
    ),
    t(
      "Index inorder positions. Consume preorder forward, recursively building the left interval before the right. O(n) time and O(n) space.",
      "Lập bảng vị trí trong inorder. Đọc preorder từ đầu, dựng đoạn trái trước đoạn phải. Thời gian O(n), bộ nhớ O(n).",
    ),
    "binary-tree-equivalent-v1",
  ),
  p(
    "unique-binary-search-trees",
    "Đếm các cây tìm kiếm nhị phân khác nhau",
    t(
      "Input {n}. Count distinct binary search tree shapes containing each integer 1..n exactly once. Left and right are distinguished. For n=0 there is one empty tree. Return the exact count as a canonical nonnegative decimal string.",
      "Đầu vào {n}. Đếm các dạng cây tìm kiếm nhị phân chứa mỗi số nguyên 1..n đúng một lần. Phân biệt trái và phải. Khi n=0 có một cây rỗng. Trả số lượng chính xác dưới dạng chuỗi thập phân không âm chuẩn.",
    ),
    t(
      "n is an integer 0..1000. Only n is allowed. Counts may exceed 53-bit integers; do not round or apply a modulus.",
      "n là số nguyên 0..1000. Đầu vào chỉ có n. Kết quả có thể vượt số nguyên 53 bit; không làm tròn hoặc lấy phần dư.",
    ),
    [
      { input: { n: 3 }, output: "5" },
      { input: { n: 0 }, output: "1" },
      { input: { n: 5 }, output: "42" },
    ],
    t(
      "Choosing a root separates independent choices for the values on each side.",
      "Chọn gốc sẽ tách các lựa chọn độc lập cho hai nhóm giá trị hai bên.",
    ),
    t(
      "Set count[0]=1. For size s, sum count[left]*count[s-1-left] over all left sizes. Use arbitrary-precision integers. O(n²) arithmetic operations and O(n) big integers of storage.",
      "Đặt count[0]=1. Với kích thước s, cộng count[trái]*count[s-1-trái] qua mọi kích thước bên trái. Dùng số nguyên chính xác tùy độ lớn. Có O(n²) phép toán số học và lưu O(n) số nguyên lớn.",
    ),
  ),
  p(
    "unique-binary-search-trees-ii",
    "Liệt kê các cây tìm kiếm nhị phân",
    t(
      "Input {n}. Return every distinct BST containing values 1..n exactly once, as an array of tree-encoding strings. Array order is arbitrary, with no repeated encoding. n=0 returns ['#'], representing the single empty tree. " +
        encodingEn,
      "Đầu vào {n}. Trả mọi BST khác nhau chứa mỗi giá trị 1..n đúng một lần, dưới dạng mảng chuỗi mã hóa cây. Thứ tự mảng tùy ý, không lặp mã. n=0 trả ['#'], đại diện cho một cây rỗng. " +
        encodingVi,
    ),
    t(
      "n is an integer 0..7; only n is allowed. This enumeration bound keeps the complete result within 64KiB. Return all trees, not a sample.",
      "n là số nguyên 0..7; đầu vào chỉ có n. Giới hạn liệt kê này giữ toàn bộ kết quả trong 64KiB. Trả tất cả cây, không lấy mẫu.",
    ),
    [
      { input: { n: 2 }, output: ["1,#,2,#,#", "2,1,#,#,#"] },
      { input: { n: 0 }, output: ["#"] },
      {
        input: { n: 3 },
        output: [
          "1,#,2,#,3,#,#",
          "1,#,3,2,#,#,#",
          "2,1,#,#,3,#,#",
          "3,1,#,2,#,#,#",
          "3,2,1,#,#,#,#",
        ],
      },
    ],
    t(
      "Combine every left-tree choice with every right-tree choice for each root.",
      "Với mỗi gốc, ghép mọi lựa chọn cây trái với mọi lựa chọn cây phải.",
    ),
    t(
      "Memoize all encodings for each value interval. For every root, take the Cartesian product of the smaller left interval and larger right interval. Each combination produces one distinct BST. O(n*C_n) output-sensitive time and storage, where C_n is the number of results.",
      "Ghi nhớ các mã cây cho từng đoạn giá trị. Với mỗi gốc, lấy tích Descartes giữa các cây của đoạn nhỏ hơn bên trái và đoạn lớn hơn bên phải. Mỗi tổ hợp tạo một BST riêng. Thời gian và bộ nhớ phụ thuộc đầu ra O(n*C_n), với C_n là số cây kết quả.",
    ),
    "tree-encoding-set-v1",
  ),
  p(
    "sum-root-to-leaf-numbers",
    "Tổng các số trên đường tới lá",
    t(
      "Input {tree}, with each node value a decimal digit. Read the digits along every root-to-leaf path as one nonnegative decimal number, allowing leading zeros. Return their exact sum as a canonical nonnegative decimal string. A leaf has no children; the empty tree contributes 0.",
      "Đầu vào {tree}, mỗi giá trị nút là một chữ số thập phân. Đọc các chữ số trên từng đường từ gốc tới lá thành một số thập phân không âm, có thể có số 0 ở đầu. Trả tổng chính xác dưới dạng chuỗi thập phân không âm chuẩn. Lá không có con; cây rỗng đóng góp 0.",
    ),
    treeConstraints(
      "Every value is 0..9. Path numbers and their sum may exceed 53-bit integers.",
      "Mọi value thuộc 0..9. Số trên đường đi và tổng có thể vượt số nguyên 53 bit.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 2, 1, 2],
            [1, 5, null, null],
            [2, 1, null, null],
          ]),
        },
        output: "46",
      },
      { input: { tree: empty }, output: "0" },
      {
        input: {
          tree: tree(0, [
            [0, 0, 1, 2],
            [1, 7, null, null],
            [2, 0, null, 3],
            [3, 4, null, null],
          ]),
        },
        output: "11",
      },
    ],
    t(
      "Extend a path number with next=prefix*10+digit; add it only at leaves.",
      "Nối chữ số bằng sốMới=tiềnTố*10+chữSố; chỉ cộng khi tới lá.",
    ),
    t(
      "Carry an arbitrary-precision prefix during traversal and add completed leaf values. O(n) arithmetic operations, an O(n) ID lookup, and O(h) traversal entries; integer storage and operation cost depend on path length.",
      "Mang theo tiền tố nguyên chính xác tùy độ lớn khi duyệt và cộng số hoàn chỉnh tại lá. Có O(n) phép toán số học, bảng tra ID O(n) và O(h) phần tử duyệt; chi phí số học và lưu số phụ thuộc độ dài đường đi.",
    ),
  ),
  p(
    "house-robber-iii",
    "Chọn tiền trên cây không lấy hai nút kề nhau",
    t(
      "Input {tree}; each node's nonnegative value is the money in that house. Choose houses with maximum total money, without choosing both endpoints of any parent-child edge. Houses separated by two or more edges may both be chosen. Return the greatest total; choosing no houses is allowed.",
      "Đầu vào {tree}; giá trị không âm của nút là số tiền trong ngôi nhà đó. Chọn các nhà sao cho tổng tiền lớn nhất và không chọn đồng thời hai đầu của bất kỳ cạnh cha-con nào. Hai nhà cách nhau ít nhất hai cạnh có thể cùng được chọn. Trả tổng lớn nhất; có thể không chọn nhà nào.",
    ),
    treeConstraints(
      "Values are integers 0..1000000; the total is at most 1000000000.",
      "Giá trị là số nguyên 0..1000000; tổng không vượt 1000000000.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 4, 1, 2],
            [1, 1, 3, null],
            [2, 9, null, 4],
            [3, 10, null, null],
            [4, 1, null, null],
          ]),
        },
        output: 19,
      },
      { input: { tree: empty }, output: 0 },
      {
        input: {
          tree: tree(3, [
            [3, 0, 4, 5],
            [4, 8, null, null],
            [5, 6, null, null],
          ]),
        },
        output: 14,
      },
    ],
    t(
      "The best choice can mix depths; choosing all even or all odd levels is insufficient.",
      "Lựa chọn tốt nhất có thể trộn nhiều độ sâu; chỉ chọn mọi tầng chẵn hoặc mọi tầng lẻ là chưa đủ.",
    ),
    t(
      "For each node compute (skip,take). take adds its value to both children's skip totals; skip adds each child's better total. Return the better root total. O(n) time, O(n) ID lookup storage, and O(h) traversal space.",
      "Với mỗi nút tính (bỏ,chọn). Chọn cộng giá trị nút với tổng bỏ của hai con; bỏ cộng tổng tốt hơn của từng con. Trả tổng tốt hơn ở gốc. Thời gian O(n), bảng tra ID O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "flip-equivalent-binary-trees",
    "Hai cây có tương đương khi đổi nhánh",
    t(
      "Input {a,b}. A flip swaps one node's left and right subtrees. Return whether any sequence of flips can make the two trees identical in structure and values. IDs are irrelevant and values may repeat. Two empty trees are equivalent.",
      "Đầu vào {a,b}. Một lần đổi nhánh hoán đổi cây con trái và phải của một nút. Trả về liệu có thể dùng một số lần đổi nhánh để hai cây giống nhau về cấu trúc và giá trị hay không. ID không ảnh hưởng, giá trị có thể trùng. Hai cây rỗng tương đương.",
    ),
    treeConstraints(
      "a and b each satisfy the tree contract.",
      "a và b đều thỏa định dạng cây.",
    ),
    [
      {
        input: {
          a: tree(0, [
            [0, 4, 1, 2],
            [1, 7, null, null],
            [2, 9, null, null],
          ]),
          b: tree(6, [
            [6, 4, 7, 8],
            [7, 9, null, null],
            [8, 7, null, null],
          ]),
        },
        output: true,
      },
      {
        input: {
          a: tree(0, [
            [0, 1, 1, null],
            [1, 2, 2, null],
            [2, 3, null, null],
          ]),
          b: tree(5, [
            [5, 1, 6, 7],
            [6, 2, null, null],
            [7, 3, null, null],
          ]),
        },
        output: false,
      },
      { input: { a: empty, b: empty }, output: true },
    ],
    t(
      "A subtree can be identified without fixing an order between its two child signatures.",
      "Có thể nhận diện cây con mà không cố định thứ tự hai chữ ký con.",
    ),
    t(
      "Assign codes to (value,min(childCode),max(childCode)) in postorder, using one interning table for both trees. Equal root codes mean flip equivalence, including repeated values. O(n+m) expected time and O(n+m) space.",
      "Gán mã cho (giá trị,min(mãCon),max(mãCon)) theo thứ tự sau, dùng chung một bảng cho cả hai cây. Hai mã gốc bằng nhau nghĩa là tương đương, kể cả khi giá trị trùng. Thời gian kỳ vọng O(n+m), bộ nhớ O(n+m).",
    ),
  ),
  p(
    "operations-on-tree",
    "Khóa, mở khóa và nâng cấp khóa trên cây",
    t(
      "Input {parent,operations} describes a rooted tree with node IDs 0..n-1 and root 0. Initially all nodes are unlocked. {op:'lock',node,user} succeeds only if that node is unlocked; other nodes do not affect lock. unlock succeeds only if that node is locked by the same user. upgrade succeeds only if the node is unlocked, every strict ancestor is unlocked, and at least one strict descendant is locked by any user. A successful upgrade unlocks every locked strict descendant and locks the node for user. Failed operations leave all locks unchanged. Return one boolean per operation.",
      "Đầu vào {parent,operations} mô tả cây có ID nút 0..n-1 và gốc 0. Ban đầu mọi nút đều mở khóa. {op:'lock',node,user} chỉ thành công nếu nút đó chưa khóa; các nút khác không ảnh hưởng lệnh lock. unlock chỉ thành công nếu chính user đang giữ khóa nút đó. upgrade chỉ thành công khi nút chưa khóa, mọi tổ tiên thực sự đều chưa khóa và có ít nhất một hậu duệ thực sự đang bị bất kỳ người nào khóa. Khi upgrade thành công, mở mọi khóa ở hậu duệ thực sự rồi khóa nút cho user. Lệnh thất bại giữ nguyên tất cả khóa. Trả một boolean cho mỗi lệnh.",
    ),
    t(
      "1..1000 nodes; parent[0]=-1 and each other parent is a valid ID. The parent links form one acyclic tree. 0..1000 operations, each containing exactly op,node,user; op is lock/unlock/upgrade, node is an existing ID, user is an integer 1..1000000. Input has only parent and operations.",
      "Có 1..1000 nút; parent[0]=-1, các parent còn lại là ID hợp lệ. Liên kết cha tạo một cây không chu trình. Có 0..1000 lệnh, mỗi lệnh chỉ có op,node,user; op là lock/unlock/upgrade, node là ID đang có, user là số nguyên 1..1000000. Đầu vào chỉ có parent và operations.",
    ),
    [
      {
        input: {
          parent: [-1, 0, 0, 1, 1],
          operations: [
            { op: "lock", node: 3, user: 1 },
            { op: "unlock", node: 3, user: 2 },
            { op: "lock", node: 1, user: 2 },
            { op: "upgrade", node: 0, user: 3 },
            { op: "unlock", node: 3, user: 1 },
          ],
        },
        output: [true, false, true, true, false],
      },
      {
        input: {
          parent: [-1, 0, 1],
          operations: [
            { op: "lock", node: 0, user: 1 },
            { op: "lock", node: 2, user: 2 },
            { op: "upgrade", node: 1, user: 3 },
            { op: "unlock", node: 0, user: 1 },
            { op: "upgrade", node: 1, user: 3 },
          ],
        },
        output: [true, true, false, true, true],
      },
      {
        input: {
          parent: [-1],
          operations: [
            { op: "upgrade", node: 0, user: 7 },
            { op: "lock", node: 0, user: 7 },
            { op: "unlock", node: 0, user: 7 },
          ],
        },
        output: [false, true, true],
      },
    ],
    t(
      "Lock does not check ancestors; upgrade does. A descendant's owner need not match the upgrading user.",
      "Lock không kiểm tra tổ tiên; upgrade có kiểm tra. Người giữ khóa hậu duệ không cần trùng người thực hiện upgrade.",
    ),
    t(
      "Store a lock owner per node and build child lists. For upgrade, inspect the ancestor chain and collect locked descendants before changing anything. If both conditions hold, clear only those descendant locks and set the node owner. O(n) per upgrade, O(1) per lock/unlock, and O(n) state.",
      "Lưu người giữ khóa từng nút và danh sách con. Với upgrade, kiểm tra đường tổ tiên và thu thập hậu duệ đang khóa trước khi thay đổi trạng thái. Khi đủ điều kiện, chỉ xóa các khóa hậu duệ đó rồi đặt chủ khóa cho nút. Mỗi upgrade mất O(n), lock/unlock mất O(1), trạng thái chiếm O(n).",
    ),
  ),
  p(
    "all-possible-full-binary-trees",
    "Liệt kê mọi cây nhị phân có hai con hoặc không con",
    t(
      "Input {n}. Return all distinct ordered full binary trees with exactly n nodes, each value 0. Every node has either zero or two children. Return an array of canonical tree-encoding strings in any order, without duplicates. If no such tree exists, return []. " +
        encodingEn,
      "Đầu vào {n}. Trả mọi cây nhị phân đầy đủ hai nhánh khác nhau có đúng n nút, mỗi giá trị bằng 0. Mỗi nút có 0 hoặc 2 con. Trả mảng chuỗi mã hóa cây chuẩn theo thứ tự tùy ý, không lặp. Nếu không có cây phù hợp, trả []. " +
        encodingVi,
    ),
    t(
      "n is an integer 1..15; only n is allowed. Left/right order matters. The bound keeps every complete enumeration within 64KiB; do not omit trees.",
      "n là số nguyên 1..15; đầu vào chỉ có n. Phân biệt thứ tự trái/phải. Giới hạn giữ toàn bộ danh sách trong 64KiB; không bỏ sót cây.",
    ),
    [
      { input: { n: 1 }, output: ["0,#,#"] },
      { input: { n: 2 }, output: [] },
      {
        input: { n: 5 },
        output: ["0,0,0,#,#,0,#,#,0,#,#", "0,0,#,#,0,0,#,#,0,#,#"],
      },
    ],
    t(
      "A full tree has an odd number of nodes. Split the remaining nodes into two odd sizes.",
      "Cây loại này có số nút lẻ. Chia số nút còn lại thành hai kích thước lẻ.",
    ),
    t(
      "Memoize encodings by node count. For every odd left size, combine all left results with all right results using one new root. Even counts yield no trees. O(n*F_n) output-sensitive time and storage, where F_n is the number of returned trees.",
      "Ghi nhớ mã cây theo số nút. Với mỗi kích thước trái lẻ, ghép mọi kết quả trái với mọi kết quả phải dưới một gốc mới. Số nút chẵn không tạo được cây. Thời gian và bộ nhớ theo đầu ra O(n*F_n), với F_n là số cây trả về.",
    ),
    "tree-encoding-set-v1",
  ),
  p(
    "find-bottom-left-tree-value",
    "Giá trị ngoài cùng bên trái ở tầng sâu nhất",
    t(
      "Input {tree}, a nonempty binary tree. Return the value of the leftmost node on the deepest occupied level. Leftmost refers to tree position, not the smallest numeric value or ID.",
      "Đầu vào {tree}, một cây nhị phân không rỗng. Trả giá trị của nút ngoài cùng bên trái ở tầng sâu nhất có nút. Bên trái nói về vị trí trong cây, không phải giá trị số hoặc ID nhỏ nhất.",
    ),
    treeConstraints("At least one node is present.", "Cây có ít nhất một nút."),
    [
      {
        input: {
          tree: tree(0, [
            [0, 8, 1, 2],
            [1, 2, null, null],
            [2, 5, 3, 4],
            [3, 9, null, null],
            [4, 1, null, null],
          ]),
        },
        output: 9,
      },
      { input: { tree: tree(7, [[7, -4, null, null]]) }, output: -4 },
      {
        input: {
          tree: tree(1, [
            [1, 6, null, 2],
            [2, 3, null, 3],
            [3, 7, null, null],
          ]),
        },
        output: 7,
      },
    ],
    t(
      "Track the first actual node at each level, including levels with gaps.",
      "Theo dõi nút thực đầu tiên ở mỗi tầng, kể cả tầng có chỗ trống.",
    ),
    t(
      "Traverse breadth-first, enqueueing left before right. Save the first node's value for each level; the final saved value is the answer. O(n) time, O(n) ID lookup storage, and O(n) retained queue storage.",
      "Duyệt theo chiều rộng, đưa con trái vào hàng đợi trước con phải. Lưu giá trị nút đầu mỗi tầng; giá trị lưu cuối cùng là đáp án. Thời gian O(n), bảng tra ID O(n), mảng hàng đợi giữ O(n) phần tử.",
    ),
  ),
  p(
    "trim-a-binary-search-tree",
    "Cắt cây tìm kiếm theo khoảng giá trị",
    t(
      "Input {tree,low,high}, where tree is a strict BST. Remove every node whose value is outside the inclusive interval [low,high]. Retain every in-range node with its original ID and value, reconnecting surviving descendants to preserve the BST's ancestor order. Return the resulting flat tree; its root may change or become null. Node-array order is arbitrary.",
      "Đầu vào {tree,low,high}, trong đó tree là BST nghiêm ngặt. Xóa mọi nút có giá trị ngoài đoạn đóng [low,high]. Giữ mọi nút trong đoạn với ID và giá trị ban đầu, nối lại hậu duệ còn giữ để bảo toàn thứ tự tổ tiên của BST. Trả cây phẳng kết quả; gốc có thể đổi hoặc thành null. Thứ tự mảng nút tùy ý.",
    ),
    treeConstraints(
      "The tree satisfies strict BST ordering. low and high are integers -1000000..1000000 with low<=high.",
      "Cây thỏa thứ tự BST nghiêm ngặt. low và high là số nguyên -1000000..1000000, low<=high.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 5, 1, 2],
            [1, 2, null, 3],
            [2, 8, 4, 5],
            [3, 4, null, null],
            [4, 6, null, null],
            [5, 9, null, null],
          ]),
          low: 4,
          high: 8,
        },
        output: tree(0, [
          [0, 5, 3, 2],
          [2, 8, 4, null],
          [3, 4, null, null],
          [4, 6, null, null],
        ]),
      },
      {
        input: { tree: tree(6, [[6, 2, null, null]]), low: 2, high: 2 },
        output: tree(6, [[6, 2, null, null]]),
      },
      {
        input: { tree: tree(4, [[4, -3, null, null]]), low: 0, high: 5 },
        output: empty,
      },
    ],
    t(
      "If a root is too small, its whole left subtree is also too small; continue from its right.",
      "Nếu gốc quá nhỏ, toàn bộ cây con trái cũng quá nhỏ; tiếp tục từ cây phải.",
    ),
    t(
      "Recursively replace an out-of-range root with the trimmed eligible child. For an in-range root, trim both children and retain the node. O(n) worst-case time, O(n) ID lookup storage, and O(h) traversal space plus output storage.",
      "Thay gốc ngoài đoạn bằng cây con có thể phù hợp sau khi cắt. Với gốc trong đoạn, cắt cả hai con rồi giữ nút. Trường hợp xấu nhất mất O(n) thời gian, bảng tra ID O(n), bộ nhớ duyệt O(h) cộng phần lưu đầu ra.",
    ),
    "binary-tree-preserved-ids-v1",
  ),
  p(
    "binary-search-tree-iterator",
    "Bộ lặp cây tìm kiếm nhị phân",
    t(
      "Input {tree,operations} initializes an iterator over a strict BST's values in increasing order. 'hasNext' returns whether another value remains without moving the iterator. 'next' returns and consumes the next value, or null if exhausted. Return one result per operation. Repeated hasNext calls must not skip values.",
      "Đầu vào {tree,operations} khởi tạo bộ lặp qua các giá trị BST nghiêm ngặt theo thứ tự tăng. 'hasNext' trả liệu còn giá trị kế tiếp mà không di chuyển bộ lặp. 'next' trả rồi tiêu thụ giá trị kế tiếp, hoặc null nếu đã hết. Trả một kết quả cho mỗi lệnh. Gọi hasNext nhiều lần không được bỏ qua giá trị.",
    ),
    treeConstraints(
      "The tree satisfies strict BST ordering. operations has 0..1000 entries, each 'next' or 'hasNext'. Aim for O(h) iterator state and amortized O(1) next.",
      "Cây thỏa thứ tự BST nghiêm ngặt. operations có 0..1000 phần tử, mỗi phần tử là 'next' hoặc 'hasNext'. Mục tiêu là trạng thái O(h) và thời gian trung bình gộp O(1) cho next.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 5, 1, 2],
            [1, 2, null, null],
            [2, 9, null, null],
          ]),
          operations: [
            "hasNext",
            "next",
            "hasNext",
            "next",
            "next",
            "next",
            "hasNext",
          ],
        },
        output: [true, 2, true, 5, 9, null, false],
      },
      {
        input: { tree: empty, operations: ["hasNext", "next"] },
        output: [false, null],
      },
      {
        input: {
          tree: tree(8, [[8, -7, null, null]]),
          operations: ["hasNext", "hasNext", "next"],
        },
        output: [true, true, -7],
      },
    ],
    t(
      "Keep only the path to the next inorder node, rather than flattening the whole tree.",
      "Chỉ giữ đường tới nút kế tiếp theo thứ tự giữa, thay vì trải phẳng toàn cây.",
    ),
    t(
      "Push the root's left spine. next pops one node, then pushes the left spine of its right child; hasNext checks whether the stack is empty. Each node is pushed and popped at most once. Build the flat tree ID lookup in O(n) first. The iterator then uses O(h) initialization/state, O(1) hasNext and amortized O(1) next across traversal.",
      "Đưa đường đi trái từ gốc vào ngăn xếp. next lấy một nút rồi đưa đường đi trái từ con phải của nó vào; hasNext kiểm tra ngăn xếp còn phần tử không. Mỗi nút được thêm và lấy tối đa một lần. Lập bảng tra ID cây phẳng trong O(n) trước. Sau đó bộ lặp có khởi tạo và trạng thái O(h), hasNext O(1), next trung bình gộp O(1) qua lượt duyệt.",
    ),
  ),
  p(
    "convert-bst-to-greater-tree",
    "Đổi giá trị BST thành tổng các giá trị lớn hơn hoặc bằng",
    t(
      "Input {tree}, a strict BST. Replace each node's value with the sum of all original values greater than or equal to that node's original value. Return [id,newValue] pairs sorted by increasing ID; these pairs describe the converted tree while all edges and IDs stay the same. Use original values for every sum, including negative values. Empty input returns [].",
      "Đầu vào {tree}, một BST nghiêm ngặt. Thay giá trị mỗi nút bằng tổng mọi giá trị ban đầu lớn hơn hoặc bằng giá trị ban đầu của nút đó. Trả các cặp [id,giáTrịMới] theo ID tăng dần; các cặp mô tả cây sau khi đổi, còn cạnh và ID giữ nguyên. Mọi tổng đều dùng giá trị ban đầu, gồm cả số âm. Cây rỗng trả [].",
    ),
    treeConstraints(
      "The tree satisfies strict BST ordering. Every sum is in -1000000000..1000000000.",
      "Cây thỏa thứ tự BST nghiêm ngặt. Mọi tổng nằm trong -1000000000..1000000000.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, 2, 1, 2],
            [1, -1, null, null],
            [2, 4, null, null],
          ]),
        },
        output: [
          [0, 6],
          [1, 5],
          [2, 4],
        ],
      },
      { input: { tree: empty }, output: [] },
      { input: { tree: tree(8, [[8, -3, null, null]]) }, output: [[8, -3]] },
    ],
    t(
      "Reverse inorder visits the largest original values first.",
      "Duyệt giữa đảo ngược thăm các giá trị ban đầu lớn nhất trước.",
    ),
    t(
      "Visit right, node, left and maintain a running sum. Record that sum for the node's ID, then order the output pairs by ID. Traversal costs O(n); sorting costs O(n log n), with O(n) output and ID lookup storage and O(h) traversal space.",
      "Duyệt phải, nút, trái và giữ tổng đang cộng. Ghi tổng cho ID của nút rồi sắp các cặp theo ID. Duyệt mất O(n), sắp xếp mất O(n log n); lưu đầu ra và bảng tra ID O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "binary-tree-maximum-path-sum",
    "Tổng đường đi lớn nhất trong cây nhị phân",
    t(
      "Input {tree}, a nonempty binary tree. A path is a nonempty sequence of distinct nodes joined by parent-child edges; it may start and end anywhere and need not include the root. Return the largest sum of values on a path. Negative results are valid; an empty path is forbidden.",
      "Đầu vào {tree}, một cây nhị phân không rỗng. Đường đi là dãy không rỗng các nút khác nhau nối bởi cạnh cha-con; có thể bắt đầu và kết thúc ở bất kỳ đâu, không cần qua gốc. Trả tổng giá trị lớn nhất trên một đường đi. Kết quả âm vẫn hợp lệ; không được chọn đường rỗng.",
    ),
    treeConstraints(
      "At least one node is present. Every path sum is in -1000000000..1000000000.",
      "Có ít nhất một nút. Mọi tổng đường đi nằm trong -1000000000..1000000000.",
    ),
    [
      {
        input: {
          tree: tree(0, [
            [0, -4, 1, 2],
            [1, -9, null, null],
            [2, -2, null, null],
          ]),
        },
        output: -2,
      },
      {
        input: {
          tree: tree(8, [
            [8, 2, 6, 7],
            [6, 3, null, null],
            [7, 5, null, null],
          ]),
        },
        output: 10,
      },
      {
        input: {
          tree: tree(0, [
            [0, -8, 1, 2],
            [1, 4, null, 3],
            [2, 6, null, null],
            [3, 7, null, null],
          ]),
        },
        output: 11,
      },
    ],
    t(
      "A path passed upward can use only one child; a completed path through a node may use both.",
      "Đường truyền lên cha chỉ dùng được một con; đường hoàn chỉnh qua nút có thể dùng cả hai.",
    ),
    t(
      "Compute each node's best downward gain, discarding negative child gains. Update a global answer with value+leftGain+rightGain; return value+max(leftGain,rightGain) upward. Initialize the answer from a real node. O(n) time, O(n) ID lookup storage, and O(h) traversal space.",
      "Tính phần lợi lớn nhất đi xuống từ mỗi nút, bỏ phần lợi âm của con. Cập nhật đáp án toàn cục bằng giáTrị+lợiTrái+lợiPhải; truyền lên giáTrị+max(lợiTrái,lợiPhải). Khởi tạo đáp án từ một nút thực. Thời gian O(n), bảng tra ID O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "serialize-and-deserialize-binary-tree",
    "Mã hóa và giải mã cây nhị phân",
    t(
      "Input is {op:'encode',tree}, {op:'decode',encoded}, or {op:'roundtrip',tree}. The codec's string is 'T1|' followed by the preorder encoding described below. encode returns {ok:true,encoded}. decode returns {ok:true,tree}, assigning IDs 0..n-1 in preorder and listing nodes in that order. roundtrip encodes then decodes and returns {ok:true,encoded,tree}. Malformed encodings return {ok:false,error:'INVALID_ENCODING'}; do not throw. IDs from the source tree are not encoded. " +
        encodingEn,
      "Đầu vào là {op:'encode',tree}, {op:'decode',encoded} hoặc {op:'roundtrip',tree}. Chuỗi mã bắt đầu bằng 'T1|' rồi tới mã thứ tự trước mô tả bên dưới. encode trả {ok:true,encoded}. decode trả {ok:true,tree}, gán ID 0..n-1 theo thứ tự trước và liệt kê nút theo thứ tự đó. roundtrip mã hóa rồi giải mã, trả {ok:true,encoded,tree}. Mã sai trả {ok:false,error:'INVALID_ENCODING'}; không ném lỗi. ID của cây gốc không được đưa vào chuỗi mã. " +
        encodingVi,
    ),
    treeConstraints(
      "encoded has 0..20003 characters. A valid encoding has exactly one completed tree, at most 1000 nodes, and values -1000000..1000000. Missing/extra tokens, wrong prefix, whitespace, leading zeros, -0, plus signs and out-of-range integers are invalid. Input has exactly the keys for its op.",
      "encoded có 0..20003 ký tự. Mã hợp lệ chứa đúng một cây hoàn chỉnh, tối đa 1000 nút, giá trị -1000000..1000000. Thiếu/thừa token, sai tiền tố, khoảng trắng, số 0 thừa ở đầu, -0, dấu cộng và số ngoài giới hạn đều sai. Đầu vào chỉ có đúng các khóa cho op tương ứng.",
    ),
    [
      {
        input: {
          op: "encode",
          tree: tree(10, [
            [10, -2, 7, null],
            [7, 5, null, null],
          ]),
        },
        output: { ok: true, encoded: "T1|-2,5,#,#,#" },
      },
      {
        input: { op: "decode", encoded: "T1|8,#,9,#,#" },
        output: {
          ok: true,
          tree: tree(0, [
            [0, 8, null, 1],
            [1, 9, null, null],
          ]),
        },
      },
      {
        input: { op: "roundtrip", tree: empty },
        output: { ok: true, encoded: "T1|#", tree: empty },
      },
      {
        input: { op: "decode", encoded: "T1|1,#" },
        output: { ok: false, error: "INVALID_ENCODING" },
      },
    ],
    t(
      "Each real node consumes one pending slot and creates two child slots; null consumes one without adding slots.",
      "Mỗi nút thực dùng một vị trí chờ và tạo hai vị trí con; null dùng một vị trí mà không tạo thêm.",
    ),
    t(
      "Encode with a preorder stack including nulls. Decode by filling pending child slots, validating every token and the final slot count. Assign IDs as real nodes are read; reject incomplete or trailing data. O(n) time in the number of tokens plus string length, and O(n) output/state space.",
      "Mã hóa bằng ngăn xếp thứ tự trước gồm cả null. Giải mã bằng cách điền các vị trí con đang chờ, kiểm tra từng token và số vị trí cuối cùng. Gán ID khi đọc nút thực; từ chối dữ liệu thiếu hoặc thừa ở cuối. Thời gian O(n) theo số token cộng độ dài chuỗi, bộ nhớ đầu ra và trạng thái O(n).",
    ),
  ),
];
