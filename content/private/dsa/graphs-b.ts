import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
import type { Json } from "../../original/dsa/schema";

type Edge = [number, number];
type Weighted = [number, number, number];
const vertex = z.number().int().min(0).max(999);
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const edge = z.tuple([vertex, vertex]);
class Union {
  parent: number[];
  size: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = Array(n).fill(1);
  }
  find(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]!]!;
      x = this.parent[x]!;
    }
    return x;
  }
  join(a: number, b: number): boolean {
    let x = this.find(a),
      y = this.find(b);
    if (x === y) return false;
    if (this.size[x]! < this.size[y]!) [x, y] = [y, x];
    this.parent[y] = x;
    this.size[x]! += this.size[y]!;
    return true;
  }
}
function validEnds(
  n: number,
  edges: readonly (readonly number[])[],
  one = false,
): boolean {
  return (
    Number.isInteger(n) &&
    n >= (one ? 1 : 0) &&
    n <= 1000 &&
    edges.every(
      (e) =>
        Number.isInteger(e[0]) &&
        Number.isInteger(e[1]) &&
        e[0]! >= (one ? 1 : 0) &&
        e[0]! < (one ? n + 1 : n) &&
        e[1]! >= (one ? 1 : 0) &&
        e[1]! < (one ? n + 1 : n),
    )
  );
}
function adjacency(
  n: number,
  edges: readonly (readonly number[])[],
  directed = false,
): number[][] {
  const a: number[][] = Array.from({ length: n }, () => []);
  for (const e of edges) {
    a[e[0]!]!.push(e[1]!);
    if (!directed) a[e[1]!]!.push(e[0]!);
  }
  return a;
}
function reachable(a: number[][], start: number): Set<number> {
  const seen = new Set([start]),
    q = [start];
  for (let i = 0; i < q.length; i++)
    for (const v of a[q[i]!]!)
      if (!seen.has(v)) {
        seen.add(v);
        q.push(v);
      }
  return seen;
}
function isTree(n: number, edges: Edge[]): boolean {
  if (n < 1 || !validEnds(n, edges) || edges.length !== n - 1) return false;
  const u = new Union(n);
  return edges.every(([a, b]) => u.join(a, b));
}
function acyclic(n: number, edges: Edge[]): boolean {
  if (!validEnds(n, edges)) return false;
  const a = adjacency(n, edges, true),
    degree = Array<number>(n).fill(0);
  for (const [, v] of edges) degree[v]!++;
  const q = degree.flatMap((d, i) => (d === 0 ? [i] : []));
  for (let i = 0; i < q.length; i++)
    for (const v of a[q[i]!]!)
      if ((degree[v] = degree[v]! - 1) === 0) q.push(v);
  return q.length === n;
}
const bit = z.number().int().min(0).max(1);
const grid = z
  .array(z.array(bit).min(1).max(50))
  .min(1)
  .max(50)
  .refine(
    (g) => g.every((r) => r.length === g[0]?.length),
    "Rectangular grid required",
  );
const square = grid.refine(
  (g) => g.every((r) => r.length === g.length),
  "Square grid required",
);
const dirs: Edge[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
function neighbors(g: number[][], r: number, c: number): Edge[] {
  return dirs
    .map(([dr, dc]) => [r + dr, c + dc] as Edge)
    .filter(([x, y]) => x >= 0 && x < g.length && y >= 0 && y < g[0]!.length);
}
const randomGrid = (r: AuthorRandom, squareOnly = false, max = 7) => {
  const rows = r.int(1, max),
    cols = squareOnly ? rows : r.int(1, max);
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => r.int(0, 1)),
  );
};
const randomTree = (r: AuthorRandom, max = 20) => {
  const n = r.int(1, max);
  return {
    n,
    edges: Array.from(
      { length: n - 1 },
      (_, i) => [i + 1, r.int(0, i)] as Edge,
    ),
  };
};
const randomEdges = (r: AuthorRandom, n: number, max = 30): Edge[] =>
  Array.from({ length: r.int(0, max) }, () => [
    r.int(0, n - 1),
    r.int(0, n - 1),
  ]);
class Heap {
  a: [number, number][] = [];
  push(x: [number, number]) {
    let i = this.a.length;
    this.a.push(x);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.a[p]![0] <= x[0]) break;
      this.a[i] = this.a[p]!;
      i = p;
    }
    this.a[i] = x;
  }
  pop(): [number, number] | undefined {
    if (!this.a.length) return;
    const out = this.a[0]!,
      last = this.a.pop()!;
    if (this.a.length) {
      let i = 0;
      while (2 * i + 1 < this.a.length) {
        let c = 2 * i + 1;
        if (c + 1 < this.a.length && this.a[c + 1]![0] < this.a[c]![0]) c++;
        if (this.a[c]![0] >= last[0]) break;
        this.a[i] = this.a[c]!;
        i = c;
      }
      this.a[i] = last;
    }
    return out;
  }
}
function shortest(n: number, edges: Weighted[], start: number): number[] {
  const a: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) a[u]!.push([v, w]);
  const d = Array<number>(n).fill(Infinity),
    heap = new Heap();
  d[start] = 0;
  heap.push([0, start]);
  while (heap.a.length) {
    const [cost, u] = heap.pop()!;
    if (cost !== d[u]) continue;
    for (const [v, w] of a[u]!)
      if (cost + w < d[v]!) {
        d[v] = cost + w;
        heap.push([d[v]!, v]);
      }
  }
  return d;
}
function bellman(
  n: number,
  edges: Weighted[],
  start: number,
  steps = n - 1,
): number[] {
  let d = Array<number>(n).fill(Infinity);
  d[start] = 0;
  for (let i = 0; i < steps; i++) {
    const next = [...d];
    let change = false;
    for (const [u, v, w] of edges)
      if (d[u]! + w < next[v]!) {
        next[v] = d[u]! + w;
        change = true;
      }
    d = next;
    if (!change) break;
  }
  return d;
}
function componentBoundary(
  g: number[][],
  land: number,
): { cells: Edge[]; boundary: boolean }[] {
  const seen = new Set<string>(),
    out: { cells: Edge[]; boundary: boolean }[] = [];
  for (let r = 0; r < g.length; r++)
    for (let c = 0; c < g[0]!.length; c++) {
      const key = `${r},${c}`;
      if (g[r]![c] !== land || seen.has(key)) continue;
      const cells: Edge[] = [[r, c]];
      seen.add(key);
      let boundary = false;
      for (let i = 0; i < cells.length; i++) {
        const [x, y] = cells[i]!;
        if (x === 0 || y === 0 || x === g.length - 1 || y === g[0]!.length - 1)
          boundary = true;
        for (const [a, b] of neighbors(g, x, y))
          if (g[a]![b] === land && !seen.has(`${a},${b}`)) {
            seen.add(`${a},${b}`);
            cells.push([a, b]);
          }
      }
      out.push({ cells, boundary });
    }
  return out;
}
function interiorUnion(
  g: number[][],
  land: number,
  countCells: boolean,
): number {
  const h = g.length,
    w = g[0]!.length,
    out = h * w,
    u = new Union(out + 1);
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++)
      if (g[r]![c] === land) {
        const id = r * w + c;
        if (r === 0 || c === 0 || r === h - 1 || c === w - 1) u.join(id, out);
        for (const [a, b] of neighbors(g, r, c))
          if (g[a]![b] === land) u.join(id, a * w + b);
      }
  const roots = new Set<number>();
  let total = 0;
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++)
      if (g[r]![c] === land && u.find(r * w + c) !== u.find(out)) {
        total++;
        roots.add(u.find(r * w + c));
      }
  return countCells ? total : roots.size;
}
const functional = z
  .object({
    edges: z.array(z.number().int().min(-1).max(999)).min(1).max(1000),
    node1: vertex,
    node2: vertex,
  })
  .strict()
  .refine(
    (d) =>
      d.node1 < d.edges.length &&
      d.node2 < d.edges.length &&
      d.edges.every((v) => v < d.edges.length),
  );
