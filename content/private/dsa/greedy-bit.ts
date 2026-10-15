import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";

const signed = z.number().int().min(-2147483648).max(2147483647);
const unsigned = z.number().int().min(0).max(4294967295);
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const natural = z.number().int().min(0).max(1_000_000);
const nums = z.array(integer).max(1000);
const nonempty = nums.min(1);
const arraySchema = z.object({ values: nonempty }).strict();
const anyArray = z.object({ values: nums }).strict();
const jumpSchema = z
  .object({
    jumps: z.array(z.number().int().min(0).max(1000)).min(1).max(1000),
  })
  .strict();
const randomValues = (r: AuthorRandom, min = 0, max = 20) =>
  Array.from({ length: r.int(min, max) }, () => r.int(-12, 12));
function shuffled<T>(r: AuthorRandom, values: T[]): T[] {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
const decimal = (r: AuthorRandom, max = 24) => {
  const len = r.int(1, max);
  return (
    String(r.int(len === 1 ? 0 : 1, 9)) +
    Array.from({ length: len - 1 }, () => r.int(0, 9)).join("")
  );
};
const binary = (r: AuthorRandom, max = 32) => {
  const len = r.int(1, max);
  return (
    String(len === 1 ? r.int(0, 1) : 1) +
    Array.from({ length: len - 1 }, () => r.int(0, 1)).join("")
  );
};
function kadane(a: number[]): number {
  let end = a[0]!,
    best = end;
  for (let i = 1; i < a.length; i++) {
    const v = a[i]!;
    end = Math.max(v, end + v);
    best = Math.max(best, end);
  }
  return best;
}
function bruteSubarray(a: number[], circular = false): number {
  let best = -Infinity;
  for (let start = 0; start < a.length; start++) {
    let sum = 0;
    for (let len = 1; len <= (circular ? a.length : a.length - start); len++) {
      sum += a[(start + len - 1) % a.length]!;
      best = Math.max(best, sum);
    }
  }
  return best;
}
function circular(a: number[]): number {
  let maxEnd = a[0]!,
    minEnd = a[0]!,
    max = maxEnd,
    min = minEnd,
    total = maxEnd;
  for (let i = 1; i < a.length; i++) {
    const v = a[i]!;
    maxEnd = Math.max(v, maxEnd + v);
    minEnd = Math.min(v, minEnd + v);
    max = Math.max(max, maxEnd);
    min = Math.min(min, minEnd);
    total += v;
  }
  return min === total ? max : Math.max(max, total - min);
}
function turbulent(a: number[]): number {
  if (!a.length) return 0;
  let up = 1,
    down = 1,
    best = 1;
  for (let i = 1; i < a.length; i++) {
    if (a[i]! > a[i - 1]!) {
      up = down + 1;
      down = 1;
    } else if (a[i]! < a[i - 1]!) {
      down = up + 1;
      up = 1;
    } else up = down = 1;
    best = Math.max(best, up, down);
  }
  return best;
}
function turbulenceOracle(a: number[]): number {
  let best = 0;
  for (let start = 0; start < a.length; start++) {
    best = Math.max(best, 1);
    let previous = 0;
    for (let end = start + 1; end < a.length; end++) {
      const sign = Math.sign(a[end]! - a[end - 1]!);
      if (sign === 0 || sign === previous) break;
      previous = sign;
      best = Math.max(best, end - start + 1);
    }
  }
  return best;
}
function canJump(a: number[]): boolean {
  let reach = 0;
  for (let i = 0; i < a.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + a[i]!);
    if (reach >= a.length - 1) return true;
  }
  return false;
}
function jumpDistances(a: number[]): number[] {
  const dist = Array<number>(a.length).fill(-1),
    queue = [0];
  dist[0] = 0;
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i]!;
    for (let v = u + 1; v < a.length && v <= u + a[u]!; v++)
      if (dist[v] === -1) {
        dist[v] = dist[u]! + 1;
        queue.push(v);
      }
  }
  return dist;
}
function minJumps(a: number[]): number {
  if (a.length === 1) return 0;
  let far = 0,
    end = 0,
    steps = 0;
  for (let i = 0; i < a.length - 1; i++) {
    if (i > far) return -1;
    far = Math.max(far, i + a[i]!);
    if (i === end) {
      if (far === end) return -1;
      steps++;
      end = far;
      if (end >= a.length - 1) return steps;
    }
  }
  return -1;
}
const sevenSchema = z
  .object({
    s: z
      .string()
      .min(1)
      .max(1000)
      .regex(/^[01]+$/),
    minJump: z.number().int().min(1).max(1000),
    maxJump: z.number().int().min(1).max(1000),
  })
  .strict()
  .refine((d) => d.s[0] === "0" && d.minJump <= d.maxJump);
