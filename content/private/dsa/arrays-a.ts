import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1000);
const nums = z.object({ values }).strict();
const word = z
  .string()
  .max(1000)
  .regex(/^[a-z]*$/);
const pair = z.object({ a: word, b: word }).strict();
const words = z
  .array(word.max(100))
  .max(100)
  .refine((a) => a.reduce((n, s) => n + s.length, 0) <= 1000);
const numbers = (r: AuthorRandom) =>
  Array.from({ length: r.int(0, 12) }, () => r.int(-3, 3));
const letters = (r: AuthorRandom) => r.word(r.int(0, 12));
const ordered = (group: string[][]) =>
  group
    .map((a) => a.sort())
    .sort((a, b) => {
      for (let i = 0; i < Math.min(a.length, b.length); i++)
        if (a[i] !== b[i]) return a[i]! < b[i]! ? -1 : 1;
      return a.length - b.length;
    });
export const arraysAKits = [
  k(
    "contains-duplicate",
    nums,
    ({ values: a }) => new Set(a).size !== a.length,
    ({ values: a }) => a.some((v, i) => a.slice(i + 1).includes(v)),
    ({ values: a }) => a.slice(1).some((v, i) => v === a[i]),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => i) },
  ),
  k(
    "valid-anagram",
    pair,
    ({ a, b }) => {
      const counts = new Int32Array(26);
      for (const c of a) {
        const i = c.charCodeAt(0) - 97;
        counts[i] = counts[i]! + 1;
      }
      for (const c of b) {
        const i = c.charCodeAt(0) - 97;
        counts[i] = counts[i]! - 1;
      }
      return counts.every((n) => n === 0);
    },
    ({ a, b }) => a.split("").sort().join("") === b.split("").sort().join(""),
    ({ a, b }) =>
      [...new Set(a)].sort().join("") === [...new Set(b)].sort().join(""),
    (r) => ({ a: letters(r), b: letters(r) }),
    { a: "a".repeat(999) + "b", b: "a".repeat(998) + "bb" },
  ),
  k(
    "concatenation-of-array",
    nums,
    ({ values: a }) =>
      Array.from({ length: a.length * 2 }, (_, i) => a[i % a.length]!),
    ({ values: a }) => [...a, ...a],
    ({ values: a }) => [...a, ...a.slice().reverse()],
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => i) },
  ),
  k(
    "replace-elements-with-greatest-element-on-right-side",
    nums,
    ({ values: a }) => {
      const out: (number | null)[] = Array(a.length).fill(null);
      let max: number | null = null;
      for (let i = a.length - 1; i >= 0; i--) {
        out[i] = max;
        max = max === null ? a[i]! : Math.max(max, a[i]!);
      }
      return out;
    },
    ({ values: a }) =>
      a.map((_, i) =>
        i + 1 === a.length ? null : Math.max(...a.slice(i + 1)),
      ),
    ({ values: a }) =>
      a.map((_, i) =>
        i + 1 === a.length ? null : Math.max(0, ...a.slice(i + 1)),
      ),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => -i - 1) },
  ),
  k(
    "is-subsequence",
    z.object({ small: word, large: word }).strict(),
    ({ small, large }) => {
      let i = 0;
      for (const c of large) if (i < small.length && small[i] === c) i++;
      return i === small.length;
    },
    ({ small, large }) => {
      let states = new Set([0]);
      for (const c of large) {
        const next = new Set(states);
        for (const s of states)
          if (s < small.length && small[s] === c) next.add(s + 1);
        states = next;
      }
      return states.has(small.length);
    },
    ({ small, large }) => large.includes(small),
    (r) => ({ small: letters(r), large: letters(r) }),
    { small: "a".repeat(500), large: "ab".repeat(500) },
  ),
  k(
    "length-of-last-word",
    z
      .object({
        text: z
          .string()
          .max(1000)
          .regex(/^[A-Za-z ]*$/),
      })
      .strict(),
    ({ text }) => {
      let end = text.length - 1;
      while (end >= 0 && text[end] === " ") end--;
      let start = end;
      while (start >= 0 && text[start] !== " ") start--;
      return end - start;
    },
    ({ text }) => text.split(" ").filter(Boolean).at(-1)?.length ?? 0,
    ({ text }) => text.split(" ").at(-1)?.length ?? 0,
    (r) => ({
      text:
        Array.from({ length: r.int(0, 6) }, () => letters(r)).join(" ") +
        (r.int(0, 1) ? "  " : ""),
    }),
    { text: " ".repeat(500) + "a".repeat(500) },
  ),
  k(
    "two-sum",
    z.object({ values, target: integer }).strict(),
    ({ values: a, target }) => {
      const first = new Map<number, number>();
      let best: number[] | null = null;
      for (let j = 0; j < a.length; j++) {
        const i = first.get(target - a[j]!);
        if (
          i !== undefined &&
          (!best || i < best[0]! || (i === best[0] && j < best[1]!))
        )
          best = [i, j];
        if (!first.has(a[j]!)) first.set(a[j]!, j);
      }
      return best;
    },
    ({ values: a, target }) => {
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          if (a[i]! + a[j]! === target) return [i, j];
      return null;
    },
    ({ values: a, target }) => {
      const m = new Map<number, number>();
      for (let j = 0; j < a.length; j++) {
        const i = m.get(target - a[j]!);
        if (i !== undefined) return [i, j];
        m.set(a[j]!, j);
      }
      return null;
    },
    (r) => ({ values: numbers(r), target: r.int(-6, 6) }),
    { values: Array.from({ length: 1000 }, (_, i) => i), target: 1997 },
  ),
  k(
    "longest-common-prefix",
    z.object({ words }).strict(),
    ({ words: a }) => {
      if (!a.length) return "";
      let i = 0;
      while (i < a[0]!.length && a.every((s) => s[i] === a[0]![i])) i++;
      return a[0]!.slice(0, i);
    },
    ({ words: a }) => {
      if (!a.length) return "";
      const b = a.slice().sort(),
        first = b[0]!,
        last = b.at(-1)!;
      let i = 0;
      while (i < first.length && first[i] === last[i]) i++;
      return first.slice(0, i);
    },
    ({ words: a }) => a[0] ?? "",
    (r) => ({ words: Array.from({ length: r.int(0, 8) }, () => letters(r)) }),
    { words: Array(100).fill("a".repeat(10)) },
  ),
  k(
    "group-anagrams",
    z.object({ words }).strict(),
    ({ words: a }) => {
      const m = new Map<string, string[]>();
      for (const s of a) {
        const c = Array<number>(26).fill(0);
        for (const x of s) {
          const i = x.charCodeAt(0) - 97;
          c[i] = c[i]! + 1;
        }
        const key = c.join(",");
        m.set(key, [...(m.get(key) ?? []), s]);
      }
      return ordered([...m.values()]);
    },
    ({ words: a }) => {
      const groups: string[][] = [];
      for (const s of a) {
        const key = s.split("").sort().join("");
        let group = groups.find((g) => g[0]!.split("").sort().join("") === key);
        if (!group) {
          group = [];
          groups.push(group);
        }
        group.push(s);
      }
      return ordered(groups);
    },
    ({ words: a }) => ordered(a.map((s) => [s])),
    (r) => ({
      words: Array.from({ length: r.int(0, 10) }, () => r.word(r.int(0, 4))),
    }),
    { words: Array(100).fill("abcdefghij") },
  ),
  k(
    "pascals-triangle",
    z.object({ rows: z.number().int().min(0).max(25) }).strict(),
    ({ rows }) => {
      const out: number[][] = [];
      for (let i = 0; i < rows; i++) {
        const row = Array<number>(i + 1).fill(1);
        for (let j = 1; j < i; j++)
          row[j] = out[i - 1]![j - 1]! + out[i - 1]![j]!;
        out.push(row);
      }
      return out;
    },
    ({ rows }) =>
      Array.from({ length: rows }, (_, n) => {
        let c = 1;
        return Array.from({ length: n + 1 }, (_, j) => {
          const value = c;
          c = (c * (n - j)) / (j + 1);
          return value;
        });
      }),
    ({ rows }) => Array.from({ length: rows }, (_, n) => Array(n + 1).fill(1)),
    (r) => ({ rows: r.int(0, 25) }),
    { rows: 25 },
  ),
  k(
    "remove-element",
    z.object({ values, remove: integer }).strict(),
    ({ values: a, remove }) => {
      const out: number[] = [];
      for (const v of a) if (v !== remove) out.push(v);
      return out;
    },
    ({ values: a, remove }) => a.filter((v) => v !== remove),
    ({ values: a, remove }) => {
      const i = a.indexOf(remove);
      if (i >= 0) a.splice(i, 1);
      return a;
    },
    (r) => ({ values: numbers(r), remove: r.int(-3, 3) }),
    { values: Array(1000).fill(2), remove: 2 },
  ),
  k(
    "unique-email-addresses",
    z
      .object({
        emails: z
          .array(z.string().regex(/^[a-z][a-z.+]{0,19}@[a-z]{1,10}\.com$/))
          .max(100),
      })
      .strict(),
    ({ emails }) =>
      new Set(
        emails.map((email) => {
          const [local, domain] = email.split("@");
          return local!.split("+")[0]!.replaceAll(".", "") + "@" + domain;
        }),
      ).size,
    ({ emails }) => {
      const normalized: string[] = [];
      for (const email of emails) {
        let local = "",
          domain = "",
          tag = false,
          inDomain = false;
        for (const c of email) {
          if (c === "@") {
            inDomain = true;
            continue;
          }
          if (inDomain) domain += c;
          else if (c === "+") tag = true;
          else if (!tag && c !== ".") local += c;
        }
        const result = local + "@" + domain;
        if (!normalized.includes(result)) normalized.push(result);
      }
      return normalized.length;
    },
    ({ emails }) => new Set(emails).size,
    (r) => ({
      emails: Array.from(
        { length: r.int(0, 10) },
        () =>
          "a" +
          r.word(r.int(0, 2)) +
          (r.int(0, 1) ? ".b+tag" : "b") +
          "@demo.com",
      ),
    }),
    { emails: Array(100).fill("a.b+tag@demo.com") },
  ),
  k(
    "isomorphic-strings",
    pair,
    ({ a, b }) => {
      if (a.length !== b.length) return false;
      const ab = new Map<string, string>(),
        ba = new Map<string, string>();
      for (let i = 0; i < a.length; i++) {
        const x = a[i]!,
          y = b[i]!;
        if ((ab.has(x) && ab.get(x) !== y) || (ba.has(y) && ba.get(y) !== x))
          return false;
        ab.set(x, y);
        ba.set(y, x);
      }
      return true;
    },
    ({ a, b }) =>
      a.length === b.length &&
      [...a].every((c, i) => a.indexOf(c) === b.indexOf(b[i]!)),
    ({ a, b }) => {
      const m = new Map<string, string>();
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (m.has(a[i]!) && m.get(a[i]!) !== b[i]) return false;
        m.set(a[i]!, b[i]!);
      }
      return true;
    },
    (r) => ({ a: letters(r), b: letters(r) }),
    { a: "a".repeat(1000), b: "b".repeat(1000) },
  ),
  k(
    "can-place-flowers",
    z
      .object({
        bed: z
          .array(z.union([z.literal(0), z.literal(1)]))
          .max(1000)
          .refine((a) => a.every((x, i) => !x || !a[i + 1])),
        count: z.number().int().min(0).max(1000),
      })
      .strict(),
    ({ bed, count }) => {
      let last = -2,
        added = 0;
      for (let i = 0; i < bed.length; i++) {
        if (bed[i] === 1) last = i;
        else if (i - last > 1 && bed[i + 1] !== 1) {
          added++;
          last = i;
        }
      }
      return added >= count;
    },
    ({ bed, count }) => {
      let empty = 0,
        occupied = -Infinity;
      for (const v of bed) {
        if (v === 1) {
          occupied = empty;
          empty = -Infinity;
        } else {
          const nextEmpty = Math.max(empty, occupied);
          occupied = empty + 1;
          empty = nextEmpty;
        }
      }
      return Math.max(empty, occupied) >= count;
    },
    ({ bed, count }) => bed.filter((x) => x === 0).length >= count,
    (r) => {
      const bed: (0 | 1)[] = Array.from({ length: r.int(0, 12) }, () => 0);
      for (let i = 0; i < bed.length; i++)
        if (!bed[i - 1] && r.int(0, 2) === 0) bed[i] = 1;
      return { bed, count: r.int(0, 6) };
    },
    { bed: Array<0>(1000).fill(0), count: 500 },
  ),
  k(
    "majority-element",
    nums,
    ({ values: a }) => {
      let candidate = 0,
        count = 0;
      for (const v of a) {
        if (count === 0) candidate = v;
        count += v === candidate ? 1 : -1;
      }
      return a.filter((v) => v === candidate).length > a.length / 2
        ? candidate
        : null;
    },
    ({ values: a }) => {
      const counts = new Map<number, number>();
      for (const v of a) counts.set(v, (counts.get(v) ?? 0) + 1);
      for (const [v, count] of counts) if (count > a.length / 2) return v;
      return null;
    },
    ({ values: a }) => a[0] ?? null,
    (r) => ({ values: numbers(r) }),
    { values: Array(1000).fill(6) },
  ),
  k(
    "next-greater-element-i",
    z
      .object({
        values: values.refine((a) => new Set(a).size === a.length),
        queries: values.refine((a) => new Set(a).size === a.length),
      })
      .strict()
      .refine((x) => x.queries.every((v) => x.values.includes(v))),
    ({ values: a, queries }) => {
      const stack: number[] = [],
        next = new Map<number, number>();
      for (const v of a) {
        while (stack.length && stack.at(-1)! < v) next.set(stack.pop()!, v);
        stack.push(v);
      }
      return queries.map((v) => next.get(v) ?? null);
    },
    ({ values: a, queries }) =>
      queries.map((v) => a.slice(a.indexOf(v) + 1).find((x) => x > v) ?? null),
    ({ values: a, queries }) =>
      queries.map((v) => {
        const greater = a.slice(a.indexOf(v) + 1).filter((x) => x > v);
        return greater.length ? Math.max(...greater) : null;
      }),
    (r) => {
      const a = [...new Set(numbers(r))];
      return {
        values: a,
        queries: a.filter(() => r.int(0, 1) === 1).reverse(),
      };
    },
    {
      values: Array.from({ length: 1000 }, (_, i) => i),
      queries: Array.from({ length: 1000 }, (_, i) => 999 - i),
    },
  ),
  k(
    "find-pivot-index",
    nums,
    ({ values: a }) => {
      const total = a.reduce((s, v) => s + v, 0);
      let left = 0;
      for (let i = 0; i < a.length; i++) {
        if (total - left - a[i]! === left) return i;
        left += a[i]!;
      }
      return -1;
    },
    ({ values: a }) =>
      a.findIndex(
        (_, i) =>
          a.slice(0, i).reduce((s, v) => s + v, 0) ===
          a.slice(i + 1).reduce((s, v) => s + v, 0),
      ),
    ({ values: a }) =>
      a.findIndex(
        (_, i) =>
          a.slice(0, i + 1).reduce((s, v) => s + v, 0) ===
          a.slice(i + 1).reduce((s, v) => s + v, 0),
      ),
    (r) => ({ values: numbers(r) }),
    { values: Array(1000).fill(0) },
  ),
  k(
    "range-sum-query-immutable",
    z
      .object({
        values,
        queries: z
          .array(z.tuple([z.number().int().min(0), z.number().int().min(0)]))
          .max(1000),
      })
      .strict()
      .refine((x) =>
        x.queries.every(([i, j]) => i <= j && j < x.values.length),
      ),
    ({ values: a, queries }) => {
      const sums = [0];
      for (const v of a) sums.push(sums.at(-1)! + v);
      return queries.map(([i, j]) => sums[j + 1]! - sums[i]!);
    },
    ({ values: a, queries }) =>
      queries.map(([i, j]) => {
        let sum = 0;
        for (let at = i; at <= j; at++) sum += a[at]!;
        return sum;
      }),
    ({ values: a, queries }) =>
      queries.map(([i, j]) => a.slice(i, j).reduce((s, v) => s + v, 0)),
    (r) => {
      const a = numbers(r);
      return {
        values: a,
        queries: Array.from(
          { length: a.length ? r.int(0, 12) : 0 },
          (): [number, number] => {
            const i = r.int(0, a.length - 1);
            return [i, r.int(i, a.length - 1)];
          },
        ),
      };
    },
    {
      values: Array(1000).fill(1_000_000),
      queries: Array.from({ length: 1000 }, (): [number, number] => [0, 999]),
    },
  ),
  k(
    "find-all-numbers-disappeared-in-an-array",
    nums.refine((x) => x.values.every((v) => v >= 1 && v <= x.values.length)),
    ({ values: a }) => {
      const seen = new Uint8Array(a.length + 1);
      for (const v of a) seen[v] = 1;
      return Array.from({ length: a.length }, (_, i) => i + 1).filter(
        (v) => !seen[v],
      );
    },
    ({ values: a }) =>
      Array.from({ length: a.length }, (_, i) => i + 1).filter(
        (v) => !a.includes(v),
      ),
    ({ values: a }) =>
      Array.from({ length: Math.max(0, a.length - 1) }, (_, i) => i + 1).filter(
        (v) => !a.includes(v),
      ),
    (r) => {
      const n = r.int(0, 12);
      return { values: Array.from({ length: n }, () => r.int(1, n)) };
    },
    { values: Array(1000).fill(1) },
  ),
  k(
    "maximum-number-of-balloons",
    z.object({ text: word }).strict(),
    ({ text }) => {
      const c = new Map<string, number>();
      for (const v of text) c.set(v, (c.get(v) ?? 0) + 1);
      return Math.min(
        c.get("b") ?? 0,
        c.get("a") ?? 0,
        c.get("n") ?? 0,
        Math.floor((c.get("l") ?? 0) / 2),
        Math.floor((c.get("o") ?? 0) / 2),
      );
    },
    ({ text }) => {
      const remaining = [...text];
      let count = 0;
      for (;;) {
        for (const letter of "balloon") {
          const i = remaining.indexOf(letter);
          if (i < 0) return count;
          remaining.splice(i, 1);
        }
        count++;
      }
    },
    ({ text }) =>
      Math.min(
        ...[..."balon"].map((c) => [...text].filter((x) => x === c).length),
      ),
    (r) => ({
      text:
        "balloon".repeat(r.int(0, 4)) +
        letters(r) +
        (r.int(0, 1) ? "balon" : ""),
    }),
    { text: "balloon".repeat(142) + "balon" },
  ),
];
