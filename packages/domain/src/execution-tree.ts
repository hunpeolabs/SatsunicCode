// Trusted grading of bounded flat binary trees. Traversals are iterative even for chains.
export type FlatTreeNode = {
  id: number;
  value: number;
  left: number | null;
  right: number | null;
};
export type ValidatedFlatTree = {
  root: number | null;
  nodes: Map<number, FlatTreeNode>;
  preorder: number[];
  postorder: number[];
};
const integer = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= low &&
  value <= high;
function record(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  return (
    Reflect.ownKeys(value).length === keys.length &&
    keys.every(
      (key) =>
        descriptors[key]?.enumerable &&
        Object.hasOwn(descriptors[key]!, "value"),
    )
  );
}
function dense(value: unknown, maximum: number): value is unknown[] {
  if (!Array.isArray(value) || value.length > maximum) return false;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const enumerable = Object.keys(value);
  return (
    enumerable.length === value.length &&
    enumerable.every(
      (key, i) =>
        key === String(i) &&
        descriptors[key]?.enumerable &&
        Object.hasOwn(descriptors[key]!, "value"),
    )
  );
}
export function validateFlatTree(
  value: unknown,
): ValidatedFlatTree | undefined {
  if (!record(value, ["root", "nodes"]) || !dense(value.nodes, 1000)) return;
  const root = value.root;
  const id = (v: unknown): v is number => integer(v, 0, 999);
  if (root !== null && !id(root)) return;
  if ((root === null) !== (value.nodes.length === 0)) return;
  const nodes = new Map<number, FlatTreeNode>(),
    parents = new Map<number, number>();
  for (const raw of value.nodes) {
    if (
      !record(raw, ["id", "value", "left", "right"]) ||
      !id(raw.id) ||
      !integer(raw.value, -1_000_000, 1_000_000) ||
      (raw.left !== null && !id(raw.left)) ||
      (raw.right !== null && !id(raw.right)) ||
      nodes.has(raw.id)
    )
      return;
    nodes.set(raw.id, {
      id: raw.id,
      value: raw.value,
      left: raw.left,
      right: raw.right,
    });
  }
  if (root !== null && !nodes.has(root)) return;
  for (const node of nodes.values())
    for (const child of [node.left, node.right]) {
      if (child === null) continue;
      if (!nodes.has(child)) return;
      parents.set(child, (parents.get(child) ?? 0) + 1);
      if (parents.get(child)! > 1) return;
    }
  for (const node of nodes.values())
    if ((parents.get(node.id) ?? 0) !== (node.id === root ? 0 : 1)) return;
  const preorder: number[] = [],
    visited = new Set<number>(),
    pending = root === null ? [] : [root];
  while (pending.length) {
    const current = pending.pop()!;
    if (visited.has(current)) return;
    visited.add(current);
    preorder.push(current);
    const node = nodes.get(current)!;
    if (node.right !== null) pending.push(node.right);
    if (node.left !== null) pending.push(node.left);
  }
  if (visited.size !== nodes.size) return;
  // Reversed preorder is a valid children-before-parent order.
  return { root, nodes, preorder, postorder: [...preorder].reverse() };
}
function bstValues(tree: ValidatedFlatTree): number[] | undefined {
  const values: number[] = [],
    stack: number[] = [];
  let current = tree.root;
  while (current !== null || stack.length) {
    while (current !== null) {
      stack.push(current);
      current = tree.nodes.get(current)!.left;
    }
    const node = tree.nodes.get(stack.pop()!)!;
    if (values.length && values[values.length - 1]! >= node.value) return;
    values.push(node.value);
    current = node.right;
  }
  return values;
}
function signatureIds(
  tree: ValidatedFlatTree,
  pool: Map<string, number>,
): Map<number, number> {
  const result = new Map<number, number>();
  for (const id of tree.postorder) {
    const node = tree.nodes.get(id)!;
    const key = JSON.stringify([
      node.value,
      node.left === null ? 0 : result.get(node.left),
      node.right === null ? 0 : result.get(node.right),
    ]);
    if (!pool.has(key)) pool.set(key, pool.size + 1);
    result.set(id, pool.get(key)!);
  }
  return result;
}
const sameValues = (a: number[], b: number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export function validTreeAlternative(
  policy: string,
  input: unknown,
  expected: unknown,
  actual: unknown,
): boolean {
  if (policy === "tree-encoding-set-v1") {
    // Expected encodings are independently generated, canonical trusted fixtures.
    if (
      !dense(expected, 429) ||
      !dense(actual, 429) ||
      expected.length !== actual.length ||
      expected.some((v) => typeof v !== "string") ||
      actual.some((v) => typeof v !== "string")
    )
      return false;
    const wanted = new Set(expected),
      received = new Set(actual);
    return (
      wanted.size === expected.length &&
      received.size === actual.length &&
      actual.every((v) => wanted.has(v))
    );
  }
  if (policy === "duplicate-subtree-roots-v1") {
    if (!record(input, ["tree"]) || !dense(actual, 1000)) return false;
    const tree = validateFlatTree(input.tree);
    if (!tree) return false;
    const signatures = signatureIds(tree, new Map()),
      counts = new Map<number, number>();
    for (const signature of signatures.values())
      counts.set(signature, (counts.get(signature) ?? 0) + 1);
    const repeated = new Set(
      [...counts]
        .filter(([, count]) => count > 1)
        .map(([signature]) => signature),
    );
    const selected = new Set<number>();
    for (const id of actual) {
      if (!integer(id, 0, 999) || !signatures.has(id)) return false;
      const signature = signatures.get(id)!;
      if (!repeated.has(signature) || selected.has(signature)) return false;
      selected.add(signature);
    }
    return selected.size === repeated.size;
  }
  const tree = validateFlatTree(actual);
  if (!tree) return false;
  if (
    policy === "binary-tree-equivalent-v1" ||
    policy === "binary-tree-preserved-ids-v1"
  ) {
    const wanted = validateFlatTree(expected);
    if (!wanted || tree.nodes.size !== wanted.nodes.size) return false;
    if (policy === "binary-tree-preserved-ids-v1") {
      return (
        tree.root === wanted.root &&
        [...tree.nodes.values()].every((node) => {
          const other = wanted.nodes.get(node.id);
          return (
            other?.value === node.value &&
            other.left === node.left &&
            other.right === node.right
          );
        })
      );
    }
    if (tree.root === null || wanted.root === null)
      return tree.root === wanted.root;
    const pool = new Map<string, number>();
    return (
      signatureIds(tree, pool).get(tree.root) ===
      signatureIds(wanted, pool).get(wanted.root)
    );
  }
  let wantedValues: number[];
  if (policy === "balanced-bst-from-sorted-v1") {
    if (
      !record(input, ["values"]) ||
      !dense(input.values, 1000) ||
      !input.values.every((v) => integer(v, -1_000_000, 1_000_000))
    )
      return false;
    wantedValues = input.values as number[];
    if (wantedValues.some((v, i) => i > 0 && wantedValues[i - 1]! >= v))
      return false;
    const heights = new Map<number, number>();
    for (const id of tree.postorder) {
      const node = tree.nodes.get(id)!,
        left = node.left === null ? 0 : heights.get(node.left)!,
        right = node.right === null ? 0 : heights.get(node.right)!;
      if (Math.abs(left - right) > 1) return false;
      heights.set(id, Math.max(left, right) + 1);
    }
  } else if (policy === "bst-delete-v1" || policy === "bst-insert-v1") {
    const field = policy === "bst-delete-v1" ? "key" : "value";
    if (
      !record(input, ["tree", field]) ||
      !integer(input[field], -1_000_000, 1_000_000)
    )
      return false;
    const change = input[field] as number;
    const original = validateFlatTree(input.tree),
      values = original && bstValues(original);
    if (!values) return false;
    if (policy === "bst-delete-v1")
      wantedValues = values.filter((v) => v !== change);
    else {
      if (values.length >= 1000 || values.includes(change)) return false;
      wantedValues = [...values, change].sort((a, b) => a - b);
    }
  } else return false;
  const values = bstValues(tree);
  return values !== undefined && sameValues(values, wantedValues);
}
