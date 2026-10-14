import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";

type Node = { id: number; value: number; next: Node | null };
function nodeArray(values: readonly number[]): Node[] {
  const nodes: Node[] = values.map((value, id) => ({ id, value, next: null }));
  for (let i = 0; i + 1 < nodes.length; i++) nodes[i]!.next = nodes[i + 1]!;
  return nodes;
}
const chain = (values: readonly number[]) => nodeArray(values)[0] ?? null;
function ids(head: Node | null): number[] {
  const result: number[] = [];
  for (let current = head; current; current = current.next)
    result.push(current.id);
  return result;
}
function vals(head: Node | null): number[] {
  const result: number[] = [];
  for (let current = head; current; current = current.next)
    result.push(current.value);
  return result;
}
function reverse(head: Node | null): Node | null {
  let previous: Node | null = null,
    current = head;
  while (current) {
    const next = current.next;
    current.next = previous;
    previous = current;
    current = next;
  }
  return previous;
}
function merge(a: Node | null, b: Node | null): Node | null {
  const dummy: Node = { id: -1, value: 0, next: null };
  let tail = dummy;
  while (a && b) {
    if (a.value <= b.value) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}
function mergeSort(head: Node | null): Node | null {
  if (!head?.next) return head;
  let slow = head,
    fast = head.next;
  while (fast?.next) {
    slow = slow.next!;
    fast = fast.next.next!;
  }
  const right = slow.next;
  slow.next = null;
  return merge(mergeSort(head), mergeSort(right));
}
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1000);
const sorted = values.refine(
  (a) => a.every((v, i) => i === 0 || a[i - 1]! <= v),
  "List must be nondecreasing",
);
const linear = z.object({ values }).strict();
const nonempty = values.min(1);
const position = z.number().int().min(1).max(1000);
const indices = (values: readonly number[]) => values.map((_, i) => i);
const randomValues = (r: AuthorRandom, max = 20) =>
  Array.from({ length: r.int(0, max) }, () => r.int(-8, 8));
const randomNonempty = (r: AuthorRandom) =>
  Array.from({ length: r.int(1, 20) }, () => r.int(-8, 8));
const ascending = (values: number[]) => [...values].sort((a, b) => a - b);
const pointer = z.number().int().min(0).max(999).nullable();
function pathIndices(
  next: readonly (number | null)[],
  head: number | null,
): number[] | null {
  const seen = new Set<number>(),
    order: number[] = [];
  let current = head;
  while (current !== null) {
    if (current < 0 || current >= next.length || seen.has(current)) return null;
    seen.add(current);
    order.push(current);
    current = next[current]!;
  }
  return order;
}
const intersectionSchema = z
  .object({
    values,
    next: z.array(pointer).max(1000),
    headA: pointer,
    headB: pointer,
  })
  .strict()
  .refine((v) => {
    if (
      v.values.length !== v.next.length ||
      v.next.some((n) => n !== null && n >= v.values.length)
    )
      return false;
    const a = pathIndices(v.next, v.headA),
      b = pathIndices(v.next, v.headB);
    return !!a && !!b && new Set([...a, ...b]).size === v.values.length;
  }, "Acyclic complete head paths and valid IDs required");
const copySchema = z
  .object({
    nodes: z
      .array(
        z.object({ value: integer, next: pointer, random: pointer }).strict(),
      )
      .max(500),
    head: pointer,
  })
  .strict()
  .refine((v) => {
    if (
      v.nodes.some((node) =>
        [node.next, node.random].some((p) => p !== null && p >= v.nodes.length),
      )
    )
      return false;
    const order = pathIndices(
      v.nodes.map((node) => node.next),
      v.head,
    );
    return !!order && order.length === v.nodes.length;
  }, "next must visit every node once; pointer IDs must exist");
const get = z
  .object({ op: z.literal("get"), key: z.number().int().min(0).max(1000) })
  .strict();
const put = z
  .object({
    op: z.literal("put"),
    key: z.number().int().min(0).max(1000),
    value: z.number().int().min(0).max(1_000_000),
  })
  .strict();
const cacheSchema = z
  .object({
    capacity: z.number().int().min(0).max(100),
    operations: z.array(z.union([get, put])).max(1000),
  })
  .strict();
