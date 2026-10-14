import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
import type { Json } from "../../original/dsa/schema";

// Independent unpublished author-owned references. Never execute learner source here.
type Node = {
  id: number;
  value: number;
  left: number | null;
  right: number | null;
};
type Tree = { root: number | null; nodes: Node[] };
const id = z.number().int().min(0).max(999);
const value = z.number().int().min(-1_000_000).max(1_000_000);
const node = z
  .object({ id, value, left: id.nullable(), right: id.nullable() })
  .strict();
function validTree(tree: Tree): boolean {
  if (tree.nodes.length > 1000) return false;
  if (tree.root === null) return tree.nodes.length === 0;
  const by = new Map(tree.nodes.map((n) => [n.id, n]));
  if (by.size !== tree.nodes.length || !by.has(tree.root)) return false;
  const parents = new Map<number, number>();
  for (const n of tree.nodes)
    for (const c of [n.left, n.right]) {
      if (c === null) continue;
      if (!by.has(c) || parents.has(c)) return false;
      parents.set(c, n.id);
    }
  if (parents.has(tree.root)) return false;
  const seen = new Set<number>(),
    stack = [tree.root];
  while (stack.length) {
    const current = stack.pop()!;
    if (seen.has(current)) return false;
    seen.add(current);
    const n = by.get(current)!;
    if (n.left !== null) stack.push(n.left);
    if (n.right !== null) stack.push(n.right);
  }
  return seen.size === tree.nodes.length;
}
const treeSchema = z
  .object({ root: id.nullable(), nodes: z.array(node).max(1000) })
  .strict()
  .refine(validTree, "Rooted binary tree required");
