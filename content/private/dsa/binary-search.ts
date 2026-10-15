import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
// Author-owned computation only. Inputs are frozen clones; sort and write only copies.
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1024);
const sorted = values.refine((a) =>
  a.every((v, i) => i === 0 || a[i - 1]! <= v),
);
const distinctSorted = values.refine((a) =>
  a.every((v, i) => i === 0 || a[i - 1]! < v),
);
const sortedTarget = z
  .object({ values: distinctSorted, target: integer })
  .strict();
const dupTarget = z.object({ values: sorted, target: integer }).strict();
const scalar = z
  .object({ value: z.number().int().min(0).max(1_000_000_000_000) })
  .strict();
function lowerBound(a: number[], target: number, strict = false) {
  let low = 0,
    high = a.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle]! < target || (strict && a[middle] === target))
      low = middle + 1;
    else high = middle;
  }
  return low;
}
function ordinarySearch(a: number[], target: number) {
  let low = 0,
    high = a.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle] === target) return middle;
    if (a[middle]! < target) low = middle + 1;
    else high = middle - 1;
  }
  return -1;
}
function sortedRandom(r: AuthorRandom, unique = false) {
  const a = Array.from({ length: r.int(0, 24) }, () => r.int(-30, 30));
  return (unique ? [...new Set(a)] : a).sort((a, b) => a - b);
}
function targetRandom(r: AuthorRandom, unique = false) {
  const values = sortedRandom(r, unique);
  return {
    values,
    target:
      values.length && r.int(0, 1)
        ? values[r.int(0, values.length - 1)]!
        : r.int(-35, 35),
  };
}
function rotationValid(a: number[], duplicates: boolean) {
  if (!duplicates && new Set(a).size !== a.length) return false;
  let descents = 0;
  for (let i = 0; i < a.length; i++)
    if (a[i]! > a[(i + 1) % a.length]!) descents++;
  return descents <= 1;
}
const distinctRotation = values.refine((a) => rotationValid(a, false));
const duplicateRotation = values.refine((a) => rotationValid(a, true));
function rotateRandom(r: AuthorRandom, duplicates: boolean) {
  const a = sortedRandom(r, !duplicates),
    split = r.int(0, a.length);
  return a.slice(split).concat(a.slice(0, split));
}
function rotatedSearch(a: number[], target: number, duplicates: boolean) {
  let low = 0,
    high = a.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle] === target) return middle;
    if (duplicates && a[low] === a[middle] && a[middle] === a[high]) {
      low++;
      high--;
      continue;
    }
    if (a[low]! <= a[middle]!) {
      if (a[low]! <= target && target < a[middle]!) high = middle - 1;
      else low = middle + 1;
    } else {
      if (a[middle]! < target && target <= a[high]!) low = middle + 1;
      else high = middle - 1;
    }
  }
  return -1;
}
function capacitySearch(a: number[], groups: number) {
  let low = Math.max(...a),
    high = a.reduce((s, v) => s + v, 0);
  while (low < high) {
    const capacity = Math.floor((low + high) / 2);
    let used = 1,
      sum = 0;
    for (const value of a) {
      if (sum + value > capacity) {
        used++;
        sum = 0;
      }
      sum += value;
    }
    if (used <= groups) high = capacity;
    else low = capacity + 1;
  }
  return low;
}
// Independent exact partition DP: optimize all cut positions, not a greedy feasibility search.
function partitionOracle(a: number[], groups: number) {
  const prefix = [0];
  for (const value of a) prefix.push(prefix[prefix.length - 1]! + value);
  let previous = Array<number>(a.length + 1).fill(Infinity);
  previous[0] = 0;
  for (let count = 1; count <= groups; count++) {
    const current = Array<number>(a.length + 1).fill(Infinity);
    for (let end = count; end <= a.length; end++)
      for (let cut = count - 1; cut < end; cut++)
        current[end] = Math.min(
          current[end]!,
          Math.max(previous[cut]!, prefix[end]! - prefix[cut]!),
        );
    previous = current;
  }
  return previous[a.length]!;
}
const letterKey = z
  .string()
  .min(1)
  .max(16)
  .regex(/^[a-z]+$/);
const letterValue = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z]+$/);
const timestamp = z.number().int().min(0).max(1_000_000);
const operation = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("set"),
      key: letterKey,
      value: letterValue,
      timestamp,
    })
    .strict(),
  z.object({ type: z.literal("get"), key: letterKey, timestamp }).strict(),
]);
const storeInput = z
  .object({ operations: z.array(operation).max(256) })
  .strict()
  .refine(({ operations }) => {
    const last = new Map<string, number>();
    for (const op of operations)
      if (op.type === "set") {
        if (last.has(op.key) && op.timestamp <= last.get(op.key)!) return false;
        last.set(op.key, op.timestamp);
      }
    return true;
  });