type CacheInput = z.infer<typeof cacheSchema>;
type CacheNode = {
  key: number;
  value: number;
  frequency: number;
  previous: CacheNode | null;
  next: CacheNode | null;
};
type Bucket = { first: CacheNode | null; last: CacheNode | null };
const bucket = (): Bucket => ({ first: null, last: null });
function unlink(list: Bucket, node: CacheNode) {
  if (node.previous) node.previous.next = node.next;
  else list.first = node.next;
  if (node.next) node.next.previous = node.previous;
  else list.last = node.previous;
  node.previous = null;
  node.next = null;
}
function append(list: Bucket, node: CacheNode) {
  node.previous = list.last;
  node.next = null;
  if (list.last) list.last.next = node;
  else list.first = node;
  list.last = node;
}
function lruTrace({ capacity, operations }: CacheInput): (number | null)[] {
  const map = new Map<number, CacheNode>(),
    recent = bucket();
  return operations.map((operation) => {
    const found = map.get(operation.key);
    if (operation.op === "get") {
      if (!found) return -1;
      unlink(recent, found);
      append(recent, found);
      return found.value;
    }
    if (!capacity) return null;
    if (found) {
      found.value = operation.value;
      unlink(recent, found);
      append(recent, found);
      return null;
    }
    if (map.size === capacity) {
      const victim = recent.first!;
      unlink(recent, victim);
      map.delete(victim.key);
    }
    const node: CacheNode = {
      key: operation.key,
      value: operation.value,
      frequency: 1,
      previous: null,
      next: null,
    };
    map.set(node.key, node);
    append(recent, node);
    return null;
  });
}
function lfuTrace({ capacity, operations }: CacheInput): (number | null)[] {
  const entries = new Map<number, CacheNode>(),
    groups = new Map<number, Bucket>();
  let minimum = 0;
  const group = (frequency: number) => {
    let list = groups.get(frequency);
    if (!list) {
      list = bucket();
      groups.set(frequency, list);
    }
    return list;
  };
  const touch = (node: CacheNode) => {
    const old = node.frequency,
      list = groups.get(old)!;
    unlink(list, node);
    if (!list.first) {
      groups.delete(old);
      if (minimum === old) minimum++;
    }
    node.frequency++;
    append(group(node.frequency), node);
  };
  return operations.map((operation) => {
    const found = entries.get(operation.key);
    if (operation.op === "get") {
      if (!found) return -1;
      touch(found);
      return found.value;
    }
    if (!capacity) return null;
    if (found) {
      found.value = operation.value;
      touch(found);
      return null;
    }
    if (entries.size === capacity) {
      const list = groups.get(minimum)!,
        victim = list.first!;
      unlink(list, victim);
      entries.delete(victim.key);
      if (!list.first) groups.delete(minimum);
    }
    const node: CacheNode = {
      key: operation.key,
      value: operation.value,
      frequency: 1,
      previous: null,
      next: null,
    };
    entries.set(node.key, node);
    append(group(1), node);
    minimum = 1;
    return null;
  });
}
function scanCache(
  { capacity, operations }: CacheInput,
  policy: "lfu" | "lru" | "ignore-get",
): (number | null)[] {
  const records: {
    key: number;
    value: number;
    frequency: number;
    time: number;
  }[] = [];
  let clock = 0;
  return operations.map((operation) => {
    clock++;
    const index = records.findIndex((record) => record.key === operation.key),
      found = records[index];
    if (operation.op === "get") {
      if (!found) return -1;
      found.frequency++;
      if (policy !== "ignore-get") found.time = clock;
      return found.value;
    }
    if (!capacity) return null;
    if (found) {
      found.value = operation.value;
      found.frequency++;
      found.time = clock;
      return null;
    }
    if (records.length === capacity) {
      let victim = 0;
      for (let i = 1; i < records.length; i++) {
        const a = records[i]!,
          b = records[victim]!;
        if (
          policy === "lfu"
            ? a.frequency < b.frequency ||
              (a.frequency === b.frequency && a.time < b.time)
            : a.time < b.time
        )
          victim = i;
      }
      records.splice(victim, 1);
    }
    records.push({
      key: operation.key,
      value: operation.value,
      frequency: 1,
      time: clock,
    });
    return null;
  });
}
const randomCache = (r: AuthorRandom): CacheInput => ({
  capacity: r.int(0, 5),
  operations: Array.from({ length: r.int(0, 32) }, () =>
    r.int(0, 2) === 0
      ? { op: "get", key: r.int(0, 7) }
      : { op: "put", key: r.int(0, 7), value: r.int(0, 30) },
  ),
});
const maximumCache: CacheInput = {
  capacity: 50,
  operations: Array.from({ length: 1000 }, (_, i) =>
    i % 3 === 0
      ? { op: "get", key: i % 80 }
      : { op: "put", key: i % 80, value: i },
  ),
};
const index = z.number().int().min(-1000).max(1000),
  storedValue = z.number().int().min(0).max(1_000_000);
const designSchema = z
  .object({
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("get"), index }).strict(),
          z.object({ op: z.literal("addHead"), value: storedValue }).strict(),
          z.object({ op: z.literal("addTail"), value: storedValue }).strict(),
          z
            .object({ op: z.literal("addIndex"), index, value: storedValue })
            .strict(),
          z.object({ op: z.literal("deleteIndex"), index }).strict(),
        ]),
      )
      .max(1000),
  })
  .strict();
const page = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z0-9:/._-]+$/);
const historySchema = z
  .object({
    homepage: page,
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("visit"), url: page }).strict(),
          z
            .object({
              op: z.enum(["back", "forward"]),
              steps: z.number().int().min(0).max(1000),
            })
            .strict(),
        ]),
      )
      .max(500),
  })
  .strict();
const digits = z
  .array(z.number().int().min(0).max(9))
  .min(1)
  .max(1000)
  .refine(
    (a) => a.length === 1 || a.at(-1)! > 0,
    "No redundant most-significant zeros",
  );
const queueSchema = z
  .object({
    capacity: z.number().int().min(1).max(100),
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("enQueue"), value: storedValue }).strict(),
          z
            .object({
              op: z.enum(["deQueue", "Front", "Rear", "isEmpty", "isFull"]),
            })
            .strict(),
        ]),
      )
      .max(1000),
  })
  .strict();
type QueueInput = z.infer<typeof queueSchema>;
function ringTrace(
  { capacity, operations }: QueueInput,
  wasteSlot = false,
): (number | boolean)[] {
  const slots = Array<number>(capacity);
  let front = 0,
    count = 0;
  const usable = capacity - (wasteSlot ? 1 : 0);
  return operations.map((operation) => {
    switch (operation.op) {
      case "enQueue":
        if (count === usable) return false;
        slots[(front + count) % capacity] = operation.value;
        count++;
        return true;
      case "deQueue":
        if (!count) return false;
        front = (front + 1) % capacity;
        count--;
        return true;
      case "Front":
        return count ? slots[front]! : -1;
      case "Rear":
        return count ? slots[(front + count - 1) % capacity]! : -1;
      case "isEmpty":
        return count === 0;
      default:
        return count === usable;
    }
  });
}

