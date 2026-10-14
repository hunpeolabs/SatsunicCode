import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1000);
const nums = z.object({ values }).strict();
const word = z
  .string()
  .max(1000)
  .regex(/^[a-z]*$/);
const ascii = z.string().regex(/^[\x20-\x7e]*$/);
const numbers = (r: AuthorRandom) =>
  Array.from({ length: r.int(0, 12) }, () => r.int(-3, 3));
const alphabet = (r: AuthorRandom) => r.word(r.int(0, 12));
const setOp = z
  .object({
    op: z.enum(["add", "remove", "contains"]),
    value: z.number().int().min(0).max(1_000_000),
  })
  .strict();
const key = z.number().int().min(0).max(1_000_000);
const mapOp = z.discriminatedUnion("op", [
  z.object({ op: z.literal("put"), key, value: integer }).strict(),
  z.object({ op: z.literal("get"), key }).strict(),
  z.object({ op: z.literal("remove"), key }).strict(),
]);
const codec = z.discriminatedUnion("mode", [
  z
    .object({
      mode: z.literal("encode"),
      data: z
        .array(ascii.max(800))
        .max(20)
        .refine((a) => a.reduce((n, s) => n + s.length, 0) <= 800),
    })
    .strict(),
  z.object({ mode: z.literal("decode"), data: ascii.max(1000) }).strict(),
]);
type Codec = z.infer<typeof codec>;
function encodeDecode(input: Codec) {
  if (input.mode === "encode")
    return input.data.map((s) => `${s.length}:${s}`).join("");
  const out: string[] = [];
  let pos = 0,
    total = 0;
  while (pos < input.data.length) {
    let digits = "";
    while (
      pos < input.data.length &&
      input.data[pos]! >= "0" &&
      input.data[pos]! <= "9"
    )
      digits += input.data[pos++];
    if (
      !digits ||
      (digits.length > 1 && digits[0] === "0") ||
      input.data[pos++] !== ":"
    )
      return null;
    const length = Number(digits);
    if (
      !Number.isSafeInteger(length) ||
      length > 800 ||
      pos + length > input.data.length
    )
      return null;
    out.push(input.data.slice(pos, pos + length));
    pos += length;
    total += length;
    if (out.length > 20 || total > 800) return null;
  }
  return out;
}
function codecOracle(input: Codec) {
  if (input.mode === "encode") {
    let result = "";
    for (const s of input.data) result += String(s.length) + ":" + s;
    return result;
  }
  let remaining = input.data;
  const result: string[] = [];
  while (remaining) {
    const match = /^(0|[1-9][0-9]*):/.exec(remaining);
    if (!match) return null;
    const size = Number(match[1]),
      header = match[0].length;
    if (!Number.isSafeInteger(size) || size > remaining.length - header)
      return null;
    result.push(remaining.slice(header, header + size));
    remaining = remaining.slice(header + size);
    if (result.length > 20 || result.reduce((n, s) => n + s.length, 0) > 800)
      return null;
  }
  return result;
}
const tinyOp = z.discriminatedUnion("op", [
  z
    .object({
      op: z.literal("encode"),
      url: ascii
        .min(1)
        .max(100)
        .url()
        .regex(/^https:\/\//i),
    })
    .strict(),
  z.object({ op: z.literal("decode"), code: ascii.min(1).max(100) }).strict(),
]);
const wall = z
  .array(z.array(z.number().int().min(1).max(1000)).min(1).max(1000))
  .max(100)
  .refine(
    (a) =>
      !a.length ||
      (a[0]!.reduce((s, v) => s + v, 0) <= 1000 &&
        a.every(
          (row) =>
            row.reduce((s, v) => s + v, 0) === a[0]!.reduce((s, v) => s + v, 0),
        )),
  );
const brackets = z
  .string()
  .max(1000)
  .regex(/^[\[\]]*$/)
  .refine((s) => [...s].filter((c) => c === "[").length * 2 === s.length);
const grid = z
  .tuple([
    z.array(z.number().int().min(0).max(1_000_000)).min(1).max(1000),
    z.array(z.number().int().min(0).max(1_000_000)).min(1).max(1000),
  ])
  .refine((a) => a[0].length === a[1].length);
const palindrome = (s: string) => {
  for (let i = 0, j = s.length - 1; i < j; i++, j--)
    if (s[i] !== s[j]) return false;
  return true;
};
const productInput = z
  .object({ values: z.array(z.number().int().min(-10).max(10)).max(1000) })
  .strict()
  .refine(({ values: a }) => {
    const zeros = a.filter((v) => v === 0).length;
    if (zeros >= 2) return true;
    const product = a
      .filter((v) => v !== 0)
      .reduce((p, v) => p * BigInt(v), 1n);
    const abs = (v: bigint) => (v < 0n ? -v : v);
    return zeros === 1
      ? abs(product) <= 1_000_000_000n
      : a.every((v) => abs(product / BigInt(v)) <= 1_000_000_000n);
  });
export const arraysBKits = [
  k(
    "word-pattern",
    z
      .object({
        pattern: word,
        words: z
          .array(word.min(1).max(20))
          .max(1000)
          .refine((a) => a.reduce((n, s) => n + s.length, 0) <= 10000),
      })
      .strict(),
    ({ pattern, words }) => {
      if (pattern.length !== words.length) return false;
      const forward = new Map<string, string>(),
        back = new Map<string, string>();
      for (let i = 0; i < pattern.length; i++) {
        const c = pattern[i]!,
          w = words[i]!;
        if (
          (forward.has(c) && forward.get(c) !== w) ||
          (back.has(w) && back.get(w) !== c)
        )
          return false;
        forward.set(c, w);
        back.set(w, c);
      }
      return true;
    },
    ({ pattern, words }) =>
      pattern.length === words.length &&
      [...pattern].every(
        (c, i) => pattern.indexOf(c) === words.indexOf(words[i]!),
      ),
    ({ pattern, words }) => {
      if (pattern.length !== words.length) return false;
      const m = new Map<string, string>();
      for (let i = 0; i < pattern.length; i++) {
        if (m.has(pattern[i]!) && m.get(pattern[i]!) !== words[i]) return false;
        m.set(pattern[i]!, words[i]!);
      }
      return true;
    },
    (r) => ({
      pattern: alphabet(r),
      words: Array.from({ length: r.int(0, 12) }, () => r.word(r.int(1, 3))),
    }),
    { pattern: "a".repeat(1000), words: Array(1000).fill("a".repeat(10)) },
  ),
  k(
    "design-hashset",
    z.object({ operations: z.array(setOp).max(1000) }).strict(),
    ({ operations }) => {
      const set = new Set<number>();
      return operations.map((o) => {
        if (o.op === "contains") return set.has(o.value);
        if (o.op === "add") set.add(o.value);
        else set.delete(o.value);
        return null;
      });
    },
    ({ operations }) => {
      let list: number[] = [];
      return operations.map((o) => {
        if (o.op === "contains") return list.includes(o.value);
        if (o.op === "add" && !list.includes(o.value)) list.push(o.value);
        if (o.op === "remove") list = list.filter((v) => v !== o.value);
        return null;
      });
    },
    ({ operations }) => {
      const set = new Set<number>();
      return operations.map((o) => {
        if (o.op === "contains") return set.has(o.value);
        if (o.op === "add") set.add(o.value);
        return null;
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 20) }, () => ({
        op: (["add", "remove", "contains"] as const)[r.int(0, 2)]!,
        value: r.int(0, 5),
      })),
    }),
    {
      operations: Array.from({ length: 1000 }, (_, i) => ({
        op: "add" as const,
        value: i,
      })),
    },
  ),
  k(
    "design-hashmap",
    z.object({ operations: z.array(mapOp).max(1000) }).strict(),
    ({ operations }) => {
      const map = new Map<number, number>();
      return operations.map((o) => {
        if (o.op === "get") return map.get(o.key) ?? null;
        if (o.op === "put") map.set(o.key, o.value);
        else map.delete(o.key);
        return null;
      });
    },
    ({ operations }) => {
      const entries: [number, number][] = [];
      return operations.map((o) => {
        const index = entries.findIndex(([k]) => k === o.key);
        if (o.op === "get") return index < 0 ? null : entries[index]![1];
        if (index >= 0) entries.splice(index, 1);
        if (o.op === "put") entries.push([o.key, o.value]);
        return null;
      });
    },
    ({ operations }) => {
      const map = new Map<number, number>();
      return operations.map((o) => {
        if (o.op === "get") return map.get(o.key) || null;
        if (o.op === "put") map.set(o.key, o.value);
        else map.delete(o.key);
        return null;
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 20) }, () => {
        const key = r.int(0, 5),
          op = r.int(0, 2);
        return op === 0
          ? { op: "put" as const, key, value: r.int(-3, 3) }
          : op === 1
            ? { op: "get" as const, key }
            : { op: "remove" as const, key };
      }),
    }),
    {
      operations: Array.from({ length: 1000 }, (_, i) => ({
        op: "put" as const,
        key: i,
        value: 0,
      })),
    },
  ),
  k(
    "sort-an-array",
    nums,
    ({ values: a }) => {
      function sort(a: readonly number[]): number[] {
        if (a.length < 2) return [...a];
        const mid = Math.floor(a.length / 2),
          left = sort(a.slice(0, mid)),
          right = sort(a.slice(mid)),
          out: number[] = [];
        let i = 0,
          j = 0;
        while (i < left.length || j < right.length) {
          if (j === right.length || (i < left.length && left[i]! <= right[j]!))
            out.push(left[i++]!);
          else out.push(right[j++]!);
        }
        return out;
      }
      return sort(a);
    },
    ({ values: a }) => a.slice().sort((a, b) => a - b),
    ({ values: a }) => a.slice().sort(),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => 1000 - i) },
  ),
  k(
    "top-k-frequent-elements",
    z
      .object({ values, k: z.number().int().min(0).max(1000) })
      .strict()
      .refine((x) => x.k <= new Set(x.values).size),
    ({ values: a, k }) => {
      const c = new Map<number, number>();
      for (const v of a) c.set(v, (c.get(v) ?? 0) + 1);
      return [...c.keys()]
        .sort((x, y) => c.get(y)! - c.get(x)! || x - y)
        .slice(0, k);
    },
    ({ values: a, k }) =>
      [...new Set(a)]
        .map((v) => ({ v, n: a.filter((x) => x === v).length }))
        .sort((a, b) => b.n - a.n || a.v - b.v)
        .slice(0, k)
        .map((x) => x.v),
    ({ values: a, k }) =>
      [...new Set(a)]
        .sort(
          (x, y) =>
            a.filter((v) => v === y).length - a.filter((v) => v === x).length ||
            y - x,
        )
        .slice(0, k),
    (r) => {
      const a = numbers(r);
      return { values: a, k: r.int(0, new Set(a).size) };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i), k: 1000 },
  ),
  k(
    "product-of-array-except-self",
    productInput,
    ({ values: a }) => {
      const zeros = a.filter((x) => x === 0).length;
      if (zeros >= 2) return a.map(() => 0);
      if (zeros === 1) {
        const product = a.filter((v) => v !== 0).reduce((s, v) => s * v, 1);
        return a.map((v) => (v === 0 ? product : 0));
      }
      const out: number[] = Array(a.length).fill(1);
      let prefix = 1,
        suffix = 1;
      for (let i = 0; i < a.length; i++) {
        out[i] = prefix;
        prefix *= a[i]!;
      }
      for (let i = a.length - 1; i >= 0; i--) {
        out[i] = out[i]! * suffix;
        suffix *= a[i]!;
      }
      return out.map((v) => (v === 0 ? 0 : v));
    },
    ({ values: a }) =>
      a.map((_, i) => {
        const rest = a.filter((_, j) => j !== i);
        return rest.includes(0) ? 0 : rest.reduce((p, v) => p * v, 1);
      }),
    ({ values: a }) => {
      const all = a.reduce((p, v) => p * v, 1);
      return a.map((v) => (v === 0 ? 0 : all / v));
    },
    (r) => ({ values: numbers(r) }),
    {
      values: Array.from({ length: 1000 }, (_, i) =>
        i === 0 || i === 999 ? 0 : 10,
      ),
    },
  ),
  k(
    "valid-sudoku",
    z
      .object({ board: z.array(z.string().regex(/^[.1-9]{9}$/)).length(9) })
      .strict(),
    ({ board }) => {
      const rows = Array.from({ length: 9 }, () => new Set<string>()),
        cols = Array.from({ length: 9 }, () => new Set<string>()),
        boxes = Array.from({ length: 9 }, () => new Set<string>());
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 9; c++) {
          const v = board[r]![c]!,
            b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          if (v === ".") continue;
          if (rows[r]!.has(v) || cols[c]!.has(v) || boxes[b]!.has(v))
            return false;
          rows[r]!.add(v);
          cols[c]!.add(v);
          boxes[b]!.add(v);
        }
      return true;
    },
    ({ board }) => {
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 9; c++) {
          const v = board[r]![c]!;
          if (v === ".") continue;
          for (let x = 0; x < 9; x++) {
            if (x !== c && board[r]![x] === v) return false;
            if (x !== r && board[x]![c] === v) return false;
          }
          for (let dr = 0; dr < 3; dr++)
            for (let dc = 0; dc < 3; dc++) {
              const rr = Math.floor(r / 3) * 3 + dr,
                cc = Math.floor(c / 3) * 3 + dc;
              if ((rr !== r || cc !== c) && board[rr]![cc] === v) return false;
            }
        }
      return true;
    },
    ({ board }) =>
      board.every((row) => {
        const digits = [...row].filter((x) => x !== ".");
        return new Set(digits).size === digits.length;
      }),
    (r) => ({
      board: Array.from({ length: 9 }, () =>
        Array.from({ length: 9 }, () =>
          r.int(0, 3) ? "." : String(r.int(1, 9)),
        ).join(""),
      ),
    }),
    {
      board: Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) =>
          String(((r * 3 + Math.floor(r / 3) + c) % 9) + 1),
        ).join(""),
      ),
    },
  ),
  k(
    "encode-and-decode-strings",
    codec,
    encodeDecode,
    codecOracle,
    (input) =>
      input.mode === "encode" ? input.data.join(":") : input.data.split(":"),
    (r) => {
      const list = Array.from(
        { length: r.int(0, 6) },
        () => alphabet(r) + (r.int(0, 1) ? ":" : ""),
      );
      return r.int(0, 1)
        ? { mode: "encode" as const, data: list }
        : {
            mode: "decode" as const,
            data: r.int(0, 4)
              ? list.map((s) => `${s.length}:${s}`).join("")
              : "01:a",
          };
    },
    { mode: "encode", data: Array(20).fill("a".repeat(40)) },
  ),
  k(
    "longest-consecutive-sequence",
    nums,
    ({ values: a }) => {
      const s = new Set(a);
      let best = 0;
      for (const v of s)
        if (!s.has(v - 1)) {
          let end = v;
          while (s.has(end)) end++;
          best = Math.max(best, end - v);
        }
      return best;
    },
    ({ values: a }) => {
      const sorted = [...new Set(a)].sort((a, b) => a - b);
      let best = 0,
        run = 0;
      for (let i = 0; i < sorted.length; i++) {
        run = i > 0 && sorted[i] === sorted[i - 1]! + 1 ? run + 1 : 1;
        best = Math.max(best, run);
      }
      return best;
    },
    ({ values: a }) => (a.length ? Math.max(...a) - Math.min(...a) + 1 : 0),
    (r) => ({ values: numbers(r) }),
    { values: Array.from({ length: 1000 }, (_, i) => 999 - i) },
  ),
  k(
    "sort-colors",
    z
      .object({
        colors: z
          .array(z.union([z.literal(0), z.literal(1), z.literal(2)]))
          .max(1000),
      })
      .strict(),
    ({ colors }) => {
      const a = colors.slice();
      let low = 0,
        at = 0,
        high = a.length - 1;
      while (at <= high) {
        if (a[at] === 0) {
          [a[low], a[at]] = [a[at]!, a[low]!];
          low++;
          at++;
        } else if (a[at] === 2) {
          [a[high], a[at]] = [a[at]!, a[high]!];
          high--;
        } else at++;
      }
      return a;
    },
    ({ colors }) =>
      [0, 1, 2].flatMap((c) =>
        Array(colors.filter((v) => v === c).length).fill(c),
      ),
    ({ colors }) => [
      ...colors.filter((v) => v === 0),
      ...colors.filter((v) => v !== 0),
    ],
    (r) => ({
      colors: Array.from(
        { length: r.int(0, 12) },
        () => r.int(0, 2) as 0 | 1 | 2,
      ),
    }),
    { colors: Array.from({ length: 1000 }, (_, i) => (i % 3) as 0 | 1 | 2) },
  ),
  k(
    "encode-and-decode-tinyurl",
    z.object({ operations: z.array(tinyOp).max(1000) }).strict(),
    ({ operations }) => {
      const byUrl = new Map<string, string>(),
        byCode = new Map<string, string>();
      let next = 1;
      return operations.map((o) => {
        if (o.op === "decode") return byCode.get(o.code) ?? null;
        if (!byUrl.has(o.url)) {
          const code = "u/" + (next++).toString(36);
          byUrl.set(o.url, code);
          byCode.set(code, o.url);
        }
        return byUrl.get(o.url)!;
      });
    },
    ({ operations }) => {
      const urls: string[] = [];
      return operations.map((o) => {
        if (o.op === "encode") {
          let i = urls.indexOf(o.url);
          if (i < 0) {
            i = urls.length;
            urls.push(o.url);
          }
          return "u/" + (i + 1).toString(36);
        }
        for (let i = 0; i < urls.length; i++)
          if (o.code === "u/" + (i + 1).toString(36)) return urls[i]!;
        return null;
      });
    },
    ({ operations }) => {
      const map = new Map<string, string>();
      let n = 1;
      return operations.map((o) => {
        if (o.op === "decode") return map.get(o.code) ?? null;
        const code = "u/" + (n++).toString(36);
        map.set(code, o.url);
        return code;
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 20) }, () =>
        r.int(0, 1)
          ? {
              op: "encode" as const,
              url: "https://example.com/" + r.word(r.int(1, 2)),
            }
          : { op: "decode" as const, code: "u/" + r.int(0, 8).toString(36) },
      ),
    }),
    {
      operations: Array.from({ length: 1000 }, (_, i) => ({
        op: "encode" as const,
        url: "https://example.com/" + i,
      })),
    },
  ),
  k(
    "brick-wall",
    z.object({ wall }).strict(),
    ({ wall }) => {
      const count = new Map<number, number>();
      let best = 0;
      for (const row of wall) {
        let x = 0;
        for (let i = 0; i < row.length - 1; i++) {
          x += row[i]!;
          const n = (count.get(x) ?? 0) + 1;
          count.set(x, n);
          best = Math.max(best, n);
        }
      }
      return wall.length - best;
    },
    ({ wall }) => {
      if (!wall.length) return 0;
      const edges = wall.map((row) => {
        let sum = 0;
        return row.slice(0, -1).map((w) => (sum += w));
      });
      const candidates = new Set([0.5, ...edges.flat()]);
      let best = wall.length;
      for (const x of candidates)
        best = Math.min(best, edges.filter((e) => !e.includes(x)).length);
      return best;
    },
    ({ wall }) => (wall.length ? 0 : 0),
    (r) => {
      const width = r.int(1, 12);
      return {
        wall: Array.from({ length: r.int(0, 8) }, () => {
          const cuts = [
            0,
            ...Array.from({ length: width - 1 }, (_, i) => i + 1).filter(
              () => r.int(0, 1) === 1,
            ),
            width,
          ];
          return cuts.slice(1).map((x, i) => x - cuts[i]!);
        }),
      };
    },
    { wall: Array.from({ length: 100 }, () => Array(1000).fill(1)) },
  ),
  k(
    "best-time-to-buy-and-sell-stock-ii",
    z
      .object({
        prices: z.array(z.number().int().min(0).max(1_000_000)).max(1000),
      })
      .strict(),
    ({ prices }) =>
      prices
        .slice(1)
        .reduce((profit, p, i) => profit + Math.max(0, p - prices[i]!), 0),
    ({ prices }) => {
      let cash = 0,
        holding = -Infinity;
      for (const p of prices) {
        [cash, holding] = [
          Math.max(cash, holding + p),
          Math.max(holding, cash - p),
        ];
      }
      return cash;
    },
    ({ prices }) => {
      let low = Infinity,
        best = 0;
      for (const p of prices) {
        best = Math.max(best, p - low);
        low = Math.min(low, p);
      }
      return best;
    },
    (r) => ({
      prices: Array.from({ length: r.int(0, 12) }, () => r.int(0, 10)),
    }),
    { prices: Array.from({ length: 1000 }, (_, i) => (i % 2 ? 1_000_000 : 0)) },
  ),
  k(
    "subarray-sum-equals-k",
    z
      .object({
        values: z.array(z.number().int().min(-1000).max(1000)).max(1000),
        k: integer,
      })
      .strict(),
    ({ values: a, k }) => {
      const c = new Map([[0, 1]]);
      let sum = 0,
        result = 0;
      for (const v of a) {
        sum += v;
        result += c.get(sum - k) ?? 0;
        c.set(sum, (c.get(sum) ?? 0) + 1);
      }
      return result;
    },
    ({ values: a, k }) => {
      let result = 0;
      for (let i = 0; i < a.length; i++) {
        let sum = 0;
        for (let j = i; j < a.length; j++) {
          sum += a[j]!;
          if (sum === k) result++;
        }
      }
      return result;
    },
    ({ values: a, k }) => a.filter((v) => v === k).length,
    (r) => ({ values: numbers(r), k: r.int(-6, 6) }),
    { values: Array(1000).fill(0), k: 0 },
  ),
  k(
    "unique-length-3-palindromic-subsequences",
    z.object({ text: word }).strict(),
    ({ text }) => {
      let result = 0;
      for (let c = 97; c < 123; c++) {
        const s = String.fromCharCode(c),
          left = text.indexOf(s),
          right = text.lastIndexOf(s);
        if (left >= 0 && right > left)
          result += new Set(text.slice(left + 1, right)).size;
      }
      return result;
    },
    ({ text }) => {
      const left = new Set<string>(),
        right = new Map<string, number>(),
        results = new Set<string>();
      for (const c of text) right.set(c, (right.get(c) ?? 0) + 1);
      for (const middle of text) {
        right.set(middle, right.get(middle)! - 1);
        for (const outer of left)
          if ((right.get(outer) ?? 0) > 0) results.add(outer + middle + outer);
        left.add(middle);
      }
      return results.size;
    },
    ({ text }) => {
      let count = 0;
      for (let i = 0; i + 2 < text.length; i++)
        if (text[i] === text[i + 2]) count++;
      return count;
    },
    (r) => ({ text: alphabet(r) }),
    { text: "a".repeat(1000) },
  ),
  k(
    "minimum-number-of-swaps-to-make-the-string-balanced",
    z.object({ brackets }).strict(),
    ({ brackets }) => {
      let balance = 0,
        min = 0;
      for (const c of brackets) {
        balance += c === "[" ? 1 : -1;
        min = Math.min(min, balance);
      }
      return Math.max(0, Math.ceil(-min / 2));
    },
    ({ brackets }) => {
      const a = [...brackets];
      let balance = 0,
        swaps = 0;
      for (let i = 0; i < a.length; i++) {
        balance += a[i] === "[" ? 1 : -1;
        if (balance < 0) {
          let j = a.length - 1;
          while (a[j] !== "[") j--;
          [a[i], a[j]] = [a[j]!, a[i]!];
          balance += 2;
          swaps++;
        }
      }
      return swaps;
    },
    ({ brackets }) => {
      let balance = 0,
        min = 0;
      for (const c of brackets) {
        balance += c === "[" ? 1 : -1;
        min = Math.min(min, balance);
      }
      return Math.floor(-min / 2);
    },
    (r) => {
      const n = r.int(0, 6),
        a = [...("[".repeat(n) + "]".repeat(n))];
      for (let i = a.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return { brackets: a.join("") };
    },
    { brackets: "]".repeat(500) + "[".repeat(500) },
  ),
  k(
    "number-of-pairs-of-interchangeable-rectangles",
    z
      .object({
        rectangles: z
          .array(
            z.tuple([
              z.number().int().min(1).max(1000),
              z.number().int().min(1).max(1000),
            ]),
          )
          .max(1000),
      })
      .strict(),
    ({ rectangles }) => {
      const counts = new Map<string, number>();
      let result = 0;
      for (const [w, h] of rectangles) {
        let a = w,
          b = h;
        while (b) {
          [a, b] = [b, a % b];
        }
        const key = `${w / a}/${h / a}`,
          n = counts.get(key) ?? 0;
        result += n;
        counts.set(key, n + 1);
      }
      return result;
    },
    ({ rectangles }) => {
      let result = 0;
      for (let i = 0; i < rectangles.length; i++)
        for (let j = i + 1; j < rectangles.length; j++)
          if (
            rectangles[i]![0] * rectangles[j]![1] ===
            rectangles[j]![0] * rectangles[i]![1]
          )
            result++;
      return result;
    },
    ({ rectangles }) => {
      let result = 0;
      for (let i = 0; i < rectangles.length; i++)
        for (let j = i + 1; j < rectangles.length; j++)
          if (
            rectangles[i]![0] - rectangles[i]![1] ===
            rectangles[j]![0] - rectangles[j]![1]
          )
            result++;
      return result;
    },
    (r) => ({
      rectangles: Array.from({ length: r.int(0, 12) }, (): [number, number] => [
        r.int(1, 9),
        r.int(1, 9),
      ]),
    }),
    {
      rectangles: Array.from({ length: 1000 }, (): [number, number] => [
        1000, 1000,
      ]),
    },
  ),
  k(
    "maximum-product-of-the-length-of-two-palindromic-subsequences",
    z.object({ text: word.max(12) }).strict(),
    ({ text }) => {
      const size = 1 << text.length,
        best = new Uint8Array(size);
      for (let mask = 1; mask < size; mask++) {
        let s = "";
        for (let i = 0; i < text.length; i++) if (mask & (1 << i)) s += text[i];
        if (palindrome(s)) best[mask] = s.length;
        for (let i = 0; i < text.length; i++)
          if (mask & (1 << i))
            best[mask] = Math.max(best[mask]!, best[mask ^ (1 << i)]!);
      }
      let result = 0;
      for (let mask = 0; mask < size; mask++)
        result = Math.max(result, best[mask]! * best[(size - 1) ^ mask]!);
      return result;
    },
    ({ text }) => {
      let result = 0;
      function visit(i: number, a: string, b: string) {
        if (i === text.length) {
          if (palindrome(a) && palindrome(b))
            result = Math.max(result, a.length * b.length);
          return;
        }
        visit(i + 1, a + text[i], b);
        visit(i + 1, a, b + text[i]);
        visit(i + 1, a, b);
      }
      visit(0, "", "");
      return result;
    },
    ({ text }) =>
      palindrome(text) ? 0 : Math.floor((text.length * text.length) / 4),
    (r) => ({ text: r.word(r.int(0, 7)) }),
    { text: "a".repeat(12) },
  ),
  k(
    "grid-game",
    z.object({ grid }).strict(),
    ({ grid }) => {
      let top = grid[0].reduce((s, v) => s + v, 0),
        bottom = 0,
        result = Infinity;
      for (let i = 0; i < grid[0].length; i++) {
        top -= grid[0][i]!;
        result = Math.min(result, Math.max(top, bottom));
        bottom += grid[1][i]!;
      }
      return result;
    },
    ({ grid }) => {
      let answer = Infinity;
      for (let turn = 0; turn < grid[0].length; turn++) {
        let top = 0,
          bottom = -Infinity;
        for (let col = 0; col < grid[0].length; col++) {
          top += col > turn ? grid[0][col]! : 0;
          bottom = Math.max(bottom, top) + (col < turn ? grid[1][col]! : 0);
        }
        answer = Math.min(answer, bottom);
      }
      return answer;
    },
    ({ grid }) => {
      let answer = Infinity;
      for (let t = 0; t < grid[0].length; t++)
        answer = Math.min(
          answer,
          grid[0].slice(t + 1).reduce((s, v) => s + v, 0) +
            grid[1].slice(0, t).reduce((s, v) => s + v, 0),
        );
      return answer;
    },
    (r) => {
      const n = r.int(1, 12);
      return {
        grid: [
          Array.from({ length: n }, () => r.int(0, 9)),
          Array.from({ length: n }, () => r.int(0, 9)),
        ] as [number[], number[]],
      };
    },
    { grid: [Array(1000).fill(1_000_000), Array(1000).fill(1_000_000)] },
  ),
  k(
    "find-all-anagrams-in-a-string",
    z.object({ text: word, pattern: word.min(1) }).strict(),
    ({ text, pattern }) => {
      const need = new Int32Array(26),
        out: number[] = [];
      for (const c of pattern) {
        const i = c.charCodeAt(0) - 97;
        need[i] = need[i]! + 1;
      }
      let missing = pattern.length;
      for (let right = 0; right < text.length; right++) {
        const add = text.charCodeAt(right) - 97;
        if (need[add]! > 0) missing--;
        need[add] = need[add]! - 1;
        if (right >= pattern.length) {
          const remove = text.charCodeAt(right - pattern.length) - 97;
          need[remove] = need[remove]! + 1;
          if (need[remove]! > 0) missing++;
        }
        if (right >= pattern.length - 1 && missing === 0)
          out.push(right - pattern.length + 1);
      }
      return out;
    },
    ({ text, pattern }) => {
      const expected = [...pattern].sort().join(""),
        out: number[] = [];
      for (let i = 0; i + pattern.length <= text.length; i++)
        if ([...text.slice(i, i + pattern.length)].sort().join("") === expected)
          out.push(i);
      return out;
    },
    ({ text, pattern }) => {
      const expected = [...pattern].sort().join("");
      for (let i = 0; i + pattern.length <= text.length; i++)
        if ([...text.slice(i, i + pattern.length)].sort().join("") === expected)
          return [i];
      return [];
    },
    (r) => ({ text: alphabet(r), pattern: r.word(r.int(1, 5)) }),
    { text: "ab".repeat(500), pattern: "ab" },
  ),
];
