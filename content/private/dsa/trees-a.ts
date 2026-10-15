import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
type Node = {
  id: number;
  value: number;
  left: number | null;
  right: number | null;
};
type Tree = { root: number | null; nodes: Node[] };
const id = z.number().int().min(0).max(999),
  value = z.number().int().min(-1_000_000).max(1_000_000);
const node = z
  .object({ id, value, left: id.nullable(), right: id.nullable() })
  .strict();
function validTree(t: Tree) {
  if (t.root === null) return t.nodes.length === 0;
  const map = new Map(t.nodes.map((n) => [n.id, n]));
  if (map.size !== t.nodes.length || !map.has(t.root)) return false;
  const parents = new Map<number, number>();
  for (const n of t.nodes)
    for (const child of [n.left, n.right])
      if (child !== null) {
        if (!map.has(child)) return false;
        parents.set(child, (parents.get(child) ?? 0) + 1);
      }
  if (
    parents.has(t.root) ||
    t.nodes.some((n) => n.id !== t.root && parents.get(n.id) !== 1)
  )
    return false;
  const stack = [t.root],
    seen = new Set<number>();
  while (stack.length) {
    const at = stack.pop()!;
    if (seen.has(at)) return false;
    seen.add(at);
    const n = map.get(at)!;
    if (n.left !== null) stack.push(n.left);
    if (n.right !== null) stack.push(n.right);
  }
  return seen.size === t.nodes.length;
}
const tree = z
  .object({ root: id.nullable(), nodes: z.array(node).max(1000) })
  .strict()
  .refine(validTree);