function storeRandom(r: AuthorRandom) {
  const operations: z.infer<typeof operation>[] = [],
    last = new Map<string, number>();
  for (let i = 0, n = r.int(0, 32); i < n; i++) {
    const key = ["ash", "birch", "cedar"][r.int(0, 2)]!;
    if (r.int(0, 2) === 0) {
      const time = (last.get(key) ?? -1) + r.int(1, 7);
      last.set(key, time);
      operations.push({
        type: "set",
        key,
        value: r.word(r.int(1, 10)),
        timestamp: time,
      });
    } else operations.push({ type: "get", key, timestamp: r.int(0, 80) });
  }
  return { operations };
}
const word = z
  .string()
  .max(256)
  .regex(/^[a-z]*$/);
function subsequence(text: string, pattern: string) {
  let matched = 0;
  for (const c of text) if (c === pattern[matched]) matched++;
  return matched === pattern.length;
}
const removalInput = z
  .object({
    text: word,
    pattern: word,
    removable: z.array(z.number().int().min(0).max(255)).max(256),
  })
  .strict()
  .refine(
    ({ text, pattern, removable }) =>
      pattern.length <= text.length &&
      subsequence(text, pattern) &&
      new Set(removable).size === removable.length &&
      removable.every((i) => i < text.length),
  );
function shuffle<T>(a: T[], r: AuthorRandom) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
const nodeId = z.number().int().min(0).max(1_000_000);
const treeNode = z
  .object({ id: nodeId, left: nodeId.nullable(), right: nodeId.nullable() })
  .strict();
const treeInput = z
  .object({ root: nodeId.nullable(), nodes: z.array(treeNode).max(255) })
  .strict()
  .refine(({ root, nodes }) => {
    if (root === null) return nodes.length === 0;
    if (!nodes.length) return false;
    const byId = new Map(nodes.map((node) => [node.id, node]));
    if (byId.size !== nodes.length || !byId.has(root)) return false;
    const parents = new Map<number, number>();
    for (const node of nodes) {
      if ((node.left === null) !== (node.right === null)) return false;
      for (const child of [node.left, node.right])
        if (child !== null) {
          if (!byId.has(child)) return false;
          parents.set(child, (parents.get(child) ?? 0) + 1);
        }
    }
    if (
      parents.has(root) ||
      nodes.some((node) => node.id !== root && parents.get(node.id) !== 1)
    )
      return false;
    const queue: [number, number][] = [[root, 0]],
      seen = new Set<number>();
    let leafDepth: number | undefined;
    for (let at = 0; at < queue.length; at++) {
      const [id, depth] = queue[at]!;
      if (seen.has(id)) return false;
      seen.add(id);
      const node = byId.get(id)!;
      if (node.left === null) {
        if (leafDepth !== undefined && depth !== leafDepth) return false;
        leafDepth = depth;
      } else {
        queue.push([node.left, depth + 1], [node.right!, depth + 1]);
      }
    }
    return seen.size === nodes.length;
  });
function perfectTree(ids: number[]) {
  return {
    root: ids[0] ?? null,
    nodes: ids.map((id, i) => ({
      id,
      left: ids[2 * i + 1] ?? null,
      right: ids[2 * i + 2] ?? null,
    })),
  };
}
const shippingInput = z
  .object({
    weights: z.array(z.number().int().min(1).max(1024)).min(1).max(128),
    days: z.number().int().min(1).max(128),
  })
  .strict();
const pairsInput = z
  .object({ values: values.max(128), pairs: z.number().int().min(0).max(64) })
  .strict()
  .refine((a) => 2 * a.pairs <= a.values.length);
const splitInput = z
  .object({
    values: z.array(z.number().int().min(0).max(1_000_000)).min(1).max(100),
    parts: z.number().int().min(1).max(100),
  })
  .strict()
  .refine((a) => a.parts <= a.values.length);