function jumpSeven(d: z.infer<typeof sevenSchema>): boolean {
  const reachable = Array<boolean>(d.s.length).fill(false);
  reachable[0] = true;
  let active = 0;
  for (let i = 1; i < d.s.length; i++) {
    if (i - d.minJump >= 0) active += reachable[i - d.minJump] ? 1 : 0;
    if (i - d.maxJump - 1 >= 0) active -= reachable[i - d.maxJump - 1] ? 1 : 0;
    reachable[i] = d.s[i] === "0" && active > 0;
  }
  return reachable.at(-1)!;
}
function sevenOracle(d: z.infer<typeof sevenSchema>): boolean {
  const seen = new Set([0]),
    queue = [0];
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i]!;
    for (let v = u + d.minJump; v < d.s.length && v <= u + d.maxJump; v++)
      if (d.s[v] === "0" && !seen.has(v)) {
        seen.add(v);
        queue.push(v);
      }
  }
  return seen.has(d.s.length - 1);
}
const gasSchema = z
  .object({
    gas: z.array(natural).min(1).max(1000),
    cost: z.array(natural).min(1).max(1000),
  })
  .strict()
  .refine((d) => d.gas.length === d.cost.length);
function gasStart(d: z.infer<typeof gasSchema>): number {
  let total = 0,
    tank = 0,
    start = 0;
  for (let i = 0; i < d.gas.length; i++) {
    const change = d.gas[i]! - d.cost[i]!;
    total += change;
    tank += change;
    if (tank < 0) {
      start = i + 1;
      tank = 0;
    }
  }
  return total < 0 ? -1 : start % d.gas.length;
}
function gasOracle(d: z.infer<typeof gasSchema>): number {
  for (let start = 0; start < d.gas.length; start++) {
    let tank = 0,
      ok = true;
    for (let step = 0; step < d.gas.length; step++) {
      const i = (start + step) % d.gas.length;
      tank += d.gas[i]! - d.cost[i]!;
      if (tank < 0) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }
  return -1;
}
const straightsSchema = z
  .object({ hand: nums, groupSize: z.number().int().min(1).max(1000) })
  .strict();
function straights(a: number[], g: number): boolean {
  if (a.length % g) return false;
  const count = new Map<number, number>();
  for (const v of a) count.set(v, (count.get(v) ?? 0) + 1);
  for (const v of [...count.keys()].sort((a, b) => a - b))
    while (count.get(v)! > 0)
      for (let x = v; x < v + g; x++) {
        if (!count.get(x)) return false;
        count.set(x, count.get(x)! - 1);
      }
  return true;
}
function straightsOracle(a: number[], g: number): boolean {
  const count = new Map<number, number>();
  for (const x of a) count.set(x, (count.get(x) ?? 0) + 1);
  const ends = new Map<number, number>();
  let active = 0,
    previous: number | undefined;
  for (const v of [...count.keys()].sort((a, b) => a - b)) {
    if (previous !== undefined && v > previous + 1 && active > 0) return false;
    const starts = count.get(v)! - active;
    if (starts < 0) return false;
    active += starts;
    ends.set(v + g - 1, (ends.get(v + g - 1) ?? 0) + starts);
    active -= ends.get(v) ?? 0;
    previous = v;
  }
  return active === 0;
}
const minimizeSchema = z
  .object({ values: z.array(natural).min(1).max(1000) })
  .strict();
function minimumMaximum(a: number[]): number {
  let sum = 0,
    best = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i]!;
    best = Math.max(best, Math.floor((sum + i) / (i + 1)));
  }
  return best;
}
function minimumMaxOracle(a: number[]): number {
  const can = (limit: number) => {
    let excess = 0;
    for (let i = a.length - 1; i >= 0; i--)
      excess = Math.max(0, a[i]! + excess - limit);
    return excess === 0;
  };
  let low = 0,
    high = Math.max(...a);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (can(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}
const senateSchema = z
  .object({
    senate: z
      .string()
      .min(1)
      .max(1000)
      .regex(/^[RD]+$/),
  })
  .strict();
function senate(s: string): string {
  const r: number[] = [],
    d: number[] = [];
  [...s].forEach((v, i) => (v === "R" ? r : d).push(i));
  let ri = 0,
    di = 0;
  while (ri < r.length && di < d.length) {
    const x = r[ri++]!,
      y = d[di++]!;
    (x < y ? r : d).push(Math.min(x, y) + s.length);
  }
  return ri < r.length ? "Radiant" : "Dire";
}
function senateOracle(s: string): string {
  const alive = Array<boolean>(s.length).fill(true);
  let rc = [...s].filter((c) => c === "R").length,
    dc = s.length - rc,
    i = 0;
  while (rc && dc) {
    if (alive[i]) {
      let j = (i + 1) % s.length;
      while (!alive[j] || s[j] === s[i]) j = (j + 1) % s.length;
      alive[j] = false;
      if (s[j] === "R") rc--;
      else dc--;
    }
    i = (i + 1) % s.length;
  }
  return rc ? "Radiant" : "Dire";
}
const cardsSchema = z
  .object({ cards: nums, k: z.number().int().min(0).max(1000) })
  .strict()
  .refine((d) => d.k <= d.cards.length);
function cards(a: number[], k: number): number {
  const width = a.length - k,
    total = a.reduce((s, v) => s + v, 0);
  if (!width) return total;
  let sum = 0;
  for (let i = 0; i < width; i++) sum += a[i]!;
  let minimum = sum;
  for (let i = width; i < a.length; i++) {
    sum += a[i]! - a[i - width]!;
    minimum = Math.min(minimum, sum);
  }
  return total - minimum;
}
function cardOracle(a: number[], k: number): number {
  let best = -Infinity;
  for (let left = 0; left <= k; left++) {
    let sum = 0;
    for (let i = 0; i < left; i++) sum += a[i]!;
    for (let i = 0; i < k - left; i++) sum += a[a.length - 1 - i]!;
    best = Math.max(best, sum);
  }
  return best;
}
const triplet = z.tuple([integer, integer, integer]);
const tripletSchema = z
  .object({ triplets: z.array(triplet).max(1000), target: triplet })
  .strict();
function mergeTriplets(d: z.infer<typeof tripletSchema>): boolean {
  const covered = [false, false, false];
  for (const x of d.triplets)
    if (x.every((v, i) => v <= d.target[i]!))
      x.forEach((v, i) => {
        if (v === d.target[i]) covered[i] = true;
      });
  return covered.every(Boolean);
}
function tripletOracle(d: z.infer<typeof tripletSchema>): boolean {
  let masks = new Set<number>();
  for (const x of d.triplets) {
    if (x.some((v, i) => v > d.target[i]!)) continue;
    let mask = 0;
    x.forEach((v, i) => {
      if (v === d.target[i]) mask |= 1 << i;
    });
    const next = new Set([...masks, mask]);
    for (const m of masks) next.add(m | mask);
    masks = next;
  }
  return masks.has(7);
}
const lettersSchema = z
  .object({
    s: z
      .string()
      .max(1000)
      .regex(/^[a-z]*$/),
  })
  .strict();
function partition(s: string): number[] {
  const last = new Map<string, number>();
  for (let i = 0; i < s.length; i++) last.set(s[i]!, i);
  const out: number[] = [];
  let end = 0,
    start = 0;
  for (let i = 0; i < s.length; i++) {
    end = Math.max(end, last.get(s[i]!)!);
    if (i === end) {
      out.push(end - start + 1);
      start = i + 1;
    }
  }
  return out;
}
function partitionOracle(s: string): number[] {
  const spans = new Map<string, [number, number]>();
  [...s].forEach((c, i) => {
    if (!spans.has(c)) spans.set(c, [i, i]);
    else spans.get(c)![1] = i;
  });
  const ranges = [...spans.values()].sort((a, b) => a[0] - b[0]),
    merged: [number, number][] = [];
  for (const range of ranges) {
    const prev = merged.at(-1);
    if (prev && range[0] <= prev[1]) prev[1] = Math.max(prev[1], range[1]);
    else merged.push([...range]);
  }
  return merged.map(([a, b]) => b - a + 1);
}
const parenSchema = z
  .object({
    s: z
      .string()
      .max(1000)
      .regex(/^[()*]*$/),
  })
  .strict();
function parentheses(s: string): boolean {
  let low = 0,
    high = 0;
  for (const c of s) {
    if (c === "(") {
      low++;
      high++;
    } else if (c === ")") {
      low = Math.max(0, low - 1);
      high--;
    } else {
      low = Math.max(0, low - 1);
      high++;
    }
    if (high < 0) return false;
  }
  return low === 0;
}
function parenthesesOracle(s: string): boolean {
  let states = new Set([0]);
  for (const c of s) {
    const next = new Set<number>();
    for (const balance of states) {
      if (c !== ")") next.add(balance + 1);
      if (c !== "(" && balance > 0) next.add(balance - 1);
      if (c === "*") next.add(balance);
    }
    states = next;
  }
  return states.has(0);
}
const travel = z.array(z.number().int().min(1).max(1_000_000_000)).max(1000);
const monstersSchema = z
  .object({ dist: travel, speed: travel })
  .strict()
  .refine((d) => d.dist.length === d.speed.length);
function monsters(d: z.infer<typeof monstersSchema>): number {
  const deadline = d.dist
    .map((x, i) => Number((BigInt(x) - 1n) / BigInt(d.speed[i]!)))
    .sort((a, b) => a - b);
  for (let i = 0; i < deadline.length; i++) if (deadline[i]! < i) return i;
  return deadline.length;
}
function monsterOracle(d: z.infer<typeof monstersSchema>): number {
  const order = d.dist
    .map((_, i) => i)
    .sort((a, b) => {
      const difference =
        BigInt(d.dist[a]!) * BigInt(d.speed[b]!) -
        BigInt(d.dist[b]!) * BigInt(d.speed[a]!);
      return difference < 0n ? -1 : difference > 0n ? 1 : a - b;
    });
  for (let i = 0; i < order.length; i++)
    if (BigInt(d.dist[order[i]!]!) <= BigInt(i) * BigInt(d.speed[order[i]!]!))
      return i;
  return order.length;
}
const citiesSchema = z
  .object({ costs: z.array(z.tuple([natural, natural])).max(1000) })
  .strict()
  .refine((d) => d.costs.length % 2 === 0);
function twoCities(costs: [number, number][]): number {
  const order = [...costs].sort((a, b) => a[0] - a[1] - (b[0] - b[1])),
    half = order.length / 2;
  return order.reduce((s, p, i) => s + p[i < half ? 0 : 1]!, 0);
}
function citiesOracle(costs: [number, number][]): number {
  const half = costs.length / 2;
  let best = Array<number>(half + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 0; i < costs.length; i++) {
    const next = Array<number>(half + 1).fill(Infinity);
    for (let a = 0; a <= half; a++) {
      if (i - a < half) next[a] = Math.min(next[a]!, best[a]! + costs[i]![1]);
      if (a < half)
        next[a + 1] = Math.min(next[a + 1]!, best[a]! + costs[i]![0]);
    }
    best = next;
  }
  return best[half]!;
}
const pairSchema = z
  .object({
    pairs: z
      .array(z.tuple([integer, integer]).refine(([a, b]) => a < b))
      .max(1000),
  })
  .strict();
function chain(pairs: [number, number][], touch = false): number {
  let end = -Infinity,
    length = 0;
  for (const [a, b] of [...pairs].sort((x, y) => x[1] - y[1] || x[0] - y[0]))
    if (touch ? a >= end : a > end) {
      end = b;
      length++;
    }
  return length;
}
function chainOracle(pairs: [number, number][]): number {
  const a = [...pairs].sort((x, y) => x[0] - y[0] || x[1] - y[1]),
    dp = Array<number>(a.length).fill(1);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < i; j++)
      if (a[j]![1] < a[i]![0]) dp[i] = Math.max(dp[i]!, dp[j]! + 1);
  return Math.max(0, ...dp);
}
function frequencies(s: string): number[] {
  const map = new Map<string, number>();
  for (const c of s) map.set(c, (map.get(c) ?? 0) + 1);
  return [...map.values()];
}
function uniqueFrequency(s: string): number {
  let allowed = Infinity,
    deletions = 0;
  for (const count of frequencies(s).sort((a, b) => b - a)) {
    const kept = Math.max(0, Math.min(count, allowed));
    deletions += count - kept;
    allowed = kept - 1;
  }
  return deletions;
}
function frequencyOracle(s: string): number {
  const counts = frequencies(s),
    assigned = Array<number>(counts.length).fill(0);
  let kept = 0;
  function place(slot: number, seen: Set<number>): boolean {
    for (let i = 0; i < counts.length; i++) {
      if (counts[i]! < slot || seen.has(i)) continue;
      seen.add(i);
      if (!assigned[i] || place(assigned[i]!, seen)) {
        assigned[i] = slot;
        return true;
      }
    }
    return false;
  }
  for (let slot = Math.max(0, ...counts); slot >= 1; slot--)
    if (place(slot, new Set())) kept += slot;
  return s.length - kept;
}
function candy(a: number[]): number {
  const left = Array<number>(a.length).fill(1);
  for (let i = 1; i < a.length; i++)
    if (a[i]! > a[i - 1]!) left[i] = left[i - 1]! + 1;
  let right = 1,
    sum = 0;
  for (let i = a.length - 1; i >= 0; i--) {
    if (i < a.length - 1 && a[i]! > a[i + 1]!) right++;
    else right = 1;
    sum += Math.max(left[i]!, right);
  }
  return sum;
}
function candyOracle(a: number[]): number {
  const allocation = Array<number>(a.length).fill(1),
    order = a.map((_, i) => i).sort((i, j) => a[i]! - a[j]!);
  for (const i of order) {
    if (i > 0 && a[i]! > a[i - 1]!)
      allocation[i] = Math.max(allocation[i]!, allocation[i - 1]! + 1);
    if (i + 1 < a.length && a[i]! > a[i + 1]!)
      allocation[i] = Math.max(allocation[i]!, allocation[i + 1]! + 1);
  }
  return allocation.reduce((s, x) => s + x, 0);
}
const singleSchema = z
  .object({ values: z.array(signed).min(1).max(1001) })
  .strict()
  .refine((d) => {
    const counts = new Map<number, number>();
    for (const x of d.values) counts.set(x, (counts.get(x) ?? 0) + 1);
    return (
      [...counts.values()].filter((c) => c === 1).length === 1 &&
      [...counts.values()].every((c) => c === 1 || c === 2)
    );
  });
const uintSchema = z.object({ n: unsigned }).strict();
function ones(n: number): number {
  let bits = BigInt(n),
    count = 0;
  while (bits) {
    bits &= bits - 1n;
    count++;
  }
  return count;
}
const countingSchema = z
  .object({ n: z.number().int().min(0).max(10000) })
  .strict();
function counting(n: number): number[] {
  const dp = Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) dp[i] = dp[Math.floor(i / 2)]! + (i % 2);
  return dp;
}
function reverseBits(n: number): number {
  let x = BigInt(n),
    out = 0n;
  for (let i = 0; i < 32; i++) {
    out = (out << 1n) | (x & 1n);
    x >>= 1n;
  }
  return Number(out);
}
const missingSchema = z
  .object({ values: z.array(z.number().int().min(0).max(1000)).max(1000) })
  .strict()
  .refine(
    (d) =>
      new Set(d.values).size === d.values.length &&
      d.values.every((v) => v <= d.values.length),
  );