function closest(d: z.infer<typeof functional>): number {
  const distance = (s: number) => {
      const a = Array<number>(d.edges.length).fill(-1);
      let v = s,
        step = 0;
      while (v !== -1 && a[v] === -1) {
        a[v] = step++;
        v = d.edges[v]!;
      }
      return a;
    },
    a = distance(d.node1),
    b = distance(d.node2);
  let answer = -1,
    best = Infinity;
  for (let i = 0; i < a.length; i++)
    if (a[i] !== -1 && b[i] !== -1 && Math.max(a[i]!, b[i]!) < best) {
      best = Math.max(a[i]!, b[i]!);
      answer = i;
    }
  return answer;
}
function closestOracle(d: z.infer<typeof functional>): number {
  const path = (s: number) => {
      const a: number[] = [];
      while (s !== -1 && !a.includes(s)) {
        a.push(s);
        s = d.edges[s]!;
      }
      return a;
    },
    a = path(d.node1),
    b = path(d.node2);
  return (
    a
      .filter((v) => b.includes(v))
      .sort(
        (x, y) =>
          Math.max(a.indexOf(x), b.indexOf(x)) -
            Math.max(a.indexOf(y), b.indexOf(y)) || x - y,
      )[0] ?? -1
  );
}
function farLand(g: number[][]): number {
  const h = g.length,
    w = g[0]!.length,
    dist = Array.from({ length: h }, () => Array<number>(w).fill(-1)),
    q: Edge[] = [];
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++)
      if (g[r]![c] === 1) {
        dist[r]![c] = 0;
        q.push([r, c]);
      }
  if (!q.length || q.length === h * w) return -1;
  let answer = 0;
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i]!;
    for (const [x, y] of neighbors(g, r, c))
      if (dist[x]![y] === -1) {
        dist[x]![y] = dist[r]![c]! + 1;
        answer = dist[x]![y]!;
        q.push([x, y]);
      }
  }
  return answer;
}
function farOracle(g: number[][]): number {
  const land: Edge[] = [],
    water: Edge[] = [];
  g.forEach((row, r) => row.forEach((v, c) => (v ? land : water).push([r, c])));
  return !land.length || !water.length
    ? -1
    : Math.max(
        ...water.map(([r, c]) =>
          Math.min(...land.map(([x, y]) => Math.abs(r - x) + Math.abs(c - y))),
        ),
      );
}
const alternatingSchema = z
  .object({
    n: z.number().int().min(1).max(500),
    redEdges: z.array(edge).max(1000),
    blueEdges: z.array(edge).max(1000),
  })
  .strict()
  .refine((d) => validEnds(d.n, [...d.redEdges, ...d.blueEdges]));
function alternating(d: z.infer<typeof alternatingSchema>): number[] {
  const a = [
      adjacency(d.n, d.redEdges, true),
      adjacency(d.n, d.blueEdges, true),
    ],
    dist = Array.from({ length: d.n }, () => [-1, -1]),
    q: Edge[] = [
      [0, 0],
      [0, 1],
    ];
  dist[0] = [0, 0];
  for (let i = 0; i < q.length; i++) {
    const [u, last] = q[i]!,
      next = 1 - last;
    for (const v of a[next]![u]!)
      if (dist[v]![next] === -1) {
        dist[v]![next] = dist[u]![last]! + 1;
        q.push([v, next]);
      }
  }
  return dist.map(([a, b]) =>
    a === -1 ? b! : b === -1 ? a! : Math.min(a!, b!),
  );
}
function alternateOracle(d: z.infer<typeof alternatingSchema>): number[] {
  let dist = Array<number>(d.n * 2).fill(Infinity);
  dist[0] = dist[1] = 0;
  for (let i = 0; i < d.n * 2 - 1; i++) {
    const next = [...dist];
    for (const [color, edges] of [d.redEdges, d.blueEdges].entries())
      for (const [u, v] of edges)
        next[2 * v + color] = Math.min(
          next[2 * v + color]!,
          dist[2 * u + 1 - color]! + 1,
        );
    if (next.every((v, j) => v === dist[j])) break;
    dist = next;
  }
  return Array.from({ length: d.n }, (_, i) => {
    const v = Math.min(dist[2 * i]!, dist[2 * i + 1]!);
    return Number.isFinite(v) ? v : -1;
  });
}
const fuelSchema = z
  .object({
    n: z.number().int().min(1).max(1000),
    roads: z.array(edge).max(999),
    seats: z.number().int().min(1).max(1_000_000),
  })
  .strict()
  .refine((d) => isTree(d.n, d.roads));
function fuel(d: z.infer<typeof fuelSchema>): number {
  const a = adjacency(d.n, d.roads),
    parent = Array<number>(d.n).fill(-1),
    order = [0],
    size = Array<number>(d.n).fill(1);
  for (let i = 0; i < order.length; i++)
    for (const v of a[order[i]!]!)
      if (v !== parent[order[i]!]) {
        parent[v] = order[i]!;
        order.push(v);
      }
  let total = 0;
  for (let i = order.length - 1; i > 0; i--) {
    const v = order[i]!;
    total += Math.ceil(size[v]! / d.seats);
    size[parent[v]!]! += size[v]!;
  }
  return total;
}
function fuelOracle(d: z.infer<typeof fuelSchema>): number {
  let answer = 0;
  for (let i = 0; i < d.roads.length; i++) {
    const a = adjacency(
        d.n,
        d.roads.filter((_, j) => i !== j),
      ),
      seen = reachable(a, 0);
    answer += Math.ceil((d.n - seen.size) / d.seats);
  }
  return answer;
}
const positiveWeight = z.number().int().min(1).max(1_000_000),
  oneId = z.number().int().min(1).max(1000);
const scoreSchema = z
  .object({
    n: z.number().int().min(2).max(1000),
    roads: z
      .array(z.tuple([oneId, oneId, positiveWeight]))
      .min(1)
      .max(2000),
  })
  .strict()
  .refine(
    (d) =>
      validEnds(d.n, d.roads, true) &&
      d.roads.every(([u, v]) => u !== v) &&
      reachable(
        adjacency(
          d.n,
          d.roads.map(([u, v]) => [u - 1, v - 1]),
        ),
        0,
      ).has(d.n - 1),
  );
function score(d: z.infer<typeof scoreSchema>): number {
  const seen = reachable(
    adjacency(
      d.n,
      d.roads.map(([u, v]) => [u - 1, v - 1]),
    ),
    0,
  );
  return Math.min(
    ...d.roads.filter(([u]) => seen.has(u - 1)).map(([, , w]) => w),
  );
}
function scoreOracle(d: z.infer<typeof scoreSchema>): number {
  const u = new Union(d.n);
  for (const [a, b] of d.roads) u.join(a - 1, b - 1);
  let best = Infinity;
  for (const [a, , w] of d.roads)
    if (u.find(a - 1) === u.find(0)) best = Math.min(best, w);
  return best;
}
const directedSchema = z
  .object({
    n: z.number().int().min(0).max(1000),
    edges: z.array(edge).max(5000),
  })
  .strict()
  .refine((d) => acyclic(d.n, d.edges));
function sources(d: z.infer<typeof directedSchema>): number[] {
  const incoming = new Set(d.edges.map(([, v]) => v));
  return Array.from({ length: d.n }, (_, i) => i).filter(
    (i) => !incoming.has(i),
  );
}
function sourcesOracle(d: z.infer<typeof directedSchema>): number[] {
  const a = adjacency(d.n, d.edges, true),
    reached = new Set<number>();
  for (let i = 0; i < d.n; i++)
    for (const v of reachable(a, i)) if (v !== i) reached.add(v);
  return Array.from({ length: d.n }, (_, i) => i).filter(
    (i) => !reached.has(i),
  );
}
const bipartiteSchema = z
  .object({
    n: z.number().int().min(0).max(1000),
    edges: z.array(edge).max(5000),
  })
  .strict()
  .refine((d) => validEnds(d.n, d.edges));
function bipartite(
  d: z.infer<typeof bipartiteSchema>,
  firstOnly = false,
): boolean {
  const a = adjacency(d.n, d.edges),
    colors = Array<number>(d.n).fill(-1);
  for (let start = 0; start < d.n; start++) {
    if (firstOnly && start > 0) break;
    if (colors[start] !== -1) continue;
    colors[start] = 0;
    const q = [start];
    for (let i = 0; i < q.length; i++)
      for (const v of a[q[i]!]!) {
        if (colors[v] === colors[q[i]!]) return false;
        if (colors[v] === -1) {
          colors[v] = 1 - colors[q[i]!]!;
          q.push(v);
        }
      }
  }
  return true;
}
function bipartiteOracle(d: z.infer<typeof bipartiteSchema>): boolean {
  const u = new Union(2 * d.n);
  for (const [a, b] of d.edges) {
    u.join(a, b + d.n);
    u.join(a + d.n, b);
  }
  return Array.from({ length: d.n }, (_, i) => i).every(
    (i) => u.find(i) !== u.find(i + d.n),
  );
}
type Rat = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => {
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
};
function rat(n: bigint, d = 1n): Rat {
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d),
  div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n),
  compare = (a: Rat, b: Rat) => a.n * b.d - b.n * a.d;
