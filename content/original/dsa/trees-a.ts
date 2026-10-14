import { algorithmProblem as p, text as t } from "./schema";
// Independently authored flat-tree JSON contracts. Unpublished; no runtime qualification.
const flatConstraints = (en: string, vi: string) =>
  t(
    en +
      " Each flat binary tree is {root,nodes}; each node is {id,value,left,right}. IDs are unique integers 0..999, root/child links are existing IDs or null, and input node values are integers in [-1000000,1000000]. There are at most 1000 nodes. Every nonroot has exactly one parent; every node is reachable from root without a cycle. root=null exactly for the empty tree. Node-array order has no structural meaning. Objects contain only the stated fields.",
    vi +
      " Mỗi cây nhị phân phẳng có dạng {root,nodes}; mỗi nút là {id,value,left,right}. ID nguyên khác nhau trong 0..999; root và liên kết con là ID tồn tại hoặc null; giá trị nút đầu vào là số nguyên trong [-1000000,1000000]. Có tối đa 1000 nút. Mỗi nút khác gốc có đúng một cha; từ gốc đi tới mọi nút, không chu trình. root=null khi và chỉ khi cây rỗng. Thứ tự mảng nodes không quyết định cấu trúc. Đối tượng chỉ có các trường đã nêu.",
  );