const shuffleSchema = z
  .object({ values: nums, n: z.number().int().min(0).max(500) })
  .strict()
  .refine((d) => d.values.length === 2 * d.n);
const decimalString = z
  .string()
  .min(1)
  .max(1000)
  .regex(/^(?:0|[1-9][0-9]*)$/);
const digitsSchema = z
  .object({
    digits: z.array(z.number().int().min(0).max(9)).min(1).max(1000),
    k: decimalString,
  })
  .strict()
  .refine((d) => d.digits.length === 1 || d.digits[0] !== 0);
function addDigits(d: z.infer<typeof digitsSchema>): number[] {
  const out: number[] = [];
  let i = d.digits.length - 1,
    j = d.k.length - 1,
    carry = 0;
  while (i >= 0 || j >= 0 || carry) {
    const sum =
      (i >= 0 ? d.digits[i--]! : 0) + (j >= 0 ? Number(d.k[j--]) : 0) + carry;
    out.push(sum % 10);
    carry = Math.floor(sum / 10);
  }
  return out.reverse();
}
const sumSchema = z.object({ a: signed, b: signed }).strict();
function bitSum(a: number, b: number): number {
  let x = a >>> 0,
    y = b >>> 0;
  while (y) {
    const carry = ((x & y) << 1) >>> 0;
    x = (x ^ y) >>> 0;
    y = carry;
  }
  return x >= 2147483648 ? x - 4294967296 : x;
}
const reverseSchema = z.object({ x: signed }).strict();
function reverseInteger(x: number): number {
  const sign = x < 0 ? -1 : 1,
    limit = sign < 0 ? 2147483648 : 2147483647;
  let remain = Math.abs(x),
    out = 0;
  while (remain) {
    const digit = remain % 10;
    if (out > Math.floor((limit - digit) / 10)) return 0;
    out = out * 10 + digit;
    remain = Math.floor(remain / 10);
  }
  return sign * out;
}
function integerOracle(x: number): number {
  const value =
    BigInt(String(Math.abs(x)).split("").reverse().join("")) *
    (x < 0 ? -1n : 1n);
  return value < -2147483648n || value > 2147483647n ? 0 : Number(value);
}
const binaryString = z
  .string()
  .min(1)
  .max(1000)
  .regex(/^(?:0|1[01]*)$/);