const jsonRat = (a: Rat) => ({
  numerator: String(a.n),
  denominator: String(a.d),
});
const variable = z.string().regex(/^[a-z][a-z0-9]{0,7}$/),
  ratioInput = z
    .object({
      numerator: z.number().int().min(1).max(1000),
      denominator: z.number().int().min(1).max(1000),
    })
    .strict();
type Division = {
  equations: {
    a: string;
    b: string;
    ratio: { numerator: number; denominator: number };
  }[];
  queries: [string, string][];
};
function divisionGraph(d: Division): Map<string, [string, Rat][]> {
  const a = new Map<string, [string, Rat][]>();
  for (const e of d.equations) {
    if (!a.has(e.a)) a.set(e.a, []);
    if (!a.has(e.b)) a.set(e.b, []);
    const w = rat(BigInt(e.ratio.numerator), BigInt(e.ratio.denominator));
    a.get(e.a)!.push([e.b, w]);
    a.get(e.b)!.push([e.a, div(rat(1n), w)]);
  }
  return a;
}
function consistent(d: Division): boolean {
  if (
    d.equations.some(
      (e) =>
        !Number.isInteger(e.ratio.numerator) ||
        !Number.isInteger(e.ratio.denominator) ||
        e.ratio.numerator < 1 ||
        e.ratio.numerator > 1000 ||
        e.ratio.denominator < 1 ||
        e.ratio.denominator > 1000,
    )
  )
    return false;
  const a = divisionGraph(d);
  if (a.size > 30) return false;
  const values = new Map<string, Rat>();
  for (const start of a.keys()) {
    if (values.has(start)) continue;
    values.set(start, rat(1n));
    const q = [start];
    for (let i = 0; i < q.length; i++)
      for (const [v, w] of a.get(q[i]!)!) {
        const next = div(values.get(q[i]!)!, w);
        if (values.has(v)) {
          if (compare(next, values.get(v)!) !== 0n) return false;
        } else {
          values.set(v, next);
          q.push(v);
        }
      }
  }
  return true;
}
const divisionSchema = z
  .object({
    equations: z
      .array(z.object({ a: variable, b: variable, ratio: ratioInput }).strict())
      .max(100),
    queries: z.array(z.tuple([variable, variable])).max(100),
  })
  .strict()
  .refine(
    consistent,
    "At most30 variables; all equations must be exactly consistent",
  );
function divideReference(d: Division): Json {
  const names = [...new Set(d.equations.flatMap((e) => [e.a, e.b]))],
    ids = new Map(names.map((v, i) => [v, i])),
    parent = names.map((_, i) => i),
    weight = names.map(() => rat(1n));
  const find = (x: number): [number, Rat] => {
    let w = rat(1n);
    while (parent[x] !== x) {
      w = mul(w, weight[x]!);
      x = parent[x]!;
    }
    return [x, w];
  };
  for (const e of d.equations) {
    const [a, wa] = find(ids.get(e.a)!),
      [b, wb] = find(ids.get(e.b)!);
    if (a !== b) {
      parent[a] = b;
      weight[a] = div(
        mul(rat(BigInt(e.ratio.numerator), BigInt(e.ratio.denominator)), wb),
        wa,
      );
    }
  }
  return d.queries.map(([a, b]) => {
    if (!ids.has(a) || !ids.has(b)) return null;
    const [x, wa] = find(ids.get(a)!),
      [y, wb] = find(ids.get(b)!);
    return x === y ? jsonRat(div(wa, wb)) : null;
  });
}
function divideOracle(d: Division): Json {
  const a = divisionGraph(d);
  return d.queries.map(([s, target]) => {
    if (!a.has(s) || !a.has(target)) return null;
    const seen = new Set([s]),
      q: [string, Rat][] = [[s, rat(1n)]];
    for (let i = 0; i < q.length; i++) {
      const [v, w] = q[i]!;
      if (v === target) return jsonRat(w);
      for (const [next, cost] of a.get(v)!)
        if (!seen.has(next)) {
          seen.add(next);
          q.push([next, mul(w, cost)]);
        }
    }
    return null;
  });
}
const bombSchema = z
  .object({
    bombs: z
      .array(
        z.tuple([integer, integer, z.number().int().min(0).max(1_000_000)]),
      )
      .max(100),
  })
  .strict();
function bombEdges(bombs: [number, number, number][]): boolean[][] {
  return bombs.map(([x, y, r]) =>
    bombs.map(([a, b]) => (x - a) ** 2 + (y - b) ** 2 <= r * r),
  );
}
function detonate(bombs: [number, number, number][]): number {
  const a = bombEdges(bombs).map((row) =>
    row.flatMap((v, i) => (v ? [i] : [])),
  );
  return a.length ? Math.max(...a.map((_, i) => reachable(a, i).size)) : 0;
}
function bombOracle(bombs: [number, number, number][]): number {
  const a = bombs.map(([x, y, r]) =>
    bombs.map(([u, v]) => {
      const dx = BigInt(x) - BigInt(u),
        dy = BigInt(y) - BigInt(v),
        radius = BigInt(r);
      return dx * dx + dy * dy <= radius * radius;
    }),
  );
  for (let k = 0; k < a.length; k++)
    for (let i = 0; i < a.length; i++)
      for (let j = 0; j < a.length; j++)
        a[i]![j] = a[i]![j]! || (a[i]![k]! && a[k]![j]!);
  return a.length ? Math.max(...a.map((row) => row.filter(Boolean).length)) : 0;
}
const colorSchema = z
  .object({
    colors: z
      .string()
      .min(1)
      .max(200)
      .regex(/^[a-z]+$/),
    edges: z.array(edge).max(2000),
  })
  .strict()
  .refine((d) => validEnds(d.colors.length, d.edges));
function largestColor(d: z.infer<typeof colorSchema>): number {
  const n = d.colors.length,
    a = adjacency(n, d.edges, true),
    degree = Array<number>(n).fill(0),
    dp = Array.from({ length: n }, () => Array<number>(26).fill(0));
  for (const [, v] of d.edges) degree[v]!++;
  const q = degree.flatMap((v, i) => (v === 0 ? [i] : []));
  let best = 0;
  for (let i = 0; i < q.length; i++) {
    const u = q[i]!,
      c = d.colors.charCodeAt(u) - 97;
    dp[u]![c]!++;
    best = Math.max(best, ...dp[u]!);
    for (const v of a[u]!) {
      for (let k = 0; k < 26; k++) dp[v]![k] = Math.max(dp[v]![k]!, dp[u]![k]!);
      if ((degree[v] = degree[v]! - 1) === 0) q.push(v);
    }
  }
  return q.length === n ? best : -1;
}
function colorOracle(d: z.infer<typeof colorSchema>): number {
  const n = d.colors.length,
    a = adjacency(n, d.edges, true),
    state = Array<number>(n).fill(0);
  function cycle(u: number): boolean {
    if (state[u] === 1) return true;
    if (state[u] === 2) return false;
    state[u] = 1;
    for (const v of a[u]!) if (cycle(v)) return true;
    state[u] = 2;
    return false;
  }
  for (let i = 0; i < n; i++) if (cycle(i)) return -1;
  let best = 0;
  for (let c = 0; c < 26; c++) {
    let dist: number[] = Array.from({ length: n }, (_, i) =>
      d.colors.charCodeAt(i) - 97 === c ? 1 : 0,
    );
    for (let step = 0; step < n - 1; step++) {
      const next = [...dist];
      let changed = false;
      for (const [u, v] of d.edges) {
        const x = dist[u]! + (d.colors.charCodeAt(v) - 97 === c ? 1 : 0);
        if (x > next[v]!) {
          next[v] = x;
          changed = true;
        }
      }
      dist = next;
      if (!changed) break;
    }
    best = Math.max(best, ...dist);
  }
  return best;
}
const orangeSchema = z
  .object({ n: z.number().int().min(0).max(1_000_000_000_000) })
  .strict();
