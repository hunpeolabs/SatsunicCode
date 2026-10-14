import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-20).max(20),
  values = z.array(integer).max(10),
  distinct = values.refine((a) => new Set(a).size === a.length),
  permutationValues = values.max(6),
  positive = z.number().int().min(1).max(1_000_000),
  smallPositive = z.number().int().min(1).max(30);
const sorted = (a: readonly number[]) => [...a].sort((x, y) => x - y);
function maskSubsets(values: readonly number[]) {
  const result: number[][] = [];
  for (let mask = 0; mask < 2 ** values.length; mask++) {
    const subset = values.filter((_, i) => mask & (1 << i));
    result.push(sorted(subset));
  }
  return result;
}
function uniqueRows(rows: number[][]) {
  return [...new Map(rows.map((row) => [JSON.stringify(row), row])).values()];
}
function permutations(values: readonly number[]) {
  const current = sorted(values),
    result: number[][] = [];
  for (;;) {
    result.push([...current]);
    let i = current.length - 2;
    while (i >= 0 && current[i]! >= current[i + 1]!) i--;
    if (i < 0) break;
    let j = current.length - 1;
    while (current[j]! <= current[i]!) j--;
    [current[i], current[j]] = [current[j]!, current[i]!];
    let left = i + 1,
      right = current.length - 1;
    while (left < right) {
      [current[left], current[right]] = [current[right]!, current[left]!];
      left++;
      right--;
    }
  }
  return result;
}
function indexedPermutations(values: readonly number[]) {
  const used = Array<boolean>(values.length).fill(false),
    path: number[] = [],
    result: number[][] = [];
  function visit() {
    if (path.length === values.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < values.length; i++)
      if (!used[i]) {
        used[i] = true;
        path.push(values[i]!);
        visit();
        path.pop();
        used[i] = false;
      }
  }
  visit();
  return result;
}
function unlimited(candidates: readonly number[], target: number) {
  const choices = sorted([...new Set(candidates)]),
    dp: number[][][] = Array.from({ length: target + 1 }, () => []);
  dp[0]!.push([]);
  for (const value of choices)
    for (let sum = value; sum <= target; sum++)
      for (const path of dp[sum - value]!) dp[sum]!.push([...path, value]);
  return dp[target]!;
}
function chooseBits(n: number, k: number, base = 1) {
  const result: number[][] = [];
  for (let mask = 0; mask < 2 ** n; mask++) {
    const row: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) row.push(i + base);
    if (row.length === k) result.push(row);
  }
  return result;
}
const randomDistinct = (r: AuthorRandom, max: number) => {
  const pool = Array.from({ length: 21 }, (_, i) => i - 10);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, r.int(0, max));
};
const randomValues = (r: AuthorRandom, max = 6) =>
  Array.from({ length: r.int(0, max) }, () => r.int(-2, 2));
const combinationSchema = z
  .object({
    candidates: z
      .array(smallPositive)
      .max(8)
      .refine((a) => new Set(a).size === a.length),
    target: z.number().int().min(0).max(20),
  })
  .strict();
const combinationTwoSchema = z
  .object({
    values: z.array(smallPositive).max(10),
    target: z.number().int().min(0).max(30),
  })
  .strict();
const boardSchema = z
  .object({
    board: z.array(z.array(z.string().regex(/^[a-z]$/)).max(6)).max(6),
    word: z
      .string()
      .min(1)
      .max(8)
      .regex(/^[a-z]+$/),
  })
  .strict()
  .refine((v) =>
    v.board.every((row) => row.length === (v.board[0]?.length ?? 0)),
  );
const isPalindrome = (text: string) => text === [...text].reverse().join("");
const ipPiece = (s: string, allowZeros = false) =>
  s.length >= 1 &&
  s.length <= 3 &&
  (allowZeros || s.length === 1 || s[0] !== "0") &&
  Number(s) <= 255;