const nonemptyTree = treeSchema.refine(
  (t) => t.root !== null,
  "Nonempty tree required",
);
const byId = (t: Tree) => new Map(t.nodes.map((n) => [n.id, n]));
const emptyTree = (): Tree => ({ root: null, nodes: [] });
const treeInput = z.object({ tree: treeSchema }).strict();
const nonemptyInput = z.object({ tree: nonemptyTree }).strict();
function inorder(t: Tree): number[] {
  const by = byId(t),
    result: number[] = [],
    stack: number[] = [];
  let current = t.root;
  while (current !== null || stack.length) {
    while (current !== null) {
      stack.push(current);
      current = by.get(current)!.left;
    }
    const n = by.get(stack.pop()!)!;
    result.push(n.value);
    current = n.right;
  }
  return result;
}
function isBst(t: Tree): boolean {
  if (!validTree(t)) return false;
  const a = inorder(t);
  return a.every((v, i) => i === 0 || a[i - 1]! < v);
}
const bstSchema = treeSchema.refine(
  isBst,
  "Strict BST required; no duplicate values",
);
const nonemptyBst = bstSchema.refine((t) => t.root !== null);
function randomTree(
  r: AuthorRandom,
  max = 18,
  digits = false,
  nonempty = false,
): Tree {
  const count = r.int(nonempty ? 1 : 0, max);
  if (!count) return emptyTree();
  const nodes: Node[] = Array.from({ length: count }, (_, i) => ({
    id: 3 * i + 2,
    value: r.int(digits ? 0 : -8, digits ? 9 : 8),
    left: null,
    right: null,
  }));
  const open: { n: Node; side: "left" | "right" }[] = [
    { n: nodes[0]!, side: "left" },
    { n: nodes[0]!, side: "right" },
  ];
  for (let i = 1; i < count; i++) {
    const at = r.int(0, open.length - 1),
      slot = open.splice(at, 1)[0]!;
    slot.n[slot.side] = nodes[i]!.id;
    open.push({ n: nodes[i]!, side: "left" }, { n: nodes[i]!, side: "right" });
  }
  return { root: nodes[0]!.id, nodes: nodes.reverse() };
}
function chain(count = 1000, digit = false): Tree {
  return {
    root: count ? 0 : null,
    nodes: Array.from({ length: count }, (_, i) => ({
      id: i,
      value: digit ? 9 : i - 500,
      left: null,
      right: i + 1 < count ? i + 1 : null,
    })),
  };
}
function complete(count = 1000): Tree {
  return {
    root: count ? 0 : null,
    nodes: Array.from({ length: count }, (_, i) => ({
      id: i,
      value: (i % 7) - 3,
      left: 2 * i + 1 < count ? 2 * i + 1 : null,
      right: 2 * i + 2 < count ? 2 * i + 2 : null,
    })),
  };
}
function makeBst(items: number[]): Tree {
  const nodes: Node[] = [];
  for (const v of items) {
    const n: Node = { id: nodes.length, value: v, left: null, right: null };
    if (!nodes.length) {
      nodes.push(n);
      continue;
    }
    let current = nodes[0]!;
    while (true) {
      const side = v < current.value ? "left" : "right";
      if (current[side] === null) {
        current[side] = n.id;
        break;
      }
      current = nodes[current[side]!]!;
    }
    nodes.push(n);
  }
  return { root: nodes.length ? 0 : null, nodes };
}
function randomBst(r: AuthorRandom, nonempty = false): Tree {
  const n = r.int(nonempty ? 1 : 0, 20),
    values = Array.from({ length: n }, (_, i) => i * 3 - 25);
  for (let i = n - 1; i > 0; i--) {
    const j = r.int(0, i);
    [values[i], values[j]] = [values[j]!, values[i]!];
  }
  return makeBst(values);
}
function preorderTokens(t: Tree): string {
  const by = byId(t),
    tokens: string[] = [],
    stack: (number | null)[] = [t.root];
  while (stack.length) {
    const current = stack.pop()!;
    if (current === null) {
      tokens.push("#");
      continue;
    }
    const n = by.get(current)!;
    tokens.push(String(n.value));
    stack.push(n.right, n.left);
  }
  return tokens.join(",");
}
function traversal(t: Tree, order: "pre" | "post"): number[] {
  const by = byId(t),
    out: number[] = [];
  function visit(current: number | null) {
    if (current === null) return;
    const n = by.get(current)!;
    if (order === "pre") out.push(n.value);
    visit(n.left);
    visit(n.right);
    if (order === "post") out.push(n.value);
  }
  visit(t.root);
  return out;
}
function duplicateReference(t: Tree): Json {
  const by = byId(t),
    intern = new Map<string, number>(),
    groups = new Map<number, number[]>();
  function signature(current: number | null): number {
    if (current === null) return 0;
    const n = by.get(current)!,
      key = `${n.value}|${signature(n.left)}|${signature(n.right)}`;
    if (!intern.has(key)) intern.set(key, intern.size + 1);
    const code = intern.get(key)!;
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code)!.push(current);
    return code;
  }
  signature(t.root);
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => Math.min(...g));
}
function duplicateOracle(t: Tree): Json {
  const by = byId(t),
    sizes = new Map<number, number>();
  function size(current: number | null): number {
    if (current === null) return 0;
    const n = by.get(current)!;
    const s = 1 + size(n.left) + size(n.right);
    sizes.set(current, s);
    return s;
  }
  size(t.root);
  function equal(a: number | null, b: number | null): boolean {
    if (a === null || b === null) return a === b;
    const x = by.get(a)!,
      y = by.get(b)!;
    return (
      x.value === y.value && equal(x.left, y.left) && equal(x.right, y.right)
    );
  }
  const classes: number[][] = [];
  for (const n of [...t.nodes].sort((a, b) => a.id - b.id)) {
    const found = classes.find(
      (g) => sizes.get(g[0]!) === sizes.get(n.id) && equal(g[0]!, n.id),
    );
    if (found) found.push(n.id);
    else classes.push([n.id]);
  }
  return classes
    .filter((g) => g.length > 1)
    .map((g) => g[0]!)
    .sort((a, b) => a - b);
}
function completeness(t: Tree): boolean {
  const by = byId(t),
    queue: (number | null)[] = [t.root];
  let gap = false;
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]!;
    if (current === null) {
      gap = true;
      continue;
    }
    if (gap) return false;
    const n = by.get(current)!;
    queue.push(n.left, n.right);
  }
  return true;
}
function completeOracle(t: Tree): boolean {
  const by = byId(t);
  let max = -1n;
  function visit(current: number | null, position: bigint) {
    if (current === null) return;
    max = position > max ? position : max;
    const n = by.get(current)!;
    visit(n.left, 2n * position + 1n);
    visit(n.right, 2n * position + 2n);
  }
  visit(t.root, 0n);
  return max === BigInt(t.nodes.length - 1);
}
type Traversals = {
  inorder: number[];
  preorder?: number[];
  postorder?: number[];
};
function construct(data: Traversals, post = false): Tree {
  const sequence = (post ? data.postorder : data.preorder)!,
    positions = new Map(data.inorder.map((v, i) => [v, i]));
  const nodes: Node[] = [];
  let cursor = post ? sequence.length - 1 : 0;
  function build(low: number, high: number): number | null {
    if (low > high) return null;
    if (cursor < 0 || cursor >= sequence.length)
      throw Error("TRAVERSAL_MISMATCH");
    const v = sequence[cursor]!;
    cursor += post ? -1 : 1;
    const index = positions.get(v)!;
    if (index < low || index > high) throw Error("TRAVERSAL_MISMATCH");
    const n: Node = { id: nodes.length, value: v, left: null, right: null };
    nodes.push(n);
    if (post) {
      n.right = build(index + 1, high);
      n.left = build(low, index - 1);
    } else {
      n.left = build(low, index - 1);
      n.right = build(index + 1, high);
    }
    return n.id;
  }
  return { root: build(0, sequence.length - 1), nodes };
}
function constructOracle(data: Traversals, post = false): Tree {
  const sequence = [...(post ? data.postorder! : data.preorder!)];
  if (post) sequence.reverse();
  const positions = new Map(data.inorder.map((v, i) => [v, i])),
    nodes: Node[] = [];
  for (const v of sequence) {
    const n: Node = { id: nodes.length, value: v, left: null, right: null };
    if (nodes.length) {
      let current = nodes[0]!;
      while (true) {
        const side =
          positions.get(v)! < positions.get(current.value)! ? "left" : "right";
        if (current[side] === null) {
          current[side] = n.id;
          break;
        }
        current = nodes[current[side]!]!;
      }
    }
    nodes.push(n);
  }
  return { root: nodes.length ? 0 : null, nodes };
}
function validTraversals(data: Traversals, post = false): boolean {
  const seq = (post ? data.postorder : data.preorder)!;
  if (
    seq.length !== data.inorder.length ||
    new Set(seq).size !== seq.length ||
    new Set(data.inorder).size !== seq.length ||
    seq.some((v) => !data.inorder.includes(v))
  )
    return false;
  try {
    construct(data, post);
    return true;
  } catch {
    return false;
  }
}
const inPostSchema = z
  .object({
    inorder: z.array(value).max(1000),
    postorder: z.array(value).max(1000),
  })
  .strict()
  .refine(
    (d) => validTraversals(d, true),
    "Traversals must describe one tree with distinct values",
  );
const preInSchema = z
  .object({
    preorder: z.array(value).max(1000),
    inorder: z.array(value).max(1000),
  })
  .strict()
  .refine(
    (d) => validTraversals(d),
    "Traversals must describe one tree with distinct values",
  );
