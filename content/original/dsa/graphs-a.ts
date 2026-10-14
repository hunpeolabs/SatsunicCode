import { algorithmProblem as p, text as t } from "./schema";
// Original graph JSON contracts: unpublished and unqualified author drafts.
export const graphsA = [
  p(
    "island-perimeter",
    "Độ dài đường biên đất",
    t(
      "Input {grid}. Return the total sides of unit land cells 1 touching water 0 or outside the grid. Count all land components and shoreline around enclosed water; shared land sides do not count.",
      "Đầu vào {grid}. Trả tổng số cạnh của ô đất đơn vị 1 tiếp giáp nước 0 hoặc ngoài lưới. Tính mọi vùng đất và bờ quanh túi nước; không tính cạnh chung giữa hai ô đất.",
    ),
    t(
      "Rectangular binary grid with 0..32 rows and equal 1..32 columns when nonempty. Entries are integer 0/1; [] is empty. Adjacency is four-directional unless stated otherwise.",
      "Lưới nhị phân chữ nhật có 0..32 hàng, cùng 1..32 cột khi không rỗng. Ô là số nguyên 0/1; [] là lưới rỗng. Các ô kề nhau theo bốn hướng nếu không nói khác.",
    ),
    [
      {
        input: {
          grid: [
            [1, 1],
            [1, 0],
          ],
        },
        output: 8,
      },
      { input: { grid: [[1, 0, 1]] }, output: 8 },
      { input: { grid: [] }, output: 0 },
    ],
    t(
      "Give each land cell four sides, then subtract two per shared side.",
      "Tính bốn cạnh cho mỗi ô đất rồi trừ hai cho từng cạnh chung.",
    ),
    t(
      "Scan land cells, subtracting shared top/left edges once. O(R*C) time and O(1) extra space.",
      "Quét ô đất, trừ một lần mỗi cạnh chung phía trên/trái. Thời gian O(R*C), bộ nhớ phụ O(1).",
    ),
  ),
  p(
    "verifying-an-alien-dictionary",
    "Kiểm tra thứ tự theo bảng chữ riêng",
    t(
      "Input {words,order}. order ranks all 26 lowercase letters. Return whether words is non-decreasing under this alphabet. Use the first differing letter; an exact prefix comes before a longer word, and equal words are allowed.",
      "Đầu vào {words,order}. order xếp hạng đủ 26 chữ thường. Trả liệu words tăng không giảm theo bảng chữ đó. So chữ khác đầu tiên; tiền tố hoàn chỉnh đứng trước từ dài hơn, cho phép từ bằng nhau.",
    ),
    t(
      "words has 0..100 lowercase ASCII strings of length 0..32; order is a permutation of the 26 lowercase ASCII letters.",
      "words có 0..100 chuỗi ASCII thường dài 0..32; order là hoán vị của 26 chữ ASCII thường.",
    ),
    [
      {
        input: {
          words: ["ace", "act", "bat"],
          order: "abcdefghijklmnopqrstuvwxyz",
        },
        output: true,
      },
      {
        input: { words: ["bee", "be"], order: "abcdefghijklmnopqrstuvwxyz" },
        output: false,
      },
      {
        input: { words: ["za", "ya"], order: "zyxwvutsrqponmlkjihgfedcba" },
        output: true,
      },
    ],
    t(
      "Compare adjacent words and handle prefixes separately.",
      "So các từ kề nhau và xử lý tiền tố riêng.",
    ),
    t(
      "Build ranks and compare adjacent pairs. O(total characters+26) time and O(26) rank space.",
      "Lập thứ hạng rồi so từng cặp kề nhau. Thời gian O(tổng ký tự+26), bộ nhớ thứ hạng O(26).",
    ),
  ),
  p(
    "number-of-islands",
    "Đếm các vùng đất",
    t(
      "Input {grid}. Return the number of maximal four-connected components of land 1. Diagonal contact does not join islands. Empty or all-water input returns 0.",
      "Đầu vào {grid}. Trả số vùng đất 1 liên thông lớn nhất theo bốn hướng. Chạm chéo không nối đảo. Lưới rỗng hoặc toàn nước trả 0.",
    ),
    t(
      "Rectangular binary grid with 0..32 rows and equal 1..32 columns when nonempty. Entries are integer 0/1; [] is empty. Adjacency is four-directional unless stated otherwise.",
      "Lưới nhị phân chữ nhật có 0..32 hàng, cùng 1..32 cột khi không rỗng. Ô là số nguyên 0/1; [] là lưới rỗng. Các ô kề nhau theo bốn hướng nếu không nói khác.",
    ),
    [
      {
        input: {
          grid: [
            [1, 0, 1],
            [1, 0, 0],
            [0, 1, 1],
          ],
        },
        output: 3,
      },
      { input: { grid: [] }, output: 0 },
      { input: { grid: [[0, 0]] }, output: 0 },
    ],
    t(
      "Start a flood-fill at each unvisited land cell.",
      "Bắt đầu duyệt tràn ở mỗi ô đất chưa thăm.",
    ),
    t(
      "Count complete flood-fills using a separate visited set. O(R*C) time and space.",
      "Đếm các lượt duyệt tràn hoàn chỉnh bằng tập đã thăm riêng. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "clone-graph",
    "Sao chép đồ thị có tham chiếu chung",
    t(
      "Input {start,nodes}; each node is {id,value,neighbors}. Return the deep clone serialized with the same start, IDs, values and neighbor-list order, and nodes sorted by ID. A real clone allocates one fresh object per source node; all cloned references for an ID point to that same new object, including cycles and shared neighbors. JSON alone cannot demonstrate fresh object identity: a separate identity harness is required before runtime qualification.",
      "Đầu vào {start,nodes}; mỗi nút là {id,value,neighbors}. Trả bản sao sâu biểu diễn với cùng start, ID, giá trị, thứ tự láng giềng; bảng nút sắp theo ID. Bản sao thật tạo một đối tượng mới cho mỗi nút nguồn; mọi tham chiếu của một ID trỏ đến cùng đối tượng mới đó, kể cả chu trình và láng giềng dùng chung. Chỉ JSON không chứng minh được danh tính đối tượng mới: cần bộ kiểm tra danh tính riêng trước khi xác nhận runtime.",
    ),
    t(
      "0..200 connected undirected nodes, distinct integer IDs 0..199, integer values in [-1000000,1000000]. Neighbor IDs exist; no duplicate neighbors/self-edges; reciprocal undirected edges; <=2000 neighbor entries. start reaches every node. Only empty input has start=null.",
      "Có 0..200 nút vô hướng liên thông, ID nguyên khác nhau 0..199, giá trị nguyên trong [-1000000,1000000]. ID láng giềng tồn tại; không lặp hay tự nối; cạnh có cả hai chiều; <=2000 mục láng giềng. Từ start đến mọi nút. Chỉ đầu vào rỗng có start=null.",
    ),
    [
      {
        input: {
          start: 2,
          nodes: [
            { id: 9, value: 7, neighbors: [2, 5] },
            { id: 2, value: 7, neighbors: [5, 9] },
            { id: 5, value: -2, neighbors: [2, 9] },
          ],
        },
        output: {
          start: 2,
          nodes: [
            { id: 2, value: 7, neighbors: [5, 9] },
            { id: 5, value: -2, neighbors: [2, 9] },
            { id: 9, value: 7, neighbors: [2, 5] },
          ],
        },
      },
      {
        input: { start: 4, nodes: [{ id: 4, value: 0, neighbors: [] }] },
        output: { start: 4, nodes: [{ id: 4, value: 0, neighbors: [] }] },
      },
      { input: { start: null, nodes: [] }, output: { start: null, nodes: [] } },
    ],
    t(
      "Cache a clone before visiting neighbors so cycles reuse it.",
      "Lưu bản sao trước khi thăm láng giềng để chu trình dùng lại đúng đối tượng.",
    ),
    t(
      "Build source objects and traverse with a source-to-clone map. Allocate once, link only clones, then serialize. O(V+E+V log V) time including sorting, O(V+E) storage.",
      "Dựng đối tượng nguồn, duyệt với map nguồn sang bản sao. Cấp phát một lần, chỉ nối bản sao rồi biểu diễn JSON. Thời gian O(V+E+V log V) gồm sắp xếp, bộ nhớ O(V+E).",
    ),
  ),
  p(
    "max-area-of-island",
    "Diện tích vùng đất lớn nhất",
    t(
      "Input {grid}. Return the maximum number of land cells in one four-connected component, or 0 if no land exists. Count cells, not perimeter.",
      "Đầu vào {grid}. Trả số ô đất lớn nhất trong một vùng nối bốn hướng, hoặc 0 nếu không có đất. Đếm ô, không đếm đường biên.",
    ),
    t(
      "Rectangular binary grid with 0..32 rows and equal 1..32 columns when nonempty. Entries are integer 0/1; [] is empty. Adjacency is four-directional unless stated otherwise.",
      "Lưới nhị phân chữ nhật có 0..32 hàng, cùng 1..32 cột khi không rỗng. Ô là số nguyên 0/1; [] là lưới rỗng. Các ô kề nhau theo bốn hướng nếu không nói khác.",
    ),
    [
      {
        input: {
          grid: [
            [1, 0, 1],
            [1, 0, 0],
            [0, 1, 1],
          ],
        },
        output: 2,
      },
      {
        input: {
          grid: [
            [1, 1],
            [1, 0],
          ],
        },
        output: 3,
      },
      { input: { grid: [] }, output: 0 },
    ],
    t(
      "Count cells during each component traversal.",
      "Đếm ô trong mỗi lượt duyệt vùng.",
    ),
    t(
      "Flood-fill each island and maximize its size without mutating grid. O(R*C) time and space.",
      "Duyệt tràn từng đảo, giữ kích thước lớn nhất và không sửa grid. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "count-sub-islands",
    "Đếm đảo nằm trọn trong bản đồ trước",
    t(
      "Input {grid1,grid2} of equal dimensions. Count grid2 islands whose every land cell is also land in grid1. A partially covered island contributes 0. Islands in grid1 may be larger.",
      "Đầu vào {grid1,grid2} cùng kích thước. Đếm đảo của grid2 có mọi ô đất cũng là đất trong grid1. Đảo được phủ một phần đóng góp 0. Đảo trong grid1 có thể lớn hơn.",
    ),
    t(
      "Rectangular binary grid with 0..32 rows and equal 1..32 columns when nonempty. Entries are integer 0/1; [] is empty. Adjacency is four-directional unless stated otherwise. Both dimensions match exactly.",
      "Lưới nhị phân chữ nhật có 0..32 hàng, cùng 1..32 cột khi không rỗng. Ô là số nguyên 0/1; [] là lưới rỗng. Các ô kề nhau theo bốn hướng nếu không nói khác. Hai kích thước phải khớp hoàn toàn.",
    ),
    [
      {
        input: {
          grid1: [
            [1, 0],
            [0, 1],
          ],
          grid2: [
            [1, 1],
            [0, 1],
          ],
        },
        output: 0,
      },
      {
        input: {
          grid1: [
            [1, 1, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
          grid2: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        },
        output: 3,
      },
      { input: { grid1: [], grid2: [] }, output: 0 },
    ],
    t(
      "Finish traversing the island even after an uncovered cell.",
      "Duyệt hết đảo dù đã gặp ô không được phủ.",
    ),
    t(
      "Flood-fill grid2 components, maintaining an all-covered flag against grid1. O(R*C) time and space.",
      "Duyệt tràn các vùng grid2, giữ cờ mọi ô được grid1 phủ. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "pacific-atlantic-water-flow",
    "Các ô chảy được đến hai đại dương",
    t(
      "Input {heights}. Water moves four-directionally to equal or lower heights. Top/left borders touch the Pacific, bottom/right the Atlantic. Return all [row,column] cells able to reach both oceans, sorted by row then column. Border cells already reach the oceans they touch.",
      "Đầu vào {heights}. Nước đi bốn hướng đến ô cao bằng hoặc thấp hơn. Biên trên/trái giáp Thái Bình Dương, dưới/phải giáp Đại Tây Dương. Trả các ô [row,column] đến được cả hai, sắp theo hàng rồi cột. Ô biên đã chạm đại dương tương ứng.",
    ),
    t(
      "0..24 equal-width rows; 1..24 columns when nonempty; heights integer 0..1000000. Empty returns []. Coordinates are zero-based.",
      "Có 0..24 hàng cùng độ rộng; 1..24 cột khi không rỗng; độ cao nguyên 0..1000000. Rỗng trả []. Tọa độ từ 0.",
    ),
    [
      {
        input: {
          heights: [
            [1, 2],
            [4, 3],
          ],
        },
        output: [
          [0, 1],
          [1, 0],
          [1, 1],
        ],
      },
      { input: { heights: [[5]] }, output: [[0, 0]] },
      { input: { heights: [] }, output: [] },
    ],
    t(
      "Reverse the flow from each ocean toward equal or higher cells.",
      "Đi ngược dòng từ từng đại dương đến ô cao bằng hoặc cao hơn.",
    ),
    t(
      "Reverse-flood from both border sets and intersect them in row-major order. O(R*C) time and space.",
      "Duyệt tràn ngược từ hai nhóm biên, lấy giao theo thứ tự hàng. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "surrounded-regions",
    "Đổi các vùng bị bao kín",
    t(
      "Input {board}, X/O rows. Return a new board replacing every four-connected O component not touching a border with X. Border-connected O remains O; preserve X and dimensions.",
      "Đầu vào {board} gồm các hàng X/O. Trả bảng mới đổi thành X mọi vùng O nối bốn hướng không chạm biên. O nối được biên vẫn là O; giữ X và kích thước.",
    ),
    t(
      "0..32 equal-length strings of 1..32 ASCII X/O characters; empty returns [].",
      "Có 0..32 chuỗi cùng độ dài 1..32 ký tự ASCII X/O; rỗng trả [].",
    ),
    [
      {
        input: { board: ["XXXX", "XOOX", "XXOX", "XOXX"] },
        output: ["XXXX", "XXXX", "XXXX", "XOXX"],
      },
      { input: { board: ["OO", "OO"] }, output: ["OO", "OO"] },
      { input: { board: [] }, output: [] },
    ],
    t(
      "Protect O cells reachable from any border.",
      "Giữ các ô O đến được từ biên.",
    ),
    t(
      "Flood-fill border O cells, then flip the unprotected O cells in a copy. O(R*C) time and space.",
      "Duyệt tràn O ở biên rồi đổi các ô O không được giữ trong bản sao. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "reorder-routes-to-make-all-paths-lead-to-the-city-zero",
    "Đảo ít đường nhất để mọi nơi về thành phố 0",
    t(
      "Input {n,connections}, where [a,b] is a road a->b and the undirected shape is a tree. Return the minimum reversals so every city has a directed path to city 0. Direct roads to 0 are not required.",
      "Đầu vào {n,connections}, [a,b] là đường a->b và bỏ hướng thì được cây. Trả số lần đảo ít nhất để mọi thành phố có đường đi có hướng đến thành phố 0. Không cần đường trực tiếp đến 0.",
    ),
    t(
      "n is 1..200; exactly n-1 pairs of distinct endpoints 0..n-1, no repeated undirected edge, connected when directions are ignored.",
      "n trong 1..200; đúng n-1 cặp có hai đầu khác nhau 0..n-1, không lặp cạnh vô hướng, liên thông khi bỏ hướng.",
    ),
    [
      {
        input: {
          n: 4,
          connections: [
            [0, 1],
            [2, 1],
            [2, 3],
          ],
        },
        output: 2,
      },
      { input: { n: 1, connections: [] }, output: 0 },
      {
        input: {
          n: 3,
          connections: [
            [1, 0],
            [2, 1],
          ],
        },
        output: 0,
      },
    ],
    t(
      "Root at 0: every edge must point child to parent.",
      "Lấy 0 làm gốc: mỗi cạnh phải hướng từ con đến cha.",
    ),
    t(
      "Traverse undirected neighbors and count original edges pointing away from root. O(n) time and space.",
      "Duyệt láng giềng vô hướng, đếm cạnh ban đầu hướng ra xa gốc. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "rotting-oranges",
    "Số phút để cam tươi hỏng hết",
    t(
      "Input {grid}: 0 empty, 1 fresh, 2 rotten. Every minute all rotten oranges simultaneously rot four-adjacent fresh neighbors. Return minutes until no fresh remains, -1 if some never rot, or 0 if none is initially fresh.",
      "Đầu vào {grid}: 0 trống, 1 cam tươi, 2 cam hỏng. Mỗi phút mọi cam hỏng đồng thời làm hỏng cam tươi kề bốn hướng. Trả số phút đến khi hết cam tươi, -1 nếu có ô không thể hỏng, hoặc 0 nếu ban đầu không có cam tươi.",
    ),
    t(
      "0..32 equal-width rows, 1..32 columns when present, entries integer 0/1/2.",
      "Có 0..32 hàng cùng độ rộng, 1..32 cột khi có hàng, ô nguyên 0/1/2.",
    ),
    [
      { input: { grid: [[2, 1, 1, 1]] }, output: 3 },
      { input: { grid: [[2, 0, 1]] }, output: -1 },
      { input: { grid: [[0, 2]] }, output: 0 },
    ],
    t("Begin BFS with all rotten cells.", "Bắt đầu BFS từ mọi ô cam hỏng."),
    t(
      "Multi-source BFS assigns earliest rotting minutes and counts remaining fresh cells. O(R*C) time and space.",
      "BFS nhiều nguồn gán phút hỏng sớm nhất, đếm ô tươi còn lại. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "walls-and-gates",
    "Khoảng cách từ phòng đến cổng gần nhất",
    t(
      "Input {rooms}: -1 wall, 0 gate, 2147483647 empty room. Return a new matrix replacing each reachable room with its shortest four-direction distance to any gate. Walls/gates remain; unreachable rooms keep 2147483647.",
      "Đầu vào {rooms}: -1 tường, 0 cổng, 2147483647 phòng trống. Trả ma trận mới thay phòng đến được bằng khoảng cách bốn hướng ngắn nhất đến một cổng. Giữ tường/cổng; phòng không đến được giữ 2147483647.",
    ),
    t(
      "0..24 equal-width rows, 1..24 columns when present; entries exactly integer -1, 0 or 2147483647.",
      "Có 0..24 hàng cùng độ rộng, 1..24 cột khi có hàng; ô chỉ là số nguyên -1, 0 hoặc 2147483647.",
    ),
    [
      {
        input: {
          rooms: [
            [2147483647, -1, 0],
            [2147483647, 2147483647, 2147483647],
          ],
        },
        output: [
          [4, -1, 0],
          [3, 2, 1],
        ],
      },
      {
        input: { rooms: [[0, -1, 2147483647]] },
        output: [[0, -1, 2147483647]],
      },
      { input: { rooms: [] }, output: [] },
    ],
    t("Expand from every gate at once.", "Mở rộng từ mọi cổng cùng lúc."),
    t(
      "Multi-source BFS on a copy fills each room at its first and shortest visit. O(R*C) time and space.",
      "BFS nhiều nguồn trên bản sao gán khoảng cách tại lần thăm đầu, cũng là ngắn nhất. Thời gian và bộ nhớ O(R*C).",
    ),
  ),
  p(
    "snakes-and-ladders",
    "Ít lượt xúc xắc nhất trên bàn rắn và thang",
    t(
      "Input {board}, square n*n. Number squares 1..n*n left-to-right on the bottom row, right-to-left on the next, alternating upward. Start at 1. Roll any 1..6 without overshooting; after landing, follow its jump exactly once, without chaining another jump that move. Return minimum moves to reach n*n after any jump, or -1.",
      "Đầu vào {board}, vuông n*n. Đánh số 1..n*n từ trái sang phải hàng dưới, phải sang trái hàng kế, đổi chiều khi lên trên. Bắt đầu ở 1. Chọn xúc xắc 1..6 không vượt ô cuối; khi đến ô, đi theo bước nhảy đúng một lần, không nối thêm bước nhảy trong lượt đó. Trả số lượt ít nhất đến n*n sau bước nhảy, hoặc -1.",
    ),
    t(
      "n is 2..10. Entries are -1 or destination integers 1..n*n; squares 1 and n*n have no jump. Backward jumps and jump cycles are allowed.",
      "n trong 2..10. Ô là -1 hoặc đích nguyên 1..n*n; ô 1 và n*n không nhảy. Cho phép nhảy lùi và chu trình bước nhảy.",
    ),
    [
      {
        input: {
          board: [
            [-1, -1],
            [-1, -1],
          ],
        },
        output: 1,
      },
      {
        input: {
          board: [
            [-1, -1, -1],
            [-1, -1, -1],
            [-1, 9, -1],
          ],
        },
        output: 1,
      },
      {
        input: {
          board: [
            [1, 1, -1],
            [1, 1, 1],
            [-1, 1, 1],
          ],
        },
        output: -1,
      },
    ],
    t(
      "One roll plus at most one jump is one graph edge.",
      "Một lần xúc xắc kèm tối đa một bước nhảy là một cạnh đồ thị.",
    ),
    t(
      "Flatten alternating numbering and BFS square states, applying a destination once per transition. O(n*n) time and space.",
      "Đổi cách đánh số thành mảng, BFS trạng thái ô, áp dụng đích một lần mỗi chuyển trạng thái. Thời gian và bộ nhớ O(n*n).",
    ),
  ),
  p(
    "open-the-lock",
    "Số bước mở khóa bốn vòng số",
    t(
      'Input {deadends,target}. Start at "0000". One move rotates one decimal wheel by one step either way, wrapping 9 to 0. Never enter a deadend, including start/target. Return minimum moves, -1 if unreachable; unblocked target "0000" takes 0.',
      'Đầu vào {deadends,target}. Bắt đầu ở "0000". Mỗi bước xoay một vòng số một nấc theo một trong hai chiều, 9 nối về 0. Không vào mã bị chặn, kể cả đầu/đích. Trả số bước ít nhất, -1 nếu không đến được; đích "0000" không bị chặn cần 0.',
    ),
    t(
      "target and deadends are exactly four ASCII digits; 0..1000 distinct deadends.",
      "target và các mã chặn có đúng bốn chữ số ASCII; có 0..1000 mã chặn khác nhau.",
    ),
    [
      { input: { deadends: [], target: "0001" }, output: 1 },
      { input: { deadends: [], target: "9999" }, output: 4 },
      { input: { deadends: ["0000"], target: "1234" }, output: -1 },
    ],
    t(
      "Search at most 10000 codes with eight neighbors each.",
      "Tìm trên tối đa 10000 mã, mỗi mã có tám láng giềng.",
    ),
    t(
      "BFS unblocked codes without revisiting; each wheel has forward/backward neighbors. O(10000+deadends) time, O(10000) space.",
      "BFS mã không bị chặn, không thăm lại; mỗi vòng có láng giềng tiến/lùi. Thời gian O(10000+số mã chặn), bộ nhớ O(10000).",
    ),
  ),
  p(
    "find-eventual-safe-states",
    "Tìm trạng thái luôn kết thúc an toàn",
    t(
      "Input {graph}, graph[u] listing outgoing neighbors. Return increasing node indices from which every directed path eventually stops at a terminal node. Any node able to reach a cycle is unsafe.",
      "Đầu vào {graph}, graph[u] liệt kê láng giềng đi ra. Trả chỉ số tăng dần của các nút mà mọi đường đi từ đó cuối cùng dừng tại nút cuối. Nút đến được chu trình là không an toàn.",
    ),
    t(
      "0..200 nodes, unique outgoing integer neighbors in range, <=2000 total edges; self-edges/cycles are allowed.",
      "Có 0..200 nút, láng giềng nguyên trong khoảng không trùng, <=2000 cạnh; cho phép tự nối/chu trình.",
    ),
    [
      { input: { graph: [[1], [2], [], [3]] }, output: [0, 1, 2] },
      { input: { graph: [[1], [0]] }, output: [] },
      { input: { graph: [[], []] }, output: [0, 1] },
    ],
    t(
      "Remove terminal nodes and then their satisfied predecessors.",
      "Loại nút cuối rồi các nút trước đã hết cạnh ra chưa giải quyết.",
    ),
    t(
      "Use reverse edges and remaining outdegrees; remove zero-outdegree nodes repeatedly. O(V+E) time and space.",
      "Dùng cạnh ngược và số cạnh ra còn lại; liên tục loại nút có số cạnh ra 0. Thời gian và bộ nhớ O(V+E).",
    ),
  ),
  p(
    "course-schedule",
    "Kiểm tra có thể học hết các môn",
    t(
      "Input {numCourses,prerequisites}; [course,prerequisite] requires the second before the first. Return whether every course can finish, including isolated courses. Zero courses is possible.",
      "Đầu vào {numCourses,prerequisites}; [course,prerequisite] yêu cầu học môn thứ hai trước môn thứ nhất. Trả liệu học hết mọi môn, kể cả môn cô lập, được không. 0 môn là có thể.",
    ),
    t(
      "numCourses is 0..200; prerequisites has <=2000 unique [course,prerequisite] integer pairs with endpoints in 0..numCourses-1. Self-edges and cycles are valid input.",
      "numCourses trong 0..200; prerequisites có <=2000 cặp số nguyên [course,prerequisite] khác nhau, hai đầu trong 0..numCourses-1. Cho phép cạnh tự nối và chu trình.",
    ),
    [
      {
        input: {
          numCourses: 3,
          prerequisites: [
            [1, 0],
            [2, 1],
          ],
        },
        output: true,
      },
      {
        input: {
          numCourses: 2,
          prerequisites: [
            [0, 1],
            [1, 0],
          ],
        },
        output: false,
      },
      { input: { numCourses: 0, prerequisites: [] }, output: true },
    ],
    t(
      "A prerequisite cycle prevents completion.",
      "Chu trình yêu cầu trước ngăn hoàn thành.",
    ),
    t(
      "Kahn indegree elimination succeeds iff all courses are removed. O(V+E) time and space.",
      "Loại theo bậc vào bằng Kahn thành công khi mọi môn đều bị loại. Thời gian và bộ nhớ O(V+E).",
    ),
  ),
  p(
    "course-schedule-ii",
    "Sắp một thứ tự học hợp lệ",
    t(
      "Input {numCourses,prerequisites}. Return ANY permutation of every course with each prerequisite before its dependent course. Return [] iff a cycle prevents completion; zero courses also returns []. No canonical order is required.",
      "Đầu vào {numCourses,prerequisites}. Trả một hoán vị BẤT KỲ của mọi môn, mỗi môn yêu cầu trước đứng trước môn phụ thuộc. Trả [] khi chu trình ngăn hoàn thành; 0 môn cũng trả []. Không bắt buộc thứ tự chuẩn nào.",
    ),
    t(
      "numCourses is 0..200; prerequisites has <=2000 unique [course,prerequisite] integer pairs with endpoints in 0..numCourses-1. Self-edges and cycles are valid input.",
      "numCourses trong 0..200; prerequisites có <=2000 cặp số nguyên [course,prerequisite] khác nhau, hai đầu trong 0..numCourses-1. Cho phép cạnh tự nối và chu trình.",
    ),
    [
      {
        input: {
          numCourses: 3,
          prerequisites: [
            [0, 2],
            [1, 2],
          ],
        },
        output: [2, 0, 1],
      },
      {
        input: {
          numCourses: 2,
          prerequisites: [
            [0, 1],
            [1, 0],
          ],
        },
        output: [],
      },
      { input: { numCourses: 0, prerequisites: [] }, output: [] },
    ],
    t(
      "Any course with zero unmet prerequisites may be next.",
      "Môn không còn yêu cầu trước chưa học đều có thể đứng tiếp.",
    ),
    t(
      "Emit zero-indegree courses using Kahn; return [] if not all are emitted. O(V+E) time and space.",
      "Ghi môn có bậc vào 0 bằng Kahn; trả [] nếu chưa ghi hết. Thời gian và bộ nhớ O(V+E).",
    ),
    "topological-order-v1",
  ),
  p(
    "course-schedule-iv",
    "Kiểm tra quan hệ môn học trước",
    t(
      "Input {numCourses,prerequisites,queries}; prerequisites is an acyclic graph of [course,prerequisite] pairs. For each [a,b], return whether a reaches b through one or more prerequisite->course edges. A course is not its own prerequisite. Keep query order.",
      "Đầu vào {numCourses,prerequisites,queries}; prerequisites là đồ thị không chu trình gồm cặp [course,prerequisite]. Với mỗi [a,b], trả liệu a đến b qua ít nhất một cạnh prerequisite->course. Một môn không là yêu cầu trước của chính nó. Giữ thứ tự câu hỏi.",
    ),
    t(
      "numCourses 0..100; <=1000 unique in-range prerequisite pairs forming a DAG; 0..200 in-range integer query pairs, equal query endpoints allowed.",
      "numCourses trong 0..100; <=1000 cặp yêu cầu trước khác nhau trong khoảng, tạo DAG; 0..200 cặp câu hỏi nguyên trong khoảng, cho phép hai đầu bằng nhau.",
    ),
    [
      {
        input: {
          numCourses: 4,
          prerequisites: [
            [1, 0],
            [2, 1],
            [3, 1],
          ],
          queries: [
            [0, 3],
            [2, 3],
            [1, 1],
          ],
        },
        output: [true, false, false],
      },
      {
        input: { numCourses: 2, prerequisites: [], queries: [[0, 1]] },
        output: [false],
      },
      {
        input: {
          numCourses: 3,
          prerequisites: [[2, 0]],
          queries: [
            [0, 2],
            [2, 0],
          ],
        },
        output: [true, false],
      },
    ],
    t("Indirect chains count too.", "Tính cả chuỗi gián tiếp."),
    t(
      "Compute boolean transitive closure, then answer each query in O(1). O(V^3+Q) time and O(V^2) space.",
      "Tính bao đóng bắc cầu boolean, trả mỗi câu hỏi trong O(1). Thời gian O(V^3+Q), bộ nhớ O(V^2).",
    ),
  ),
  p(
    "check-if-move-is-legal",
    "Kiểm tra nước đi lật quân hợp lệ",
    t(
      "Input {board,row,column,color}; place B or W at the empty destination. Return whether any of eight straight directions contains one or more immediate opposite pieces followed by an own-color closing piece, without gaps. Only check legality; do not modify the board.",
      "Đầu vào {board,row,column,color}; đặt B hoặc W vào ô trống. Trả liệu có hướng nào trong tám hướng thẳng gồm một hay nhiều quân đối phương ngay bên cạnh rồi quân mình chặn, không khoảng trống. Chỉ kiểm tra nước đi; không sửa bảng.",
    ),
    t(
      "Exactly 8 strings of 8 characters . B W; row/column integers 0..7; destination must be .; color B or W.",
      "Đúng 8 chuỗi dài 8 ký tự . B W; hàng/cột nguyên 0..7; ô đích phải là .; color là B hoặc W.",
    ),
    [
      {
        input: {
          board: [
            "........",
            "........",
            "........",
            "..WB....",
            "........",
            "........",
            "........",
            "........",
          ],
          row: 3,
          column: 1,
          color: "B",
        },
        output: true,
      },
      {
        input: {
          board: [
            "........",
            "........",
            "........",
            "..W.....",
            "........",
            "........",
            "........",
            "........",
          ],
          row: 3,
          column: 1,
          color: "B",
        },
        output: false,
      },
      {
        input: {
          board: [
            "........",
            ".W......",
            "..B.....",
            "........",
            "........",
            "........",
            "........",
            "........",
          ],
          row: 0,
          column: 0,
          color: "B",
        },
        output: true,
      },
    ],
    t(
      "An adjacent opponent alone is insufficient; require a closer.",
      "Chỉ có quân đối phương kề bên chưa đủ; phải có quân mình chặn.",
    ),
    t(
      "Scan eight rays, consuming opponents then requiring a closer. O(8*8) bounded time and O(1) space.",
      "Quét tám tia, đi qua quân đối phương rồi yêu cầu quân mình chặn. Thời gian bị chặn O(8*8), bộ nhớ O(1).",
    ),
  ),
  p(
    "shortest-bridge",
    "Ít ô nước nhất để nối hai đảo",
    t(
      "Input {grid} with exactly two four-connected islands. Return the minimum water cells to change from 0 to 1 so the islands connect. Existing land remains and costs zero.",
      "Đầu vào {grid} có đúng hai đảo nối bốn hướng. Trả số ô nước ít nhất đổi từ 0 thành 1 để nối hai đảo. Giữ đất hiện có, không tính chi phí đất.",
    ),
    t(
      "Square n*n binary grid, n in 2..24, exactly two four-connected land components.",
      "Lưới nhị phân vuông n*n, n trong 2..24, đúng hai vùng đất nối bốn hướng.",
    ),
    [
      {
        input: {
          grid: [
            [0, 1],
            [1, 0],
          ],
        },
        output: 1,
      },
      {
        input: {
          grid: [
            [1, 0, 0],
            [0, 0, 0],
            [0, 0, 1],
          ],
        },
        output: 3,
      },
      {
        input: {
          grid: [
            [1, 1, 1, 1, 1],
            [1, 0, 0, 0, 1],
            [1, 0, 1, 0, 1],
            [1, 0, 0, 0, 1],
            [1, 1, 1, 1, 1],
          ],
        },
        output: 1,
      },
    ],
    t("Expand from all cells of one island.", "Mở rộng từ mọi ô của một đảo."),
    t(
      "Mark one island then multi-source BFS through water until touching the other. O(n*n) time and space.",
      "Đánh dấu một đảo rồi BFS nhiều nguồn qua nước đến đảo kia. Thời gian và bộ nhớ O(n*n).",
    ),
  ),
  p(
    "shortest-path-in-binary-matrix",
    "Đường ngắn nhất qua các ô trống",
    t(
      "Input {grid}. Move through 0 cells from top-left to bottom-right using eight directions. Return the shortest number of visited cells including endpoints, or -1 if blocked/unreachable.",
      "Đầu vào {grid}. Đi qua ô 0 từ góc trên trái đến dưới phải theo tám hướng. Trả số ô đi qua ít nhất, tính cả hai đầu, hoặc -1 nếu bị chặn/không đến được.",
    ),
    t(
      "Nonempty square n*n binary grid, n in 1..32.",
      "Lưới nhị phân vuông không rỗng n*n, n trong 1..32.",
    ),
    [
      {
        input: {
          grid: [
            [0, 1],
            [1, 0],
          ],
        },
        output: 2,
      },
      { input: { grid: [[1]] }, output: -1 },
      { input: { grid: [[0]] }, output: 1 },
    ],
    t("All moves have equal cost.", "Mọi bước có cùng chi phí."),
    t(
      "BFS valid unvisited neighbors with starting distance 1. O(n*n) time and space.",
      "BFS láng giềng hợp lệ chưa thăm, khoảng cách đầu 1. Thời gian và bộ nhớ O(n*n).",
    ),
  ),
  p(
    "redundant-connection",
    "Chọn cạnh thừa cuối trong chu trình",
    t(
      "Input {edges}, a connected undirected simple tree plus one edge on nodes 1..n. Return the latest input edge among edges whose removal leaves a tree, preserving its endpoint order. The graph has exactly one cycle.",
      "Đầu vào {edges} là cây đơn vô hướng liên thông thêm một cạnh trên nút 1..n. Trả cạnh xuất hiện muộn nhất trong số cạnh mà bỏ đi còn cây, giữ thứ tự hai đầu. Đồ thị có đúng một chu trình.",
    ),
    t(
      "n=edges.length is 3..200; exactly n unique undirected pairs with distinct integer endpoints 1..n; all n nodes connected.",
      "n=edges.length trong 3..200; đúng n cặp vô hướng khác nhau, hai đầu nguyên khác nhau 1..n; mọi n nút liên thông.",
    ),
    [
      {
        input: {
          edges: [
            [1, 2],
            [2, 3],
            [1, 3],
            [3, 4],
          ],
        },
        output: [1, 3],
      },
      {
        input: {
          edges: [
            [1, 3],
            [2, 3],
            [1, 2],
          ],
        },
        output: [1, 2],
      },
      {
        input: {
          edges: [
            [1, 2],
            [2, 3],
            [3, 1],
            [3, 4],
            [4, 5],
          ],
        },
        output: [3, 1],
      },
    ],
    t(
      "The last cycle edge joins nodes already connected.",
      "Cạnh cuối của chu trình nối hai nút đã liên thông.",
    ),
    t(
      "Use union by size with path compression, processing edges in input order; the first failed union closes the unique cycle. O(n alpha(n)) amortized time, O(n) space.",
      "Hợp nhất tập nhỏ vào tập lớn và nén đường đi, xử lý cạnh theo thứ tự; lần đầu hai đầu đã cùng tập sẽ khép chu trình duy nhất. Thời gian khấu hao O(n alpha(n)), bộ nhớ O(n).",
    ),
  ),
  p(
    "number-of-connected-components-in-an-undirected-graph",
    "Đếm thành phần liên thông vô hướng",
    t(
      "Input {n,edges}. Return the number of components on nodes 0..n-1, including isolated nodes. Zero nodes has zero components.",
      "Đầu vào {n,edges}. Trả số thành phần trên nút 0..n-1, tính nút cô lập. 0 nút có 0 thành phần.",
    ),
    t(
      "n is 0..200; edges has <=2000 unique undirected integer pairs with distinct endpoints in 0..n-1. Cycles and isolated nodes are allowed.",
      "n trong 0..200; edges có <=2000 cặp nguyên vô hướng khác nhau, hai đầu khác nhau trong 0..n-1. Cho phép chu trình và nút cô lập.",
    ),
    [
      {
        input: {
          n: 5,
          edges: [
            [0, 1],
            [1, 2],
            [3, 4],
          ],
        },
        output: 2,
      },
      { input: { n: 4, edges: [[0, 1]] }, output: 3 },
      { input: { n: 0, edges: [] }, output: 0 },
    ],
    t(
      "A successful union reduces the count by one.",
      "Mỗi lần hợp nhất thành công giảm số đếm một.",
    ),
    t(
      "Initialize n sets and count successful unions, using union by size with path compression. O((V+E) alpha(V)) amortized time and O(V) space.",
      "Khởi tạo n tập, đếm các lần hợp nhất thành công; ghép tập nhỏ vào tập lớn và nén đường đi. Thời gian khấu hao O((V+E) alpha(V)), bộ nhớ O(V).",
    ),
  ),
  p(
    "graph-valid-tree",
    "Kiểm tra đồ thị có phải cây",
    t(
      "Input {n,edges}. Return whether it is connected and acyclic. A single node without edges is a tree; zero nodes is not. Cyclic/disconnected inputs are valid and may return false.",
      "Đầu vào {n,edges}. Trả liệu liên thông và không chu trình hay không. Một nút không cạnh là cây; 0 nút không là cây. Đầu vào có chu trình/rời vẫn hợp lệ, có thể trả false.",
    ),
    t(
      "n is 0..200; edges has <=2000 unique undirected integer pairs with distinct endpoints in 0..n-1. Cycles and isolated nodes are allowed.",
      "n trong 0..200; edges có <=2000 cặp nguyên vô hướng khác nhau, hai đầu khác nhau trong 0..n-1. Cho phép chu trình và nút cô lập.",
    ),
    [
      {
        input: {
          n: 3,
          edges: [
            [0, 1],
            [1, 2],
          ],
        },
        output: true,
      },
      {
        input: {
          n: 4,
          edges: [
            [0, 1],
            [1, 2],
            [2, 0],
          ],
        },
        output: false,
      },
      { input: { n: 1, edges: [] }, output: true },
    ],
    t(
      "n-1 edges are necessary but not sufficient without connectivity.",
      "n-1 cạnh là cần nhưng chưa đủ nếu thiếu liên thông.",
    ),
    t(
      "Require n>0 and n-1 edges, then union by size with path compression, rejecting cycles and verifying one component. O((V+E) alpha(V)) amortized time, O(V) space.",
      "Yêu cầu n>0 và n-1 cạnh, ghép tập nhỏ vào tập lớn và nén đường đi; loại chu trình, kiểm tra một thành phần. Thời gian khấu hao O((V+E) alpha(V)), bộ nhớ O(V).",
    ),
  ),
  p(
    "accounts-merge",
    "Gộp tài khoản theo email chung",
    t(
      "Input {accounts}, each {name,emails}. Merge exactly accounts connected through shared emails, including indirect chains. Equal names alone do not merge. Email identity is case-sensitive. All accounts in a connected group must agree on name; conflicts are invalid input. Return {name,emails} groups with unique sorted emails, sorted by name then first email in ASCII order.",
      "Đầu vào {accounts}, mỗi mục {name,emails}. Gộp đúng các tài khoản nối nhau qua email chung, kể cả chuỗi gián tiếp. Chỉ trùng tên không gộp. Email được phân biệt hoa thường. Mọi tài khoản trong một nhóm phải cùng tên; tên mâu thuẫn là đầu vào sai. Trả nhóm {name,emails} có email khác nhau đã sắp, sắp nhóm theo tên rồi email đầu theo ASCII.",
    ),
    t(
      "0..100 accounts. Names have 1..32 ASCII letters/spaces, start with a letter. Each account has 1..10 distinct ASCII email tokens of length 3..48, matching [A-Za-z0-9._+-]+@[A-Za-z0-9.-]+ followed by a dot and 2..12 ASCII letters. Shared-email names agree exactly including case.",
      "Có 0..100 tài khoản. Tên dài 1..32 chữ ASCII/khoảng trắng, bắt đầu bằng chữ. Mỗi mục có 1..10 email ASCII khác nhau dài 3..48, theo mẫu [A-Za-z0-9._+-]+@[A-Za-z0-9.-]+ rồi một dấu chấm và 2..12 chữ ASCII. Tên trên email chung khớp chính xác kể cả hoa thường.",
    ),
    [
      {
        input: {
          accounts: [
            { name: "Ada", emails: ["a@mail.test", "b@mail.test"] },
            { name: "Ada", emails: ["b@mail.test", "c@mail.test"] },
            { name: "Ada", emails: ["d@mail.test"] },
          ],
        },
        output: [
          {
            name: "Ada",
            emails: ["a@mail.test", "b@mail.test", "c@mail.test"],
          },
          { name: "Ada", emails: ["d@mail.test"] },
        ],
      },
      { input: { accounts: [] }, output: [] },
      {
        input: {
          accounts: [
            { name: "Dan", emails: ["x@example.org"] },
            { name: "Dan", emails: ["X@example.org"] },
          ],
        },
        output: [
          { name: "Dan", emails: ["X@example.org"] },
          { name: "Dan", emails: ["x@example.org"] },
        ],
      },
    ],
    t(
      "Union by shared emails, not by name.",
      "Gộp theo email chung, không theo tên.",
    ),
    t(
      "Track email owners and disjoint sets using union by size with path compression, collect email sets by component, then sort. O(totalEmails alpha(accounts)+sorting) amortized time, O(totalEmails) space.",
      "Theo dõi chủ email và tập rời nhau, ghép tập nhỏ vào tập lớn và nén đường đi; gom email theo thành phần rồi sắp. Thời gian khấu hao O(tổng email alpha(số tài khoản)+sắp xếp), bộ nhớ O(tổng email).",
    ),
  ),
];