function oranges(n: number): number {
  const memo = new Map<number, number>([
    [0, 0],
    [1, 1],
  ]);
  function f(x: number): number {
    if (memo.has(x)) return memo.get(x)!;
    const v =
      1 +
      Math.min((x % 2) + f(Math.floor(x / 2)), (x % 3) + f(Math.floor(x / 3)));
    memo.set(x, v);
    return v;
  }
  return f(n);
}
function orangeOracle(n: number): number {
  const dist = new Map<number, number>([[n, 0]]),
    pending: [[number, number]] | [number, number][] = [[0, n]];
  while (pending.length) {
    pending.sort((a, b) => b[0] - a[0]);
    const [cost, x] = pending.pop()!;
    if (cost !== dist.get(x)) continue;
    if (x === 0) return cost;
    for (const [next, extra] of [
      [0, x],
      [Math.floor(x / 2), (x % 2) + 1],
      [Math.floor(x / 3), (x % 3) + 1],
    ]) {
      const newCost = cost + extra!;
      if (newCost < (dist.get(next!) ?? Infinity)) {
        dist.set(next!, newCost);
        pending.push([newCost, next!]);
      }
    }
  }
  throw Error("unreachable");
}
const word = z
  .string()
  .min(1)
  .max(8)
  .regex(/^[a-z]+$/);
const ladderSchema = z
  .object({ begin: word, end: word, words: z.array(word).max(200) })
  .strict()
  .refine(
    (d) =>
      d.begin.length === d.end.length &&
      d.words.every((w) => w.length === d.begin.length),
  );
function ladder(d: z.infer<typeof ladderSchema>): number {
  if (d.begin === d.end) return 1;
  const remaining = new Set(d.words);
  if (!remaining.has(d.end)) return 0;
  remaining.delete(d.begin);
  const q: [string, number][] = [[d.begin, 1]];
  for (let i = 0; i < q.length; i++) {
    const [w, len] = q[i]!;
    for (let pos = 0; pos < w.length; pos++)
      for (let c = 97; c <= 122; c++) {
        const next =
          w.slice(0, pos) + String.fromCharCode(c) + w.slice(pos + 1);
        if (!remaining.has(next)) continue;
        if (next === d.end) return len + 1;
        remaining.delete(next);
        q.push([next, len + 1]);
      }
  }
  return 0;
}
function ladderOracle(d: z.infer<typeof ladderSchema>): number {
  if (d.begin === d.end) return 1;
  const words = [...new Set([d.begin, ...d.words])];
  if (!d.words.includes(d.end)) return 0;
  const edges: Edge[] = [];
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++)
      if ([...words[i]!].filter((c, k) => c !== words[j]![k]).length === 1)
        edges.push([i, j]);
  const a = adjacency(words.length, edges),
    q: Edge[] = [[0, 1]],
    seen = new Set([0]);
  for (let i = 0; i < q.length; i++) {
    const [u, len] = q[i]!;
    if (words[u] === d.end) return len;
    for (const v of a[u]!)
      if (!seen.has(v)) {
        seen.add(v);
        q.push([v, len + 1]);
      }
  }
  return 0;
}
const heights = z
  .array(z.array(z.number().int().min(0).max(1_000_000)).min(1).max(30))
  .min(1)
  .max(30)
  .refine((g) => g.every((r) => r.length === g[0]?.length));
function effort(g: number[][]): number {
  const h = g.length,
    w = g[0]!.length,
    d = Array<number>(h * w).fill(Infinity),
    heap = new Heap();
  d[0] = 0;
  heap.push([0, 0]);
  while (heap.a.length) {
    const [cost, u] = heap.pop()!;
    if (cost !== d[u]) continue;
    if (u === h * w - 1) return cost;
    const r = Math.floor(u / w),
      c = u % w;
    for (const [x, y] of neighbors(g, r, c)) {
      const v = x * w + y,
        next = Math.max(cost, Math.abs(g[r]![c]! - g[x]![y]!));
      if (next < d[v]!) {
        d[v] = next;
        heap.push([next, v]);
      }
    }
  }
  throw Error("grid");
}
function effortOracle(g: number[][]): number {
  const h = g.length,
    w = g[0]!.length,
    edges: Weighted[] = [];
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++)
      for (const [x, y] of neighbors(g, r, c))
        if (x * w + y > r * w + c)
          edges.push([r * w + c, x * w + y, Math.abs(g[r]![c]! - g[x]![y]!)]);
  edges.sort((a, b) => a[2] - b[2]);
  const u = new Union(h * w);
  if (h * w === 1) return 0;
  for (const [a, b, cost] of edges) {
    u.join(a, b);
    if (u.find(0) === u.find(h * w - 1)) return cost;
  }
  throw Error("grid");
}
const airport = z.string().regex(/^[A-Z]{3}$/);
function itinerary(tickets: [string, string][]): string[] {
  const a = new Map<string, string[]>();
  for (const [s, t] of tickets) {
    if (!a.has(s)) a.set(s, []);
    a.get(s)!.push(t);
  }
  for (const v of a.values()) v.sort().reverse();
  const stack = ["JFK"],
    out: string[] = [];
  while (stack.length) {
    const s = stack.at(-1)!;
    if (a.get(s)?.length) stack.push(a.get(s)!.pop()!);
    else out.push(stack.pop()!);
  }
  return out.reverse();
}
function feasible(tickets: [string, string][], start: string): boolean {
  if (!tickets.length) return true;
  const degree = new Map<string, number>(),
    adj = new Map<string, string[]>();
  for (const [a, b] of tickets) {
    degree.set(a, (degree.get(a) ?? 0) + 1);
    degree.set(b, (degree.get(b) ?? 0) - 1);
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }
  let plus = 0,
    minus = 0;
  for (const [name, d] of degree) {
    if (d === 1) {
      plus++;
      if (name !== start) return false;
    } else if (d === -1) minus++;
    else if (d !== 0) return false;
  }
  if (
    !((plus === 0 && minus === 0) || (plus === 1 && minus === 1)) ||
    !adj.has(start)
  )
    return false;
  const seen = new Set([start]),
    q = [start];
  for (let i = 0; i < q.length; i++)
    for (const v of adj.get(q[i]!)!)
      if (!seen.has(v)) {
        seen.add(v);
        q.push(v);
      }
  return seen.size === adj.size;
}
const itinerarySchema = z
  .object({ tickets: z.array(z.tuple([airport, airport])).max(200) })
  .strict()
  .refine(
    (d) => feasible(d.tickets, "JFK"),
    "All tickets must admit a complete trail from JFK",
  );
function itineraryOracle(tickets: [string, string][]): string[] {
  let remaining = [...tickets],
    current = "JFK";
  const result = [current];
  while (remaining.length) {
    const choices = remaining
      .map(([a, b], i) => ({ a, b, i }))
      .filter((e) => e.a === current)
      .sort((a, b) => (a.b < b.b ? -1 : a.b > b.b ? 1 : a.i - b.i));
    let selected = -1;
    for (const c of choices)
      if (
        feasible(
          remaining.filter((_, i) => i !== c.i),
          c.b,
        )
      ) {
        selected = c.i;
        break;
      }
    if (selected === -1) throw Error("trail");
    current = remaining[selected]![1];
    result.push(current);
    remaining = remaining.filter((_, i) => i !== selected);
  }
  return result;
}
const pointsSchema = z
  .object({ points: z.array(z.tuple([integer, integer])).max(150) })
  .strict();
const manhattan = (a: Edge, b: Edge) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
function pointCost(p: Edge[]): number {
  if (!p.length) return 0;
  const used = Array<boolean>(p.length).fill(false),
    distance = Array<number>(p.length).fill(Infinity);
  distance[0] = 0;
  let total = 0;
  for (let i = 0; i < p.length; i++) {
    let next = -1;
    for (let j = 0; j < p.length; j++)
      if (!used[j] && (next === -1 || distance[j]! < distance[next]!)) next = j;
    total += distance[next]!;
    used[next] = true;
    for (let j = 0; j < p.length; j++)
      if (!used[j])
        distance[j] = Math.min(distance[j]!, manhattan(p[next]!, p[j]!));
  }
  return total;
}
function pointOracle(p: Edge[]): number {
  const e: Weighted[] = [];
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++)
      e.push([i, j, manhattan(p[i]!, p[j]!)]);
  e.sort((a, b) => a[2] - b[2]);
  const u = new Union(p.length);
  return e.reduce((sum, [a, b, w]) => sum + (u.join(a, b) ? w : 0), 0);
}
const networkSchema = z
  .object({
    n: z.number().int().min(1).max(300),
    times: z
      .array(z.tuple([oneId, oneId, z.number().int().min(0).max(1_000_000)]))
      .max(2000),
    start: oneId,
  })
  .strict()
  .refine((d) => d.start <= d.n && validEnds(d.n, d.times, true));