function randomTraversals(r: AuthorRandom, post: boolean) {
  const t = randomTree(r, 10);
  t.nodes.forEach((n, i) => {
    n.value = i * 3 - 20;
  });
  return post
    ? { inorder: inorder(t), postorder: traversal(t, "post") }
    : { preorder: traversal(t, "pre"), inorder: inorder(t) };
}
function width(t: Tree): string {
  if (t.root === null) return "0";
  const by = byId(t);
  let level: [number, bigint][] = [[t.root, 0n]],
    best = 1n;
  while (level.length) {
    const base = level[0]![1],
      last = level.at(-1)![1],
      current = last - base + 1n;
    if (current > best) best = current;
    const next: [number, bigint][] = [];
    for (const [currentId, pos] of level) {
      const n = by.get(currentId)!,
        p = pos - base;
      if (n.left !== null) next.push([n.left, p * 2n]);
      if (n.right !== null) next.push([n.right, p * 2n + 1n]);
    }
    level = next;
  }
  return String(best);
}
function widthOracle(t: Tree): string {
  const by = byId(t),
    ranges = new Map<number, [bigint, bigint]>();
  function walk(current: number | null, depth: number, pos: bigint) {
    if (current === null) return;
    const range = ranges.get(depth);
    if (!range) ranges.set(depth, [pos, pos]);
    else {
      if (pos < range[0]) range[0] = pos;
      if (pos > range[1]) range[1] = pos;
    }
    const n = by.get(current)!;
    walk(n.left, depth + 1, 2n * pos);
    walk(n.right, depth + 1, 2n * pos + 1n);
  }
  walk(t.root, 0, 0n);
  let best = 0n;
  for (const [lo, hi] of ranges.values())
    if (hi - lo + 1n > best) best = hi - lo + 1n;
  return String(best);
}
const managerSchema = z
  .object({
    head: id,
    manager: z.array(z.number().int().min(-1).max(999)).min(1).max(1000),
    informTime: z
      .array(z.number().int().min(0).max(1_000_000))
      .min(1)
      .max(1000),
  })
  .strict()
  .refine((d) => {
    const n = d.manager.length;
    if (
      d.head >= n ||
      d.informTime.length !== n ||
      d.manager[d.head] !== -1 ||
      d.manager.some((p, i) => i !== d.head && (p < 0 || p >= n || p === i))
    )
      return false;
    for (let i = 0; i < n; i++) {
      let current = i;
      const seen = new Set<number>();
      while (current !== d.head) {
        if (seen.has(current)) return false;
        seen.add(current);
        current = d.manager[current]!;
      }
    }
    const managers = new Set(d.manager);
    return d.informTime.every((time, i) => managers.has(i) || time === 0);
  }, "One rooted organization; leaves have zero inform time");
function informReference(d: z.infer<typeof managerSchema>): number {
  const children: number[][] = Array.from(
    { length: d.manager.length },
    () => [],
  );
  d.manager.forEach((p, i) => {
    if (p !== -1) children[p]!.push(i);
  });
  const queue: [number, number][] = [[d.head, 0]];
  let answer = 0;
  for (let i = 0; i < queue.length; i++) {
    const [employee, arrival] = queue[i]!;
    answer = Math.max(answer, arrival);
    for (const child of children[employee]!)
      queue.push([child, arrival + d.informTime[employee]!]);
  }
  return answer;
}
function informOracle(d: z.infer<typeof managerSchema>): number {
  return Math.max(
    ...d.manager.map((_, i) => {
      let total = 0,
        current = i;
      while (d.manager[current] !== -1) {
        current = d.manager[current]!;
        total += d.informTime[current]!;
      }
      return total;
    }),
  );
}
function randomManagers(r: AuthorRandom) {
  const n = r.int(1, 30),
    manager = Array.from({ length: n }, (_, i) => (i ? r.int(0, i - 1) : -1)),
    used = new Set(manager);
  return {
    head: 0,
    manager,
    informTime: manager.map((_, i) => (used.has(i) ? r.int(0, 12) : 0)),
  };
}
function goodReference(t: Tree): number {
  const by = byId(t),
    stack: [number | null, number][] = [[t.root, -Infinity]];
  let total = 0;
  while (stack.length) {
    const [current, max] = stack.pop()!;
    if (current === null) continue;
    const n = by.get(current)!;
    if (n.value >= max) total++;
    const next = Math.max(max, n.value);
    stack.push([n.left, next], [n.right, next]);
  }
  return total;
}
function goodOracle(t: Tree): number {
  const by = byId(t),
    parents = new Map<number, number>();
  for (const n of t.nodes)
    for (const c of [n.left, n.right]) if (c !== null) parents.set(c, n.id);
  return t.nodes.filter((n) => {
    let current = n.id;
    while (parents.has(current)) {
      current = parents.get(current)!;
      if (by.get(current)!.value > n.value) return false;
    }
    return true;
  }).length;
}
function validateBounds(t: Tree): boolean {
  const by = byId(t),
    stack: [number | null, number, number][] = [[t.root, -Infinity, Infinity]];
  while (stack.length) {
    const [current, lo, hi] = stack.pop()!;
    if (current === null) continue;
    const n = by.get(current)!;
    if (n.value <= lo || n.value >= hi) return false;
    stack.push([n.left, lo, n.value], [n.right, n.value, hi]);
  }
  return true;
}
const kthSchema = z
  .object({ tree: nonemptyBst, k: z.number().int().min(1).max(1000) })
  .strict()
  .refine((d) => d.k <= d.tree.nodes.length);
function kthReference(t: Tree, rank: number): number {
  const by = byId(t),
    stack: number[] = [];
  let current = t.root;
  while (current !== null || stack.length) {
    while (current !== null) {
      stack.push(current);
      current = by.get(current)!.left;
    }
    const n = by.get(stack.pop()!)!;
    if (--rank === 0) return n.value;
    current = n.right;
  }
  throw Error("rank");
}
function catalanDp(n: number): string {
  const counts = Array<bigint>(n + 1).fill(0n);
  counts[0] = 1n;
  for (let i = 1; i <= n; i++)
    for (let left = 0; left < i; left++)
      counts[i]! += counts[left]! * counts[i - left - 1]!;
  return String(counts[n]);
}
function catalanOracle(n: number): string {
  let c = 1n;
  for (let i = 0; i < n; i++) c = (c * BigInt(2 * (2 * i + 1))) / BigInt(i + 2);
  return String(c);
}
const countSchema = z.object({ n: z.number().int().min(0).max(1000) }).strict();
const bstForestSchema = z
  .object({ n: z.number().int().min(0).max(7) })
  .strict();
