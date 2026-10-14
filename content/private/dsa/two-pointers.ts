import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000),
  values = z.array(integer).max(1000),
  nums = z.object({ values }).strict();
const word = z
    .string()
    .max(1000)
    .regex(/^[a-z]*$/),
  ascii = z
    .string()
    .max(1000)
    .regex(/^[\x20-\x7e]*$/);
const sortedValues = values.refine((a) =>
  a.every((v, i) => i === 0 || a[i - 1]! <= v),
);
const sortedInput = z.object({ values: sortedValues }).strict();
const heights = z.array(z.number().int().min(0).max(1_000_000)).max(1000),
  heightInput = z.object({ heights }).strict();
const numbers = (r: AuthorRandom) =>
  Array.from({ length: r.int(0, 12) }, () => r.int(-4, 4));
const palindrome = (s: string) => s === s.split("").reverse().join("");
function isPalindrome(s: string, left: number, right: number) {
  while (left < right) if (s[left++] !== s[right--]) return false;
  return true;
}
const tupleOrder = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
};
function enumerateTuples(a: number[], target: number, size: number) {
  const out = new Map<string, number[]>();
  const choose = (at: number, picked: number[], sum: number) => {
    if (picked.length === size) {
      if (sum === target) {
        const tuple = picked.slice().sort((a, b) => a - b);
        out.set(JSON.stringify(tuple), tuple);
      }
      return;
    }
    for (let i = at; i <= a.length - (size - picked.length); i++)
      choose(i + 1, [...picked, a[i]!], sum + a[i]!);
  };
  choose(0, [], 0);
  return [...out.values()].sort(tupleOrder);
}
export const twoPointerKits = [
  k(
    "valid-palindrome",
    z.object({ text: ascii }).strict(),
    ({ text }) => {
      let i = 0,
        j = text.length - 1;
      while (i < j) {
        if (!/[a-z0-9]/i.test(text[i]!)) {
          i++;
          continue;
        }
        if (!/[a-z0-9]/i.test(text[j]!)) {
          j--;
          continue;
        }
        if (text[i++]!.toLowerCase() !== text[j--]!.toLowerCase()) return false;
      }
      return true;
    },
    ({ text }) => palindrome(text.replace(/[^a-z0-9]/gi, "").toLowerCase()),
    ({ text }) => palindrome(text.toLowerCase()),
    (r) => ({
      text: Array.from(
        { length: r.int(0, 20) },
        () => "aAbB12 !"[r.int(0, 7)],
      ).join(""),
    }),
    { text: "!".repeat(1000) },
  ),
  k(
    "valid-palindrome-ii",
    z.object({ text: word }).strict(),
    ({ text }) => {
      let i = 0,
        j = text.length - 1;
      while (i < j) {
        if (text[i] !== text[j])
          return isPalindrome(text, i + 1, j) || isPalindrome(text, i, j - 1);
        i++;
        j--;
      }
      return true;
    },
    ({ text }) => {
      if (palindrome(text)) return true;
      for (let i = 0; i < text.length; i++)
        if (palindrome(text.slice(0, i) + text.slice(i + 1))) return true;
      return false;
    },
    ({ text }) => palindrome(text),
    (r) => ({ text: r.word(r.int(0, 20)) }),
    { text: "a".repeat(999) + "b" },
  ),
  k(
    "minimum-difference-between-highest-and-lowest-of-k-scores",
    z
      .object({ scores: values.min(1), k: z.number().int().min(1).max(1000) })
      .strict()
      .refine((a) => a.k <= a.scores.length),
    ({ scores, k }) => {
      const a = scores.slice().sort((a, b) => a - b);
      let best = Infinity;
      for (let i = 0; i + k <= a.length; i++)
        best = Math.min(best, a[i + k - 1]! - a[i]!);
      return best;
    },
    ({ scores, k }) => {
      let best = Infinity;
      for (const low of scores) {
        const eligible = scores.filter((v) => v >= low).sort((a, b) => a - b);
        if (eligible.length >= k) best = Math.min(best, eligible[k - 1]! - low);
      }
      return best;
    },
    ({ scores }) => Math.max(...scores) - Math.min(...scores),
    (r) => {
      const scores = Array.from({ length: r.int(1, 12) }, () => r.int(-4, 4));
      return { scores, k: r.int(1, scores.length) };
    },
    { scores: Array.from({ length: 1000 }, (_, i) => i), k: 500 },
  ),
  k(
    "merge-strings-alternately",
    z.object({ a: word, b: word }).strict(),
    ({ a, b }) => {
      const out: string[] = [];
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if (i < a.length) out.push(a[i]!);
        if (i < b.length) out.push(b[i]!);
      }
      return out.join("");
    },
    ({ a, b }) => {
      const x = a.split(""),
        y = b.split("");
      let out = "";
      while (x.length || y.length) out += (x.shift() ?? "") + (y.shift() ?? "");
      return out;
    },
    ({ a, b }) => a + b,
    (r) => ({ a: r.word(r.int(0, 12)), b: r.word(r.int(0, 12)) }),
    { a: "a".repeat(1000), b: "b".repeat(1000) },
  ),
  k(
    "reverse-string",
    z.object({ text: ascii }).strict(),
    ({ text }) => {
      const a = text.split("");
      for (let i = 0, j = a.length - 1; i < j; i++, j--)
        [a[i], a[j]] = [a[j]!, a[i]!];
      return a.join("");
    },
    ({ text }) => {
      let out = "";
      for (const c of text) out = c + out;
      return out;
    },
    ({ text }) => text,
    (r) => ({ text: r.word(r.int(0, 20)) }),
    { text: "ab".repeat(500) },
  ),
  k(
    "merge-sorted-array",
    z.object({ a: sortedValues, b: sortedValues }).strict(),
    ({ a, b }) => {
      const out: number[] = [];
      let i = 0,
        j = 0;
      while (i < a.length || j < b.length)
        if (j === b.length || (i < a.length && a[i]! <= b[j]!))
          out.push(a[i++]!);
        else out.push(b[j++]!);
      return out;
    },
    ({ a, b }) => [...a, ...b].sort((a, b) => a - b),
    ({ a, b }) => [...new Set([...a, ...b])].sort((a, b) => a - b),
    (r) => ({
      a: numbers(r).sort((a, b) => a - b),
      b: numbers(r).sort((a, b) => a - b),
    }),
    {
      a: Array.from({ length: 1000 }, (_, i) => 2 * i),
      b: Array.from({ length: 1000 }, (_, i) => 2 * i + 1),
    },
  ),
  k(
    "move-zeroes",
    nums,
    ({ values }) => {
      const out = Array<number>(values.length).fill(0);
      let write = 0;
      for (const n of values) if (n !== 0) out[write++] = n;
      return out;
    },
    ({ values }) =>
      values.filter((v) => v !== 0).concat(values.filter((v) => v === 0)),
    ({ values }) => values.slice().sort((a, b) => a - b),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => (i % 2 ? i : 0)) },
  ),
  k(
    "remove-duplicates-from-sorted-array",
    sortedInput,
    ({ values }) => {
      const out: number[] = [];
      for (const v of values)
        if (!out.length || out[out.length - 1] !== v) out.push(v);
      return out;
    },
    ({ values }) => [...new Set(values)],
    ({ values }) => values.slice(),
    (r) => ({ values: numbers(r).sort((a, b) => a - b) }),
    { values: Array.from({ length: 1000 }, (_, i) => Math.floor(i / 3)) },
  ),
  k(
    "remove-duplicates-from-sorted-array-ii",
    sortedInput,
    ({ values }) => {
      const out: number[] = [];
      for (const v of values)
        if (out.length < 2 || out[out.length - 2] !== v) out.push(v);
      return out;
    },
    ({ values }) => {
      const counts = new Map<number, number>();
      return values.filter((v) => {
        const count = counts.get(v) ?? 0;
        counts.set(v, count + 1);
        return count < 2;
      });
    },
    ({ values }) => [...new Set(values)],
    (r) => ({ values: numbers(r).sort((a, b) => a - b) }),
    { values: Array.from({ length: 1000 }, (_, i) => Math.floor(i / 4)) },
  ),
  k(
    "two-sum-ii-input-array-is-sorted",
    z
      .object({
        values: sortedValues,
        target: z.number().int().min(-2_000_000).max(2_000_000),
      })
      .strict(),
    ({ values: a, target }) => {
      let i = 0,
        j = a.length - 1;
      while (i < j) {
        const sum = a[i]! + a[j]!;
        if (sum === target) {
          while (j - 1 > i && a[j - 1] === a[j]) j--;
          return [i, j];
        }
        if (sum < target) i++;
        else j--;
      }
      return null;
    },
    ({ values: a, target }) => {
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          if (a[i]! + a[j]! === target) return [i, j];
      return null;
    },
    ({ values: a, target }) => {
      let i = 0,
        j = a.length - 1;
      while (i < j) {
        const sum = a[i]! + a[j]!;
        if (sum === target) return [i, j];
        if (sum < target) i++;
        else j--;
      }
      return null;
    },
    (r) => ({ values: numbers(r).sort((a, b) => a - b), target: r.int(-8, 8) }),
    { values: Array(1000).fill(1), target: 2 },
  ),
  k(
    "3sum",
    z.object({ values: values.max(100) }).strict(),
    ({ values }) => {
      const a = values.slice().sort((a, b) => a - b),
        out: number[][] = [];
      for (let i = 0; i < a.length - 2; i++) {
        if (i && a[i] === a[i - 1]) continue;
        let left = i + 1,
          right = a.length - 1;
        while (left < right) {
          const sum = a[i]! + a[left]! + a[right]!;
          if (sum === 0) {
            out.push([a[i]!, a[left]!, a[right]!]);
            const lo = a[left],
              hi = a[right];
            while (left < right && a[left] === lo) left++;
            while (left < right && a[right] === hi) right--;
          } else if (sum < 0) left++;
          else right--;
        }
      }
      return out;
    },
    ({ values }) => enumerateTuples(values, 0, 3),
    ({ values }) => enumerateTuples([...new Set(values)], 0, 3),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 100 }, (_, i) => i - 50) },
  ),
  k(
    "4sum",
    z
      .object({
        values: values.max(40),
        target: z.number().int().min(-4_000_000).max(4_000_000),
      })
      .strict(),
    ({ values, target }) => {
      const a = values.slice().sort((a, b) => a - b),
        out: number[][] = [];
      for (let i = 0; i < a.length - 3; i++) {
        if (i && a[i] === a[i - 1]) continue;
        for (let j = i + 1; j < a.length - 2; j++) {
          if (j > i + 1 && a[j] === a[j - 1]) continue;
          let left = j + 1,
            right = a.length - 1;
          while (left < right) {
            const sum = a[i]! + a[j]! + a[left]! + a[right]!;
            if (sum === target) {
              out.push([a[i]!, a[j]!, a[left]!, a[right]!]);
              const lo = a[left],
                hi = a[right];
              while (left < right && a[left] === lo) left++;
              while (left < right && a[right] === hi) right--;
            } else if (sum < target) left++;
            else right--;
          }
        }
      }
      return out;
    },
    ({ values, target }) => enumerateTuples(values, target, 4),
    ({ values, target }) => enumerateTuples([...new Set(values)], target, 4),
    (r) => ({ values: numbers(r), target: r.int(-10, 10) }),
    { values: Array.from({ length: 40 }, (_, i) => i - 20), target: 0 },
  ),
  k(
    "container-with-most-water",
    heightInput,
    ({ heights: a }) => {
      let i = 0,
        j = a.length - 1,
        best = 0;
      while (i < j) {
        best = Math.max(best, (j - i) * Math.min(a[i]!, a[j]!));
        if (a[i]! <= a[j]!) i++;
        else j--;
      }
      return best;
    },
    ({ heights: a }) => {
      let best = 0;
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          best = Math.max(best, (j - i) * Math.min(a[i]!, a[j]!));
      return best;
    },
    ({ heights: a }) =>
      a.length < 2 ? 0 : (a.length - 1) * Math.min(a[0]!, a[a.length - 1]!),
    (r) => ({
      heights: Array.from({ length: r.int(0, 12) }, () => r.int(0, 10)),
    }),
    { heights: Array(1000).fill(1_000_000) },
  ),
  k(
    "number-of-subsequences-that-satisfy-the-given-sum-condition",
    z
      .object({
        values,
        target: z.number().int().min(-2_000_000).max(2_000_000),
      })
      .strict(),
    ({ values, target }) => {
      const a = values.slice().sort((a, b) => a - b),
        powers = [1],
        mod = 1_000_000_007;
      for (let i = 1; i <= a.length; i++)
        powers.push((powers[i - 1]! * 2) % mod);
      let i = 0,
        j = a.length - 1,
        total = 0;
      while (i <= j)
        if (a[i]! + a[j]! <= target) {
          total = (total + powers[j - i]!) % mod;
          i++;
        } else j--;
      return total;
    },
    ({ values, target }) => {
      const a = values.slice().sort((a, b) => a - b),
        mod = 1_000_000_007;
      let total = 0;
      for (let i = 0; i < a.length; i++) {
        if (2 * a[i]! > target) continue;
        let count = 1;
        for (let j = i + 1; j < a.length; j++)
          if (a[i]! + a[j]! <= target) count = (count * 2) % mod;
        total = (total + count) % mod;
      }
      return total;
    },
    ({ values, target }) => values.filter((v) => 2 * v <= target).length,
    (r) => ({ values: numbers(r), target: r.int(-8, 8) }),
    { values: Array(1000).fill(0), target: 0 },
  ),
  k(
    "rotate-array",
    z
      .object({ values, k: z.number().int().min(0).max(1_000_000_000) })
      .strict(),
    ({ values, k }) => {
      const a = values.slice();
      if (!a.length) return a;
      const count = k % a.length,
        reverse = (i: number, j: number) => {
          while (i < j) {
            [a[i], a[j]] = [a[j]!, a[i]!];
            i++;
            j--;
          }
        };
      reverse(0, a.length - 1);
      reverse(0, count - 1);
      reverse(count, a.length - 1);
      return a;
    },
    ({ values, k }) => {
      const n = values.length;
      return Array.from(
        { length: n },
        (_, i) => values[(i - (k % n) + n) % n]!,
      );
    },
    ({ values, k }) => {
      const count = values.length ? k % values.length : 0;
      return values.slice(count).concat(values.slice(0, count));
    },
    (r) => ({ values: numbers(r), k: r.int(0, 30) }),
    { values: Array.from({ length: 1000 }, (_, i) => i), k: 1_000_000_000 },
  ),
  k(
    "array-with-elements-not-equal-to-average-of-neighbors",
    z
      .object({ values: values.refine((a) => new Set(a).size === a.length) })
      .strict(),
    ({ values }) => {
      const a = values.slice().sort((a, b) => a - b);
      for (let i = 1; i + 1 < a.length; i += 2)
        [a[i], a[i + 1]] = [a[i + 1]!, a[i]!];
      return a;
    },
    ({ values }) => {
      const a = values.slice().sort((a, b) => a - b),
        out: number[] = a.length ? [a[0]!] : [];
      for (let i = 1; i < a.length; i += 2) {
        if (i + 1 < a.length) out.push(a[i + 1]!);
        out.push(a[i]!);
      }
      return out.reverse();
    },
    ({ values }) => values.slice().sort((a, b) => a - b),
    (r) => ({ values: [...new Set(numbers(r))] }),
    { values: Array.from({ length: 1000 }, (_, i) => 1000 - i) },
  ),
  k(
    "boats-to-save-people",
    z
      .object({
        weights: z.array(z.number().int().min(1).max(1000)).max(1000),
        limit: z.number().int().min(1).max(1000),
      })
      .strict()
      .refine((a) => a.weights.every((w) => w <= a.limit)),
    ({ weights, limit }) => {
      const a = weights.slice().sort((a, b) => a - b);
      let i = 0,
        j = a.length - 1,
        boats = 0;
      while (i <= j) {
        if (i < j && a[i]! + a[j]! <= limit) i++;
        j--;
        boats++;
      }
      return boats;
    },
    ({ weights, limit }) => {
      const a = weights.slice().sort((a, b) => a - b),
        n = a.length;
      if (!n) return 0;
      const dp = Array.from({ length: n }, () => new Uint16Array(n));
      for (let i = 0; i < n; i++) dp[i]![i] = 1;
      for (let length = 2; length <= n; length++)
        for (let left = 0; left + length <= n; left++) {
          const right = left + length - 1;
          dp[left]![right] =
            1 +
            Math.min(
              dp[left]![right - 1]!,
              a[left]! + a[right]! <= limit
                ? length === 2
                  ? 0
                  : dp[left + 1]![right - 1]!
                : Infinity,
            );
        }
      return dp[0]![n - 1]!;
    },
    ({ weights }) => Math.ceil(weights.length / 2),
    (r) => {
      const limit = r.int(1, 10);
      return {
        limit,
        weights: Array.from({ length: r.int(0, 12) }, () => r.int(1, limit)),
      };
    },
    { weights: Array(1000).fill(1000), limit: 1000 },
  ),
  k(
    "trapping-rain-water",
    heightInput,
    ({ heights: a }) => {
      let left = 0,
        right = a.length - 1,
        leftMax = 0,
        rightMax = 0,
        total = 0;
      while (left <= right) {
        leftMax = Math.max(leftMax, a[left]!);
        rightMax = Math.max(rightMax, a[right]!);
        if (leftMax <= rightMax) {
          total += leftMax - a[left]!;
          left++;
        } else {
          total += rightMax - a[right]!;
          right--;
        }
      }
      return total;
    },
    ({ heights: a }) => {
      let total = 0;
      for (let i = 0; i < a.length; i++) {
        let left = 0,
          right = 0;
        for (let j = 0; j <= i; j++) left = Math.max(left, a[j]!);
        for (let j = i; j < a.length; j++) right = Math.max(right, a[j]!);
        total += Math.min(left, right) - a[i]!;
      }
      return total;
    },
    ({ heights: a }) => {
      const max = Math.max(0, ...a);
      return a.reduce((s, h) => s + max - h, 0);
    },
    (r) => ({
      heights: Array.from({ length: r.int(0, 12) }, () => r.int(0, 10)),
    }),
    { heights: [1_000_000, ...Array(998).fill(0), 1_000_000] },
  ),
];