function delay(d: z.infer<typeof networkSchema>, oracle = false): number {
  const e: Weighted[] = d.times.map(([u, v, w]) => [u - 1, v - 1, w]),
    dist = oracle
      ? bellman(d.n, e, d.start - 1)
      : shortest(d.n, e, d.start - 1),
    max = Math.max(...dist);
  return Number.isFinite(max) ? max : -1;
}
const probabilitySchema = z
  .object({
    n: z.number().int().min(1).max(100),
    edges: z
      .array(
        z.tuple([
          vertex,
          vertex,
          z.number().int().min(0).max(1_000_000),
          z.number().int().min(1).max(1_000_000),
        ]),
      )
      .max(1000),
    start: vertex,
    end: vertex,
  })
  .strict()
  .refine(
    (d) =>
      d.start < d.n &&
      d.end < d.n &&
      validEnds(d.n, d.edges) &&
      d.edges.every(([, , n, q]) => n <= q),
  );
function probability(d: z.infer<typeof probabilitySchema>): Json {
  const best = Array.from({ length: d.n }, () => rat(0n)),
    used = Array<boolean>(d.n).fill(false),
    a: [number, Rat][][] = Array.from({ length: d.n }, () => []);
  for (const [u, v, n, q] of d.edges) {
    const p = rat(BigInt(n), BigInt(q));
    a[u]!.push([v, p]);
    a[v]!.push([u, p]);
  }
  best[d.start] = rat(1n);
  for (let i = 0; i < d.n; i++) {
    let next = -1;
    for (let v = 0; v < d.n; v++)
      if (!used[v] && (next === -1 || compare(best[v]!, best[next]!) > 0n))
        next = v;
    used[next] = true;
    for (const [v, p] of a[next]!)
      if (!used[v]) {
        const candidate = mul(best[next]!, p);
        if (compare(candidate, best[v]!) > 0n) best[v] = candidate;
      }
  }
  return jsonRat(best[d.end]!);
}
function probabilityOracle(d: z.infer<typeof probabilitySchema>): Json {
  let best = Array.from({ length: d.n }, () => rat(0n));
  best[d.start] = rat(1n);
  for (let i = 0; i < d.n - 1; i++) {
    const next = [...best];
    for (const [u, v, n, q] of d.edges) {
      const p = rat(BigInt(n), BigInt(q));
      const a = mul(best[u]!, p),
        b = mul(best[v]!, p);
      if (compare(a, next[v]!) > 0n) next[v] = a;
      if (compare(b, next[u]!) > 0n) next[u] = b;
    }
    best = next;
  }
  return jsonRat(best[d.end]!);
}
const swimSchema = z
  .object({
    grid: z
      .array(z.array(z.number().int().min(0).max(624)).min(1).max(25))
      .min(1)
      .max(25),
  })
  .strict()
  .refine(
    (d) =>
      d.grid.every((row) => row.length === d.grid.length) &&
      new Set(d.grid.flat()).size === d.grid.length ** 2 &&
      d.grid.flat().every((v) => v < d.grid.length ** 2),
  );