function bstForestReference(n: number): string[] {
  const memo = new Map<string, string[]>();
  function all(lo: number, hi: number): string[] {
    if (lo > hi) return ["#"];
    const key = `${lo}:${hi}`;
    if (memo.has(key)) return memo.get(key)!;
    const out: string[] = [];
    for (let root = lo; root <= hi; root++)
      for (const left of all(lo, root - 1))
        for (const right of all(root + 1, hi))
          out.push(`${root},${left},${right}`);
    memo.set(key, out);
    return out;
  }
  return all(1, n);
}
function bstForestOracle(n: number): string[] {
  const results = new Set<string>();
  function permutations(remaining: number[], chosen: number[]) {
    if (!remaining.length) {
      results.add(preorderTokens(makeBst(chosen)));
      return;
    }
    for (let i = 0; i < remaining.length; i++)
      permutations(
        remaining.filter((_, j) => i !== j),
        [...chosen, remaining[i]!],
      );
  }
  permutations(
    Array.from({ length: n }, (_, i) => i + 1),
    [],
  );
  return [...results].sort();
}
const digitTree = treeSchema.refine((t) =>
  t.nodes.every((n) => n.value >= 0 && n.value <= 9),
);
const digitSchema = z.object({ tree: digitTree }).strict();
function pathNumbers(t: Tree): string {
  const by = byId(t),
    stack: [number | null, bigint][] = [[t.root, 0n]];
  let sum = 0n;
  while (stack.length) {
    const [current, prefix] = stack.pop()!;
    if (current === null) continue;
    const n = by.get(current)!,
      next = prefix * 10n + BigInt(n.value);
    if (n.left === null && n.right === null) sum += next;
    else stack.push([n.left, next], [n.right, next]);
  }
  return String(sum);
}
function pathNumberOracle(t: Tree): string {
  const by = byId(t),
    parents = new Map<number, number>();
  for (const n of t.nodes)
    for (const c of [n.left, n.right]) if (c !== null) parents.set(c, n.id);
  let sum = 0n;
  for (const leaf of t.nodes.filter(
    (n) => n.left === null && n.right === null,
  )) {
    const digits = [String(leaf.value)];
    let current = leaf.id;
    while (parents.has(current)) {
      current = parents.get(current)!;
      digits.push(String(by.get(current)!.value));
    }
    sum += BigInt(digits.reverse().join(""));
  }
  return String(sum);
}
function robberReference(t: Tree): number {
  const by = byId(t);
  function visit(current: number | null): [number, number] {
    if (current === null) return [0, 0];
    const n = by.get(current)!,
      left = visit(n.left),
      right = visit(n.right);
    return [
      Math.max(...left) + Math.max(...right),
      n.value + left[0] + right[0],
    ];
  }
  return Math.max(...visit(t.root));
}
function robberOracle(t: Tree): number {
  const by = byId(t),
    cache = new Map<string, number>();
  function best(current: number | null, parentChosen: boolean): number {
    if (current === null) return 0;
    const key = `${current}:${parentChosen}`;
    if (cache.has(key)) return cache.get(key)!;
    const n = by.get(current)!,
      skip = best(n.left, false) + best(n.right, false),
      take = parentChosen
        ? -Infinity
        : n.value + best(n.left, true) + best(n.right, true),
      answer = Math.max(skip, take);
    cache.set(key, answer);
    return answer;
  }
  return best(t.root, false);
}
const robberSchema = z
  .object({
    tree: treeSchema.refine((t) => t.nodes.every((n) => n.value >= 0)),
  })
  .strict();
const flipSchema = z.object({ a: treeSchema, b: treeSchema }).strict();
function flipReference(a: Tree, b: Tree): boolean {
  const intern = new Map<string, number>();
  function code(t: Tree): number {
    const by = byId(t);
    function visit(current: number | null): number {
      if (current === null) return 0;
      const n = by.get(current)!,
        x = visit(n.left),
        y = visit(n.right),
        key = `${n.value}|${Math.min(x, y)}|${Math.max(x, y)}`;
      if (!intern.has(key)) intern.set(key, intern.size + 1);
      return intern.get(key)!;
    }
    return visit(t.root);
  }
  return code(a) === code(b);
}
function flipOracle(a: Tree, b: Tree): boolean {
  const aa = byId(a),
    bb = byId(b),
    cache = new Map<string, boolean>();
  function eq(x: number | null, y: number | null): boolean {
    if (x === null || y === null) return x === y;
    const key = `${x}:${y}`;
    if (cache.has(key)) return cache.get(key)!;
    const u = aa.get(x)!,
      v = bb.get(y)!,
      result =
        u.value === v.value &&
        ((eq(u.left, v.left) && eq(u.right, v.right)) ||
          (eq(u.left, v.right) && eq(u.right, v.left)));
    cache.set(key, result);
    return result;
  }
  return eq(a.root, b.root);
}
type LockOp = { op: "lock" | "unlock" | "upgrade"; node: number; user: number };
const lockingSchema = z
  .object({
    parent: z.array(z.number().int().min(-1).max(999)).min(1).max(1000),
    operations: z
      .array(
        z
          .object({
            op: z.enum(["lock", "unlock", "upgrade"]),
            node: id,
            user: z.number().int().min(1).max(1_000_000),
          })
          .strict(),
      )
      .max(1000),
  })
  .strict()
  .refine((d) => {
    if (
      d.parent[0] !== -1 ||
      d.operations.some((o) => o.node >= d.parent.length)
    )
      return false;
    for (let i = 1; i < d.parent.length; i++) {
      if (d.parent[i]! < 0 || d.parent[i]! >= d.parent.length) return false;
      const seen = new Set<number>();
      let current = i;
      while (current !== 0) {
        if (seen.has(current)) return false;
        seen.add(current);
        current = d.parent[current]!;
        if (current < 0 || current >= d.parent.length) return false;
      }
    }
    return true;
  }, "Rooted parent tree and existing operation nodes required");