function isBst(t: Tree) {
  if (!validTree(t)) return false;
  if (t.root === null) return true;
  const map = new Map(t.nodes.map((n) => [n.id, n])),
    stack: [number, number, number][] = [[t.root, -Infinity, Infinity]];
  while (stack.length) {
    const [at, low, high] = stack.pop()!,
      n = map.get(at)!;
    if (n.value <= low || n.value >= high) return false;
    if (n.left !== null) stack.push([n.left, low, n.value]);
    if (n.right !== null) stack.push([n.right, n.value, high]);
  }
  return true;
}
const bst = tree.refine(isBst);
const empty = (): Tree => ({ root: null, nodes: [] });
const mapTree = (t: Tree) => new Map(t.nodes.map((n) => [n.id, n]));
function chain(n: number, side: "left" | "right", zero = false): Tree {
  return {
    root: n ? 0 : null,
    nodes: Array.from({ length: n }, (_, i) => ({
      id: i,
      value: zero ? 0 : -1_000_000 + i,
      left: side === "left" && i + 1 < n ? i + 1 : null,
      right: side === "right" && i + 1 < n ? i + 1 : null,
    })),
  };
}
function shuffle<T>(a: T[], r: AuthorRandom) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
function randomTree(r: AuthorRandom, min = 0, max = 10): Tree {
  const length = r.int(min, max);
  if (!length) return empty();
  const ids = shuffle(
      Array.from({ length }, (_, i) => i),
      r,
    ),
    nodes: Node[] = [
      { id: ids[0]!, value: r.int(-8, 8), left: null, right: null },
    ];
  const slots: { node: Node; side: "left" | "right" }[] = [
    { node: nodes[0]!, side: "left" },
    { node: nodes[0]!, side: "right" },
  ];
  for (let i = 1; i < length; i++) {
    const slot = slots.splice(r.int(0, slots.length - 1), 1)[0]!,
      child: Node = {
        id: ids[i]!,
        value: r.int(-8, 8),
        left: null,
        right: null,
      };
    slot.node[slot.side] = child.id;
    nodes.push(child);
    slots.push({ node: child, side: "left" }, { node: child, side: "right" });
  }
  return { root: ids[0]!, nodes: shuffle(nodes, r) };
}
function walk(t: Tree, order: "in" | "pre" | "post") {
  const out: number[] = [],
    map = mapTree(t);
  if (t.root === null) return out;
  const stack: [number, boolean][] = [[t.root, false]];
  while (stack.length) {
    const [at, emit] = stack.pop()!,
      n = map.get(at)!;
    if (emit) {
      out.push(n.value);
      continue;
    }
    if (order === "pre") {
      if (n.right !== null) stack.push([n.right, false]);
      if (n.left !== null) stack.push([n.left, false]);
      stack.push([at, true]);
    } else if (order === "in") {
      if (n.right !== null) stack.push([n.right, false]);
      stack.push([at, true]);
      if (n.left !== null) stack.push([n.left, false]);
    } else {
      stack.push([at, true]);
      if (n.right !== null) stack.push([n.right, false]);
      if (n.left !== null) stack.push([n.left, false]);
    }
  }
  return out;
}
function recursiveWalk(t: Tree, order: "in" | "pre" | "post") {
  const out: number[] = [],
    map = mapTree(t);
  const visit = (at: number | null): void => {
    if (at === null) return;
    const n = map.get(at)!;
    if (order === "pre") out.push(n.value);
    visit(n.left);
    if (order === "in") out.push(n.value);
    visit(n.right);
    if (order === "post") out.push(n.value);
  };
  visit(t.root);
  return out;
}
function heights(t: Tree) {
  const map = mapTree(t),
    height = new Map<number, number>();
  if (t.root === null) return height;
  const stack: [number, boolean][] = [[t.root, false]];
  while (stack.length) {
    const [at, done] = stack.pop()!,
      n = map.get(at)!;
    if (done)
      height.set(
        at,
        1 +
          Math.max(
            n.left === null ? 0 : height.get(n.left)!,
            n.right === null ? 0 : height.get(n.right)!,
          ),
      );
    else {
      stack.push([at, true]);
      if (n.right !== null) stack.push([n.right, false]);
      if (n.left !== null) stack.push([n.left, false]);
    }
  }
  return height;
}
function recursiveHeight(map: Map<number, Node>, at: number | null): number {
  if (at === null) return 0;
  const n = map.get(at)!;
  return (
    1 + Math.max(recursiveHeight(map, n.left), recursiveHeight(map, n.right))
  );
}
function levels(t: Tree) {
  if (t.root === null) return [];
  const map = mapTree(t),
    queue = [t.root],
    out: number[][] = [];
  let at = 0;
  while (at < queue.length) {
    const end = queue.length,
      row: number[] = [];
    while (at < end) {
      const n = map.get(queue[at++]!)!;
      row.push(n.value);
      if (n.left !== null) queue.push(n.left);
      if (n.right !== null) queue.push(n.right);
    }
    out.push(row);
  }
  return out;
}
function depthLevels(t: Tree, zigzag = false) {
  const out: number[][] = [],
    map = mapTree(t);
  if (t.root === null) return out;
  const stack: [number, number][] = [[t.root, 0]];
  while (stack.length) {
    const [at, depth] = stack.pop()!,
      n = map.get(at)!;
    out[depth] ??= [];
    if (zigzag && depth % 2) out[depth]!.unshift(n.value);
    else out[depth]!.push(n.value);
    if (n.right !== null) stack.push([n.right, depth + 1]);
    if (n.left !== null) stack.push([n.left, depth + 1]);
  }
  return out;
}
function sameAt(a: Tree, ar: number | null, b: Tree, br: number | null) {
  const am = mapTree(a),
    bm = mapTree(b),
    stack: [number | null, number | null][] = [[ar, br]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    if (x === null || y === null) {
      if (x !== y) return false;
      continue;
    }
    const an = am.get(x)!,
      bn = bm.get(y)!;
    if (an.value !== bn.value) return false;
    stack.push([an.left, bn.left], [an.right, bn.right]);
  }
  return true;
}
function tokens(t: Tree) {
  const out: string[] = [],
    map = mapTree(t),
    stack: (number | null)[] = [t.root];
  while (stack.length) {
    const at = stack.pop()!;
    if (at === null) out.push("#");
    else {
      const n = map.get(at)!;
      out.push("v:" + n.value);
      stack.push(n.right, n.left);
    }
  }
  return out;
}
function balancedBuild(a: number[], lower = false): Tree {
  const nodes: Node[] = [];
  function build(low: number, high: number): number | null {
    if (low === high) return null;
    const middle = lower
        ? Math.floor((low + high - 1) / 2)
        : Math.floor((low + high) / 2),
      id = nodes.length;
    nodes.push({ id, value: a[middle]!, left: null, right: null });
    nodes[id]!.left = build(low, middle);
    nodes[id]!.right = build(middle + 1, high);
    return id;
  }
  const root = build(0, a.length);
  return { root, nodes };
}
function insert(t: Tree, value: number): Tree {
  const nodes = t.nodes.map((n) => ({ ...n })),
    map = new Map(nodes.map((n) => [n.id, n]));
  let id = 0;
  while (map.has(id)) id++;
  const fresh: Node = { id, value, left: null, right: null };
  nodes.push(fresh);
  if (t.root === null) return { root: id, nodes };
  let at = t.root;
  while (true) {
    const n = map.get(at)!,
      side = value < n.value ? "left" : "right";
    if (n[side] === null) {
      n[side] = id;
      break;
    }
    at = n[side]!;
  }
  return { root: t.root, nodes };
}
function randomBst(r: AuthorRandom, min = 0, max = 10) {
  const count = r.int(min, max),
    selected = new Set<number>();
  while (selected.size < count) selected.add(r.int(-100, 100));
  let t = empty();
  for (const v of selected) t = insert(t, v);
  t.nodes = shuffle(t.nodes, r);
  return t;
}
function merge(a: Tree, b: Tree): Tree {
  if (a.root === null && b.root === null) return empty();
  const am = mapTree(a),
    bm = mapTree(b),
    queue: [number | null, number | null][] = [[a.root, b.root]],
    nodes: Node[] = [];
  for (let at = 0; at < queue.length; at++) {
    const [x, y] = queue[at]!,
      an = x === null ? undefined : am.get(x),
      bn = y === null ? undefined : bm.get(y);
    const n: Node = {
      id: at,
      value: (an?.value ?? 0) + (bn?.value ?? 0),
      left: null,
      right: null,
    };
    for (const side of ["left", "right"] as const) {
      const childA = an?.[side] ?? null,
        childB = bn?.[side] ?? null;
      if (childA !== null || childB !== null) {
        n[side] = queue.length;
        queue.push([childA, childB]);
      }
    }
    nodes.push(n);
  }
  return { root: 0, nodes };
}
const twoTrees = z.object({ a: tree, b: tree }).strict();
const insertInput = z
  .object({ tree: bst.refine((t) => t.nodes.length < 1000), value })
  .strict()
  .refine((x) => x.tree.nodes.every((n) => n.value !== x.value));