function addresses(digits: string, allowZeros = false) {
  const result: string[] = [];
  for (let a = 1; a < digits.length; a++)
    for (let b = a + 1; b < digits.length; b++)
      for (let c = b + 1; c < digits.length; c++) {
        const pieces = [
          digits.slice(0, a),
          digits.slice(a, b),
          digits.slice(b, c),
          digits.slice(c),
        ];
        if (
          pieces.every((piece) => {
            if (piece.length === 0 || piece.length > 3) return false;
            if (!allowZeros && piece.length > 1 && piece.charAt(0) === "0")
              return false;
            let value = 0;
            for (let index = 0; index < piece.length; index++) {
              const digit = piece.charCodeAt(index) - 48;
              if (digit < 0 || digit > 9) return false;
              value = value * 10 + digit;
            }
            return value <= 255;
          })
        )
          result.push(pieces.join("."));
      }
  return result;
}
const letters: Record<string, string> = {
  2: "abc",
  3: "def",
  4: "ghi",
  5: "jkl",
  6: "mno",
  7: "pqrs",
  8: "tuv",
  9: "wxyz",
};
function phoneProduct(digits: string, omitS = false) {
  if (!digits) return [];
  let result = [""];
  for (const digit of digits) {
    const mapped = omitS && digit === "7" ? "pqr" : letters[digit]!;
    result = result.flatMap((prefix) =>
      [...mapped].map((letter) => prefix + letter),
    );
  }
  return result;
}
function bucketPacking(values: readonly number[], k: number) {
  if (values.length < k || !values.length) return false;
  const total = values.reduce((a, b) => a + b, 0);
  if (total % k) return false;
  const target = total / k,
    ordered = [...values].sort((a, b) => b - a);
  if (ordered[0]! > target) return false;
  const buckets = Array<number>(k).fill(0);
  function visit(index: number): boolean {
    if (index === ordered.length) return true;
    const seen = new Set<number>();
    for (let b = 0; b < k; b++) {
      const sum = buckets[b]!;
      if (seen.has(sum) || sum + ordered[index]! > target) continue;
      seen.add(sum);
      buckets[b] = sum + ordered[index]!;
      if (visit(index + 1)) return true;
      buckets[b] = sum;
    }
    return false;
  }
  return visit(0);
}
function maskPacking(values: readonly number[], k: number) {
  if (!values.length || values.length < k) return false;
  const total = values.reduce((a, b) => a + b, 0);
  if (total % k) return false;
  const target = total / k,
    dp = Array<number>(2 ** values.length).fill(-1);
  dp[0] = 0;
  for (let mask = 0; mask < dp.length; mask++)
    if (dp[mask]! >= 0)
      for (let i = 0; i < values.length; i++)
        if (!(mask & (1 << i)) && dp[mask]! + values[i]! <= target)
          dp[mask | (1 << i)] = (dp[mask]! + values[i]!) % target;
  return dp.at(-1) === 0;
}
function descendingCuts(digits: string, rejectZeros = false) {
  for (let mask = 1; mask < 2 ** (digits.length - 1); mask++) {
    const parts: string[] = [];
    let start = 0;
    for (let i = 0; i < digits.length - 1; i++)
      if (mask & (1 << i)) {
        parts.push(digits.slice(start, i + 1));
        start = i + 1;
      }
    parts.push(digits.slice(start));
    if (rejectZeros && parts.some((s) => s.length > 1 && s[0] === "0"))
      continue;
    const numbers = parts.map((s) => BigInt(s));
    if (numbers.every((n, i) => i === 0 || numbers[i - 1] === n + 1n))
      return true;
  }
  return false;
}
const binarySchema = z
  .object({
    words: z
      .array(z.string().regex(/^[01]+$/))
      .min(1)
      .max(12),
  })
  .strict()
  .refine(
    (v) =>
      new Set(v.words).size === v.words.length &&
      v.words.every((w) => w.length === v.words.length),
  );
const partitionSchema = z
  .object({
    values: z.array(positive).min(1).max(12),
    k: z.number().int().min(1).max(12),
  })
  .strict()
  .refine((v) => v.k <= v.values.length);
function queenPlacements(n: number) {
  const result: number[][] = [];
  for (const columns of permutations(Array.from({ length: n }, (_, i) => i))) {
    let rising = 0,
      falling = 0,
      valid = true;
    for (let row = 0; row < n; row++) {
      const up = 1 << (row + columns[row]!),
        down = 1 << (row - columns[row]! + n - 1);
      if (rising & up || falling & down) {
        valid = false;
        break;
      }
      rising |= up;
      falling |= down;
    }
    if (valid) result.push(columns);
  }
  return result;
}
function queenCount(n: number) {
  const all = (1 << n) - 1;
  function visit(columns: number, left: number, right: number): number {
    if (columns === all) return 1;
    let choices = all & ~(columns | left | right),
      count = 0;
    while (choices) {
      const bit = choices & -choices;
      choices -= bit;
      count += visit(columns | bit, (left | bit) << 1, (right | bit) >>> 1);
    }
    return count;
  }
  return visit(0, 0, 0);
}
const queenBoard = (columns: readonly number[]) =>
  columns.map(
    (column) =>
      ".".repeat(column) + "Q" + ".".repeat(columns.length - column - 1),
  );
const endpoint = z.number().int().min(-1_000_000).max(1_000_000),
  closed = z.tuple([endpoint, endpoint]).refine(([a, b]) => a <= b),
  nonemptyInterval = z.tuple([endpoint, endpoint]).refine(([a, b]) => a < b),
  intervals = z.array(closed).max(1000),
  meetings = z.array(nonemptyInterval).max(1000);
