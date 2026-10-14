import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const bit = z.number().int().min(0).max(1),
  idx = z.number().int().min(0).max(199),
  edge = z.tuple([idx, idx]);
const directions: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const eight: [number, number][] = directions.concat([
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]);
const rectangular = (g: unknown[][]) =>
  !g.length || g.every((row) => row.length === g[0]!.length);
const matrix = (cell: z.ZodType<number>, max = 32) =>
  z.array(z.array(cell).min(1).max(max)).max(max).refine(rectangular);
const binaryGrid = matrix(bit),
  gridInput = z.object({ grid: binaryGrid }).strict();
function validBits(g: number[][], max: number, square = false, min = 0) {
  return (
    g.length >= min &&
    g.length <= max &&
    (!g.length || (g[0]!.length >= 1 && g[0]!.length <= max)) &&
    rectangular(g) &&
    (!square || g.every((row) => row.length === g.length)) &&
    g.every((row) => row.every((v) => v === 0 || v === 1))
  );
}
function neighbors(at: number, rows: number, cols: number, diagonal = false) {
  const r = Math.floor(at / cols),
    c = at % cols,
    out: number[] = [];
  for (const [dr, dc] of diagonal ? eight : directions) {
    const nr = r + dr,
      nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
  }
  return out;
}
function components(grid: number[][]) {
  if (!grid.length) return [];
  const rows = grid.length,
    cols = grid[0]!.length,
    seen = new Set<number>(),
    out: number[][] = [];
  for (let at = 0; at < rows * cols; at++)
    if (grid[Math.floor(at / cols)]![at % cols] === 1 && !seen.has(at)) {
      const group = [at];
      seen.add(at);
      for (let i = 0; i < group.length; i++)
        for (const next of neighbors(group[i]!, rows, cols))
          if (
            grid[Math.floor(next / cols)]![next % cols] === 1 &&
            !seen.has(next)
          ) {
            seen.add(next);
            group.push(next);
          }
      out.push(group);
    }
  return out;
}
class Sets {
  parent: number[];
  size: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = Array<number>(n).fill(1);
  }
  find(a: number): number {
    while (this.parent[a] !== a) {
      this.parent[a] = this.parent[this.parent[a]!]!;
      a = this.parent[a]!;
    }
    return a;
  }
  union(a: number, b: number) {
    let x = this.find(a),
      y = this.find(b);
    if (x === y) return false;
    if (this.size[x]! < this.size[y]!) [x, y] = [y, x];
    this.parent[y] = x;
    this.size[x] = this.size[x]! + this.size[y]!;
    return true;
  }
}
function landGroups(grid: number[][]) {
  if (!grid.length) return [];
  const rows = grid.length,
    cols = grid[0]!.length,
    sets = new Sets(rows * cols),
    groups = new Map<number, number[]>();
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r]![c] === 1) {
        if (r + 1 < rows && grid[r + 1]![c] === 1)
          sets.union(r * cols + c, (r + 1) * cols + c);
        if (c + 1 < cols && grid[r]![c + 1] === 1)
          sets.union(r * cols + c, r * cols + c + 1);
      }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r]![c] === 1) {
        const root = sets.find(r * cols + c),
          group = groups.get(root) ?? [];
        group.push(r * cols + c);
        groups.set(root, group);
      }
  return [...groups.values()];
}
function randomGrid(r: AuthorRandom, max = 5, kinds = 2) {
  const rows = r.int(0, max),
    cols = r.int(1, max);
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => r.int(0, kinds - 1)),
  );
}
function shuffle<T>(a: T[], r: AuthorRandom) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
function graphShape(
  n: number,
  edges: [number, number][],
  directed: boolean,
  maximum = 200,
  edgeMaximum = 2000,
) {
  if (
    !Number.isInteger(n) ||
    n < 0 ||
    n > maximum ||
    edges.length > edgeMaximum
  )
    return false;
  const seen = new Set<string>();
  for (const [a, b] of edges) {
    if (
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      a < 0 ||
      b < 0 ||
      a >= n ||
      b >= n ||
      (!directed && a === b)
    )
      return false;
    const key = directed ? a + ":" + b : Math.min(a, b) + ":" + Math.max(a, b);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
function adjacency(n: number, edges: [number, number][], directed = false) {
  const graph = Array.from({ length: n }, () => [] as number[]);
  for (const [a, b] of edges) {
    graph[a]!.push(b);
    if (!directed) graph[b]!.push(a);
  }
  return graph;
}
function graphComponents(n: number, edges: [number, number][]) {
  const graph = adjacency(n, edges),
    seen = new Set<number>();
  let count = 0;
  for (let v = 0; v < n; v++)
    if (!seen.has(v)) {
      count++;
      const queue = [v];
      seen.add(v);
      for (let i = 0; i < queue.length; i++)
        for (const w of graph[queue[i]!]!)
          if (!seen.has(w)) {
            seen.add(w);
            queue.push(w);
          }
    }
  return count;
}
const undirectedInput = z
  .object({
    n: z.number().int().min(0).max(200),
    edges: z.array(edge).max(2000),
  })
  .strict()
  .refine((x) => graphShape(x.n, x.edges, false));
function randomEdges(r: AuthorRandom, directed = false) {
  const n = r.int(0, 14),
    edges: [number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = directed ? 0 : a + 1; b < n; b++)
      if (r.int(0, 6) === 0) edges.push([a, b]);
  return { n, edges };
}
function kahn(n: number, prerequisites: [number, number][]) {
  const graph = Array.from({ length: n }, () => [] as number[]),
    degree = Array<number>(n).fill(0);
  for (const [course, pre] of prerequisites) {
    graph[pre]!.push(course);
    degree[course] = degree[course]! + 1;
  }
  const queue: number[] = [];
  for (let i = 0; i < n; i++) if (!degree[i]) queue.push(i);
  for (let at = 0; at < queue.length; at++)
    for (const next of graph[queue[at]!]!) {
      degree[next] = degree[next]! - 1;
      if (!degree[next]) queue.push(next);
    }
  return queue;
}
function dfsOrder(n: number, prerequisites: [number, number][]) {
  const graph = Array.from({ length: n }, () => [] as number[]);
  for (const [course, pre] of prerequisites) graph[pre]!.push(course);
  const color = Array<number>(n).fill(0),
    order: number[] = [];
  const visit = (v: number): boolean => {
    if (color[v] === 1) return false;
    if (color[v] === 2) return true;
    color[v] = 1;
    for (const w of graph[v]!) if (!visit(w)) return false;
    color[v] = 2;
    order.push(v);
    return true;
  };
  for (let i = 0; i < n; i++) if (!visit(i)) return [];
  return order.reverse();
}
const courseInput = z
  .object({
    numCourses: z.number().int().min(0).max(200),
    prerequisites: z.array(edge).max(2000),
  })
  .strict()
  .refine((x) => graphShape(x.numCourses, x.prerequisites, true));
function randomCourse(r: AuthorRandom) {
  const x = randomEdges(r, true);
  return { numCourses: x.n, prerequisites: x.edges };
}
type SerializedNode = { id: number; value: number; neighbors: number[] };
type GraphInput = { start: number | null; nodes: SerializedNode[] };
const cloneNode = z
  .object({
    id: idx,
    value: z.number().int().min(-1_000_000).max(1_000_000),
    neighbors: z.array(idx).max(199),
  })
  .strict();
const cloneInput = z
  .object({ start: idx.nullable(), nodes: z.array(cloneNode).max(200) })
  .strict()
  .refine(({ start, nodes }) => {
    if (start === null) return nodes.length === 0;
    const map = new Map(nodes.map((n) => [n.id, n]));
    if (
      map.size !== nodes.length ||
      !map.has(start) ||
      nodes.reduce((sum, n) => sum + n.neighbors.length, 0) > 2000
    )
      return false;
    for (const n of nodes) {
      if (new Set(n.neighbors).size !== n.neighbors.length) return false;
      for (const next of n.neighbors)
        if (
          next === n.id ||
          !map.has(next) ||
          !map.get(next)!.neighbors.includes(n.id)
        )
          return false;
    }
    const queue = [start],
      seen = new Set([start]);
    for (let i = 0; i < queue.length; i++)
      for (const next of map.get(queue[i]!)!.neighbors)
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
    return seen.size === nodes.length;
  });
type ObjectNode = { id: number; value: number; neighbors: ObjectNode[] };
function cloneReference(input: GraphInput) {
  if (input.start === null) return { start: null, nodes: [] };
  const sources = new Map<number, ObjectNode>(
    input.nodes.map((n) => [n.id, { id: n.id, value: n.value, neighbors: [] }]),
  );
  for (const n of input.nodes)
    sources.get(n.id)!.neighbors = n.neighbors.map((id) => sources.get(id)!);
  const first = sources.get(input.start)!,
    clones = new Map<ObjectNode, ObjectNode>([
      [first, { id: first.id, value: first.value, neighbors: [] }],
    ]),
    queue = [first];
  for (let at = 0; at < queue.length; at++) {
    const source = queue[at]!,
      fresh = clones.get(source)!;
    for (const next of source.neighbors) {
      if (!clones.has(next)) {
        clones.set(next, { id: next.id, value: next.value, neighbors: [] });
        queue.push(next);
      }
      fresh.neighbors.push(clones.get(next)!);
    }
  }
  // Author-only identity audit: no clone aliases a source; shared/cyclic neighbor IDs reuse one clone object.
  for (const [source, fresh] of clones) {
    if (source === fresh || sources.get(fresh.id) === fresh)
      throw Error("CLONE_ALIAS_SOURCE");
    for (const next of fresh.neighbors)
      if (clones.get(sources.get(next.id)!) !== next)
        throw Error("CLONE_INTERNAL_ALIAS");
  }
  return {
    start: input.start,
    nodes: [...clones.values()]
      .map((n) => ({
        id: n.id,
        value: n.value,
        neighbors: n.neighbors.map((w) => w.id),
      }))
      .sort((a, b) => a.id - b.id),
  };
}
function cloneRandom(r: AuthorRandom): GraphInput {
  const n = r.int(0, 12);
  if (!n) return { start: null, nodes: [] };
  const nodes = Array.from({ length: n }, (_, id) => ({
    id,
    value: r.int(-4, 4),
    neighbors: [] as number[],
  }));
  const add = (a: number, b: number) => {
    if (a !== b && !nodes[a]!.neighbors.includes(b)) {
      nodes[a]!.neighbors.push(b);
      nodes[b]!.neighbors.push(a);
    }
  };
  for (let i = 1; i < n; i++) add(i, r.int(0, i - 1));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) if (r.int(0, 8) === 0) add(i, j);
  for (const node of nodes) shuffle(node.neighbors, r);
  return { start: r.int(0, n - 1), nodes: shuffle(nodes, r) };
}
function oceanReach(g: number[][], pacific: boolean, strict = false) {
  if (!g.length) return new Set<number>();
  const R = g.length,
    C = g[0]!.length,
    seen = new Set<number>(),
    queue: number[] = [];
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      if (pacific ? r === 0 || c === 0 : r === R - 1 || c === C - 1) {
        const at = r * C + c;
        seen.add(at);
        queue.push(at);
      }
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!,
      height = g[Math.floor(at / C)]![at % C]!;
    for (const next of neighbors(at, R, C))
      if (
        !seen.has(next) &&
        (strict
          ? g[Math.floor(next / C)]![next % C]! > height
          : g[Math.floor(next / C)]![next % C]! >= height)
      ) {
        seen.add(next);
        queue.push(next);
      }
  }
  return seen;
}
const boardInput = z
  .object({
    board: z
      .array(
        z
          .string()
          .min(1)
          .max(32)
          .regex(/^[XO]+$/),
      )
      .max(32),
  })
  .strict()
  .refine(
    ({ board }) =>
      !board.length || board.every((row) => row.length === board[0]!.length),
  );
