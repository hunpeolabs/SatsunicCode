import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1000),
  nums = z.object({ values }).strict();
const word = z
  .string()
  .max(1000)
  .regex(/^[a-z]*$/);
const numbers = (r: AuthorRandom) =>
  Array.from({ length: r.int(0, 12) }, () => r.int(-4, 4));
const sorted = (a: number[]) => a.every((v, i) => i === 0 || a[i - 1]! <= v);
const randomOp = z.discriminatedUnion("op", [
  z.object({ op: z.literal("insert"), value: integer }).strict(),
  z.object({ op: z.literal("remove"), value: integer }).strict(),
  z
    .object({ op: z.literal("random"), draw: z.number().finite().min(0).lt(1) })
    .strict(),
]);
const matrix = z
  .array(z.array(z.number().int().min(-1000).max(1000)).max(30))
  .max(30)
  .refine((a) => a.every((row) => row.length === a[0]?.length));
const rectangleInput = z
  .object({
    matrix,
    queries: z
      .array(
        z.tuple([
          z.number().int().min(0),
          z.number().int().min(0),
          z.number().int().min(0),
          z.number().int().min(0),
        ]),
      )
      .max(1000),
  })
  .strict()
  .refine(({ matrix: m, queries }) =>
    queries.every(
      ([a, b, c, d]) =>
        a <= c && b <= d && c < m.length && d < (m[0]?.length ?? 0),
    ),
  );
const station = z
    .string()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z]+$/),
  id = z.number().int().min(0).max(1_000_000),
  time = z.number().int().min(0).max(1_000_000);
const transitOp = z.discriminatedUnion("op", [
  z.object({ op: z.literal("checkIn"), id, station, time }).strict(),
  z.object({ op: z.literal("checkOut"), id, station, time }).strict(),
  z.object({ op: z.literal("average"), from: station, to: station }).strict(),
]);
const transit = z
  .object({ operations: z.array(transitOp).max(1000) })
  .strict()
  .superRefine(({ operations }, ctx) => {
    const active = new Map<number, number>();
    let previous = -1;
    for (const [i, o] of operations.entries()) {
      if (o.op === "average") continue;
      const start = active.get(o.id);
      if (
        o.time < previous ||
        (o.op === "checkIn"
          ? start !== undefined
          : start === undefined || o.time <= start)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["operations", i],
          message: "INVALID_TRIP_ORDER",
        });
        return;
      }
      previous = o.time;
      if (o.op === "checkIn") active.set(o.id, o.time);
      else active.delete(o.id);
    }
  });
const justify = z
  .object({
    words: z.array(word.min(1).max(100)).max(100),
    width: z.number().int().min(1).max(100),
  })
  .strict()
  .refine(
    ({ words, width }) =>
      words.every((w) => w.length <= width) &&
      words.reduce((s, w) => s + w.length, 0) <= 1000,
  );
const ideas = z
  .array(word.min(1).max(20))
  .max(100)
  .refine(
    (a) =>
      new Set(a).size === a.length &&
      a.reduce((s, w) => s + w.length, 0) <= 1000,
  );