type Interval = [number, number];
function mergeGraph(intervals: readonly Interval[]) {
  const seen = Array<boolean>(intervals.length).fill(false),
    result: Interval[] = [];
  for (let start = 0; start < intervals.length; start++)
    if (!seen[start]) {
      seen[start] = true;
      const queue = [start];
      let low = Infinity,
        high = -Infinity;
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const id = queue[cursor]!,
          range = intervals[id]!;
        low = Math.min(low, range[0]);
        high = Math.max(high, range[1]);
        for (let other = 0; other < intervals.length; other++)
          if (
            !seen[other] &&
            Math.max(range[0], intervals[other]![0]) <=
              Math.min(range[1], intervals[other]![1])
          ) {
            seen[other] = true;
            queue.push(other);
          }
      }
      result.push([low, high]);
    }
  return result.sort((a, b) => a[0] - b[0]);
}
function mergeSweep(intervals: readonly Interval[], adjacent = false) {
  const ordered = intervals
      .map((i) => [...i] as Interval)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    result: Interval[] = [];
  for (const current of ordered) {
    const previous = result.at(-1);
    if (previous && current[0] <= previous[1] + (adjacent ? 1 : 0))
      previous[1] = Math.max(previous[1], current[1]);
    else result.push(current);
  }
  return result;
}
function minRemovals(intervals: readonly Interval[], strict = false) {
  let end = -Infinity,
    kept = 0;
  for (const interval of [...intervals].sort(
    (a, b) => a[1] - b[1] || a[0] - b[0],
  ))
    if (strict ? interval[0] > end : interval[0] >= end) {
      kept++;
      end = interval[1];
    }
  return intervals.length - kept;
}
class Heap<T> {
  private data: T[] = [];
  constructor(privateCompare: (a: T, b: T) => number) {
    this.compare = privateCompare;
  }
  private compare: (a: T, b: T) => number;
  get size() {
    return this.data.length;
  }
  peek() {
    return this.data[0];
  }
  push(value: T) {
    this.data.push(value);
    let i = this.data.length - 1;
    while (i) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.data[parent]!, this.data[i]!) <= 0) break;
      [this.data[parent], this.data[i]] = [this.data[i]!, this.data[parent]!];
      i = parent;
    }
  }
  pop() {
    if (!this.data.length) return undefined;
    const first = this.data[0]!,
      last = this.data.pop()!;
    if (this.data.length) {
      this.data[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1,
          right = left + 1;
        let best = i;
        if (
          left < this.data.length &&
          this.compare(this.data[left]!, this.data[best]!) < 0
        )
          best = left;
        if (
          right < this.data.length &&
          this.compare(this.data[right]!, this.data[best]!) < 0
        )
          best = right;
        if (best === i) break;
        [this.data[best], this.data[i]] = [this.data[i]!, this.data[best]!];
        i = best;
      }
    }
    return first;
  }
}
const randomIntervals = (
  r: AuthorRandom,
  max = 18,
  allowPoint = false,
): Interval[] =>
  Array.from({ length: r.int(0, max) }, () => {
    const start = r.int(-12, 12);
    return [start, r.int(start + (allowPoint ? 0 : 1), 15)];
  });
const streamSchema = z
  .object({
    operations: z
      .array(
        z.union([
          z
            .object({
              op: z.literal("add"),
              value: z.number().int().min(0).max(1000),
            })
            .strict(),
          z.object({ op: z.literal("getIntervals") }).strict(),
        ]),
      )
      .max(100),
  })
  .strict();