const routesInput = z
  .object({
    n: z.number().int().min(1).max(200),
    connections: z.array(edge).max(199),
  })
  .strict()
  .refine(
    (x) =>
      graphShape(x.n, x.connections, false) &&
      x.connections.length === x.n - 1 &&
      graphComponents(x.n, x.connections) === 1,
  );
const rottenInput = z
  .object({ grid: matrix(z.number().int().min(0).max(2)) })
  .strict();
const INF = 2147483647,
  roomInput = z
    .object({
      rooms: matrix(z.union([z.literal(-1), z.literal(0), z.literal(INF)]), 24),
    })
    .strict();
function squareValue(board: number[][], square: number) {
  const n = board.length,
    rowFromBottom = Math.floor((square - 1) / n),
    col = (square - 1) % n;
  return board[n - 1 - rowFromBottom]![rowFromBottom % 2 ? n - 1 - col : col]!;
}
const snakesInput = z
  .object({
    board: z
      .array(z.array(z.number().int().min(-1).max(100)).min(2).max(10))
      .min(2)
      .max(10),
  })
  .strict()
  .refine(
    ({ board }) =>
      board.length >= 2 &&
      board.length <= 10 &&
      board.every(
        (row) =>
          row.length === board.length &&
          row.every((v) => v === -1 || (v >= 1 && v <= board.length ** 2)),
      ) &&
      squareValue(board, 1) === -1 &&
      squareValue(board, board.length ** 2) === -1,
  );
function randomSnakes(r: AuthorRandom) {
  const n = r.int(2, 5),
    board = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => (r.int(0, 3) ? -1 : r.int(1, n * n))),
    );
  board[n - 1]![0] = -1;
  board[0]![n % 2 ? n - 1 : 0] = -1;
  return { board };
}
const lockCode = z.string().regex(/^[0-9]{4}$/),
  lockInput = z
    .object({
      target: lockCode,
      deadends: z
        .array(lockCode)
        .max(1000)
        .refine((a) => new Set(a).size === a.length),
    })
    .strict();