function lockingReference(parent: number[], operations: LockOp[]): boolean[] {
  const owners = new Map<number, number>(),
    children: number[][] = Array.from({ length: parent.length }, () => []);
  parent.forEach((p, i) => {
    if (p !== -1) children[p]!.push(i);
  });
  return operations.map((o) => {
    if (o.op === "lock") {
      if (owners.has(o.node)) return false;
      owners.set(o.node, o.user);
      return true;
    }
    if (o.op === "unlock") {
      if (owners.get(o.node) !== o.user) return false;
      owners.delete(o.node);
      return true;
    }
    for (let current = o.node; current !== -1; current = parent[current]!)
      if (owners.has(current)) return false;
    const stack = [...children[o.node]!],
      locked: number[] = [];
    while (stack.length) {
      const current = stack.pop()!;
      if (owners.has(current)) locked.push(current);
      stack.push(...children[current]!);
    }
    if (!locked.length) return false;
    for (const current of locked) owners.delete(current);
    owners.set(o.node, o.user);
    return true;
  });
}
function lockingOracle(parent: number[], operations: LockOp[]): boolean[] {
  const owners = Array<number | null>(parent.length).fill(null);
  const isAncestor = (ancestor: number, descendant: number) => {
    let current = parent[descendant]!;
    while (current !== -1) {
      if (current === ancestor) return true;
      current = parent[current]!;
    }
    return false;
  };
  const output: boolean[] = [];
  for (const o of operations) {
    if (o.op === "lock") {
      output.push(owners[o.node] === null);
      if (owners[o.node] === null) owners[o.node] = o.user;
    } else if (o.op === "unlock") {
      const ok = owners[o.node] === o.user;
      output.push(ok);
      if (ok) owners[o.node] = null;
    } else {
      const locked = owners.flatMap((owner, i) => (owner !== null ? [i] : [])),
        descendants = locked.filter((i) => isAncestor(o.node, i)),
        ok =
          owners[o.node] === null &&
          !locked.some((i) => isAncestor(i, o.node)) &&
          descendants.length > 0;
      output.push(ok);
      if (ok) {
        for (const i of descendants) owners[i] = null;
        owners[o.node] = o.user;
      }
    }
  }
  return output;
}
const fullSchema = z.object({ n: z.number().int().min(1).max(15) }).strict();
function fullReference(n: number): string[] {
  const memo = new Map<number, string[]>();
  function all(count: number): string[] {
    if (count === 1) return ["0,#,#"];
    if (count % 2 === 0) return [];
    if (memo.has(count)) return memo.get(count)!;
    const out: string[] = [];
    for (let left = 1; left < count; left += 2)
      for (const a of all(left))
        for (const b of all(count - left - 1)) out.push(`0,${a},${b}`);
    memo.set(count, out);
    return out;
  }
  return all(n);
}
function fullOracle(n: number): string[] {
  // Expand one leaf into an internal node at every location, deduplicating each generation.
  let shapes = new Set(["0,#,#"]);
  if (n % 2 === 0) return [];
  for (let count = 1; count < n; count += 2) {
    const next = new Set<string>();
    for (const shape of shapes) {
      const tokens = shape.split(",");
      for (let i = 0; i + 2 < tokens.length; i++)
        if (tokens[i] === "0" && tokens[i + 1] === "#" && tokens[i + 2] === "#")
          next.add(
            [
              ...tokens.slice(0, i),
              "0",
              "0",
              "#",
              "#",
              "0",
              "#",
              "#",
              ...tokens.slice(i + 3),
            ].join(","),
          );
    }
    shapes = next;
  }
  return [...shapes].sort();
}
function bottomLeft(t: Tree): number {
  const by = byId(t),
    queue = [t.root!];
  let answer = 0;
  for (let begin = 0; begin < queue.length;) {
    const end = queue.length;
    answer = by.get(queue[begin]!)!.value;
    for (; begin < end; begin++) {
      const n = by.get(queue[begin]!)!;
      if (n.left !== null) queue.push(n.left);
      if (n.right !== null) queue.push(n.right);
    }
  }
  return answer;
}
function bottomOracle(t: Tree): number {
  const by = byId(t);
  let deepest = -1,
    answer = 0;
  function visit(current: number | null, depth: number) {
    if (current === null) return;
    const n = by.get(current)!;
    if (depth > deepest) {
      deepest = depth;
      answer = n.value;
    }
    visit(n.left, depth + 1);
    visit(n.right, depth + 1);
  }
  visit(t.root, 0);
  return answer;
}
const trimSchema = z
  .object({ tree: bstSchema, low: value, high: value })
  .strict()
  .refine((d) => d.low <= d.high);
function trimReference(t: Tree, low: number, high: number): Tree {
  const by = byId(t),
    nodes: Node[] = [];
  function trim(current: number | null): number | null {
    if (current === null) return null;
    const n = by.get(current)!;
    if (n.value < low) return trim(n.right);
    if (n.value > high) return trim(n.left);
    const left = trim(n.left),
      right = trim(n.right);
    nodes.push({ ...n, left, right });
    return n.id;
  }
  const root = trim(t.root);
  return { root, nodes };
}
function trimOracle(t: Tree, low: number, high: number): Tree {
  const by = byId(t);
  function surviving(current: number | null): number | null {
    while (current !== null) {
      const n = by.get(current)!;
      if (n.value < low) current = n.right;
      else if (n.value > high) current = n.left;
      else return current;
    }
    return null;
  }
  const nodes = t.nodes
    .filter((n) => n.value >= low && n.value <= high)
    .map((n) => ({ ...n, left: surviving(n.left), right: surviving(n.right) }))
    .sort((a, b) => a.id - b.id);
  return { root: surviving(t.root), nodes };
}
const iteratorSchema = z
  .object({
    tree: bstSchema,
    operations: z.array(z.enum(["next", "hasNext"])).max(1000),
  })
  .strict();
