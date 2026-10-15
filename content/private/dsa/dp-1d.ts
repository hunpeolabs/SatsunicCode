import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(512),
  nonnegative = z.number().int().min(0).max(1_000_000);
const word = z.string().regex(/^[a-z]*$/),
  words = z
    .array(word.min(1).max(32))
    .max(64)
    .refine((a) => new Set(a).size === a.length);
const numberInput = z.object({ values }).strict();
const modulo = (value: bigint) => Number(value % 1_000_000_007n);
const bmax = (a: bigint, b: bigint) => (a > b ? a : b);
const bmin = (a: bigint, b: bigint) => (a < b ? a : b);
const total = (a: number[]) => a.reduce((s, v) => s + v, 0);
function fibonacci(n: number): [bigint, bigint] {
  if (!n) return [0n, 1n];
  const [a, b] = fibonacci(Math.floor(n / 2)),
    c = a * (2n * b - a),
    d = a * a + b * b;
  return n % 2 ? [d, c + d] : [c, d];
}
function linearRob(a: number[]) {
  let two = 0,
    one = 0;
  for (const v of a) [two, one] = [one, Math.max(one, two + v)];
  return one;
}
function tails(a: number[], equalAllowed: boolean) {
  const out: number[] = [],
    lengths: number[] = [];
  for (const v of a) {
    let low = 0,
      high = out.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (equalAllowed ? out[mid]! <= v : out[mid]! < v) low = mid + 1;
      else high = mid;
    }
    out[low] = v;
    lengths.push(low + 1);
  }
  return { length: out.length, lengths };
}
function randomValues(r: AuthorRandom, max = 24, low = -8, high = 8) {
  return Array.from({ length: r.int(0, max) }, () => r.int(low, high));
}
function coinsRandom(r: AuthorRandom) {
  return [...new Set(Array.from({ length: r.int(0, 6) }, () => r.int(1, 20)))];
}
function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}
function bigGcd(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b) [a, b] = [b, a % b];
  return a;
}
type Fraction = { n: bigint; d: bigint };
function fraction(n: bigint, d: bigint): Fraction {
  const g = bigGcd(n, d);
  return { n: n / g, d: d / g };
}
const fractionJson = (x: Fraction) => ({
  numerator: x.n.toString(),
  denominator: x.d.toString(),
});
const addFraction = (a: Fraction, b: Fraction) =>
  fraction(a.n * b.d + b.n * a.d, a.d * b.d);
function multiplyMatrix(a: bigint[][], b: bigint[][]) {
  return a.map((row) =>
    b[0]!.map((_, col) => row.reduce((sum, v, i) => sum + v * b[i]![col]!, 0n)),
  );
}
function matrixPower(a: bigint[][], n: number) {
  let result: bigint[][] = a.map((row, i) =>
      row.map((_, j) => (i === j ? 1n : 0n)),
    ),
    base = a;
  while (n) {
    if (n % 2) result = multiplyMatrix(result, base);
    base = multiplyMatrix(base, base);
    n = Math.floor(n / 2);
  }
  return result;
}
function counts(s: string) {
  const out = Array<number>(26).fill(0);
  for (const c of s) out[c.charCodeAt(0) - 97] = out[c.charCodeAt(0) - 97]! + 1;
  return out;
}
const subsetInput = z
  .object({ values: z.array(z.number().int().min(1).max(100)).max(64) })
  .strict();
const costInput = z
  .object({ cost: z.array(nonnegative).min(2).max(256) })
  .strict();
const robberInput = z
  .object({ values: z.array(nonnegative).max(256) })
  .strict();
const productInput = z
  .object({
    values: z.array(z.number().int().min(-10).max(10)).min(1).max(128),
  })
  .strict();
const wordBreakInput = z.object({ text: word.max(256), words }).strict();
const triangleInput = z
  .object({ triangle: z.array(z.array(integer).min(1).max(100)).max(100) })
  .strict()
  .refine(({ triangle }) => triangle.every((row, i) => row.length === i + 1));
const paintInput = z
  .object({
    costs: z.array(z.tuple([nonnegative, nonnegative, nonnegative])).max(256),
  })
  .strict();
const combinationInput = z
  .object({
    numbers: z
      .array(z.number().int().min(1).max(50))
      .max(12)
      .refine((a) => new Set(a).size === a.length),
    target: z.number().int().min(0).max(200),
  })
  .strict();
const ticketInput = z
  .object({
    days: z
      .array(z.number().int().min(1).max(365))
      .max(365)
      .refine((a) => a.every((v, i) => !i || a[i - 1]! < v)),
    costs: z.tuple([nonnegative, nonnegative, nonnegative]),
  })
  .strict();
const goodInput = z
  .object({
    low: z.number().int().min(0).max(1000),
    high: z.number().int().min(0).max(1000),
    zero: z.number().int().min(1).max(1000),
    one: z.number().int().min(1).max(1000),
  })
  .strict()
  .refine((x) => x.low <= x.high);
const gameInput = z
  .object({
    n: z.number().int().min(0).max(400),
    k: z.number().int().min(0).max(200),
    maxPts: z.number().int().min(1).max(20),
  })
  .strict();
const teamInput = z
  .object({
    scores: z.array(z.number().int().min(1).max(1_000_000)).max(128),
    ages: z.array(z.number().int().min(1).max(1000)).max(128),
  })
  .strict()
  .refine((x) => x.scores.length === x.ages.length);
function stoneGreedy(a: number[]) {
  let i = 0,
    difference = 0,
    sign = 1;
  while (i < a.length) {
    let best = -Infinity,
      take = 1,
      sum = 0;
    for (let count = 1; count <= 3 && i + count <= a.length; count++) {
      sum += a[i + count - 1]!;
      if (sum > best) {
        best = sum;
        take = count;
      }
    }
    difference += sign * best;
    sign = -sign;
    i += take;
  }
  return difference > 0 ? "Alice" : difference < 0 ? "Bob" : "Tie";
}
const winner = (difference: number) =>
  difference > 0 ? "Alice" : difference < 0 ? "Bob" : "Tie";
const concatenatedInput = z
  .object({
    words: z
      .array(word.min(1).max(24))
      .max(64)
      .refine((a) => new Set(a).size === a.length),
  })
  .strict();
const pairInput = z
  .object({
    numbers: z.array(z.number().int().min(1).max(1_000_000)).min(2).max(14),
  })
  .strict()
  .refine((x) => x.numbers.length % 2 === 0);