const deleteInput = z.object({ tree: bst, key: value }).strict();
const appleInput = z
  .object({
    n: z.number().int().min(1).max(1000),
    edges: z.array(z.tuple([id, id])).max(999),
    hasApple: z.array(z.boolean()).min(1).max(1000),
  })
  .strict()
  .refine(({ n, edges, hasApple }) => {
    if (edges.length !== n - 1 || hasApple.length !== n) return false;
    const parents = Array.from({ length: n }, (_, i) => i);
    const find = (v: number): number => {
      while (parents[v] !== v) v = parents[v]!;
      return v;
    };
    for (const [a, b] of edges) {
      if (a >= n || b >= n || a === b) return false;
      const x = find(a),
        y = find(b);
      if (x === y) return false;
      parents[x] = y;
    }
    return true;
  });
function appleParents(n: number, edges: [number, number][]) {
  const graph = Array.from({ length: n }, () => [] as number[]);
  for (const [a, b] of edges) {
    graph[a]!.push(b);
    graph[b]!.push(a);
  }
  const parent = Array<number>(n).fill(-1),
    order = [0];
  parent[0] = 0;
  for (let at = 0; at < order.length; at++)
    for (const next of graph[order[at]!]!)
      if (parent[next] === -1) {
        parent[next] = order[at]!;
        order.push(next);
      }
  return { parent, order };
}
const gridInput = z
  .object({
    grid: z
      .array(z.array(z.number().int().min(0).max(1)).min(1).max(16))
      .min(1)
      .max(16),
  })
  .strict()
  .refine(
    ({ grid }) =>
      [1, 2, 4, 8, 16].includes(grid.length) &&
      grid.every((row) => row.length === grid.length),
  );
type QuadNode = { id: number; value: number | null; children: number[] | null };
function quad(grid: number[][]) {
  const side = grid.length,
    prefix = Array.from({ length: side + 1 }, () =>
      Array<number>(side + 1).fill(0),
    ),
    nodes: QuadNode[] = [];
  for (let r = 0; r < side; r++)
    for (let c = 0; c < side; c++)
      prefix[r + 1]![c + 1] =
        grid[r]![c]! + prefix[r]![c + 1]! + prefix[r + 1]![c]! - prefix[r]![c]!;
  function build(r: number, c: number, size: number): number {
    const sum =
        prefix[r + size]![c + size]! -
        prefix[r]![c + size]! -
        prefix[r + size]![c]! +
        prefix[r]![c]!,
      id = nodes.length;
    nodes.push({
      id,
      value: sum === 0 ? 0 : sum === size * size ? 1 : null,
      children: null,
    });
    if (sum !== 0 && sum !== size * size) {
      const half = size / 2;
      nodes[id]!.children = [
        build(r, c, half),
        build(r, c + half, half),
        build(r + half, c, half),
        build(r + half, c + half, half),
      ];
    }
    return id;
  }
  build(0, 0, side);
  return { root: 0, nodes };
}
const large = chain(1000, "left"),
  largeBst = chain(1000, "right");