function swim(g: number[][]): number {
  const n = g.length,
    d = Array<number>(n * n).fill(Infinity),
    heap = new Heap();
  d[0] = g[0]![0]!;
  heap.push([d[0]!, 0]);
  while (heap.a.length) {
    const [cost, u] = heap.pop()!;
    if (cost !== d[u]) continue;
    if (u === n * n - 1) return cost;
    for (const [r, c] of neighbors(g, Math.floor(u / n), u % n)) {
      const v = r * n + c,
        x = Math.max(cost, g[r]![c]!);
      if (x < d[v]!) {
        d[v] = x;
        heap.push([x, v]);
      }
    }
  }
  throw Error("grid");
}
function swimOracle(g: number[][]): number {
  const n = g.length;
  function can(t: number): boolean {
    if (g[0]![0]! > t) return false;
    const seen = new Set([0]),
      q = [0];
    for (let i = 0; i < q.length; i++)
      for (const [r, c] of neighbors(g, Math.floor(q[i]! / n), q[i]! % n)) {
        const v = r * n + c;
        if (g[r]![c]! <= t && !seen.has(v)) {
          seen.add(v);
          q.push(v);
        }
      }
    return seen.has(n * n - 1);
  }
  let low = 0,
    high = n * n - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (can(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}
const alienSchema = z
  .object({
    words: z
      .array(
        z
          .string()
          .max(20)
          .regex(/^[a-z]*$/),
      )
      .max(200),
  })
  .strict();
function alienGraph(words: string[]): {
  a: Map<string, Set<string>>;
  invalid: boolean;
} {
  const a = new Map<string, Set<string>>();
  for (const w of words) for (const c of w) if (!a.has(c)) a.set(c, new Set());
  for (let i = 1; i < words.length; i++) {
    const x = words[i - 1]!,
      y = words[i]!;
    let j = 0;
    while (j < Math.min(x.length, y.length) && x[j] === y[j]) j++;
    if (j === y.length && x.length > y.length) return { a, invalid: true };
    if (j < Math.min(x.length, y.length)) a.get(x[j]!)!.add(y[j]!);
  }
  return { a, invalid: false };
}
function alien(words: string[]): string {
  const { a, invalid } = alienGraph(words);
  if (invalid) return "";
  const degree = new Map([...a.keys()].map((c) => [c, 0]));
  for (const vs of a.values())
    for (const c of vs) degree.set(c, degree.get(c)! + 1);
  const q = [...degree]
    .filter(([, d]) => d === 0)
    .map(([c]) => c)
    .sort();
  let out = "";
  while (q.length) {
    const c = q.shift()!;
    out += c;
    for (const v of a.get(c)!) {
      degree.set(v, degree.get(v)! - 1);
      if (degree.get(v) === 0) {
        q.push(v);
        q.sort();
      }
    }
  }
  return out.length === a.size ? out : "";
}
function alienOracle(words: string[]): string {
  const a = new Map<string, Set<string>>();
  for (const word of words)
    for (const char of word) if (!a.has(char)) a.set(char, new Set());
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) {
      const left = words[i]!,
        right = words[j]!;
      let k = 0;
      while (k < Math.min(left.length, right.length) && left[k] === right[k])
        k++;
      if (k === right.length && left.length > right.length) return "";
      if (k < Math.min(left.length, right.length))
        a.get(left[k]!)!.add(right[k]!);
    }
  const state = new Map<string, number>(),
    post: string[] = [];
  function visit(c: string): boolean {
    if (state.get(c) === 1) return false;
    if (state.get(c) === 2) return true;
    state.set(c, 1);
    for (const v of a.get(c)!) if (!visit(v)) return false;
    state.set(c, 2);
    post.push(c);
    return true;
  }
  for (const c of [...a.keys()].reverse()) if (!visit(c)) return "";
  return post.reverse().join("");
}
const flightSchema = z
  .object({
    n: z.number().int().min(1).max(100),
    flights: z.array(z.tuple([vertex, vertex, positiveWeight])).max(1000),
    src: vertex,
    dst: vertex,
    k: z.number().int().min(0).max(99),
  })
  .strict()
  .refine(
    (d) =>
      validEnds(d.n, d.flights) &&
      d.flights.every(([u, v]) => u !== v) &&
      d.src < d.n &&
      d.dst < d.n &&
      d.k < d.n,
  );
function flights(d: z.infer<typeof flightSchema>): number {
  const best = bellman(d.n, d.flights, d.src, d.k + 1)[d.dst]!;
  return Number.isFinite(best) ? best : -1;
}
function flightOracle(d: z.infer<typeof flightSchema>): number {
  const a: [number, number][][] = Array.from({ length: d.n }, () => []);
  for (const [u, v, w] of d.flights) a[u]!.push([v, w]);
  const width = d.k + 2,
    dist = Array<number>(d.n * width).fill(Infinity),
    heap = new Heap();
  dist[d.src * width] = 0;
  heap.push([0, d.src * width]);
  while (heap.a.length) {
    const [cost, state] = heap.pop()!;
    if (cost !== dist[state]) continue;
    const u = Math.floor(state / width),
      steps = state % width;
    if (u === d.dst) return cost;
    if (steps === d.k + 1) continue;
    for (const [v, w] of a[u]!) {
      const next = v * width + steps + 1;
      if (cost + w < dist[next]!) {
        dist[next] = cost + w;
        heap.push([cost + w, next]);
      }
    }
  }
  return -1;
}
const goodSchema = z
  .object({
    values: z.array(integer).min(1).max(500),
    edges: z.array(edge).max(499),
  })
  .strict()
  .refine((d) => isTree(d.values.length, d.edges));
function goodPaths(d: z.infer<typeof goodSchema>): number {
  const a = adjacency(d.values.length, d.edges),
    u = new Union(d.values.length),
    groups = new Map<number, number[]>();
  d.values.forEach((v, i) => {
    if (!groups.has(v)) groups.set(v, []);
    groups.get(v)!.push(i);
  });
  let count = d.values.length;
  for (const v of [...groups.keys()].sort((a, b) => a - b)) {
    for (const i of groups.get(v)!)
      for (const j of a[i]!) if (d.values[j]! <= v) u.join(i, j);
    const counts = new Map<number, number>();
    for (const i of groups.get(v)!) {
      const root = u.find(i);
      counts.set(root, (counts.get(root) ?? 0) + 1);
    }
    for (const c of counts.values()) count += (c * (c - 1)) / 2;
  }
  return count;
}
function goodOracle(d: z.infer<typeof goodSchema>): number {
  const a = adjacency(d.values.length, d.edges);
  let result = 0;
  for (let start = 0; start < d.values.length; start++) {
    const q: [number, number, number][] = [[start, -1, d.values[start]!]];
    for (let i = 0; i < q.length; i++) {
      const [v, parent, max] = q[i]!;
      if (
        v >= start &&
        d.values[v] === d.values[start] &&
        max <= d.values[start]!
      )
        result++;
      for (const next of a[v]!)
        if (next !== parent) q.push([next, v, Math.max(max, d.values[next]!)]);
    }
  }
  return result;
}
const removableSchema = z
  .object({
    n: z.number().int().min(1).max(500),
    edges: z
      .array(z.tuple([z.number().int().min(1).max(3), oneId, oneId]))
      .max(2000),
  })
  .strict()
  .refine((d) =>
    validEnds(
      d.n,
      d.edges.map(([, u, v]) => [u, v]),
      true,
    ),
  );
function removable(d: z.infer<typeof removableSchema>): number {
  const alice = new Union(d.n),
    bob = new Union(d.n);
  let used = 0;
  for (const [type, a, b] of d.edges)
    if (type === 3) {
      const x = alice.join(a - 1, b - 1),
        y = bob.join(a - 1, b - 1);
      if (x || y) used++;
    }
  for (const [type, a, b] of d.edges)
    if (
      type === 1
        ? alice.join(a - 1, b - 1)
        : type === 2
          ? bob.join(a - 1, b - 1)
          : false
    )
      used++;
  if (
    Array.from({ length: d.n }, (_, i) => i).some(
      (i) => alice.find(i) !== alice.find(0) || bob.find(i) !== bob.find(0),
    )
  )
    return -1;
  return d.edges.length - used;
}
function removableOracle(d: z.infer<typeof removableSchema>): number {
  const count = (types: number[]) => {
    const a = adjacency(
        d.n,
        d.edges
          .filter(([t]) => types.includes(t))
          .map(([, u, v]) => [u - 1, v - 1]),
      ),
      seen = new Set<number>();
    let count = 0;
    for (let i = 0; i < d.n; i++)
      if (!seen.has(i)) {
        count++;
        for (const v of reachable(a, i)) seen.add(v);
      }
    return count;
  };
  if (count([1, 3]) !== 1 || count([2, 3]) !== 1) return -1;
  const sharedRank = d.n - count([3]);
  return d.edges.length - (2 * (d.n - 1) - sharedRank);
}
const mstSchema = z
  .object({
    n: z.number().int().min(2).max(100),
    edges: z
      .array(z.tuple([vertex, vertex, positiveWeight]))
      .min(1)
      .max(300),
  })
  .strict()
  .refine(
    (d) =>
      validEnds(d.n, d.edges) &&
      d.edges.every(([u, v]) => u !== v) &&
      reachable(adjacency(d.n, d.edges), 0).size === d.n,
  );
function mstClasses(d: z.infer<typeof mstSchema>): Json {
  const ordered = d.edges
    .map(([a, b, w], i) => ({ a, b, w, i }))
    .sort((a, b) => a.w - b.w || a.i - b.i);
  function cost(skip = -1, force = -1): number {
    const u = new Union(d.n);
    let sum = 0,
      count = 0;
    if (force !== -1) {
      const [a, b, w] = d.edges[force]!;
      u.join(a, b);
      sum = w;
      count++;
    }
    for (const e of ordered)
      if (e.i !== skip && e.i !== force && u.join(e.a, e.b)) {
        sum += e.w;
        count++;
      }
    return count === d.n - 1 ? sum : Infinity;
  }
  const baseline = cost(),
    critical: number[] = [],
    pseudoCritical: number[] = [];
  for (let i = 0; i < d.edges.length; i++)
    if (cost(i) > baseline) critical.push(i);
    else if (cost(-1, i) === baseline) pseudoCritical.push(i);
  return { critical, pseudoCritical };
}
function mstOracle(d: z.infer<typeof mstSchema>): Json {
  const u = new Union(d.n),
    ordered = d.edges
      .map(([a, b, w], i) => ({ a, b, w, i }))
      .sort((a, b) => a.w - b.w),
    critical: number[] = [],
    pseudoCritical: number[] = [];
  for (let begin = 0; begin < ordered.length;) {
    let end = begin;
    while (end < ordered.length && ordered[end]!.w === ordered[begin]!.w) end++;
    const candidates = ordered
        .slice(begin, end)
        .filter((e) => u.find(e.a) !== u.find(e.b)),
      a = new Map<number, [number, number][]>();
    for (const e of candidates) {
      const x = u.find(e.a),
        y = u.find(e.b);
      if (!a.has(x)) a.set(x, []);
      if (!a.has(y)) a.set(y, []);
      a.get(x)!.push([y, e.i]);
      a.get(y)!.push([x, e.i]);
    }
    const disc = new Map<number, number>(),
      low = new Map<number, number>(),
      bridges = new Set<number>();
    let time = 0;
    function visit(v: number, parentEdge: number) {
      disc.set(v, ++time);
      low.set(v, time);
      for (const [next, id] of a.get(v)!) {
        if (id === parentEdge) continue;
        if (!disc.has(next)) {
          visit(next, id);
          low.set(v, Math.min(low.get(v)!, low.get(next)!));
          if (low.get(next)! > disc.get(v)!) bridges.add(id);
        } else low.set(v, Math.min(low.get(v)!, disc.get(next)!));
      }
    }
    for (const v of a.keys()) if (!disc.has(v)) visit(v, -1);
    for (const e of candidates)
      (bridges.has(e.i) ? critical : pseudoCritical).push(e.i);
    for (const e of ordered.slice(begin, end)) u.join(e.a, e.b);
    begin = end;
  }
  return {
    critical: critical.sort((a, b) => a - b),
    pseudoCritical: pseudoCritical.sort((a, b) => a - b),
  };
}
function randomConnected(r: AuthorRandom) {
  const t = randomTree(r, 8),
    edges: Weighted[] = t.edges.map(([u, v]) => [u, v, r.int(1, 5)]);
  for (let i = 0; i < r.int(0, 10); i++) {
    const a = r.int(0, t.n - 1),
      b = r.int(0, t.n - 1);
    if (a !== b) edges.push([a, b, r.int(1, 5)]);
  }
  return { n: t.n, edges };
}
const chainEdges = (n: number): Edge[] =>
  Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
const codedWord = (i: number) =>
  "aa" + String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26));