function iteratorReference(t: Tree, operations: ("next" | "hasNext")[]): Json {
  const by = byId(t),
    stack: number[] = [];
  function pushLeft(current: number | null) {
    while (current !== null) {
      stack.push(current);
      current = by.get(current)!.left;
    }
  }
  pushLeft(t.root);
  return operations.map((op) => {
    if (op === "hasNext") return stack.length > 0;
    if (!stack.length) return null;
    const n = by.get(stack.pop()!)!;
    pushLeft(n.right);
    return n.value;
  });
}
function iteratorOracle(t: Tree, operations: ("next" | "hasNext")[]): Json {
  const values = [...t.nodes.map((n) => n.value)].sort((a, b) => a - b);
  let cursor = 0;
  return operations.map((op) =>
    op === "hasNext"
      ? cursor < values.length
      : cursor < values.length
        ? values[cursor++]!
        : null,
  );
}
const greaterSchema = z.object({ tree: bstSchema }).strict();
function greaterReference(t: Tree): Json {
  const by = byId(t),
    sums = new Map<number, number>();
  let total = 0;
  function visit(current: number | null) {
    if (current === null) return;
    const n = by.get(current)!;
    visit(n.right);
    total += n.value;
    sums.set(n.id, total);
    visit(n.left);
  }
  visit(t.root);
  return [...sums].sort((a, b) => a[0] - b[0]);
}
function greaterOracle(t: Tree): Json {
  return [...t.nodes]
    .sort((a, b) => a.id - b.id)
    .map((n) => [
      n.id,
      t.nodes.reduce(
        (sum, other) => sum + (other.value >= n.value ? other.value : 0),
        0,
      ),
    ]);
}
function maxPathReference(t: Tree): number {
  const by = byId(t);
  let best = -Infinity;
  function gain(current: number | null): number {
    if (current === null) return 0;
    const n = by.get(current)!,
      left = Math.max(0, gain(n.left)),
      right = Math.max(0, gain(n.right));
    best = Math.max(best, n.value + left + right);
    return n.value + Math.max(left, right);
  }
  gain(t.root);
  return best;
}
function maxPathOracle(t: Tree): number {
  const edges = new Map<number, number[]>(),
    by = byId(t);
  for (const n of t.nodes) edges.set(n.id, []);
  for (const n of t.nodes)
    for (const c of [n.left, n.right])
      if (c !== null) {
        edges.get(n.id)!.push(c);
        edges.get(c)!.push(n.id);
      }
  let best = -Infinity;
  for (const start of t.nodes) {
    const stack: [number, number | null, number][] = [
      [start.id, null, start.value],
    ];
    while (stack.length) {
      const [current, previous, sum] = stack.pop()!;
      best = Math.max(best, sum);
      for (const next of edges.get(current)!)
        if (next !== previous)
          stack.push([next, current, sum + by.get(next)!.value]);
    }
  }
  return best;
}
const codecSchema = z.union([
  z.object({ op: z.literal("encode"), tree: treeSchema }).strict(),
  z
    .object({ op: z.literal("decode"), encoded: z.string().max(20003) })
    .strict(),
  z.object({ op: z.literal("roundtrip"), tree: treeSchema }).strict(),
]);
const numberToken = /^(?:0|-?[1-9][0-9]*)$/;
function decodeReference(encoded: string): Tree | null {
  if (!encoded.startsWith("T1|")) return null;
  const tokens = encoded.slice(3).split(","),
    nodes: Node[] = [];
  const slots: { parent: Node | null; side: "left" | "right" }[] = [
    { parent: null, side: "left" },
  ];
  let root: number | null = null;
  for (const token of tokens) {
    const slot = slots.pop();
    if (!slot) return null;
    if (token === "#") continue;
    if (!numberToken.test(token)) return null;
    const v = Number(token);
    if (
      !Number.isInteger(v) ||
      Math.abs(v) > 1_000_000 ||
      nodes.length === 1000
    )
      return null;
    const n: Node = { id: nodes.length, value: v, left: null, right: null };
    nodes.push(n);
    if (slot.parent) slot.parent[slot.side] = n.id;
    else root = n.id;
    slots.push({ parent: n, side: "right" }, { parent: n, side: "left" });
  }
  return slots.length ? null : { root, nodes };
}
function decodeOracle(encoded: string): Tree | null {
  if (encoded.slice(0, 3) !== "T1|") return null;
  const tokens = encoded.slice(3).split(",");
  let cursor = 0;
  const nodes: Node[] = [];
  function read(): number | null {
    const token = tokens[cursor++];
    if (token === "#") return null;
    if (token === undefined || !numberToken.test(token)) throw Error("token");
    const v = Number(token);
    if (!Number.isInteger(v) || Math.abs(v) > 1_000_000 || nodes.length >= 1000)
      throw Error("range");
    const n: Node = { id: nodes.length, value: v, left: null, right: null };
    nodes.push(n);
    n.left = read();
    n.right = read();
    return n.id;
  }
  try {
    const root = read();
    if (cursor !== tokens.length) return null;
    return { root, nodes };
  } catch {
    return null;
  }
}
function encodeOracle(t: Tree): string {
  const by = byId(t);
  function visit(current: number | null): string {
    if (current === null) return "#";
    const n = by.get(current)!;
    return `${n.value},${visit(n.left)},${visit(n.right)}`;
  }
  return "T1|" + visit(t.root);
}
function codecReference(d: z.infer<typeof codecSchema>): Json {
  if (d.op === "decode") {
    const tree = decodeReference(d.encoded);
    return tree ? { ok: true, tree } : { ok: false, error: "INVALID_ENCODING" };
  }
  const encoded = "T1|" + preorderTokens(d.tree);
  return d.op === "encode"
    ? { ok: true, encoded }
    : { ok: true, encoded, tree: decodeReference(encoded)! };
}
function codecOracle(d: z.infer<typeof codecSchema>): Json {
  if (d.op === "decode") {
    const tree = decodeOracle(d.encoded);
    return tree ? { ok: true, tree } : { ok: false, error: "INVALID_ENCODING" };
  }
  const encoded = encodeOracle(d.tree);
  return d.op === "encode"
    ? { ok: true, encoded }
    : { ok: true, encoded, tree: decodeOracle(encoded)! };
}
const randomTreeInput = (r: AuthorRandom) => ({ tree: randomTree(r) });
const randomOperations = (r: AuthorRandom, max: number) =>
  Array.from({ length: r.int(0, 45) }, () => ({
    op: ["lock", "unlock", "upgrade"][r.int(0, 2)] as LockOp["op"],
    node: r.int(0, max - 1),
    user: r.int(1, 3),
  }));