export const treesA = [
  p(
    "binary-tree-inorder-traversal",
    "Duyệt cây theo thứ tự giữa",
    t(
      "Input a tree. Return its node values in left subtree, node, right subtree order. Follow child links, not node-table order. Empty input returns [].",
      "Đầu vào là một cây. Trả các giá trị theo thứ tự cây con trái, nút hiện tại, cây con phải. Duyệt theo liên kết con, không theo thứ tự bảng nút. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [-1, 3, 5, 8],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 8,
          nodes: [{ id: 8, value: 4, left: null, right: null }],
        },
        output: [4],
      },
    ],
    t(
      "Use an explicit stack to remember the next unfinished subtree.",
      "Dùng ngăn xếp để nhớ cây con chưa duyệt tiếp theo.",
    ),
    t(
      "Traverse each node once with an explicit stack and emit its value at the specified visit stage. O(n) time and O(h) traversal space, plus O(n) output.",
      "Dùng ngăn xếp duyệt mỗi nút một lần, ghi giá trị ở đúng giai đoạn theo thứ tự yêu cầu. Thời gian O(n), bộ nhớ duyệt O(h), kết quả O(n).",
    ),
  ),
  p(
    "binary-tree-preorder-traversal",
    "Duyệt cây theo thứ tự trước",
    t(
      "Input a tree. Return its node values in node, left subtree, right subtree order. Follow child links, not node-table order. Empty input returns [].",
      "Đầu vào là một cây. Trả các giá trị theo thứ tự nút hiện tại, cây con trái, cây con phải. Duyệt theo liên kết con, không theo thứ tự bảng nút. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [5, -1, 3, 8],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 8,
          nodes: [{ id: 8, value: 4, left: null, right: null }],
        },
        output: [4],
      },
    ],
    t(
      "Use an explicit stack to remember the next unfinished subtree.",
      "Dùng ngăn xếp để nhớ cây con chưa duyệt tiếp theo.",
    ),
    t(
      "Traverse each node once with an explicit stack and emit its value at the specified visit stage. O(n) time and O(h) traversal space, plus O(n) output.",
      "Dùng ngăn xếp duyệt mỗi nút một lần, ghi giá trị ở đúng giai đoạn theo thứ tự yêu cầu. Thời gian O(n), bộ nhớ duyệt O(h), kết quả O(n).",
    ),
  ),
  p(
    "binary-tree-postorder-traversal",
    "Duyệt cây theo thứ tự sau",
    t(
      "Input a tree. Return its node values in left subtree, right subtree, node order. Follow child links, not node-table order. Empty input returns [].",
      "Đầu vào là một cây. Trả các giá trị theo thứ tự cây con trái, cây con phải, nút hiện tại. Duyệt theo liên kết con, không theo thứ tự bảng nút. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [3, -1, 8, 5],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 8,
          nodes: [{ id: 8, value: 4, left: null, right: null }],
        },
        output: [4],
      },
    ],
    t(
      "Use an explicit stack to remember the next unfinished subtree.",
      "Dùng ngăn xếp để nhớ cây con chưa duyệt tiếp theo.",
    ),
    t(
      "Traverse each node once with an explicit stack and emit its value at the specified visit stage. O(n) time and O(h) traversal space, plus O(n) output.",
      "Dùng ngăn xếp duyệt mỗi nút một lần, ghi giá trị ở đúng giai đoạn theo thứ tự yêu cầu. Thời gian O(n), bộ nhớ duyệt O(h), kết quả O(n).",
    ),
  ),
  p(
    "invert-binary-tree",
    "Đảo trái phải của cây",
    t(
      "Input a tree. Return its mirror by swapping the left and right child of every node. Preserve each node ID and value and preserve root. Return the node table sorted by ascending ID; do not modify the input.",
      "Đầu vào là một cây. Trả cây đối xứng qua việc đổi con trái và con phải ở mọi nút. Giữ ID, giá trị và gốc. Bảng nút kết quả sắp theo ID tăng dần; không sửa đầu vào.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: {
          root: 10,
          nodes: [
            { id: 2, value: -1, left: 4, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
            { id: 10, value: 5, left: 9, right: 2 },
          ],
        },
      },
      { input: { root: null, nodes: [] }, output: { root: null, nodes: [] } },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 2, left: null, right: 1 },
            { id: 1, value: -4, left: null, right: null },
          ],
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 2, left: 1, right: null },
            { id: 1, value: -4, left: null, right: null },
          ],
        },
      },
    ],
    t(
      "Every node can have its two child fields swapped independently.",
      "Có thể đổi hai trường con của từng nút một cách độc lập.",
    ),
    t(
      "Copy each node with left and right exchanged, then sort the new table by ID. O(n log n) time including sorting and O(n) output space.",
      "Sao chép từng nút với left và right đổi chỗ, rồi sắp bảng mới theo ID. Thời gian O(n log n) gồm sắp xếp, bộ nhớ kết quả O(n).",
    ),
  ),
  p(
    "maximum-depth-of-binary-tree",
    "Độ sâu lớn nhất của cây",
    t(
      "Input a tree. Return the number of nodes on the longest path from root to a leaf. A leaf has no children. The empty tree has depth 0; a single node has depth 1.",
      "Đầu vào là một cây. Trả số nút trên đường dài nhất từ gốc đến lá. Lá không có con. Cây rỗng có độ sâu 0; cây một nút có độ sâu 1.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: 3,
      },
      { input: { root: null, nodes: [] }, output: 0 },
      {
        input: {
          root: 8,
          nodes: [{ id: 8, value: 4, left: null, right: null }],
        },
        output: 1,
      },
    ],
    t(
      "Carry the current depth when visiting a child.",
      "Mang theo độ sâu hiện tại khi sang nút con.",
    ),
    t(
      "Depth-first search with (id,depth) stack entries and keep the largest depth. O(n) time and O(h) stack space.",
      "Duyệt theo chiều sâu với các cặp (id,depth) trong ngăn xếp và giữ độ sâu lớn nhất. Thời gian O(n), bộ nhớ ngăn xếp O(h).",
    ),
  ),
  p(
    "diameter-of-binary-tree",
    "Đường kính của cây",
    t(
      "Input a tree. Return the largest number of edges on a simple path between any two nodes. The path need not pass through root. An empty tree or a single node has diameter 0.",
      "Đầu vào là một cây. Trả số cạnh lớn nhất trên một đường đi đơn giữa hai nút bất kỳ. Đường đó không nhất thiết qua gốc. Cây rỗng hoặc một nút có đường kính 0.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: 2 },
            { id: 1, value: 2, left: 3, right: 4 },
            { id: 2, value: 6, left: 5, right: 6 },
            { id: 3, value: 1, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 5, value: 5, left: null, right: null },
            { id: 6, value: 7, left: null, right: null },
          ],
        },
        output: 4,
      },
      { input: { root: null, nodes: [] }, output: 0 },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 2, left: null, right: 1 },
            { id: 1, value: -4, left: null, right: null },
          ],
        },
        output: 1,
      },
    ],
    t(
      "At a node, a path through it can use the deepest branch on each side.",
      "Tại một nút, đường đi qua nó có thể dùng nhánh sâu nhất ở mỗi phía.",
    ),
    t(
      "Postorder-compute subtree heights. Maximize leftHeight+rightHeight over all nodes; heights count nodes, so this sum counts edges of the connecting path. O(n) time and O(n) auxiliary storage.",
      "Tính chiều cao cây con theo thứ tự sau. Lấy lớn nhất của leftHeight+rightHeight ở mọi nút; chiều cao đếm nút nên tổng này đếm cạnh của đường nối. Thời gian O(n), bộ nhớ phụ O(n).",
    ),
  ),
  p(
    "balanced-binary-tree",
    "Kiểm tra cây cân bằng chiều cao",
    t(
      "Input a tree. Return whether every node has left and right subtree heights differing by at most 1. Empty subtrees have height 0, and the empty tree is balanced. Checking only root is insufficient.",
      "Đầu vào là một cây. Trả liệu tại mọi nút, chiều cao hai cây con lệch nhau tối đa 1 hay không. Cây con rỗng có chiều cao 0; cây rỗng cân bằng. Chỉ kiểm tra gốc là chưa đủ.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: true,
      },
      { input: { root: null, nodes: [] }, output: true },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 0, left: 1, right: 4 },
            { id: 1, value: 1, left: 2, right: null },
            { id: 2, value: 2, left: 3, right: null },
            { id: 3, value: 3, left: null, right: null },
            { id: 4, value: 4, left: null, right: 5 },
            { id: 5, value: 5, left: null, right: 6 },
            { id: 6, value: 6, left: null, right: null },
          ],
        },
        output: false,
      },
    ],
    t(
      "Compute each child height before checking its parent.",
      "Tính chiều cao các con trước khi kiểm tra cha.",
    ),
    t(
      "Postorder-compute heights and reject any node with an absolute height difference above 1. O(n) time and O(n) auxiliary storage.",
      "Tính chiều cao theo thứ tự sau; trả false nếu có nút lệch chiều cao quá 1. Thời gian O(n), bộ nhớ phụ O(n).",
    ),
  ),
  p(
    "same-tree",
    "Kiểm tra hai cây giống nhau",
    t(
      "Input {a,b}, two trees. Return whether they have the same left/right shape and equal values at corresponding positions. IDs and node-table order may differ and do not affect equality.",
      "Đầu vào {a,b} gồm hai cây. Trả liệu chúng có cùng cấu trúc trái/phải và giá trị bằng nhau ở các vị trí tương ứng hay không. ID và thứ tự bảng nút có thể khác, không ảnh hưởng kết quả.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          a: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          b: {
            root: 30,
            nodes: [
              { id: 30, value: 5, left: 22, right: 29 },
              { id: 22, value: -1, left: null, right: 24 },
              { id: 24, value: 3, left: null, right: null },
              { id: 29, value: 8, left: null, right: null },
            ],
          },
        },
        output: true,
      },
      {
        input: {
          a: { root: null, nodes: [] },
          b: { root: 8, nodes: [{ id: 8, value: 4, left: null, right: null }] },
        },
        output: false,
      },
      {
        input: {
          a: {
            root: 0,
            nodes: [
              { id: 0, value: 1, left: 1, right: null },
              { id: 1, value: 2, left: null, right: null },
            ],
          },
          b: {
            root: 0,
            nodes: [
              { id: 0, value: 1, left: null, right: 1 },
              { id: 1, value: 2, left: null, right: null },
            ],
          },
        },
        output: false,
      },
    ],
    t(
      "Compare corresponding null positions as carefully as values.",
      "So sánh các vị trí null tương ứng kỹ như so sánh giá trị.",
    ),
    t(
      "Walk paired node references. Reject a null/non-null mismatch or unequal values; otherwise compare both corresponding children. O(n+m) time and O(h) traversal space.",
      "Duyệt các cặp tham chiếu nút. Nếu một bên null hoặc giá trị khác nhau thì trả false; nếu không, so sánh hai cặp con tương ứng. Thời gian O(n+m), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "subtree-of-another-tree",
    "Kiểm tra một cây con đầy đủ",
    t(
      "Input {tree,subtree}. Return whether some node of tree roots a subtree with exactly the same values and left/right shape as subtree, ignoring IDs. The empty subtree is a subtree of every tree. A nonempty subtree cannot occur in an empty tree.",
      "Đầu vào {tree,subtree}. Trả liệu tại một nút của tree có cây con giống hoàn toàn subtree về giá trị và cấu trúc trái/phải, không xét ID. Cây con rỗng thuộc mọi cây. Cây con không rỗng không thể thuộc cây rỗng.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          subtree: {
            root: 2,
            nodes: [
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
            ],
          },
        },
        output: true,
      },
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          subtree: { root: null, nodes: [] },
        },
        output: true,
      },
      {
        input: {
          tree: {
            root: 0,
            nodes: [
              { id: 0, value: 1, left: 1, right: null },
              { id: 1, value: 2, left: null, right: null },
            ],
          },
          subtree: {
            root: 0,
            nodes: [
              { id: 0, value: 1, left: null, right: 1 },
              { id: 1, value: 2, left: null, right: null },
            ],
          },
        },
        output: false,
      },
    ],
    t(
      "Include null markers when serializing shape so equal values alone cannot create a false match.",
      "Thêm dấu null khi biểu diễn cấu trúc để các giá trị giống nhau không tạo kết quả sai.",
    ),
    t(
      "Serialize preorder values with distinct null tokens and use linear-time token pattern matching. A complete subtree forms one contiguous token segment. O(n+m) time and O(n+m) space.",
      "Biểu diễn thứ tự trước bằng giá trị và token null riêng, rồi tìm mẫu token trong thời gian tuyến tính. Mỗi cây con đầy đủ tạo một đoạn token liên tiếp. Thời gian và bộ nhớ O(n+m).",
    ),
  ),
  p(
    "convert-sorted-array-to-binary-search-tree",
    "Dựng cây tìm kiếm cân bằng từ mảng đã sắp",
    t(
      "Input {values}, a strictly increasing integer array. Return any height-balanced binary search tree containing exactly those values. At every node all left values must be smaller and all right values larger; child subtree heights differ by at most 1 at every node. Empty input returns the empty tree. Output is a flat tree {root,nodes} using the shared node format. IDs may be any distinct integers 0..999 and the node array may be in any order. Only shape and values required by the task matter; do not assume one construction algorithm.",
      "Đầu vào {values} là mảng số nguyên tăng nghiêm ngặt. Trả một cây tìm kiếm nhị phân cân bằng chiều cao chứa đúng các giá trị đó. Tại mọi nút, mọi số bên trái nhỏ hơn và bên phải lớn hơn; chiều cao hai cây con lệch tối đa 1 tại mọi nút. Mảng rỗng trả cây rỗng. Kết quả là cây phẳng {root,nodes} theo dạng nút chung. ID có thể là các số nguyên khác nhau bất kỳ trong 0..999; bảng nút có thể theo thứ tự bất kỳ. Chỉ cấu trúc và giá trị theo yêu cầu được xét; không giả định một thuật toán dựng duy nhất.",
    ),
    flatConstraints(
      "values has 0..1000 integers in [-1000000,1000000], strictly increasing. The output must be connected, acyclic, globally ordered as a BST and balanced at every node.",
      "values có 0..1000 số nguyên trong [-1000000,1000000], tăng nghiêm ngặt. Kết quả phải liên thông, không chu trình, đúng thứ tự BST trên toàn cây và cân bằng tại mọi nút.",
    ),
    [
      {
        input: { values: [-5, -1, 4] },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: -1, left: 1, right: 2 },
            { id: 1, value: -5, left: null, right: null },
            { id: 2, value: 4, left: null, right: null },
          ],
        },
      },
      { input: { values: [] }, output: { root: null, nodes: [] } },
      {
        input: { values: [0, 2] },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 2, left: 1, right: null },
            { id: 1, value: 0, left: null, right: null },
          ],
        },
      },
    ],
    t(
      "Choosing a middle value leaves nearly equal numbers on both sides.",
      "Chọn một số ở giữa sẽ để lại hai phía có số phần tử gần bằng nhau.",
    ),
    t(
      "Recursively choose a middle value for each sorted interval, linking its two recursively built subtrees. Either middle is valid for even length. O(n) time, O(log n) traversal space, O(n) output.",
      "Chọn một giá trị giữa cho từng đoạn đã sắp, nối với hai cây con dựng từ hai phía. Đoạn chẵn có thể chọn một trong hai số giữa. Thời gian O(n), bộ nhớ duyệt O(log n), kết quả O(n).",
    ),
    "balanced-bst-from-sorted-v1",
  ),
  p(
    "merge-two-binary-trees",
    "Cộng hai cây theo vị trí",
    t(
      "Input {a,b}, two trees. Overlay their root positions. At a position present in both, add the values; where only one exists, retain its value and descendants. Return a new tree with IDs assigned 0,1,... in breadth-first left-to-right order and the node table in that order. Empty plus empty stays empty. Sum values may reach +/-2000000.",
      "Đầu vào {a,b} gồm hai cây. Chồng hai gốc lên nhau. Ở vị trí cả hai cùng có, cộng giá trị; nơi chỉ một cây có thì giữ giá trị và các nút con. Trả cây mới có ID 0,1,... theo tầng từ trái sang phải, bảng nút theo cùng thứ tự. Hai cây rỗng vẫn cho cây rỗng. Giá trị tổng có thể đến +/-2000000.",
    ),
    flatConstraints(
      "The shared flat binary-tree rules apply to a and b individually. Their combined node count is at most 1000; input values are in [-1000000,1000000], output sums in [-2000000,2000000].",
      "Quy tắc cây nhị phân phẳng chung áp dụng riêng cho a và b. Tổng số nút đầu vào tối đa 1000; giá trị vào trong [-1000000,1000000], tổng ra trong [-2000000,2000000].",
    ),
    [
      {
        input: {
          a: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          b: { root: 8, nodes: [{ id: 8, value: 4, left: null, right: null }] },
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 9, left: 1, right: 2 },
            { id: 1, value: -1, left: null, right: 3 },
            { id: 2, value: 8, left: null, right: null },
            { id: 3, value: 3, left: null, right: null },
          ],
        },
      },
      {
        input: {
          a: { root: null, nodes: [] },
          b: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 5, left: 1, right: 2 },
            { id: 1, value: -1, left: null, right: 3 },
            { id: 2, value: 8, left: null, right: null },
            { id: 3, value: 3, left: null, right: null },
          ],
        },
      },
      {
        input: {
          a: { root: 8, nodes: [{ id: 8, value: 4, left: null, right: null }] },
          b: { root: 8, nodes: [{ id: 8, value: 4, left: null, right: null }] },
        },
        output: {
          root: 0,
          nodes: [{ id: 0, value: 8, left: null, right: null }],
        },
      },
    ],
    t(
      "Process pairs of positions; a missing side contributes zero without removing the other shape.",
      "Xử lý từng cặp vị trí; phía thiếu đóng góp 0 nhưng không làm mất cấu trúc phía còn lại.",
    ),
    t(
      "Queue paired references in breadth-first order. Create each result node from their summed values and enqueue existing left/right position pairs. O(n+m) time and O(n+m) output/queue space.",
      "Xếp các cặp tham chiếu vào hàng đợi theo tầng. Tạo nút kết quả bằng tổng giá trị rồi đưa các cặp vị trí con trái/phải còn tồn tại vào hàng đợi. Thời gian và bộ nhớ kết quả/hàng đợi O(n+m).",
    ),
  ),
  p(
    "path-sum",
    "Kiểm tra tổng đường từ gốc đến lá",
    t(
      "Input {tree,target}. Return whether a path starting at root and ending at a leaf has node values summing exactly to target. A partial path ending at an internal node does not count. The empty tree has no such path, even when target is zero.",
      "Đầu vào {tree,target}. Trả liệu có đường bắt đầu ở gốc và kết thúc tại lá với tổng giá trị đúng bằng target hay không. Đường kết thúc ở nút trong không được tính. Cây rỗng không có đường như vậy, kể cả target bằng 0.",
    ),
    flatConstraints(
      "The shared flat tree rules apply. target is an integer in [-1000000000,1000000000]; every path sum fits exactly in a safe JSON integer.",
      "Áp dụng quy tắc cây phẳng chung. target nguyên trong [-1000000000,1000000000]; mọi tổng đường đi nằm trong khoảng số nguyên JSON chính xác.",
    ),
    [
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          target: 7,
        },
        output: true,
      },
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          target: 4,
        },
        output: false,
      },
      { input: { tree: { root: null, nodes: [] }, target: 0 }, output: false },
    ],
    t(
      "Carry the running sum, but test it only at leaves.",
      "Mang theo tổng hiện tại nhưng chỉ kiểm tra tại lá.",
    ),
    t(
      "Depth-first search with each path sum. Return true on a leaf whose sum equals target. O(n) time and O(h) traversal space.",
      "Duyệt chiều sâu cùng tổng từng đường. Trả true khi gặp lá có tổng bằng target. Thời gian O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "construct-string-from-binary-tree",
    "Viết cây thành chuỗi ngoặc",
    t(
      'Input a tree. Return its preorder parenthesized form. A node starts with its decimal value. Append (leftForm) when it has a left child or a right child; append (rightForm) only when it has a right child. Thus a missing left child before an existing right child is written (). Leaves have no parentheses. Empty input returns "".',
      'Đầu vào là một cây. Trả chuỗi ngoặc theo thứ tự trước. Mỗi nút bắt đầu bằng giá trị thập phân. Thêm (leftForm) khi có con trái hoặc con phải; chỉ thêm (rightForm) khi có con phải. Vì vậy, thiếu con trái nhưng có con phải phải ghi (). Lá không có ngoặc. Cây rỗng trả "".',
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: "5(-1()(3))(8)",
      },
      { input: { root: null, nodes: [] }, output: "" },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 2, left: null, right: 1 },
            { id: 1, value: -4, left: null, right: null },
          ],
        },
        output: "2()(-4)",
      },
    ],
    t(
      "The empty left pair is necessary to distinguish a right-only child from a left-only child.",
      "Cặp ngoặc trái rỗng giúp phân biệt chỉ có con phải với chỉ có con trái.",
    ),
    t(
      "Use an explicit event stack to emit values, opening/closing parentheses and child visits in order. Join emitted pieces once. O(n+outputLength) time and O(n) event/output storage.",
      "Dùng ngăn xếp sự kiện để ghi giá trị, ngoặc mở/đóng và lượt duyệt con đúng thứ tự; ghép các phần một lần. Thời gian O(n+độ dài kết quả), bộ nhớ sự kiện và kết quả O(n).",
    ),
  ),
  p(
    "lowest-common-ancestor-of-a-binary-search-tree",
    "Tổ tiên chung gần nhất trong BST",
    t(
      "Input {tree,p,q}, a strict binary search tree and two existing node IDs, possibly the same ID. Return the ID of their lowest common ancestor: the deepest node that is an ancestor of both, counting a node as its own ancestor. Use IDs to select the nodes and values to exploit BST order.",
      "Đầu vào {tree,p,q} gồm cây tìm kiếm nhị phân nghiêm ngặt và hai ID đang có, có thể giống nhau. Trả ID tổ tiên chung gần nhất: nút sâu nhất là tổ tiên của cả hai, tính mỗi nút là tổ tiên của chính nó. Dùng ID để chọn nút và giá trị để tận dụng thứ tự BST.",
    ),
    flatConstraints(
      "The shared flat rules apply with 1..1000 nodes and distinct values. Every node obeys global strict BST bounds, not just comparisons with immediate children. p and q are valid node IDs.",
      "Áp dụng quy tắc cây phẳng với 1..1000 nút và giá trị khác nhau. Mỗi nút thỏa cận BST nghiêm ngặt trên toàn cây, không chỉ so với con trực tiếp. p và q là ID hợp lệ.",
    ),
    [
      {
        input: {
          tree: {
            root: 0,
            nodes: [
              { id: 0, value: 4, left: 1, right: 2 },
              { id: 1, value: 2, left: 3, right: 4 },
              { id: 2, value: 6, left: 5, right: 6 },
              { id: 3, value: 1, left: null, right: null },
              { id: 4, value: 3, left: null, right: null },
              { id: 5, value: 5, left: null, right: null },
              { id: 6, value: 7, left: null, right: null },
            ],
          },
          p: 3,
          q: 4,
        },
        output: 1,
      },
      {
        input: {
          tree: {
            root: 0,
            nodes: [
              { id: 0, value: 4, left: 1, right: 2 },
              { id: 1, value: 2, left: 3, right: 4 },
              { id: 2, value: 6, left: 5, right: 6 },
              { id: 3, value: 1, left: null, right: null },
              { id: 4, value: 3, left: null, right: null },
              { id: 5, value: 5, left: null, right: null },
              { id: 6, value: 7, left: null, right: null },
            ],
          },
          p: 1,
          q: 6,
        },
        output: 0,
      },
      {
        input: {
          tree: {
            root: 0,
            nodes: [
              { id: 0, value: 4, left: 1, right: 2 },
              { id: 1, value: 2, left: 3, right: 4 },
              { id: 2, value: 6, left: 5, right: 6 },
              { id: 3, value: 1, left: null, right: null },
              { id: 4, value: 3, left: null, right: null },
              { id: 5, value: 5, left: null, right: null },
              { id: 6, value: 7, left: null, right: null },
            ],
          },
          p: 2,
          q: 2,
        },
        output: 2,
      },
    ],
    t(
      "If both target values lie strictly on one side of the current value, move to that child.",
      "Nếu cả hai giá trị cần tìm nằm hẳn cùng một phía của nút hiện tại, sang con phía đó.",
    ),
    t(
      "Look up p and q values, then descend from root while both are smaller or both larger. The first split or equality is the answer. O(n) map preparation, O(h) search, O(n) storage.",
      "Tra giá trị của p và q, rồi từ gốc đi xuống khi cả hai cùng nhỏ hơn hoặc cùng lớn hơn. Nút đầu tiên tách hai phía hoặc bằng một giá trị là đáp án. Chuẩn bị map O(n), tìm O(h), bộ nhớ O(n).",
    ),
  ),
  p(
    "insert-into-a-binary-search-tree",
    "Thêm một giá trị vào BST",
    t(
      "Input {tree,value}, where tree is a strict BST and value is absent. Return any valid strict BST containing every original value and the new value exactly once. Rebalancing and fresh IDs are allowed; no one output shape is required. Output is a flat tree {root,nodes} using the shared node format. IDs may be any distinct integers 0..999 and the node array may be in any order. Only shape and values required by the task matter; do not assume one construction algorithm.",
      "Đầu vào {tree,value}, tree là BST nghiêm ngặt và chưa có value. Trả một BST nghiêm ngặt hợp lệ chứa mỗi giá trị cũ và giá trị mới đúng một lần. Có thể cân bằng lại và gán ID mới; không bắt buộc một cấu trúc duy nhất. Kết quả là cây phẳng {root,nodes} theo dạng nút chung. ID có thể là các số nguyên khác nhau bất kỳ trong 0..999; bảng nút có thể theo thứ tự bất kỳ. Chỉ cấu trúc và giá trị theo yêu cầu được xét; không giả định một thuật toán dựng duy nhất.",
    ),
    flatConstraints(
      "The shared flat rules apply with 0..999 nodes. Values obey global strict BST bounds. value is an integer in [-1000000,1000000] not already present.",
      "Áp dụng quy tắc cây phẳng với 0..999 nút. Giá trị thỏa cận BST nghiêm ngặt trên toàn cây. value nguyên trong [-1000000,1000000] và chưa có trong cây.",
    ),
    [
      {
        input: {
          tree: {
            root: 8,
            nodes: [{ id: 8, value: 4, left: null, right: null }],
          },
          value: 1,
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: null },
            { id: 1, value: 1, left: null, right: null },
          ],
        },
      },
      {
        input: { tree: { root: null, nodes: [] }, value: -2 },
        output: {
          root: 0,
          nodes: [{ id: 0, value: -2, left: null, right: null }],
        },
      },
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          value: 2,
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 3, left: 1, right: 3 },
            { id: 1, value: 2, left: 2, right: null },
            { id: 2, value: -1, left: null, right: null },
            { id: 3, value: 8, left: 4, right: null },
            { id: 4, value: 5, left: null, right: null },
          ],
        },
      },
    ],
    t(
      "An ordinary insertion can descend by value and attach one new leaf.",
      "Có thể thêm theo cách thông thường: đi xuống theo giá trị rồi gắn một lá mới.",
    ),
    t(
      "Copy the input and attach a new value at the first missing child on its search path, using an unused ID. This yields one valid answer; other valid shapes are accepted. O(n+h) time and O(n) output/map space.",
      "Sao chép đầu vào, gắn giá trị mới tại vị trí con trống đầu tiên trên đường tìm kiếm, dùng một ID chưa có. Đây là một đáp án hợp lệ; cấu trúc hợp lệ khác cũng được chấp nhận. Thời gian O(n+h), bộ nhớ kết quả và map O(n).",
    ),
    "bst-insert-v1",
  ),
  p(
    "delete-node-in-a-bst",
    "Xóa một giá trị khỏi BST",
    t(
      "Input {tree,key}, where tree is a strict BST. Return any valid strict BST containing exactly the original values except key. If key is absent, retain the original value set. Rebalancing, fresh IDs and a changed shape are allowed. Empty input stays empty. Output is a flat tree {root,nodes} using the shared node format. IDs may be any distinct integers 0..999 and the node array may be in any order. Only shape and values required by the task matter; do not assume one construction algorithm.",
      "Đầu vào {tree,key}, tree là BST nghiêm ngặt. Trả một BST nghiêm ngặt chứa đúng các giá trị cũ trừ key. Nếu key không có, giữ nguyên tập giá trị. Có thể cân bằng lại, gán ID mới và đổi cấu trúc. Cây rỗng vẫn rỗng. Kết quả là cây phẳng {root,nodes} theo dạng nút chung. ID có thể là các số nguyên khác nhau bất kỳ trong 0..999; bảng nút có thể theo thứ tự bất kỳ. Chỉ cấu trúc và giá trị theo yêu cầu được xét; không giả định một thuật toán dựng duy nhất.",
    ),
    flatConstraints(
      "The shared flat rules apply with 0..1000 nodes and global strict BST ordering. key is an integer in [-1000000,1000000] and need not be present.",
      "Áp dụng quy tắc cây phẳng với 0..1000 nút và thứ tự BST nghiêm ngặt trên toàn cây. key nguyên trong [-1000000,1000000], không cần đang có.",
    ),
    [
      {
        input: {
          tree: {
            root: 0,
            nodes: [
              { id: 0, value: 4, left: 1, right: 2 },
              { id: 1, value: 2, left: 3, right: 4 },
              { id: 2, value: 6, left: 5, right: 6 },
              { id: 3, value: 1, left: null, right: null },
              { id: 4, value: 3, left: null, right: null },
              { id: 5, value: 5, left: null, right: null },
              { id: 6, value: 7, left: null, right: null },
            ],
          },
          key: 4,
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 5, left: 1, right: 4 },
            { id: 1, value: 2, left: 2, right: 3 },
            { id: 2, value: 1, left: null, right: null },
            { id: 3, value: 3, left: null, right: null },
            { id: 4, value: 7, left: 5, right: null },
            { id: 5, value: 6, left: null, right: null },
          ],
        },
      },
      {
        input: {
          tree: {
            root: 10,
            nodes: [
              { id: 10, value: 5, left: 2, right: 9 },
              { id: 2, value: -1, left: null, right: 4 },
              { id: 4, value: 3, left: null, right: null },
              { id: 9, value: 8, left: null, right: null },
            ],
          },
          key: 99,
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: 5, left: 1, right: 3 },
            { id: 1, value: 3, left: 2, right: null },
            { id: 2, value: -1, left: null, right: null },
            { id: 3, value: 8, left: null, right: null },
          ],
        },
      },
      {
        input: { tree: { root: null, nodes: [] }, key: 4 },
        output: { root: null, nodes: [] },
      },
    ],
    t(
      "For two children, replace the deleted value with an inorder successor, then remove that successor node.",
      "Khi có hai con, thay giá trị cần xóa bằng số kế tiếp theo thứ tự giữa, rồi xóa nút chứa số kế tiếp đó.",
    ),
    t(
      "Descend to key in a copied tree. Splice a zero/one-child node; for two children, copy the smallest right-subtree value and splice its old node. Return only reachable nodes. O(n+h) time and O(n) output/map space.",
      "Đi đến key trong bản sao cây. Nối bỏ nút có 0 hoặc 1 con; nếu có hai con, chép số nhỏ nhất của cây phải rồi nối bỏ nút cũ của số đó. Chỉ trả các nút còn đi đến được. Thời gian O(n+h), bộ nhớ kết quả và map O(n).",
    ),
    "bst-delete-v1",
  ),
  p(
    "binary-tree-level-order-traversal",
    "Duyệt cây theo từng tầng",
    t(
      "Input a tree. Return one array of values per depth, starting at root depth 0. Within each level, values follow left-to-right child order. Empty input returns [].",
      "Đầu vào là một cây. Trả một mảng giá trị cho mỗi độ sâu, bắt đầu ở gốc có độ sâu 0. Trong từng tầng, giá trị theo thứ tự con từ trái sang phải. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [[5], [-1, 8], [3]],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 8,
          nodes: [{ id: 8, value: 4, left: null, right: null }],
        },
        output: [[4]],
      },
    ],
    t(
      "Finish all nodes of the current level before emitting the next level.",
      "Duyệt hết các nút của tầng hiện tại rồi mới ghi tầng sau.",
    ),
    t(
      "Breadth-first search, grouping the current queue slice into one level before enqueuing its children. O(n) time and O(n) queue/output space.",
      "Duyệt theo chiều rộng, nhóm phần hàng đợi của tầng hiện tại trước khi thêm các con. Thời gian O(n), bộ nhớ hàng đợi và kết quả O(n).",
    ),
  ),
  p(
    "binary-tree-right-side-view",
    "Nhìn cây từ bên phải",
    t(
      "Input a tree. Return the value of the rightmost node at each depth, from root downward. Choose by left/right position, not ID or value magnitude. Empty input returns [].",
      "Đầu vào là một cây. Trả giá trị nút ngoài cùng bên phải ở mỗi độ sâu, từ gốc xuống. Chọn theo vị trí trái/phải, không theo ID hay độ lớn giá trị. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [5, 8, 3],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: 2 },
            { id: 1, value: 2, left: 3, right: 4 },
            { id: 2, value: 6, left: 5, right: 6 },
            { id: 3, value: 1, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 5, value: 5, left: null, right: null },
            { id: 6, value: 7, left: null, right: null },
          ],
        },
        output: [4, 6, 7],
      },
    ],
    t(
      "The last node in each left-to-right breadth-first level is visible.",
      "Nút cuối của mỗi tầng duyệt từ trái sang phải là nút nhìn thấy.",
    ),
    t(
      "Collect levels using breadth-first search and emit the last value at each level. O(n) time, O(n) queue space and O(h) output.",
      "Duyệt theo chiều rộng, ghi giá trị cuối mỗi tầng. Thời gian O(n), bộ nhớ hàng đợi O(n), kết quả O(h).",
    ),
  ),
  p(
    "minimum-distance-between-bst-nodes",
    "Khoảng cách nhỏ nhất giữa các giá trị BST",
    t(
      "Input a strict BST containing at least two nodes. Return the smallest absolute difference between the values of any two distinct nodes. The nodes need not be directly connected.",
      "Đầu vào là BST nghiêm ngặt có ít nhất hai nút. Trả độ chênh tuyệt đối nhỏ nhất giữa giá trị của hai nút khác nhau bất kỳ. Hai nút không cần nối trực tiếp.",
    ),
    flatConstraints(
      "The shared flat rules apply with 2..1000 nodes and distinct values obeying global strict BST bounds. Differences fit safe JSON integers.",
      "Áp dụng quy tắc cây phẳng với 2..1000 nút và các giá trị khác nhau, thỏa cận BST nghiêm ngặt trên toàn cây. Độ chênh nằm trong khoảng số nguyên JSON chính xác.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: 2,
      },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: 2 },
            { id: 1, value: 2, left: 3, right: 4 },
            { id: 2, value: 6, left: 5, right: 6 },
            { id: 3, value: 1, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 5, value: 5, left: null, right: null },
            { id: 6, value: 7, left: null, right: null },
          ],
        },
        output: 1,
      },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 8, left: 1, right: 2 },
            { id: 1, value: 3, left: null, right: 3 },
            { id: 2, value: 10, left: null, right: null },
            { id: 3, value: 7, left: null, right: null },
          ],
        },
        output: 1,
      },
    ],
    t(
      "Inorder values of a strict BST are sorted; the closest pair is consecutive there.",
      "Giá trị theo thứ tự giữa của BST nghiêm ngặt đã được sắp; cặp gần nhất nằm kề nhau trong dãy đó.",
    ),
    t(
      "Iteratively traverse inorder, comparing each value with the previous value. O(n) time and O(h) traversal space.",
      "Duyệt thứ tự giữa bằng ngăn xếp, so sánh từng giá trị với giá trị trước. Thời gian O(n), bộ nhớ duyệt O(h).",
    ),
  ),
  p(
    "symmetric-tree",
    "Kiểm tra cây đối xứng",
    t(
      "Input a tree. Return whether its left and right sides mirror each other in both shape and corresponding values. IDs do not matter. The empty tree is symmetric.",
      "Đầu vào là một cây. Trả liệu hai phía trái và phải có đối xứng cả về cấu trúc lẫn giá trị tương ứng hay không. Không xét ID. Cây rỗng đối xứng.",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: 2 },
            { id: 1, value: 2, left: 3, right: 4 },
            { id: 2, value: 2, left: 5, right: 6 },
            { id: 3, value: 1, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 5, value: 3, left: null, right: null },
            { id: 6, value: 1, left: null, right: null },
          ],
        },
        output: true,
      },
      { input: { root: null, nodes: [] }, output: true },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 1, left: 1, right: 2 },
            { id: 1, value: 2, left: null, right: 3 },
            { id: 2, value: 2, left: null, right: 4 },
            { id: 3, value: 3, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
          ],
        },
        output: false,
      },
    ],
    t(
      "Compare the left child of one side with the right child of the other side.",
      "So sánh con trái của một phía với con phải của phía kia.",
    ),
    t(
      "Process mirrored pairs, requiring equal values and matching null positions, then compare the crossed child pairs. O(n) time and O(n) pair-queue space.",
      "Xử lý các cặp đối xứng, yêu cầu giá trị bằng nhau và vị trí null khớp, rồi so sánh các cặp con chéo. Thời gian O(n), bộ nhớ hàng đợi cặp O(n).",
    ),
  ),
  p(
    "minimum-time-to-collect-all-apples-in-a-tree",
    "Thời gian hái hết táo rồi về gốc",
    t(
      "Input {n,edges,hasApple}, an undirected tree whose nodes are 0..n-1. Start at node 0, collect every marked apple, and return to node 0. Traversing one edge takes one unit of time. Return the smallest total time. Visiting a marked node collects its apple with no extra time; an apple at root alone costs 0.",
      "Đầu vào {n,edges,hasApple} là cây vô hướng có các nút 0..n-1. Bắt đầu ở nút 0, hái mọi quả táo được đánh dấu rồi quay về nút 0. Đi qua một cạnh mất một đơn vị thời gian. Trả tổng thời gian nhỏ nhất. Đến nút có táo là hái được, không tốn thêm thời gian; chỉ có táo ở gốc thì chi phí 0.",
    ),
    t(
      "n is an integer in [1,1000]; edges has exactly n-1 distinct undirected pairs of different integer endpoints in [0,n-1], with all nodes connected; hasApple has exactly n booleans.",
      "n nguyên trong [1,1000]; edges có đúng n-1 cặp cạnh vô hướng khác nhau, hai đầu nguyên khác nhau trong [0,n-1], mọi nút liên thông; hasApple có đúng n giá trị boolean.",
    ),
    [
      {
        input: {
          n: 4,
          edges: [
            [0, 1],
            [1, 2],
            [1, 3],
          ],
          hasApple: [false, false, true, true],
        },
        output: 6,
      },
      { input: { n: 1, edges: [], hasApple: [true] }, output: 0 },
      {
        input: {
          n: 3,
          edges: [
            [0, 1],
            [1, 2],
          ],
          hasApple: [true, false, false],
        },
        output: 0,
      },
    ],
    t(
      "An edge is needed exactly when its child side contains at least one apple.",
      "Một cạnh cần được đi qua khi phía cây con của nó chứa ít nhất một quả táo.",
    ),
    t(
      "Root the tree at 0, process nodes in reverse traversal order, and propagate whether each subtree needs a visit. Add 2 for every needed parent edge. O(n) time and O(n) space.",
      "Lấy 0 làm gốc, xử lý nút ngược thứ tự duyệt rồi truyền lên việc mỗi cây con có cần ghé hay không. Cộng 2 cho từng cạnh cha cần dùng. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "binary-tree-zigzag-level-order-traversal",
    "Duyệt từng tầng theo đường zích zắc",
    t(
      "Input a tree. Return value arrays by depth. Root level is left-to-right; the next level is right-to-left; keep alternating direction. Child positions remain defined by the original tree. Empty input returns [].",
      "Đầu vào là một cây. Trả mảng giá trị theo độ sâu. Tầng gốc từ trái sang phải; tầng kế từ phải sang trái; tiếp tục đổi chiều luân phiên. Vị trí con vẫn theo cây ban đầu. Cây rỗng trả [].",
    ),
    t(
      "A tree is {root,nodes}; each node is {id,value,left,right}. root/children are an ID or null. IDs are unique integers 0..999; values are integers in [-1000000,1000000]. There are 0..1000 nodes; all references exist, every non-root has exactly one parent, and every node is reached from root without a cycle. Only the empty tree has root=null. Node-table order has no structural meaning.",
      "Cây có dạng {root,nodes}; mỗi nút là {id,value,left,right}. root và các con là ID hoặc null. ID nguyên khác nhau từ 0..999; value nguyên trong [-1000000,1000000]. Có 0..1000 nút; mọi tham chiếu tồn tại, mỗi nút khác gốc có đúng một cha và từ gốc đi đến mọi nút, không chu trình. Chỉ cây rỗng có root=null. Thứ tự bảng nút không quyết định cấu trúc.",
    ),
    [
      {
        input: {
          root: 10,
          nodes: [
            { id: 10, value: 5, left: 2, right: 9 },
            { id: 2, value: -1, left: null, right: 4 },
            { id: 4, value: 3, left: null, right: null },
            { id: 9, value: 8, left: null, right: null },
          ],
        },
        output: [[5], [8, -1], [3]],
      },
      { input: { root: null, nodes: [] }, output: [] },
      {
        input: {
          root: 0,
          nodes: [
            { id: 0, value: 4, left: 1, right: 2 },
            { id: 1, value: 2, left: 3, right: 4 },
            { id: 2, value: 6, left: 5, right: 6 },
            { id: 3, value: 1, left: null, right: null },
            { id: 4, value: 3, left: null, right: null },
            { id: 5, value: 5, left: null, right: null },
            { id: 6, value: 7, left: null, right: null },
          ],
        },
        output: [[4], [6, 2], [1, 3, 5, 7]],
      },
    ],
    t(
      "Collect levels normally and reverse only the odd-depth value lists.",
      "Thu thập tầng như thường, chỉ đảo dãy giá trị ở độ sâu lẻ.",
    ),
    t(
      "Breadth-first search by level, reversing the output order of every other level without changing child traversal. O(n) time and O(n) queue/output space.",
      "Duyệt theo chiều rộng từng tầng, đảo thứ tự kết quả ở các tầng xen kẽ mà không đổi cách duyệt con. Thời gian O(n), bộ nhớ hàng đợi và kết quả O(n).",
    ),
  ),
  p(
    "construct-quad-tree",
    "Nén lưới nhị phân bằng cây bốn nhánh",
    t(
      "Input {grid}, a square binary grid with power-of-two side length. Build its fully compressed spatial quadtree. A uniform square is one leaf with value 0 or 1 and children=null. A nonuniform square has value=null and four children for top-left, top-right, bottom-left, bottom-right equal quadrants, recursively. Return {root:0,nodes}; assign IDs 0,1,... in preorder visiting quadrants in that order, and return nodes in ID order. Each node is {id,value,children}; internal children is a four-ID array. Never split a uniform square.",
      "Đầu vào {grid} là lưới nhị phân vuông, cạnh là lũy thừa của 2. Dựng cây bốn nhánh nén đầy đủ theo không gian. Ô vuông đồng nhất thành một lá có value bằng 0 hoặc 1, children=null. Ô vuông không đồng nhất có value=null và bốn con lần lượt là phần tư trên trái, trên phải, dưới trái, dưới phải bằng nhau, dựng tiếp theo cùng quy tắc. Trả {root:0,nodes}; gán ID 0,1,... theo thứ tự trước, thăm các phần tư theo thứ tự đó, và trả bảng nút theo ID. Mỗi nút là {id,value,children}; children của nút trong là mảng bốn ID. Không chia tiếp vùng đồng nhất.",
    ),
    t(
      "grid is side by side for side in {1,2,4,8,16}; every entry is integer 0 or 1. Regions use half-open row/column ranges. Output has at most 341 nodes and flat JSON depth below 32.",
      "grid có kích thước cạnh x cạnh, cạnh thuộc {1,2,4,8,16}; mỗi ô là số nguyên 0 hoặc 1. Vùng dùng khoảng hàng/cột nửa mở. Kết quả tối đa 341 nút, JSON phẳng có độ sâu dưới 32.",
    ),
    [
      {
        input: {
          grid: [
            [1, 1],
            [1, 1],
          ],
        },
        output: { root: 0, nodes: [{ id: 0, value: 1, children: null }] },
      },
      {
        input: {
          grid: [
            [1, 0],
            [1, 0],
          ],
        },
        output: {
          root: 0,
          nodes: [
            { id: 0, value: null, children: [1, 2, 3, 4] },
            { id: 1, value: 1, children: null },
            { id: 2, value: 0, children: null },
            { id: 3, value: 1, children: null },
            { id: 4, value: 0, children: null },
          ],
        },
      },
      {
        input: { grid: [[0]] },
        output: { root: 0, nodes: [{ id: 0, value: 0, children: null }] },
      },
    ],
    t(
      "A region sum of zero or region area means the whole square is uniform.",
      "Tổng bằng 0 hoặc bằng diện tích vùng cho biết cả ô vuông đồng nhất.",
    ),
    t(
      "Build a two-dimensional prefix sum, test each region in O(1), and recursively split only nonuniform squares. Assign IDs before their children. O(side squared) time and output space; recursion depth O(log side).",
      "Tạo tổng tiền tố hai chiều, kiểm tra mỗi vùng trong O(1), chỉ chia đệ quy ô vuông không đồng nhất. Gán ID trước khi dựng các con. Thời gian và bộ nhớ kết quả O(cạnh bình phương); độ sâu đệ quy O(log cạnh).",
    ),
  ),
];