const binarySchema = z.object({ a: binaryString, b: binaryString }).strict();
function addBinary(a: string, b: string): string {
  let i = a.length - 1,
    j = b.length - 1,
    carry = 0;
  const out: string[] = [];
  while (i >= 0 || j >= 0 || carry) {
    const sum =
      (i >= 0 ? Number(a[i--]) : 0) + (j >= 0 ? Number(b[j--]) : 0) + carry;
    out.push(String(sum % 2));
    carry = Math.floor(sum / 2);
  }
  return out.reverse().join("");
}
export const greedyBitKits = [
  k(
    "maximum-subarray",
    arraySchema,
    (d) => kadane(d.values),
    (d) => bruteSubarray(d.values),
    (d) => Math.max(0, kadane(d.values)),
    (r) => ({ values: randomValues(r, 1) }),
    { values: Array(1000).fill(1_000_000) },
  ),
  k(
    "maximum-sum-circular-subarray",
    arraySchema,
    (d) => circular(d.values),
    (d) => bruteSubarray(d.values, true),
    (d) => kadane(d.values),
    (r) => ({ values: randomValues(r, 1) }),
    { values: Array(1000).fill(1_000_000) },
  ),
  k(
    "longest-turbulent-subarray",
    anyArray,
    (d) => turbulent(d.values),
    (d) => turbulenceOracle(d.values),
    (d) => {
      if (!d.values.length) return 0;
      let up = 1,
        down = 1,
        best = 1;
      for (let i = 1; i < d.values.length; i++) {
        if (d.values[i]! >= d.values[i - 1]!) up = down + 1;
        else down = up + 1;
        best = Math.max(best, up, down);
      }
      return best;
    },
    (r) => ({ values: randomValues(r) }),
    {
      values: Array.from({ length: 1000 }, (_, i) =>
        i % 2 ? 1_000_000 : -1_000_000,
      ),
    },
  ),
  k(
    "jump-game",
    jumpSchema,
    (d) => canJump(d.jumps),
    (d) => jumpDistances(d.jumps).at(-1)! >= 0,
    (d) => d.jumps.reduce((s, x) => s + x, 0) >= d.jumps.length - 1,
    (r) => ({ jumps: Array.from({ length: r.int(1, 20) }, () => r.int(0, 7)) }),
    { jumps: Array(1000).fill(1000) },
  ),
  k(
    "jump-game-ii",
    jumpSchema,
    (d) => minJumps(d.jumps),
    (d) => jumpDistances(d.jumps).at(-1)!,
    (d) => {
      const max = Math.max(...d.jumps);
      return max
        ? Math.ceil((d.jumps.length - 1) / max)
        : d.jumps.length === 1
          ? 0
          : -1;
    },
    (r) => ({ jumps: Array.from({ length: r.int(1, 20) }, () => r.int(0, 7)) }),
    { jumps: Array(1000).fill(1) },
  ),
  k(
    "jump-game-vii",
    sevenSchema,
    jumpSeven,
    sevenOracle,
    (d) => d.s.at(-1) === "0",
    (r) => {
      const n = r.int(1, 25),
        a = r.int(1, 8),
        b = r.int(a, 10);
      return {
        s: "0" + Array.from({ length: n - 1 }, () => r.int(0, 1)).join(""),
        minJump: a,
        maxJump: b,
      };
    },
    { s: "0".repeat(1000), minJump: 1, maxJump: 1000 },
  ),
  k(
    "gas-station",
    gasSchema,
    gasStart,
    gasOracle,
    (d) =>
      d.gas.reduce((s, x) => s + x, 0) >= d.cost.reduce((s, x) => s + x, 0)
        ? 0
        : -1,
    (r) => {
      const n = r.int(1, 20);
      return {
        gas: Array.from({ length: n }, () => r.int(0, 12)),
        cost: Array.from({ length: n }, () => r.int(0, 12)),
      };
    },
    { gas: Array(1000).fill(1_000_000), cost: Array(1000).fill(1_000_000) },
  ),
  k(
    "hand-of-straights",
    straightsSchema,
    (d) => straights(d.hand, d.groupSize),
    (d) => straightsOracle(d.hand, d.groupSize),
    (d) => d.hand.length % d.groupSize === 0,
    (r) => ({
      hand: Array.from({ length: r.int(0, 20) }, () => r.int(-4, 8)),
      groupSize: r.int(1, 6),
    }),
    { hand: Array.from({ length: 1000 }, (_, i) => i), groupSize: 10 },
  ),
  k(
    "minimize-maximum-of-array",
    minimizeSchema,
    (d) => minimumMaximum(d.values),
    (d) => minimumMaxOracle(d.values),
    (d) => Math.ceil(d.values.reduce((s, v) => s + v, 0) / d.values.length),
    (r) => ({
      values: Array.from({ length: r.int(1, 20) }, () => r.int(0, 25)),
    }),
    { values: Array(1000).fill(1_000_000) },
  ),
  k(
    "dota2-senate",
    senateSchema,
    (d) => senate(d.senate),
    (d) => senateOracle(d.senate),
    (d) =>
      [...d.senate].filter((c) => c === "R").length * 2 >= d.senate.length
        ? "Radiant"
        : "Dire",
    (r) => ({
      senate: Array.from({ length: r.int(1, 25) }, () =>
        r.int(0, 1) ? "R" : "D",
      ).join(""),
    }),
    { senate: "R".repeat(500) + "D".repeat(500) },
  ),
  k(
    "maximum-points-you-can-obtain-from-cards",
    cardsSchema,
    (d) => cards(d.cards, d.k),
    (d) => cardOracle(d.cards, d.k),
    (d) =>
      [...d.cards]
        .sort((a, b) => b - a)
        .slice(0, d.k)
        .reduce((s, x) => s + x, 0),
    (r) => {
      const cards = randomValues(r);
      return { cards, k: r.int(0, cards.length) };
    },
    { cards: Array(1000).fill(1_000_000), k: 500 },
  ),
  k(
    "merge-triplets-to-form-target-triplet",
    tripletSchema,
    mergeTriplets,
    tripletOracle,
    (d) => d.target.every((v, i) => d.triplets.some((t) => t[i] === v)),
    (r) => ({
      triplets: Array.from(
        { length: r.int(0, 16) },
        () =>
          [r.int(-2, 5), r.int(-2, 5), r.int(-2, 5)] as [
            number,
            number,
            number,
          ],
      ),
      target: [r.int(-2, 5), r.int(-2, 5), r.int(-2, 5)] as [
        number,
        number,
        number,
      ],
    }),
    {
      triplets: Array.from(
        { length: 1000 },
        (_, i) =>
          [
            i % 3 === 0 ? 1_000_000 : 0,
            i % 3 === 1 ? 1_000_000 : 0,
            i % 3 === 2 ? 1_000_000 : 0,
          ] as [number, number, number],
      ),
      target: [1_000_000, 1_000_000, 1_000_000] as [number, number, number],
    },
  ),
  k(
    "partition-labels",
    lettersSchema,
    (d) => partition(d.s),
    (d) => partitionOracle(d.s),
    (d) => {
      const out: number[] = [];
      for (let i = 0; i < d.s.length;) {
        let j = i + 1;
        while (j < d.s.length && d.s[j] === d.s[i]) j++;
        out.push(j - i);
        i = j;
      }
      return out;
    },
    (r) => ({ s: r.word(r.int(0, 25)) }),
    {
      s: Array.from({ length: 1000 }, (_, i) =>
        String.fromCharCode(97 + (i % 26)),
      ).join(""),
    },
  ),
  k(
    "valid-parenthesis-string",
    parenSchema,
    (d) => parentheses(d.s),
    (d) => parenthesesOracle(d.s),
    (d) => {
      const open = [...d.s].filter((c) => c === "(").length,
        close = [...d.s].filter((c) => c === ")").length,
        star = d.s.length - open - close;
      return Math.abs(open - close) <= star;
    },
    (r) => ({
      s: Array.from(
        { length: r.int(0, 25) },
        () => ["(", ")", "*"][r.int(0, 2)]!,
      ).join(""),
    }),
    { s: "*".repeat(1000) },
  ),
  k(
    "eliminate-maximum-number-of-monsters",
    monstersSchema,
    monsters,
    monsterOracle,
    (d) => {
      const arrival = d.dist
        .map(
          (x, i) =>
            (BigInt(x) + BigInt(d.speed[i]!) - 1n) / BigInt(d.speed[i]!),
        )
        .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      for (let i = 0; i < arrival.length; i++)
        if (arrival[i]! < BigInt(i)) return i;
      return arrival.length;
    },
    (r) => {
      const n = r.int(0, 20);
      return {
        dist: Array.from({ length: n }, () => r.int(1, 40)),
        speed: Array.from({ length: n }, () => r.int(1, 9)),
      };
    },
    {
      dist: Array.from({ length: 1000 }, (_, i) => i + 1),
      speed: Array(1000).fill(1),
    },
  ),
  k(
    "two-city-scheduling",
    citiesSchema,
    (d) => twoCities(d.costs),
    (d) => citiesOracle(d.costs),
    (d) => d.costs.reduce((s, p) => s + Math.min(...p), 0),
    (r) => ({
      costs: Array.from(
        { length: 2 * r.int(0, 10) },
        () => [r.int(0, 30), r.int(0, 30)] as [number, number],
      ),
    }),
    {
      costs: Array.from(
        { length: 1000 },
        () => [1_000_000, 1_000_000] as [number, number],
      ),
    },
  ),
  k(
    "maximum-length-of-pair-chain",
    pairSchema,
    (d) => chain(d.pairs),
    (d) => chainOracle(d.pairs),
    (d) => chain(d.pairs, true),
    (r) => ({
      pairs: Array.from({ length: r.int(0, 20) }, () => {
        const a = r.int(-12, 12);
        return [a, a + r.int(1, 8)] as [number, number];
      }),
    }),
    {
      pairs: Array.from(
        { length: 1000 },
        (_, i) => [2 * i, 2 * i + 1] as [number, number],
      ),
    },
  ),
  k(
    "minimum-deletions-to-make-character-frequencies-unique",
    lettersSchema,
    (d) => uniqueFrequency(d.s),
    (d) => frequencyOracle(d.s),
    (d) => {
      const f = frequencies(d.s);
      return f.length - new Set(f).size;
    },
    (r) => ({ s: r.word(r.int(0, 40)) }),
    {
      s: Array.from({ length: 1000 }, (_, i) =>
        String.fromCharCode(97 + (i % 26)),
      ).join(""),
    },
  ),
  k(
    "candy",
    anyArray,
    (d) => candy(d.values),
    (d) => candyOracle(d.values),
    (d) => {
      let last = 1,
        sum = d.values.length ? 1 : 0;
      for (let i = 1; i < d.values.length; i++) {
        last = d.values[i]! > d.values[i - 1]! ? last + 1 : 1;
        sum += last;
      }
      return sum;
    },
    (r) => ({ values: randomValues(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => i) },
  ),
  k(
    "single-number",
    singleSchema,
    (d) => d.values.reduce((s, v) => s ^ v, 0),
    (d) => {
      const counts = new Map<number, number>();
      for (const x of d.values) counts.set(x, (counts.get(x) ?? 0) + 1);
      return [...counts].find(([, c]) => c === 1)![0];
    },
    (d) => d.values.reduce((s, v) => s | v, 0),
    (r) => {
      const pairs = Array.from({ length: r.int(0, 12) }, (_, i) => i * 3 + 1);
      return { values: shuffled(r, [...pairs, ...pairs, -100]) };
    },
    {
      values: [
        ...Array.from({ length: 500 }, (_, i) => i - 250),
        ...Array.from({ length: 500 }, (_, i) => i - 250),
        2147483647,
      ],
    },
  ),
  k(
    "number-of-1-bits",
    uintSchema,
    (d) => ones(d.n),
    (d) => d.n.toString(2).replaceAll("0", "").length,
    (d) => {
      let n = d.n | 0,
        count = 0;
      while (n > 0) {
        count += n & 1;
        n >>= 1;
      }
      return count;
    },
    (r) => ({ n: r.int(0, 4294967295) }),
    { n: 4294967295 },
  ),
  k(
    "counting-bits",
    countingSchema,
    (d) => counting(d.n),
    (d) =>
      Array.from(
        { length: d.n + 1 },
        (_, i) => i.toString(2).replaceAll("0", "").length,
      ),
    (d) => counting(d.n).slice(0, -1),
    (r) => ({ n: r.int(0, 64) }),
    { n: 10000 },
  ),
  k(
    "reverse-bits",
    uintSchema,
    (d) => reverseBits(d.n),
    (d) =>
      parseInt(
        d.n.toString(2).padStart(32, "0").split("").reverse().join(""),
        2,
      ),
    (d) => parseInt(d.n.toString(2).split("").reverse().join(""), 2),
    (r) => ({ n: r.int(0, 4294967295) }),
    { n: 4294967295 },
  ),
  k(
    "missing-number",
    missingSchema,
    (d) => {
      let missing = d.values.length;
      for (let i = 0; i < d.values.length; i++) missing ^= i ^ d.values[i]!;
      return missing;
    },
    (d) => {
      const seen = new Set(d.values);
      for (let i = 0; i <= d.values.length; i++) if (!seen.has(i)) return i;
      throw Error("no missing value");
    },
    (d) => {
      const seen = new Set(d.values);
      for (let i = 0; i < d.values.length; i++) if (!seen.has(i)) return i;
      return 0;
    },
    (r) => {
      const n = r.int(0, 24),
        missing = r.int(0, n);
      return {
        values: shuffled(
          r,
          Array.from({ length: n + 1 }, (_, i) => i).filter(
            (i) => i !== missing,
          ),
        ),
      };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i) },
  ),
  k(
    "shuffle-the-array",
    shuffleSchema,
    (d) => {
      const out: number[] = [];
      for (let i = 0; i < d.n; i++) out.push(d.values[i]!, d.values[d.n + i]!);
      return out;
    },
    (d) =>
      Array.from(
        { length: 2 * d.n },
        (_, i) => d.values[Math.floor(i / 2) + (i % 2 ? d.n : 0)]!,
      ),
    (d) => [...d.values],
    (r) => {
      const n = r.int(0, 16);
      return { n, values: randomValues(r, 2 * n, 2 * n) };
    },
    { n: 500, values: Array.from({ length: 1000 }, (_, i) => i - 500) },
  ),
  k(
    "add-to-array-form-of-integer",
    digitsSchema,
    addDigits,
    (d) => [...String(BigInt(d.digits.join("")) + BigInt(d.k))].map(Number),
    (d) => {
      const out = [...d.digits];
      out[out.length - 1] = (out.at(-1)! + Number(d.k.at(-1)!)) % 10;
      return out;
    },
    (r) => ({ digits: [...decimal(r)].map(Number), k: decimal(r) }),
    { digits: Array(1000).fill(9), k: "1" },
  ),
  k(
    "sum-of-two-integers",
    sumSchema,
    (d) => bitSum(d.a, d.b),
    (d) => Number(BigInt.asIntN(32, BigInt(d.a) + BigInt(d.b))),
    (d) => d.a ^ d.b,
    (r) => ({
      a: r.int(-2147483648, 2147483647),
      b: r.int(-2147483648, 2147483647),
    }),
    { a: 2147483647, b: 2147483647 },
  ),
  k(
    "reverse-integer",
    reverseSchema,
    (d) => reverseInteger(d.x),
    (d) => integerOracle(d.x),
    (d) =>
      Math.sign(d.x) *
      Number(String(Math.abs(d.x)).split("").reverse().join("")),
    (r) => ({ x: r.int(-2147483648, 2147483647) }),
    { x: -2147483648 },
  ),
  k(
    "add-binary",
    binarySchema,
    (d) => addBinary(d.a, d.b),
    (d) => (BigInt("0b" + d.a) + BigInt("0b" + d.b)).toString(2),
    (d) => {
      const n = Math.max(d.a.length, d.b.length),
        a = d.a.padStart(n, "0"),
        b = d.b.padStart(n, "0");
      return [...a]
        .map((c, i) => String(Number(c) ^ Number(b[i])))
        .join("")
        .replace(/^0+(?=.)/, "");
    },
    (r) => ({ a: binary(r), b: binary(r) }),
    { a: "1".repeat(1000), b: "1" },
  ),
];