export const linkedListKits = [
  k(
    "reverse-linked-list",
    linear,
    ({ values }) => ids(reverse(chain(values))),
    ({ values }) => indices(values).map((_, i) => values.length - 1 - i),
    ({ values }) => indices(values),
    (r) => ({ values: randomValues(r) }),
    { values: Array(1000).fill(7) },
  ),
  k(
    "merge-two-sorted-lists",
    z
      .object({ a: sorted, b: sorted })
      .strict()
      .refine((v) => v.a.length + v.b.length <= 1000),
    ({ a, b }) => vals(merge(chain(a), chain(b))),
    ({ a, b }) => [...a, ...b].sort((x, y) => x - y),
    ({ a, b }) => [...new Set([...a, ...b])].sort((x, y) => x - y),
    (r) => ({ a: ascending(randomValues(r)), b: ascending(randomValues(r)) }),
    {
      a: Array.from({ length: 500 }, (_, i) => 2 * i),
      b: Array.from({ length: 500 }, (_, i) => 2 * i + 1),
    },
  ),
  k(
    "palindrome-linked-list",
    linear,
    ({ values }) => {
      const head = chain(values);
      let slow = head,
        fast = head;
      while (fast?.next) {
        slow = slow!.next;
        fast = fast.next.next;
      }
      let right = reverse(slow),
        left = head;
      while (right) {
        if (left!.value !== right.value) return false;
        left = left!.next;
        right = right.next;
      }
      return true;
    },
    ({ values }) =>
      values.every((value, i) => value === values[values.length - 1 - i]),
    ({ values }) => {
      const counts = new Map<number, number>();
      for (const value of values)
        counts.set(value, (counts.get(value) ?? 0) + 1);
      return [...counts.values()].filter((n) => n % 2).length <= 1;
    },
    (r) => {
      const half = randomValues(r, 10);
      return {
        values: r.int(0, 1)
          ? [
              ...half,
              ...(r.int(0, 1) ? [r.int(-3, 3)] : []),
              ...half.slice().reverse(),
            ]
          : randomValues(r),
      };
    },
    {
      values: [
        ...Array.from({ length: 500 }, (_, i) => i),
        ...Array.from({ length: 500 }, (_, i) => 499 - i),
      ],
    },
  ),
  k(
    "remove-linked-list-elements",
    z.object({ values, target: integer }).strict(),
    ({ values, target }) => {
      const dummy: Node = { id: -1, value: 0, next: chain(values) };
      let before = dummy;
      while (before.next) {
        if (before.next.value === target) before.next = before.next.next;
        else before = before.next;
      }
      return ids(dummy.next);
    },
    ({ values, target }) => indices(values).filter((i) => values[i] !== target),
    ({ values, target }) => {
      const order = indices(values),
        first = values.indexOf(target);
      if (first >= 0) order.splice(first, 1);
      return order;
    },
    (r) => ({ values: randomValues(r), target: r.int(-8, 8) }),
    { values: Array.from({ length: 1000 }, (_, i) => i % 3), target: 1 },
  ),
  k(
    "remove-duplicates-from-sorted-list",
    z.object({ values: sorted }).strict(),
    ({ values }) => {
      const head = chain(values);
      for (let node = head; node; node = node.next)
        while (node.next?.value === node.value) node.next = node.next.next;
      return vals(head);
    },
    ({ values }) => Array.from(new Set(values)),
    ({ values }) =>
      values.filter(
        (value, i) =>
          values.indexOf(value) === values.lastIndexOf(value) && i >= 0,
      ),
    (r) => ({ values: ascending(randomValues(r)) }),
    { values: Array.from({ length: 1000 }, (_, i) => Math.floor(i / 4)) },
  ),
  k(
    "middle-of-the-linked-list",
    linear,
    ({ values }) => {
      let slow = chain(values),
        fast = slow;
      while (fast?.next) {
        slow = slow!.next;
        fast = fast.next.next;
      }
      return slow?.id ?? null;
    },
    ({ values }) => (values.length ? Math.floor(values.length / 2) : null),
    ({ values }) =>
      values.length ? Math.floor((values.length - 1) / 2) : null,
    (r) => ({ values: randomValues(r) }),
    { values: Array(1000).fill(1) },
  ),
  k(
    "intersection-of-two-linked-lists",
    intersectionSchema,
    ({ values, next, headA, headB }) => {
      const nodes = nodeArray(values);
      for (let i = 0; i < nodes.length; i++)
        nodes[i]!.next = next[i] === null ? null : nodes[next[i]!]!;
      const a = headA === null ? null : nodes[headA]!,
        b = headB === null ? null : nodes[headB]!;
      let left = a,
        right = b;
      while (left !== right) {
        left = left ? left.next : b;
        right = right ? right.next : a;
      }
      return left?.id ?? null;
    },
    ({ next, headA, headB }) => {
      const seen = new Set(pathIndices(next, headA)!);
      for (const id of pathIndices(next, headB)!) if (seen.has(id)) return id;
      return null;
    },
    ({ values, next, headA, headB }) => {
      const bValues = new Set(pathIndices(next, headB)!.map((i) => values[i]));
      for (const id of pathIndices(next, headA)!)
        if (bValues.has(values[id])) return id;
      return null;
    },
    (r) => {
      const a = r.int(0, 7),
        b = r.int(0, 7),
        shared = r.int(0, 7),
        n = a + b + shared,
        next: Array<number | null> = Array(n).fill(null);
      for (let i = 0; i < a; i++)
        next[i] = i + 1 < a ? i + 1 : shared ? a + b : null;
      for (let i = a; i < a + b; i++)
        next[i] = i + 1 < a + b ? i + 1 : shared ? a + b : null;
      for (let i = a + b; i < n; i++) next[i] = i + 1 < n ? i + 1 : null;
      return {
        values: Array.from({ length: n }, () => r.int(-3, 3)),
        next,
        headA: a ? 0 : shared ? a + b : null,
        headB: b ? a : shared ? a + b : null,
      };
    },
    {
      values: Array(1000).fill(7),
      next: Array.from({ length: 1000 }, (_, i) =>
        i === 499 ? 750 : i === 749 ? 750 : i === 999 ? null : i + 1,
      ),
      headA: 0,
      headB: 500,
    },
  ),
  k(
    "reorder-list",
    linear,
    ({ values }) => {
      const head = chain(values);
      if (!head) return [];
      let slow = head,
        fast = head;
      while (fast.next?.next) {
        slow = slow.next!;
        fast = fast.next.next;
      }
      let back = reverse(slow.next);
      slow.next = null;
      let front: Node | null = head;
      while (back) {
        const firstNext: Node | null = front!.next,
          backNext: Node | null = back.next;
        front!.next = back;
        back.next = firstNext;
        front = firstNext;
        back = backNext;
      }
      return ids(head);
    },
    ({ values }) => {
      const order: number[] = [];
      for (
        let left = 0, right = values.length - 1;
        left <= right;
        left++, right--
      ) {
        order.push(left);
        if (left !== right) order.push(right);
      }
      return order;
    },
    ({ values }) => {
      const midpoint = Math.ceil(values.length / 2);
      return [
        ...indices(values).slice(0, midpoint),
        ...indices(values).slice(midpoint).reverse(),
      ];
    },
    (r) => ({ values: randomValues(r) }),
    { values: Array(1000).fill(4) },
  ),
  k(
    "maximum-twin-sum-of-a-linked-list",
    z
      .object({ values: values.min(2).refine((v) => v.length % 2 === 0) })
      .strict(),
    ({ values }) => {
      const head = chain(values);
      let slow = head,
        fast = head;
      while (fast?.next) {
        slow = slow!.next;
        fast = fast.next.next;
      }
      let back = reverse(slow),
        front = head,
        best = -Infinity;
      while (back) {
        best = Math.max(best, front!.value + back.value);
        front = front!.next;
        back = back.next;
      }
      return best;
    },
    ({ values }) => {
      let best = -Infinity;
      for (let i = 0; i < values.length / 2; i++)
        best = Math.max(best, values[i]! + values[values.length - 1 - i]!);
      return best;
    },
    ({ values }) => {
      let best = -Infinity;
      for (let i = 0; i < values.length; i += 2)
        best = Math.max(best, values[i]! + values[i + 1]!);
      return best;
    },
    (r) => ({
      values: Array.from({ length: 2 * r.int(1, 12) }, () => r.int(-9, 9)),
    }),
    { values: Array(1000).fill(-1_000_000) },
  ),
  k(
    "remove-nth-node-from-end-of-list",
    z
      .object({ values: nonempty, n: position })
      .strict()
      .refine((v) => v.n <= v.values.length),
    ({ values, n }) => {
      const dummy: Node = { id: -1, value: 0, next: chain(values) };
      let lead = dummy,
        before = dummy;
      for (let i = 0; i < n; i++) lead = lead.next!;
      while (lead.next) {
        lead = lead.next;
        before = before.next!;
      }
      before.next = before.next!.next;
      return ids(dummy.next);
    },
    ({ values, n }) => indices(values).filter((i) => i !== values.length - n),
    ({ values, n }) => indices(values).filter((i) => i !== n - 1),
    (r) => {
      const values = randomNonempty(r);
      return { values, n: r.int(1, values.length) };
    },
    { values: Array(1000).fill(1), n: 1000 },
  ),
  k(
    "swapping-nodes-in-a-linked-list",
    z
      .object({ values: nonempty, k: position })
      .strict()
      .refine((v) => v.k <= v.values.length),
    ({ values, k }) => {
      const head = chain(values)!;
      let first = head;
      for (let i = 1; i < k; i++) first = first.next!;
      let lead = first,
        second = head;
      while (lead.next) {
        lead = lead.next;
        second = second.next!;
      }
      [first.value, second.value] = [second.value, first.value];
      return vals(head);
    },
    ({ values, k }) =>
      values.map((value, i) =>
        i === k - 1
          ? values[values.length - k]!
          : i === values.length - k
            ? values[k - 1]!
            : value,
      ),
    ({ values, k }) => {
      const result = [...values],
        other = Math.min(k, values.length - 1);
      [result[k - 1], result[other]] = [result[other]!, result[k - 1]!];
      return result;
    },
    (r) => {
      const values = randomNonempty(r);
      return { values, k: r.int(1, values.length) };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i), k: 499 },
  ),
  k(
    "lfu-cache",
    cacheSchema,
    lfuTrace,
    (input) => scanCache(input, "lfu"),
    (input) => scanCache(input, "lru"),
    randomCache,
    maximumCache,
  ),
  k(
    "copy-list-with-random-pointer",
    copySchema,
    ({ nodes, head }) => {
      type Copy = { value: number; next: Copy | null; random: Copy | null };
      const copies = new Map<number, Copy>();
      nodes.forEach((node, id) =>
        copies.set(id, { value: node.value, next: null, random: null }),
      );
      nodes.forEach((node, id) => {
        const copy = copies.get(id)!;
        copy.next = node.next === null ? null : copies.get(node.next)!;
        copy.random = node.random === null ? null : copies.get(node.random)!;
      });
      const order: Copy[] = [];
      for (
        let node = head === null ? null : copies.get(head)!;
        node;
        node = node.next
      )
        order.push(node);
      const positions = new Map(order.map((node, index) => [node, index]));
      return {
        values: order.map((node) => node.value),
        random: order.map((node) =>
          node.random === null ? null : positions.get(node.random)!,
        ),
      };
    },
    ({ nodes, head }) => {
      const order = pathIndices(
          nodes.map((node) => node.next),
          head,
        )!,
        indexByOriginal = new Map(order.map((old, index) => [old, index]));
      return {
        values: order.map((old) => nodes[old]!.value),
        random: order.map((old) => {
          const target = nodes[old]!.random;
          return target === null ? null : indexByOriginal.get(target)!;
        }),
      };
    },
    ({ nodes, head }) => {
      const order = pathIndices(
        nodes.map((node) => node.next),
        head,
      )!;
      return {
        values: order.map((old) => nodes[old]!.value),
        random: order.map((old) => nodes[old]!.random),
      };
    },
    (r) => {
      const count = r.int(0, 18),
        order = Array.from({ length: count }, (_, i) => i);
      for (let i = count - 1; i > 0; i--) {
        const j = r.int(0, i);
        [order[i], order[j]] = [order[j]!, order[i]!];
      }
      const nodes = Array.from({ length: count }, () => ({
        value: r.int(-4, 4),
        next: null as number | null,
        random: r.int(0, 3) ? r.int(0, count - 1) : null,
      }));
      order.forEach((old, i) => (nodes[old]!.next = order[i + 1] ?? null));
      return { nodes, head: order[0] ?? null };
    },
    {
      nodes: Array.from({ length: 500 }, (_, id) => ({
        value: id % 7,
        next: id > 0 ? id - 1 : null,
        random: 499 - id,
      })),
      head: 499,
    },
  ),
  k(
    "design-linked-list",
    designSchema,
    ({ operations }) => {
      const dummy: Node = { id: -1, value: 0, next: null };
      let tail = dummy,
        size = 0,
        identity = 0;
      const results = operations.map((operation) => {
        if (operation.op === "get") {
          if (operation.index < 0 || operation.index >= size) return -1;
          let node = dummy.next!;
          for (let i = 0; i < operation.index; i++) node = node.next!;
          return node.value;
        }
        if (operation.op === "deleteIndex") {
          if (operation.index >= 0 && operation.index < size) {
            let before = dummy;
            for (let i = 0; i < operation.index; i++) before = before.next!;
            if (before.next === tail) tail = before;
            before.next = before.next!.next;
            size--;
          }
          return null;
        }
        const at =
          operation.op === "addHead"
            ? 0
            : operation.op === "addTail"
              ? size
              : Math.max(0, operation.index);
        if (at > size) return null;
        let before = at === size ? tail : dummy;
        if (at !== size) for (let i = 0; i < at; i++) before = before.next!;
        const node: Node = {
          id: identity++,
          value: operation.value,
          next: before.next,
        };
        before.next = node;
        if (at === size) tail = node;
        size++;
        return null;
      });
      return { results, values: vals(dummy.next) };
    },
    ({ operations }) => {
      const values: number[] = [];
      const results = operations.map((operation) => {
        switch (operation.op) {
          case "get":
            return values[operation.index] ?? -1;
          case "deleteIndex":
            if (operation.index >= 0 && operation.index < values.length)
              values.splice(operation.index, 1);
            break;
          case "addHead":
            values.unshift(operation.value);
            break;
          case "addTail":
            values.push(operation.value);
            break;
          default: {
            const at = Math.max(0, operation.index);
            if (at <= values.length) values.splice(at, 0, operation.value);
          }
        }
        return null;
      });
      return { results, values };
    },
    ({ operations }) => {
      const values: number[] = [];
      const results = operations.map((operation) => {
        switch (operation.op) {
          case "get":
            return values[operation.index] ?? -1;
          case "deleteIndex":
            if (operation.index >= 0 && operation.index < values.length)
              values.splice(operation.index, 1);
            break;
          case "addHead":
            values.unshift(operation.value);
            break;
          case "addTail":
            values.push(operation.value);
            break;
          default:
            if (operation.index >= 0 && operation.index <= values.length)
              values.splice(operation.index, 0, operation.value);
        }
        return null;
      });
      return { results, values };
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, () => {
        const mode = r.int(0, 4),
          value = r.int(0, 9),
          index = r.int(-3, 12);
        if (mode === 0) return { op: "get" as const, index };
        if (mode === 1) return { op: "deleteIndex" as const, index };
        if (mode === 2) return { op: "addHead" as const, value };
        if (mode === 3) return { op: "addTail" as const, value };
        return { op: "addIndex" as const, index, value };
      }),
    }),
    {
      operations: [
        ...Array.from({ length: 500 }, (_, i) => ({
          op: "addTail" as const,
          value: i,
        })),
        ...Array.from({ length: 500 }, (_, i) => ({
          op: "get" as const,
          index: 499 - i,
        })),
      ],
    },
  ),
  k(
    "design-browser-history",
    historySchema,
    ({ homepage, operations }) => {
      type Page = { url: string; previous: Page | null; next: Page | null };
      let current: Page = { url: homepage, previous: null, next: null };
      return operations.map((operation) => {
        if (operation.op === "visit") {
          const next: Page = {
            url: operation.url,
            previous: current,
            next: null,
          };
          current.next = next;
          current = next;
          return null;
        }
        for (let i = 0; i < operation.steps; i++) {
          const next =
            operation.op === "back" ? current.previous : current.next;
          if (!next) break;
          current = next;
        }
        return current.url;
      });
    },
    ({ homepage, operations }) => {
      let pages = [homepage],
        cursor = 0;
      return operations.map((operation) => {
        if (operation.op === "visit") {
          pages = pages.slice(0, cursor + 1);
          pages.push(operation.url);
          cursor++;
          return null;
        }
        cursor =
          operation.op === "back"
            ? Math.max(0, cursor - operation.steps)
            : Math.min(pages.length - 1, cursor + operation.steps);
        return pages[cursor]!;
      });
    },
    ({ homepage, operations }) => {
      const pages = [homepage];
      let cursor = 0;
      return operations.map((operation) => {
        if (operation.op === "visit") {
          pages.splice(cursor + 1, 0, operation.url);
          cursor++;
          return null;
        }
        cursor =
          operation.op === "back"
            ? Math.max(0, cursor - operation.steps)
            : Math.min(pages.length - 1, cursor + operation.steps);
        return pages[cursor]!;
      });
    },
    (r) => ({
      homepage: "home",
      operations: Array.from({ length: r.int(0, 30) }, () =>
        r.int(0, 2) === 0
          ? { op: "visit" as const, url: r.word(r.int(1, 8)) }
          : {
              op: r.int(0, 1) ? ("back" as const) : ("forward" as const),
              steps: r.int(0, 10),
            },
      ),
    }),
    {
      homepage: "home",
      operations: Array.from({ length: 500 }, (_, i) =>
        i % 2
          ? { op: "back" as const, steps: 1 }
          : { op: "visit" as const, url: "page-" + String(i) },
      ),
    },
  ),
  k(
    "add-two-numbers",
    z.object({ a: digits, b: digits }).strict(),
    ({ a, b }) => {
      let left = chain(a),
        right = chain(b),
        carry = 0;
      const dummy: Node = { id: -1, value: 0, next: null };
      let tail = dummy,
        id = 0;
      while (left || right || carry) {
        const sum = (left?.value ?? 0) + (right?.value ?? 0) + carry;
        tail.next = { id: id++, value: sum % 10, next: null };
        tail = tail.next;
        carry = Math.floor(sum / 10);
        left = left?.next ?? null;
        right = right?.next ?? null;
      }
      return vals(dummy.next);
    },
    ({ a, b }) => {
      const left = BigInt([...a].reverse().join("")),
        right = BigInt([...b].reverse().join(""));
      return (left + right).toString().split("").reverse().map(Number);
    },
    ({ a, b }) =>
      Array.from(
        { length: Math.max(a.length, b.length) },
        (_, i) => ((a[i] ?? 0) + (b[i] ?? 0)) % 10,
      ),
    (r) => {
      const make = () => {
        const values = Array.from({ length: r.int(1, 20) }, () => r.int(0, 9));
        if (values.length > 1) values[values.length - 1] = r.int(1, 9);
        return values;
      };
      return { a: make(), b: make() };
    },
    { a: Array(1000).fill(9), b: [1] },
  ),
  k(
    "linked-list-cycle",
    z
      .object({ values, tailNext: pointer })
      .strict()
      .refine((v) => v.tailNext === null || v.tailNext < v.values.length),
    ({ values, tailNext }) => {
      const nodes = nodeArray(values);
      if (nodes.length)
        nodes.at(-1)!.next = tailNext === null ? null : nodes[tailNext]!;
      let slow = nodes[0] ?? null,
        fast = slow;
      while (fast?.next) {
        slow = slow!.next;
        fast = fast.next.next;
        if (slow === fast) return true;
      }
      return false;
    },
    ({ values, tailNext }) => {
      const visited = new Set<number>();
      let current: number | null = values.length ? 0 : null;
      while (current !== null) {
        if (visited.has(current)) return true;
        visited.add(current);
        current = current + 1 < values.length ? current + 1 : tailNext;
      }
      return false;
    },
    ({ values }) => new Set(values).size !== values.length,
    (r) => {
      const values = randomValues(r);
      return {
        values,
        tailNext:
          values.length && r.int(0, 1) ? r.int(0, values.length - 1) : null,
      };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i), tailNext: 417 },
  ),
  k(
    "find-the-duplicate-number",
    z
      .object({
        values: z.array(z.number().int().min(1).max(1000)).min(2).max(1001),
      })
      .strict()
      .refine(({ values }) => {
        if (values.some((v) => v >= values.length)) return false;
        const counts = new Map<number, number>();
        for (const value of values)
          counts.set(value, (counts.get(value) ?? 0) + 1);
        return [...counts.values()].filter((count) => count > 1).length === 1;
      }),
    ({ values }) => {
      let slow = 0,
        fast = 0;
      do {
        slow = values[slow]!;
        fast = values[values[fast]!]!;
      } while (slow !== fast);
      slow = 0;
      while (slow !== fast) {
        slow = values[slow]!;
        fast = values[fast]!;
      }
      return slow;
    },
    ({ values }) => {
      const counts = new Map<number, number>();
      for (const value of values)
        counts.set(value, (counts.get(value) ?? 0) + 1);
      return [...counts].find(([, count]) => count > 1)![0];
    },
    ({ values }) =>
      values.reduce((sum, v) => sum + v, 0) -
      ((values.length - 1) * values.length) / 2,
    (r) => {
      const n = r.int(1, 18),
        duplicate = r.int(1, n),
        multiplicity = r.int(2, n + 1);
      const other = Array.from({ length: n }, (_, i) => i + 1)
          .filter((v) => v !== duplicate)
          .slice(0, n + 1 - multiplicity),
        values = [...other, ...Array<number>(multiplicity).fill(duplicate)];
      for (let i = values.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [values[i], values[j]] = [values[j]!, values[i]!];
      }
      return { values };
    },
    { values: [...Array.from({ length: 1000 }, (_, i) => i + 1), 777] },
  ),
  k(
    "swap-nodes-in-pairs",
    linear,
    ({ values }) => {
      const dummy: Node = { id: -1, value: 0, next: chain(values) };
      let before = dummy;
      while (before.next?.next) {
        const first = before.next,
          second = first.next!;
        first.next = second.next;
        second.next = first;
        before.next = second;
        before = first;
      }
      return ids(dummy.next);
    },
    ({ values }) =>
      indices(values).map((i) =>
        i % 2 ? i - 1 : i + 1 < values.length ? i + 1 : i,
      ),
    ({ values }) => indices(values).reverse(),
    (r) => ({ values: randomValues(r) }),
    { values: Array(1000).fill(2) },
  ),
  k(
    "sort-list",
    linear,
    ({ values }) => vals(mergeSort(chain(values))),
    ({ values }) => ascending(values),
    ({ values }) => [...new Set(values)].sort((a, b) => a - b),
    (r) => ({ values: randomValues(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => 999 - i) },
  ),
  k(
    "partition-list",
    z.object({ values, pivot: integer }).strict(),
    ({ values, pivot }) => {
      const low: Node = { id: -1, value: 0, next: null },
        high: Node = { id: -1, value: 0, next: null };
      let lowTail = low,
        highTail = high,
        current = chain(values);
      while (current) {
        const next = current.next;
        current.next = null;
        if (current.value < pivot) {
          lowTail.next = current;
          lowTail = current;
        } else {
          highTail.next = current;
          highTail = current;
        }
        current = next;
      }
      lowTail.next = high.next;
      return ids(low.next);
    },
    ({ values, pivot }) => [
      ...indices(values).filter((i) => values[i]! < pivot),
      ...indices(values).filter((i) => values[i]! >= pivot),
    ],
    ({ values }) => indices(values).sort((a, b) => values[a]! - values[b]!),
    (r) => ({ values: randomValues(r), pivot: r.int(-8, 8) }),
    {
      values: Array.from({ length: 1000 }, (_, i) => (i % 2 ? 1 : -1)),
      pivot: 0,
    },
  ),
  k(
    "rotate-list",
    z
      .object({ values, k: z.number().int().min(0).max(1_000_000_000) })
      .strict(),
    ({ values, k }) => {
      const head = chain(values);
      if (!head) return [];
      let tail = head,
        length = 1;
      while (tail.next) {
        tail = tail.next;
        length++;
      }
      const offset = k % length;
      if (!offset) return ids(head);
      tail.next = head;
      let before = head;
      for (let i = 1; i < length - offset; i++) before = before.next!;
      const newHead = before.next;
      before.next = null;
      return ids(newHead);
    },
    ({ values, k }) => {
      const order = indices(values),
        cut = values.length ? values.length - (k % values.length) : 0;
      return [...order.slice(cut), ...order.slice(0, cut)];
    },
    ({ values, k }) => {
      const order = indices(values),
        shift = values.length ? k % values.length : 0;
      return [...order.slice(shift), ...order.slice(0, shift)];
    },
    (r) => ({ values: randomValues(r), k: r.int(0, 1000000000) }),
    { values: Array(1000).fill(5), k: 999999999 },
  ),
  k(
    "reverse-linked-list-ii",
    z
      .object({ values: nonempty, left: position, right: position })
      .strict()
      .refine((v) => v.left <= v.right && v.right <= v.values.length),
    ({ values, left, right }) => {
      const dummy: Node = { id: -1, value: 0, next: chain(values) };
      let before = dummy;
      for (let i = 1; i < left; i++) before = before.next!;
      const first = before.next!;
      for (let i = 0; i < right - left; i++) {
        const moved = first.next!;
        first.next = moved.next;
        moved.next = before.next;
        before.next = moved;
      }
      return ids(dummy.next);
    },
    ({ values, left, right }) => {
      const order = indices(values);
      return [
        ...order.slice(0, left - 1),
        ...order.slice(left - 1, right).reverse(),
        ...order.slice(right),
      ];
    },
    ({ values, left, right }) => {
      const order = indices(values);
      return [
        ...order.slice(0, left - 1),
        ...order.slice(left - 1, right - 1).reverse(),
        ...order.slice(right - 1),
      ];
    },
    (r) => {
      const values = randomNonempty(r),
        left = r.int(1, values.length);
      return { values, left, right: r.int(left, values.length) };
    },
    { values: Array(1000).fill(3), left: 1, right: 1000 },
  ),
  k(
    "design-circular-queue",
    queueSchema,
    (input) => ringTrace(input),
    ({ capacity, operations }) => {
      const queue: number[] = [];
      return operations.map((operation) => {
        switch (operation.op) {
          case "enQueue":
            if (queue.length === capacity) return false;
            queue.push(operation.value);
            return true;
          case "deQueue":
            if (!queue.length) return false;
            queue.shift();
            return true;
          case "Front":
            return queue[0] ?? -1;
          case "Rear":
            return queue.at(-1) ?? -1;
          case "isEmpty":
            return queue.length === 0;
          default:
            return queue.length === capacity;
        }
      });
    },
    (input) => ringTrace(input, true),
    (r) => ({
      capacity: r.int(1, 6),
      operations: Array.from({ length: r.int(0, 32) }, () => {
        const op = ["enQueue", "deQueue", "Front", "Rear", "isEmpty", "isFull"][
          r.int(0, 5)
        ]!;
        return op === "enQueue"
          ? { op: "enQueue" as const, value: r.int(0, 15) }
          : { op: op as "deQueue" | "Front" | "Rear" | "isEmpty" | "isFull" };
      }),
    }),
    {
      capacity: 100,
      operations: [
        ...Array.from({ length: 100 }, (_, i) => ({
          op: "enQueue" as const,
          value: i,
        })),
        ...Array.from({ length: 300 }, (_, i) => [
          { op: "deQueue" as const },
          { op: "enQueue" as const, value: 100 + i },
          { op: "Front" as const },
        ]).flat(),
      ],
    },
  ),
  k(
    "insertion-sort-list",
    z.object({ values: values.max(500) }).strict(),
    ({ values }) => {
      const dummy: Node = { id: -1, value: 0, next: null };
      let current = chain(values);
      while (current) {
        const next = current.next;
        let before = dummy;
        while (before.next && before.next.value <= current.value)
          before = before.next;
        current.next = before.next;
        before.next = current;
        current = next;
      }
      return vals(dummy.next);
    },
    ({ values }) => ascending(values),
    ({ values }) => {
      const result = [...values];
      for (let i = 1; i < result.length; i++)
        if (result[i]! < result[i - 1]!)
          [result[i], result[i - 1]] = [result[i - 1]!, result[i]!];
      return result;
    },
    (r) => ({ values: randomValues(r) }),
    { values: Array.from({ length: 500 }, (_, i) => i) },
  ),
  k(
    "split-linked-list-in-parts",
    z.object({ values, parts: z.number().int().min(1).max(1000) }).strict(),
    ({ values, parts }) => {
      let current = chain(values),
        length = 0;
      for (let node = current; node; node = node.next) length++;
      const base = Math.floor(length / parts),
        extra = length % parts,
        result: number[][] = [];
      for (let i = 0; i < parts; i++) {
        const size = base + (i < extra ? 1 : 0),
          head = current;
        if (size) {
          for (let j = 1; j < size; j++) current = current!.next;
          const next: Node | null = current!.next;
          current!.next = null;
          current = next;
          result.push(ids(head));
        } else result.push([]);
      }
      return result;
    },
    ({ values, parts }) => {
      const order = indices(values);
      let start = 0;
      return Array.from({ length: parts }, (_, i) => {
        const length =
            Math.floor(values.length / parts) +
            (i < values.length % parts ? 1 : 0),
          part = order.slice(start, start + length);
        start += length;
        return part;
      });
    },
    ({ values, parts }) => {
      const result: number[][] = Array.from({ length: parts }, () => []);
      indices(values).forEach((i) => result[i % parts]!.push(i));
      return result;
    },
    (r) => ({ values: randomValues(r), parts: r.int(1, 10) }),
    { values: Array(1000).fill(1), parts: 1000 },
  ),
  k(
    "lru-cache",
    cacheSchema,
    lruTrace,
    (input) => scanCache(input, "lru"),
    (input) => scanCache(input, "ignore-get"),
    randomCache,
    maximumCache,
  ),
  k(
    "merge-k-sorted-lists",
    z
      .object({ lists: z.array(sorted).max(30) })
      .strict()
      .refine((v) => v.lists.reduce((n, list) => n + list.length, 0) <= 1000),
    ({ lists }) => {
      let heads = lists.map((list) => chain(list));
      while (heads.length > 1) {
        const next: Array<Node | null> = [];
        for (let i = 0; i < heads.length; i += 2)
          next.push(merge(heads[i]!, heads[i + 1] ?? null));
        heads = next;
      }
      return vals(heads[0] ?? null);
    },
    ({ lists }) => lists.flat().sort((a, b) => a - b),
    ({ lists }) => lists.flat(),
    (r) => ({
      lists: Array.from({ length: r.int(0, 8) }, () =>
        ascending(randomValues(r, 10)),
      ),
    }),
    {
      lists: Array.from({ length: 20 }, (_, list) =>
        Array.from({ length: 50 }, (_, i) => i * 20 + list),
      ),
    },
  ),
  k(
    "reverse-nodes-in-k-group",
    z.object({ values, k: position }).strict(),
    ({ values, k }) => {
      const dummy: Node = { id: -1, value: 0, next: chain(values) };
      let before = dummy;
      for (;;) {
        let last: Node | null = before;
        for (let i = 0; i < k && last; i++) last = last.next;
        if (!last) break;
        const after = last.next,
          first = before.next!;
        let previous = after,
          current: Node | null = first;
        while (current !== after) {
          const next: Node | null = current!.next;
          current!.next = previous;
          previous = current;
          current = next;
        }
        before.next = last;
        before = first;
      }
      return ids(dummy.next);
    },
    ({ values, k }) => {
      const order = indices(values),
        result: number[] = [];
      for (let i = 0; i < order.length; i += k) {
        const group = order.slice(i, i + k);
        result.push(...(group.length === k ? group.reverse() : group));
      }
      return result;
    },
    ({ values, k }) => {
      const order = indices(values),
        result: number[] = [];
      for (let i = 0; i < order.length; i += k)
        result.push(...order.slice(i, i + k).reverse());
      return result;
    },
    (r) => ({ values: randomValues(r), k: r.int(1, 25) }),
    { values: Array(1000).fill(8), k: 17 },
  ),
];