export const backtrackingIntervalsKits = [
  k(
    "subsets",
    z.object({ values: distinct }).strict(),
    ({ values }) => {
      const ordered = sorted(values),
        path: number[] = [],
        result: number[][] = [];
      function visit(i: number) {
        if (i === ordered.length) {
          result.push([...path]);
          return;
        }
        visit(i + 1);
        path.push(ordered[i]!);
        visit(i + 1);
        path.pop();
      }
      visit(0);
      return result;
    },
    ({ values }) => maskSubsets(values),
    ({ values }) => maskSubsets(values).filter((row) => row.length > 0),
    (r) => ({ values: randomDistinct(r, 6) }),
    { values: Array.from({ length: 10 }, (_, i) => i - 20) },
  ),
  k(
    "combination-sum",
    combinationSchema,
    ({ candidates, target }) => {
      const ordered = sorted(candidates),
        path: number[] = [],
        result: number[][] = [];
      function visit(start: number, remaining: number) {
        if (!remaining) {
          result.push([...path]);
          return;
        }
        for (
          let i = start;
          i < ordered.length && ordered[i]! <= remaining;
          i++
        ) {
          path.push(ordered[i]!);
          visit(i, remaining - ordered[i]!);
          path.pop();
        }
      }
      visit(0, target);
      return result;
    },
    ({ candidates, target }) => unlimited(candidates, target),
    ({ candidates, target }) =>
      maskSubsets(candidates).filter(
        (row) => row.reduce((a, b) => a + b, 0) === target,
      ),
    (r) => ({
      candidates: [
        ...new Set(Array.from({ length: r.int(0, 6) }, () => r.int(1, 8))),
      ],
      target: r.int(0, 10),
    }),
    { candidates: [1, 2, 3, 4, 5, 6, 7, 8], target: 20 },
  ),
  k(
    "combinations",
    z
      .object({
        n: z.number().int().min(0).max(10),
        k: z.number().int().min(0).max(10),
      })
      .strict()
      .refine((v) => v.k <= v.n),
    ({ n, k }) => {
      const result: number[][] = [],
        path: number[] = [];
      function visit(start: number) {
        if (path.length === k) {
          result.push([...path]);
          return;
        }
        for (let value = start; value <= n - (k - path.length) + 1; value++) {
          path.push(value);
          visit(value + 1);
          path.pop();
        }
      }
      visit(1);
      return result;
    },
    ({ n, k }) => chooseBits(n, k),
    ({ n, k }) => chooseBits(n, k, 0),
    (r) => {
      const n = r.int(0, 8);
      return { n, k: r.int(0, n) };
    },
    { n: 10, k: 5 },
  ),
  k(
    "permutations",
    z
      .object({
        values: permutationValues.refine((a) => new Set(a).size === a.length),
      })
      .strict(),
    ({ values }) => indexedPermutations(values),
    ({ values }) => permutations(values),
    ({ values }) => [sorted(values)],
    (r) => ({ values: randomDistinct(r, 4) }),
    { values: [-20, -19, -18, -17, -16, -15] },
  ),
  k(
    "subsets-ii",
    z.object({ values }).strict(),
    ({ values }) => {
      const ordered = sorted(values),
        path: number[] = [],
        result: number[][] = [];
      function visit(start: number) {
        result.push([...path]);
        for (let i = start; i < ordered.length; i++) {
          if (i > start && ordered[i] === ordered[i - 1]) continue;
          path.push(ordered[i]!);
          visit(i + 1);
          path.pop();
        }
      }
      visit(0);
      return result;
    },
    ({ values }) => uniqueRows(maskSubsets(values)),
    ({ values }) => maskSubsets(values),
    (r) => ({ values: randomValues(r) }),
    { values: Array.from({ length: 10 }, (_, i) => i - 20) },
  ),
  k(
    "combination-sum-ii",
    combinationTwoSchema,
    ({ values, target }) => {
      const ordered = sorted(values),
        result: number[][] = [],
        path: number[] = [];
      function visit(start: number, remaining: number) {
        if (!remaining) {
          result.push([...path]);
          return;
        }
        for (
          let i = start;
          i < ordered.length && ordered[i]! <= remaining;
          i++
        ) {
          if (i > start && ordered[i] === ordered[i - 1]) continue;
          path.push(ordered[i]!);
          visit(i + 1, remaining - ordered[i]!);
          path.pop();
        }
      }
      visit(0, target);
      return result;
    },
    ({ values, target }) =>
      uniqueRows(
        maskSubsets(values).filter(
          (row) => row.reduce((a, b) => a + b, 0) === target,
        ),
      ),
    ({ values, target }) =>
      maskSubsets([...new Set(values)]).filter(
        (row) => row.reduce((a, b) => a + b, 0) === target,
      ),
    (r) => ({
      values: Array.from({ length: r.int(0, 8) }, () => r.int(1, 8)),
      target: r.int(0, 15),
    }),
    { values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], target: 27 },
  ),
  k(
    "permutations-ii",
    z.object({ values: permutationValues }).strict(),
    ({ values }) => {
      const counts = new Map<number, number>();
      for (const value of values)
        counts.set(value, (counts.get(value) ?? 0) + 1);
      const path: number[] = [],
        result: number[][] = [];
      function visit() {
        if (path.length === values.length) {
          result.push([...path]);
          return;
        }
        for (const [value, count] of counts)
          if (count) {
            counts.set(value, count - 1);
            path.push(value);
            visit();
            path.pop();
            counts.set(value, count);
          }
      }
      visit();
      return result;
    },
    ({ values }) => permutations(values),
    ({ values }) => indexedPermutations(values),
    (r) => ({ values: randomValues(r, 4) }),
    { values: [-20, -19, -18, -17, -16, -15] },
  ),
  k(
    "word-search",
    boardSchema,
    ({ board, word }) => {
      const rows = board.length,
        columns = board[0]?.length ?? 0,
        used = Array.from({ length: rows }, () =>
          Array<boolean>(columns).fill(false),
        );
      function visit(r: number, c: number, i: number): boolean {
        if (
          r < 0 ||
          c < 0 ||
          r >= rows ||
          c >= columns ||
          used[r]![c] ||
          board[r]![c] !== word[i]
        )
          return false;
        if (i === word.length - 1) return true;
        used[r]![c] = true;
        const found =
          visit(r + 1, c, i + 1) ||
          visit(r - 1, c, i + 1) ||
          visit(r, c + 1, i + 1) ||
          visit(r, c - 1, i + 1);
        used[r]![c] = false;
        return found;
      }
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) if (visit(r, c, 0)) return true;
      return false;
    },
    ({ board, word }) => {
      const columns = board[0]?.length ?? 0;
      let states: { r: number; c: number; used: bigint }[] = [];
      for (let r = 0; r < board.length; r++)
        for (let c = 0; c < columns; c++)
          if (board[r]![c] === word[0])
            states.push({ r, c, used: 1n << BigInt(r * columns + c) });
      for (let i = 1; i < word.length; i++) {
        const next: typeof states = [];
        for (const state of states)
          for (const [dr, dc] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const r = state.r + dr!,
              c = state.c + dc!;
            if (
              r < 0 ||
              c < 0 ||
              r >= board.length ||
              c >= columns ||
              board[r]![c] !== word[i]
            )
              continue;
            const bit = 1n << BigInt(r * columns + c);
            if (!(state.used & bit))
              next.push({ r, c, used: state.used | bit });
          }
        states = next;
        if (!states.length) return false;
      }
      return states.length > 0;
    },
    ({ board, word }) => {
      const rows = board.length,
        columns = board[0]?.length ?? 0;
      function search(r: number, c: number, i: number): boolean {
        return (
          r >= 0 &&
          c >= 0 &&
          r < rows &&
          c < columns &&
          board[r]![c] === word[i] &&
          (i === word.length - 1 ||
            search(r + 1, c, i + 1) ||
            search(r - 1, c, i + 1) ||
            search(r, c + 1, i + 1) ||
            search(r, c - 1, i + 1))
        );
      }
      return board.some((row, r) => row.some((_, c) => search(r, c, 0)));
    },
    (r) => ({
      board: Array.from({ length: r.int(0, 3) }, () =>
        Array.from({ length: 3 }, () => r.word(1)),
      ),
      word: r.word(r.int(1, 5)),
    }),
    {
      board: Array.from({ length: 6 }, () => Array(6).fill("a")),
      word: "aaaaaaab",
    },
  ),
  k(
    "palindrome-partitioning",
    z
      .object({
        text: z
          .string()
          .max(9)
          .regex(/^[a-z]*$/),
      })
      .strict(),
    ({ text }) => {
      const n = text.length,
        pal = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
      for (let start = n - 1; start >= 0; start--)
        for (let end = start; end < n; end++)
          pal[start]![end] =
            text[start] === text[end] &&
            (end - start < 2 || pal[start + 1]![end - 1]!);
      const result: string[][] = [],
        path: string[] = [];
      function visit(start: number) {
        if (start === n) {
          result.push([...path]);
          return;
        }
        for (let end = start; end < n; end++)
          if (pal[start]![end]) {
            path.push(text.slice(start, end + 1));
            visit(end + 1);
            path.pop();
          }
      }
      visit(0);
      return result;
    },
    ({ text }) => {
      if (!text) return [[]];
      const result: string[][] = [];
      for (let mask = 0; mask < 2 ** (text.length - 1); mask++) {
        const parts: string[] = [];
        let start = 0;
        for (let i = 0; i < text.length - 1; i++)
          if (mask & (1 << i)) {
            parts.push(text.slice(start, i + 1));
            start = i + 1;
          }
        parts.push(text.slice(start));
        if (parts.every(isPalindrome)) result.push(parts);
      }
      return result;
    },
    ({ text }) => [[...text]],
    (r) => ({ text: r.word(r.int(0, 6)) }),
    { text: "aaaaaaaaa" },
  ),
  k(
    "restore-ip-addresses",
    z
      .object({
        digits: z
          .string()
          .max(12)
          .regex(/^[0-9]*$/),
      })
      .strict(),
    ({ digits }) => {
      const result: string[] = [],
        parts: string[] = [];
      function visit(start: number) {
        const remaining = 4 - parts.length,
          length = digits.length - start;
        if (length < remaining || length > 3 * remaining) return;
        if (!remaining) {
          result.push(parts.join("."));
          return;
        }
        for (let size = 1; size <= 3 && start + size <= digits.length; size++) {
          const piece = digits.slice(start, start + size);
          if (!ipPiece(piece)) continue;
          parts.push(piece);
          visit(start + size);
          parts.pop();
        }
      }
      visit(0);
      return result;
    },
    ({ digits }) => addresses(digits),
    ({ digits }) => addresses(digits, true),
    (r) => ({
      digits: Array.from({ length: r.int(0, 12) }, () =>
        String(r.int(0, 9)),
      ).join(""),
    }),
    { digits: "11111111" },
  ),
  k(
    "letter-combinations-of-a-phone-number",
    z
      .object({
        digits: z
          .string()
          .max(5)
          .regex(/^[2-9]*$/),
      })
      .strict(),
    ({ digits }) => {
      if (!digits) return [];
      const result: string[] = [];
      function visit(index: number, prefix: string) {
        if (index === digits.length) {
          result.push(prefix);
          return;
        }
        for (const c of letters[digits[index]!]!) visit(index + 1, prefix + c);
      }
      visit(0, "");
      return result;
    },
    ({ digits }) => {
      if (!digits) return [];
      const mappings = [...digits].map((d) => letters[d]!),
        count = mappings.reduce((n, s) => n * s.length, 1),
        result: string[] = [];
      for (let code = 0; code < count; code++) {
        let value = code,
          text = "";
        for (const mapping of mappings) {
          text += mapping[value % mapping.length];
          value = Math.floor(value / mapping.length);
        }
        result.push(text);
      }
      return result;
    },
    ({ digits }) => phoneProduct(digits, true),
    (r) => ({
      digits: Array.from({ length: r.int(0, 3) }, () =>
        String(r.int(2, 9)),
      ).join(""),
    }),
    { digits: "77777" },
  ),
  k(
    "matchsticks-to-square",
    z.object({ sticks: z.array(positive).max(12) }).strict(),
    ({ sticks }) => bucketPacking(sticks, 4),
    ({ sticks }) => maskPacking(sticks, 4),
    ({ sticks }) =>
      sticks.length >= 4 && sticks.reduce((a, b) => a + b, 0) % 4 === 0,
    (r) => ({
      sticks: Array.from({ length: r.int(0, 12) }, () => r.int(1, 8)),
    }),
    { sticks: [5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3] },
  ),
  k(
    "splitting-a-string-into-descending-consecutive-values",
    z
      .object({
        digits: z
          .string()
          .min(1)
          .max(16)
          .regex(/^[0-9]+$/),
      })
      .strict(),
    ({ digits }) => {
      function following(start: number, previous: bigint): boolean {
        if (start === digits.length) return true;
        if (previous === 0n) return false;
        const expected = previous - 1n;
        let value = 0n;
        for (let end = start; end < digits.length; end++) {
          value = value * 10n + BigInt(digits[end]!);
          if (value > expected) break;
          if (value === expected && following(end + 1, value)) return true;
        }
        return false;
      }
      for (let cut = 1; cut < digits.length; cut++)
        if (following(cut, BigInt(digits.slice(0, cut)))) return true;
      return false;
    },
    ({ digits }) => descendingCuts(digits),
    ({ digits }) => descendingCuts(digits, true),
    (r) => ({
      digits: Array.from({ length: r.int(1, 12) }, () =>
        String(r.int(0, 9)),
      ).join(""),
    }),
    { digits: "9999999999999999" },
  ),
  k(
    "find-unique-binary-string",
    binarySchema,
    ({ words }) =>
      words.map((word, i) => (word[i] === "0" ? "1" : "0")).join(""),
    ({ words }) => {
      const seen = new Set(words);
      for (let i = 0; i < 2 ** words.length; i++) {
        const word = i.toString(2).padStart(words.length, "0");
        if (!seen.has(word)) return word;
      }
      throw Error("No missing string");
    },
    ({ words }) => (words[0]![0] === "0" ? "1" : "0") + words[0]!.slice(1),
    (r) => {
      const n = r.int(1, 8),
        codes = new Set<number>();
      while (codes.size < n) codes.add(r.int(0, 2 ** n - 1));
      return {
        words: [...codes].map((code) => code.toString(2).padStart(n, "0")),
      };
    },
    {
      words: Array.from({ length: 12 }, (_, i) =>
        i.toString(2).padStart(12, "0"),
      ),
    },
  ),
  k(
    "maximum-length-of-a-concatenated-string-with-unique-characters",
    z
      .object({
        words: z
          .array(
            z
              .string()
              .max(12)
              .regex(/^[a-z]*$/),
          )
          .max(12),
      })
      .strict(),
    ({ words }) => {
      const valid: { mask: number; length: number }[] = [];
      for (const word of words) {
        let mask = 0,
          ok = true;
        for (const c of word) {
          const bit = 1 << (c.charCodeAt(0) - 97);
          if (mask & bit) {
            ok = false;
            break;
          }
          mask |= bit;
        }
        if (ok && word.length) valid.push({ mask, length: word.length });
      }
      let best = 0;
      function visit(i: number, mask: number, length: number) {
        best = Math.max(best, length);
        for (let next = i; next < valid.length; next++)
          if (!(mask & valid[next]!.mask))
            visit(
              next + 1,
              mask | valid[next]!.mask,
              length + valid[next]!.length,
            );
      }
      visit(0, 0, 0);
      return best;
    },
    ({ words }) => {
      let best = 0;
      for (let mask = 0; mask < 2 ** words.length; mask++) {
        let text = "";
        for (let i = 0; i < words.length; i++)
          if (mask & (1 << i)) text += words[i];
        if (new Set(text).size === text.length)
          best = Math.max(best, text.length);
      }
      return best;
    },
    ({ words }) => new Set(words.join("")).size,
    (r) => ({
      words: Array.from({ length: r.int(0, 10) }, () => r.word(r.int(0, 6))),
    }),
    {
      words: Array.from({ length: 12 }, (_, i) =>
        i === 0 ? "abcd" : String.fromCharCode(99 + 2 * i, 100 + 2 * i),
      ),
    },
  ),
  k(
    "partition-to-k-equal-sum-subsets",
    partitionSchema,
    ({ values, k }) => bucketPacking(values, k),
    ({ values, k }) => maskPacking(values, k),
    ({ values, k }) => values.reduce((a, b) => a + b, 0) % k === 0,
    (r) => {
      const values = Array.from({ length: r.int(1, 12) }, () => r.int(1, 10));
      return { values, k: r.int(1, values.length) };
    },
    { values: [4, 3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1], k: 5 },
  ),
  k(
    "n-queens",
    z.object({ n: z.number().int().min(1).max(8) }).strict(),
    ({ n }) => {
      const columns: number[] = [],
        used = new Set<number>(),
        up = new Set<number>(),
        down = new Set<number>(),
        result: string[][] = [];
      function visit(row: number) {
        if (row === n) {
          result.push(queenBoard(columns));
          return;
        }
        for (let c = 0; c < n; c++)
          if (!used.has(c) && !up.has(row + c) && !down.has(row - c)) {
            columns.push(c);
            used.add(c);
            up.add(row + c);
            down.add(row - c);
            visit(row + 1);
            columns.pop();
            used.delete(c);
            up.delete(row + c);
            down.delete(row - c);
          }
      }
      visit(0);
      return result;
    },
    ({ n }) => queenPlacements(n).map(queenBoard),
    ({ n }) => queenPlacements(n).slice(0, 1).map(queenBoard),
    (r) => ({ n: r.int(1, 5) }),
    { n: 8 },
  ),
  k(
    "n-queens-ii",
    z.object({ n: z.number().int().min(1).max(9) }).strict(),
    ({ n }) => queenCount(n),
    ({ n }) => queenPlacements(n).length,
    ({ n }) => Math.floor(queenCount(n) / 2),
    (r) => ({ n: r.int(1, 5) }),
    { n: 9 },
  ),
  k(
    "insert-interval",
    z
      .object({ intervals, newInterval: closed })
      .strict()
      .refine((v) =>
        v.intervals.every(
          (range, i) => i === 0 || v.intervals[i - 1]![1] < range[0],
        ),
      ),
    ({ intervals, newInterval }) => {
      const result: Interval[] = [];
      let index = 0,
        start = newInterval[0],
        end = newInterval[1];
      while (index < intervals.length && intervals[index]![1] < start)
        result.push([...intervals[index++]!] as Interval);
      while (index < intervals.length && intervals[index]![0] <= end) {
        start = Math.min(start, intervals[index]![0]);
        end = Math.max(end, intervals[index++]![1]);
      }
      result.push([start, end]);
      while (index < intervals.length)
        result.push([...intervals[index++]!] as Interval);
      return result;
    },
    ({ intervals, newInterval }) => mergeGraph([...intervals, newInterval]),
    ({ intervals, newInterval }) => {
      const ordered = [...intervals, newInterval]
          .map((i) => [...i] as Interval)
          .sort((a, b) => a[0] - b[0]),
        result: Interval[] = [];
      for (const range of ordered) {
        const last = result.at(-1);
        if (last && range[0] < last[1]) last[1] = Math.max(last[1], range[1]);
        else result.push(range);
      }
      return result;
    },
    (r) => {
      const intervals: Interval[] = Array.from(
        { length: r.int(0, 15) },
        (_, i) => [4 * i, 4 * i + 1],
      );
      const start = r.int(-4, 60);
      return { intervals, newInterval: [start, r.int(start, 65)] as Interval };
    },
    {
      intervals: Array.from(
        { length: 1000 },
        (_, i) => [3 * i, 3 * i + 1] as Interval,
      ),
      newInterval: [1, 2997],
    },
  ),
  k(
    "merge-intervals",
    z.object({ intervals }).strict(),
    ({ intervals }) => mergeSweep(intervals),
    ({ intervals }) => mergeGraph(intervals),
    ({ intervals }) => mergeSweep(intervals, true),
    (r) => ({ intervals: randomIntervals(r, 18, true) }),
    {
      intervals: Array.from(
        { length: 1000 },
        (_, i) => [3 * i, 3 * i + 1] as Interval,
      ),
    },
  ),
  k(
    "non-overlapping-intervals",
    z.object({ intervals: meetings }).strict(),
    ({ intervals }) => minRemovals(intervals),
    ({ intervals }) => {
      const ordered = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
        dp = Array<number>(ordered.length + 1).fill(0);
      for (let i = ordered.length - 1; i >= 0; i--) {
        let next = i + 1;
        while (next < ordered.length && ordered[next]![0] < ordered[i]![1])
          next++;
        dp[i] = Math.max(dp[i + 1]!, 1 + dp[next]!);
      }
      return ordered.length - dp[0]!;
    },
    ({ intervals }) => minRemovals(intervals, true),
    (r) => ({ intervals: randomIntervals(r) }),
    {
      intervals: Array.from({ length: 1000 }, (_, i) => [i, i + 1] as Interval),
    },
  ),
  k(
    "meeting-rooms",
    z.object({ intervals: meetings }).strict(),
    ({ intervals }) => {
      const ordered = [...intervals].sort((a, b) => a[0] - b[0]);
      return ordered.every(
        (range, i) => i === 0 || range[0] >= ordered[i - 1]![1],
      );
    },
    ({ intervals }) =>
      intervals.every((a, i) =>
        intervals.every(
          (b, j) => i === j || Math.max(a[0], b[0]) >= Math.min(a[1], b[1]),
        ),
      ),
    ({ intervals }) => {
      const ordered = [...intervals].sort((a, b) => a[0] - b[0]);
      return ordered.every(
        (range, i) => i === 0 || range[0] > ordered[i - 1]![1],
      );
    },
    (r) => ({ intervals: randomIntervals(r) }),
    {
      intervals: Array.from({ length: 1000 }, (_, i) => [i, i + 1] as Interval),
    },
  ),
  k(
    "meeting-rooms-ii",
    z.object({ intervals: meetings }).strict(),
    ({ intervals }) => {
      const events = intervals
        .flatMap(
          ([start, end]) =>
            [
              [start, 1],
              [end, -1],
            ] as [number, number][],
        )
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let active = 0,
        best = 0;
      for (const [, change] of events) {
        active += change;
        best = Math.max(best, active);
      }
      return best;
    },
    ({ intervals }) =>
      intervals.reduce(
        (best, [time]) =>
          Math.max(
            best,
            intervals.filter(([start, end]) => start <= time && time < end)
              .length,
          ),
        0,
      ),
    ({ intervals }) => {
      const events = intervals
        .flatMap(
          ([start, end]) =>
            [
              [start, 1],
              [end, -1],
            ] as [number, number][],
        )
        .sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      let active = 0,
        best = 0;
      for (const [, change] of events) {
        active += change;
        best = Math.max(best, active);
      }
      return best;
    },
    (r) => ({ intervals: randomIntervals(r) }),
    {
      intervals: Array.from(
        { length: 1000 },
        (_, i) => [i, 2000 - i] as Interval,
      ),
    },
  ),
  k(
    "remove-covered-intervals",
    z
      .object({
        intervals: meetings.refine(
          (a) => new Set(a.map((i) => JSON.stringify(i))).size === a.length,
        ),
      })
      .strict(),
    ({ intervals }) => {
      let furthest = -Infinity,
        count = 0;
      for (const range of [...intervals].sort(
        (a, b) => a[0] - b[0] || b[1] - a[1],
      ))
        if (range[1] > furthest) {
          count++;
          furthest = range[1];
        }
      return count;
    },
    ({ intervals }) =>
      intervals.filter(
        (range, i) =>
          !intervals.some(
            (other, j) =>
              i !== j && other[0] <= range[0] && range[1] <= other[1],
          ),
      ).length,
    ({ intervals }) =>
      intervals.filter(
        (range, i) =>
          !intervals.some(
            (other, j) => i !== j && other[0] < range[0] && range[1] < other[1],
          ),
      ).length,
    (r) => ({
      intervals: [
        ...new Map(
          randomIntervals(r).map((range) => [JSON.stringify(range), range]),
        ).values(),
      ],
    }),
    {
      intervals: Array.from({ length: 1000 }, (_, i) => [0, i + 1] as Interval),
    },
  ),
  k(
    "minimum-interval-to-include-each-query",
    z.object({ intervals, queries: z.array(endpoint).max(1000) }).strict(),
    ({ intervals, queries }) => {
      const ordered = [...intervals].sort((a, b) => a[0] - b[0]),
        points = queries
          .map((value, index) => ({ value, index }))
          .sort((a, b) => a.value - b.value),
        heap = new Heap<{ length: number; end: number }>(
          (a, b) => a.length - b.length || a.end - b.end,
        ),
        answer = Array<number>(queries.length).fill(-1);
      let next = 0;
      for (const point of points) {
        while (next < ordered.length && ordered[next]![0] <= point.value) {
          const [start, end] = ordered[next++]!;
          heap.push({ length: end - start + 1, end });
        }
        while (heap.size && heap.peek()!.end < point.value) heap.pop();
        answer[point.index] = heap.peek()?.length ?? -1;
      }
      return answer;
    },
    ({ intervals, queries }) =>
      queries.map((q) => {
        const lengths = intervals
          .filter(([a, b]) => a <= q && q <= b)
          .map(([a, b]) => b - a + 1);
        return lengths.length ? Math.min(...lengths) : -1;
      }),
    ({ intervals, queries }) =>
      queries.map((q) => {
        const lengths = intervals
          .filter(([a, b]) => a <= q && q <= b)
          .map(([a, b]) => b - a);
        return lengths.length ? Math.min(...lengths) : -1;
      }),
    (r) => ({
      intervals: randomIntervals(r, 18, true),
      queries: Array.from({ length: r.int(0, 20) }, () => r.int(-15, 18)),
    }),
    {
      intervals: Array.from(
        { length: 1000 },
        (_, i) => [i, 2000 - i] as Interval,
      ),
      queries: Array.from({ length: 1000 }, (_, i) => i),
    },
  ),
  k(
    "data-stream-as-disjoint-intervals",
    streamSchema,
    ({ operations }) => {
      const ranges: Interval[] = [];
      return operations.map((op) => {
        if (op.op === "getIntervals") return ranges.map((range) => [...range]);
        const value = op.value;
        let low = 0,
          high = ranges.length;
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          if (ranges[middle]![0] < value) low = middle + 1;
          else high = middle;
        }
        const index = low,
          before = ranges[index - 1],
          after = ranges[index];
        if ((before && before[1] >= value) || (after && after[0] === value))
          return null;
        const joinLeft = before && before[1] + 1 === value,
          joinRight = after && after[0] - 1 === value;
        if (joinLeft && joinRight) {
          before[1] = after[1];
          ranges.splice(index, 1);
        } else if (joinLeft) before[1] = value;
        else if (joinRight) after[0] = value;
        else ranges.splice(index, 0, [value, value]);
        return null;
      });
    },
    ({ operations }) => {
      const seen = new Set<number>();
      return operations.map((op) => {
        if (op.op === "add") {
          seen.add(op.value);
          return null;
        }
        const ranges: Interval[] = [];
        for (const value of [...seen].sort((a, b) => a - b)) {
          const last = ranges.at(-1);
          if (last && last[1] + 1 === value) last[1] = value;
          else ranges.push([value, value]);
        }
        return ranges;
      });
    },
    ({ operations }) => {
      const seen = new Set<number>();
      return operations.map((op) => {
        if (op.op === "add") {
          seen.add(op.value);
          return null;
        }
        return [...seen].sort((a, b) => a - b).map((value) => [value, value]);
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 12) }, () =>
        r.int(0, 1)
          ? { op: "add" as const, value: r.int(0, 20) }
          : { op: "getIntervals" as const },
      ),
    }),
    {
      operations: [
        ...Array.from({ length: 50 }, (_, i) => ({
          op: "add" as const,
          value: 902 + 2 * i,
        })),
        ...Array.from({ length: 50 }, () => ({ op: "getIntervals" as const })),
      ],
    },
  ),
];