export const treesAKits = [
  k(
    "binary-tree-inorder-traversal",
    tree,
    (t) => walk(t, "in"),
    (t) => recursiveWalk(t, "in"),
    (t) => walk(t, "pre"),
    (r) => randomTree(r),
    large,
  ),
  k(
    "binary-tree-preorder-traversal",
    tree,
    (t) => walk(t, "pre"),
    (t) => recursiveWalk(t, "pre"),
    (t) => walk(t, "in"),
    (r) => randomTree(r),
    large,
  ),
  k(
    "binary-tree-postorder-traversal",
    tree,
    (t) => walk(t, "post"),
    (t) => recursiveWalk(t, "post"),
    (t) => walk(t, "pre"),
    (r) => randomTree(r),
    large,
  ),
  k(
    "invert-binary-tree",
    tree,
    (t) => ({
      root: t.root,
      nodes: t.nodes
        .map((n) => ({ ...n, left: n.right, right: n.left }))
        .sort((a, b) => a.id - b.id),
    }),
    (t) => {
      const map = mapTree(t),
        nodes: Node[] = [];
      const visit = (at: number | null): void => {
        if (at === null) return;
        const n = map.get(at)!;
        visit(n.right);
        nodes.push({ id: n.id, value: n.value, left: n.right, right: n.left });
        visit(n.left);
      };
      visit(t.root);
      return { root: t.root, nodes: nodes.sort((a, b) => a.id - b.id) };
    },
    (t) => ({
      root: t.root,
      nodes: t.nodes.map((n) => ({ ...n })).sort((a, b) => a.id - b.id),
    }),
    (r) => randomTree(r),
    large,
  ),
  k(
    "maximum-depth-of-binary-tree",
    tree,
    (t) => {
      if (t.root === null) return 0;
      const map = mapTree(t),
        stack: [number, number][] = [[t.root, 1]];
      let best = 0;
      while (stack.length) {
        const [at, depth] = stack.pop()!,
          n = map.get(at)!;
        best = Math.max(best, depth);
        if (n.left !== null) stack.push([n.left, depth + 1]);
        if (n.right !== null) stack.push([n.right, depth + 1]);
      }
      return best;
    },
    (t) => levels(t).length,
    (t) => Math.max(0, levels(t).length - 1),
    (r) => randomTree(r),
    large,
  ),
  k(
    "diameter-of-binary-tree",
    tree,
    (t) => {
      const h = heights(t);
      let diameter = 0;
      for (const n of t.nodes)
        diameter = Math.max(
          diameter,
          (n.left === null ? 0 : h.get(n.left)!) +
            (n.right === null ? 0 : h.get(n.right)!),
        );
      return diameter;
    },
    (t) => {
      const graph = new Map(t.nodes.map((n) => [n.id, [] as number[]]));
      for (const n of t.nodes)
        for (const child of [n.left, n.right])
          if (child !== null) {
            graph.get(n.id)!.push(child);
            graph.get(child)!.push(n.id);
          }
      let best = 0;
      for (const n of t.nodes) {
        const queue: [number, number][] = [[n.id, 0]],
          seen = new Set([n.id]);
        for (let at = 0; at < queue.length; at++) {
          const [v, depth] = queue[at]!;
          best = Math.max(best, depth);
          for (const w of graph.get(v)!)
            if (!seen.has(w)) {
              seen.add(w);
              queue.push([w, depth + 1]);
            }
        }
      }
      return best;
    },
    (t) => Math.max(0, levels(t).length - 1),
    (r) => randomTree(r),
    large,
  ),
  k(
    "balanced-binary-tree",
    tree,
    (t) => {
      const h = heights(t);
      return t.nodes.every(
        (n) =>
          Math.abs(
            (n.left === null ? 0 : h.get(n.left)!) -
              (n.right === null ? 0 : h.get(n.right)!),
          ) <= 1,
      );
    },
    (t) => {
      const map = mapTree(t);
      return t.nodes.every(
        (n) =>
          Math.abs(
            recursiveHeight(map, n.left) - recursiveHeight(map, n.right),
          ) <= 1,
      );
    },
    (t) => {
      if (t.root === null) return true;
      const map = mapTree(t),
        root = map.get(t.root)!;
      return (
        Math.abs(
          recursiveHeight(map, root.left) - recursiveHeight(map, root.right),
        ) <= 1
      );
    },
    (r) => randomTree(r),
    large,
  ),
  k(
    "same-tree",
    twoTrees,
    ({ a, b }) => sameAt(a, a.root, b, b.root),
    ({ a, b }) => JSON.stringify(tokens(a)) === JSON.stringify(tokens(b)),
    ({ a, b }) =>
      JSON.stringify(walk(a, "pre")) === JSON.stringify(walk(b, "pre")),
    (r) => {
      const a = randomTree(r);
      return { a, b: r.int(0, 2) ? randomTree(r) : structuredClone(a) };
    },
    { a: large, b: chain(1000, "right") },
  ),
  k(
    "subtree-of-another-tree",
    z.object({ tree, subtree: tree }).strict(),
    ({ tree, subtree }) => {
      if (subtree.root === null) return true;
      const haystack = tokens(tree),
        needle = tokens(subtree),
        prefix = Array<number>(needle.length).fill(0);
      for (let i = 1, matched = 0; i < needle.length; i++) {
        while (matched && needle[i] !== needle[matched])
          matched = prefix[matched - 1]!;
        if (needle[i] === needle[matched]) matched++;
        prefix[i] = matched;
      }
      for (let i = 0, matched = 0; i < haystack.length; i++) {
        while (matched && haystack[i] !== needle[matched])
          matched = prefix[matched - 1]!;
        if (haystack[i] === needle[matched]) matched++;
        if (matched === needle.length) return true;
      }
      return false;
    },
    ({ tree, subtree }) =>
      subtree.root === null ||
      tree.nodes.some((n) => sameAt(tree, n.id, subtree, subtree.root)),
    ({ tree, subtree }) =>
      subtree.root === null ||
      tree.nodes.some(
        (n) => n.value === mapTree(subtree).get(subtree.root!)!.value,
      ),
    (r) => {
      const t = randomTree(r);
      if (t.root === null || r.int(0, 1))
        return { tree: t, subtree: randomTree(r) };
      const root = t.nodes[r.int(0, t.nodes.length - 1)]!.id,
        map = mapTree(t),
        stack = [root],
        nodes: Node[] = [];
      while (stack.length) {
        const n = map.get(stack.pop()!)!;
        nodes.push({ ...n });
        if (n.left !== null) stack.push(n.left);
        if (n.right !== null) stack.push(n.right);
      }
      return { tree: t, subtree: { root, nodes } };
    },
    {
      tree: chain(1000, "left", true),
      subtree: {
        root: 0,
        nodes: chain(500, "left", true).nodes.map((n) => ({
          ...n,
          value: n.id === 499 ? 1 : 0,
        })),
      },
    },
  ),
  k(
    "convert-sorted-array-to-binary-search-tree",
    z
      .object({
        values: z
          .array(value)
          .max(1000)
          .refine((a) => a.every((v, i) => !i || a[i - 1]! < v)),
      })
      .strict(),
    ({ values }) => balancedBuild(values),
    ({ values }) => {
      if (!values.length) return empty();
      const nodes: Node[] = [];
      const queue: {
        low: number;
        high: number;
        parent: number | null;
        side: "left" | "right";
      }[] = [{ low: 0, high: values.length, parent: null, side: "left" }];
      for (let at = 0; at < queue.length; at++) {
        const { low, high, parent, side } = queue[at]!;
        const middle = Math.floor((low + high - 1) / 2),
          id = nodes.length;
        nodes.push({ id, value: values[middle]!, left: null, right: null });
        if (parent !== null) nodes[parent]![side] = id;
        if (low < middle)
          queue.push({ low, high: middle, parent: id, side: "left" });
        if (middle + 1 < high)
          queue.push({ low: middle + 1, high, parent: id, side: "right" });
      }
      return { root: 0, nodes };
    },
    ({ values }) => ({
      root: values.length ? 0 : null,
      nodes: values.map((value, id) => ({
        id,
        value,
        left: null,
        right: id + 1 < values.length ? id + 1 : null,
      })),
    }),
    (r) => ({
      values: [
        ...new Set(
          Array.from({ length: r.int(0, 10) }, () => r.int(-100, 100)),
        ),
      ].sort((a, b) => a - b),
    }),
    { values: Array.from({ length: 1000 }, (_, i) => -1_000_000 + i) },
  ),
  k(
    "merge-two-binary-trees",
    twoTrees.refine((t) => t.a.nodes.length + t.b.nodes.length <= 1000),
    ({ a, b }) => merge(a, b),
    ({ a, b }) => {
      const positions = new Map<string, number>();
      for (const t of [a, b]) {
        if (t.root === null) continue;
        const map = mapTree(t),
          stack: [number, string][] = [[t.root, ""]];
        while (stack.length) {
          const [at, path] = stack.pop()!,
            n = map.get(at)!;
          positions.set(path, (positions.get(path) ?? 0) + n.value);
          if (n.left !== null) stack.push([n.left, path + "L"]);
          if (n.right !== null) stack.push([n.right, path + "R"]);
        }
      }
      const paths = [...positions.keys()].sort(
          (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0),
        ),
        ids = new Map(paths.map((path, id) => [path, id]));
      return {
        root: paths.length ? 0 : null,
        nodes: paths.map((path, id) => ({
          id,
          value: positions.get(path)!,
          left: ids.get(path + "L") ?? null,
          right: ids.get(path + "R") ?? null,
        })),
      };
    },
    ({ a, b }) =>
      merge(
        a,
        b.root === null
          ? empty()
          : {
              root: b.root,
              nodes: [{ ...mapTree(b).get(b.root)!, left: null, right: null }],
            },
      ),
    (r) => ({ a: randomTree(r, 0, 3), b: randomTree(r, 0, 3) }),
    {
      a: {
        ...chain(500, "left"),
        nodes: chain(500, "left").nodes.map((n) => ({
          ...n,
          value: 1_000_000,
        })),
      },
      b: {
        ...chain(500, "right"),
        nodes: chain(500, "right").nodes.map((n) => ({
          ...n,
          value: 1_000_000,
        })),
      },
    },
  ),
  k(
    "path-sum",
    z
      .object({
        tree,
        target: z.number().int().min(-1_000_000_000).max(1_000_000_000),
      })
      .strict(),
    ({ tree, target }) => {
      if (tree.root === null) return false;
      const map = mapTree(tree),
        stack: [number, number][] = [[tree.root, 0]];
      while (stack.length) {
        const [at, sum] = stack.pop()!,
          n = map.get(at)!,
          next = sum + n.value;
        if (n.left === null && n.right === null && next === target) return true;
        if (n.left !== null) stack.push([n.left, next]);
        if (n.right !== null) stack.push([n.right, next]);
      }
      return false;
    },
    ({ tree, target }) => {
      const map = mapTree(tree);
      function visit(at: number | null, remaining: number): boolean {
        if (at === null) return false;
        const n = map.get(at)!,
          next = remaining - n.value;
        return n.left === null && n.right === null
          ? next === 0
          : visit(n.left, next) || visit(n.right, next);
      }
      return visit(tree.root, target);
    },
    ({ tree, target }) => {
      if (tree.root === null) return false;
      const map = mapTree(tree),
        stack: [number, number][] = [[tree.root, 0]];
      while (stack.length) {
        const [at, sum] = stack.pop()!,
          n = map.get(at)!,
          next = sum + n.value;
        if (next === target) return true;
        if (n.left !== null) stack.push([n.left, next]);
        if (n.right !== null) stack.push([n.right, next]);
      }
      return false;
    },
    (r) => ({ tree: randomTree(r), target: r.int(-30, 30) }),
    { tree: large, target: large.nodes.reduce((s, n) => s + n.value, 0) },
  ),
  k(
    "construct-string-from-binary-tree",
    tree,
    (t) => {
      if (t.root === null) return "";
      const map = mapTree(t),
        events: (number | string)[] = [t.root],
        pieces: string[] = [];
      while (events.length) {
        const event = events.pop()!;
        if (typeof event === "string") {
          pieces.push(event);
          continue;
        }
        const n = map.get(event)!;
        pieces.push(String(n.value));
        if (n.right !== null) events.push(")", n.right, "(");
        if (n.left !== null || n.right !== null)
          events.push(")", n.left ?? "", "(");
      }
      return pieces.join("");
    },
    (t) => {
      const map = mapTree(t);
      const render = (at: number | null): string => {
        if (at === null) return "";
        const n = map.get(at)!;
        return (
          String(n.value) +
          (n.left !== null || n.right !== null
            ? "(" + render(n.left) + ")"
            : "") +
          (n.right !== null ? "(" + render(n.right) + ")" : "")
        );
      };
      return render(t.root);
    },
    (t) => {
      const map = mapTree(t);
      const render = (at: number | null): string => {
        if (at === null) return "";
        const n = map.get(at)!;
        return (
          String(n.value) +
          (n.left !== null ? "(" + render(n.left) + ")" : "") +
          (n.right !== null ? "(" + render(n.right) + ")" : "")
        );
      };
      return render(t.root);
    },
    (r) => randomTree(r),
    large,
  ),
  k(
    "lowest-common-ancestor-of-a-binary-search-tree",
    z
      .object({ tree: bst, p: id, q: id })
      .strict()
      .refine(
        (x) =>
          x.tree.nodes.some((n) => n.id === x.p) &&
          x.tree.nodes.some((n) => n.id === x.q),
      ),
    ({ tree, p, q }) => {
      const map = mapTree(tree),
        low = Math.min(map.get(p)!.value, map.get(q)!.value),
        high = Math.max(map.get(p)!.value, map.get(q)!.value);
      let at = tree.root!;
      while (true) {
        const n = map.get(at)!;
        if (n.value > high) at = n.left!;
        else if (n.value < low) at = n.right!;
        else return at;
      }
    },
    ({ tree, p, q }) => {
      const parents = new Map<number, number>();
      for (const n of tree.nodes)
        for (const child of [n.left, n.right])
          if (child !== null) parents.set(child, n.id);
      const ancestors = new Set<number>();
      for (
        let at: number | undefined = p;
        at !== undefined;
        at = parents.get(at)
      )
        ancestors.add(at);
      for (
        let at: number | undefined = q;
        at !== undefined;
        at = parents.get(at)
      )
        if (ancestors.has(at)) return at;
      throw Error("IMPOSSIBLE_VALID_TREE");
    },
    ({ p }) => p,
    (r) => {
      const tree = randomBst(r, 1);
      return {
        tree,
        p: tree.nodes[r.int(0, tree.nodes.length - 1)]!.id,
        q: tree.nodes[r.int(0, tree.nodes.length - 1)]!.id,
      };
    },
    { tree: largeBst, p: 998, q: 999 },
  ),
  k(
    "insert-into-a-binary-search-tree",
    insertInput,
    ({ tree, value }) => insert(tree, value),
    ({ tree, value }) =>
      balancedBuild(
        tree.nodes
          .map((n) => n.value)
          .concat([value])
          .sort((a, b) => a - b),
        true,
      ),
    ({ tree }) => ({
      root: tree.root,
      nodes: tree.nodes.map((n) => ({ ...n })),
    }),
    (r) => {
      const tree = randomBst(r);
      let value = r.int(-110, 110);
      while (tree.nodes.some((n) => n.value === value))
        value = r.int(-110, 110);
      return { tree, value };
    },
    { tree: chain(999, "right"), value: 0 },
  ),
  k(
    "delete-node-in-a-bst",
    deleteInput,
    ({ tree, key }) => {
      const nodes = tree.nodes.map((n) => ({ ...n })),
        map = new Map(nodes.map((n) => [n.id, n]));
      let root = tree.root,
        at = root,
        parent: Node | undefined,
        side: "left" | "right" = "left";
      while (at !== null && map.get(at)!.value !== key) {
        parent = map.get(at)!;
        side = key < parent.value ? "left" : "right";
        at = parent[side];
      }
      if (at === null) return { root, nodes };
      const n = map.get(at)!;
      if (n.left !== null && n.right !== null) {
        let successorParent = n,
          successorId = n.right,
          successorSide: "left" | "right" = "right";
        while (map.get(successorId)!.left !== null) {
          successorParent = map.get(successorId)!;
          successorId = successorParent.left!;
          successorSide = "left";
        }
        const successor = map.get(successorId)!;
        n.value = successor.value;
        successorParent[successorSide] = successor.right;
        map.delete(successorId);
      } else {
        const replacement = n.left ?? n.right;
        if (parent) parent[side] = replacement;
        else root = replacement;
        map.delete(n.id);
      }
      return { root, nodes: [...map.values()] };
    },
    ({ tree, key }) =>
      balancedBuild(
        tree.nodes
          .filter((n) => n.value !== key)
          .map((n) => n.value)
          .sort((a, b) => a - b),
        true,
      ),
    ({ tree, key }) => {
      const map = mapTree(tree),
        removed = tree.nodes.find((n) => n.value === key)?.id;
      if (removed === undefined)
        return { root: tree.root, nodes: tree.nodes.map((n) => ({ ...n })) };
      if (removed === tree.root) return empty();
      const nodes: Node[] = [],
        stack = tree.root === null ? [] : [tree.root];
      while (stack.length) {
        const old = map.get(stack.pop()!)!,
          n = {
            ...old,
            left: old.left === removed ? null : old.left,
            right: old.right === removed ? null : old.right,
          };
        nodes.push(n);
        if (n.left !== null) stack.push(n.left);
        if (n.right !== null) stack.push(n.right);
      }
      return { root: tree.root, nodes };
    },
    (r) => {
      const tree = randomBst(r);
      return {
        tree,
        key:
          tree.nodes.length && r.int(0, 1)
            ? tree.nodes[r.int(0, tree.nodes.length - 1)]!.value
            : r.int(-110, 110),
      };
    },
    { tree: largeBst, key: -1_000_000 },
  ),
  k(
    "binary-tree-level-order-traversal",
    tree,
    levels,
    (t) => depthLevels(t),
    (t) => [walk(t, "pre")],
    (r) => randomTree(r),
    large,
  ),
  k(
    "binary-tree-right-side-view",
    tree,
    (t) => levels(t).map((level) => level[level.length - 1]!),
    (t) => {
      if (t.root === null) return [];
      const out: number[] = [],
        map = mapTree(t),
        stack: [number, number][] = [[t.root, 0]];
      while (stack.length) {
        const [at, depth] = stack.pop()!,
          n = map.get(at)!;
        if (out[depth] === undefined) out[depth] = n.value;
        if (n.left !== null) stack.push([n.left, depth + 1]);
        if (n.right !== null) stack.push([n.right, depth + 1]);
      }
      return out;
    },
    (t) => levels(t).map((level) => level[0]!),
    (r) => randomTree(r),
    large,
  ),
  k(
    "minimum-distance-between-bst-nodes",
    bst.refine((t) => t.nodes.length >= 2),
    (t) => {
      const map = mapTree(t),
        stack: number[] = [];
      let at = t.root,
        previous: number | undefined,
        best = Infinity;
      while (at !== null || stack.length) {
        while (at !== null) {
          stack.push(at);
          at = map.get(at)!.left;
        }
        const n = map.get(stack.pop()!)!;
        if (previous !== undefined) best = Math.min(best, n.value - previous);
        previous = n.value;
        at = n.right;
      }
      return best;
    },
    (t) => {
      let best = Infinity;
      for (let i = 0; i < t.nodes.length; i++)
        for (let j = i + 1; j < t.nodes.length; j++)
          best = Math.min(
            best,
            Math.abs(t.nodes[i]!.value - t.nodes[j]!.value),
          );
      return best;
    },
    (t) => {
      let best = Infinity;
      const map = mapTree(t);
      for (const n of t.nodes)
        for (const child of [n.left, n.right])
          if (child !== null)
            best = Math.min(best, Math.abs(n.value - map.get(child)!.value));
      return best;
    },
    (r) => randomBst(r, 2),
    largeBst,
  ),
  k(
    "symmetric-tree",
    tree,
    (t) => {
      if (t.root === null) return true;
      const map = mapTree(t),
        root = map.get(t.root)!,
        pairs: [number | null, number | null][] = [[root.left, root.right]];
      for (let at = 0; at < pairs.length; at++) {
        const [x, y] = pairs[at]!;
        if (x === null || y === null) {
          if (x !== y) return false;
          continue;
        }
        const a = map.get(x)!,
          b = map.get(y)!;
        if (a.value !== b.value) return false;
        pairs.push([a.left, b.right], [a.right, b.left]);
      }
      return true;
    },
    (t) => {
      const map = mapTree(t);
      const mirror = (at: number | null): string => {
        if (at === null) return "#";
        const n = map.get(at)!;
        return (
          "(" + n.value + "," + mirror(n.right) + "," + mirror(n.left) + ")"
        );
      };
      const normal = (at: number | null): string => {
        if (at === null) return "#";
        const n = map.get(at)!;
        return (
          "(" + n.value + "," + normal(n.left) + "," + normal(n.right) + ")"
        );
      };
      return normal(t.root) === mirror(t.root);
    },
    (t) => {
      if (t.root === null) return true;
      const map = mapTree(t),
        root = map.get(t.root)!;
      return root.left === null || root.right === null
        ? root.left === root.right
        : map.get(root.left)!.value === map.get(root.right)!.value;
    },
    (r) => randomTree(r),
    large,
  ),
  k(
    "minimum-time-to-collect-all-apples-in-a-tree",
    appleInput,
    ({ n, edges, hasApple }) => {
      const { parent, order } = appleParents(n, edges),
        needed = hasApple.slice();
      let total = 0;
      for (let i = order.length - 1; i > 0; i--) {
        const at = order[i]!;
        if (needed[at]) {
          total += 2;
          needed[parent[at]!] = true;
        }
      }
      return total;
    },
    ({ n, edges, hasApple }) => {
      const graph = Array.from({ length: n }, () => [] as number[]);
      for (const [a, b] of edges) {
        graph[a]!.push(b);
        graph[b]!.push(a);
      }
      const requiredEdges = new Set<string>();
      for (let apple = 1; apple < n; apple++)
        if (hasApple[apple]) {
          const previous = Array<number>(n).fill(-1),
            queue = [0];
          previous[0] = 0;
          for (let at = 0; at < queue.length && previous[apple] === -1; at++) {
            for (const next of graph[queue[at]!]!)
              if (previous[next] === -1) {
                previous[next] = queue[at]!;
                queue.push(next);
              }
          }
          for (let at = apple; at !== 0; at = previous[at]!) {
            const parent = previous[at]!;
            requiredEdges.add(
              Math.min(at, parent) + ":" + Math.max(at, parent),
            );
          }
        }
      return 2 * requiredEdges.size;
    },
    ({ n, edges, hasApple }) => {
      const { parent } = appleParents(n, edges),
        neededEdges = new Set<number>();
      for (let i = 1; i < n; i++)
        if (hasApple[i])
          for (let at = i; at !== 0; at = parent[at]!) neededEdges.add(at);
      return neededEdges.size;
    },
    (r) => {
      const n = r.int(1, 20);
      return {
        n,
        edges: shuffle(
          Array.from({ length: n - 1 }, (_, i): [number, number] =>
            r.int(0, 1) ? [i + 1, r.int(0, i)] : [r.int(0, i), i + 1],
          ),
          r,
        ),
        hasApple: Array.from({ length: n }, () => r.int(0, 3) === 0),
      };
    },
    {
      n: 1000,
      edges: Array.from({ length: 999 }, (_, i): [number, number] => [
        i,
        i + 1,
      ]),
      hasApple: Array.from({ length: 1000 }, (_, i) => i === 999),
    },
  ),
  k(
    "binary-tree-zigzag-level-order-traversal",
    tree,
    (t) =>
      levels(t).map((row, depth) => (depth % 2 ? row.slice().reverse() : row)),
    (t) => depthLevels(t, true),
    levels,
    (r) => randomTree(r),
    large,
  ),
  k(
    "construct-quad-tree",
    gridInput,
    ({ grid }) => quad(grid),
    ({ grid }) => {
      type Region = { value: number | null; children: Region[] | null };
      const split = (r: number, c: number, size: number): Region => {
        const first = grid[r]![c]!;
        let uniform = true;
        for (let i = r; i < r + size; i++)
          for (let j = c; j < c + size; j++)
            if (grid[i]![j] !== first) uniform = false;
        if (uniform) return { value: first, children: null };
        const half = size / 2;
        return {
          value: null,
          children: [
            split(r, c, half),
            split(r, c + half, half),
            split(r + half, c, half),
            split(r + half, c + half, half),
          ],
        };
      };
      const nodes: QuadNode[] = [];
      const flatten = (region: Region): number => {
        const id = nodes.length;
        nodes.push({ id, value: region.value, children: null });
        if (region.children) nodes[id]!.children = region.children.map(flatten);
        return id;
      };
      flatten(split(0, 0, grid.length));
      return { root: 0, nodes };
    },
    ({ grid }) => {
      const result = quad(grid);
      for (const n of result.nodes)
        if (n.children)
          [n.children[1], n.children[2]] = [n.children[2]!, n.children[1]!];
      return result;
    },
    (r) => {
      const side = [1, 2, 4][r.int(0, 2)]!;
      return {
        grid: Array.from({ length: side }, () =>
          Array.from({ length: side }, () => r.int(0, 1)),
        ),
      };
    },
    {
      grid: Array.from({ length: 16 }, (_, r) =>
        Array.from({ length: 16 }, (_, c) => (r + c) % 2),
      ),
    },
  ),
];