export const binarySearchKits = [
  k(
    "binary-search",
    sortedTarget,
    ({ values, target }) => ordinarySearch(values, target),
    ({ values, target }) => values.indexOf(target),
    ({ values, target }) => lowerBound(values, target),
    (r) => targetRandom(r, true),
    {
      values: Array.from({ length: 1024 }, (_, i) => 2 * i - 1024),
      target: 1023,
    },
  ),
  k(
    "search-insert-position",
    sortedTarget,
    ({ values, target }) => lowerBound(values, target),
    ({ values, target }) => {
      const index = values.findIndex((v) => v >= target);
      return index < 0 ? values.length : index;
    },
    ({ values, target }) => values.indexOf(target),
    (r) => targetRandom(r, true),
    { values: Array.from({ length: 1024 }, (_, i) => 3 * i), target: 3070 },
  ),
  k(
    "guess-number-higher-or-lower",
    z
      .object({
        n: z.number().int().min(1).max(1_000_000_000),
        secret: z.number().int().min(1).max(1_000_000_000),
      })
      .strict()
      .refine((a) => a.secret <= a.n),
    ({ n, secret }) => {
      const trace: { guess: number; reply: number }[] = [];
      let low = 1,
        high = n;
      while (low <= high) {
        const guess = low + Math.floor((high - low) / 2),
          reply = secret === guess ? 0 : secret < guess ? -1 : 1;
        trace.push({ guess, reply });
        if (reply === 0) break;
        if (reply < 0) high = guess - 1;
        else low = guess + 1;
      }
      return trace;
    },
    ({ n, secret }) => {
      const descend = (
        start: number,
        count: number,
      ): { guess: number; reply: number }[] => {
        const offset = Math.floor((count - 1) / 2),
          guess = start + offset;
        if (guess === secret) return [{ guess, reply: 0 }];
        return secret < guess
          ? [{ guess, reply: -1 }, ...descend(start, offset)]
          : [{ guess, reply: 1 }, ...descend(guess + 1, count - offset - 1)];
      };
      return descend(1, n);
    },
    ({ n, secret }) => {
      const trace: { guess: number; reply: number }[] = [];
      let low = 1,
        high = n;
      while (low <= high) {
        const guess = Math.floor((low + high) / 2),
          reply = guess === secret ? 0 : secret < guess ? -1 : 1;
        trace.push({ guess, reply });
        if (!reply) break;
        // Bug: interpret the comparator direction backward.
        if (reply < 0) low = guess + 1;
        else high = guess - 1;
      }
      return trace;
    },
    (r) => {
      const n = r.int(1, 1_000_000);
      return { n, secret: r.int(1, n) };
    },
    { n: 1_000_000_000, secret: 1_000_000_000 },
  ),
  k(
    "arranging-coins",
    z.object({ coins: z.number().int().min(0).max(1_000_000_000) }).strict(),
    ({ coins }) => {
      let low = 0,
        high = 44721;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if ((middle * (middle + 1)) / 2 <= coins) low = middle;
        else high = middle - 1;
      }
      return low;
    },
    ({ coins }) => {
      let root = Math.floor((Math.sqrt(8 * coins + 1) - 1) / 2);
      while (((root + 1) * (root + 2)) / 2 <= coins) root++;
      while ((root * (root + 1)) / 2 > coins) root--;
      return root;
    },
    ({ coins }) => Math.floor(Math.sqrt(2 * coins)),
    (r) => ({ coins: r.int(0, 1_000_000_000) }),
    { coins: 1_000_000_000 },
  ),
  k(
    "squares-of-a-sorted-array",
    z.object({ values: sorted }).strict(),
    ({ values }) => {
      const out = Array<number>(values.length);
      let low = 0,
        high = values.length - 1;
      for (let write = high; write >= 0; write--) {
        if (Math.abs(values[low]!) > Math.abs(values[high]!))
          out[write] = values[low++]! ** 2;
        else out[write] = values[high--]! ** 2;
      }
      return out;
    },
    ({ values }) => values.map((v) => v * v).sort((a, b) => a - b),
    ({ values }) => values.map((v) => v * v),
    (r) => ({ values: sortedRandom(r) }),
    { values: Array.from({ length: 1024 }, (_, i) => -1_000_000 + 1953 * i) },
  ),
  k(
    "valid-perfect-square",
    scalar,
    ({ value }) => {
      let low = 0,
        high = 1_000_000;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2),
          square = middle * middle;
        if (square === value) return true;
        if (square < value) low = middle + 1;
        else high = middle - 1;
      }
      return false;
    },
    ({ value }) => {
      const root = Math.trunc(Math.sqrt(value));
      return root * root === value;
    },
    ({ value }) => Math.floor(Math.sqrt(value)) ** 2 <= value,
    (r) => {
      const root = r.int(0, 1_000_000);
      return { value: r.int(0, 1) ? root * root : r.int(0, 1_000_000_000_000) };
    },
    { value: 999_999_999_999 },
  ),
  k(
    "sqrtx",
    scalar,
    ({ value }) => {
      let low = 0,
        high = 1_000_000,
        answer = 0;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        if (middle * middle <= value) {
          answer = middle;
          low = middle + 1;
        } else high = middle - 1;
      }
      return answer;
    },
    ({ value }) => {
      if (!value) return 0;
      let root = value;
      while (root > Math.floor(value / root)) {
        const next = Math.floor((root + Math.floor(value / root)) / 2);
        if (next >= root) break;
        root = next;
      }
      return root;
    },
    ({ value }) => Math.round(Math.sqrt(value)),
    (r) => ({ value: r.int(0, 1_000_000_000_000) }),
    { value: 999_999_999_999 },
  ),
  k(
    "single-element-in-a-sorted-array",
    z
      .object({
        values: sorted.refine((a) => {
          if (!a.length || a.length > 1001 || a.length % 2 === 0) return false;
          let singles = 0;
          for (let i = 0; i < a.length;) {
            let j = i + 1;
            while (j < a.length && a[j] === a[i]) j++;
            if (j - i === 1) singles++;
            else if (j - i !== 2) return false;
            i = j;
          }
          return singles === 1;
        }),
      })
      .strict(),
    ({ values }) => {
      let low = 0,
        high = values.length - 1;
      while (low < high) {
        let middle = Math.floor((low + high) / 2);
        if (middle % 2) middle--;
        if (values[middle] === values[middle + 1]) low = middle + 2;
        else high = middle;
      }
      return values[low]!;
    },
    ({ values }) => values.reduce((acc, value) => acc ^ value, 0),
    ({ values }) => values[Math.floor(values.length / 2)]!,
    (r) => {
      const distinct = [
          ...new Set(
            Array.from({ length: r.int(1, 12) }, () => r.int(-20, 20)),
          ),
        ].sort((a, b) => a - b),
        single = r.int(0, distinct.length - 1);
      return {
        values: distinct.flatMap((v, i) => (i === single ? [v] : [v, v])),
      };
    },
    {
      values: Array.from({ length: 500 }, (_, i) => [i, i])
        .flat()
        .concat([999]),
    },
  ),
  k(
    "capacity-to-ship-packages-within-d-days",
    shippingInput,
    ({ weights, days }) => capacitySearch(weights, days),
    ({ weights, days }) =>
      partitionOracle(weights, Math.min(days, weights.length)),
    ({ weights, days }) => Math.ceil(weights.reduce((s, v) => s + v, 0) / days),
    (r) => ({
      weights: Array.from({ length: r.int(1, 16) }, () => r.int(1, 40)),
      days: r.int(1, 20),
    }),
    { weights: Array<number>(128).fill(1024), days: 17 },
  ),
  k(
    "find-peak-element",
    z
      .object({
        values: values
          .min(1)
          .refine((a) => a.every((v, i) => !i || v !== a[i - 1])),
      })
      .strict(),
    ({ values }) => {
      let low = 0,
        high = values.length - 1;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (values[middle]! < values[middle + 1]!) low = middle + 1;
        else high = middle;
      }
      return low;
    },
    ({ values }) =>
      values.findIndex(
        (v, i) =>
          (!i || v > values[i - 1]!) &&
          (i === values.length - 1 || v > values[i + 1]!),
      ),
    ({ values }) => values.indexOf(Math.min(...values)),
    (r) => {
      const values: number[] = [];
      for (let i = 0, n = r.int(1, 30); i < n; i++) {
        let v = r.int(-40, 40);
        while (i && v === values[i - 1]) v = r.int(-40, 40);
        values.push(v);
      }
      return { values };
    },
    { values: Array.from({ length: 1024 }, (_, i) => (i % 2 ? i : 0)) },
  ),
  k(
    "successful-pairs-of-spells-and-potions",
    z
      .object({
        spells: z.array(z.number().int().min(1).max(1_000_000)).max(128),
        potions: z.array(z.number().int().min(1).max(1_000_000)).max(256),
        success: z.number().int().min(1).max(1_000_000_000_000),
      })
      .strict(),
    ({ spells, potions, success }) => {
      const sorted = potions.slice().sort((a, b) => a - b);
      return spells.map((spell) => {
        let low = 0,
          high = sorted.length;
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          if (spell * sorted[middle]! >= success) high = middle;
          else low = middle + 1;
        }
        return sorted.length - low;
      });
    },
    ({ spells, potions, success }) =>
      spells.map(
        (spell) => potions.filter((potion) => spell * potion >= success).length,
      ),
    ({ spells, potions, success }) =>
      spells.map(
        (spell) => potions.filter((potion) => spell * potion > success).length,
      ),
    (r) => ({
      spells: Array.from({ length: r.int(0, 16) }, () => r.int(1, 20)),
      potions: Array.from({ length: r.int(0, 24) }, () => r.int(1, 20)),
      success: r.int(1, 400),
    }),
    {
      spells: Array<number>(128).fill(1_000_000),
      potions: Array<number>(256).fill(1_000_000),
      success: 1_000_000_000_000,
    },
  ),
  k(
    "search-a-2d-matrix",
    z
      .object({
        matrix: z.array(z.array(integer).min(1).max(32)).max(32),
        target: integer,
      })
      .strict()
      .refine(({ matrix }) => {
        if (!matrix.length) return true;
        const width = matrix[0]!.length,
          flat = matrix.flat();
        return (
          matrix.every((row) => row.length === width) &&
          flat.every((v, i) => !i || flat[i - 1]! < v)
        );
      }),
    ({ matrix, target }) => {
      if (!matrix.length) return false;
      const width = matrix[0]!.length;
      let low = 0,
        high = matrix.length * width - 1;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2),
          value = matrix[Math.floor(middle / width)]![middle % width]!;
        if (value === target) return true;
        if (value < target) low = middle + 1;
        else high = middle - 1;
      }
      return false;
    },
    ({ matrix, target }) => matrix.some((row) => row.includes(target)),
    ({ matrix, target }) => matrix[0]?.includes(target) ?? false,
    (r) => {
      const rows = r.int(0, 6),
        width = r.int(1, 6);
      let v = -100;
      const matrix = Array.from({ length: rows }, () =>
        Array.from({ length: width }, () => {
          v += r.int(1, 5);
          return v;
        }),
      );
      const flat = matrix.flat();
      return {
        matrix,
        target:
          flat.length && r.int(0, 1)
            ? flat[r.int(0, flat.length - 1)]!
            : r.int(-100, 100),
      };
    },
    {
      matrix: Array.from({ length: 32 }, (_, row) =>
        Array.from({ length: 32 }, (_, col) => 2 * (32 * row + col) - 1024),
      ),
      target: 1022,
    },
  ),
  k(
    "koko-eating-bananas",
    z
      .object({
        piles: z.array(z.number().int().min(1).max(4096)).min(1).max(128),
        hours: z.number().int().min(1).max(1_000_000),
      })
      .strict()
      .refine((a) => a.hours >= a.piles.length),
    ({ piles, hours }) => {
      let low = 1,
        high = Math.max(...piles);
      while (low < high) {
        const speed = Math.floor((low + high) / 2),
          needed = piles.reduce((s, pile) => s + Math.ceil(pile / speed), 0);
        if (needed <= hours) high = speed;
        else low = speed + 1;
      }
      return low;
    },
    ({ piles, hours }) => {
      for (let speed = 1; speed <= Math.max(...piles); speed++) {
        let used = 0;
        for (const pile of piles) used += Math.floor((pile - 1) / speed) + 1;
        if (used <= hours) return speed;
      }
      throw Error("IMPOSSIBLE_VALID_INPUT");
    },
    ({ piles, hours }) =>
      Math.max(1, Math.ceil(piles.reduce((s, v) => s + v, 0) / hours)),
    (r) => {
      const piles = Array.from({ length: r.int(1, 16) }, () => r.int(1, 100));
      return { piles, hours: r.int(piles.length, 8 * piles.length) };
    },
    { piles: Array<number>(128).fill(4096), hours: 129 },
  ),
  k(
    "minimize-the-maximum-difference-of-pairs",
    pairsInput,
    ({ values, pairs }) => {
      if (!pairs) return 0;
      const a = values.slice().sort((a, b) => a - b);
      let low = 0,
        high = a[a.length - 1]! - a[0]!;
      while (low < high) {
        const difference = Math.floor((low + high) / 2);
        let formed = 0;
        for (let i = 0; i + 1 < a.length;)
          if (a[i + 1]! - a[i]! <= difference) {
            formed++;
            i += 2;
          } else i++;
        if (formed >= pairs) high = difference;
        else low = difference + 1;
      }
      return low;
    },
    ({ values, pairs }) => {
      const a = values.slice().sort((a, b) => a - b);
      let previous = Array<number>(a.length + 1).fill(0);
      for (let chosen = 1; chosen <= pairs; chosen++) {
        const current = Array<number>(a.length + 1).fill(Infinity);
        for (let size = 2 * chosen; size <= a.length; size++)
          current[size] = Math.min(
            current[size - 1]!,
            Math.max(previous[size - 2]!, a[size - 1]! - a[size - 2]!),
          );
        previous = current;
      }
      return previous[a.length]!;
    },
    ({ values, pairs }) => {
      if (!pairs) return 0;
      const a = values.slice().sort((a, b) => a - b);
      return a
        .slice(1)
        .map((v, i) => v - a[i]!)
        .sort((a, b) => a - b)[pairs - 1]!;
    },
    (r) => {
      const values = Array.from({ length: r.int(0, 18) }, () => r.int(-20, 20));
      return { values, pairs: r.int(0, Math.floor(values.length / 2)) };
    },
    {
      values: Array.from({ length: 128 }, (_, i) =>
        i < 3 ? i : 10_000 + 1000 * i,
      ),
      pairs: 64,
    },
  ),
  k(
    "find-minimum-in-rotated-sorted-array",
    z.object({ values: distinctRotation.refine((a) => a.length > 0) }).strict(),
    ({ values }) => {
      let low = 0,
        high = values.length - 1;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (values[middle]! > values[high]!) low = middle + 1;
        else high = middle;
      }
      return values[low]!;
    },
    ({ values }) => Math.min(...values),
    ({ values }) => values[0]!,
    (r) => {
      let values = rotateRandom(r, false);
      if (!values.length) values = [r.int(-20, 20)];
      return { values };
    },
    {
      values: Array.from({ length: 1024 }, (_, i) => ((i + 513) % 1024) - 512),
    },
  ),
  k(
    "search-in-rotated-sorted-array",
    z.object({ values: distinctRotation, target: integer }).strict(),
    ({ values, target }) => rotatedSearch(values, target, false),
    ({ values, target }) => values.indexOf(target),
    ({ values, target }) => ordinarySearch(values, target),
    (r) => {
      const values = rotateRandom(r, false);
      return {
        values,
        target:
          values.length && r.int(0, 1)
            ? values[r.int(0, values.length - 1)]!
            : r.int(-35, 35),
      };
    },
    {
      values: Array.from({ length: 1024 }, (_, i) => ((i + 513) % 1024) - 512),
      target: 1,
    },
  ),
  k(
    "search-in-rotated-sorted-array-ii",
    z.object({ values: duplicateRotation, target: integer }).strict(),
    ({ values, target }) => rotatedSearch(values, target, true) >= 0,
    ({ values, target }) => values.includes(target),
    ({ values, target }) => rotatedSearch(values, target, false) >= 0,
    (r) => {
      const values = rotateRandom(r, true);
      return {
        values,
        target:
          values.length && r.int(0, 1)
            ? values[r.int(0, values.length - 1)]!
            : r.int(-35, 35),
      };
    },
    { values: [1, 0, ...Array<number>(1022).fill(1)], target: 0 },
  ),
  k(
    "time-based-key-value-store",
    storeInput,
    ({ operations }) => {
      const store = new Map<string, { timestamp: number; value: string }[]>(),
        out: (string | null)[] = [];
      for (const op of operations) {
        if (op.type === "set") {
          const entries = store.get(op.key) ?? [];
          entries.push({ timestamp: op.timestamp, value: op.value });
          store.set(op.key, entries);
          out.push(null);
        } else {
          const entries = store.get(op.key) ?? [];
          let low = 0,
            high = entries.length;
          while (low < high) {
            const middle = Math.floor((low + high) / 2);
            if (entries[middle]!.timestamp <= op.timestamp) low = middle + 1;
            else high = middle;
          }
          out.push(low ? entries[low - 1]!.value : "");
        }
      }
      return out;
    },
    ({ operations }) => {
      const writes: { key: string; timestamp: number; value: string }[] = [],
        out: (string | null)[] = [];
      for (const op of operations) {
        if (op.type === "set") {
          writes.push({
            key: op.key,
            timestamp: op.timestamp,
            value: op.value,
          });
          out.push(null);
        } else {
          let best = -1,
            value = "";
          for (const write of writes)
            if (
              write.key === op.key &&
              write.timestamp <= op.timestamp &&
              write.timestamp > best
            ) {
              best = write.timestamp;
              value = write.value;
            }
          out.push(value);
        }
      }
      return out;
    },
    ({ operations }) => {
      const store = new Map<string, string>(),
        out: (string | null)[] = [];
      for (const op of operations)
        if (op.type === "set") {
          store.set(op.key + ":" + op.timestamp, op.value);
          out.push(null);
        } else out.push(store.get(op.key + ":" + op.timestamp) ?? "");
      return out;
    },
    storeRandom,
    {
      operations: Array.from({ length: 128 }, (_, i) => [
        {
          type: "set" as const,
          key: "tide",
          value: i % 2 ? "blue" : "green",
          timestamp: i * 3,
        },
        { type: "get" as const, key: "tide", timestamp: i * 3 + 1 },
      ]).flat(),
    },
  ),
  k(
    "find-first-and-last-position-of-element-in-sorted-array",
    dupTarget,
    ({ values, target }) => {
      const start = lowerBound(values, target);
      return start === values.length || values[start] !== target
        ? [-1, -1]
        : [start, lowerBound(values, target, true) - 1];
    },
    ({ values, target }) => [
      values.indexOf(target),
      values.lastIndexOf(target),
    ],
    ({ values, target }) => {
      const index = values.indexOf(target);
      return [index, index];
    },
    (r) => targetRandom(r),
    { values: Array<number>(1024).fill(5), target: 5 },
  ),
  k(
    "maximum-number-of-removable-characters",
    removalInput,
    ({ text, pattern, removable }) => {
      const removalOrder = Array<number>(text.length).fill(Infinity);
      removable.forEach((index, order) => {
        removalOrder[index] = order;
      });
      const survives = (count: number) => {
        let matched = 0;
        for (let i = 0; i < text.length; i++)
          if (removalOrder[i]! >= count && text[i] === pattern[matched])
            matched++;
        return matched === pattern.length;
      };
      let low = 0,
        high = removable.length;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (survives(middle)) low = middle;
        else high = middle - 1;
      }
      return low;
    },
    ({ text, pattern, removable }) => {
      const deleted = new Set<number>();
      let answer = 0;
      for (let count = 0; count <= removable.length; count++) {
        if (count) deleted.add(removable[count - 1]!);
        const remaining = [...text]
          .filter((_, index) => !deleted.has(index))
          .join("");
        let position = -1,
          valid = true;
        for (const c of pattern) {
          position = remaining.indexOf(c, position + 1);
          if (position < 0) {
            valid = false;
            break;
          }
        }
        if (!valid) break;
        answer = count;
      }
      return answer;
    },
    ({ text, pattern, removable }) => {
      let answer = 0;
      for (let count = 0; count <= removable.length; count++) {
        const deleted = new Set(removable.slice(0, count)),
          remaining = [...text].filter((_, i) => !deleted.has(i)).join("");
        if (!remaining.includes(pattern)) break;
        answer = count;
      }
      return answer;
    },
    (r) => {
      const text = r.word(r.int(0, 28)),
        pattern = [...text].filter(() => r.int(0, 2) === 0).join(""),
        removable = shuffle(
          Array.from({ length: text.length }, (_, i) => i),
          r,
        ).slice(0, r.int(0, text.length));
      return { text, pattern, removable };
    },
    {
      text: "ab".repeat(128),
      pattern: "b".repeat(64),
      removable: Array.from({ length: 128 }, (_, i) => 2 * i).concat(
        Array.from({ length: 128 }, (_, i) => 2 * i + 1),
      ),
    },
  ),
  k(
    "populating-next-right-pointers-in-each-node",
    treeInput,
    ({ root, nodes }) => {
      if (root === null) return [];
      const byId = new Map(nodes.map((node) => [node.id, node])),
        next = new Map<number, number | null>([[root, null]]);
      let level: number | null = root;
      while (level !== null && byId.get(level)!.left !== null) {
        for (
          let at: number | null = level;
          at !== null;
          at = next.get(at) ?? null
        ) {
          const node = byId.get(at)!,
            rightParent = next.get(at) ?? null;
          next.set(node.left!, node.right);
          next.set(
            node.right!,
            rightParent === null ? null : byId.get(rightParent)!.left,
          );
        }
        level = byId.get(level)!.left;
      }
      return nodes
        .map((node) => ({ id: node.id, next: next.get(node.id) ?? null }))
        .sort((a, b) => a.id - b.id);
    },
    ({ root, nodes }) => {
      if (root === null) return [];
      const byId = new Map(nodes.map((node) => [node.id, node])),
        out: { id: number; next: number | null }[] = [];
      let level = [root];
      while (level.length) {
        const children: number[] = [];
        for (let i = 0; i < level.length; i++) {
          const node = byId.get(level[i]!)!;
          out.push({ id: node.id, next: level[i + 1] ?? null });
          if (node.left !== null) children.push(node.left, node.right!);
        }
        level = children;
      }
      return out.sort((a, b) => a.id - b.id);
    },
    ({ nodes }) => {
      const next = new Map<number, number | null>();
      for (const node of nodes)
        if (node.left !== null) {
          next.set(node.left, node.right);
          next.set(node.right!, null);
        }
      return nodes
        .map((node) => ({ id: node.id, next: next.get(node.id) ?? null }))
        .sort((a, b) => a.id - b.id);
    },
    (r) => {
      const depth = r.int(0, 5),
        ids = shuffle(
          Array.from({ length: 2 ** depth - 1 }, (_, i) => 7 * i + 3),
          r,
        ),
        tree = perfectTree(ids);
      tree.nodes = shuffle(tree.nodes, r);
      return tree;
    },
    perfectTree(Array.from({ length: 255 }, (_, i) => 1000 - i)),
  ),
  k(
    "search-suggestions-system",
    z
      .object({
        products: z
          .array(
            z
              .string()
              .min(1)
              .max(20)
              .regex(/^[a-z]+$/),
          )
          .max(300)
          .refine((a) => new Set(a).size === a.length),
        searchWord: z
          .string()
          .max(30)
          .regex(/^[a-z]*$/),
      })
      .strict(),
    ({ products, searchWord }) => {
      const sorted = products.slice().sort(),
        out: string[][] = [];
      for (let length = 1; length <= searchWord.length; length++) {
        const prefix = searchWord.slice(0, length);
        let low = 0,
          high = sorted.length;
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          if (sorted[middle]! < prefix) low = middle + 1;
          else high = middle;
        }
        out.push(
          sorted.slice(low, low + 3).filter((name) => name.startsWith(prefix)),
        );
      }
      return out;
    },
    ({ products, searchWord }) =>
      Array.from({ length: searchWord.length }, (_, i) =>
        products
          .filter((name) => name.startsWith(searchWord.slice(0, i + 1)))
          .sort()
          .slice(0, 3),
      ),
    ({ products, searchWord }) =>
      Array.from({ length: searchWord.length }, (_, i) =>
        products
          .filter((name) => name.startsWith(searchWord.slice(0, i + 1)))
          .slice(0, 3),
      ),
    (r) => ({
      products: [
        ...new Set(
          Array.from({ length: r.int(0, 35) }, () => r.word(r.int(1, 8))),
        ),
      ],
      searchWord: r.word(r.int(0, 10)),
    }),
    {
      products: Array.from(
        { length: 300 },
        (_, i) =>
          "a".repeat(17) +
          String.fromCharCode(97 + Math.floor(i / 26)) +
          String.fromCharCode(97 + (i % 26)),
      ).reverse(),
      searchWord: "a".repeat(30),
    },
  ),
  k(
    "split-array-largest-sum",
    splitInput,
    ({ values, parts }) => capacitySearch(values, parts),
    ({ values, parts }) => partitionOracle(values, parts),
    ({ values, parts }) =>
      Math.max(
        Math.max(...values),
        Math.ceil(values.reduce((s, v) => s + v, 0) / parts),
      ),
    (r) => {
      const values = Array.from({ length: r.int(1, 18) }, () => r.int(0, 40));
      return { values, parts: r.int(1, values.length) };
    },
    {
      values: Array.from({ length: 100 }, (_, i) => (i % 2 ? 0 : 1_000_000)),
      parts: 33,
    },
  ),
  k(
    "median-of-two-sorted-arrays",
    z
      .object({ a: sorted, b: sorted })
      .strict()
      .refine((v) => v.a.length + v.b.length > 0),
    ({ a, b }) => {
      const x = a.length <= b.length ? a : b,
        y = a.length <= b.length ? b : a,
        leftCount = Math.floor((x.length + y.length + 1) / 2);
      let low = 0,
        high = x.length;
      while (low <= high) {
        const i = Math.floor((low + high) / 2),
          j = leftCount - i,
          xl = i ? x[i - 1]! : -Infinity,
          xr = i < x.length ? x[i]! : Infinity,
          yl = j ? y[j - 1]! : -Infinity,
          yr = j < y.length ? y[j]! : Infinity;
        if (xl <= yr && yl <= xr)
          return (x.length + y.length) % 2
            ? Math.max(xl, yl)
            : (Math.max(xl, yl) + Math.min(xr, yr)) / 2;
        if (xl > yr) high = i - 1;
        else low = i + 1;
      }
      throw Error("IMPOSSIBLE_VALID_INPUT");
    },
    ({ a, b }) => {
      const merged = [...a, ...b].sort((x, y) => x - y),
        middle = Math.floor(merged.length / 2);
      return merged.length % 2
        ? merged[middle]!
        : (merged[middle - 1]! + merged[middle]!) / 2;
    },
    ({ a, b }) => {
      const merged = [...a, ...b].sort((x, y) => x - y);
      return merged[Math.floor(merged.length / 2)]!;
    },
    (r) => {
      const a = sortedRandom(r),
        b = sortedRandom(r);
      if (!a.length && !b.length) b.push(r.int(-20, 20));
      return { a, b };
    },
    {
      a: Array.from({ length: 1024 }, (_, i) => 2 * i - 1024),
      b: Array.from({ length: 1024 }, (_, i) => 2 * i - 1023),
    },
  ),
];
