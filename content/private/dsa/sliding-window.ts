import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000),
  values = z.array(integer).max(1000),
  positive = z.array(z.number().int().min(1).max(1_000_000)).max(1000);
const word = z
    .string()
    .max(1000)
    .regex(/^[a-z]*$/),
  ascii = z
    .string()
    .max(1000)
    .regex(/^[\x20-\x7e]*$/),
  windowSize = z.number().int().min(1).max(1000);
const numberCases = (r: AuthorRandom) =>
  Array.from({ length: r.int(0, 12) }, () => r.int(-3, 3));
const vowel = (c: string) => "aeiou".includes(c);
function minimumWindow(text: string, pattern: string, firstOnly = false) {
  if (!pattern) return "";
  let best = "";
  for (let start = 0; start < text.length; start++) {
    const needed = new Map<string, number>();
    for (const c of pattern) needed.set(c, (needed.get(c) ?? 0) + 1);
    let missing = pattern.length;
    for (let end = start; end < text.length; end++) {
      const c = text[end]!,
        count = needed.get(c) ?? 0;
      if (count > 0) missing--;
      needed.set(c, count - 1);
      if (!missing) {
        const current = text.slice(start, end + 1);
        if (firstOnly) return current;
        if (!best || current.length < best.length) best = current;
        break;
      }
    }
  }
  return best;
}
export const slidingWindowKits = [
  k(
    "best-time-to-buy-and-sell-stock",
    z
      .object({
        prices: z.array(z.number().int().min(0).max(1_000_000)).max(1000),
      })
      .strict(),
    ({ prices }) => {
      let low = Infinity,
        best = 0;
      for (const p of prices) {
        best = Math.max(best, p - low);
        low = Math.min(low, p);
      }
      return best;
    },
    ({ prices }) => {
      let best = 0;
      for (let i = 0; i < prices.length; i++)
        for (let j = i + 1; j < prices.length; j++)
          best = Math.max(best, prices[j]! - prices[i]!);
      return best;
    },
    ({ prices }) =>
      prices.length ? Math.max(...prices) - Math.min(...prices) : 0,
    (r) => ({
      prices: Array.from({ length: r.int(0, 12) }, () => r.int(0, 10)),
    }),
    { prices: Array.from({ length: 1000 }, (_, i) => 1000 - i) },
  ),
  k(
    "contains-duplicate-ii",
    z.object({ values, k: z.number().int().min(0).max(1000) }).strict(),
    ({ values, k }) => {
      const last = new Map<number, number>();
      for (let i = 0; i < values.length; i++) {
        const j = last.get(values[i]!);
        if (j !== undefined && i - j <= k) return true;
        last.set(values[i]!, i);
      }
      return false;
    },
    ({ values, k }) =>
      values.some((v, i) => values.slice(i + 1, i + k + 1).includes(v)),
    ({ values }) => new Set(values).size < values.length,
    (r) => ({ values: numberCases(r), k: r.int(0, 8) }),
    { values: Array.from({ length: 1000 }, (_, i) => i % 999), k: 998 },
  ),
  k(
    "number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold",
    z.object({ values, k: windowSize, threshold: integer }).strict(),
    ({ values, k, threshold }) => {
      let sum = 0,
        count = 0;
      for (let i = 0; i < values.length; i++) {
        sum += values[i]!;
        if (i >= k) sum -= values[i - k]!;
        if (i >= k - 1 && sum >= k * threshold) count++;
      }
      return count;
    },
    ({ values, k, threshold }) => {
      let count = 0;
      for (let i = 0; i + k <= values.length; i++)
        if (values.slice(i, i + k).reduce((s, v) => s + v, 0) >= k * threshold)
          count++;
      return count;
    },
    ({ values, k, threshold }) => {
      let count = 0;
      for (let i = 0; i + k <= values.length; i++)
        if (values.slice(i, i + k).reduce((s, v) => s + v, 0) >= threshold)
          count++;
      return count;
    },
    (r) => ({
      values: numberCases(r),
      k: r.int(1, 15),
      threshold: r.int(-3, 3),
    }),
    { values: Array(1000).fill(1_000_000), k: 1000, threshold: 1_000_000 },
  ),
  k(
    "longest-substring-without-repeating-characters",
    z.object({ text: ascii }).strict(),
    ({ text }) => {
      const last = new Map<string, number>();
      let left = 0,
        best = 0;
      for (let i = 0; i < text.length; i++) {
        left = Math.max(left, (last.get(text[i]!) ?? -1) + 1);
        last.set(text[i]!, i);
        best = Math.max(best, i - left + 1);
      }
      return best;
    },
    ({ text }) => {
      let best = 0;
      for (let start = 0; start < text.length; start++) {
        const seen = new Set<string>();
        for (let end = start; end < text.length; end++) {
          if (seen.has(text[end]!)) break;
          seen.add(text[end]!);
          best = Math.max(best, seen.size);
        }
      }
      return best;
    },
    ({ text }) => new Set(text).size,
    (r) => ({ text: r.word(r.int(0, 20)) }),
    { text: "abcd".repeat(250) },
  ),
  k(
    "longest-repeating-character-replacement",
    z
      .object({
        text: z
          .string()
          .max(1000)
          .regex(/^[A-Z]*$/),
        k: z.number().int().min(0).max(1000),
      })
      .strict(),
    ({ text, k }) => {
      const counts = new Map<string, number>();
      let left = 0,
        most = 0,
        best = 0;
      for (let right = 0; right < text.length; right++) {
        const c = text[right]!,
          count = (counts.get(c) ?? 0) + 1;
        counts.set(c, count);
        most = Math.max(most, count);
        while (right - left + 1 - most > k) {
          const departed = text[left++]!;
          counts.set(departed, counts.get(departed)! - 1);
        }
        best = Math.max(best, right - left + 1);
      }
      return best;
    },
    ({ text, k }) => {
      let best = 0;
      for (let start = 0; start < text.length; start++) {
        const counts = new Map<string, number>();
        let most = 0;
        for (let end = start; end < text.length; end++) {
          const c = text[end]!,
            count = (counts.get(c) ?? 0) + 1;
          counts.set(c, count);
          most = Math.max(most, count);
          if (end - start + 1 - most <= k)
            best = Math.max(best, end - start + 1);
        }
      }
      return best;
    },
    ({ text, k }) => Math.min(text.length, k + 1),
    (r) => ({ text: r.word(r.int(0, 20)).toUpperCase(), k: r.int(0, 8) }),
    { text: "ABCD".repeat(250), k: 1000 },
  ),
  k(
    "permutation-in-string",
    z.object({ text: word, pattern: word }).strict(),
    ({ text, pattern }) => {
      if (!pattern) return true;
      if (pattern.length > text.length) return false;
      const counts = new Int32Array(26);
      for (const c of pattern)
        counts[c.charCodeAt(0) - 97] = counts[c.charCodeAt(0) - 97]! + 1;
      for (let i = 0; i < text.length; i++) {
        const add = text.charCodeAt(i) - 97;
        counts[add] = counts[add]! - 1;
        if (i >= pattern.length) {
          const remove = text.charCodeAt(i - pattern.length) - 97;
          counts[remove] = counts[remove]! + 1;
        }
        if (i >= pattern.length - 1 && counts.every((c) => c === 0))
          return true;
      }
      return false;
    },
    ({ text, pattern }) => {
      const sorted = pattern.split("").sort().join("");
      for (let i = 0; i + pattern.length <= text.length; i++)
        if (
          text
            .slice(i, i + pattern.length)
            .split("")
            .sort()
            .join("") === sorted
        )
          return true;
      return false;
    },
    ({ text, pattern }) => text.includes(pattern),
    (r) => ({ text: r.word(r.int(0, 20)), pattern: r.word(r.int(0, 5)) }),
    { text: "a".repeat(999) + "b", pattern: "a".repeat(499) + "b" },
  ),
  k(
    "frequency-of-the-most-frequent-element",
    z
      .object({ values, k: z.number().int().min(0).max(1_000_000_000) })
      .strict(),
    ({ values, k }) => {
      const a = values.slice().sort((a, b) => a - b);
      let left = 0,
        sum = 0,
        best = 0;
      for (let right = 0; right < a.length; right++) {
        sum += a[right]!;
        while (a[right]! * (right - left + 1) - sum > k) sum -= a[left++]!;
        best = Math.max(best, right - left + 1);
      }
      return best;
    },
    ({ values, k }) => {
      let best = 0;
      for (const target of values) {
        const costs = values
          .filter((v) => v <= target)
          .map((v) => target - v)
          .sort((a, b) => a - b);
        let spent = 0,
          count = 0;
        for (const cost of costs) {
          if (spent + cost > k) break;
          spent += cost;
          count++;
        }
        best = Math.max(best, count);
      }
      return best;
    },
    ({ values }) => {
      const counts = new Map<number, number>();
      for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
      return Math.max(0, ...counts.values());
    },
    (r) => ({ values: numberCases(r), k: r.int(0, 20) }),
    { values: Array.from({ length: 1000 }, (_, i) => i), k: 1_000_000_000 },
  ),
  k(
    "fruit-into-baskets",
    z.object({ fruits: values }).strict(),
    ({ fruits }) => {
      const counts = new Map<number, number>();
      let left = 0,
        best = 0;
      for (let right = 0; right < fruits.length; right++) {
        const v = fruits[right]!;
        counts.set(v, (counts.get(v) ?? 0) + 1);
        while (counts.size > 2) {
          const departed = fruits[left++]!,
            count = counts.get(departed)! - 1;
          if (count) counts.set(departed, count);
          else counts.delete(departed);
        }
        best = Math.max(best, right - left + 1);
      }
      return best;
    },
    ({ fruits }) => {
      let best = 0;
      for (let i = 0; i < fruits.length; i++) {
        const types = new Set<number>();
        for (let j = i; j < fruits.length; j++) {
          types.add(fruits[j]!);
          if (types.size > 2) break;
          best = Math.max(best, j - i + 1);
        }
      }
      return best;
    },
    ({ fruits }) => {
      const counts = new Map<number, number>();
      for (const v of fruits) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts.values()]
        .sort((a, b) => b - a)
        .slice(0, 2)
        .reduce((s, v) => s + v, 0);
    },
    (r) => ({ fruits: numberCases(r) }),
    { fruits: Array.from({ length: 1000 }, (_, i) => i % 2) },
  ),
  k(
    "maximum-number-of-vowels-in-a-substring-of-given-length",
    z.object({ text: word, k: windowSize }).strict(),
    ({ text, k }) => {
      if (k > text.length) return 0;
      let count = 0,
        best = 0;
      for (let i = 0; i < text.length; i++) {
        if (vowel(text[i]!)) count++;
        if (i >= k && vowel(text[i - k]!)) count--;
        if (i >= k - 1) best = Math.max(best, count);
      }
      return best;
    },
    ({ text, k }) => {
      let best = 0;
      for (let i = 0; i + k <= text.length; i++)
        best = Math.max(best, [...text.slice(i, i + k)].filter(vowel).length);
      return best;
    },
    ({ text }) => [...text].filter(vowel).length,
    (r) => ({ text: r.word(r.int(0, 20)), k: r.int(1, 22) }),
    { text: "a".repeat(1000), k: 1000 },
  ),
  k(
    "minimum-number-of-flips-to-make-the-binary-string-alternating",
    z
      .object({
        bits: z
          .string()
          .max(1000)
          .regex(/^[01]*$/),
      })
      .strict(),
    ({ bits }) => {
      const n = bits.length;
      if (!n) return 0;
      let zero = 0,
        one = 0,
        best = n;
      for (let i = 0; i < 2 * n; i++) {
        const bit = Number(bits[i % n]);
        zero += bit !== i % 2 ? 1 : 0;
        one += bit === i % 2 ? 1 : 0;
        if (i >= n) {
          const old = Number(bits[(i - n) % n]);
          zero -= old !== (i - n) % 2 ? 1 : 0;
          one -= old === (i - n) % 2 ? 1 : 0;
        }
        if (i >= n - 1) best = Math.min(best, zero, one);
      }
      return best;
    },
    ({ bits }) => {
      let best = bits.length;
      for (let offset = 0; offset < Math.max(1, bits.length); offset++) {
        let mismatch = 0;
        const rotated = bits.slice(offset) + bits.slice(0, offset);
        for (let i = 0; i < rotated.length; i++)
          if (Number(rotated[i]) !== i % 2) mismatch++;
        best = Math.min(best, mismatch, bits.length - mismatch);
      }
      return best;
    },
    ({ bits }) => {
      let mismatch = 0;
      for (let i = 0; i < bits.length; i++)
        if (Number(bits[i]) !== i % 2) mismatch++;
      return Math.min(mismatch, bits.length - mismatch);
    },
    (r) => ({
      bits: Array.from({ length: r.int(0, 20) }, () =>
        String(r.int(0, 1)),
      ).join(""),
    }),
    { bits: "1".repeat(1000) },
  ),
  k(
    "minimum-size-subarray-sum",
    z
      .object({
        values: positive,
        target: z.number().int().min(1).max(1_000_000_000),
      })
      .strict(),
    ({ values, target }) => {
      let left = 0,
        sum = 0,
        best = Infinity;
      for (let right = 0; right < values.length; right++) {
        sum += values[right]!;
        while (sum >= target) {
          best = Math.min(best, right - left + 1);
          sum -= values[left++]!;
        }
      }
      return best === Infinity ? 0 : best;
    },
    ({ values, target }) => {
      let best = Infinity;
      for (let i = 0; i < values.length; i++) {
        let sum = 0;
        for (let j = i; j < values.length; j++) {
          sum += values[j]!;
          if (sum >= target) {
            best = Math.min(best, j - i + 1);
            break;
          }
        }
      }
      return best === Infinity ? 0 : best;
    },
    ({ values, target }) =>
      values.length ? Math.ceil(target / Math.max(...values)) : 0,
    (r) => ({
      values: Array.from({ length: r.int(0, 12) }, () => r.int(1, 5)),
      target: r.int(1, 40),
    }),
    { values: Array(1000).fill(1_000_000), target: 1_000_000_000 },
  ),
  k(
    "find-k-closest-elements",
    z
      .object({
        values: values.refine((a) => a.every((v, i) => !i || a[i - 1]! <= v)),
        k: z.number().int().min(0).max(1000),
        x: integer,
      })
      .strict()
      .refine((a) => a.k <= a.values.length),
    ({ values: a, k, x }) => {
      if (!k) return [];
      let low = 0,
        high = a.length - k;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (x - a[mid]! > a[mid + k]! - x) low = mid + 1;
        else high = mid;
      }
      return a.slice(low, low + k);
    },
    ({ values, k, x }) =>
      values
        .slice()
        .sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)
        .slice(0, k)
        .sort((a, b) => a - b),
    ({ values, k, x }) =>
      values
        .slice()
        .sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || b - a)
        .slice(0, k)
        .sort((a, b) => a - b),
    (r) => {
      const values = numberCases(r).sort((a, b) => a - b);
      return { values, k: r.int(0, values.length), x: r.int(-5, 5) };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i), k: 500, x: 500 },
  ),
  k(
    "minimum-operations-to-reduce-x-to-zero",
    z
      .object({
        values: positive,
        x: z.number().int().min(0).max(1_000_000_000),
      })
      .strict(),
    ({ values, x }) => {
      const wanted = values.reduce((s, v) => s + v, 0) - x;
      if (wanted < 0) return -1;
      let left = 0,
        sum = 0,
        best = wanted === 0 ? 0 : -1;
      for (let right = 0; right < values.length; right++) {
        sum += values[right]!;
        while (sum > wanted) sum -= values[left++]!;
        if (sum === wanted) best = Math.max(best, right - left + 1);
      }
      return best < 0 ? -1 : values.length - best;
    },
    ({ values, x }) => {
      const prefix = [0];
      for (const v of values) prefix.push(prefix[prefix.length - 1]! + v);
      let best = Infinity;
      for (let left = 0; left <= values.length; left++)
        for (let right = 0; left + right <= values.length; right++)
          if (
            prefix[left]! +
              prefix[values.length]! -
              prefix[values.length - right]! ===
            x
          )
            best = Math.min(best, left + right);
      return best === Infinity ? -1 : best;
    },
    ({ values, x }) => {
      let sum = 0;
      if (x === 0) return 0;
      for (let i = 0; i < values.length; i++) {
        sum += values[i]!;
        if (sum === x) return i + 1;
      }
      return -1;
    },
    (r) => ({
      values: Array.from({ length: r.int(0, 12) }, () => r.int(1, 5)),
      x: r.int(0, 40),
    }),
    { values: Array(1000).fill(1_000_000), x: 1_000_000_000 },
  ),
  k(
    "minimum-window-substring",
    z.object({ text: ascii, pattern: ascii }).strict(),
    ({ text, pattern }) => {
      if (!pattern) return "";
      const needed = new Map<string, number>();
      for (const c of pattern) needed.set(c, (needed.get(c) ?? 0) + 1);
      let missing = pattern.length,
        left = 0,
        bestStart = 0,
        bestLength = Infinity;
      for (let right = 0; right < text.length; right++) {
        const c = text[right]!,
          count = needed.get(c) ?? 0;
        if (count > 0) missing--;
        needed.set(c, count - 1);
        while (!missing) {
          if (right - left + 1 < bestLength) {
            bestLength = right - left + 1;
            bestStart = left;
          }
          const departed = text[left++]!,
            next = (needed.get(departed) ?? 0) + 1;
          needed.set(departed, next);
          if (next > 0) missing++;
        }
      }
      return bestLength === Infinity
        ? ""
        : text.slice(bestStart, bestStart + bestLength);
    },
    ({ text, pattern }) => minimumWindow(text, pattern),
    ({ text, pattern }) => minimumWindow(text, pattern, true),
    (r) => ({ text: r.word(r.int(0, 20)), pattern: r.word(r.int(0, 5)) }),
    { text: "a".repeat(999) + "b", pattern: "ab" },
  ),
  k(
    "sliding-window-maximum",
    z.object({ values, k: windowSize }).strict(),
    ({ values: a, k }) => {
      if (k > a.length) return [];
      const queue = new Int32Array(k),
        out: number[] = [];
      let head = 0,
        count = 0;
      for (let i = 0; i < a.length; i++) {
        while (count && queue[head]! <= i - k) {
          head = (head + 1) % k;
          count--;
        }
        while (count && a[queue[(head + count - 1) % k]!]! <= a[i]!) count--;
        queue[(head + count) % k] = i;
        count++;
        if (i >= k - 1) out.push(a[queue[head]!]!);
      }
      return out;
    },
    ({ values, k }) =>
      Array.from({ length: Math.max(0, values.length - k + 1) }, (_, i) =>
        Math.max(...values.slice(i, i + k)),
      ),
    ({ values, k }) =>
      Array.from({ length: Math.max(0, values.length - k + 1) }, (_, i) =>
        Math.min(...values.slice(i, i + k)),
      ),
    (r) => ({ values: numberCases(r), k: r.int(1, 15) }),
    { values: Array.from({ length: 1000 }, (_, i) => 1000 - i), k: 500 },
  ),
];
