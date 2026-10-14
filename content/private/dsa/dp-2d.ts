import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const MOD = 1000000007n;
const lower = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^[a-z]*$/);
const integer = (min: number, max: number) =>
  z.number().int().min(min).max(max);
function grid<T extends z.ZodTypeAny>(
  cell: T,
  rows: number,
  columns: number,
  nonempty = false,
) {
  return z
    .array(
      z
        .array(cell)
        .min(nonempty ? 1 : 0)
        .max(columns),
    )
    .min(nonempty ? 1 : 0)
    .max(rows)
    .refine(
      (a) => a.every((row) => row.length === (a[0]?.length ?? 0)),
      "Rectangular grid required",
    );
}
const binary = integer(0, 1),
  positive = integer(1, 10000);
const randomWord = (r: AuthorRandom, max = 12) => r.word(r.int(0, max));
const randomGrid = (
  r: AuthorRandom,
  max = 4,
  min = 0,
  high = 9,
  allowEmpty = false,
) => {
  const rows = r.int(allowEmpty ? 0 : 1, max),
    columns = r.int(allowEmpty ? 0 : 1, max);
  return Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => r.int(min, high)),
  );
};
function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  const size = Math.min(k, n - k);
  let answer = 1n;
  for (let i = 1; i <= size; i++)
    answer = (answer * BigInt(n - size + i)) / BigInt(i);
  return answer;
}
function lcs(a: string, b: string) {
  let row = Array<number>(b.length + 1).fill(0);
  for (const c of a) {
    const next = Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++)
      next[j] =
        c === b[j - 1] ? row[j - 1]! + 1 : Math.max(row[j]!, next[j - 1]!);
    row = next;
  }
  return row[b.length]!;
}
function signedSums(values: readonly number[]) {
  let sums = [0];
  for (const value of values)
    sums = sums.flatMap((sum) => [sum + value, sum - value]);
  return sums;
}
class Heap<T> {
  private values: T[] = [];
  private compare: (a: T, b: T) => number;
  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }
  get size() {
    return this.values.length;
  }
  push(value: T) {
    this.values.push(value);
    let i = this.values.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.values[parent]!, this.values[i]!) <= 0) break;
      [this.values[parent], this.values[i]] = [
        this.values[i]!,
        this.values[parent]!,
      ];
      i = parent;
    }
  }
  pop(): T | undefined {
    if (!this.values.length) return undefined;
    const root = this.values[0]!,
      last = this.values.pop()!;
    if (this.values.length) {
      this.values[0] = last;
      let i = 0;
      for (;;) {
        let best = i;
        const left = i * 2 + 1,
          right = left + 1;
        if (
          left < this.values.length &&
          this.compare(this.values[left]!, this.values[best]!) < 0
        )
          best = left;
        if (
          right < this.values.length &&
          this.compare(this.values[right]!, this.values[best]!) < 0
        )
          best = right;
        if (best === i) break;
        [this.values[i], this.values[best]] = [
          this.values[best]!,
          this.values[i]!,
        ];
        i = best;
      }
    }
    return root;
  }
}
function shortest(
  vertices: number,
  start: number,
  target: number,
  initial: number,
  edges: (vertex: number) => [number, number][],
) {
  const distances = Array<number>(vertices).fill(Infinity),
    heap = new Heap<{ vertex: number; cost: number }>(
      (a, b) => a.cost - b.cost,
    );
  distances[start] = initial;
  heap.push({ vertex: start, cost: initial });
  while (heap.size) {
    const current = heap.pop()!;
    if (current.cost !== distances[current.vertex]) continue;
    if (current.vertex === target) return current.cost;
    for (const [to, cost] of edges(current.vertex))
      if (current.cost + cost < distances[to]!) {
        distances[to] = current.cost + cost;
        heap.push({ vertex: to, cost: distances[to]! });
      }
  }
  return distances[target]!;
}
const neighbors = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
function counts(word: string) {
  const zeros = [...word].filter((c) => c === "0").length;
  return { zeros, ones: word.length - zeros, count: 1 };
}
function bitBudgetChoices(words: readonly string[]) {
  let states = [{ zeros: 0, ones: 0, count: 0 }];
  for (const word of words) {
    const cost = counts(word);
    states = [
      ...states,
      ...states.map((s) => ({
        zeros: s.zeros + cost.zeros,
        ones: s.ones + cost.ones,
        count: s.count + 1,
      })),
    ];
  }
  return states;
}
function power(base: bigint, exponent: number, mod = MOD) {
  let result = 1n,
    value = base % mod,
    n = exponent;
  while (n) {
    if (n % 2) result = (result * value) % mod;
    value = (value * value) % mod;
    n = Math.floor(n / 2);
  }
  return result;
}
function multiply(a: bigint[][], b: bigint[][]) {
  const n = a.length,
    result = Array.from({ length: n }, () => Array<bigint>(n).fill(0n));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++)
        result[i]![j] = (result[i]![j]! + a[i]![k]! * b[k]![j]!) % MOD;
  return result;
}
function visibleInterpolation(n: number, k: number) {
  let differences = Array.from({ length: n + 1 }, (_, x) => {
      let product = 1n;
      for (let j = 0; j < n; j++) product *= BigInt(x + j);
      return product;
    }),
    falling = [1n],
    factorial = 1n,
    answer = 0n;
  for (let degree = 0; degree <= n; degree++) {
    if (differences[0]! % factorial !== 0n)
      throw Error("NONINTEGRAL_INTERPOLATION");
    const coefficient = differences[0]! / factorial;
    if (k < falling.length) answer += coefficient * falling[k]!;
    differences = differences
      .slice(1)
      .map((value, i) => value - differences[i]!);
    const next = Array<bigint>(falling.length + 1).fill(0n);
    for (let i = 0; i < falling.length; i++) {
      next[i] = next[i]! - BigInt(degree) * falling[i]!;
      next[i + 1] = next[i + 1]! + falling[i]!;
    }
    falling = next;
    factorial *= BigInt(degree + 1);
  }
  return Number(((answer % MOD) + MOD) % MOD);
}
type Atom = { value: string; star: boolean };
function regexNfa(text: string, pattern: string, allowPrefix = false) {
  const atoms: Atom[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const value = pattern[i]!,
      star = pattern[i + 1] === "*";
    atoms.push({ value, star });
    if (star) i++;
  }
  const closure = (states: Set<number>) => {
    const queue = [...states];
    for (let i = 0; i < queue.length; i++) {
      const position = queue[i]!;
      if (atoms[position]?.star && !states.has(position + 1)) {
        states.add(position + 1);
        queue.push(position + 1);
      }
    }
    return states;
  };
  let states = closure(new Set([0]));
  if (allowPrefix && states.has(atoms.length)) return true;
  for (const c of text) {
    const next = new Set<number>();
    for (const state of states) {
      const atom = atoms[state];
      if (atom && (atom.value === "." || atom.value === c))
        next.add(atom.star ? state : state + 1);
    }
    states = closure(next);
    if (allowPrefix && states.has(atoms.length)) return true;
  }
  return states.has(atoms.length);
}
function prefixChoices(piles: readonly (readonly number[])[]) {
  let states = [{ count: 0, value: 0 }];
  for (const pile of piles) {
    const prefixes = [0];
    for (const coin of pile) prefixes.push(prefixes.at(-1)! + coin);
    states = states.flatMap((state) =>
      prefixes.map((sum, count) => ({
        count: state.count + count,
        value: state.value + sum,
      })),
    );
  }
  return states;
}
function alphabetPlaylists(alphabet: number, length: number, cooldown: number) {
  if (!length) return 1n;
  const first = Math.min(length, cooldown);
  if (alphabet < first) return 0n;
  let count = 1n;
  for (let i = 0; i < first; i++) count = (count * BigInt(alphabet - i)) % MOD;
  return (
    (count * power(BigInt(Math.max(alphabet - cooldown, 0)), length - first)) %
    MOD
  );
}
function jobChoices(groups: readonly number[], profits: readonly number[]) {
  let states = [
    { workers: 0, profit: 0 } as { workers: number; profit: number },
  ];
  for (let i = 0; i < groups.length; i++)
    states = [
      ...states,
      ...states.map((state) => ({
        workers: state.workers + groups[i]!,
        profit: state.profit + profits[i]!,
      })),
    ];
  return states;
}
const coinSchema = z
  .object({
    coins: z
      .array(integer(1, 300))
      .max(12)
      .refine((a) => new Set(a).size === a.length),
    amount: integer(0, 300),
  })
  .strict();
