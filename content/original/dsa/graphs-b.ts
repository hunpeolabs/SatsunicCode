import { algorithmProblem as p, text as t } from "./schema";
const rational = (numerator: string, denominator = "1") => ({
  numerator,
  denominator,
});
const keysEn =
  " Objects contain only the stated keys; all numeric inputs are integers.";
const keysVi =
  " Mỗi đối tượng chỉ có các khóa đã nêu; mọi số đầu vào là số nguyên.";
const c = (en: string, vi: string) => t(en + keysEn, vi + keysVi);
// Independent unpublished drafts; catalog metadata supplies identity only.
export const graphsB = [
  p(
    "find-closest-node-to-given-two-nodes",
    "Nút chung gần nhất theo khoảng cách lớn hơn",
    t(
      "Input {edges,node1,node2} describes a directed graph: node i points to edges[i], or nowhere when edges[i]=-1. Among nodes reachable from both starting nodes, return the ID minimizing the larger of the two shortest distances. Count the start itself at distance 0. Break ties by smaller ID; return -1 when there is no common reachable node. Cycles are allowed.",
      "Đầu vào {edges,node1,node2} mô tả đồ thị có hướng: nút i trỏ tới edges[i], hoặc không trỏ đâu nếu edges[i]=-1. Trong các nút đi tới được từ cả hai nút bắt đầu, trả ID làm nhỏ nhất khoảng cách lớn hơn trong hai khoảng cách ngắn nhất. Chính nút bắt đầu có khoảng cách0. Nếu hòa, chọn ID nhỏ hơn; không có nút chung thì trả -1. Đồ thị có thể có chu trình.",
    ),
    c(
      "edges has 1..1000 entries; each is -1 or a valid 0-based node ID. node1/node2 are valid IDs.",
      "edges có 1..1000 phần tử; mỗi phần tử là -1 hoặc ID nút hợp lệ tính từ 0. node1/node2 là ID hợp lệ.",
    ),
    [
      { input: { edges: [1, 2, 3, 4, 0], node1: 3, node2: 4 }, output: 4 },
      { input: { edges: [1, 2, 3, 0], node1: 0, node2: 2 }, output: 0 },
      { input: { edges: [-1, -1], node1: 0, node2: 1 }, output: -1 },
    ],
    t(
      "Follow each unique outgoing chain until it ends or repeats; compare both distance arrays.",
      "Đi theo từng chuỗi cạnh ra tới khi kết thúc hoặc lặp nút; so hai mảng khoảng cách.",
    ),
    t(
      "Record the first visit distance from each start, stopping on repetition. Scan IDs in increasing order and minimize max(distance1,distance2) over nodes reached twice. O(n) time and space.",
      "Ghi khoảng cách lần đầu tới mỗi nút từ từng điểm bắt đầu, dừng khi lặp. Quét ID tăng dần, tối thiểu hóa max(khoảngCách1,khoảngCách2) trên các nút được cả hai bên tới. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "as-far-from-land-as-possible",
    "Ô nước xa đất nhất",
    t(
      "Input {grid}, a square map with 1 for land and 0 for water. For each water cell, measure the Manhattan distance to its nearest land cell. Return the largest such distance. Return -1 if the map contains only water or only land. Movement uses four directions.",
      "Đầu vào {grid}, bản đồ vuông với 1 là đất, 0 là nước. Với mỗi ô nước, tính khoảng cách Manhattan tới ô đất gần nhất. Trả khoảng cách lớn nhất trong các kết quả đó. Nếu bản đồ chỉ có nước hoặc chỉ có đất, trả -1. Di chuyển theo bốn hướng.",
    ),
    c(
      "grid is n×n, 1<=n<=50; cells are 0 or 1.",
      "grid có kích thước n×n, 1<=n<=50; ô chỉ chứa 0 hoặc 1.",
    ),
    [
      {
        input: {
          grid: [
            [1, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
          ],
        },
        output: 4,
      },
      {
        input: {
          grid: [
            [1, 1],
            [1, 1],
          ],
        },
        output: -1,
      },
      { input: { grid: [[0]] }, output: -1 },
    ],
    t(
      "Start breadth-first search from every land cell at once.",
      "Bắt đầu duyệt theo chiều rộng từ tất cả ô đất cùng lúc.",
    ),
    t(
      "Use multi-source BFS, assigning each water cell its first arrival distance. The last assigned distance is the maximum nearest-land distance. O(n²) time and space.",
      "Dùng BFS nhiều nguồn, gán cho mỗi ô nước khoảng cách ở lần tới đầu tiên. Khoảng cách được gán cuối cùng là khoảng cách tới đất gần nhất lớn nhất. Thời gian và bộ nhớ O(n²).",
    ),
  ),
  p(
    "shortest-path-with-alternating-colors",
    "Đường đi ngắn nhất có màu cạnh xen kẽ",
    t(
      "Input {n,redEdges,blueEdges} is a directed graph on IDs 0..n-1. Each edge is [from,to]. Return an array of shortest path lengths from 0 to every node, requiring consecutive edges to have different colors. Either color may come first. The distance to 0 is 0; unreachable nodes have -1. Repeated edges and self-loops are allowed.",
      "Đầu vào {n,redEdges,blueEdges} là đồ thị có hướng với ID 0..n-1. Mỗi cạnh là [từ,đến]. Trả mảng độ dài đường đi ngắn nhất từ 0 tới từng nút, yêu cầu hai cạnh liên tiếp khác màu. Có thể bắt đầu bằng bất kỳ màu nào. Khoảng cách tới 0 là 0; nút không tới được có -1. Cho phép cạnh lặp và cạnh tự nối.",
    ),
    c(
      "1<=n<=500; each color has 0..1000 edges with valid endpoints.",
      "1<=n<=500; mỗi màu có 0..1000 cạnh với đầu mút hợp lệ.",
    ),
    [
      {
        input: {
          n: 3,
          redEdges: [
            [0, 1],
            [1, 2],
          ],
          blueEdges: [],
        },
        output: [0, 1, -1],
      },
      {
        input: { n: 3, redEdges: [[0, 1]], blueEdges: [[1, 2]] },
        output: [0, 1, 2],
      },
      { input: { n: 1, redEdges: [[0, 0]], blueEdges: [] }, output: [0] },
    ],
    t(
      "The same node reached after red and after blue represents two different search states.",
      "Cùng một nút nhưng đến sau cạnh đỏ hoặc cạnh xanh là hai trạng thái tìm kiếm khác nhau.",
    ),
    t(
      "BFS over (node,lastColor), initially allowing both colors at0. Traverse only edges of the opposite color and take each node's best state distance. O(n+E) time and space.",
      "BFS trên (nút,màuCạnhTrước), ban đầu cho phép cả hai màu ở 0. Chỉ đi cạnh màu đối lập rồi lấy khoảng cách tốt hơn giữa hai trạng thái của mỗi nút. Thời gian và bộ nhớ O(n+E).",
    ),
  ),
  p(
    "minimum-fuel-cost-to-report-to-the-capital",
    "Nhiên liệu tối thiểu để về thủ đô",
    t(
      "Input {n,roads,seats}. The undirected roads [u,v] form a tree with capital0. One representative starts at every city, with one car there; each car holds seats people. People may change cars at cities. Moving a car across one road costs 1 fuel. Return the minimum total fuel needed to bring everyone to 0; the capital's representative need not travel.",
      "Đầu vào {n,roads,seats}. Các đường vô hướng [u,v] tạo thành cây có thủ đô 0. Mỗi thành phố có một đại diện và một ô tô; mỗi xe chở được seats người. Có thể đổi xe tại thành phố. Một xe đi qua một đường tốn 1 nhiên liệu. Trả tổng nhiên liệu nhỏ nhất để đưa mọi người tới 0; đại diện ở thủ đô không cần di chuyển.",
    ),
    c(
      "1<=n<=1000, IDs 0..n-1, exactly n-1 roads, connected and acyclic;1<=seats<=1000000. Result<=499500.",
      "1<=n<=1000, ID 0..n-1, đúng n-1 đường, liên thông và không chu trình;1<=seats<=1000000. Kết quả<=499500.",
    ),
    [
      {
        input: {
          n: 3,
          roads: [
            [0, 1],
            [1, 2],
          ],
          seats: 1,
        },
        output: 3,
      },
      {
        input: {
          n: 4,
          roads: [
            [0, 1],
            [0, 2],
            [0, 3],
          ],
          seats: 3,
        },
        output: 3,
      },
      { input: { n: 1, roads: [], seats: 2 }, output: 0 },
    ],
    t(
      "Every representative below an edge must cross that edge toward the capital.",
      "Mọi đại diện nằm dưới một cạnh đều phải qua cạnh đó để về thủ đô.",
    ),
    t(
      "Root the tree at0. Process nodes bottom-up; an edge carrying s subtree representatives needs ceil(s/seats) cars. Sum this over nonroot nodes. O(n) time and space.",
      "Gốc hóa cây tại 0. Xử lý từ dưới lên; cạnh chở s đại diện của cây con cần ceil(s/seats) xe. Cộng chi phí cho các nút khác gốc. Thời gian và bộ nhớ O(n).",
    ),
  ),
  p(
    "minimum-score-of-a-path-between-two-cities",
    "Điểm nhỏ nhất của đường đi giữa hai thành phố",
    t(
      "Input {n,roads}; each undirected road is [cityA,cityB,distance] on IDs 1..n. A route from 1 to n may revisit cities and roads. Its score is the smallest road distance used. Return the minimum possible score. Cities1 and n are connected; other components may exist.",
      "Đầu vào {n,roads}; mỗi đường vô hướng là [thànhPhốA,thànhPhốB,khoảngCách] với ID 1..n. Tuyến từ 1 tới n có thể đi lại thành phố và đường đã qua. Điểm của tuyến là khoảng cách đường nhỏ nhất được dùng. Trả điểm nhỏ nhất có thể. Thành phố1 và n liên thông; có thể có thành phần khác.",
    ),
    c(
      "2<=n<=1000;1..2000 roads, distinct endpoints per road, positive weights1..1000000. Parallel roads are allowed.",
      "2<=n<=1000; có 1..2000 đường, hai đầu mỗi đường khác nhau, trọng số dương 1..1000000. Cho phép nhiều đường song song.",
    ),
    [
      {
        input: {
          n: 4,
          roads: [
            [1, 2, 9],
            [2, 3, 7],
            [2, 4, 1],
          ],
        },
        output: 1,
      },
      {
        input: {
          n: 2,
          roads: [
            [1, 2, 8],
            [1, 2, 3],
          ],
        },
        output: 3,
      },
      {
        input: {
          n: 4,
          roads: [
            [1, 4, 6],
            [2, 3, 1],
          ],
        },
        output: 6,
      },
    ],
    t(
      "Revisiting roads allows a detour to any edge in the component containing1.",
      "Được đi lại đường nên có thể vòng tới bất kỳ cạnh nào trong thành phần chứa1.",
    ),
    t(
      "Traverse the component of 1 and take its smallest edge weight. Any such edge can be included in a walk from 1 to n by detouring and returning. O(n+E) time and space.",
      "Duyệt thành phần chứa1 và lấy trọng số cạnh nhỏ nhất. Có thể đưa mọi cạnh đó vào một lượt đi từ 1 tới n bằng cách đi vòng rồi quay lại. Thời gian và bộ nhớ O(n+E).",
    ),
  ),
  p(
    "number-of-closed-islands",
    "Đếm đảo đất kín",
    t(
      "Input {grid};0 is land and 1 is water. Land cells connect in four directions. A closed island is a land component containing no boundary cell. Return the number of closed islands, counting components rather than cells.",
      "Đầu vào {grid};0 là đất, 1 là nước. Các ô đất nối theo bốn hướng. Đảo kín là thành phần đất không chứa ô nào ở biên bản đồ. Trả số đảo kín, đếm thành phần thay vì số ô.",
    ),
    c(
      "Rectangular grid, 1..50 rows and 1..50 columns; cells 0 or 1.",
      "Lưới chữ nhật, 1..50 hàng và 1..50 cột; ô chứa 0 hoặc 1.",
    ),
    [
      {
        input: {
          grid: [
            [1, 1, 1, 1],
            [1, 0, 0, 1],
            [1, 0, 1, 1],
            [1, 1, 1, 1],
          ],
        },
        output: 1,
      },
      {
        input: {
          grid: [
            [0, 1],
            [1, 0],
          ],
        },
        output: 0,
      },
      { input: { grid: [[1]] }, output: 0 },
    ],
    t(
      "Touching the border at even one cell makes the entire component open.",
      "Chỉ một ô chạm biên cũng khiến cả thành phần không còn kín.",
    ),
    t(
      "Flood-fill each unvisited land component and record whether it touches a border. Count only components with no border contact. O(RC) time and space.",
      "Tô loang từng thành phần đất chưa thăm và ghi nhận có chạm biên không. Chỉ đếm thành phần không chạm biên. Thời gian và bộ nhớ O(RC).",
    ),
  ),
  p(
    "number-of-enclaves",
    "Đếm ô đất không thể ra biên",
    t(
      "Input {grid};1 is land and 0 is water. From land, movement is allowed only to land in four directions. Return the number of land cells that cannot reach the boundary, counting cells rather than islands.",
      "Đầu vào {grid};1 là đất, 0 là nước. Từ đất chỉ được đi sang đất theo bốn hướng. Trả số ô đất không thể đi tới biên, đếm ô thay vì số đảo.",
    ),
    c(
      "Rectangular grid, 1..50 rows and 1..50 columns; cells 0 or 1.",
      "Lưới chữ nhật, 1..50 hàng và 1..50 cột; ô chứa 0 hoặc 1.",
    ),
    [
      {
        input: {
          grid: [
            [0, 0, 0, 0],
            [0, 1, 1, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 0],
          ],
        },
        output: 3,
      },
      {
        input: {
          grid: [
            [1, 0],
            [0, 1],
          ],
        },
        output: 0,
      },
      { input: { grid: [[0]] }, output: 0 },
    ],
    t(
      "All cells in a border-connected land component can leave the map.",
      "Mọi ô trong thành phần đất nối với biên đều có thể ra ngoài bản đồ.",
    ),
    t(
      "Find each land component with flood fill. Add its size only if it contains no boundary cell. O(RC) time and space.",
      "Tìm từng thành phần đất bằng tô loang. Chỉ cộng kích thước nếu thành phần không có ô biên. Thời gian và bộ nhớ O(RC).",
    ),
  ),
  p(
    "minimum-number-of-vertices-to-reach-all-nodes",
    "Tập nút bắt đầu nhỏ nhất để tới toàn đồ thị",
    t(
      "Input {n,edges} is a directed acyclic graph on IDs 0..n-1. Return the smallest set of starting vertices from which every vertex is reachable, including each start itself. Return IDs sorted increasingly. The minimum set is unique for a DAG; an empty graph returns[]. Repeated edges are allowed.",
      "Đầu vào {n,edges} là đồ thị có hướng không chu trình với ID 0..n-1. Trả tập nút bắt đầu nhỏ nhất để đi tới mọi nút, tính cả chính nút bắt đầu. Trả ID tăng dần. Tập nhỏ nhất là duy nhất với DAG; đồ thị rỗng trả[]. Cho phép cạnh lặp.",
    ),
    c(
      "0<=n<=1000;0..5000 edges [from,to] with valid endpoints; the graph is acyclic.",
      "0<=n<=1000; có 0..5000 cạnh [từ,đến] với đầu mút hợp lệ; đồ thị không chu trình.",
    ),
    [
      {
        input: {
          n: 5,
          edges: [
            [0, 2],
            [1, 2],
            [2, 3],
          ],
        },
        output: [0, 1, 4],
      },
      { input: { n: 0, edges: [] }, output: [] },
      {
        input: {
          n: 3,
          edges: [
            [2, 1],
            [1, 0],
          ],
        },
        output: [2],
      },
    ],
    t(
      "A vertex with no incoming edge cannot be reached from another starting vertex.",
      "Nút không có cạnh vào không thể đi tới từ một nút bắt đầu khác.",
    ),
    t(
      "Mark every edge destination. Return all unmarked IDs; these sources reach every node in a finite DAG, and each is necessary. O(n+E) time and O(n) space.",
      "Đánh dấu mọi đích của cạnh. Trả các ID chưa đánh dấu; trong DAG hữu hạn, các nguồn này tới được mọi nút và mỗi nguồn đều cần thiết. Thời gian O(n+E), bộ nhớ O(n).",
    ),
  ),
  p(
    "is-graph-bipartite",
    "Kiểm tra đồ thị hai phía",
    t(
      "Input {n,edges} is an undirected graph on IDs 0..n-1. Return whether the vertices can be split into two groups so every edge connects different groups. Check every connected component. Repeated edges are allowed; a self-loop makes the answer false. The empty graph is bipartite.",
      "Đầu vào {n,edges} là đồ thị vô hướng với ID 0..n-1. Trả về liệu có thể chia các nút thành hai nhóm sao cho mỗi cạnh nối hai nhóm khác nhau hay không. Kiểm tra mọi thành phần liên thông. Cho phép cạnh lặp; cạnh tự nối khiến kết quả false. Đồ thị rỗng là đồ thị hai phía.",
    ),
    c(
      "0<=n<=1000;0..5000 edges [u,v] with valid endpoints.",
      "0<=n<=1000; có 0..5000 cạnh [u,v] với đầu mút hợp lệ.",
    ),
    [
      {
        input: {
          n: 5,
          edges: [
            [0, 1],
            [2, 3],
            [3, 4],
            [4, 2],
          ],
        },
        output: false,
      },
      {
        input: {
          n: 4,
          edges: [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 0],
          ],
        },
        output: true,
      },
      { input: { n: 1, edges: [[0, 0]] }, output: false },
    ],
    t(
      "A disconnected odd cycle must still be detected.",
      "Vẫn phải phát hiện chu trình lẻ trong thành phần tách rời.",
    ),
    t(
      "BFS each uncolored component, assigning opposite colors across edges. Any edge joining equal colors is a contradiction. O(n+E) time and space.",
      "BFS từng thành phần chưa tô màu, gán màu đối lập qua mỗi cạnh. Cạnh nối hai màu giống nhau tạo mâu thuẫn. Thời gian và bộ nhớ O(n+E).",
    ),
  ),
  p(
    "evaluate-division",
    "Tính thương từ các phương trình tỉ lệ",
    t(
      "Input {equations,queries}. Each equation {a,b,ratio:{numerator,denominator}} states a/b=numerator/denominator, a positive exact rational. All equations are mutually consistent. For each query [a,b], return their reduced exact ratio as {numerator:decimalString,denominator:decimalString}, or null when either variable is unknown or they are disconnected. A known variable divided by itself returns 1/1; an unknown variable divided by itself returns null. Never return floating-point approximations.",
      "Đầu vào {equations,queries}. Mỗi phương trình {a,b,ratio:{numerator,denominator}} nói a/b=numerator/denominator, là phân số dương chính xác. Các phương trình nhất quán với nhau. Với mỗi truy vấn [a,b], trả phân số tối giản chính xác dạng {numerator:chuỗiSố,denominator:chuỗiSố}, hoặc null nếu có biến chưa biết hay hai biến không liên thông. Biến đã biết chia chính nó trả 1/1; biến chưa biết chia chính nó trả null. Không trả số thực xấp xỉ.",
    ),
    c(
      "0..100 equations, at most 30 distinct equation variables, 0..100 queries. Variable names match [a-z][a-z0-9]{0, 7}. Input numerators/denominators are 1..1000 and need not be reduced. Output decimal strings are canonical positive integers; denominator>0 and gcd=1. Products may exceed 53-bit integers.",
      "Có 0..100 phương trình, tối đa 30 biến khác nhau trong phương trình, 0..100 truy vấn. Tên biến khớp [a-z][a-z0-9]{0, 7}. Tử/mẫu đầu vào trong 1..1000, không cần tối giản. Chuỗi số đầu ra là số nguyên dương chuẩn; mẫu>0 và gcd=1. Tích có thể vượt số nguyên 53 bit.",
    ),
    [
      {
        input: {
          equations: [
            { a: "x", b: "y", ratio: { numerator: 3, denominator: 2 } },
            { a: "y", b: "z", ratio: { numerator: 5, denominator: 3 } },
          ],
          queries: [
            ["x", "z"],
            ["z", "x"],
            ["x", "x"],
            ["q", "q"],
          ],
        },
        output: [rational("5", "2"), rational("2", "5"), rational("1"), null],
      },
      { input: { equations: [], queries: [["q", "q"]] }, output: [null] },
      {
        input: {
          equations: [
            { a: "a", b: "b", ratio: { numerator: 2, denominator: 4 } },
          ],
          queries: [
            ["a", "b"],
            ["b", "a"],
          ],
        },
        output: [rational("1", "2"), rational("2")],
      },
    ],
    t(
      "Store a variable's ratio to its component root, not just component membership.",
      "Lưu tỉ lệ của biến so với gốc thành phần, không chỉ lưu thuộc thành phần nào.",
    ),
    t(
      "Use a weighted disjoint-set forest storing exact rational node/parent ratios. Joining an equation aligns root ratios; queries divide the two node/root ratios. This reference uses union without path compression: O((E+Q)V) parent steps and O(V) rational state, with big-integer gcd costs depending on operand length.",
      "Dùng rừng tập hợp rời có trọng số lưu phân số chính xác nút/cha. Ghép phương trình sẽ điều chỉnh tỉ lệ hai gốc; truy vấn chia hai tỉ lệ nút/gốc. Bản tham chiếu dùng phép hợp không nén đường: O((E+Q)V) bước đi qua cha, lưu O(V) phân số; chi phí gcd số lớn phụ thuộc độ dài toán hạng.",
    ),
  ),
  p(
    "detonate-the-maximum-bombs",
    "Số bom có thể kích nổ nhiều nhất",
    t(
      "Input {bombs}; each bomb [x,y,radius] triggers every bomb whose center is within its radius, including the circle boundary. Triggered bombs can continue the chain. Return the maximum number detonated by choosing one initial bomb, or 0 when the list is empty. Trigger reach is directed: being reached does not imply reaching back.",
      "Đầu vào {bombs}; mỗi bom [x,y,bánKính] kích hoạt mọi bom có tâm nằm trong bán kính, gồm cả đường tròn biên. Bom được kích hoạt tiếp tục gây nổ dây chuyền. Trả số bom nổ nhiều nhất khi chọn một bom ban đầu, hoặc 0 nếu danh sách rỗng. Khả năng kích hoạt có hướng: bị bom khác kích hoạt không có nghĩa là kích hoạt ngược lại được.",
    ),
    c(
      "0..100 bombs; coordinates -1000000..1000000, radius 0..1000000. Squared-distance arithmetic stays within safe integer range.",
      "Có 0..100 bom; tọa độ -1000000..1000000, bán kính 0..1000000. Phép tính khoảng cách bình phương nằm trong miền số nguyên an toàn.",
    ),
    [
      {
        input: {
          bombs: [
            [-2, 0, 2],
            [0, 0, 0],
            [2, 0, 2],
          ],
        },
        output: 2,
      },
      {
        input: {
          bombs: [
            [0, 0, 5],
            [3, 4, 0],
          ],
        },
        output: 2,
      },
      { input: { bombs: [] }, output: 0 },
    ],
    t(
      "Compare squared distance with squared radius and preserve edge direction.",
      "So bình phương khoảng cách với bình phương bán kính, giữ đúng hướng cạnh.",
    ),
    t(
      "Build directed trigger edges, then run reachability from each possible first bomb. O(n²+n(n+E)) time and O(n²) space, at most O(n³) time.",
      "Lập cạnh kích hoạt có hướng rồi tìm các nút đi tới được từ từng bom đầu tiên. Thời gian O(n²+n(n+E)), bộ nhớ O(n²); thời gian tối đa O(n³).",
    ),
  ),
  p(
    "largest-color-value-in-a-directed-graph",
    "Số lần lặp màu lớn nhất trên một đường có hướng",
    t(
      "Input {colors,edges}; node i has color colors[i] and edges are directed [from,to]. For any nonempty directed path, its color value is the largest frequency of one color along that path. Return the greatest color value over all paths, or -1 if any directed cycle exists anywhere, even in a disconnected component.",
      "Đầu vào {colors,edges}; nút i có màu colors[i], cạnh có hướng dạng [từ,đến]. Với mỗi đường đi có hướng không rỗng, giá trị màu là tần suất lớn nhất của một màu trên đường đó. Trả giá trị lớn nhất qua mọi đường đi, hoặc -1 nếu có chu trình có hướng ở bất kỳ đâu, kể cả thành phần tách rời.",
    ),
    c(
      "colors has 1..200 lowercase a-z characters; IDs 0..colors.length-1; 0..2000 edges, valid endpoints; parallel edges and self-loops are allowed.",
      "colors có 1..200 ký tự thường a-z; ID 0..colors.length-1. Có 0..2000 cạnh, đầu mút hợp lệ; cho phép cạnh song song và tự nối.",
    ),
    [
      {
        input: {
          colors: "abaca",
          edges: [
            [0, 1],
            [0, 2],
            [2, 3],
            [3, 4],
          ],
        },
        output: 3,
      },
      {
        input: {
          colors: "ab",
          edges: [
            [0, 1],
            [1, 0],
          ],
        },
        output: -1,
      },
      { input: { colors: "aaa", edges: [] }, output: 1 },
    ],
    t(
      "For each node, track 26 best color counts from paths ending there.",
      "Với mỗi nút, theo dõi 26 số đếm màu tốt nhất trên các đường kết thúc tại nút đó.",
    ),
    t(
      "Process zero-indegree nodes in topological order, add the node's own color, and propagate componentwise maxima to successors. If fewer than n nodes are processed, return -1. O(26(n+E)) time and O(26n+E) space.",
      "Xử lý nút có bậc vào 0 theo thứ tự tô-pô, cộng màu của chính nút rồi truyền giá trị lớn nhất của từng màu sang các nút sau. Nếu xử lý chưa đủ n nút, trả -1. Thời gian O(26(n+E)), bộ nhớ O(26n+E).",
    ),
  ),
  p(
    "minimum-number-of-days-to-eat-n-oranges",
    "Số ngày ít nhất để ăn hết cam",
    t(
      "Input {n}. Each day choose exactly one action: eat1 orange; if n is divisible by2, eat half; or if n is divisible by3, eat two thirds. Here n is the number remaining before that day. Return the fewest days to reach0. Having0 oranges takes0 days.",
      "Đầu vào {n}. Mỗi ngày chọn đúng một cách: ăn 1 quả; nếu n chia hết cho2, ăn một nửa; hoặc nếu n chia hết cho3, ăn hai phần ba. n ở đây là số quả còn lại trước ngày đó. Trả số ngày ít nhất để còn 0 quả. Có 0 quả thì mất 0 ngày.",
    ),
    c(
      "0<=n<=1000000000000; n is a safe integer.",
      "0<=n<=1000000000000; n là số nguyên an toàn.",
    ),
    [
      { input: { n: 9 }, output: 3 },
      { input: { n: 0 }, output: 0 },
      { input: { n: 10 }, output: 4 },
    ],
    t(
      "Pay n%2 or n%3 single-orange days to reach the next useful division.",
      "Dùng n%2 hoặc n%3 ngày ăn từng quả để tới lần chia có ích tiếp theo.",
    ),
    t(
      "Memoize f(0)=0,f(1)=1 and f(n)=1+min(n%2+f(floor(n/2)),n%3+f(floor(n/3))). Every division branch reduces n. There are O(log²(n+1)) distinct quotient states, with the same time and memo space.",
      "Ghi nhớ f(0)=0,f(1)=1 và f(n)=1+min(n%2+f(floor(n/2)),n%3+f(floor(n/3))). Mỗi nhánh chia làm n nhỏ đi. Có O(log²(n+1)) trạng thái thương khác nhau; thời gian và bộ nhớ ghi nhớ cùng mức đó.",
    ),
  ),
  p(
    "word-ladder",
    "Chuỗi đổi từ ngắn nhất",
    t(
      "Input {begin,end,words}. Each step changes exactly one letter, and every word reached after a step must appear in words. Return the number of words in a shortest sequence from begin to end, counting both endpoints, or 0 if none exists. If begin=end, return 1 even when it is absent from words. Repeated dictionary entries do not add new choices.",
      "Đầu vào {begin,end,words}. Mỗi bước đổi đúng một chữ cái; mọi từ đạt được sau một bước phải nằm trong words. Trả số từ của chuỗi ngắn nhất từ begin tới end, tính cả hai đầu, hoặc 0 nếu không có. Nếu begin=end, trả 1 dù từ đó không nằm trong words. Từ lặp trong từ điển không tạo lựa chọn mới.",
    ),
    c(
      "All words use lowercase a-z, have the same length 1..8; words contains 0..200 entries.",
      "Mọi từ dùng chữ thường a-z, có cùng độ dài 1..8; words có 0..200 phần tử.",
    ),
    [
      {
        input: {
          begin: "map",
          end: "sun",
          words: ["sap", "sup", "sun", "man"],
        },
        output: 4,
      },
      { input: { begin: "a", end: "c", words: ["b"] }, output: 0 },
      { input: { begin: "oak", end: "oak", words: [] }, output: 1 },
    ],
    t(
      "Breadth-first search finds the fewest transformations; remember to count the initial word.",
      "BFS tìm số lần đổi ít nhất; nhớ tính cả từ ban đầu.",
    ),
    t(
      "BFS through dictionary words, generating neighbors by replacing each character with a-z and removing visited words. With string construction/hashing, O(26NL²) time and O(NL) stored characters for N dictionary words of length L.",
      "BFS qua từ điển, tạo láng giềng bằng cách thay mỗi ký tự bằng a-z và loại từ đã thăm. Tính cả tạo chuỗi và băm, thời gian O(26NL²), lưu O(NL) ký tự với N từ dài L.",
    ),
  ),
  p(
    "path-with-minimum-effort",
    "Đường đi có chênh lệch độ cao nhỏ nhất",
    t(
      "Input {heights}, a rectangular height map. Move in four directions from the top-left to the bottom-right cell. A path's effort is the largest absolute height difference between consecutive cells. Return the smallest possible effort. A one-cell path has effort0.",
      "Đầu vào {heights}, bản đồ độ cao chữ nhật. Đi theo bốn hướng từ ô trên trái tới ô dưới phải. Công sức của đường đi là chênh lệch độ cao tuyệt đối lớn nhất giữa hai ô liên tiếp. Trả công sức nhỏ nhất có thể. Đường chỉ có một ô có công sức0.",
    ),
    c(
      "1..30 rows and 1..30 columns; heights0..1000000.",
      "Có 1..30 hàng và 1..30 cột; độ cao 0..1000000.",
    ),
    [
      {
        input: {
          heights: [
            [1, 9],
            [3, 4],
          ],
        },
        output: 2,
      },
      { input: { heights: [[7]] }, output: 0 },
      { input: { heights: [[1, 100, 1]] }, output: 99 },
    ],
    t(
      "Extend a path by taking max(previousEffort,newEdgeDifference), rather than adding differences.",
      "Nối đường bằng max(côngSứcTrước,chênhLệchCạnhMới), không cộng các chênh lệch.",
    ),
    t(
      "Run Dijkstra with the minimax relaxation and a min-heap. Finalizing the destination gives its least possible maximum edge cost. O(RC log(RC)) time and O(RC) space.",
      "Chạy Dijkstra với phép cập nhật min-max và heap nhỏ nhất. Khi chốt đích, ta có trọng số cạnh lớn nhất nhỏ nhất có thể. Thời gian O(RC log(RC)), bộ nhớ O(RC).",
    ),
  ),
  p(
    "reconstruct-itinerary",
    "Dựng lịch bay dùng mọi vé",
    t(
      "Input {tickets}, directed airport pairs [from,to]. Starting at JFK, use each ticket exactly once, including duplicate tickets. Return the complete airport sequence whose lexicographic order is smallest among all valid complete itineraries. Compare three-letter airport codes character by character. A complete itinerary is guaranteed; no tickets returns ['JFK'].",
      "Đầu vào {tickets}, các cặp sân bay có hướng [đi,đến]. Bắt đầu tại JFK, dùng mỗi vé đúng một lần, gồm cả vé trùng. Trả toàn bộ dãy sân bay nhỏ nhất theo thứ tự từ điển trong các lịch dùng hết vé hợp lệ. So mã sân bay ba chữ theo từng ký tự. Luôn có lịch đầy đủ; không có vé trả ['JFK'].",
    ),
    c(
      "0..200 tickets; airport codes are exactly three uppercase A-Z letters. Self-routes and repeated tickets are allowed; all tickets participate in a trail from JFK.",
      "Có 0..200 vé; mã sân bay gồm đúng ba chữ hoa A-Z. Cho phép tuyến tự quay lại và vé trùng; mọi vé cùng tham gia một đường dùng hết vé từ JFK.",
    ),
    [
      {
        input: {
          tickets: [
            ["JFK", "AAA"],
            ["JFK", "BBB"],
            ["BBB", "JFK"],
          ],
        },
        output: ["JFK", "BBB", "JFK", "AAA"],
      },
      { input: { tickets: [] }, output: ["JFK"] },
      {
        input: {
          tickets: [
            ["JFK", "AAA"],
            ["AAA", "JFK"],
            ["JFK", "AAA"],
          ],
        },
        output: ["JFK", "AAA", "JFK", "AAA"],
      },
    ],
    t(
      "Taking the smallest next airport blindly can strand unused tickets.",
      "Chọn ngay sân bay kế tiếp nhỏ nhất có thể khiến vé còn lại không dùng được.",
    ),
    t(
      "Sort each departure's destinations in reverse order. Use Hierholzer's stack traversal, consuming the smallest remaining edge and appending airports only after their outgoing edges are exhausted; reverse the result. O(E log E) time and O(E) space.",
      "Sắp điểm đến của mỗi nơi khởi hành theo thứ tự giảm. Dùng ngăn xếp Hierholzer, tiêu thụ cạnh nhỏ nhất còn lại và chỉ thêm sân bay vào kết quả khi đã hết cạnh ra; đảo kết quả sau cùng. Thời gian O(E log E), bộ nhớ O(E).",
    ),
  ),
  p(
    "min-cost-to-connect-all-points",
    "Chi phí nhỏ nhất để nối mọi điểm",
    t(
      "Input {points}, integer coordinate pairs [x,y]. An edge between two point indices costs their Manhattan distance |dx|+|dy|. Return the minimum total cost of connecting all point indices. Coincident points remain separate vertices with zero-cost connections. Zero or one point costs 0.",
      "Đầu vào {points}, các cặp tọa độ nguyên [x,y]. Cạnh giữa hai chỉ số điểm có chi phí Manhattan |dx|+|dy|. Trả tổng chi phí nhỏ nhất để nối mọi chỉ số điểm. Các điểm trùng tọa độ vẫn là nút riêng, có cạnh chi phí 0. Có 0 hoặc 1 điểm thì chi phí 0.",
    ),
    c(
      "0..150 points; coordinates -1000000..1000000. Result<=596000000.",
      "Có 0..150 điểm; tọa độ -1000000..1000000. Kết quả<=596000000.",
    ),
    [
      {
        input: {
          points: [
            [0, 0],
            [4, 0],
            [1, 0],
          ],
        },
        output: 4,
      },
      { input: { points: [] }, output: 0 },
      {
        input: {
          points: [
            [2, -3],
            [2, -3],
          ],
        },
        output: 0,
      },
    ],
    t(
      "For each unconnected point, keep its cheapest edge to the growing connected set.",
      "Với mỗi điểm chưa nối, giữ cạnh rẻ nhất tới tập điểm đã nối.",
    ),
    t(
      "Use dense Prim: repeatedly choose the unvisited point with minimum connection cost, then update all remaining point distances. O(n²) time and O(n) space without constructing all edges.",
      "Dùng Prim cho đồ thị đầy đủ: chọn điểm chưa thăm có chi phí nối nhỏ nhất, rồi cập nhật khoảng cách tới các điểm còn lại. Thời gian O(n²), bộ nhớ O(n), không cần tạo toàn bộ cạnh.",
    ),
  ),
  p(
    "network-delay-time",
    "Thời gian để tín hiệu tới toàn mạng",
    t(
      "Input {n,times,start}; each directed edge [from,to,time] uses IDs 1..n. A signal starts at start at time 0 and can follow every outgoing route in parallel. Return when all nodes have received it, using shortest travel time to each node, or -1 if any node is unreachable. Zero-time and parallel edges are allowed.",
      "Đầu vào {n,times,start}; mỗi cạnh có hướng [từ,đến,thờiGian] dùng ID 1..n. Tín hiệu bắt đầu ở start lúc 0 và có thể đi các tuyến ra song song. Trả thời điểm mọi nút nhận được tín hiệu, dùng thời gian ngắn nhất tới từng nút, hoặc -1 nếu có nút không tới được. Cho phép cạnh thời gian0 và cạnh song song.",
    ),
    c(
      "1<=n<=300;0..2000 edges with valid IDs; times0..1000000, start valid. Result<=299000000.",
      "1<=n<=300; có 0..2000 cạnh với ID hợp lệ; thời gian0..1000000, start hợp lệ. Kết quả<=299000000.",
    ),
    [
      {
        input: {
          n: 3,
          times: [
            [1, 2, 4],
            [2, 3, 3],
            [1, 3, 10],
          ],
          start: 1,
        },
        output: 7,
      },
      { input: { n: 3, times: [[1, 2, 1]], start: 1 }, output: -1 },
      { input: { n: 1, times: [], start: 1 }, output: 0 },
    ],
    t(
      "The answer is the largest finite shortest-path arrival time, provided every node is reached.",
      "Đáp án là thời điểm đến ngắn nhất lớn nhất, với điều kiện mọi nút đều được tới.",
    ),
    t(
      "Run heap-based Dijkstra from start with nonnegative edge times. Return the maximum distance if all are finite. O((n+E) log(n+E)) time and O(n+E) space.",
      "Chạy Dijkstra dùng heap từ start với thời gian cạnh không âm. Trả khoảng cách lớn nhất nếu mọi khoảng cách hữu hạn. Thời gian O((n+E) log(n+E)), bộ nhớ O(n+E).",
    ),
  ),
  p(
    "path-with-maximum-probability",
    "Xác suất thành công lớn nhất của đường đi",
    t(
      "Input {n,edges,start,end}. Each undirected edge [u,v,numerator,denominator] has an exact success probability numerator/denominator. Independent edge successes multiply along a path. Return the largest path probability as a reduced object {numerator:decimalString,denominator:decimalString}. start=end has probability 1/1; no positive-probability route returns 0/1. Return exact fractions, without floating-point rounding.",
      "Đầu vào {n,edges,start,end}. Mỗi cạnh vô hướng [u,v,tử,mẫu] có xác suất thành công chính xác tử/mẫu. Xác suất các cạnh độc lập nhân với nhau dọc đường. Trả xác suất đường đi lớn nhất dưới dạng tối giản {numerator:chuỗiSố,denominator:chuỗiSố}. start=end có xác suất1/1; không có tuyến xác suất dương thì trả 0/1. Trả phân số chính xác, không làm tròn số thực.",
    ),
    c(
      "1<=n<=100;0..1000 edges with IDs 0..n-1;0<=numerator<=denominator<=1000000 and denominator>=1. Parallel edges/self-loops are allowed. Output numerator is canonical nonnegative decimal, denominator canonical positive decimal, gcd=1; products may exceed 53 bits.",
      "1<=n<=100; có 0..1000 cạnh với ID 0..n-1;0<=tử<=mẫu<=1000000 và mẫu>=1. Cho phép cạnh song song/tự nối. Tử đầu ra là chuỗi thập phân không âm chuẩn, mẫu là chuỗi dương chuẩn, gcd=1; tích có thể vượt 53 bit.",
    ),
    [
      {
        input: {
          n: 3,
          edges: [
            [0, 1, 1, 2],
            [1, 2, 3, 4],
            [0, 2, 1, 3],
          ],
          start: 0,
          end: 2,
        },
        output: rational("3", "8"),
      },
      { input: { n: 1, edges: [], start: 0, end: 0 }, output: rational("1") },
      { input: { n: 2, edges: [], start: 0, end: 1 }, output: rational("0") },
    ],
    t(
      "Probabilities never exceed1, so extending a path cannot improve its current probability.",
      "Xác suất không vượt1 nên nối thêm cạnh không thể làm xác suất hiện tại tăng lên.",
    ),
    t(
      "Use maximum-product Dijkstra, selecting the unvisited node with greatest exact rational probability and relaxing products. This dense selection takes O(n²+E) rational operations and O(n+E) storage; big-integer multiplication/gcd costs depend on path length.",
      "Dùng Dijkstra tích lớn nhất, chọn nút chưa thăm có xác suất phân số chính xác lớn nhất rồi cập nhật tích. Cách chọn tuyến tính này dùng O(n²+E) phép toán phân số và O(n+E) bộ nhớ; chi phí nhân/gcd số lớn phụ thuộc độ dài đường đi.",
    ),
  ),
  p(
    "swim-in-rising-water",
    "Thời điểm sớm nhất bơi qua bản đồ",
    t(
      "Input {grid}, a square elevation map. At time t, cells of elevation<=t are available. Starting at the top-left, move in four directions through available cells to the bottom-right. Return the smallest t that permits a route; the starting cell must also be available. Movement itself adds no time.",
      "Đầu vào {grid}, bản đồ độ cao vuông. Tại thời điểm t, ô có độ cao<=t được đi qua. Từ góc trên trái, đi theo bốn hướng qua các ô được phép tới góc dưới phải. Trả t nhỏ nhất cho phép có tuyến; ô bắt đầu cũng phải được phép. Việc di chuyển không tốn thêm thời gian.",
    ),
    c(
      "n×n grid, 1<=n<=25; all elevations are distinct and form a permutation of 0..n²-1.",
      "Lưới n×n, 1<=n<=25; mọi độ cao khác nhau, tạo hoán vị của 0..n²-1.",
    ),
    [
      {
        input: {
          grid: [
            [0, 3],
            [2, 1],
          ],
        },
        output: 2,
      },
      { input: { grid: [[0]] }, output: 0 },
      {
        input: {
          grid: [
            [3, 0],
            [2, 1],
          ],
        },
        output: 3,
      },
    ],
    t(
      "A path's required time is its largest cell elevation, including both endpoints.",
      "Thời gian cần cho một đường là độ cao ô lớn nhất trên đường, gồm cả hai đầu.",
    ),
    t(
      "Run minimax Dijkstra with initial cost grid[0][0]; relaxing a cell takes max(previousCost,cellElevation). O(n² log(n²)) time and O(n²) space.",
      "Chạy Dijkstra min-max với chi phí ban đầu grid[0][0]; cập nhật ô bằng max(chiPhíTrước,độCaoÔ). Thời gian O(n² log(n²)), bộ nhớ O(n²).",
    ),
  ),
  p(
    "alien-dictionary",
    "Suy ra thứ tự chữ cái từ từ điển",
    t(
      "Input {words}, already sorted according to an unknown ordering of lowercase letters. Return any string containing each letter seen in words exactly once that makes the entire list lexicographically nondecreasing. Compare the first differing letter; a proper prefix must come before its longer word. Return '' if no valid ordering exists. When no letters appear, the valid ordering is also ''. Repeated words and empty words are allowed.",
      "Đầu vào {words}, đã được sắp theo một thứ tự chưa biết của các chữ thường. Trả bất kỳ chuỗi nào chứa mỗi chữ xuất hiện trong words đúng một lần và khiến cả danh sách không giảm theo thứ tự từ điển. So chữ khác nhau đầu tiên; từ là tiền tố thực sự phải đứng trước từ dài hơn. Trả '' nếu không có thứ tự hợp lệ. Khi không có chữ nào, thứ tự hợp lệ cũng là ''. Cho phép từ lặp và từ rỗng.",
    ),
    c(
      "0..200 words, each0..20 lowercase a-z characters. Any valid letter order is accepted; no extra or missing letters.",
      "Có 0..200 từ, mỗi từ gồm 0..20 chữ thường a-z. Chấp nhận mọi thứ tự chữ hợp lệ; không thêm hoặc thiếu chữ.",
    ),
    [
      { input: { words: ["za", "zb", "ca", "cb"] }, output: "zabc" },
      { input: { words: ["ab", "a"] }, output: "" },
      { input: { words: ["m", "n", "m"] }, output: "" },
    ],
    t(
      "Only the first differing character of adjacent words yields an ordering constraint.",
      "Chỉ ký tự khác đầu tiên của hai từ liền nhau tạo ràng buộc thứ tự.",
    ),
    t(
      "Reject a longer word preceding its proper prefix. Add one precedence edge per first difference, deduplicate edges, and topologically sort all observed letters. A cycle means no order exists. O(total characters+V² log(V+1)+E) time for sorted-array queue selection, O(V+E) space; V<=26.",
      "Từ chối từ dài đứng trước tiền tố thực sự của nó. Thêm một cạnh trước-sau cho mỗi khác biệt đầu tiên, bỏ cạnh trùng rồi sắp tô-pô mọi chữ đã thấy. Có chu trình thì không có thứ tự hợp lệ. Với hàng đợi mảng sắp thứ tự, thời gian O(tổng ký tự+V² log(V+1)+E), bộ nhớ O(V+E); V<=26.",
    ),
    "alien-alphabet-order-v1",
  ),
  p(
    "cheapest-flights-within-k-stops",
    "Chuyến bay rẻ nhất với số điểm dừng giới hạn",
    t(
      "Input {n,flights,src,dst,k}; each directed flight is [from,to,cost]. Return the smallest total price from src to dst using at most k intermediate stops, meaning at most k+1 flights. Return -1 if impossible. src=dst costs 0 using no flights. Parallel flights are allowed.",
      "Đầu vào {n,flights,src,dst,k}; mỗi chuyến có hướng là [từ,đến,giá]. Trả tổng giá nhỏ nhất từ src tới dst với tối đa k điểm dừng trung gian, tức tối đa k+1 chuyến bay. Không thể đi thì trả -1. src=dst có giá 0 khi không đi chuyến nào. Cho phép chuyến song song.",
    ),
    c(
      "1<=n<=100; IDs 0..n-1;0..1000 flights with distinct endpoints and prices1..1000000;0<=k<n. Result<=100000000.",
      "1<=n<=100; ID 0..n-1; có 0..1000 chuyến với hai đầu khác nhau, giá 1..1000000;0<=k<n. Kết quả<=100000000.",
    ),
    [
      {
        input: {
          n: 3,
          flights: [
            [0, 1, 2],
            [1, 2, 2],
            [0, 2, 9],
          ],
          src: 0,
          dst: 2,
          k: 0,
        },
        output: 9,
      },
      {
        input: {
          n: 3,
          flights: [
            [0, 1, 2],
            [1, 2, 2],
            [0, 2, 9],
          ],
          src: 0,
          dst: 2,
          k: 1,
        },
        output: 4,
      },
      { input: { n: 2, flights: [], src: 0, dst: 1, k: 1 }, output: -1 },
    ],
    t(
      "Each relaxation round must read the previous round, so one round cannot use multiple new flights.",
      "Mỗi vòng cập nhật phải đọc vòng trước để một vòng không dùng nhiều chuyến mới.",
    ),
    t(
      "Apply at most k+1 Bellman-Ford rounds using separate old/new distance arrays. Keep earlier distances to represent fewer flights. O((k+1)E+n(k+1)) time and O(n) distance space.",
      "Chạy tối đa k+1 vòng Bellman-Ford với mảng khoảng cách cũ/mới riêng. Giữ khoảng cách trước để biểu diễn ít chuyến hơn. Thời gian O((k+1)E+n(k+1)), bộ nhớ khoảng cách O(n).",
    ),
  ),
  p(
    "number-of-good-paths",
    "Đếm đường đi có giá trị hai đầu lớn nhất",
    t(
      "Input {values,edges}, an undirected tree on IDs 0..values.length-1. A good path has equal endpoint values and every node on it has value no larger than those endpoints. Count each unordered endpoint pair once, including each single-node path. Return the number of good paths.",
      "Đầu vào {values,edges}, một cây vô hướng với ID 0..values.length-1. Đường đi tốt có giá trị hai đầu bằng nhau và mọi nút trên đường có giá trị không lớn hơn hai đầu. Đếm mỗi cặp đầu mút không thứ tự đúng một lần, gồm cả đường chỉ có một nút. Trả số đường đi tốt.",
    ),
    c(
      "1..500 values in -1000000..1000000; exactly n-1 edges [u,v], valid IDs, connected and acyclic. Result<=125250.",
      "Có 1..500 giá trị trong -1000000..1000000; đúng n-1 cạnh [u,v], ID hợp lệ, liên thông và không chu trình. Kết quả<=125250.",
    ),
    [
      {
        input: {
          values: [1, 2, 1],
          edges: [
            [0, 1],
            [1, 2],
          ],
        },
        output: 3,
      },
      {
        input: {
          values: [5, 5, 5],
          edges: [
            [0, 1],
            [1, 2],
          ],
        },
        output: 6,
      },
      { input: { values: [-2], edges: [] }, output: 1 },
    ],
    t(
      "When processing value v, only nodes of value<=v may join the same allowed component.",
      "Khi xử lý giá trị v, chỉ các nút có giá trị<=v được nối trong cùng thành phần cho phép.",
    ),
    t(
      "Process values increasingly, unioning each current node with neighbors of no larger value. For each resulting component containing c current-value nodes, add c(c-1)/2, plus the n singletons counted initially. O(n log n+E α(n)) time and O(n+E) space.",
      "Xử lý giá trị tăng dần, hợp mỗi nút hiện tại với láng giềng có giá trị không lớn hơn. Với mỗi thành phần chứa c nút cùng giá trị hiện tại, cộng c(c-1)/2, bên cạnh n đường đơn đã đếm ban đầu. Thời gian O(n log n+E α(n)), bộ nhớ O(n+E).",
    ),
  ),
  p(
    "remove-max-number-of-edges-to-keep-graph-fully-traversable",
    "Xóa nhiều cạnh nhất mà hai người vẫn đi khắp đồ thị",
    t(
      "Input {n,edges}, with IDs 1..n. Each undirected edge [type,u,v] is usable by Alice only(type 1), Bob only(type 2), or both(type 3). Return the greatest number of edges that can be removed while every node remains reachable from every other node for both people. Return -1 if impossible. Repeated edges and self-loops are allowed and counted separately.",
      "Đầu vào {n,edges}, ID 1..n. Mỗi cạnh vô hướng [loại,u,v] dùng được bởi riêng Alice(loại 1), riêng Bob(loại 2), hoặc cả hai(loại 3). Trả số cạnh lớn nhất có thể xóa mà mỗi người vẫn đi được giữa mọi cặp nút. Nếu không thể, trả -1. Cho phép cạnh lặp và tự nối, mỗi cạnh được tính riêng.",
    ),
    c(
      "1<=n<=500;0..2000 edges, type 1..3 and valid endpoints.",
      "1<=n<=500; có 0..2000 cạnh, loại 1..3 và đầu mút hợp lệ.",
    ),
    [
      {
        input: {
          n: 3,
          edges: [
            [3, 1, 2],
            [1, 2, 3],
            [2, 2, 3],
            [1, 1, 3],
          ],
        },
        output: 1,
      },
      { input: { n: 2, edges: [[1, 1, 2]] }, output: -1 },
      {
        input: {
          n: 1,
          edges: [
            [3, 1, 1],
            [1, 1, 1],
          ],
        },
        output: 2,
      },
    ],
    t(
      "Useful shared edges can connect both people's components with one retained edge.",
      "Cạnh chung có ích nối thành phần của cả hai người chỉ bằng một cạnh giữ lại.",
    ),
    t(
      "Use separate disjoint sets. Retain useful type 3 edges first, then useful type 1/type 2 edges for their owners. Verify both sets are connected and subtract retained edges from the total. O((n+E) α(n)) time and O(n) extra space.",
      "Dùng hai tập hợp rời riêng. Giữ cạnh loại 3 có ích trước, rồi cạnh loại 1/loại 2 có ích cho từng người. Kiểm tra cả hai tập liên thông rồi lấy tổng trừ số cạnh giữ. Thời gian O((n+E) α(n)), bộ nhớ thêm O(n).",
    ),
  ),
  p(
    "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree",
    "Phân loại cạnh bắt buộc và có thể có trong cây khung nhỏ nhất",
    t(
      "Input {n,edges}, a connected undirected weighted graph on IDs 0..n-1. Edge identity is its 0-based position in edges, including parallel edges. A critical edge appears in every minimum spanning tree. A pseudo-critical edge appears in at least one but not all minimum spanning trees. Return {critical:[indices],pseudoCritical:[indices]}, both lists increasing and disjoint. Other edges appear in neither list.",
      "Đầu vào {n,edges}, đồ thị vô hướng có trọng số, liên thông, ID 0..n-1. Danh tính cạnh là vị trí tính từ 0 trong edges, gồm cả cạnh song song. Cạnh bắt buộc xuất hiện trong mọi cây khung nhỏ nhất. Cạnh có thể có xuất hiện trong ít nhất một nhưng không phải mọi cây khung nhỏ nhất. Trả {critical:[chỉSố],pseudoCritical:[chỉSố]}, hai danh sách tăng dần và không giao nhau. Cạnh khác không nằm trong danh sách nào.",
    ),
    c(
      "2<=n<=100;1..300 edges [u,v,weight], distinct valid endpoints, positive weights1..1000000, graph connected. Parallel edges are allowed. MST cost<=99000000.",
      "2<=n<=100; có 1..300 cạnh [u,v,trọngSố], đầu mút khác nhau và hợp lệ, trọng số dương 1..1000000, đồ thị liên thông. Cho phép cạnh song song. Chi phí MST<=99000000.",
    ),
    [
      {
        input: {
          n: 3,
          edges: [
            [0, 1, 1],
            [1, 2, 1],
            [0, 2, 1],
          ],
        },
        output: { critical: [], pseudoCritical: [0, 1, 2] },
      },
      {
        input: {
          n: 3,
          edges: [
            [0, 1, 1],
            [1, 2, 2],
            [0, 2, 4],
          ],
        },
        output: { critical: [0, 1], pseudoCritical: [] },
      },
      {
        input: {
          n: 2,
          edges: [
            [0, 1, 5],
            [0, 1, 5],
          ],
        },
        output: { critical: [], pseudoCritical: [0, 1] },
      },
    ],
    t(
      "Compare the optimum when an edge is excluded and when it is forced into the tree.",
      "So chi phí tối ưu khi loại cạnh và khi buộc giữ cạnh trong cây.",
    ),
    t(
      "Sort edges once and compute the baseline Kruskal cost. An exclusion that disconnects or raises cost makes an edge critical. Otherwise, force the edge first; an unchanged optimum makes it pseudo-critical. O(E log E+E² α(n)) time and O(n+E) space.",
      "Sắp cạnh một lần và tính chi phí Kruskal gốc. Nếu loại cạnh làm mất liên thông hoặc tăng chi phí, cạnh là bắt buộc. Nếu không, buộc chọn cạnh trước; chi phí tối ưu không đổi thì cạnh là có thể có. Thời gian O(E log E+E² α(n)), bộ nhớ O(n+E).",
    ),
  ),
];