export const arraysCKits = [
  k(
    "find-the-index-of-the-first-occurrence-in-a-string",
    z.object({ text: word, needle: word }).strict(),
    ({ text, needle }) => {
      if (!needle) return 0;
      const prefix = Array<number>(needle.length).fill(0);
      for (let i = 1, j = 0; i < needle.length; i++) {
        while (j && needle[i] !== needle[j]) j = prefix[j - 1]!;
        if (needle[i] === needle[j]) j++;
        prefix[i] = j;
      }
      for (let i = 0, j = 0; i < text.length; i++) {
        while (j && text[i] !== needle[j]) j = prefix[j - 1]!;
        if (text[i] === needle[j]) j++;
        if (j === needle.length) return i - j + 1;
      }
      return -1;
    },
    ({ text, needle }) => {
      for (let i = 0; i + needle.length <= text.length; i++)
        if (text.slice(i, i + needle.length) === needle) return i;
      return -1;
    },
    ({ text, needle }) => text.lastIndexOf(needle),
    (r) => ({ text: r.word(r.int(0, 18)), needle: r.word(r.int(0, 5)) }),
    { text: "a".repeat(999) + "b", needle: "a".repeat(499) + "b" },
  ),
  k(
    "wiggle-sort",
    nums,
    ({ values }) => {
      const a = values.slice();
      for (let i = 1; i < a.length; i++)
        if (i % 2 ? a[i - 1]! > a[i]! : a[i - 1]! < a[i]!)
          [a[i - 1], a[i]] = [a[i]!, a[i - 1]!];
      return a;
    },
    ({ values }) => {
      const ordered = values.slice().sort((a, b) => a - b),
        out: number[] = [];
      for (let i = 0; i < ordered.length; i++)
        out.push(
          ordered[
            i % 2 === 1 && i + 1 < ordered.length
              ? i + 1
              : i % 2 === 0 && i > 0
                ? i - 1
                : i
          ]!,
        );
      return out;
    },
    ({ values }) => values.slice().sort((a, b) => a - b),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => 1000 - i) },
  ),
  k(
    "largest-number",
    z
      .object({
        values: z.array(z.number().int().min(0).max(1_000_000_000)).max(1000),
      })
      .strict(),
    ({ values }) => {
      const out = values
        .map(String)
        .sort((a, b) => (a + b > b + a ? -1 : a + b < b + a ? 1 : 0))
        .join("");
      return out[0] === "0" ? "0" : out;
    },
    ({ values }) => {
      const ordered: string[] = [];
      for (const n of values) {
        const s = String(n);
        let i = 0;
        while (i < ordered.length && ordered[i]! + s >= s + ordered[i]!) i++;
        ordered.splice(i, 0, s);
      }
      const out = ordered.join("");
      return /^0+$/.test(out) ? "0" : out;
    },
    ({ values }) =>
      values
        .slice()
        .sort((a, b) => b - a)
        .join(""),
    (r) => ({
      values: Array.from({ length: r.int(0, 12) }, () => r.int(0, 99)),
    }),
    { values: Array(1000).fill(0) },
  ),
  k(
    "continuous-subarray-sum",
    z
      .object({
        values: z.array(z.number().int().min(-1000).max(1000)).max(1000),
        k: z.number().int().min(-1000).max(1000),
      })
      .strict(),
    ({ values, k }) => {
      const first = new Map<number, number>([[0, -1]]);
      let sum = 0;
      for (let i = 0; i < values.length; i++) {
        sum += values[i]!;
        const mod = k ? ((sum % Math.abs(k)) + Math.abs(k)) % Math.abs(k) : sum;
        const j = first.get(mod);
        if (j !== undefined) {
          if (i - j >= 2) return true;
        } else first.set(mod, i);
      }
      return false;
    },
    ({ values, k }) => {
      for (let i = 0; i < values.length; i++) {
        let sum = values[i]!;
        for (let j = i + 1; j < values.length; j++) {
          sum += values[j]!;
          if (k ? sum % k === 0 : sum === 0) return true;
        }
      }
      return false;
    },
    ({ values, k }) => values.some((n) => (k ? n % k === 0 : n === 0)),
    (r) => ({ values: numbers(r), k: r.int(-4, 4) }),
    { values: Array(1000).fill(1), k: 997 },
  ),
  k(
    "push-dominoes",
    z
      .object({
        dominoes: z
          .string()
          .max(1000)
          .regex(/^[LR.]*$/),
      })
      .strict(),
    ({ dominoes }) => {
      const a = ("L" + dominoes + "R").split("");
      let left = 0;
      for (let right = 1; right < a.length; right++) {
        if (a[right] === ".") continue;
        if (a[left] === a[right])
          for (let i = left + 1; i < right; i++) a[i] = a[left]!;
        else if (a[left] === "R" && a[right] === "L")
          for (let i = left + 1, j = right - 1; i < j; i++, j--) {
            a[i] = "R";
            a[j] = "L";
          }
        left = right;
      }
      return a.slice(1, -1).join("");
    },
    ({ dominoes }) => {
      let current = dominoes;
      for (let step = 0; step <= dominoes.length; step++) {
        let next = "";
        for (let i = 0; i < current.length; i++) {
          const c = current[i]!,
            right = current[i - 1] === "R",
            left = current[i + 1] === "L";
          next += c !== "." ? c : right === left ? "." : right ? "R" : "L";
        }
        if (next === current) return current;
        current = next;
      }
      throw Error("AUTHOR_DOMINO_DID_NOT_SETTLE");
    },
    ({ dominoes }) => dominoes.replace(/\./g, "R"),
    (r) => ({
      dominoes: Array.from(
        { length: r.int(0, 20) },
        () => ["L", "R", "."][r.int(0, 2)],
      ).join(""),
    }),
    { dominoes: "R" + ".".repeat(998) + "L" },
  ),
  k(
    "repeated-dna-sequences",
    z
      .object({
        dna: z
          .string()
          .max(1000)
          .regex(/^[ACGT]*$/),
      })
      .strict(),
    ({ dna }) => {
      const seen = new Set<string>(),
        repeat = new Set<string>();
      for (let i = 0; i + 10 <= dna.length; i++) {
        const s = dna.slice(i, i + 10);
        if (seen.has(s)) repeat.add(s);
        seen.add(s);
      }
      return [...repeat].sort();
    },
    ({ dna }) => {
      const out: string[] = [];
      for (let i = 0; i + 10 <= dna.length; i++) {
        const s = dna.slice(i, i + 10);
        if (dna.indexOf(s) !== dna.lastIndexOf(s) && !out.includes(s))
          out.push(s);
      }
      return out.sort();
    },
    ({ dna }) => (dna.length >= 10 ? [dna.slice(0, 10)] : []),
    (r) => ({
      dna: Array.from({ length: r.int(0, 30) }, () => "ACGT"[r.int(0, 3)]).join(
        "",
      ),
    }),
    { dna: "ACGT".repeat(250) },
  ),
  k(
    "insert-delete-getrandom-o1",
    z.object({ operations: z.array(randomOp).max(1000) }).strict(),
    ({ operations }) => {
      const a: number[] = [],
        positions = new Map<number, number>();
      return operations.map((o) => {
        if (o.op === "random")
          return a.length ? a[Math.floor(o.draw * a.length)]! : null;
        const index = positions.get(o.value);
        if (o.op === "insert") {
          if (index !== undefined) return false;
          positions.set(o.value, a.length);
          a.push(o.value);
          return true;
        }
        if (index === undefined) return false;
        const tail = a[a.length - 1]!;
        a[index] = tail;
        positions.set(tail, index);
        a.pop();
        positions.delete(o.value);
        return true;
      });
    },
    ({ operations }) => {
      let a: number[] = [];
      return operations.map((o) => {
        if (o.op === "random") {
          if (!a.length) return null;
          const scaled = o.draw * a.length;
          let index = 0;
          while (index + 1 < a.length && scaled >= index + 1) index++;
          return a[index]!;
        }
        const index = a.indexOf(o.value);
        if (o.op === "insert") {
          if (index >= 0) return false;
          a = [...a, o.value];
          return true;
        }
        if (index < 0) return false;
        a = a.map((v, i) => (i === index ? a[a.length - 1]! : v)).slice(0, -1);
        return true;
      });
    },
    ({ operations }) => {
      const a: number[] = [];
      return operations.map((o) => {
        if (o.op === "random") return a[0] ?? null;
        const index = a.indexOf(o.value);
        if (o.op === "insert") {
          if (index >= 0) return false;
          a.push(o.value);
          return true;
        }
        if (index < 0) return false;
        a.splice(index, 1);
        return true;
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, () => {
        const op = r.int(0, 2);
        return op === 2
          ? { op: "random" as const, draw: r.int(0, 999) / 1000 }
          : {
              op: op === 0 ? ("insert" as const) : ("remove" as const),
              value: r.int(-3, 3),
            };
      }),
    }),
    {
      operations: Array.from({ length: 1000 }, (_, i) => ({
        op: "insert" as const,
        value: i,
      })),
    },
  ),
  k(
    "check-if-a-string-contains-all-binary-codes-of-size-k",
    z
      .object({
        bits: z
          .string()
          .max(1000)
          .regex(/^[01]*$/),
        k: z.number().int().min(1).max(15),
      })
      .strict(),
    ({ bits, k }) => {
      const count = 2 ** k;
      if (bits.length - k + 1 < count) return false;
      const masks = new Set<number>();
      let mask = 0;
      for (let i = 0; i < bits.length; i++) {
        mask = ((mask << 1) | Number(bits[i])) & (count - 1);
        if (i >= k - 1) masks.add(mask);
      }
      return masks.size === count;
    },
    ({ bits, k }) => {
      if (bits.length - k + 1 < 2 ** k) return false;
      for (let code = 0; code < 2 ** k; code++)
        if (!bits.includes(code.toString(2).padStart(k, "0"))) return false;
      return true;
    },
    ({ bits }) => bits.includes("0") && bits.includes("1"),
    (r) => ({
      bits: Array.from({ length: r.int(0, 30) }, () =>
        String(r.int(0, 1)),
      ).join(""),
      k: r.int(1, 5),
    }),
    { bits: "01".repeat(500), k: 15 },
  ),
  k(
    "range-sum-query-2d-immutable",
    rectangleInput,
    ({ matrix: m, queries }) => {
      const width = m[0]?.length ?? 0,
        p = Array.from({ length: m.length + 1 }, () =>
          Array<number>(width + 1).fill(0),
        );
      for (let i = 0; i < m.length; i++)
        for (let j = 0; j < width; j++)
          p[i + 1]![j + 1] =
            m[i]![j]! + p[i]![j + 1]! + p[i + 1]![j]! - p[i]![j]!;
      return queries.map(
        ([a, b, c, d]) =>
          p[c + 1]![d + 1]! - p[a]![d + 1]! - p[c + 1]![b]! + p[a]![b]!,
      );
    },
    ({ matrix, queries }) =>
      queries.map(([a, b, c, d]) => {
        let sum = 0;
        for (let i = a; i <= c; i++)
          for (let j = b; j <= d; j++) sum += matrix[i]![j]!;
        return sum;
      }),
    ({ matrix, queries }) => queries.map(([a, b]) => matrix[a]![b]!),
    (r) => {
      const rows = r.int(0, 5),
        cols = r.int(0, 5),
        matrix = Array.from({ length: rows }, () =>
          Array.from({ length: cols }, () => r.int(-3, 3)),
        );
      return {
        matrix,
        queries:
          rows && cols
            ? Array.from({ length: 10 }, () => {
                const a = r.int(0, rows - 1),
                  b = r.int(0, cols - 1);
                return [a, b, r.int(a, rows - 1), r.int(b, cols - 1)] as [
                  number,
                  number,
                  number,
                  number,
                ];
              })
            : [],
      };
    },
    {
      matrix: Array.from({ length: 30 }, () => Array(30).fill(1000)),
      queries: Array.from(
        { length: 1000 },
        () => [0, 0, 29, 29] as [number, number, number, number],
      ),
    },
  ),
  k(
    "non-decreasing-array",
    nums,
    ({ values }) => {
      const a = values.slice();
      let repairs = 0;
      for (let i = 1; i < a.length; i++) {
        if (a[i - 1]! <= a[i]!) continue;
        if (++repairs > 1) return false;
        if (i < 2 || a[i - 2]! <= a[i]!) a[i - 1] = a[i]!;
        else a[i] = a[i - 1]!;
      }
      return true;
    },
    ({ values }) => {
      if (sorted(values)) return true;
      for (let i = 0; i < values.length; i++)
        for (const candidate of [values[i - 1], values[i + 1]]) {
          if (candidate === undefined) continue;
          const a = values.slice();
          a[i] = candidate;
          if (sorted(a)) return true;
        }
      return false;
    },
    ({ values }) =>
      values.filter((v, i) => i > 0 && values[i - 1]! > v).length <= 1,
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => i) },
  ),
  k(
    "first-missing-positive",
    nums,
    ({ values }) => {
      const a = values.slice();
      for (let i = 0; i < a.length; i++)
        while (a[i]! >= 1 && a[i]! <= a.length && a[a[i]! - 1] !== a[i]) {
          const j = a[i]! - 1;
          [a[i], a[j]] = [a[j]!, a[i]!];
        }
      for (let i = 0; i < a.length; i++) if (a[i] !== i + 1) return i + 1;
      return a.length + 1;
    },
    ({ values }) => {
      const seen = new Set(values);
      let n = 1;
      while (seen.has(n)) n++;
      return n;
    },
    ({ values }) => Math.max(0, ...values) + 1,
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => 1000 - i) },
  ),
  k(
    "sign-of-the-product-of-an-array",
    nums,
    ({ values }) => {
      let sign = 1;
      for (const v of values) {
        if (v === 0) return 0;
        if (v < 0) sign = -sign;
      }
      return sign;
    },
    ({ values }) =>
      values.includes(0) ? 0 : values.filter((v) => v < 0).length % 2 ? -1 : 1,
    ({ values }) => (values.some((v) => v < 0) ? -1 : 1),
    (r) => ({ values: numbers(r) }),
    { values: Array(1000).fill(-1_000_000) },
  ),
  k(
    "find-the-difference-of-two-arrays",
    z.object({ a: values, b: values }).strict(),
    ({ a, b }) => {
      const x = new Set(a),
        y = new Set(b);
      return [
        [...x].filter((v) => !y.has(v)).sort((a, b) => a - b),
        [...y].filter((v) => !x.has(v)).sort((a, b) => a - b),
      ];
    },
    ({ a, b }) => [
      a
        .filter((v, i) => a.indexOf(v) === i && !b.includes(v))
        .sort((a, b) => a - b),
      b
        .filter((v, i) => b.indexOf(v) === i && !a.includes(v))
        .sort((a, b) => a - b),
    ],
    ({ a, b }) => [
      a.filter((v) => !b.includes(v)),
      b.filter((v) => !a.includes(v)),
    ],
    (r) => ({ a: numbers(r), b: numbers(r) }),
    {
      a: Array.from({ length: 1000 }, (_, i) => i),
      b: Array.from({ length: 1000 }, (_, i) => i + 500),
    },
  ),
  k(
    "design-parking-system",
    z
      .object({
        capacity: z
          .object({
            big: z.number().int().min(0).max(1000),
            medium: z.number().int().min(0).max(1000),
            small: z.number().int().min(0).max(1000),
          })
          .strict(),
        cars: z.array(z.number().int().min(1).max(3)).max(1000),
      })
      .strict(),
    ({ capacity, cars }) => {
      const left = [capacity.big, capacity.medium, capacity.small];
      return cars.map((type) => {
        const i = type - 1;
        if (left[i] === 0) return false;
        left[i] = left[i]! - 1;
        return true;
      });
    },
    ({ capacity, cars }) => {
      const occupied: number[] = [];
      return cars.map((type) => {
        const cap =
          type === 1
            ? capacity.big
            : type === 2
              ? capacity.medium
              : capacity.small;
        if (occupied.filter((t) => t === type).length >= cap) return false;
        occupied.push(type);
        return true;
      });
    },
    ({ capacity, cars }) => {
      let total = capacity.big + capacity.medium + capacity.small;
      return cars.map(() => total-- > 0);
    },
    (r) => ({
      capacity: { big: r.int(0, 3), medium: r.int(0, 3), small: r.int(0, 3) },
      cars: Array.from({ length: r.int(0, 15) }, () => r.int(1, 3)),
    }),
    {
      capacity: { big: 1000, medium: 1000, small: 1000 },
      cars: Array(1000).fill(1),
    },
  ),
  k(
    "number-of-zero-filled-subarrays",
    nums,
    ({ values }) => {
      let run = 0,
        total = 0;
      for (const n of values) {
        run = n === 0 ? run + 1 : 0;
        total += run;
      }
      return total;
    },
    ({ values }) => {
      let count = 0;
      for (let i = 0; i < values.length; i++)
        for (let j = i; j < values.length && values[j] === 0; j++) count++;
      return count;
    },
    ({ values }) => values.filter((n) => n === 0).length,
    (r) => ({ values: numbers(r) }),
    { values: Array(1000).fill(0) },
  ),
  k(
    "optimal-partition-of-string",
    z.object({ text: word }).strict(),
    ({ text }) => {
      let count = 0;
      const seen = new Set<string>();
      for (const c of text) {
        if (!seen.size) count++;
        else if (seen.has(c)) {
          count++;
          seen.clear();
        }
        seen.add(c);
      }
      return count;
    },
    ({ text }) => {
      const dp = Array<number>(text.length + 1).fill(Infinity);
      dp[0] = 0;
      for (let end = 1; end <= text.length; end++) {
        const seen = new Set<string>();
        for (let start = end - 1; start >= 0; start--) {
          if (seen.has(text[start]!)) break;
          seen.add(text[start]!);
          dp[end] = Math.min(dp[end]!, dp[start]! + 1);
        }
      }
      return dp[text.length]!;
    },
    ({ text }) => new Set(text).size,
    (r) => ({ text: r.word(r.int(0, 20)) }),
    { text: "a".repeat(1000) },
  ),
  k(
    "design-underground-system",
    transit,
    ({ operations }) => {
      const active = new Map<number, { station: string; time: number }>(),
        routes = new Map<string, { totalTime: number; tripCount: number }>();
      return operations.map((o) => {
        if (o.op === "checkIn") {
          active.set(o.id, { station: o.station, time: o.time });
          return null;
        }
        if (o.op === "checkOut") {
          const start = active.get(o.id)!;
          active.delete(o.id);
          const key = JSON.stringify([start.station, o.station]),
            old = routes.get(key) ?? { totalTime: 0, tripCount: 0 };
          routes.set(key, {
            totalTime: old.totalTime + o.time - start.time,
            tripCount: old.tripCount + 1,
          });
          return null;
        }
        return routes.get(JSON.stringify([o.from, o.to])) ?? null;
      });
    },
    ({ operations }) => {
      const completed: { from: string; to: string; duration: number }[] = [],
        history: typeof operations = [];
      return operations.map((o) => {
        if (o.op === "average") {
          const trips = completed.filter(
            (t) => t.from === o.from && t.to === o.to,
          );
          return trips.length
            ? {
                totalTime: trips.reduce((s, t) => s + t.duration, 0),
                tripCount: trips.length,
              }
            : null;
        }
        if (o.op === "checkOut") {
          const start = [...history]
            .reverse()
            .find((e) => e.op === "checkIn" && e.id === o.id)!;
          if (start.op !== "checkIn") throw Error("AUTHOR_BAD_TRACE");
          completed.push({
            from: start.station,
            to: o.station,
            duration: o.time - start.time,
          });
        }
        history.push(o);
        return null;
      });
    },
    ({ operations }) => operations.map(() => null),
    (r) => {
      const operations: z.infer<typeof transitOp>[] = [];
      let time = 0;
      for (let i = 0; i < r.int(1, 8); i++) {
        const from = "AB"[r.int(0, 1)]!,
          to = "AB"[r.int(0, 1)]!;
        operations.push(
          { op: "checkIn", id: i, station: from, time: time++ },
          { op: "checkOut", id: i, station: to, time: (time += r.int(1, 10)) },
          { op: "average", from, to },
        );
      }
      return { operations };
    },
    {
      operations: Array.from({ length: 333 }, (_, i) => [
        { op: "checkIn" as const, id: i, station: "A", time: i * 2 },
        { op: "checkOut" as const, id: i, station: "B", time: i * 2 + 1 },
        { op: "average" as const, from: "A", to: "B" },
      ]).flat(),
    },
  ),
  k(
    "minimum-penalty-for-a-shop",
    z
      .object({
        customers: z
          .string()
          .max(1000)
          .regex(/^[YN]*$/),
      })
      .strict(),
    ({ customers }) => {
      let penalty = [...customers].filter((c) => c === "Y").length,
        best = penalty,
        hour = 0;
      for (let i = 0; i < customers.length; i++) {
        penalty += customers[i] === "N" ? 1 : -1;
        if (penalty < best) {
          best = penalty;
          hour = i + 1;
        }
      }
      return hour;
    },
    ({ customers }) => {
      let best = Infinity,
        hour = 0;
      for (let j = 0; j <= customers.length; j++) {
        const cost = [...customers].filter((c, i) =>
          i < j ? c === "N" : c === "Y",
        ).length;
        if (cost < best) {
          best = cost;
          hour = j;
        }
      }
      return hour;
    },
    ({ customers }) => customers.lastIndexOf("Y") + 1,
    (r) => ({
      customers: Array.from({ length: r.int(0, 20) }, () =>
        r.int(0, 1) ? "Y" : "N",
      ).join(""),
    }),
    { customers: "YN".repeat(500) },
  ),
  k(
    "text-justification",
    justify,
    ({ words, width }) => {
      const lines: string[] = [];
      for (let start = 0; start < words.length;) {
        let end = start + 1,
          letters = words[start]!.length;
        while (
          end < words.length &&
          letters + words[end]!.length + end - start <= width
        ) {
          letters += words[end]!.length;
          end++;
        }
        const count = end - start;
        if (end === words.length || count === 1)
          lines.push(words.slice(start, end).join(" ").padEnd(width, " "));
        else {
          const gaps = count - 1,
            base = Math.floor((width - letters) / gaps),
            extra = (width - letters) % gaps;
          let line = words[start]!;
          for (let i = 1; i < count; i++)
            line += " ".repeat(base + (i <= extra ? 1 : 0)) + words[start + i]!;
          lines.push(line);
        }
        start = end;
      }
      return lines;
    },
    ({ words, width }) => {
      const groups: string[][] = [];
      for (const word of words) {
        const current = groups[groups.length - 1];
        if (
          !current ||
          current.reduce((s, w) => s + w.length, 0) +
            current.length +
            word.length >
            width
        )
          groups.push([word]);
        else current.push(word);
      }
      return groups.map((group, i) => {
        if (i === groups.length - 1 || group.length === 1)
          return group.join(" ").padEnd(width, " ");
        const spaces = Array<number>(group.length - 1).fill(0);
        let remaining = width - group.reduce((s, w) => s + w.length, 0),
          gap = 0;
        while (remaining-- > 0) {
          spaces[gap] = spaces[gap]! + 1;
          gap = (gap + 1) % spaces.length;
        }
        return group
          .map((w, j) => w + (j < spaces.length ? " ".repeat(spaces[j]!) : ""))
          .join("");
      });
    },
    ({ words, width }) => words.map((w) => w.padEnd(width, " ")),
    (r) => {
      const width = r.int(1, 12);
      return {
        width,
        words: Array.from({ length: r.int(0, 15) }, () =>
          r.word(r.int(1, width)),
        ),
      };
    },
    { width: 100, words: Array(100).fill("abcdefghij") },
  ),
  k(
    "naming-a-company",
    z.object({ ideas }).strict(),
    ({ ideas }) => {
      const groups = Array.from({ length: 26 }, () => new Set<string>());
      for (const s of ideas) groups[s.charCodeAt(0) - 97]!.add(s.slice(1));
      let count = 0;
      for (let i = 0; i < 26; i++)
        for (let j = i + 1; j < 26; j++) {
          let common = 0;
          for (const s of groups[i]!) if (groups[j]!.has(s)) common++;
          count += 2 * (groups[i]!.size - common) * (groups[j]!.size - common);
        }
      return count;
    },
    ({ ideas }) => {
      let count = 0;
      for (const a of ideas)
        for (const b of ideas)
          if (
            a !== b &&
            !ideas.includes(b[0]! + a.slice(1)) &&
            !ideas.includes(a[0]! + b.slice(1))
          )
            count++;
      return count;
    },
    ({ ideas }) => ideas.length * (ideas.length - 1),
    (r) => ({
      ideas: [
        ...new Set(
          Array.from({ length: r.int(0, 12) }, () => r.word(r.int(1, 5))),
        ),
      ],
    }),
    {
      ideas: Array.from(
        { length: 100 },
        (_, i) =>
          String.fromCharCode(97 + (i % 26)) +
          String.fromCharCode(97 + Math.floor(i / 26)),
      ),
    },
  ),
];