export const dp1dKits = [
  k(
    "climbing-stairs",
    z.object({ steps: z.number().int().min(0).max(2000) }).strict(),
    ({ steps }) => {
      let a = 1n,
        b = 1n;
      for (let i = 0; i < steps; i++) [a, b] = [b, a + b];
      return a.toString();
    },
    ({ steps }) => fibonacci(steps + 1)[0].toString(),
    ({ steps }) => String(Math.floor(steps / 2) + 1),
    (r) => ({ steps: r.int(0, 100) }),
    { steps: 2000 },
  ),
  k(
    "min-cost-climbing-stairs",
    costInput,
    ({ cost }) => {
      let two = 0,
        one = 0;
      for (let i = 2; i <= cost.length; i++)
        [two, one] = [one, Math.min(one + cost[i - 1]!, two + cost[i - 2]!)];
      return one;
    },
    ({ cost }) => {
      const n = cost.length,
        distance = Array<number>(n + 1).fill(Infinity),
        done = Array<boolean>(n + 1).fill(false);
      distance[0] = 0;
      distance[1] = 0;
      for (let round = 0; round <= n; round++) {
        let at = -1;
        for (let i = 0; i <= n; i++)
          if (!done[i] && (at < 0 || distance[i]! < distance[at]!)) at = i;
        if (at === n) return distance[at]!;
        done[at] = true;
        for (const step of [1, 2])
          if (at + step <= n)
            distance[at + step] = Math.min(
              distance[at + step]!,
              distance[at]! + cost[at]!,
            );
      }
      return distance[n]!;
    },
    ({ cost }) => Math.min(cost[0]!, cost[1]!),
    (r) => ({ cost: Array.from({ length: r.int(2, 24) }, () => r.int(0, 30)) }),
    {
      cost: Array.from({ length: 256 }, (_, i) =>
        i % 3 ? 1_000_000 : 999_999,
      ),
    },
  ),
  k(
    "house-robber",
    robberInput,
    ({ values }) => linearRob(values),
    ({ values }) => {
      const ending: number[] = [];
      for (let i = 0; i < values.length; i++) {
        let previous = 0;
        for (let j = 0; j + 1 < i; j++)
          previous = Math.max(previous, ending[j]!);
        ending.push(values[i]! + previous);
      }
      return Math.max(0, ...ending);
    },
    ({ values }) =>
      Math.max(
        total(values.filter((_, i) => i % 2 === 0)),
        total(values.filter((_, i) => i % 2 === 1)),
      ),
    (r) => ({ values: randomValues(r, 24, 0, 30) }),
    {
      values: Array.from(
        { length: 256 },
        (_, i) => [1_000_000, 1, 1, 999_999][i % 4]!,
      ),
    },
  ),
  k(
    "house-robber-ii",
    robberInput,
    ({ values }) =>
      values.length < 2
        ? (values[0] ?? 0)
        : Math.max(linearRob(values.slice(0, -1)), linearRob(values.slice(1))),
    ({ values }) => {
      if (values.length < 2) return values[0] ?? 0;
      let best = 0;
      for (const first of [0, 1]) {
        let absent = first ? -Infinity : 0,
          present = first ? values[0]! : -Infinity;
        for (let i = 1; i < values.length; i++)
          [absent, present] = [Math.max(absent, present), absent + values[i]!];
        best = Math.max(best, first ? absent : Math.max(absent, present));
      }
      return best;
    },
    ({ values }) => linearRob(values),
    (r) => ({ values: randomValues(r, 24, 0, 30) }),
    { values: [1_000_000, ...Array<number>(254).fill(0), 1_000_000] },
  ),
  k(
    "longest-palindromic-substring",
    z.object({ text: word.max(256) }).strict(),
    ({ text }) => {
      let best = "";
      for (let center = 0; center < text.length; center++)
        for (const offset of [0, 1]) {
          let l = center,
            r = center + offset;
          while (l >= 0 && r < text.length && text[l] === text[r]) {
            if (r - l + 1 > best.length) best = text.slice(l, r + 1);
            l--;
            r++;
          }
        }
      return best;
    },
    ({ text }) => {
      const n = text.length,
        isPal = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
      let best = "";
      for (let start = n - 1; start >= 0; start--)
        for (let end = start; end < n; end++)
          if (
            text[start] === text[end] &&
            (end - start < 2 || isPal[start + 1]![end - 1])
          ) {
            isPal[start]![end] = true;
            if (end - start + 1 >= best.length)
              best = text.slice(start, end + 1);
          }
      return best;
    },
    ({ text }) => (text.length ? text[0]! : ""),
    (r) => ({ text: r.word(r.int(0, 40)) }),
    { text: "ab".repeat(128) },
  ),
  k(
    "palindromic-substrings",
    z.object({ text: word.max(512) }).strict(),
    ({ text }) => {
      let count = 0;
      for (let center = 0; center < text.length; center++)
        for (const offset of [0, 1]) {
          let l = center,
            r = center + offset;
          while (l >= 0 && r < text.length && text[l--] === text[r++]) count++;
        }
      return count;
    },
    ({ text }) => {
      const n = text.length,
        dp = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
      let count = 0;
      for (let length = 1; length <= n; length++)
        for (let left = 0; left + length <= n; left++) {
          const right = left + length - 1;
          dp[left]![right] =
            text[left] === text[right] &&
            (length <= 2 || dp[left + 1]![right - 1]!);
          if (dp[left]![right]) count++;
        }
      return count;
    },
    ({ text }) => {
      const distinct = new Set<string>(),
        pal = Array.from({ length: text.length }, () =>
          Array<boolean>(text.length).fill(false),
        );
      for (let length = 1; length <= text.length; length++)
        for (let start = 0; start + length <= text.length; start++) {
          const end = start + length - 1;
          if (
            text[start] === text[end] &&
            (length <= 2 || pal[start + 1]![end - 1])
          ) {
            pal[start]![end] = true;
            distinct.add(text.slice(start, end + 1));
          }
        }
      return distinct.size;
    },
    (r) => ({ text: r.word(r.int(0, 32)) }),
    { text: "a".repeat(512) },
  ),
  k(
    "decode-ways",
    z
      .object({
        digits: z
          .string()
          .min(1)
          .max(256)
          .regex(/^[0-9]+$/),
      })
      .strict(),
    ({ digits }) => {
      let two = 1n,
        one = digits[0] === "0" ? 0n : 1n;
      for (let i = 1; i < digits.length; i++) {
        let next = digits[i] === "0" ? 0n : one;
        const pair = Number(digits.slice(i - 1, i + 1));
        if (pair >= 10 && pair <= 26) next += two;
        [two, one] = [one, next];
      }
      return one.toString();
    },
    ({ digits }) => {
      const n = digits.length;
      let layer = Array<bigint>(n + 1).fill(0n),
        answer = 0n;
      layer[0] = 1n;
      for (let pieces = 1; pieces <= n; pieces++) {
        const next = Array<bigint>(n + 1).fill(0n);
        for (let at = 0; at < n; at++)
          if (layer[at] && digits[at] !== "0") {
            next[at + 1] = next[at + 1]! + layer[at]!;
            if (at + 1 < n && Number(digits.slice(at, at + 2)) <= 26)
              next[at + 2] = next[at + 2]! + layer[at]!;
          }
        answer += next[n]!;
        layer = next;
      }
      return answer.toString();
    },
    ({ digits }) => {
      const dp = Array<bigint>(digits.length + 1).fill(0n);
      dp[0] = 1n;
      for (let i = 1; i <= digits.length; i++) {
        if (digits[i - 1] !== "0") dp[i] = dp[i]! + dp[i - 1]!;
        if (i >= 2 && Number(digits.slice(i - 2, i)) >= 10)
          dp[i] = dp[i]! + dp[i - 2]!;
      }
      return dp[digits.length]!.toString();
    },
    (r) => ({
      digits: Array.from({ length: r.int(1, 32) }, () =>
        String(r.int(0, 9)),
      ).join(""),
    }),
    { digits: "1".repeat(256) },
  ),
  k(
    "coin-change",
    z
      .object({
        coins: z
          .array(z.number().int().min(1).max(1000))
          .max(30)
          .refine((a) => new Set(a).size === a.length),
        amount: z.number().int().min(0).max(10000),
      })
      .strict(),
    ({ coins, amount }) => {
      const dp = Array<number>(amount + 1).fill(Infinity);
      dp[0] = 0;
      for (let sum = 1; sum <= amount; sum++)
        for (const coin of coins)
          if (coin <= sum) dp[sum] = Math.min(dp[sum]!, dp[sum - coin]! + 1);
      return Number.isFinite(dp[amount]) ? dp[amount]! : -1;
    },
    ({ coins, amount }) => {
      const queue: [number, number][] = [[0, 0]],
        seen = new Set([0]);
      for (let i = 0; i < queue.length; i++) {
        const [sum, count] = queue[i]!;
        if (sum === amount) return count;
        for (const coin of coins)
          if (sum + coin <= amount && !seen.has(sum + coin)) {
            seen.add(sum + coin);
            queue.push([sum + coin, count + 1]);
          }
      }
      return -1;
    },
    ({ coins, amount }) => {
      if (!amount) return 0;
      const sorted = coins.slice().sort((a, b) => b - a);
      let rest = amount,
        count = 0;
      for (const coin of sorted) {
        count += Math.floor(rest / coin);
        rest %= coin;
      }
      return rest ? -1 : count;
    },
    (r) => ({ coins: coinsRandom(r), amount: r.int(0, 120) }),
    { coins: [37, 113, 251], amount: 10000 },
  ),
  k(
    "maximum-product-subarray",
    productInput,
    ({ values }) => {
      let high = BigInt(values[0]!),
        low = high,
        best = high;
      for (let i = 1; i < values.length; i++) {
        const x = BigInt(values[i]!),
          a = high * x,
          b = low * x;
        high = bmax(x, bmax(a, b));
        low = bmin(x, bmin(a, b));
        best = bmax(best, high);
      }
      return best.toString();
    },
    ({ values }) => {
      let best: bigint | undefined;
      for (let i = 0; i < values.length; i++) {
        let product = 1n;
        for (let j = i; j < values.length; j++) {
          product *= BigInt(values[j]!);
          best = best === undefined ? product : bmax(best, product);
        }
      }
      return best!.toString();
    },
    ({ values }) => {
      let current = BigInt(values[0]!),
        best = current;
      for (let i = 1; i < values.length; i++) {
        const x = BigInt(values[i]!);
        current = bmax(x, current * x);
        best = bmax(best, current);
      }
      return best.toString();
    },
    (r) => ({
      values: Array.from({ length: r.int(1, 24) }, () => r.int(-5, 5)),
    }),
    { values: Array<number>(128).fill(-10) },
  ),
  k(
    "word-break",
    wordBreakInput,
    ({ text, words }) => {
      const reachable = Array<boolean>(text.length + 1).fill(false);
      reachable[0] = true;
      for (let end = 1; end <= text.length; end++)
        for (const w of words)
          if (
            w.length <= end &&
            reachable[end - w.length] &&
            text.slice(end - w.length, end) === w
          ) {
            reachable[end] = true;
            break;
          }
      return reachable[text.length]!;
    },
    ({ text, words }) => {
      const queue = [0],
        seen = new Set([0]);
      for (let i = 0; i < queue.length; i++) {
        const at = queue[i]!;
        if (at === text.length) return true;
        for (const w of words)
          if (text.indexOf(w, at) === at && !seen.has(at + w.length)) {
            seen.add(at + w.length);
            queue.push(at + w.length);
          }
      }
      return false;
    },
    ({ text, words }) => {
      let at = 0;
      while (at < text.length) {
        const w = words.find((w) => text.startsWith(w, at));
        if (!w) return false;
        at += w.length;
      }
      return true;
    },
    (r) => ({
      text: r.word(r.int(0, 24)),
      words: [
        ...new Set(
          Array.from({ length: r.int(0, 10) }, () => r.word(r.int(1, 6))),
        ),
      ],
    }),
    { text: "a".repeat(255) + "b", words: ["aa", "aaa", "b"] },
  ),
  k(
    "longest-increasing-subsequence",
    numberInput,
    ({ values }) => tails(values, false).length,
    ({ values }) => {
      const dp = Array<number>(values.length).fill(1);
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < i; j++)
          if (values[j]! < values[i]!) dp[i] = Math.max(dp[i]!, dp[j]! + 1);
      return Math.max(0, ...dp);
    },
    ({ values }) => tails(values, true).length,
    (r) => ({ values: randomValues(r, 30) }),
    { values: Array.from({ length: 512 }, (_, i) => Math.floor(i / 3)) },
  ),
  k(
    "partition-equal-subset-sum",
    subsetInput,
    ({ values }) => {
      const sum = total(values);
      if (sum % 2) return false;
      let reachable = 1n;
      for (const v of values) reachable |= reachable << BigInt(v);
      return ((reachable >> BigInt(sum / 2)) & 1n) === 1n;
    },
    ({ values }) => {
      const sum = total(values);
      if (sum % 2) return false;
      const memo = new Map<string, boolean>(),
        suffix = Array<number>(values.length + 1).fill(0);
      for (let i = values.length - 1; i >= 0; i--)
        suffix[i] = suffix[i + 1]! + values[i]!;
      const choose = (i: number, remaining: number): boolean => {
        if (!remaining) return true;
        if (i === values.length || remaining < 0 || suffix[i]! < remaining)
          return false;
        const key = i + ":" + remaining,
          known = memo.get(key);
        if (known !== undefined) return known;
        const answer =
          choose(i + 1, remaining - values[i]!) || choose(i + 1, remaining);
        memo.set(key, answer);
        return answer;
      };
      return choose(0, sum / 2);
    },
    ({ values }) => total(values) % 2 === 0,
    (r) => ({ values: randomValues(r, 20, 1, 20) }),
    { values: Array.from({ length: 64 }, (_, i) => i + 1) },
  ),
  k(
    "triangle",
    triangleInput,
    ({ triangle }) => {
      if (!triangle.length) return 0;
      const work = triangle[triangle.length - 1]!.slice();
      for (let r = triangle.length - 2; r >= 0; r--)
        for (let c = 0; c <= r; c++)
          work[c] = triangle[r]![c]! + Math.min(work[c]!, work[c + 1]!);
      return work[0]!;
    },
    ({ triangle }) => {
      if (!triangle.length) return 0;
      let prev = [triangle[0]![0]!];
      for (let r = 1; r < triangle.length; r++)
        prev = triangle[r]!.map(
          (v, c) =>
            v +
            Math.min(
              c ? prev[c - 1]! : Infinity,
              c < prev.length ? prev[c]! : Infinity,
            ),
        );
      return Math.min(...prev);
    },
    ({ triangle }) => triangle.reduce((sum, row) => sum + Math.min(...row), 0),
    (r) => ({
      triangle: Array.from({ length: r.int(0, 8) }, (_, i) =>
        Array.from({ length: i + 1 }, () => r.int(-15, 15)),
      ),
    }),
    {
      triangle: Array.from({ length: 100 }, (_, i) =>
        Array.from({ length: i + 1 }, (_, j) => (j % 3 ? -1_000_000 : 999_999)),
      ),
    },
  ),
  k(
    "delete-and-earn",
    z
      .object({ values: z.array(z.number().int().min(1).max(10000)).max(512) })
      .strict(),
    ({ values }) => {
      const earned = Array<number>(10001).fill(0);
      for (const v of values) earned[v] = earned[v]! + v;
      return linearRob(earned);
    },
    ({ values }) => {
      const points = new Map<number, number>();
      for (const v of values) points.set(v, (points.get(v) ?? 0) + v);
      const distinct = [...points.keys()].sort((a, b) => a - b),
        ending: number[] = [];
      for (let i = 0; i < distinct.length; i++) {
        let best = 0;
        for (let j = 0; j < i; j++)
          if (distinct[j]! + 1 < distinct[i]!)
            best = Math.max(best, ending[j]!);
        ending.push(points.get(distinct[i]!)! + best);
      }
      return Math.max(0, ...ending);
    },
    ({ values }) => total(values),
    (r) => ({ values: randomValues(r, 30, 1, 20) }),
    { values: Array.from({ length: 512 }, (_, i) => (i % 2 ? 10000 : 9999)) },
  ),
  k(
    "paint-house",
    paintInput,
    ({ costs }) => {
      let prev = [0, 0, 0];
      for (const row of costs)
        prev = row.map(
          (cost, color) =>
            cost + Math.min(prev[(color + 1) % 3]!, prev[(color + 2) % 3]!),
        );
      return Math.min(...prev);
    },
    ({ costs }) => {
      const memo = new Map<string, number>();
      const solve = (i: number, previous: number): number => {
        if (i === costs.length) return 0;
        const key = i + ":" + previous,
          known = memo.get(key);
        if (known !== undefined) return known;
        let best = Infinity;
        for (let color = 0; color < 3; color++)
          if (color !== previous)
            best = Math.min(best, costs[i]![color]! + solve(i + 1, color));
        memo.set(key, best);
        return best;
      };
      return solve(0, -1);
    },
    ({ costs }) => costs.reduce((sum, row) => sum + Math.min(...row), 0),
    (r) => ({
      costs: Array.from(
        { length: r.int(0, 20) },
        (): [number, number, number] => [
          r.int(0, 30),
          r.int(0, 30),
          r.int(0, 30),
        ],
      ),
    }),
    {
      costs: Array.from({ length: 256 }, (_, i): [number, number, number] => [
        1,
        1_000_000,
        i % 2 ? 999_999 : 1_000_000,
      ]),
    },
  ),
  k(
    "combination-sum-iv",
    combinationInput,
    ({ numbers, target }) => {
      const dp = Array<bigint>(target + 1).fill(0n);
      dp[0] = 1n;
      for (let sum = 1; sum <= target; sum++)
        for (const v of numbers)
          if (v <= sum) dp[sum] = dp[sum]! + dp[sum - v]!;
      return dp[target]!.toString();
    },
    ({ numbers, target }) => {
      if (!numbers.length) return target ? "0" : "1";
      let layer = Array<bigint>(target + 1).fill(0n),
        answer = target ? 0n : 1n;
      layer[0] = 1n;
      for (
        let length = 1;
        length <= Math.floor(target / Math.min(...numbers));
        length++
      ) {
        const next = Array<bigint>(target + 1).fill(0n);
        for (let sum = 0; sum <= target; sum++)
          if (layer[sum])
            for (const v of numbers)
              if (sum + v <= target)
                next[sum + v] = next[sum + v]! + layer[sum]!;
        answer += next[target]!;
        layer = next;
      }
      return answer.toString();
    },
    ({ numbers, target }) => {
      const dp = Array<bigint>(target + 1).fill(0n);
      dp[0] = 1n;
      for (const v of numbers)
        for (let sum = v; sum <= target; sum++)
          dp[sum] = dp[sum]! + dp[sum - v]!;
      return dp[target]!.toString();
    },
    (r) => ({ numbers: coinsRandom(r), target: r.int(0, 30) }),
    { numbers: Array.from({ length: 12 }, (_, i) => i + 1), target: 200 },
  ),
  k(
    "perfect-squares",
    z.object({ value: z.number().int().min(0).max(10000) }).strict(),
    ({ value }) => {
      const dp = Array<number>(value + 1).fill(Infinity);
      dp[0] = 0;
      for (let sum = 1; sum <= value; sum++)
        for (let root = 1; root * root <= sum; root++)
          dp[sum] = Math.min(dp[sum]!, dp[sum - root * root]! + 1);
      return dp[value]!;
    },
    ({ value }) => {
      if (!value) return 0;
      if (Number.isInteger(Math.sqrt(value))) return 1;
      for (let root = 1; root * root <= value; root++)
        if (Number.isInteger(Math.sqrt(value - root * root))) return 2;
      let reduced = value;
      while (reduced % 4 === 0) reduced /= 4;
      return reduced % 8 === 7 ? 4 : 3;
    },
    ({ value }) => Math.ceil(Math.sqrt(value)),
    (r) => ({ value: r.int(0, 500) }),
    { value: 9999 },
  ),
  k(
    "check-if-there-is-a-valid-partition-for-the-array",
    numberInput,
    ({ values }) => {
      const dp = Array<boolean>(values.length + 1).fill(false);
      dp[0] = true;
      for (let n = 2; n <= values.length; n++) {
        const a = values[n - 1]!,
          b = values[n - 2]!;
        if (a === b && dp[n - 2]) dp[n] = true;
        if (n >= 3 && dp[n - 3]) {
          const c = values[n - 3]!;
          if ((a === b && b === c) || (c + 1 === b && b + 1 === a))
            dp[n] = true;
        }
      }
      return dp[values.length]!;
    },
    ({ values }) => {
      const memo = new Map<number, boolean>();
      const parse = (at: number): boolean => {
        if (at === values.length) return true;
        const known = memo.get(at);
        if (known !== undefined) return known;
        let ok = false;
        if (at + 1 < values.length && values[at] === values[at + 1])
          ok ||= parse(at + 2);
        if (
          at + 2 < values.length &&
          ((values[at] === values[at + 1] &&
            values[at + 1] === values[at + 2]) ||
            (values[at]! + 1 === values[at + 1] &&
              values[at + 1]! + 1 === values[at + 2]))
        )
          ok ||= parse(at + 3);
        memo.set(at, ok);
        return ok;
      };
      return parse(0);
    },
    ({ values }) =>
      values.length % 2 === 0 &&
      values.every((v, i) => i % 2 === 1 || v === values[i + 1]),
    (r) => ({ values: randomValues(r, 30, 0, 5) }),
    {
      values: [
        ...Array.from(
          { length: 510 },
          (_, i) => Math.floor(i / 3) * 5 + (i % 3),
        ),
        1000,
        1000,
      ],
    },
  ),
  k(
    "maximum-subarray-min-product",
    z
      .object({
        values: z
          .array(z.number().int().min(1).max(1_000_000_000))
          .min(1)
          .max(256),
      })
      .strict(),
    ({ values }) => {
      const prefix = [0n];
      for (const v of values)
        prefix.push(prefix[prefix.length - 1]! + BigInt(v));
      const stack: number[] = [];
      let best = 0n;
      for (let right = 0; right <= values.length; right++) {
        while (
          stack.length &&
          (right === values.length ||
            values[stack[stack.length - 1]!]! >= values[right]!)
        ) {
          const at = stack.pop()!,
            left = stack[stack.length - 1] ?? -1,
            product =
              BigInt(values[at]!) * (prefix[right]! - prefix[left + 1]!);
          best = bmax(best, product);
        }
        if (right < values.length) stack.push(right);
      }
      return modulo(best);
    },
    ({ values }) => {
      let best = 0n;
      for (let left = 0; left < values.length; left++) {
        let sum = 0n,
          minimum = values[left]!;
        for (let right = left; right < values.length; right++) {
          sum += BigInt(values[right]!);
          minimum = Math.min(minimum, values[right]!);
          best = bmax(best, sum * BigInt(minimum));
        }
      }
      return modulo(best);
    },
    ({ values }) => {
      let bestResidue = 0;
      for (let left = 0; left < values.length; left++) {
        let sum = 0n,
          minimum = values[left]!;
        for (let right = left; right < values.length; right++) {
          sum += BigInt(values[right]!);
          minimum = Math.min(minimum, values[right]!);
          bestResidue = Math.max(bestResidue, modulo(sum * BigInt(minimum)));
        }
      }
      return bestResidue;
    },
    (r) => ({
      values: Array.from({ length: r.int(1, 24) }, () => r.int(1, 30)),
    }),
    { values: Array<number>(256).fill(1_000_000_000) },
  ),
  k(
    "minimum-cost-for-tickets",
    ticketInput,
    ({ days, costs }) => {
      const last = days[days.length - 1] ?? 0,
        travel = new Set(days),
        dp = Array<number>(last + 1).fill(0);
      for (let day = 1; day <= last; day++)
        dp[day] = travel.has(day)
          ? Math.min(
              dp[day - 1]! + costs[0],
              dp[Math.max(0, day - 7)]! + costs[1],
              dp[Math.max(0, day - 30)]! + costs[2],
            )
          : dp[day - 1]!;
      return dp[last]!;
    },
    ({ days, costs }) => {
      const memo = new Map<number, number>();
      const solve = (at: number): number => {
        if (at === days.length) return 0;
        const known = memo.get(at);
        if (known !== undefined) return known;
        let best = Infinity;
        [1, 7, 30].forEach((duration, i) => {
          let next = at;
          while (next < days.length && days[next]! < days[at]! + duration)
            next++;
          best = Math.min(best, costs[i]! + solve(next));
        });
        memo.set(at, best);
        return best;
      };
      return solve(0);
    },
    ({ days, costs }) => days.length * costs[0],
    (r) => ({
      days: [
        ...new Set(Array.from({ length: r.int(0, 24) }, () => r.int(1, 80))),
      ].sort((a, b) => a - b),
      costs: [r.int(0, 10), r.int(0, 30), r.int(0, 60)] as [
        number,
        number,
        number,
      ],
    }),
    {
      days: Array.from({ length: 365 }, (_, i) => i + 1),
      costs: [100, 500, 1500] as [number, number, number],
    },
  ),
  k(
    "integer-break",
    z.object({ value: z.number().int().min(2).max(200) }).strict(),
    ({ value }) => {
      const dp = Array<bigint>(value + 1).fill(0n);
      for (let sum = 2; sum <= value; sum++)
        for (let left = 1; left < sum; left++)
          dp[sum] = bmax(
            dp[sum]!,
            bmax(BigInt(left), dp[left]!) *
              bmax(BigInt(sum - left), dp[sum - left]!),
          );
      return dp[value]!.toString();
    },
    ({ value }) => {
      if (value <= 3) return String(value - 1);
      let rest = value,
        product = 1n;
      while (rest > 4) {
        product *= 3n;
        rest -= 3;
      }
      return (product * BigInt(rest)).toString();
    },
    ({ value }) => String(Math.floor(value / 2) * Math.ceil(value / 2)),
    (r) => ({ value: r.int(2, 80) }),
    { value: 200 },
  ),
  k(
    "number-of-longest-increasing-subsequence",
    z.object({ values: values.max(256) }).strict(),
    ({ values }) => {
      if (!values.length) return "0";
      const lengths = Array<number>(values.length).fill(1),
        ways = Array<bigint>(values.length).fill(1n);
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < i; j++)
          if (values[j]! < values[i]!) {
            if (lengths[j]! + 1 > lengths[i]!) {
              lengths[i] = lengths[j]! + 1;
              ways[i] = ways[j]!;
            } else if (lengths[j]! + 1 === lengths[i])
              ways[i] = ways[i]! + ways[j]!;
          }
      const longest = Math.max(...lengths);
      return ways
        .reduce(
          (sum, count, i) => sum + (lengths[i] === longest ? count : 0n),
          0n,
        )
        .toString();
    },
    ({ values }) => {
      if (!values.length) return "0";
      const sorted = [...new Set(values)].sort((a, b) => a - b),
        rank = new Map(sorted.map((v, i) => [v, i + 1]));
      type State = { length: number; count: bigint };
      const combine = (a: State, b: State): State =>
        a.length > b.length
          ? a
          : b.length > a.length
            ? b
            : { length: a.length, count: a.count + b.count };
      const tree: State[] = Array.from({ length: sorted.length + 1 }, () => ({
        length: 0,
        count: 0n,
      }));
      const query = (at: number) => {
        let out: State = { length: 0, count: 0n };
        while (at) {
          out = combine(out, tree[at]!);
          at -= at & -at;
        }
        return out;
      };
      for (const value of values) {
        const at = rank.get(value)!,
          previous = query(at - 1),
          current = {
            length: previous.length + 1,
            count: previous.length ? previous.count : 1n,
          };
        for (let i = at; i < tree.length; i += i & -i)
          tree[i] = combine(tree[i]!, current);
      }
      return query(sorted.length).count.toString();
    },
    ({ values }) => String(tails(values, false).length),
    (r) => ({ values: randomValues(r, 24, -5, 5) }),
    { values: Array.from({ length: 256 }, (_, i) => Math.floor(i / 4)) },
  ),
  k(
    "stickers-to-spell-word",
    z
      .object({
        stickers: z.array(word.min(1).max(20)).max(30),
        target: word.max(15),
      })
      .strict(),
    ({ stickers, target }) => {
      const supplies = stickers.map(counts),
        memo = new Map<string, number>([["", 0]]);
      const solve = (remaining: string): number => {
        const known = memo.get(remaining);
        if (known !== undefined) return known;
        const needed = counts(remaining),
          first = remaining.charCodeAt(0) - 97;
        let best = Infinity;
        for (const supply of supplies)
          if (supply[first]) {
            const next = needed
              .map((count, i) =>
                String.fromCharCode(97 + i).repeat(
                  Math.max(0, count - supply[i]!),
                ),
              )
              .join("");
            if (next !== remaining) best = Math.min(best, 1 + solve(next));
          }
        memo.set(remaining, best);
        return best;
      };
      const result = solve([...target].sort().join(""));
      return Number.isFinite(result) ? result : -1;
    },
    ({ stickers, target }) => {
      if (!target.length) return 0;
      const supplies = stickers.map(counts),
        full = (1 << target.length) - 1,
        queue: [number, number][] = [[0, 0]],
        seen = new Set([0]);
      for (let at = 0; at < queue.length; at++) {
        const [mask, used] = queue[at]!;
        if (mask === full) return used;
        for (const stock of supplies) {
          const remaining = stock.slice();
          let next = mask;
          for (let i = 0; i < target.length; i++)
            if (!(next & (1 << i))) {
              const letter = target.charCodeAt(i) - 97;
              if (remaining[letter]) {
                remaining[letter] = remaining[letter]! - 1;
                next |= 1 << i;
              }
            }
          if (!seen.has(next)) {
            seen.add(next);
            queue.push([next, used + 1]);
          }
        }
      }
      return -1;
    },
    ({ stickers, target }) => {
      let remaining = counts(target),
        used = 0;
      const stock = stickers.map(counts);
      while (remaining.some((v) => v > 0)) {
        let best = -1,
          covered = 0;
        for (let i = 0; i < stock.length; i++) {
          const gain = remaining.reduce(
            (sum, n, j) => sum + Math.min(n, stock[i]![j]!),
            0,
          );
          if (gain > covered) {
            best = i;
            covered = gain;
          }
        }
        if (best < 0) return -1;
        remaining = remaining.map((n, j) => Math.max(0, n - stock[best]![j]!));
        used++;
      }
      return used;
    },
    (r) => ({
      stickers: Array.from({ length: r.int(0, 6) }, () => r.word(r.int(1, 6))),
      target: r.word(r.int(0, 8)),
    }),
    {
      stickers: Array.from({ length: 30 }, (_, i) =>
        [..."abcdefghijklmno"].filter((_, j) => (j + i) % 5 < 2).join(""),
      ),
      target: "abcdefghijklmno",
    },
  ),
  k(
    "n-th-tribonacci-number",
    z.object({ n: z.number().int().min(0).max(1000) }).strict(),
    ({ n }) => {
      if (!n) return "0";
      if (n < 3) return "1";
      let a = 0n,
        b = 1n,
        c = 1n;
      for (let i = 3; i <= n; i++) [a, b, c] = [b, c, a + b + c];
      return c.toString();
    },
    ({ n }) => {
      if (!n) return "0";
      if (n < 3) return "1";
      const power = matrixPower(
        [
          [1n, 1n, 1n],
          [1n, 0n, 0n],
          [0n, 1n, 0n],
        ],
        n - 2,
      );
      return (power[0]![0]! + power[0]![1]!).toString();
    },
    ({ n }) => fibonacci(n)[0].toString(),
    (r) => ({ n: r.int(0, 120) }),
    { n: 1000 },
  ),
  k(
    "uncrossed-lines",
    z.object({ a: values.max(200), b: values.max(200) }).strict(),
    ({ a, b }) => {
      let prev = Array<number>(b.length + 1).fill(0);
      for (const x of a) {
        const next = Array<number>(b.length + 1).fill(0);
        for (let j = 1; j <= b.length; j++)
          next[j] =
            x === b[j - 1]
              ? prev[j - 1]! + 1
              : Math.max(prev[j]!, next[j - 1]!);
        prev = next;
      }
      return prev[b.length]!;
    },
    ({ a, b }) => {
      const positions = new Map<number, number[]>();
      b.forEach((v, i) => {
        const list = positions.get(v) ?? [];
        list.push(i);
        positions.set(v, list);
      });
      const sequence: number[] = [];
      for (const v of a) {
        const list = positions.get(v) ?? [];
        for (let i = list.length - 1; i >= 0; i--) sequence.push(list[i]!);
      }
      return tails(sequence, false).length;
    },
    ({ a, b }) => {
      const remaining = new Map<number, number>();
      for (const v of b) remaining.set(v, (remaining.get(v) ?? 0) + 1);
      let count = 0;
      for (const v of a)
        if (remaining.get(v)) {
          count++;
          remaining.set(v, remaining.get(v)! - 1);
        }
      return count;
    },
    (r) => ({ a: randomValues(r, 20, 0, 5), b: randomValues(r, 20, 0, 5) }),
    {
      a: Array.from({ length: 200 }, (_, i) => i % 7),
      b: Array.from({ length: 200 }, (_, i) => (199 - i) % 7),
    },
  ),
  k(
    "solving-questions-with-brainpower",
    z
      .object({
        questions: z
          .array(z.tuple([nonnegative, z.number().int().min(0).max(1000)]))
          .max(1000),
      })
      .strict(),
    ({ questions }) => {
      const dp = Array<number>(questions.length + 1).fill(0);
      for (let i = questions.length - 1; i >= 0; i--) {
        const [points, skip] = questions[i]!;
        dp[i] = Math.max(dp[i + 1]!, points + (dp[i + skip + 1] ?? 0));
      }
      return dp[0]!;
    },
    ({ questions }) => {
      const best = Array<number>(questions.length + 1).fill(-Infinity);
      best[0] = 0;
      for (let i = 0; i < questions.length; i++) {
        const [points, skip] = questions[i]!,
          after = Math.min(questions.length, i + skip + 1);
        best[i + 1] = Math.max(best[i + 1]!, best[i]!);
        best[after] = Math.max(best[after]!, best[i]! + points);
      }
      return best[questions.length]!;
    },
    ({ questions }) => questions.reduce((sum, q) => sum + q[0], 0),
    (r) => ({
      questions: Array.from({ length: r.int(0, 24) }, (): [number, number] => [
        r.int(0, 40),
        r.int(0, 8),
      ]),
    }),
    {
      questions: Array.from({ length: 1000 }, (_, i): [number, number] => [
        1_000_000 - i,
        i % 7,
      ]),
    },
  ),
  k(
    "count-ways-to-build-good-strings",
    goodInput,
    ({ low, high, zero, one }) => {
      const dp = Array<bigint>(high + 1).fill(0n);
      dp[0] = 1n;
      for (let length = 1; length <= high; length++) {
        if (length >= zero) dp[length] = dp[length]! + dp[length - zero]!;
        if (length >= one) dp[length] = dp[length]! + dp[length - one]!;
      }
      return modulo(
        dp.reduce((sum, count, i) => sum + (i >= low ? count : 0n), 0n),
      );
    },
    ({ low, high, zero, one }) => {
      if (zero === one) {
        const first = Math.ceil(low / zero),
          last = Math.floor(high / zero);
        return modulo(
          last < first ? 0n : (1n << BigInt(last + 1)) - (1n << BigInt(first)),
        );
      }
      let answer = 0n;
      for (
        let blocks = 0;
        blocks <= Math.floor(high / Math.min(zero, one));
        blocks++
      ) {
        let choose = 1n;
        for (let zeros = 0; zeros <= blocks; zeros++) {
          const length = zeros * zero + (blocks - zeros) * one;
          if (length >= low && length <= high) answer += choose;
          if (zeros < blocks)
            choose = (choose * BigInt(blocks - zeros)) / BigInt(zeros + 1);
        }
      }
      return modulo(answer);
    },
    ({ low, high, zero, one }) => {
      const dp = Array<bigint>(high + 1).fill(0n);
      dp[0] = 1n;
      for (const size of [zero, one])
        for (let length = size; length <= high; length++)
          dp[length] = dp[length]! + dp[length - size]!;
      return modulo(
        dp.reduce((sum, count, i) => sum + (i >= low ? count : 0n), 0n),
      );
    },
    (r) => {
      const high = r.int(0, 35);
      return { low: r.int(0, high), high, zero: r.int(1, 8), one: r.int(1, 8) };
    },
    { low: 0, high: 1000, zero: 1, one: 1 },
  ),
  k(
    "new-21-game",
    gameInput,
    ({ n, k, maxPts }) => {
      if (!k || n >= k + maxPts - 1) return fractionJson({ n: 1n, d: 1n });
      if (n < k) return fractionJson({ n: 0n, d: 1n });
      const denominator = BigInt(maxPts) ** BigInt(k),
        mass = Array<bigint>(k + maxPts).fill(0n);
      mass[0] = denominator;
      let window = denominator,
        answer = 0n;
      for (let score = 1; score < mass.length; score++) {
        if (window % BigInt(maxPts)) throw Error("NONINTEGER_PROBABILITY_MASS");
        mass[score] = window / BigInt(maxPts);
        if (score < k) window += mass[score]!;
        else if (score <= n) answer += mass[score]!;
        const expired = score - maxPts;
        if (expired >= 0 && expired < k) window -= mass[expired]!;
      }
      return fractionJson(fraction(answer, denominator));
    },
    ({ n, k, maxPts }) => {
      if (!k) return fractionJson({ n: 1n, d: 1n });
      const probability: Fraction[] = Array.from(
        { length: k + maxPts },
        (_, score) => ({ n: score >= k && score <= n ? 1n : 0n, d: 1n }),
      );
      for (let score = k - 1; score >= 0; score--) {
        let sum: Fraction = { n: 0n, d: 1n };
        for (let draw = 1; draw <= maxPts; draw++)
          sum = addFraction(sum, probability[score + draw]!);
        probability[score] = fraction(sum.n, sum.d * BigInt(maxPts));
      }
      return fractionJson(probability[0]!);
    },
    ({ n, k, maxPts }) =>
      !k
        ? fractionJson({ n: 1n, d: 1n })
        : fractionJson(
            fraction(
              BigInt(Math.max(0, Math.min(maxPts, n - k + 1))),
              BigInt(maxPts),
            ),
          ),
    (r) => ({ n: r.int(0, 50), k: r.int(0, 30), maxPts: r.int(1, 10) }),
    { n: 205, k: 200, maxPts: 20 },
  ),
  k(
    "best-team-with-no-conflicts",
    teamInput,
    ({ scores, ages }) => {
      const players = scores
          .map((score, i) => ({ score, age: ages[i]! }))
          .sort((a, b) => a.age - b.age || a.score - b.score),
        dp = players.map((p) => p.score);
      for (let i = 0; i < players.length; i++)
        for (let j = 0; j < i; j++)
          if (players[j]!.score <= players[i]!.score)
            dp[i] = Math.max(dp[i]!, dp[j]! + players[i]!.score);
      return Math.max(0, ...dp);
    },
    ({ scores, ages }) => {
      const players = scores
          .map((score, i) => ({ score, age: ages[i]! }))
          .sort((a, b) => a.score - b.score || a.age - b.age),
        tree = Array<number>(1001).fill(0);
      let best = 0;
      for (const p of players) {
        let previous = 0;
        for (let age = p.age; age > 0; age -= age & -age)
          previous = Math.max(previous, tree[age]!);
        const current = previous + p.score;
        best = Math.max(best, current);
        for (let age = p.age; age < tree.length; age += age & -age)
          tree[age] = Math.max(tree[age]!, current);
      }
      return best;
    },
    ({ scores }) => total(scores),
    (r) => {
      const n = r.int(0, 20);
      return {
        scores: Array.from({ length: n }, () => r.int(1, 40)),
        ages: Array.from({ length: n }, () => r.int(1, 8)),
      };
    },
    {
      scores: Array.from({ length: 128 }, (_, i) => 128 - i),
      ages: Array.from({ length: 128 }, (_, i) => i + 1),
    },
  ),
  k(
    "stone-game-iii",
    z
      .object({
        values: z.array(z.number().int().min(-1000).max(1000)).max(256),
      })
      .strict(),
    ({ values }) => {
      const diff = Array<number>(values.length + 1).fill(0);
      for (let i = values.length - 1; i >= 0; i--) {
        let best = -Infinity,
          sum = 0;
        for (let take = 1; take <= 3 && i + take <= values.length; take++) {
          sum += values[i + take - 1]!;
          best = Math.max(best, sum - diff[i + take]!);
        }
        diff[i] = best;
      }
      return winner(diff[0]!);
    },
    ({ values }) => {
      const memo = new Map<string, number>();
      const aliceScore = (at: number, alice: boolean): number => {
        if (at === values.length) return 0;
        const key = at + ":" + alice,
          known = memo.get(key);
        if (known !== undefined) return known;
        let answer = alice ? -Infinity : Infinity,
          sum = 0;
        for (let take = 1; take <= 3 && at + take <= values.length; take++) {
          sum += values[at + take - 1]!;
          const score = (alice ? sum : 0) + aliceScore(at + take, !alice);
          answer = alice ? Math.max(answer, score) : Math.min(answer, score);
        }
        memo.set(key, answer);
        return answer;
      };
      return winner(2 * aliceScore(0, true) - total(values));
    },
    ({ values }) => stoneGreedy(values),
    (r) => ({ values: randomValues(r, 24, -10, 10) }),
    {
      values: Array.from(
        { length: 256 },
        (_, i) => [2, -8, 5, -3, 7, -9, 4][i % 7]!,
      ),
    },
  ),
  k(
    "concatenated-words",
    concatenatedInput,
    ({ words }) => {
      const dictionary = new Set(words);
      return words.filter((word) => {
        const parts = Array<number>(word.length + 1).fill(-Infinity);
        parts[0] = 0;
        for (let end = 1; end <= word.length; end++)
          for (let start = 0; start < end; start++)
            if (
              Number.isFinite(parts[start]) &&
              dictionary.has(word.slice(start, end))
            )
              parts[end] = Math.max(parts[end]!, parts[start]! + 1);
        return parts[word.length]! >= 2;
      });
    },
    ({ words }) => {
      const dictionary = new Set(words);
      return words
        .filter((word) => {
          const memo = new Map<number, boolean>();
          const split = (at: number): boolean => {
            if (at === word.length) return true;
            const known = memo.get(at);
            if (known !== undefined) return known;
            for (let end = at + 1; end <= word.length; end++) {
              if (at === 0 && end === word.length) continue;
              if (dictionary.has(word.slice(at, end)) && split(end)) {
                memo.set(at, true);
                return true;
              }
            }
            memo.set(at, false);
            return false;
          };
          return split(0);
        })
        .sort()
        .reverse();
    },
    ({ words }) => words.slice(),
    (r) => ({
      words: [
        ...new Set(
          Array.from({ length: r.int(0, 12) }, () => r.word(r.int(1, 8))),
        ),
      ],
    }),
    {
      words: [
        ...Array.from({ length: 24 }, (_, i) => "a".repeat(i + 1)),
        ...Array.from({ length: 24 }, (_, i) => "b".repeat(i + 1)),
        ...Array.from({ length: 12 }, (_, i) => "ab".repeat(i + 1)),
        "aba",
        "bab",
        "aab",
        "bba",
      ],
    },
  ),
  k(
    "maximize-score-after-n-operations",
    pairInput,
    ({ numbers }) => {
      const m = numbers.length,
        size = 1 << m,
        gcds = numbers.map((a) => numbers.map((b) => gcd(a, b))),
        dp = Array<number>(size).fill(-Infinity),
        bits = new Uint8Array(size);
      for (let mask = 1; mask < size; mask++)
        bits[mask] = bits[mask >> 1]! + (mask & 1);
      dp[0] = 0;
      for (let mask = 0; mask < size; mask++)
        if (Number.isFinite(dp[mask])) {
          const operation = bits[mask]! / 2 + 1;
          for (let i = 0; i < m; i++)
            if (!(mask & (1 << i)))
              for (let j = i + 1; j < m; j++)
                if (!(mask & (1 << j))) {
                  const next = mask | (1 << i) | (1 << j);
                  dp[next] = Math.max(
                    dp[next]!,
                    dp[mask]! + operation * gcds[i]![j]!,
                  );
                }
        }
      return dp[size - 1]!;
    },
    ({ numbers }) => {
      const m = numbers.length,
        full = (1 << m) - 1,
        gcds = numbers.map((a) => numbers.map((b) => gcd(a, b))),
        chosen: number[] = [];
      let best = 0;
      const match = (mask: number): void => {
        if (mask === full) {
          const ordered = chosen.slice().sort((a, b) => a - b);
          best = Math.max(
            best,
            ordered.reduce((sum, v, i) => sum + (i + 1) * v, 0),
          );
          return;
        }
        let first = 0;
        while (mask & (1 << first)) first++;
        for (let j = first + 1; j < m; j++)
          if (!(mask & (1 << j))) {
            chosen.push(gcds[first]![j]!);
            match(mask | (1 << first) | (1 << j));
            chosen.pop();
          }
      };
      match(0);
      return best;
    },
    ({ numbers }) => {
      let score = 0;
      for (let i = 0; i < numbers.length; i += 2)
        score += (i / 2 + 1) * gcd(numbers[i]!, numbers[i + 1]!);
      return score;
    },
    (r) => ({
      numbers: Array.from({ length: 2 * r.int(1, 4) }, () => r.int(1, 60)),
    }),
    {
      numbers: [
        6, 10, 15, 21, 35, 77, 143, 221, 323, 437, 667, 899, 1147, 1517,
      ],
    },
  ),
  k(
    "find-the-longest-valid-obstacle-course-at-each-position",
    numberInput,
    ({ values }) => tails(values, true).lengths,
    ({ values }) => {
      const dp = Array<number>(values.length).fill(1);
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < i; j++)
          if (values[j]! <= values[i]!) dp[i] = Math.max(dp[i]!, dp[j]! + 1);
      return dp;
    },
    ({ values }) => tails(values, false).lengths,
    (r) => ({ values: randomValues(r, 30) }),
    { values: Array<number>(512).fill(7) },
  ),
  k(
    "count-all-valid-pickup-and-delivery-options",
    z.object({ n: z.number().int().min(0).max(200) }).strict(),
    ({ n }) => {
      let count = 1n;
      for (let i = 1; i <= n; i++) count *= BigInt(i) * BigInt(2 * i - 1);
      return modulo(count);
    },
    ({ n }) => {
      let factorial = 1n;
      for (let i = 2; i <= 2 * n; i++) factorial *= BigInt(i);
      return modulo(factorial / (1n << BigInt(n)));
    },
    ({ n }) => {
      let factorial = 1n;
      for (let i = 2; i <= n; i++) factorial *= BigInt(i);
      return modulo(factorial);
    },
    (r) => ({ n: r.int(0, 30) }),
    { n: 200 },
  ),
];