const lockNeighbors = (value: number) => {
  const out: number[] = [];
  for (const place of [1, 10, 100, 1000]) {
    const digit = Math.floor(value / place) % 10;
    out.push(
      value + (digit === 9 ? -9 : 1) * place,
      value + (digit === 0 ? 9 : -1) * place,
    );
  }
  return out;
};
const largeBits = Array.from({ length: 32 }, (_, r) =>
  Array.from({ length: 32 }, (_, c) => (r + c) % 2),
);
export const graphsAKits = [
  k(
    "island-perimeter",
    gridInput,
    ({ grid }) => {
      let total = 0;
      for (let r = 0; r < grid.length; r++)
        for (let c = 0; c < grid[r]!.length; c++)
          if (grid[r]![c] === 1) {
            total += 4;
            if (r && grid[r - 1]![c] === 1) total -= 2;
            if (c && grid[r]![c - 1] === 1) total -= 2;
          }
      return total;
    },
    ({ grid }) => {
      if (!grid.length) return 0;
      const R = grid.length,
        C = grid[0]!.length;
      let total = 0;
      for (const group of components(grid))
        for (const at of group) {
          const r = Math.floor(at / C),
            c = at % C;
          for (const [dr, dc] of directions)
            if (
              r + dr < 0 ||
              r + dr >= R ||
              c + dc < 0 ||
              c + dc >= C ||
              grid[r + dr]![c + dc] === 0
            )
              total++;
        }
      return total;
    },
    ({ grid }) => grid.flat().filter((v) => v === 1).length * 4,
    (r) => ({ grid: randomGrid(r) }),
    { grid: Array.from({ length: 32 }, () => Array<number>(32).fill(1)) },
  ),
  k(
    "verifying-an-alien-dictionary",
    z
      .object({
        words: z
          .array(
            z
              .string()
              .max(32)
              .regex(/^[a-z]*$/),
          )
          .max(100),
        order: z
          .string()
          .length(26)
          .regex(/^[a-z]+$/)
          .refine((s) => new Set(s).size === 26),
      })
      .strict(),
    ({ words, order }) => {
      const rank = new Map([...order].map((c, i) => [c, i]));
      for (let i = 1; i < words.length; i++) {
        const a = words[i - 1]!,
          b = words[i]!;
        let j = 0;
        while (j < a.length && j < b.length && a[j] === b[j]) j++;
        if (j === b.length && a.length > b.length) return false;
        if (j < a.length && j < b.length && rank.get(a[j]!)! > rank.get(b[j]!)!)
          return false;
      }
      return true;
    },
    ({ words, order }) => {
      const normalized = words.map((word) =>
        [...word]
          .map((c) => String.fromCharCode(97 + order.indexOf(c)))
          .join(""),
      );
      return (
        JSON.stringify(normalized) === JSON.stringify(normalized.slice().sort())
      );
    },
    ({ words }) =>
      JSON.stringify(words) === JSON.stringify(words.slice().sort()),
    (r) => ({
      order: shuffle([..."abcdefghijklmnopqrstuvwxyz"], r).join(""),
      words: Array.from({ length: r.int(0, 15) }, () => r.word(r.int(0, 8))),
    }),
    {
      order: "zyxwvutsrqponmlkjihgfedcba",
      words: Array.from(
        { length: 100 },
        (_, i) =>
          "z".repeat(30) +
          String.fromCharCode(122 - Math.floor(i / 26)) +
          String.fromCharCode(122 - (i % 26)),
      ),
    },
  ),
  k(
    "number-of-islands",
    gridInput,
    ({ grid }) => components(grid).length,
    ({ grid }) => landGroups(grid).length,
    ({ grid }) => grid.flat().filter((v) => v === 1).length,
    (r) => ({ grid: randomGrid(r) }),
    { grid: largeBits },
  ),
  k(
    "clone-graph",
    cloneInput,
    cloneReference,
    ({ start, nodes }) => {
      if (start === null) return { start: null, nodes: [] };
      const raw = new Map(nodes.map((n) => [n.id, n])),
        copies = new Map<number, ObjectNode>();
      const visit = (id: number): ObjectNode => {
        const known = copies.get(id);
        if (known) return known;
        const source = raw.get(id)!,
          copy: ObjectNode = { id, value: source.value, neighbors: [] };
        copies.set(id, copy);
        copy.neighbors = source.neighbors.map(visit);
        return copy;
      };
      visit(start);
      for (const copy of copies.values())
        for (const neighbor of copy.neighbors)
          if (copies.get(neighbor.id) !== neighbor) throw Error("ORACLE_ALIAS");
      return {
        start,
        nodes: [...copies.values()]
          .map((n) => ({
            id: n.id,
            value: n.value,
            neighbors: n.neighbors.map((w) => w.id),
          }))
          .sort((a, b) => a.id - b.id),
      };
    },
    ({ start, nodes }) => ({
      start,
      nodes: nodes
        .map((n) => ({ id: n.id, value: n.value, neighbors: [] }))
        .sort((a, b) => a.id - b.id),
    }),
    cloneRandom,
    {
      start: 0,
      nodes: Array.from({ length: 200 }, (_, id) => ({
        id,
        value: id - 100,
        neighbors: [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map(
          (delta) => (id + delta + 200) % 200,
        ),
      })).reverse(),
    },
  ),
  k(
    "max-area-of-island",
    gridInput,
    ({ grid }) => Math.max(0, ...components(grid).map((g) => g.length)),
    ({ grid }) => Math.max(0, ...landGroups(grid).map((g) => g.length)),
    ({ grid }) => grid.flat().filter((v) => v === 1).length,
    (r) => ({ grid: randomGrid(r) }),
    { grid: largeBits },
  ),
  k(
    "count-sub-islands",
    z
      .object({ grid1: binaryGrid, grid2: binaryGrid })
      .strict()
      .refine(
        (x) =>
          x.grid1.length === x.grid2.length &&
          (!x.grid1.length || x.grid1[0]!.length === x.grid2[0]!.length),
      ),
    ({ grid1, grid2 }) => {
      const C = grid2[0]?.length ?? 0;
      return components(grid2).filter((group) =>
        group.every((at) => grid1[Math.floor(at / C)]![at % C] === 1),
      ).length;
    },
    ({ grid1, grid2 }) => {
      const C = grid2[0]?.length ?? 0;
      return landGroups(grid2).filter(
        (group) =>
          !group.some((at) => grid1[Math.floor(at / C)]![at % C] !== 1),
      ).length;
    },
    ({ grid2 }) => components(grid2).length,
    (r) => {
      const grid1 = randomGrid(r);
      return { grid1, grid2: grid1.map((row) => row.map(() => r.int(0, 1))) };
    },
    {
      grid1: largeBits,
      grid2: Array.from({ length: 32 }, () => Array<number>(32).fill(1)),
    },
  ),
  k(
    "pacific-atlantic-water-flow",
    z
      .object({ heights: matrix(z.number().int().min(0).max(1_000_000), 24) })
      .strict(),
    ({ heights }) => {
      const a = oceanReach(heights, true),
        b = oceanReach(heights, false),
        C = heights[0]?.length ?? 0;
      return [...a]
        .filter((at) => b.has(at))
        .sort((a, b) => a - b)
        .map((at) => [Math.floor(at / C), at % C]);
    },
    ({ heights }) => {
      if (!heights.length) return [];
      const R = heights.length,
        C = heights[0]!.length,
        out: number[][] = [];
      for (let start = 0; start < R * C; start++) {
        const seen = new Set([start]),
          queue = [start];
        let pacific = false,
          atlantic = false;
        for (let i = 0; i < queue.length; i++) {
          const at = queue[i]!,
            r = Math.floor(at / C),
            c = at % C;
          pacific ||= r === 0 || c === 0;
          atlantic ||= r === R - 1 || c === C - 1;
          for (const next of neighbors(at, R, C))
            if (
              !seen.has(next) &&
              heights[Math.floor(next / C)]![next % C]! <= heights[r]![c]!
            ) {
              seen.add(next);
              queue.push(next);
            }
        }
        if (pacific && atlantic) out.push([Math.floor(start / C), start % C]);
      }
      return out;
    },
    ({ heights }) => {
      const a = oceanReach(heights, true, true),
        b = oceanReach(heights, false, true),
        C = heights[0]?.length ?? 0;
      return [...a]
        .filter((at) => b.has(at))
        .sort((a, b) => a - b)
        .map((at) => [Math.floor(at / C), at % C]);
    },
    (r) => ({ heights: randomGrid(r, 5, 8) }),
    { heights: Array.from({ length: 24 }, () => Array<number>(24).fill(7)) },
  ),
  k(
    "surrounded-regions",
    boardInput,
    ({ board }) => {
      if (!board.length) return [];
      const R = board.length,
        C = board[0]!.length,
        safe = new Set<number>(),
        queue: number[] = [];
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++)
          if (
            (r === 0 || c === 0 || r === R - 1 || c === C - 1) &&
            board[r]![c] === "O"
          ) {
            safe.add(r * C + c);
            queue.push(r * C + c);
          }
      for (let i = 0; i < queue.length; i++)
        for (const next of neighbors(queue[i]!, R, C))
          if (
            !safe.has(next) &&
            board[Math.floor(next / C)]![next % C] === "O"
          ) {
            safe.add(next);
            queue.push(next);
          }
      return board.map((row, r) =>
        [...row]
          .map((v, c) => (v === "O" && !safe.has(r * C + c) ? "X" : v))
          .join(""),
      );
    },
    ({ board }) => {
      if (!board.length) return [];
      const R = board.length,
        C = board[0]!.length,
        outside = R * C,
        sets = new Sets(outside + 1);
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++)
          if (board[r]![c] === "O") {
            const at = r * C + c;
            if (r === 0 || c === 0 || r === R - 1 || c === C - 1)
              sets.union(at, outside);
            for (const next of neighbors(at, R, C))
              if (board[Math.floor(next / C)]![next % C] === "O")
                sets.union(at, next);
          }
      return board.map((row, r) =>
        [...row]
          .map((v, c) =>
            v === "O" && sets.find(r * C + c) !== sets.find(outside) ? "X" : v,
          )
          .join(""),
      );
    },
    ({ board }) => board.map((row) => row.replaceAll("O", "X")),
    (r) => ({
      board: randomGrid(r).map((row) =>
        row.map((v) => (v ? "O" : "X")).join(""),
      ),
    }),
    {
      board: Array.from({ length: 32 }, (_, r) =>
        r === 0 || r === 31
          ? "O".repeat(32)
          : "O" + "X" + "O".repeat(28) + "X" + "O",
      ),
    },
  ),
  k(
    "reorder-routes-to-make-all-paths-lead-to-the-city-zero",
    routesInput,
    ({ n, connections }) => {
      const graph = Array.from({ length: n }, () => [] as [number, number][]);
      for (const [a, b] of connections) {
        graph[a]!.push([b, 1]);
        graph[b]!.push([a, 0]);
      }
      const seen = new Set([0]),
        queue = [0];
      let cost = 0;
      for (let i = 0; i < queue.length; i++)
        for (const [next, reverse] of graph[queue[i]!]!)
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
            cost += reverse;
          }
      return cost;
    },
    ({ n, connections }) => {
      let count = 0;
      for (let removed = 0; removed < connections.length; removed++) {
        const graph = adjacency(
            n,
            connections.filter((_, i) => i !== removed),
          ),
          seen = new Set([0]),
          queue = [0];
        for (let i = 0; i < queue.length; i++)
          for (const w of graph[queue[i]!]!)
            if (!seen.has(w)) {
              seen.add(w);
              queue.push(w);
            }
        const [a] = connections[removed]!;
        if (seen.has(a)) count++;
      }
      return count;
    },
    ({ connections }) => connections.filter(([a]) => a === 0).length,
    (r) => {
      const n = r.int(1, 20);
      return {
        n,
        connections: shuffle(
          Array.from({ length: n - 1 }, (_, i): [number, number] =>
            r.int(0, 1) ? [i + 1, r.int(0, i)] : [r.int(0, i), i + 1],
          ),
          r,
        ),
      };
    },
    {
      n: 200,
      connections: Array.from({ length: 199 }, (_, i): [number, number] => [
        i,
        i + 1,
      ]),
    },
  ),
  k(
    "rotting-oranges",
    rottenInput,
    ({ grid }) => {
      if (!grid.length) return 0;
      const R = grid.length,
        C = grid[0]!.length,
        copy = grid.map((row) => row.slice()),
        queue: [number, number][] = [];
      let fresh = 0,
        minute = 0;
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++)
          if (copy[r]![c] === 2) queue.push([r * C + c, 0]);
          else if (copy[r]![c] === 1) fresh++;
      for (let i = 0; i < queue.length; i++) {
        const [at, time] = queue[i]!;
        for (const next of neighbors(at, R, C)) {
          const r = Math.floor(next / C),
            c = next % C;
          if (copy[r]![c] === 1) {
            copy[r]![c] = 2;
            fresh--;
            minute = time + 1;
            queue.push([next, minute]);
          }
        }
      }
      return fresh ? -1 : minute;
    },
    ({ grid }) => {
      let state = grid.map((row) => row.slice()),
        minutes = 0;
      while (state.some((row) => row.includes(1))) {
        const next = state.map((row) => row.slice());
        let changed = false;
        for (let r = 0; r < state.length; r++)
          for (let c = 0; c < state[r]!.length; c++)
            if (
              state[r]![c] === 1 &&
              directions.some(([dr, dc]) => state[r + dr]?.[c + dc] === 2)
            ) {
              next[r]![c] = 2;
              changed = true;
            }
        if (!changed) return -1;
        state = next;
        minutes++;
      }
      return minutes;
    },
    ({ grid }) => {
      const rotten: [number, number][] = [],
        fresh: [number, number][] = [];
      grid.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v === 2) rotten.push([r, c]);
          if (v === 1) fresh.push([r, c]);
        }),
      );
      if (!fresh.length) return 0;
      if (!rotten.length) return -1;
      return Math.max(
        ...fresh.map(([r, c]) =>
          Math.min(
            ...rotten.map(([a, b]) => Math.abs(a - r) + Math.abs(b - c)),
          ),
        ),
      );
    },
    (r) => ({ grid: randomGrid(r, 5, 3) }),
    {
      grid: Array.from({ length: 32 }, (_, r) =>
        Array.from({ length: 32 }, (_, c) => (r === 0 && c === 0 ? 2 : 1)),
      ),
    },
  ),
  k(
    "walls-and-gates",
    roomInput,
    ({ rooms }) => {
      if (!rooms.length) return [];
      const R = rooms.length,
        C = rooms[0]!.length,
        copy = rooms.map((row) => row.slice()),
        queue: number[] = [];
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++)
          if (copy[r]![c] === 0) queue.push(r * C + c);
      for (let i = 0; i < queue.length; i++) {
        const at = queue[i]!,
          distance = copy[Math.floor(at / C)]![at % C]!;
        for (const next of neighbors(at, R, C)) {
          const r = Math.floor(next / C),
            c = next % C;
          if (copy[r]![c] === INF) {
            copy[r]![c] = distance + 1;
            queue.push(next);
          }
        }
      }
      return copy;
    },
    ({ rooms }) => {
      if (!rooms.length) return [];
      const R = rooms.length,
        C = rooms[0]!.length;
      return rooms.map((row, r) =>
        row.map((value, c) => {
          if (value !== INF) return value;
          const queue: [number, number][] = [[r * C + c, 0]],
            seen = new Set([r * C + c]);
          for (let i = 0; i < queue.length; i++) {
            const [at, distance] = queue[i]!;
            if (rooms[Math.floor(at / C)]![at % C] === 0) return distance;
            for (const next of neighbors(at, R, C))
              if (
                !seen.has(next) &&
                rooms[Math.floor(next / C)]![next % C] !== -1
              ) {
                seen.add(next);
                queue.push([next, distance + 1]);
              }
          }
          return INF;
        }),
      );
    },
    ({ rooms }) => {
      const gates: [number, number][] = [];
      rooms.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v === 0) gates.push([r, c]);
        }),
      );
      return rooms.map((row, r) =>
        row.map((v, c) =>
          v === INF && gates.length
            ? Math.min(
                ...gates.map(([a, b]) => Math.abs(a - r) + Math.abs(b - c)),
              )
            : v,
        ),
      );
    },
    (r) => ({
      rooms: randomGrid(r, 4, 3).map((row) => row.map((v) => [-1, 0, INF][v]!)),
    }),
    {
      rooms: Array.from({ length: 24 }, (_, r) =>
        Array.from({ length: 24 }, (_, c) =>
          c === 12 ? -1 : r === 0 && c === 0 ? 0 : INF,
        ),
      ),
    },
  ),
  k(
    "snakes-and-ladders",
    snakesInput,
    ({ board }) => {
      const end = board.length ** 2,
        queue: [number, number][] = [[1, 0]],
        seen = new Set([1]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        if (at === end) return distance;
        for (let roll = 1; roll <= 6 && at + roll <= end; roll++) {
          const jump = squareValue(board, at + roll),
            next = jump === -1 ? at + roll : jump;
          if (!seen.has(next)) {
            seen.add(next);
            queue.push([next, distance + 1]);
          }
        }
      }
      return -1;
    },
    ({ board }) => {
      const flat = [-1];
      for (let r = board.length - 1; r >= 0; r--)
        flat.push(
          ...((board.length - 1 - r) % 2
            ? board[r]!.slice().reverse()
            : board[r]!),
        );
      const end = board.length ** 2,
        distances = Array<number>(end + 1).fill(Infinity);
      distances[1] = 0;
      for (let pass = 0; pass < end; pass++) {
        let changed = false;
        for (let at = 1; at <= end; at++)
          if (Number.isFinite(distances[at]))
            for (let roll = 1; roll <= 6 && at + roll <= end; roll++) {
              const landing = at + roll,
                next = flat[landing] === -1 ? landing : flat[landing]!;
              if (distances[next]! > distances[at]! + 1) {
                distances[next] = distances[at]! + 1;
                changed = true;
              }
            }
        if (!changed) break;
      }
      return Number.isFinite(distances[end]) ? distances[end]! : -1;
    },
    ({ board }) => {
      const end = board.length ** 2,
        queue: [number, number][] = [[1, 0]],
        seen = new Set([1]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        if (at === end) return distance;
        for (let roll = 1; roll <= 6 && at + roll <= end; roll++) {
          let next = at + roll;
          const chained = new Set<number>();
          while (squareValue(board, next) !== -1 && !chained.has(next)) {
            chained.add(next);
            next = squareValue(board, next);
          }
          if (!chained.has(next) && !seen.has(next)) {
            seen.add(next);
            queue.push([next, distance + 1]);
          }
        }
      }
      return -1;
    },
    randomSnakes,
    {
      board: Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 10 }, (_, c) =>
          r === 9 && c === 1 ? 50 : r === 5 && c === 9 ? 100 : -1,
        ),
      ),
    },
  ),
  k(
    "open-the-lock",
    lockInput,
    ({ target, deadends }) => {
      const blocked = new Set(deadends.map(Number)),
        end = Number(target);
      if (blocked.has(0) || blocked.has(end)) return -1;
      const queue: [number, number][] = [[0, 0]],
        seen = new Set([0]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        if (at === end) return distance;
        for (const next of lockNeighbors(at))
          if (!blocked.has(next) && !seen.has(next)) {
            seen.add(next);
            queue.push([next, distance + 1]);
          }
      }
      return -1;
    },
    ({ target, deadends }) => {
      const blocked = new Set(deadends);
      if (blocked.has("0000") || blocked.has(target)) return -1;
      if (target === "0000") return 0;
      const available = new Set(
        Array.from({ length: 10000 }, (_, i) =>
          String(i).padStart(4, "0"),
        ).filter((code) => !blocked.has(code)),
      );
      available.delete("0000");
      available.delete(target);
      let front = new Set(["0000"]),
        back = new Set([target]),
        steps = 0;
      while (front.size && back.size) {
        if (front.size > back.size) [front, back] = [back, front];
        const nextLayer = new Set<string>();
        for (const code of front)
          for (let wheel = 0; wheel < 4; wheel++)
            for (const delta of [-1, 1]) {
              const next =
                code.slice(0, wheel) +
                ((Number(code[wheel]) + delta + 10) % 10) +
                code.slice(wheel + 1);
              if (back.has(next)) return steps + 1;
              if (available.delete(next)) nextLayer.add(next);
            }
        front = nextLayer;
        steps++;
      }
      return -1;
    },
    ({ target, deadends }) =>
      deadends.includes("0000") || deadends.includes(target)
        ? -1
        : [...target].reduce((sum, digit) => sum + Number(digit), 0),
    (r) => ({
      target: String(r.int(0, 9999)).padStart(4, "0"),
      deadends: [
        ...new Set(
          Array.from({ length: r.int(0, 12) }, () =>
            String(r.int(0, 9999)).padStart(4, "0"),
          ),
        ),
      ],
    }),
    {
      target: "5555",
      deadends: Array.from({ length: 1000 }, (_, i) => String(1000 + i)),
    },
  ),
  k(
    "find-eventual-safe-states",
    z
      .object({ graph: z.array(z.array(idx).max(200)).max(200) })
      .strict()
      .refine(
        ({ graph }) =>
          graph.reduce((sum, list) => sum + list.length, 0) <= 2000 &&
          graph.every(
            (list) =>
              new Set(list).size === list.length &&
              list.every(
                (v) => Number.isInteger(v) && v >= 0 && v < graph.length,
              ),
          ),
      ),
    ({ graph }) => {
      const reverse = Array.from(
          { length: graph.length },
          () => [] as number[],
        ),
        degree = graph.map((list) => list.length),
        queue: number[] = [];
      for (let v = 0; v < graph.length; v++) {
        if (!degree[v]) queue.push(v);
        for (const w of graph[v]!) reverse[w]!.push(v);
      }
      for (let at = 0; at < queue.length; at++)
        for (const pre of reverse[queue[at]!]!) {
          degree[pre] = degree[pre]! - 1;
          if (!degree[pre]) queue.push(pre);
        }
      return queue.sort((a, b) => a - b);
    },
    ({ graph }) => {
      const state = Array<number>(graph.length).fill(0);
      const safe = (v: number): boolean => {
        if (state[v] === 1 || state[v] === 3) return false;
        if (state[v] === 2) return true;
        state[v] = 1;
        for (const w of graph[v]!)
          if (!safe(w)) {
            state[v] = 3;
            return false;
          }
        state[v] = 2;
        return true;
      };
      return Array.from({ length: graph.length }, (_, i) => i).filter(safe);
    },
    ({ graph }) =>
      graph.map((list, i) => (list.length ? -1 : i)).filter((i) => i >= 0),
    (r) => {
      const x = randomEdges(r, true);
      return { graph: adjacency(x.n, x.edges, true) };
    },
    {
      graph: Array.from({ length: 200 }, (_, i) => (i === 199 ? [] : [i + 1])),
    },
  ),
  k(
    "course-schedule",
    courseInput,
    ({ numCourses, prerequisites }) =>
      kahn(numCourses, prerequisites).length === numCourses,
    ({ numCourses, prerequisites }) =>
      dfsOrder(numCourses, prerequisites).length === numCourses,
    ({ prerequisites }) => prerequisites.every(([a, b]) => a !== b),
    randomCourse,
    {
      numCourses: 200,
      prerequisites: Array.from({ length: 200 }, (_, i): [number, number] => [
        (i + 1) % 200,
        i,
      ]),
    },
  ),
  k(
    "course-schedule-ii",
    courseInput,
    ({ numCourses, prerequisites }) => {
      const order = kahn(numCourses, prerequisites);
      return order.length === numCourses ? order : [];
    },
    ({ numCourses, prerequisites }) => dfsOrder(numCourses, prerequisites),
    ({ numCourses }) => Array.from({ length: numCourses }, (_, i) => i),
    randomCourse,
    {
      numCourses: 200,
      prerequisites: Array.from({ length: 199 }, (_, i): [number, number] => [
        i,
        i + 1,
      ]),
    },
  ),
  k(
    "course-schedule-iv",
    z
      .object({
        numCourses: z.number().int().min(0).max(100),
        prerequisites: z.array(edge).max(1000),
        queries: z.array(edge).max(200),
      })
      .strict()
      .refine(
        (x) =>
          graphShape(x.numCourses, x.prerequisites, true, 100, 1000) &&
          x.queries.every(
            ([a, b]) =>
              Number.isInteger(a) &&
              Number.isInteger(b) &&
              a >= 0 &&
              b >= 0 &&
              a < x.numCourses &&
              b < x.numCourses,
          ) &&
          kahn(x.numCourses, x.prerequisites).length === x.numCourses,
      ),
    ({ numCourses, prerequisites, queries }) => {
      const reach = Array.from({ length: numCourses }, () =>
        Array<boolean>(numCourses).fill(false),
      );
      for (const [course, pre] of prerequisites) reach[pre]![course] = true;
      for (let mid = 0; mid < numCourses; mid++)
        for (let a = 0; a < numCourses; a++)
          if (reach[a]![mid])
            for (let b = 0; b < numCourses; b++)
              reach[a]![b] ||= reach[mid]![b]!;
      return queries.map(([a, b]) => reach[a]![b]!);
    },
    ({ numCourses, prerequisites, queries }) => {
      const graph = Array.from({ length: numCourses }, () => [] as number[]);
      for (const [course, pre] of prerequisites) graph[pre]!.push(course);
      return queries.map(([a, b]) => {
        const queue = graph[a]!.slice(),
          seen = new Set<number>();
        for (let i = 0; i < queue.length; i++) {
          const at = queue[i]!;
          if (at === b) return true;
          if (seen.has(at)) continue;
          seen.add(at);
          queue.push(...graph[at]!);
        }
        return false;
      });
    },
    ({ prerequisites, queries }) =>
      queries.map(([a, b]) =>
        prerequisites.some(([course, pre]) => pre === a && course === b),
      ),
    (r) => {
      const n = r.int(0, 12),
        prerequisites: [number, number][] = [];
      for (let a = 0; a < n; a++)
        for (let b = a + 1; b < n; b++)
          if (r.int(0, 4) === 0) prerequisites.push([b, a]);
      return {
        numCourses: n,
        prerequisites,
        queries: n
          ? Array.from({ length: r.int(0, 24) }, (): [number, number] => [
              r.int(0, n - 1),
              r.int(0, n - 1),
            ])
          : [],
      };
    },
    {
      numCourses: 100,
      prerequisites: Array.from({ length: 99 }, (_, i): [number, number] => [
        i + 1,
        i,
      ]),
      queries: Array.from({ length: 200 }, (_, i): [number, number] =>
        i % 2 ? [99, i % 99] : [i % 99, 99],
      ),
    },
  ),
  k(
    "check-if-move-is-legal",
    z
      .object({
        board: z
          .array(
            z
              .string()
              .length(8)
              .regex(/^[.BW]+$/),
          )
          .length(8),
        row: z.number().int().min(0).max(7),
        column: z.number().int().min(0).max(7),
        color: z.enum(["B", "W"]),
      })
      .strict()
      .refine(
        (x) =>
          x.board.length === 8 &&
          x.board.every((row) => row.length === 8) &&
          Number.isInteger(x.row) &&
          Number.isInteger(x.column) &&
          x.row >= 0 &&
          x.row < 8 &&
          x.column >= 0 &&
          x.column < 8 &&
          x.board[x.row]![x.column] === ".",
      ),
    ({ board, row, column, color }) => {
      const opponent = color === "B" ? "W" : "B";
      for (const [dr, dc] of eight) {
        let r = row + dr,
          c = column + dc,
          count = 0;
        while (
          r >= 0 &&
          r < 8 &&
          c >= 0 &&
          c < 8 &&
          board[r]![c] === opponent
        ) {
          count++;
          r += dr;
          c += dc;
        }
        if (
          count > 0 &&
          r >= 0 &&
          r < 8 &&
          c >= 0 &&
          c < 8 &&
          board[r]![c] === color
        )
          return true;
      }
      return false;
    },
    ({ board, row, column, color }) => {
      const opponent = color === "B" ? "W" : "B";
      for (const [dr, dc] of eight)
        for (let distance = 2; distance < 8; distance++) {
          const r = row + dr * distance,
            c = column + dc * distance;
          if (r < 0 || r >= 8 || c < 0 || c >= 8) break;
          if (board[r]![c] !== color) continue;
          let enclosed = true;
          for (let step = 1; step < distance; step++)
            if (board[row + dr * step]![column + dc * step] !== opponent)
              enclosed = false;
          if (enclosed) return true;
        }
      return false;
    },
    ({ board, row, column, color }) =>
      eight.some(
        ([dr, dc]) =>
          board[row + dr]?.[column + dc] === (color === "B" ? "W" : "B"),
      ),
    (r) => {
      const board = Array.from({ length: 8 }, () =>
          Array.from({ length: 8 }, () => ".BW"[r.int(0, 2)]!).join(""),
        ),
        row = r.int(0, 7),
        column = r.int(0, 7);
      board[row] =
        board[row]!.slice(0, column) + "." + board[row]!.slice(column + 1);
      return {
        board,
        row,
        column,
        color: r.int(0, 1) ? ("B" as const) : ("W" as const),
      };
    },
    {
      board: [
        "........",
        ".WWWWWW.",
        ".WBBBBW.",
        ".WB..BW.",
        ".WB..BW.",
        ".WBBBBW.",
        ".WWWWWW.",
        "........",
      ],
      row: 0,
      column: 0,
      color: "B" as const,
    },
  ),
  k(
    "shortest-bridge",
    z
      .object({ grid: matrix(bit, 24) })
      .strict()
      .refine(
        ({ grid }) =>
          validBits(grid, 24, true, 2) && components(grid).length === 2,
      ),
    ({ grid }) => {
      const n = grid.length,
        first = components(grid)[0]!,
        firstSet = new Set(first),
        seen = new Set(first),
        queue: [number, number][] = first.map((at) => [at, 0]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        for (const next of neighbors(at, n, n))
          if (!seen.has(next)) {
            if (
              grid[Math.floor(next / n)]![next % n] === 1 &&
              !firstSet.has(next)
            )
              return distance;
            seen.add(next);
            queue.push([next, distance + 1]);
          }
      }
      throw Error("IMPOSSIBLE_TWO_ISLANDS");
    },
    ({ grid }) => {
      const n = grid.length,
        groups = landGroups(grid);
      let best = Infinity;
      for (const a of groups[0]!)
        for (const b of groups[1]!)
          best = Math.min(
            best,
            Math.abs(Math.floor(a / n) - Math.floor(b / n)) +
              Math.abs((a % n) - (b % n)) -
              1,
          );
      return best;
    },
    ({ grid }) => {
      const n = grid.length,
        groups = components(grid),
        a = groups[0]![0]!,
        b = groups[1]![0]!;
      return (
        Math.abs(Math.floor(a / n) - Math.floor(b / n)) +
        Math.abs((a % n) - (b % n)) -
        1
      );
    },
    (r) => {
      const n = r.int(2, 8),
        a = r.int(0, n * n - 1);
      let b = r.int(0, n * n - 1);
      while (
        Math.abs(Math.floor(a / n) - Math.floor(b / n)) +
          Math.abs((a % n) - (b % n)) <
        2
      )
        b = r.int(0, n * n - 1);
      const grid = Array.from({ length: n }, () => Array<number>(n).fill(0));
      grid[Math.floor(a / n)]![a % n] = 1;
      grid[Math.floor(b / n)]![b % n] = 1;
      return { grid };
    },
    {
      grid: Array.from({ length: 24 }, () =>
        Array.from({ length: 24 }, (_, c) => (c === 0 || c === 23 ? 1 : 0)),
      ),
    },
  ),
  k(
    "shortest-path-in-binary-matrix",
    z
      .object({ grid: matrix(bit) })
      .strict()
      .refine(({ grid }) => validBits(grid, 32, true, 1)),
    ({ grid }) => {
      const n = grid.length;
      if (grid[0]![0] || grid[n - 1]![n - 1]) return -1;
      const queue: [number, number][] = [[0, 1]],
        seen = new Set([0]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        if (at === n * n - 1) return distance;
        for (const next of neighbors(at, n, n, true))
          if (!seen.has(next) && grid[Math.floor(next / n)]![next % n] === 0) {
            seen.add(next);
            queue.push([next, distance + 1]);
          }
      }
      return -1;
    },
    ({ grid }) => {
      const n = grid.length,
        size = n * n;
      if (grid[0]![0] || grid[n - 1]![n - 1]) return -1;
      const distance = Array<number>(size).fill(Infinity),
        settled = Array<boolean>(size).fill(false);
      distance[0] = 1;
      for (let round = 0; round < size; round++) {
        let at = -1;
        for (let i = 0; i < size; i++)
          if (!settled[i] && (at === -1 || distance[i]! < distance[at]!))
            at = i;
        if (at < 0 || !Number.isFinite(distance[at])) return -1;
        if (at === size - 1) return distance[at]!;
        settled[at] = true;
        const r = Math.floor(at / n),
          c = at % n;
        for (let nr = Math.max(0, r - 1); nr <= Math.min(n - 1, r + 1); nr++)
          for (let nc = Math.max(0, c - 1); nc <= Math.min(n - 1, c + 1); nc++)
            if (grid[nr]![nc] === 0)
              distance[nr * n + nc] = Math.min(
                distance[nr * n + nc]!,
                distance[at]! + 1,
              );
      }
      return -1;
    },
    ({ grid }) => {
      const n = grid.length;
      if (grid[0]![0] || grid[n - 1]![n - 1]) return -1;
      const queue: [number, number][] = [[0, 1]],
        seen = new Set([0]);
      for (let i = 0; i < queue.length; i++) {
        const [at, distance] = queue[i]!;
        if (at === n * n - 1) return distance;
        for (const next of neighbors(at, n, n))
          if (!seen.has(next) && grid[Math.floor(next / n)]![next % n] === 0) {
            seen.add(next);
            queue.push([next, distance + 1]);
          }
      }
      return -1;
    },
    (r) => {
      const n = r.int(1, 7);
      return {
        grid: Array.from({ length: n }, () =>
          Array.from({ length: n }, () => (r.int(0, 3) === 0 ? 1 : 0)),
        ),
      };
    },
    { grid: Array.from({ length: 32 }, () => Array<number>(32).fill(0)) },
  ),
  k(
    "redundant-connection",
    z
      .object({
        edges: z
          .array(
            z.tuple([
              z.number().int().min(1).max(200),
              z.number().int().min(1).max(200),
            ]),
          )
          .min(3)
          .max(200),
      })
      .strict()
      .refine(({ edges }) => {
        const n = edges.length,
          shifted: [number, number][] = edges.map(([a, b]) => [a - 1, b - 1]);
        return (
          graphShape(n, shifted, false) && graphComponents(n, shifted) === 1
        );
      }),
    ({ edges }) => {
      const sets = new Sets(edges.length + 1);
      for (const [a, b] of edges) if (!sets.union(a, b)) return [a, b];
      throw Error("IMPOSSIBLE_NO_CYCLE");
    },
    ({ edges }) => {
      const n = edges.length;
      for (let remove = n - 1; remove >= 0; remove--) {
        const shifted: [number, number][] = edges
          .filter((_, i) => i !== remove)
          .map(([a, b]) => [a - 1, b - 1]);
        if (graphComponents(n, shifted) === 1) return edges[remove]!.slice();
      }
      throw Error("IMPOSSIBLE_NO_REMOVAL");
    },
    ({ edges }) => edges[edges.length - 1]!.slice(),
    (r) => {
      const n = r.int(3, 16),
        edges: [number, number][] = Array.from({ length: n - 1 }, (_, i) => [
          i + 2,
          r.int(1, i + 1),
        ]);
      let a = r.int(1, n),
        b = r.int(1, n);
      while (
        a === b ||
        edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a))
      ) {
        a = r.int(1, n);
        b = r.int(1, n);
      }
      edges.push([a, b]);
      return { edges: shuffle(edges, r) };
    },
    {
      edges: [
        ...Array.from({ length: 198 }, (_, i): [number, number] => [
          i + 1,
          i + 2,
        ]),
        [1, 199] as [number, number],
        [199, 200] as [number, number],
      ],
    },
  ),
  k(
    "number-of-connected-components-in-an-undirected-graph",
    undirectedInput,
    ({ n, edges }) => {
      const sets = new Sets(n);
      let count = n;
      for (const [a, b] of edges) if (sets.union(a, b)) count--;
      return count;
    },
    ({ n, edges }) => graphComponents(n, edges),
    ({ n, edges }) => {
      const active = new Set(edges.flat()),
        sets = new Sets(n);
      for (const [a, b] of edges) sets.union(a, b);
      return new Set([...active].map((v) => sets.find(v))).size;
    },
    (r) => randomEdges(r),
    {
      n: 200,
      edges: Array.from({ length: 99 }, (_, i): [number, number] => [i, i + 1]),
    },
  ),
  k(
    "graph-valid-tree",
    undirectedInput,
    ({ n, edges }) => {
      if (!n || edges.length !== n - 1) return false;
      const sets = new Sets(n);
      for (const [a, b] of edges) if (!sets.union(a, b)) return false;
      return true;
    },
    ({ n, edges }) => {
      if (!n) return false;
      const graph = adjacency(n, edges),
        seen = new Set<number>(),
        stack: [number, number][] = [[0, -1]];
      while (stack.length) {
        const [v, parent] = stack.pop()!;
        if (seen.has(v)) return false;
        seen.add(v);
        for (const w of graph[v]!) if (w !== parent) stack.push([w, v]);
      }
      return seen.size === n;
    },
    ({ n, edges }) => n > 0 && edges.length === n - 1,
    (r) => randomEdges(r),
    {
      n: 200,
      edges: [
        ...Array.from({ length: 197 }, (_, i): [number, number] => [i, i + 1]),
        [197, 0] as [number, number],
        [198, 199] as [number, number],
      ],
    },
  ),
  k(
    "accounts-merge",
    z
      .object({
        accounts: z
          .array(
            z
              .object({
                name: z
                  .string()
                  .min(1)
                  .max(32)
                  .regex(/^[A-Za-z][A-Za-z ]*$/),
                emails: z
                  .array(
                    z
                      .string()
                      .min(3)
                      .max(48)
                      .regex(
                        /^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,12}$/,
                      ),
                  )
                  .min(1)
                  .max(10)
                  .refine((a) => new Set(a).size === a.length),
              })
              .strict(),
          )
          .max(100),
      })
      .strict()
      .refine(({ accounts }) => {
        const names = new Map<string, string>();
        for (const account of accounts)
          for (const email of account.emails) {
            if (names.has(email) && names.get(email) !== account.name)
              return false;
            names.set(email, account.name);
          }
        return true;
      }),
    ({ accounts }) => {
      const sets = new Sets(accounts.length),
        owners = new Map<string, number>();
      accounts.forEach((a, i) =>
        a.emails.forEach((email) => {
          const old = owners.get(email);
          if (old !== undefined) sets.union(i, old);
          else owners.set(email, i);
        }),
      );
      const groups = new Map<number, { name: string; emails: Set<string> }>();
      accounts.forEach((a, i) => {
        const root = sets.find(i),
          group = groups.get(root) ?? {
            name: a.name,
            emails: new Set<string>(),
          };
        for (const email of a.emails) group.emails.add(email);
        groups.set(root, group);
      });
      return accountSort(
        [...groups.values()].map((g) => ({
          name: g.name,
          emails: [...g.emails].sort(),
        })),
      );
    },
    ({ accounts }) => {
      const emailSets = accounts.map((a) => new Set(a.emails)),
        graph = Array.from({ length: accounts.length }, () => [] as number[]);
      for (let i = 0; i < accounts.length; i++)
        for (let j = i + 1; j < accounts.length; j++)
          if (accounts[i]!.emails.some((e) => emailSets[j]!.has(e))) {
            graph[i]!.push(j);
            graph[j]!.push(i);
          }
      const seen = new Set<number>(),
        out: { name: string; emails: string[] }[] = [];
      for (let i = 0; i < accounts.length; i++)
        if (!seen.has(i)) {
          const queue = [i],
            emails = new Set<string>();
          seen.add(i);
          for (let at = 0; at < queue.length; at++) {
            for (const email of accounts[queue[at]!]!.emails) emails.add(email);
            for (const next of graph[queue[at]!]!)
              if (!seen.has(next)) {
                seen.add(next);
                queue.push(next);
              }
          }
          out.push({ name: accounts[i]!.name, emails: [...emails].sort() });
        }
      return accountSort(out);
    },
    ({ accounts }) => {
      const names = new Map<string, Set<string>>();
      for (const a of accounts) {
        const emails = names.get(a.name) ?? new Set<string>();
        for (const email of a.emails) emails.add(email);
        names.set(a.name, emails);
      }
      return accountSort(
        [...names].map(([name, emails]) => ({
          name,
          emails: [...emails].sort(),
        })),
      );
    },
    (r) => ({
      accounts: Array.from({ length: r.int(0, 8) }, () => {
        const group = r.int(0, 2);
        return {
          name: ["Ada", "Ben", "Ada"][group]!,
          emails: [
            ...new Set(
              Array.from(
                { length: r.int(1, 3) },
                () => ["a", "b", "c"][group]! + r.int(0, 6) + "@mail.test",
              ),
            ),
          ],
        };
      }),
    }),
    {
      accounts: Array.from({ length: 100 }, (_, i) => ({
        name: "Ada",
        emails: Array.from(
          { length: 10 },
          (_, j) => "e" + (i * 10 + j) + "@mail.test",
        ),
      })),
    },
  ),
];
function accountSort(accounts: { name: string; emails: string[] }[]) {
  return accounts.sort((a, b) =>
    a.name < b.name
      ? -1
      : a.name > b.name
        ? 1
        : a.emails[0]! < b.emails[0]!
          ? -1
          : a.emails[0]! > b.emails[0]!
            ? 1
            : 0,
  );
}