const regexSchema = z
  .object({
    text: lower(60),
    pattern: z
      .string()
      .max(60)
      .regex(/^(?:[a-z.]\*?)*$/),
  })
  .strict();
const pileCoinSchema = z
  .object({
    piles: z.array(z.array(positive).max(8)).max(8),
    k: integer(0, 40),
  })
  .strict()
  .refine((v) => {
    const total = v.piles.reduce((sum, pile) => sum + pile.length, 0);
    return total <= 40 && v.k <= total;
  });
const playlistSchema = z
  .object({
    songs: integer(0, 30),
    length: integer(0, 50),
    cooldown: integer(0, 30),
  })
  .strict()
  .refine((v) => v.cooldown <= v.songs);
const dictionarySchema = z
  .object({ words: z.array(lower(30)).max(50), target: lower(30) })
  .strict()
  .refine((v) =>
    v.words.every((word) => word.length === (v.words[0]?.length ?? 0)),
  );
const schemeSchema = z
  .object({
    workers: integer(0, 40),
    minProfit: integer(0, 40),
    groups: z.array(integer(1, 40)).max(30),
    profits: z.array(integer(0, 40)).max(30),
  })
  .strict()
  .refine((v) => v.groups.length === v.profits.length);
const cutSchema = z
  .object({
    length: integer(1, 1000000),
    cuts: z.array(integer(1, 999999)).max(12),
  })
  .strict()
  .refine(
    (v) =>
      new Set(v.cuts).size === v.cuts.length &&
      v.cuts.every((cut) => cut < v.length),
  );