export const treesBKits = [
  k(
    "find-duplicate-subtrees",
    treeInput,
    (d) => duplicateReference(d.tree),
    (d) => duplicateOracle(d.tree),
    (d) => {
      const counts = new Map<number, number[]>();
      for (const n of d.tree.nodes)
        counts.set(n.value, [...(counts.get(n.value) ?? []), n.id]);
      return [...counts.values()]
        .filter((g) => g.length > 1)
        .map((g) => Math.min(...g))
        .sort((a, b) => a - b);
    },
    randomTreeInput,
    { tree: complete() },
  ),
  k(
    "check-completeness-of-a-binary-tree",
    treeInput,
    (d) => completeness(d.tree),
    (d) => completeOracle(d.tree),
    (d) => d.tree.nodes.every((n) => n.right === null || n.left !== null),
    randomTreeInput,
    { tree: complete() },
  ),
  k(
    "construct-binary-tree-from-inorder-and-postorder-traversal",
    inPostSchema,
    (d) => construct(d, true),
    (d) => constructOracle(d, true),
    (d) => {
      const t = construct(d, true);
      return {
        ...t,
        nodes: t.nodes.map((n) => ({ ...n, left: n.right, right: n.left })),
      };
    },
    (r) =>
      randomTraversals(r, true) as { inorder: number[]; postorder: number[] },
    {
      inorder: Array.from({ length: 1000 }, (_, i) => i),
      postorder: Array.from({ length: 1000 }, (_, i) => 999 - i),
    },
  ),
  k(
    "maximum-width-of-binary-tree",
    treeInput,
    (d) => width(d.tree),
    (d) => widthOracle(d.tree),
    (d) => {
      const by = byId(d.tree);
      let level = d.tree.root === null ? [] : [d.tree.root],
        best = 0;
      while (level.length) {
        best = Math.max(best, level.length);
        level = level.flatMap((i) =>
          [by.get(i)!.left, by.get(i)!.right].filter(
            (c): c is number => c !== null,
          ),
        );
      }
      return String(best);
    },
    randomTreeInput,
    {
      tree: {
        root: 0,
        nodes: [
          { id: 0, value: 1, left: 1, right: 500 },
          ...Array.from({ length: 499 }, (_, i) => ({
            id: i + 1,
            value: 1,
            left: i < 498 ? i + 2 : null,
            right: null,
          })),
          ...Array.from({ length: 500 }, (_, i) => ({
            id: i + 500,
            value: 1,
            left: null,
            right: i < 499 ? i + 501 : null,
          })),
        ],
      },
    },
  ),
  k(
    "time-needed-to-inform-all-employees",
    managerSchema,
    informReference,
    informOracle,
    (d) => d.informTime.reduce((a, b) => a + b, 0),
    randomManagers,
    {
      head: 0,
      manager: Array.from({ length: 1000 }, (_, i) => i - 1),
      informTime: Array.from({ length: 1000 }, (_, i) =>
        i === 999 ? 0 : 1_000_000,
      ),
    },
  ),
  k(
    "count-good-nodes-in-binary-tree",
    treeInput,
    (d) => goodReference(d.tree),
    (d) => goodOracle(d.tree),
    (d) =>
      d.tree.nodes.filter(
        (n) =>
          n.value >=
          (d.tree.root === null
            ? Infinity
            : byId(d.tree).get(d.tree.root)!.value),
      ).length,
    randomTreeInput,
    { tree: chain() },
  ),
  k(
    "validate-binary-search-tree",
    treeInput,
    (d) => validateBounds(d.tree),
    (d) => isBst(d.tree),
    (d) => {
      const by = byId(d.tree);
      return d.tree.nodes.every(
        (n) =>
          (n.left === null || by.get(n.left)!.value < n.value) &&
          (n.right === null || by.get(n.right)!.value > n.value),
      );
    },
    (r) => ({ tree: r.int(0, 1) ? randomBst(r) : randomTree(r) }),
    { tree: chain() },
  ),
  k(
    "kth-smallest-element-in-a-bst",
    kthSchema,
    (d) => kthReference(d.tree, d.k),
    (d) => [...d.tree.nodes].sort((a, b) => a.value - b.value)[d.k - 1]!.value,
    (d) =>
      [...d.tree.nodes].sort((a, b) => a.value - b.value)[
        Math.min(d.k, d.tree.nodes.length - 1)
      ]!.value,
    (r) => {
      const tree = randomBst(r, true);
      return { tree, k: r.int(1, tree.nodes.length) };
    },
    { tree: chain(), k: 1000 },
  ),
  k(
    "construct-binary-tree-from-preorder-and-inorder-traversal",
    preInSchema,
    (d) => construct(d),
    (d) => constructOracle(d),
    (d) => {
      const t = construct(d);
      return {
        ...t,
        nodes: t.nodes.map((n) => ({ ...n, left: n.right, right: n.left })),
      };
    },
    (r) =>
      randomTraversals(r, false) as { preorder: number[]; inorder: number[] },
    {
      preorder: Array.from({ length: 1000 }, (_, i) => i),
      inorder: Array.from({ length: 1000 }, (_, i) => i),
    },
  ),
  k(
    "unique-binary-search-trees",
    countSchema,
    (d) => catalanDp(d.n),
    (d) => catalanOracle(d.n),
    (d) => String(2n ** BigInt(d.n)),
    (r) => ({ n: r.int(0, 40) }),
    { n: 1000 },
  ),
  k(
    "unique-binary-search-trees-ii",
    bstForestSchema,
    (d) => bstForestReference(d.n),
    (d) => bstForestOracle(d.n),
    (d) => [
      preorderTokens(makeBst(Array.from({ length: d.n }, (_, i) => i + 1))),
    ],
    (r) => ({ n: r.int(0, 7) }),
    { n: 7 },
  ),
  k(
    "sum-root-to-leaf-numbers",
    digitSchema,
    (d) => pathNumbers(d.tree),
    (d) => pathNumberOracle(d.tree),
    (d) => String(d.tree.nodes.reduce((s, n) => s + n.value, 0)),
    (r) => ({ tree: randomTree(r, 18, true) }),
    { tree: chain(1000, true) },
  ),
  k(
    "house-robber-iii",
    robberSchema,
    (d) => robberReference(d.tree),
    (d) => robberOracle(d.tree),
    (d) => {
      const by = byId(d.tree),
        sums = [0, 0];
      function visit(current: number | null, depth: number) {
        if (current === null) return;
        const n = by.get(current)!;
        sums[depth % 2]! += n.value;
        visit(n.left, depth + 1);
        visit(n.right, depth + 1);
      }
      visit(d.tree.root, 0);
      return Math.max(...sums);
    },
    (r) => {
      const tree = randomTree(r);
      tree.nodes.forEach((n) => {
        n.value = Math.abs(n.value);
      });
      return { tree };
    },
    {
      tree: {
        ...complete(),
        nodes: complete().nodes.map((n) => ({
          ...n,
          value: Math.abs(n.value),
        })),
      },
    },
  ),
  k(
    "flip-equivalent-binary-trees",
    flipSchema,
    (d) => flipReference(d.a, d.b),
    (d) => flipOracle(d.a, d.b),
    (d) => preorderTokens(d.a) === preorderTokens(d.b),
    (r) => {
      const a = randomTree(r),
        b = r.int(0, 1) ? structuredClone(a) : randomTree(r);
      b.nodes.forEach((n) => {
        if (r.int(0, 1)) [n.left, n.right] = [n.right, n.left];
      });
      return { a, b };
    },
    {
      a: complete(),
      b: {
        ...complete(),
        nodes: complete().nodes.map((n) => ({
          ...n,
          left: n.right,
          right: n.left,
        })),
      },
    },
  ),
  k(
    "operations-on-tree",
    lockingSchema,
    (d) => lockingReference(d.parent, d.operations),
    (d) => lockingOracle(d.parent, d.operations),
    (d) => {
      const owners = new Map<number, number>();
      return d.operations.map((o) => {
        if (o.op === "unlock") {
          if (!owners.has(o.node)) return false;
          owners.delete(o.node);
          return true;
        }
        if (o.op === "lock") {
          if (owners.has(o.node)) return false;
          owners.set(o.node, o.user);
          return true;
        }
        if (owners.has(o.node) || !owners.size) return false;
        owners.clear();
        owners.set(o.node, o.user);
        return true;
      });
    },
    (r) => {
      const parent = randomManagers(r).manager;
      return { parent, operations: randomOperations(r, parent.length) };
    },
    {
      parent: Array.from({ length: 1000 }, (_, i) => i - 1),
      operations: Array.from({ length: 1000 }, (_, i) =>
        i % 2 === 0
          ? { op: "lock" as const, node: 999, user: 1 }
          : { op: "upgrade" as const, node: 998 - Math.floor(i / 2), user: 2 },
      ),
    },
  ),
  k(
    "all-possible-full-binary-trees",
    fullSchema,
    (d) => fullReference(d.n),
    (d) => fullOracle(d.n),
    (d) => (d.n % 2 === 0 ? [] : fullReference(d.n).slice(0, 1)),
    (r) => ({ n: r.int(1, 15) }),
    { n: 15 },
  ),
  k(
    "find-bottom-left-tree-value",
    nonemptyInput,
    (d) => bottomLeft(d.tree),
    (d) => bottomOracle(d.tree),
    (d) => Math.min(...d.tree.nodes.map((n) => n.value)),
    (r) => ({ tree: randomTree(r, 18, false, true) }),
    { tree: complete() },
  ),
  k(
    "trim-a-binary-search-tree",
    trimSchema,
    (d) => trimReference(d.tree, d.low, d.high),
    (d) => trimOracle(d.tree, d.low, d.high),
    (d) => {
      const t = trimReference(d.tree, d.low + 1, d.high - 1);
      return t;
    },
    (r) => {
      const a = r.int(-30, 30),
        b = r.int(-30, 30);
      return { tree: randomBst(r), low: Math.min(a, b), high: Math.max(a, b) };
    },
    { tree: chain(), low: -250, high: 250 },
  ),
  k(
    "binary-search-tree-iterator",
    iteratorSchema,
    (d) => iteratorReference(d.tree, d.operations),
    (d) => iteratorOracle(d.tree, d.operations),
    (d) => {
      const a = inorder(d.tree);
      let cursor = 0;
      return d.operations.map((op) =>
        op === "hasNext"
          ? cursor++ < a.length
          : cursor < a.length
            ? a[cursor++]!
            : null,
      );
    },
    (r) => ({
      tree: randomBst(r),
      operations: Array.from({ length: r.int(0, 45) }, () =>
        r.int(0, 1) ? ("next" as const) : ("hasNext" as const),
      ),
    }),
    {
      tree: chain(),
      operations: Array.from({ length: 1000 }, (_, i) =>
        i % 2 ? ("next" as const) : ("hasNext" as const),
      ),
    },
  ),
  k(
    "convert-bst-to-greater-tree",
    greaterSchema,
    (d) => greaterReference(d.tree),
    (d) => greaterOracle(d.tree),
    (d) => {
      const a = [...d.tree.nodes].sort((x, y) => x.value - y.value);
      let sum = 0;
      const pairs = a.map((n) => {
        sum += n.value;
        return [n.id, sum];
      });
      return pairs.sort((x, y) => x[0]! - y[0]!);
    },
    (r) => ({ tree: randomBst(r) }),
    { tree: chain() },
  ),
  k(
    "binary-tree-maximum-path-sum",
    nonemptyInput,
    (d) => maxPathReference(d.tree),
    (d) => maxPathOracle(d.tree),
    (d) => Math.max(0, maxPathReference(d.tree)),
    (r) => ({ tree: randomTree(r, 18, false, true) }),
    { tree: chain() },
  ),
  k(
    "serialize-and-deserialize-binary-tree",
    codecSchema,
    codecReference,
    codecOracle,
    (d): Json =>
      d.op === "decode"
        ? { ok: true, tree: emptyTree() }
        : { ok: true, encoded: JSON.stringify(d.tree) },
    (r) => {
      const mode = r.int(0, 3);
      if (mode === 0)
        return {
          op: "decode" as const,
          encoded: [
            "T1|",
            "T1|01,#,#",
            "T1|1,#",
            "T1|#,#",
            "T1|1000001,#,#",
            "T1|1,#,#,",
            "T1|+1,#,#",
            "T1|1, #,#",
            "T1|-0,#,#",
            "T2|#",
          ][r.int(0, 9)]!,
        };
      const tree = randomTree(r, 3);
      return mode === 1
        ? { op: "decode" as const, encoded: "T1|" + preorderTokens(tree) }
        : {
            op: mode === 2 ? ("encode" as const) : ("roundtrip" as const),
            tree,
          };
    },
    { op: "roundtrip" as const, tree: chain() },
  ),
];