export const graphsBKits = [
  k(
    "find-closest-node-to-given-two-nodes",
    functional,
    closest,
    closestOracle,
    (d) => {
      const a = new Set<number>();
      let v = d.node1;
      while (v !== -1 && !a.has(v)) {
        a.add(v);
        v = d.edges[v]!;
      }
      const b = new Set<number>();
      v = d.node2;
      while (v !== -1 && !b.has(v)) {
        b.add(v);
        v = d.edges[v]!;
      }
      return [...a].filter((x) => b.has(x)).sort((x, y) => x - y)[0] ?? -1;
    },
    (r) => {
      const n = r.int(1, 20);
      return {
        edges: Array.from({ length: n }, () => r.int(-1, n - 1)),
        node1: r.int(0, n - 1),
        node2: r.int(0, n - 1),
      };
    },
    {
      edges: Array.from({ length: 1000 }, (_, i) => (i === 999 ? -1 : i + 1)),
      node1: 0,
      node2: 499,
    },
  ),
  k(
    "as-far-from-land-as-possible",
    z.object({ grid: square }).strict(),
    (d) => farLand(d.grid),
    (d) => farOracle(d.grid),
    (d) => (farLand(d.grid) === -1 ? -1 : 1),
    (r) => ({ grid: randomGrid(r, true) }),
    {
      grid: Array.from({ length: 50 }, (_, r) =>
        Array.from({ length: 50 }, (_, c) => (r === 0 && c === 0 ? 1 : 0)),
      ),
    },
  ),
  k(
    "shortest-path-with-alternating-colors",
    alternatingSchema,
    alternating,
    alternateOracle,
    (d) => {
      const a = adjacency(d.n, [...d.redEdges, ...d.blueEdges], true),
        dist = Array<number>(d.n).fill(-1),
        q = [0];
      dist[0] = 0;
      for (let i = 0; i < q.length; i++)
        for (const v of a[q[i]!]!)
          if (dist[v] === -1) {
            dist[v] = dist[q[i]!]! + 1;
            q.push(v);
          }
      return dist;
    },
    (r) => {
      const n = r.int(1, 16);
      return { n, redEdges: randomEdges(r, n), blueEdges: randomEdges(r, n) };
    },
    {
      n: 500,
      redEdges: chainEdges(500).filter((_, i) => i % 2 === 0),
      blueEdges: chainEdges(500).filter((_, i) => i % 2 === 1),
    },
  ),
  k(
    "minimum-fuel-cost-to-report-to-the-capital",
    fuelSchema,
    fuel,
    fuelOracle,
    (d) => d.n - 1,
    (r) => {
      const t = randomTree(r);
      return { n: t.n, roads: t.edges, seats: r.int(1, 8) };
    },
    { n: 1000, roads: chainEdges(1000), seats: 2 },
  ),
  k(
    "minimum-score-of-a-path-between-two-cities",
    scoreSchema,
    score,
    scoreOracle,
    (d) =>
      Math.min(
        ...d.roads.filter(([u, v]) => u === 1 || v === 1).map(([, , w]) => w),
      ),
    (r) => {
      const t = randomConnected(r);
      if (t.n === 1) return { n: 2, roads: [[1, 2, 4]] as Weighted[] };
      return {
        n: t.n,
        roads: t.edges.map(([u, v, w]) => [u + 1, v + 1, w] as Weighted),
      };
    },
    {
      n: 1000,
      roads: chainEdges(1000).map(
        ([u, v], i) => [u + 1, v + 1, 1_000_000 - i] as Weighted,
      ),
    },
  ),
  k(
    "number-of-closed-islands",
    z.object({ grid }).strict(),
    (d) => componentBoundary(d.grid, 0).filter((c) => !c.boundary).length,
    (d) => interiorUnion(d.grid, 0, false),
    (d) => componentBoundary(d.grid, 0).length,
    (r) => ({ grid: randomGrid(r) }),
    {
      grid: Array.from({ length: 50 }, (_, r) =>
        Array.from({ length: 50 }, (_, c) => (r + c) % 2),
      ),
    },
  ),
  k(
    "number-of-enclaves",
    z.object({ grid }).strict(),
    (d) =>
      componentBoundary(d.grid, 1)
        .filter((c) => !c.boundary)
        .reduce((s, c) => s + c.cells.length, 0),
    (d) => interiorUnion(d.grid, 1, true),
    (d) => componentBoundary(d.grid, 1).filter((c) => !c.boundary).length,
    (r) => ({ grid: randomGrid(r) }),
    {
      grid: Array.from({ length: 50 }, (_, r) =>
        Array.from({ length: 50 }, (_, c) =>
          r === 0 || c === 0 || r === 49 || c === 49 ? 0 : 1,
        ),
      ),
    },
  ),
  k(
    "minimum-number-of-vertices-to-reach-all-nodes",
    directedSchema,
    sources,
    sourcesOracle,
    (d) => (d.n ? [0] : []),
    (r) => {
      const n = r.int(0, 20),
        edges: Edge[] = [];
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++)
          if (r.int(0, 5) === 0) edges.push([i, j]);
      return { n, edges };
    },
    { n: 1000, edges: chainEdges(1000) },
  ),
  k(
    "is-graph-bipartite",
    bipartiteSchema,
    bipartite,
    bipartiteOracle,
    (d) => bipartite(d, true),
    (r) => {
      const n = r.int(0, 18);
      return { n, edges: n ? randomEdges(r, n) : [] };
    },
    { n: 1000, edges: [...chainEdges(1000), [999, 0]] as Edge[] },
  ),
  k(
    "evaluate-division",
    divisionSchema,
    divideReference,
    divideOracle,
    (d) =>
      d.queries.map(([a, b]) => {
        const eq = d.equations.find((e) => e.a === a && e.b === b);
        return eq
          ? jsonRat(
              rat(BigInt(eq.ratio.numerator), BigInt(eq.ratio.denominator)),
            )
          : null;
      }),
    (r) => {
      const n = r.int(1, 6),
        pot = Array.from({ length: n }, () => r.int(1, 9)),
        equations = Array.from({ length: n - 1 }, (_, i) => ({
          a: `v${i}`,
          b: `v${i + 1}`,
          ratio: { numerator: pot[i]!, denominator: pot[i + 1]! },
        }));
      if (n > 1 && r.int(0, 1))
        equations.push({
          a: "v0",
          b: `v${n - 1}`,
          ratio: { numerator: pot[0]!, denominator: pot[n - 1]! },
        });
      return {
        equations,
        queries: Array.from(
          { length: r.int(0, 6) },
          () => [`v${r.int(0, n)}`, `v${r.int(0, n)}`] as [string, string],
        ),
      };
    },
    {
      equations: Array.from({ length: 29 }, (_, i) => ({
        a: `v${i}`,
        b: `v${i + 1}`,
        ratio: { numerator: 999, denominator: 1000 },
      })),
      queries: Array.from({ length: 100 }, (_, i) =>
        i % 2
          ? (["v29", "v0"] as [string, string])
          : (["v0", "v29"] as [string, string]),
      ),
    },
  ),
  k(
    "detonate-the-maximum-bombs",
    bombSchema,
    (d) => detonate(d.bombs),
    (d) => bombOracle(d.bombs),
    (d) => {
      const u = new Union(d.bombs.length),
        a = bombEdges(d.bombs);
      for (let i = 0; i < a.length; i++)
        for (let j = 0; j < a.length; j++) if (a[i]![j]) u.join(i, j);
      return d.bombs.length
        ? Math.max(...d.bombs.map((_, i) => u.size[u.find(i)]!))
        : 0;
    },
    (r) => ({
      bombs: Array.from(
        { length: r.int(0, 12) },
        () =>
          [r.int(-8, 8), r.int(-8, 8), r.int(0, 9)] as [number, number, number],
      ),
    }),
    {
      bombs: Array.from(
        { length: 100 },
        (_, i) => [i * 1000 - 50000, 0, 1_000_000] as [number, number, number],
      ),
    },
  ),
  k(
    "largest-color-value-in-a-directed-graph",
    colorSchema,
    largestColor,
    colorOracle,
    (d) =>
      Math.max(
        ...[...new Set(d.colors)].map(
          (c) => [...d.colors].filter((x) => x === c).length,
        ),
      ),
    (r) => {
      const n = r.int(1, 15);
      return { colors: r.word(n), edges: randomEdges(r, n, 22) };
    },
    { colors: "a".repeat(200), edges: chainEdges(200) },
  ),
  k(
    "minimum-number-of-days-to-eat-n-oranges",
    orangeSchema,
    (d) => oranges(d.n),
    (d) => orangeOracle(d.n),
    (d) => Math.ceil(Math.log2(d.n + 1)),
    (r) => ({ n: r.int(0, 10000) }),
    { n: 1_000_000_000_000 },
  ),
  k(
    "word-ladder",
    ladderSchema,
    ladder,
    ladderOracle,
    (d) => Math.max(0, ladder(d) - 1),
    (r) => {
      const n = r.int(1, 3),
        words = [
          ...new Set(Array.from({ length: r.int(0, 20) }, () => r.word(n))),
        ];
      return { begin: r.word(n), end: r.word(n), words };
    },
    {
      begin: "aaaa",
      end: codedWord(199),
      words: Array.from({ length: 200 }, (_, i) => codedWord(i)),
    },
  ),
  k(
    "path-with-minimum-effort",
    z.object({ heights }).strict(),
    (d) => effort(d.heights),
    (d) => effortOracle(d.heights),
    (d) => Math.abs(d.heights[0]![0]! - d.heights.at(-1)!.at(-1)!),
    (r) => {
      const h = r.int(1, 6),
        w = r.int(1, 6);
      return {
        heights: Array.from({ length: h }, () =>
          Array.from({ length: w }, () => r.int(0, 20)),
        ),
      };
    },
    {
      heights: Array.from({ length: 30 }, (_, r) =>
        Array.from({ length: 30 }, (_, c) => ((r + c) % 2 ? 1_000_000 : 0)),
      ),
    },
  ),
  k(
    "reconstruct-itinerary",
    itinerarySchema,
    (d) => itinerary(d.tickets),
    (d) => itineraryOracle(d.tickets),
    (d) => {
      const tickets = [...d.tickets],
        out = ["JFK"];
      while (tickets.length) {
        const choices = tickets
          .map(([a, b], i) => ({ a, b, i }))
          .filter((e) => e.a === out.at(-1))
          .sort((a, b) => (a.b < b.b ? -1 : a.b > b.b ? 1 : 0));
        if (!choices.length) break;
        const c = choices[0]!;
        out.push(c.b);
        tickets.splice(c.i, 1);
      }
      return out;
    },
    (r) => {
      let current = "JFK";
      const tickets: [string, string][] = [];
      for (let i = 0; i < r.int(0, 14); i++) {
        const next = ["JFK", "AAA", "BBB", "CCC"][r.int(0, 3)]!;
        tickets.push([current, next]);
        current = next;
      }
      for (let i = tickets.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [tickets[i], tickets[j]] = [tickets[j]!, tickets[i]!];
      }
      return { tickets };
    },
    {
      tickets: Array.from({ length: 200 }, (_, i) =>
        i % 2
          ? (["AAA", "JFK"] as [string, string])
          : (["JFK", "AAA"] as [string, string]),
      ),
    },
  ),
  k(
    "min-cost-to-connect-all-points",
    pointsSchema,
    (d) => pointCost(d.points),
    (d) => pointOracle(d.points),
    (d) =>
      d.points
        .slice(1)
        .reduce((sum, p, i) => sum + manhattan(p, d.points[i]!), 0),
    (r) => ({
      points: Array.from(
        { length: r.int(0, 14) },
        () => [r.int(-10, 10), r.int(-10, 10)] as Edge,
      ),
    }),
    {
      points: Array.from(
        { length: 150 },
        (_, i) => [i % 2 ? 1_000_000 : -1_000_000, i * 10000 - 750000] as Edge,
      ),
    },
  ),
  k(
    "network-delay-time",
    networkSchema,
    (d) => delay(d),
    (d) => delay(d, true),
    (d) => {
      const a = adjacency(
          d.n,
          d.times.map(([u, v]) => [u - 1, v - 1]),
          true,
        ),
        dist = Array<number>(d.n).fill(-1),
        q = [d.start - 1];
      dist[d.start - 1] = 0;
      for (let i = 0; i < q.length; i++)
        for (const v of a[q[i]!]!)
          if (dist[v] === -1) {
            dist[v] = dist[q[i]!]! + 1;
            q.push(v);
          }
      return dist.includes(-1) ? -1 : Math.max(...dist);
    },
    (r) => {
      const n = r.int(1, 15);
      return {
        n,
        start: r.int(1, n),
        times: randomEdges(r, n).map(
          ([u, v]) => [u + 1, v + 1, r.int(0, 12)] as Weighted,
        ),
      };
    },
    {
      n: 300,
      start: 1,
      times: chainEdges(300).map(
        ([u, v]) => [u + 1, v + 1, 1_000_000] as Weighted,
      ),
    },
  ),
  k(
    "path-with-maximum-probability",
    probabilitySchema,
    probability,
    probabilityOracle,
    (d) => {
      let best = rat(d.start === d.end ? 1n : 0n);
      for (const [u, v, n, q] of d.edges)
        if ((u === d.start && v === d.end) || (v === d.start && u === d.end)) {
          const p = rat(BigInt(n), BigInt(q));
          if (compare(p, best) > 0n) best = p;
        }
      return jsonRat(best);
    },
    (r) => {
      const n = r.int(1, 10);
      return {
        n,
        start: r.int(0, n - 1),
        end: r.int(0, n - 1),
        edges: randomEdges(r, n, 24).map(([u, v]) => {
          const q = r.int(1, 9);
          return [u, v, r.int(0, q), q] as [number, number, number, number];
        }),
      };
    },
    {
      n: 100,
      start: 0,
      end: 99,
      edges: chainEdges(100).map(
        ([u, v]) => [u, v, 999999, 1000000] as [number, number, number, number],
      ),
    },
  ),
  k(
    "swim-in-rising-water",
    swimSchema,
    (d) => swim(d.grid),
    (d) => swimOracle(d.grid),
    (d) => Math.max(d.grid[0]![0]!, d.grid.at(-1)!.at(-1)!),
    (r) => {
      const n = r.int(1, 5),
        a = Array.from({ length: n * n }, (_, i) => i);
      for (let i = a.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return {
        grid: Array.from({ length: n }, (_, i) => a.slice(i * n, (i + 1) * n)),
      };
    },
    {
      grid: Array.from({ length: 25 }, (_, r) =>
        Array.from({ length: 25 }, (_, c) => r * 25 + c),
      ),
    },
  ),
  k(
    "alien-dictionary",
    alienSchema,
    (d) => alien(d.words),
    (d) => alienOracle(d.words),
    (d) => [...new Set(d.words.join(""))].sort().join(""),
    (r) => ({
      words:
        r.int(0, 4) === 0
          ? ["ab", "a"]
          : r.int(0, 4) === 0
            ? ["a", "b", "a"]
            : Array.from({ length: r.int(0, 14) }, () =>
                r.word(r.int(0, 5)),
              ).sort(),
    }),
    {
      words: Array.from(
        { length: 200 },
        (_, i) => "a".repeat(18) + codedWord(i).slice(2),
      ),
    },
  ),
  k(
    "cheapest-flights-within-k-stops",
    flightSchema,
    flights,
    flightOracle,
    (d) => {
      const v = shortest(d.n, d.flights, d.src)[d.dst]!;
      return Number.isFinite(v) ? v : -1;
    },
    (r) => {
      const n = r.int(1, 10);
      return {
        n,
        src: r.int(0, n - 1),
        dst: r.int(0, n - 1),
        k: r.int(0, n - 1),
        flights: randomEdges(r, n, 24)
          .filter(([u, v]) => u !== v)
          .map(([u, v]) => [u, v, r.int(1, 20)] as Weighted),
      };
    },
    {
      n: 100,
      src: 0,
      dst: 99,
      k: 98,
      flights: chainEdges(100).map(([u, v]) => [u, v, 1_000_000] as Weighted),
    },
  ),
  k(
    "number-of-good-paths",
    goodSchema,
    goodPaths,
    goodOracle,
    (d) => {
      const counts = new Map<number, number>();
      for (const v of d.values) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts.values()].reduce((s, c) => s + (c * (c + 1)) / 2, 0);
    },
    (r) => {
      const t = randomTree(r, 18);
      return {
        values: Array.from({ length: t.n }, () => r.int(-2, 3)),
        edges: t.edges,
      };
    },
    { values: Array(500).fill(1), edges: chainEdges(500) },
  ),
  k(
    "remove-max-number-of-edges-to-keep-graph-fully-traversable",
    removableSchema,
    removable,
    removableOracle,
    (d) => {
      const u = new Union(d.n);
      let used = 0;
      for (const [, a, b] of d.edges) if (u.join(a - 1, b - 1)) used++;
      return Array.from({ length: d.n }, (_, i) => i).every(
        (i) => u.find(i) === u.find(0),
      )
        ? d.edges.length - used
        : -1;
    },
    (r) => {
      const n = r.int(1, 12);
      return {
        n,
        edges: randomEdges(r, n, 30).map(
          ([u, v]) => [r.int(1, 3), u + 1, v + 1] as [number, number, number],
        ),
      };
    },
    {
      n: 500,
      edges: [
        ...chainEdges(500).map(
          ([u, v]) => [3, u + 1, v + 1] as [number, number, number],
        ),
        ...Array.from(
          { length: 1501 },
          (_, i) =>
            [(i % 3) + 1, (i % 500) + 1, ((i + 1) % 500) + 1] as [
              number,
              number,
              number,
            ],
        ),
      ],
    },
  ),
  k(
    "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree",
    mstSchema,
    mstClasses,
    mstOracle,
    (d) => ({ critical: d.edges.map((_, i) => i), pseudoCritical: [] }),
    (r) => {
      let d = randomConnected(r);
      if (d.n === 1) d = { n: 2, edges: [[0, 1, 1]] };
      return d;
    },
    {
      n: 100,
      edges: [
        ...chainEdges(100).flatMap(
          ([u, v]) =>
            [
              [u, v, 1],
              [u, v, 1],
            ] as Weighted[],
        ),
        ...Array.from(
          { length: 102 },
          (_, i) => [i % 100, (i + 2) % 100, 2] as Weighted,
        ),
      ],
    },
  ),
];