export const dp2dKits = [
  k(
    "unique-paths",
    z.object({ rows: integer(1, 100), columns: integer(1, 100) }).strict(),
    ({ rows, columns }) => {
      const dp = Array<bigint>(columns).fill(1n);
      for (let r = 1; r < rows; r++)
        for (let c = 1; c < columns; c++) dp[c] = dp[c]! + dp[c - 1]!;
      return dp.at(-1)!.toString();
    },
    ({ rows, columns }) => binomial(rows + columns - 2, rows - 1).toString(),
    ({ rows, columns }) => binomial(rows + columns - 2, rows).toString(),
    (r) => ({ rows: r.int(1, 10), columns: r.int(1, 10) }),
    { rows: 100, columns: 100 },
  ),
  k(
    "unique-paths-ii",
    z.object({ obstacles: grid(binary, 20, 20, true) }).strict(),
    ({ obstacles }) => {
      const columns = obstacles[0]!.length,
        dp = Array<bigint>(columns).fill(0n);
      dp[0] = 1n;
      for (const row of obstacles)
        for (let c = 0; c < columns; c++)
          if (row[c] === 1) dp[c] = 0n;
          else if (c) dp[c] = dp[c]! + dp[c - 1]!;
      return dp.at(-1)!.toString();
    },
    ({ obstacles }) => {
      const rows = obstacles.length,
        columns = obstacles[0]!.length;
      if (obstacles[0]![0] || obstacles[rows - 1]![columns - 1]) return "0";
      const points: { r: number; c: number; ways: bigint }[] = [];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++)
          if (obstacles[r]![c]) points.push({ r, c, ways: 0n });
      points.push({ r: rows - 1, c: columns - 1, ways: 0n });
      points.sort((a, b) => a.r + a.c - b.r - b.c || a.r - b.r);
      for (let i = 0; i < points.length; i++) {
        const point = points[i]!;
        let ways = binomial(point.r + point.c, point.r);
        for (let j = 0; j < i; j++) {
          const previous = points[j]!;
          if (previous.r <= point.r && previous.c <= point.c)
            ways -=
              previous.ways *
              binomial(
                point.r - previous.r + point.c - previous.c,
                point.r - previous.r,
              );
        }
        point.ways = ways;
      }
      return points.at(-1)!.ways.toString();
    },
    ({ obstacles }) =>
      binomial(
        obstacles.length + obstacles[0]!.length - 2,
        obstacles.length - 1,
      ).toString(),
    (r) => ({ obstacles: randomGrid(r, 5, 0, 1) }),
    {
      obstacles: Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) =>
          r > 0 && c > 0 && r + c < 38 && (r + c) % 7 === 0 ? 1 : 0,
        ),
      ),
    },
  ),
  k(
    "longest-common-subsequence",
    z.object({ a: lower(80), b: lower(80) }).strict(),
    ({ a, b }) => lcs(a, b),
    ({ a, b }) => {
      const positions = new Map<string, number[]>();
      for (let i = 0; i < b.length; i++) {
        const list = positions.get(b[i]!) ?? [];
        list.push(i);
        positions.set(b[i]!, list);
      }
      const tails: number[] = [];
      for (const c of a)
        for (const position of [...(positions.get(c) ?? [])].reverse()) {
          let low = 0,
            high = tails.length;
          while (low < high) {
            const mid = Math.floor((low + high) / 2);
            if (tails[mid]! < position) low = mid + 1;
            else high = mid;
          }
          tails[low] = position;
        }
      return tails.length;
    },
    ({ a, b }) => {
      const dp = Array.from({ length: a.length + 1 }, () =>
        Array<number>(b.length + 1).fill(0),
      );
      let best = 0;
      for (let i = 1; i <= a.length; i++)
        for (let j = 1; j <= b.length; j++)
          if (a[i - 1] === b[j - 1]) {
            dp[i]![j] = dp[i - 1]![j - 1]! + 1;
            best = Math.max(best, dp[i]![j]!);
          }
      return best;
    },
    (r) => ({ a: randomWord(r), b: randomWord(r) }),
    { a: "a".repeat(80), b: "a".repeat(80) },
  ),
  k(
    "longest-palindromic-subsequence",
    z.object({ text: lower(80) }).strict(),
    ({ text }) => {
      const n = text.length;
      if (!n) return 0;
      const dp = Array.from({ length: n }, () => Array<number>(n).fill(0));
      for (let i = n - 1; i >= 0; i--) {
        dp[i]![i] = 1;
        for (let j = i + 1; j < n; j++)
          dp[i]![j] =
            text[i] === text[j]
              ? 2 + (i + 1 < j ? dp[i + 1]![j - 1]! : 0)
              : Math.max(dp[i + 1]![j]!, dp[i]![j - 1]!);
      }
      return dp[0]![n - 1]!;
    },
    ({ text }) => {
      const reverse = [...text].reverse().join(""),
        dp = Array.from({ length: text.length + 1 }, () =>
          Array<number>(text.length + 1).fill(0),
        );
      for (let i = 1; i <= text.length; i++)
        for (let j = 1; j <= text.length; j++)
          dp[i]![j] =
            text[i - 1] === reverse[j - 1]
              ? 1 + dp[i - 1]![j - 1]!
              : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
      return dp[text.length]![text.length]!;
    },
    ({ text }) => {
      let best = 0;
      for (let a = 0; a < text.length; a++)
        for (let b = a + 1; b <= text.length; b++) {
          const part = text.slice(a, b);
          if (part === [...part].reverse().join(""))
            best = Math.max(best, part.length);
        }
      return best;
    },
    (r) => ({ text: randomWord(r, 16) }),
    { text: "ab".repeat(40) },
  ),
  k(
    "last-stone-weight-ii",
    z.object({ stones: z.array(integer(1, 100)).max(24) }).strict(),
    ({ stones }) => {
      const total = stones.reduce((a, b) => a + b, 0),
        half = Math.floor(total / 2),
        dp = Array<boolean>(half + 1).fill(false);
      dp[0] = true;
      for (const stone of stones)
        for (let s = half; s >= stone; s--) dp[s] = dp[s] || dp[s - stone]!;
      for (let s = half; s >= 0; s--) if (dp[s]) return total - 2 * s;
      return total;
    },
    ({ stones }) => {
      const split = Math.floor(stones.length / 2),
        left = signedSums(stones.slice(0, split)),
        right = signedSums(stones.slice(split)).sort((a, b) => a - b);
      let best = Infinity;
      for (const value of left) {
        let low = 0,
          high = right.length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          if (right[mid]! < -value) low = mid + 1;
          else high = mid;
        }
        if (low < right.length)
          best = Math.min(best, Math.abs(value + right[low]!));
        if (low) best = Math.min(best, Math.abs(value + right[low - 1]!));
      }
      return best;
    },
    ({ stones }) => {
      const pile = [...stones];
      while (pile.length > 1) {
        pile.sort((a, b) => a - b);
        const first = pile.pop()!,
          second = pile.pop()!;
        if (first !== second) pile.push(first - second);
      }
      return pile[0] ?? 0;
    },
    (r) => ({
      stones: Array.from({ length: r.int(0, 12) }, () => r.int(1, 20)),
    }),
    { stones: Array.from({ length: 24 }, (_, i) => 100 - i) },
  ),
  k(
    "best-time-to-buy-and-sell-stock-with-cooldown",
    z.object({ prices: z.array(integer(0, 10000)).max(120) }).strict(),
    ({ prices }) => {
      let hold = -Infinity,
        sold = -Infinity,
        rest = 0;
      for (const price of prices) {
        const oldHold = hold,
          oldSold = sold,
          oldRest = rest;
        hold = Math.max(oldHold, oldRest - price);
        sold = oldHold + price;
        rest = Math.max(oldRest, oldSold);
      }
      return Math.max(rest, sold);
    },
    ({ prices }) => {
      const dp = Array<number>(prices.length + 2).fill(0);
      for (let buy = prices.length - 1; buy >= 0; buy--) {
        dp[buy] = dp[buy + 1]!;
        for (let sell = buy + 1; sell < prices.length; sell++)
          dp[buy] = Math.max(
            dp[buy]!,
            prices[sell]! - prices[buy]! + dp[sell + 2]!,
          );
      }
      return dp[0]!;
    },
    ({ prices }) =>
      prices.reduce(
        (sum, p, i) => sum + (i ? Math.max(0, p - prices[i - 1]!) : 0),
        0,
      ),
    (r) => ({
      prices: Array.from({ length: r.int(0, 16) }, () => r.int(0, 20)),
    }),
    {
      prices: Array.from({ length: 120 }, (_, i) =>
        i % 4 === 0 ? 0 : i % 4 === 1 ? 10000 : i % 4 === 2 ? 1 : 9999,
      ),
    },
  ),
  k(
    "coin-change-ii",
    coinSchema,
    ({ coins, amount }) => {
      const dp = Array<bigint>(amount + 1).fill(0n);
      dp[0] = 1n;
      for (const coin of coins)
        for (let sum = coin; sum <= amount; sum++)
          dp[sum] = dp[sum]! + dp[sum - coin]!;
      return dp[amount]!.toString();
    },
    ({ coins, amount }) => {
      let coefficients = Array<bigint>(amount + 1).fill(0n);
      coefficients[0] = 1n;
      for (const coin of coins) {
        const next = Array<bigint>(amount + 1).fill(0n);
        for (let used = 0; used <= amount; used++)
          if (coefficients[used])
            for (let copies = 0; used + copies * coin <= amount; copies++)
              next[used + copies * coin] =
                next[used + copies * coin]! + coefficients[used]!;
        coefficients = next;
      }
      return coefficients[amount]!.toString();
    },
    ({ coins, amount }) => {
      const dp = Array<bigint>(amount + 1).fill(0n);
      dp[0] = 1n;
      for (let sum = 1; sum <= amount; sum++)
        for (const coin of coins)
          if (coin <= sum) dp[sum] = dp[sum]! + dp[sum - coin]!;
      return dp[amount]!.toString();
    },
    (r) => ({
      coins: [
        ...new Set(Array.from({ length: r.int(0, 6) }, () => r.int(1, 10))),
      ],
      amount: r.int(0, 30),
    }),
    { coins: Array.from({ length: 12 }, (_, i) => i + 1), amount: 300 },
  ),
  k(
    "target-sum",
    z
      .object({
        values: z.array(integer(0, 20)).max(80),
        target: integer(-1600, 1600),
      })
      .strict(),
    ({ values, target }) => {
      let counts = new Map<number, bigint>([[0, 1n]]);
      for (const value of values) {
        const next = new Map<number, bigint>();
        for (const [sum, count] of counts) {
          next.set(sum + value, (next.get(sum + value) ?? 0n) + count);
          next.set(sum - value, (next.get(sum - value) ?? 0n) + count);
        }
        counts = next;
      }
      return (counts.get(target) ?? 0n).toString();
    },
    ({ values, target }) => {
      const total = values.reduce((a, b) => a + b, 0);
      if (Math.abs(target) > total || (total + target) % 2) return "0";
      const selected = (total + target) / 2,
        dp = Array<bigint>(selected + 1).fill(0n);
      dp[0] = 1n;
      for (const value of values)
        for (let s = selected; s >= value; s--) dp[s] = dp[s]! + dp[s - value]!;
      return dp[selected]!.toString();
    },
    ({ values, target }) => {
      let reachable = new Set([0]);
      for (const value of values)
        reachable = new Set(
          [...reachable].flatMap((sum) => [sum + value, sum - value]),
        );
      return reachable.has(target) ? "1" : "0";
    },
    (r) => ({
      values: Array.from({ length: r.int(0, 16) }, () => r.int(0, 5)),
      target: r.int(-25, 25),
    }),
    { values: Array(80).fill(1), target: 0 },
  ),
  k(
    "interleaving-string",
    z.object({ a: lower(60), b: lower(60), text: lower(120) }).strict(),
    ({ a, b, text }) => {
      if (a.length + b.length !== text.length) return false;
      const dp = Array<boolean>(b.length + 1).fill(false);
      dp[0] = true;
      for (let i = 0; i <= a.length; i++)
        for (let j = 0; j <= b.length; j++)
          if (i || j)
            dp[j] =
              (i > 0 && dp[j]! && a[i - 1] === text[i + j - 1]) ||
              (j > 0 && dp[j - 1]! && b[j - 1] === text[i + j - 1]);
      return dp[b.length]!;
    },
    ({ a, b, text }) => {
      if (a.length + b.length !== text.length) return false;
      let frontier = new Set([0]);
      for (let index = 0; index < text.length; index++) {
        const next = new Set<number>();
        for (const usedA of frontier) {
          const usedB = index - usedA;
          if (usedA < a.length && a[usedA] === text[index]) next.add(usedA + 1);
          if (usedB < b.length && b[usedB] === text[index]) next.add(usedA);
        }
        frontier = next;
      }
      return frontier.has(a.length);
    },
    ({ a, b, text }) =>
      [...(a + b)].sort().join("") === [...text].sort().join(""),
    (r) => {
      const a = randomWord(r, 8),
        b = randomWord(r, 8);
      let text = "",
        i = 0,
        j = 0;
      while (i < a.length || j < b.length) {
        if (j === b.length || (i < a.length && r.int(0, 1))) text += a[i++];
        else text += b[j++];
      }
      if (r.int(0, 2) === 0 && text.length) text = r.word(text.length);
      return { a, b, text };
    },
    { a: "ab".repeat(30), b: "cd".repeat(30), text: "acbd".repeat(30) },
  ),
  k(
    "stone-game",
    z.object({ piles: z.array(positive).max(80) }).strict(),
    ({ piles }) => {
      const n = piles.length;
      if (!n) return false;
      const dp = Array.from({ length: n }, () => Array<number>(n).fill(0));
      for (let i = n - 1; i >= 0; i--) {
        dp[i]![i] = piles[i]!;
        for (let j = i + 1; j < n; j++)
          dp[i]![j] = Math.max(
            piles[i]! - dp[i + 1]![j]!,
            piles[j]! - dp[i]![j - 1]!,
          );
      }
      return dp[0]![n - 1]! > 0;
    },
    ({ piles }) => {
      const memo = new Map<string, number>();
      function firstTotal(
        left: number,
        right: number,
        firstTurn: boolean,
      ): number {
        if (left > right) return 0;
        const key = left + "," + right + "," + Number(firstTurn);
        const cached = memo.get(key);
        if (cached !== undefined) return cached;
        const result = firstTurn
          ? Math.max(
              piles[left]! + firstTotal(left + 1, right, false),
              piles[right]! + firstTotal(left, right - 1, false),
            )
          : Math.min(
              firstTotal(left + 1, right, true),
              firstTotal(left, right - 1, true),
            );
        memo.set(key, result);
        return result;
      }
      const total = piles.reduce((sum, pile) => sum + pile, 0);
      return 2 * firstTotal(0, piles.length - 1, true) > total;
    },
    ({ piles }) => {
      let left = 0,
        right = piles.length - 1,
        turn = 0,
        first = 0,
        second = 0;
      while (left <= right) {
        const value =
          piles[left]! >= piles[right]! ? piles[left++]! : piles[right--]!;
        if (turn++ % 2) second += value;
        else first += value;
      }
      return first > second;
    },
    (r) => ({
      piles: Array.from({ length: r.int(0, 14) }, () => r.int(1, 20)),
    }),
    { piles: Array.from({ length: 80 }, (_, i) => (i % 2 ? 10000 : 1)) },
  ),
  k(
    "minimum-path-sum",
    z.object({ grid: grid(integer(0, 10000), 25, 25, true) }).strict(),
    ({ grid }) => {
      const dp = Array<number>(grid[0]!.length).fill(Infinity);
      dp[0] = 0;
      for (const row of grid)
        for (let c = 0; c < row.length; c++)
          dp[c] = row[c]! + Math.min(dp[c]!, c ? dp[c - 1]! : Infinity);
      return dp.at(-1)!;
    },
    ({ grid }) => {
      const rows = grid.length,
        columns = grid[0]!.length;
      return shortest(
        rows * columns,
        0,
        rows * columns - 1,
        grid[0]![0]!,
        (id) => {
          const r = Math.floor(id / columns),
            c = id % columns,
            edges: [number, number][] = [];
          if (r + 1 < rows) edges.push([id + columns, grid[r + 1]![c]!]);
          if (c + 1 < columns) edges.push([id + 1, grid[r]![c + 1]!]);
          return edges;
        },
      );
    },
    ({ grid }) => {
      let r = 0,
        c = 0,
        sum = grid[0]![0]!;
      while (r + 1 < grid.length || c + 1 < grid[0]!.length) {
        if (
          c + 1 === grid[0]!.length ||
          (r + 1 < grid.length && grid[r + 1]![c]! < grid[r]![c + 1]!)
        )
          r++;
        else c++;
        sum += grid[r]![c]!;
      }
      return sum;
    },
    (r) => ({ grid: randomGrid(r) }),
    {
      grid: Array.from({ length: 25 }, (_, r) =>
        Array.from({ length: 25 }, (_, c) => (r * 91 + c * 37) % 10001),
      ),
    },
  ),
  k(
    "longest-increasing-path-in-a-matrix",
    z.object({ matrix: grid(integer(-10000, 10000), 15, 15) }).strict(),
    ({ matrix }) => {
      const rows = matrix.length,
        columns = matrix[0]?.length ?? 0,
        memo = Array.from({ length: rows }, () =>
          Array<number>(columns).fill(0),
        );
      function visit(r: number, c: number): number {
        if (memo[r]![c]) return memo[r]![c]!;
        let best = 1;
        for (const [dr, dc] of neighbors) {
          const nr = r + dr,
            nc = c + dc;
          if (
            nr >= 0 &&
            nc >= 0 &&
            nr < rows &&
            nc < columns &&
            matrix[nr]![nc]! > matrix[r]![c]!
          )
            best = Math.max(best, 1 + visit(nr, nc));
        }
        memo[r]![c] = best;
        return best;
      }
      let best = 0;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) best = Math.max(best, visit(r, c));
      return best;
    },
    ({ matrix }) => {
      const rows = matrix.length,
        columns = matrix[0]?.length ?? 0,
        out = Array.from({ length: rows }, () =>
          Array<number>(columns).fill(0),
        );
      let frontier: [number, number][] = [];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) {
          for (const [dr, dc] of neighbors) {
            const nr = r + dr,
              nc = c + dc;
            if (
              nr >= 0 &&
              nc >= 0 &&
              nr < rows &&
              nc < columns &&
              matrix[nr]![nc]! > matrix[r]![c]!
            )
              out[r]![c] = out[r]![c]! + 1;
          }
          if (!out[r]![c]) frontier.push([r, c]);
        }
      let layers = 0;
      while (frontier.length) {
        layers++;
        const next: typeof frontier = [];
        for (const [r, c] of frontier)
          for (const [dr, dc] of neighbors) {
            const nr = r + dr,
              nc = c + dc;
            if (
              nr >= 0 &&
              nc >= 0 &&
              nr < rows &&
              nc < columns &&
              matrix[nr]![nc]! < matrix[r]![c]!
            ) {
              out[nr]![nc] = out[nr]![nc]! - 1;
              if (!out[nr]![nc]) next.push([nr, nc]);
            }
          }
        frontier = next;
      }
      return layers;
    },
    ({ matrix }) => {
      const rows = matrix.length,
        columns = matrix[0]?.length ?? 0,
        dp = Array.from({ length: rows }, () => Array<number>(columns).fill(1));
      let best = 0;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) {
          if (r && matrix[r - 1]![c]! < matrix[r]![c]!)
            dp[r]![c] = Math.max(dp[r]![c]!, dp[r - 1]![c]! + 1);
          if (c && matrix[r]![c - 1]! < matrix[r]![c]!)
            dp[r]![c] = Math.max(dp[r]![c]!, dp[r]![c - 1]! + 1);
          best = Math.max(best, dp[r]![c]!);
        }
      return best;
    },
    (r) => ({ matrix: randomGrid(r, 4, -5, 5, true) }),
    {
      matrix: Array.from({ length: 15 }, (_, r) =>
        Array.from({ length: 15 }, (_, c) => r * 15 + (r % 2 ? 14 - c : c)),
      ),
    },
  ),
  k(
    "maximal-square",
    z.object({ matrix: grid(binary, 30, 30) }).strict(),
    ({ matrix }) => {
      const columns = matrix[0]?.length ?? 0,
        dp = Array<number>(columns + 1).fill(0);
      let best = 0;
      for (const row of matrix) {
        let diagonal = 0;
        for (let c = 1; c <= columns; c++) {
          const above = dp[c]!;
          dp[c] = row[c - 1] ? 1 + Math.min(above, dp[c - 1]!, diagonal) : 0;
          best = Math.max(best, dp[c]!);
          diagonal = above;
        }
      }
      return best * best;
    },
    ({ matrix }) => {
      const rows = matrix.length,
        columns = matrix[0]?.length ?? 0,
        prefix = Array.from({ length: rows + 1 }, () =>
          Array<number>(columns + 1).fill(0),
        );
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++)
          prefix[r + 1]![c + 1] =
            matrix[r]![c]! +
            prefix[r]![c + 1]! +
            prefix[r + 1]![c]! -
            prefix[r]![c]!;
      let best = 0;
      for (let side = 1; side <= Math.min(rows, columns); side++)
        for (let r = 0; r + side <= rows; r++)
          for (let c = 0; c + side <= columns; c++) {
            const sum =
              prefix[r + side]![c + side]! -
              prefix[r]![c + side]! -
              prefix[r + side]![c]! +
              prefix[r]![c]!;
            if (sum === side * side) best = Math.max(best, sum);
          }
      return best;
    },
    ({ matrix }) => {
      const columns = matrix[0]?.length ?? 0,
        dp = Array<number>(columns + 1).fill(0);
      let best = 0;
      for (const row of matrix) {
        let diagonal = 0;
        for (let c = 1; c <= columns; c++) {
          const old = dp[c]!;
          dp[c] = row[c - 1] ? 1 + Math.min(old, dp[c - 1]!, diagonal) : 0;
          best = Math.max(best, dp[c]!);
          diagonal = old;
        }
      }
      return best;
    },
    (r) => ({ matrix: randomGrid(r, 5, 0, 1, true) }),
    { matrix: Array.from({ length: 30 }, () => Array(30).fill(1)) },
  ),
  k(
    "ones-and-zeroes",
    z
      .object({
        words: z
          .array(
            z
              .string()
              .min(1)
              .max(12)
              .regex(/^[01]+$/),
          )
          .max(16),
        zeros: integer(0, 40),
        ones: integer(0, 40),
      })
      .strict(),
    ({ words, zeros, ones }) => {
      const dp = Array.from({ length: zeros + 1 }, () =>
        Array<number>(ones + 1).fill(0),
      );
      for (const word of words) {
        const cost = counts(word);
        for (let z = zeros; z >= cost.zeros; z--)
          for (let o = ones; o >= cost.ones; o--)
            dp[z]![o] = Math.max(
              dp[z]![o]!,
              1 + dp[z - cost.zeros]![o - cost.ones]!,
            );
      }
      return dp[zeros]![ones]!;
    },
    ({ words, zeros, ones }) => {
      const split = Math.floor(words.length / 2),
        left = bitBudgetChoices(words.slice(0, split)),
        right = bitBudgetChoices(words.slice(split));
      let best = 0;
      for (const a of left)
        for (const b of right)
          if (a.zeros + b.zeros <= zeros && a.ones + b.ones <= ones)
            best = Math.max(best, a.count + b.count);
      return best;
    },
    ({ words, zeros, ones }) => {
      const dp = Array.from({ length: zeros + 1 }, () =>
        Array<number>(ones + 1).fill(0),
      );
      for (const word of words) {
        const cost = counts(word);
        for (let z = cost.zeros; z <= zeros; z++)
          for (let o = cost.ones; o <= ones; o++)
            dp[z]![o] = Math.max(
              dp[z]![o]!,
              1 + dp[z - cost.zeros]![o - cost.ones]!,
            );
      }
      return dp[zeros]![ones]!;
    },
    (r) => ({
      words: Array.from({ length: r.int(0, 10) }, () =>
        Array.from({ length: r.int(1, 5) }, () => String(r.int(0, 1))).join(""),
      ),
      zeros: r.int(0, 10),
      ones: r.int(0, 10),
    }),
    {
      words: Array.from({ length: 16 }, (_, i) =>
        i % 3 === 0 ? "00000" : i % 3 === 1 ? "11111" : "010101",
      ),
      zeros: 40,
      ones: 40,
    },
  ),
  k(
    "maximum-alternating-subsequence-sum",
    z.object({ values: z.array(integer(0, 1000000)).max(1000) }).strict(),
    ({ values }) => {
      let odd = -Infinity,
        even = 0;
      for (const value of values) {
        const oldOdd = odd,
          oldEven = even;
        odd = Math.max(oldOdd, oldEven + value);
        even = Math.max(oldEven, oldOdd - value);
      }
      return Math.max(0, odd, even);
    },
    ({ values }) =>
      values.length
        ? values[0]! +
          values
            .slice(1)
            .reduce((sum, value, i) => sum + Math.max(0, value - values[i]!), 0)
        : 0,
    ({ values }) =>
      values.reduce((sum, value, i) => sum + (i % 2 ? -value : value), 0),
    (r) => ({
      values: Array.from({ length: r.int(0, 20) }, () => r.int(0, 20)),
    }),
    { values: Array.from({ length: 1000 }, (_, i) => (i % 2 ? 0 : 1000000)) },
  ),
  k(
    "distinct-subsequences",
    z.object({ source: lower(120), target: lower(60) }).strict(),
    ({ source, target }) => {
      const dp = Array<bigint>(target.length + 1).fill(0n);
      dp[0] = 1n;
      for (const c of source)
        for (let j = target.length; j >= 1; j--)
          if (c === target[j - 1]) dp[j] = dp[j]! + dp[j - 1]!;
      return dp[target.length]!.toString();
    },
    ({ source, target }) => {
      if (!target) return "1";
      let previous: { position: number; count: bigint }[] = [];
      for (let p = 0; p < source.length; p++)
        if (source[p] === target[0]) previous.push({ position: p, count: 1n });
      for (let t = 1; t < target.length; t++) {
        const next: typeof previous = [];
        let pointer = 0,
          cumulative = 0n;
        for (let p = 0; p < source.length; p++)
          if (source[p] === target[t]) {
            while (pointer < previous.length && previous[pointer]!.position < p)
              cumulative += previous[pointer++]!.count;
            next.push({ position: p, count: cumulative });
          }
        previous = next;
      }
      return previous.reduce((sum, item) => sum + item.count, 0n).toString();
    },
    ({ source, target }) => {
      let next = 0;
      for (const c of source) if (c === target[next]) next++;
      return next === target.length ? "1" : "0";
    },
    (r) => ({ source: randomWord(r, 20), target: randomWord(r, 10) }),
    { source: "a".repeat(120), target: "a".repeat(60) },
  ),
  k(
    "edit-distance",
    z.object({ a: lower(40), b: lower(40) }).strict(),
    ({ a, b }) => {
      let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const next = Array<number>(b.length + 1).fill(0);
        next[0] = i;
        for (let j = 1; j <= b.length; j++)
          next[j] = Math.min(
            previous[j]! + 1,
            next[j - 1]! + 1,
            previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
          );
        previous = next;
      }
      return previous[b.length]!;
    },
    ({ a, b }) => {
      const columns = b.length + 1;
      return shortest(
        (a.length + 1) * columns,
        0,
        a.length * columns + b.length,
        0,
        (id) => {
          const i = Math.floor(id / columns),
            j = id % columns,
            result: [number, number][] = [];
          if (i < a.length) result.push([id + columns, 1]);
          if (j < b.length) result.push([id + 1, 1]);
          if (i < a.length && j < b.length)
            result.push([id + columns + 1, a[i] === b[j] ? 0 : 1]);
          return result;
        },
      );
    },
    ({ a, b }) => a.length + b.length - 2 * lcs(a, b),
    (r) => ({ a: randomWord(r), b: randomWord(r) }),
    { a: "a".repeat(40), b: "b".repeat(40) },
  ),
  k(
    "count-vowels-permutation",
    z.object({ length: integer(0, 2000) }).strict(),
    ({ length }) => {
      if (!length) return 1;
      let a = 1n,
        e = 1n,
        i = 1n,
        o = 1n,
        u = 1n;
      for (let step = 1; step < length; step++)
        [a, e, i, o, u] = [
          (e + i + u) % MOD,
          (a + i) % MOD,
          (e + o) % MOD,
          i % MOD,
          (i + o) % MOD,
        ];
      return Number((a + e + i + o + u) % MOD);
    },
    ({ length }) => {
      if (!length) return 1;
      const adjacency = [
        [0, 1, 0, 0, 0],
        [1, 0, 1, 0, 0],
        [1, 1, 0, 1, 1],
        [0, 0, 1, 0, 1],
        [1, 0, 0, 0, 0],
      ].map((row) => row.map(BigInt));
      let result: bigint[][] = Array.from({ length: 5 }, (_, i) =>
          Array.from({ length: 5 }, (_, j) => (i === j ? 1n : 0n)),
        ),
        factor = adjacency,
        exponent = length - 1;
      while (exponent) {
        if (exponent % 2) result = multiply(result, factor);
        factor = multiply(factor, factor);
        exponent = Math.floor(exponent / 2);
      }
      return Number(result.flat().reduce((sum, n) => (sum + n) % MOD, 0n));
    },
    ({ length }) => Number(power(5n, length)),
    (r) => ({ length: r.int(0, 30) }),
    { length: 2000 },
  ),
  k(
    "burst-balloons",
    z.object({ values: z.array(integer(0, 20)).max(12) }).strict(),
    ({ values }) => {
      const padded = [1, ...values, 1],
        n = padded.length,
        dp = Array.from({ length: n }, () => Array<number>(n).fill(0));
      for (let width = 2; width < n; width++)
        for (let left = 0; left + width < n; left++) {
          const right = left + width;
          for (let last = left + 1; last < right; last++)
            dp[left]![right] = Math.max(
              dp[left]![right]!,
              dp[left]![last]! +
                dp[last]![right]! +
                padded[left]! * padded[last]! * padded[right]!,
            );
        }
      return dp[0]![n - 1]!;
    },
    ({ values }) => {
      const memo = new Map<number, number>();
      function firstBurst(mask: number): number {
        if (!mask) return 0;
        const cached = memo.get(mask);
        if (cached !== undefined) return cached;
        let best = 0;
        for (let i = 0; i < values.length; i++)
          if (mask & (1 << i)) {
            let left = i - 1,
              right = i + 1;
            while (left >= 0 && !(mask & (1 << left))) left--;
            while (right < values.length && !(mask & (1 << right))) right++;
            const gain =
              (left >= 0 ? values[left]! : 1) *
              values[i]! *
              (right < values.length ? values[right]! : 1);
            best = Math.max(best, gain + firstBurst(mask ^ (1 << i)));
          }
        memo.set(mask, best);
        return best;
      }
      return firstBurst((1 << values.length) - 1);
    },
    ({ values }) => {
      const current = [...values];
      let total = 0;
      while (current.length) {
        let index = 0;
        for (let i = 1; i < current.length; i++)
          if (current[i]! > current[index]!) index = i;
        total +=
          (current[index - 1] ?? 1) *
          current[index]! *
          (current[index + 1] ?? 1);
        current.splice(index, 1);
      }
      return total;
    },
    (r) => ({ values: Array.from({ length: r.int(0, 8) }, () => r.int(0, 8)) }),
    { values: Array.from({ length: 12 }, (_, i) => 20 - i) },
  ),
  k(
    "number-of-ways-to-rearrange-sticks-with-k-sticks-visible",
    z
      .object({ n: integer(0, 40), k: integer(0, 40) })
      .strict()
      .refine((v) => v.k <= v.n),
    ({ n, k }) => {
      let previous = Array<bigint>(k + 1).fill(0n);
      previous[0] = 1n;
      for (let size = 1; size <= n; size++) {
        const next = Array<bigint>(k + 1).fill(0n);
        for (let visible = 1; visible <= Math.min(size, k); visible++)
          next[visible] =
            (previous[visible - 1]! + BigInt(size - 1) * previous[visible]!) %
            MOD;
        previous = next;
      }
      return Number(previous[k]!);
    },
    ({ n, k }) => visibleInterpolation(n, k),
    ({ n, k }) => Number(binomial(n, k) % MOD),
    (r) => {
      const n = r.int(0, 10);
      return { n, k: r.int(0, n) };
    },
    { n: 40, k: 20 },
  ),
  k(
    "regular-expression-matching",
    regexSchema,
    ({ text, pattern }) => {
      const dp = Array.from({ length: text.length + 1 }, () =>
        Array<boolean>(pattern.length + 1).fill(false),
      );
      dp[0]![0] = true;
      for (let j = 2; j <= pattern.length; j++)
        if (pattern[j - 1] === "*") dp[0]![j] = dp[0]![j - 2]!;
      for (let i = 1; i <= text.length; i++)
        for (let j = 1; j <= pattern.length; j++) {
          const token = pattern[j - 1]!;
          if (token === "*")
            dp[i]![j] =
              dp[i]![j - 2]! ||
              ((pattern[j - 2] === "." || pattern[j - 2] === text[i - 1]) &&
                dp[i - 1]![j]!);
          else
            dp[i]![j] =
              (token === "." || token === text[i - 1]) && dp[i - 1]![j - 1]!;
        }
      return dp[text.length]![pattern.length]!;
    },
    ({ text, pattern }) => regexNfa(text, pattern),
    ({ text, pattern }) => regexNfa(text, pattern, true),
    (r) => ({
      text: randomWord(r, 12),
      pattern: Array.from({ length: r.int(0, 8) }, () => {
        const atom = r.int(0, 3) ? r.word(1) : ".";
        return atom + (r.int(0, 2) === 0 ? "*" : "");
      }).join(""),
    }),
    { text: "a".repeat(60), pattern: "a*".repeat(29) + "b" },
  ),
  k(
    "stone-game-ii",
    z.object({ piles: z.array(positive).max(60) }).strict(),
    ({ piles }) => {
      const suffix = Array<number>(piles.length + 1).fill(0);
      for (let i = piles.length - 1; i >= 0; i--)
        suffix[i] = suffix[i + 1]! + piles[i]!;
      const memo = new Map<string, number>();
      function gain(index: number, m: number): number {
        if (index >= piles.length) return 0;
        if (piles.length - index <= 2 * m) return suffix[index]!;
        const key = index + "," + m,
          cached = memo.get(key);
        if (cached !== undefined) return cached;
        let best = 0;
        for (let x = 1; x <= 2 * m; x++)
          best = Math.max(
            best,
            suffix[index]! - gain(index + x, Math.max(m, x)),
          );
        memo.set(key, best);
        return best;
      }
      return gain(0, 1);
    },
    ({ piles }) => {
      const memo = new Map<string, number>();
      function firstTotal(
        index: number,
        m: number,
        firstTurn: boolean,
      ): number {
        if (index >= piles.length) return 0;
        const key = index + "," + m + "," + Number(firstTurn);
        const cached = memo.get(key);
        if (cached !== undefined) return cached;
        let taken = 0,
          result = firstTurn ? -Infinity : Infinity;
        for (let x = 1; x <= 2 * m && index + x <= piles.length; x++) {
          taken += piles[index + x - 1]!;
          const continuation = firstTotal(
            index + x,
            Math.max(m, x),
            !firstTurn,
          );
          result = firstTurn
            ? Math.max(result, taken + continuation)
            : Math.min(result, continuation);
        }
        memo.set(key, result);
        return result;
      }
      return firstTotal(0, 1, true);
    },
    ({ piles }) => {
      let index = 0,
        m = 1,
        turn = 0,
        first = 0;
      while (index < piles.length) {
        const count = Math.min(2 * m, piles.length - index),
          taken = piles.slice(index, index + count).reduce((a, b) => a + b, 0);
        if (turn++ % 2 === 0) first += taken;
        index += count;
        m = Math.max(m, count);
      }
      return first;
    },
    (r) => ({
      piles: Array.from({ length: r.int(0, 14) }, () => r.int(1, 20)),
    }),
    { piles: Array.from({ length: 60 }, (_, i) => (i % 3 ? 10000 : 1)) },
  ),
  k(
    "flip-string-to-monotone-increasing",
    z
      .object({
        bits: z
          .string()
          .max(1000)
          .regex(/^[01]*$/),
      })
      .strict(),
    ({ bits }) => {
      let ones = 0,
        flips = 0;
      for (const bit of bits)
        if (bit === "1") ones++;
        else flips = Math.min(flips + 1, ones);
      return flips;
    },
    ({ bits }) => {
      const prefix = [0];
      for (const c of bits) prefix.push(prefix.at(-1)! + (c === "1" ? 1 : 0));
      const totalZeros = bits.length - prefix.at(-1)!;
      let best = Infinity;
      for (let cut = 0; cut <= bits.length; cut++)
        best = Math.min(best, prefix[cut]! + totalZeros - (cut - prefix[cut]!));
      return best;
    },
    ({ bits }) =>
      Math.min(
        [...bits].filter((c) => c === "0").length,
        [...bits].filter((c) => c === "1").length,
      ),
    (r) => ({
      bits: Array.from({ length: r.int(0, 30) }, () =>
        String(r.int(0, 1)),
      ).join(""),
    }),
    { bits: "01".repeat(500) },
  ),
  k(
    "maximum-value-of-k-coins-from-piles",
    pileCoinSchema,
    ({ piles, k }) => {
      let dp = Array<number>(k + 1).fill(-Infinity);
      dp[0] = 0;
      for (const pile of piles) {
        const prefix = [0];
        for (const value of pile) prefix.push(prefix.at(-1)! + value);
        const next = Array<number>(k + 1).fill(-Infinity);
        for (let used = 0; used <= k; used++)
          if (dp[used] !== -Infinity)
            for (let take = 0; take < prefix.length && used + take <= k; take++)
              next[used + take] = Math.max(
                next[used + take]!,
                dp[used]! + prefix[take]!,
              );
        dp = next;
      }
      return dp[k]!;
    },
    ({ piles, k }) => {
      const split = Math.floor(piles.length / 2),
        left = prefixChoices(piles.slice(0, split)),
        right = prefixChoices(piles.slice(split)),
        rightBest = new Map<number, number>();
      for (const state of right)
        rightBest.set(
          state.count,
          Math.max(rightBest.get(state.count) ?? -Infinity, state.value),
        );
      let best = -Infinity;
      for (const state of left) {
        const other = rightBest.get(k - state.count);
        if (other !== undefined) best = Math.max(best, state.value + other);
      }
      return best;
    },
    ({ piles, k }) =>
      piles
        .flat()
        .sort((a, b) => b - a)
        .slice(0, k)
        .reduce((a, b) => a + b, 0),
    (r) => {
      const piles = Array.from({ length: r.int(0, 5) }, () =>
          Array.from({ length: r.int(0, 5) }, () => r.int(1, 20)),
        ),
        total = piles.reduce((n, p) => n + p.length, 0);
      return { piles, k: r.int(0, total) };
    },
    {
      piles: Array.from({ length: 8 }, (_, i) =>
        Array.from({ length: 5 }, (_, j) => (j === 4 ? 10000 : i + j + 1)),
      ),
      k: 20,
    },
  ),
  k(
    "number-of-music-playlists",
    playlistSchema,
    ({ songs, length, cooldown }) => {
      let previous = Array<bigint>(songs + 1).fill(0n);
      previous[0] = 1n;
      for (let step = 0; step < length; step++) {
        const next = Array<bigint>(songs + 1).fill(0n);
        for (let used = 0; used <= songs; used++) {
          if (used < songs)
            next[used + 1] =
              (next[used + 1]! + previous[used]! * BigInt(songs - used)) % MOD;
          if (used > cooldown)
            next[used] =
              (next[used]! + previous[used]! * BigInt(used - cooldown)) % MOD;
        }
        previous = next;
      }
      return Number(previous[songs]!);
    },
    ({ songs, length, cooldown }) => {
      let count = 0n;
      for (let missing = 0; missing <= songs; missing++) {
        const term =
          binomial(songs, missing) *
          alphabetPlaylists(songs - missing, length, cooldown);
        count += missing % 2 ? -term : term;
      }
      return Number(((count % MOD) + MOD) % MOD);
    },
    ({ songs, length, cooldown }) =>
      Number(alphabetPlaylists(songs, length, cooldown)),
    (r) => {
      const songs = r.int(0, 8);
      return { songs, length: r.int(0, 12), cooldown: r.int(0, songs) };
    },
    { songs: 30, length: 50, cooldown: 10 },
  ),
  k(
    "number-of-ways-to-form-a-target-string-given-a-dictionary",
    dictionarySchema,
    ({ words, target }) => {
      const width = words[0]?.length ?? 0,
        counts = Array.from({ length: width }, () => Array<number>(26).fill(0));
      for (const word of words)
        for (let c = 0; c < width; c++)
          counts[c]![word.charCodeAt(c) - 97] =
            counts[c]![word.charCodeAt(c) - 97]! + 1;
      const dp = Array<bigint>(target.length + 1).fill(0n);
      dp[0] = 1n;
      for (let column = 0; column < width; column++)
        for (let t = target.length; t >= 1; t--)
          dp[t] =
            (dp[t]! +
              dp[t - 1]! *
                BigInt(counts[column]![target.charCodeAt(t - 1) - 97]!)) %
            MOD;
      return Number(dp[target.length]!);
    },
    ({ words, target }) => {
      const width = words[0]?.length ?? 0,
        memo = new Map<string, bigint>();
      function choose(t: number, start: number): bigint {
        if (t === target.length) return 1n;
        if (width - start < target.length - t) return 0n;
        const key = t + "," + start,
          cached = memo.get(key);
        if (cached !== undefined) return cached;
        let total = 0n;
        for (let column = start; column < width; column++) {
          const multiplicity = words.filter(
            (word) => word[column] === target[t],
          ).length;
          if (multiplicity)
            total =
              (total + BigInt(multiplicity) * choose(t + 1, column + 1)) % MOD;
        }
        memo.set(key, total);
        return total;
      }
      return Number(choose(0, 0));
    },
    ({ words, target }) => {
      let count = 1n;
      for (const c of target)
        count =
          (count *
            BigInt(
              words.reduce(
                (sum, word) =>
                  sum + [...word].filter((letter) => letter === c).length,
                0,
              ),
            )) %
          MOD;
      return Number(count);
    },
    (r) => {
      const width = r.int(0, 8);
      return {
        words: Array.from({ length: r.int(0, 8) }, () => r.word(width)),
        target: randomWord(r, 8),
      };
    },
    { words: Array(50).fill("a".repeat(30)), target: "a".repeat(15) },
  ),
  k(
    "profitable-schemes",
    schemeSchema,
    ({ workers, minProfit, groups, profits }) => {
      let dp = Array.from({ length: workers + 1 }, () =>
        Array<bigint>(minProfit + 1).fill(0n),
      );
      dp[0]![0] = 1n;
      for (let i = 0; i < groups.length; i++) {
        const next = dp.map((row) => [...row]);
        for (let used = 0; used + groups[i]! <= workers; used++)
          for (let p = 0; p <= minProfit; p++) {
            const capped = Math.min(minProfit, p + profits[i]!);
            next[used + groups[i]!]![capped] =
              (next[used + groups[i]!]![capped]! + dp[used]![p]!) % MOD;
          }
        dp = next;
      }
      return Number(dp.reduce((sum, row) => (sum + row[minProfit]!) % MOD, 0n));
    },
    ({ workers, minProfit, groups, profits }) => {
      const split = Math.floor(groups.length / 2),
        left = jobChoices(groups.slice(0, split), profits.slice(0, split)),
        right = jobChoices(groups.slice(split), profits.slice(split)),
        table = Array.from({ length: workers + 1 }, () =>
          Array<bigint>(minProfit + 1).fill(0n),
        );
      for (const state of right)
        if (state.workers <= workers) {
          const p = Math.min(minProfit, state.profit);
          table[state.workers]![p] = table[state.workers]![p]! + 1n;
        }
      for (let w = 0; w <= workers; w++)
        for (let p = minProfit; p >= 0; p--) {
          if (w) table[w]![p] = table[w]![p]! + table[w - 1]![p]!;
          if (p < minProfit) table[w]![p] = table[w]![p]! + table[w]![p + 1]!;
          if (w && p < minProfit)
            table[w]![p] = table[w]![p]! - table[w - 1]![p + 1]!;
        }
      let count = 0n;
      for (const state of left)
        if (state.workers <= workers)
          count +=
            table[workers - state.workers]![
              Math.max(0, minProfit - state.profit)
            ]!;
      return Number(count % MOD);
    },
    ({ workers, minProfit, groups, profits }) => {
      let dp = new Map<string, bigint>([["0,0", 1n]]);
      for (let i = 0; i < groups.length; i++) {
        const next = new Map(dp);
        for (const [key, count] of dp) {
          const [used, p] = key.split(",").map(Number),
            w = used! + groups[i]!,
            profit = p! + profits[i]!;
          if (w <= workers) {
            const destination = w + "," + profit;
            next.set(destination, (next.get(destination) ?? 0n) + count);
          }
        }
        dp = next;
      }
      let total = 0n;
      for (const [key, count] of dp)
        if (Number(key.split(",")[1]) === minProfit) total += count;
      return Number(total % MOD);
    },
    (r) => {
      const n = r.int(0, 12);
      return {
        workers: r.int(0, 15),
        minProfit: r.int(0, 12),
        groups: Array.from({ length: n }, () => r.int(1, 8)),
        profits: Array.from({ length: n }, () => r.int(0, 8)),
      };
    },
    {
      workers: 40,
      minProfit: 0,
      groups: Array(30).fill(1),
      profits: Array(30).fill(1),
    },
  ),
  k(
    "minimum-cost-to-cut-a-stick",
    cutSchema,
    ({ length, cuts }) => {
      const points = [0, ...cuts, length].sort((a, b) => a - b),
        n = points.length,
        dp = Array.from({ length: n }, () => Array<number>(n).fill(0));
      for (let width = 2; width < n; width++)
        for (let left = 0; left + width < n; left++) {
          const right = left + width;
          let best = Infinity;
          for (let first = left + 1; first < right; first++)
            best = Math.min(best, dp[left]![first]! + dp[first]![right]!);
          dp[left]![right] = points[right]! - points[left]! + best;
        }
      return dp[0]![n - 1]!;
    },
    ({ length, cuts }) => {
      const memo = new Map<number, number>(),
        all = (1 << cuts.length) - 1;
      function order(done: number): number {
        if (done === all) return 0;
        const cached = memo.get(done);
        if (cached !== undefined) return cached;
        let best = Infinity;
        for (let i = 0; i < cuts.length; i++)
          if (!(done & (1 << i))) {
            let left = 0,
              right = length;
            for (let j = 0; j < cuts.length; j++)
              if (done & (1 << j)) {
                if (cuts[j]! < cuts[i]!) left = Math.max(left, cuts[j]!);
                else right = Math.min(right, cuts[j]!);
              }
            best = Math.min(best, right - left + order(done | (1 << i)));
          }
        memo.set(done, best);
        return best;
      }
      return order(0);
    },
    ({ length, cuts }) => length * cuts.length,
    (r) => {
      const length = r.int(1, 30),
        cuts = [
          ...new Set(
            Array.from({ length: r.int(0, 8) }, () =>
              r.int(1, Math.max(1, length - 1)),
            ),
          ),
        ].filter((cut) => cut < length);
      return { length, cuts };
    },
    {
      length: 1000000,
      cuts: Array.from({ length: 12 }, (_, i) =>
        Math.floor(((i + 1) * 1000000) / 13),
      ),
    },
  ),
];
