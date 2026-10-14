import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";

class Heap<T> {
  private items: T[];
  private compare: (a: T, b: T) => number;
  constructor(compare: (a: T, b: T) => number, initial: readonly T[] = []) {
    this.compare = compare;
    this.items = [...initial];
    for (let i = Math.floor(this.items.length / 2) - 1; i >= 0; i--)
      this.sink(i);
  }
  get size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value: T) {
    this.items.push(value);
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.items[parent]!, this.items[i]!) <= 0) break;
      [this.items[parent], this.items[i]] = [
        this.items[i]!,
        this.items[parent]!,
      ];
      i = parent;
    }
  }
  pop(): T | undefined {
    if (!this.items.length) return undefined;
    const root = this.items[0]!,
      last = this.items.pop()!;
    if (this.items.length) {
      this.items[0] = last;
      this.sink(0);
    }
    return root;
  }
  private sink(start: number) {
    let i = start;
    for (;;) {
      let best = i;
      const left = i * 2 + 1,
        right = left + 1;
      if (
        left < this.items.length &&
        this.compare(this.items[left]!, this.items[best]!) < 0
      )
        best = left;
      if (
        right < this.items.length &&
        this.compare(this.items[right]!, this.items[best]!) < 0
      )
        best = right;
      if (best === i) break;
      [this.items[i], this.items[best]] = [this.items[best]!, this.items[i]!];
      i = best;
    }
  }
}
type Trie = { children: Map<string, Trie>; word: string | null };
const trie = (): Trie => ({ children: new Map(), word: null });
function insert(root: Trie, word: string) {
  let node = root;
  for (const c of word) {
    if (!node.children.has(c)) node.children.set(c, trie());
    node = node.children.get(c)!;
  }
  node.word = word;
}
function find(root: Trie, word: string): Trie | undefined {
  let node: Trie | undefined = root;
  for (const c of word) {
    node = node.children.get(c);
    if (!node) return undefined;
  }
  return node;
}
const integer = z.number().int().min(-1_000_000).max(1_000_000),
  values = z.array(integer).max(1000),
  nonempty = values.min(1),
  positive = z.number().int().min(1).max(1_000_000),
  word = z
    .string()
    .min(1)
    .max(20)
    .regex(/^[a-z]+$/),
  smallWord = z
    .string()
    .min(1)
    .max(8)
    .regex(/^[a-z]+$/),
  emptyWord = z
    .string()
    .max(20)
    .regex(/^[a-z]*$/);
const randomValues = (r: AuthorRandom, n = 20) =>
  Array.from({ length: r.int(0, n) }, () => r.int(-8, 8));
const trieSchema = z
  .object({
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("insert"), word }).strict(),
          z.object({ op: z.literal("search"), word: emptyWord }).strict(),
          z.object({ op: z.literal("startsWith"), prefix: emptyWord }).strict(),
        ]),
      )
      .max(500),
  })
  .strict();
const dictionarySchema = z
  .object({
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("addWord"), word: word.max(12) }).strict(),
          z
            .object({
              op: z.literal("search"),
              pattern: z
                .string()
                .max(12)
                .regex(/^[a-z.]*$/),
            })
            .strict(),
        ]),
      )
      .max(300),
  })
  .strict();
const boardSchema = z
  .object({
    board: z.array(z.array(z.string().regex(/^[a-z]$/)).max(6)).max(6),
    words: z.array(smallWord).max(100),
  })
  .strict()
  .refine((v) =>
    v.board.every((row) => row.length === (v.board[0]?.length ?? 0)),
  );
const kPosition = z.number().int().min(1).max(1000);
const selectionSchema = z
  .object({ values: nonempty, k: kPosition })
  .strict()
  .refine((v) => v.k <= v.values.length);
const point = z.tuple([
  z.number().int().min(-10000).max(10000),
  z.number().int().min(-10000).max(10000),
]);
const closestSchema = z
  .object({
    points: z.array(point).max(500),
    k: z.number().int().min(0).max(500),
  })
  .strict()
  .refine((v) => v.k <= v.points.length);
const distance = (p: readonly number[]) => p[0]! * p[0]! + p[1]! * p[1]!;
const twitterSchema = z
  .object({
    operations: z
      .array(
        z.union([
          z
            .object({
              op: z.literal("post"),
              user: z.number().int().min(0).max(100),
              tweet: z.number().int().min(0).max(1_000_000),
            })
            .strict(),
          z
            .object({
              op: z.literal("follow"),
              follower: z.number().int().min(0).max(100),
              followee: z.number().int().min(0).max(100),
            })
            .strict(),
          z
            .object({
              op: z.literal("unfollow"),
              follower: z.number().int().min(0).max(100),
              followee: z.number().int().min(0).max(100),
            })
            .strict(),
          z
            .object({
              op: z.literal("getFeed"),
              user: z.number().int().min(0).max(100),
            })
            .strict(),
        ]),
      )
      .max(300),
  })
  .strict()
  .refine((v) => {
    const ids = v.operations
      .filter((operation) => operation.op === "post")
      .map((operation) => operation.tweet);
    return new Set(ids).size === ids.length;
  }, "Unique posted tweet IDs required");
const scoreValues = z.array(z.number().int().min(0).max(10000)).min(1).max(500);
const scoreSchema = z
  .object({ first: scoreValues, second: scoreValues, k: kPosition })
  .strict()
  .refine((v) => v.first.length === v.second.length && v.k <= v.first.length);
function score(
  first: readonly number[],
  second: readonly number[],
  k: number,
  atMost = false,
) {
  const pairs = first
    .map((value, index) => ({ value, limit: second[index]! }))
    .sort((a, b) => b.limit - a.limit);
  const heap = new Heap<number>((a, b) => a - b);
  let sum = 0,
    best = 0;
  for (const pair of pairs) {
    heap.push(pair.value);
    sum += pair.value;
    if (heap.size > k) sum -= heap.pop()!;
    if (atMost || heap.size === k) best = Math.max(best, sum * pair.limit);
  }
  return best;
}
function thresholdScore(
  first: readonly number[],
  second: readonly number[],
  k: number,
) {
  let best = 0;
  for (const threshold of new Set(second)) {
    const candidates = first
      .filter((_, i) => second[i]! >= threshold)
      .sort((a, b) => b - a);
    if (candidates.length >= k)
      best = Math.max(
        best,
        candidates.slice(0, k).reduce((sum, n) => sum + n, 0) * threshold,
      );
  }
  return best;
}
const cpuSchema = z
  .object({
    tasks: z
      .array(
        z
          .object({
            enqueue: z.number().int().min(0).max(1_000_000),
            duration: positive,
          })
          .strict(),
      )
      .max(1000),
  })
  .strict();
const seatSchema = z
  .object({
    seats: z.number().int().min(1).max(1000),
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("reserve") }).strict(),
          z
            .object({
              op: z.literal("unreserve"),
              seat: z.number().int().min(1).max(1000),
            })
            .strict(),
        ]),
      )
      .max(1000),
  })
  .strict()
  .refine(({ seats, operations }) => {
    const taken = new Set<number>();
    for (const op of operations) {
      if (op.op === "unreserve") {
        if (op.seat > seats || !taken.delete(op.seat)) return false;
      } else {
        let seat = 1;
        while (taken.has(seat)) seat++;
        if (seat > seats) return false;
        taken.add(seat);
      }
    }
    return true;
  }, "Invalid reservation state");
const serversSchema = z
  .object({
    weights: z.array(positive).min(1).max(1000),
    tasks: z.array(positive).max(1000),
  })
  .strict();
function assignServers(
  weights: readonly number[],
  tasks: readonly number[],
  ignoreWeights = false,
) {
  const idle = new Heap<number>(
    (a, b) =>
      (ignoreWeights ? 0 : weights[a]! - weights[b]!) +
      (weights[a] === weights[b] || ignoreWeights ? a - b : 0),
    weights.map((_, i) => i),
  );
  const busy = new Heap<{ end: number; server: number }>(
    (a, b) => a.end - b.end || a.server - b.server,
  );
  let time = 0;
  return tasks.map((duration, i) => {
    time = Math.max(time, i);
    const release = () => {
      while (busy.size && busy.peek()!.end <= time)
        idle.push(busy.pop()!.server);
    };
    release();
    if (!idle.size) {
      time = busy.peek()!.end;
      release();
    }
    const server = idle.pop()!;
    busy.push({ end: time + duration, server });
    return server;
  });
}
const decimal = z
  .string()
  .min(1)
  .max(80)
  .regex(/^(?:0|[1-9][0-9]*)$/);
const compareDecimal = (a: string, b: string) =>
  a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
const happySchema = z
  .object({
    a: z.number().int().min(0).max(100),
    b: z.number().int().min(0).max(100),
    c: z.number().int().min(0).max(100),
  })
  .strict()
  .refine((v) => v.a + v.b + v.c <= 100);
const medianSchema = z
  .object({
    operations: z
      .array(
        z.union([
          z.object({ op: z.literal("add"), value: integer }).strict(),
          z.object({ op: z.literal("median") }).strict(),
        ]),
      )
      .max(1000),
  })
  .strict();
const performanceValues = z
  .array(z.number().int().min(1).max(10000))
  .min(1)
  .max(500);
const performanceSchema = z
  .object({
    speeds: performanceValues,
    efficiencies: performanceValues,
    k: kPosition,
  })
  .strict()
  .refine(
    (v) => v.speeds.length === v.efficiencies.length && v.k <= v.speeds.length,
  );
const ipoSchema = z
  .object({
    capital: z.number().int().min(0).max(1_000_000_000),
    profits: z.array(z.number().int().min(0).max(1_000_000)).max(1000),
    requirements: z.array(z.number().int().min(0).max(1_000_000_000)).max(1000),
    k: z.number().int().min(0).max(1000),
  })
  .strict()
  .refine((v) => v.profits.length === v.requirements.length);

export const triesHeapKits = [
  k(
    "implement-trie-prefix-tree",
    trieSchema,
    ({ operations }) => {
      const root = trie();
      return operations.map((op) => {
        if (op.op === "insert") {
          insert(root, op.word);
          return null;
        }
        if (op.op === "search") return find(root, op.word)?.word === op.word;
        return !!find(root, op.prefix);
      });
    },
    ({ operations }) => {
      const words = new Set<string>();
      return operations.map((op) => {
        if (op.op === "insert") {
          words.add(op.word);
          return null;
        }
        return op.op === "search"
          ? words.has(op.word)
          : op.prefix === "" ||
              [...words].some((word) => word.startsWith(op.prefix));
      });
    },
    ({ operations }) => {
      const words = new Set<string>();
      return operations.map((op) => {
        if (op.op === "insert") {
          words.add(op.word);
          return null;
        }
        const prefix = op.op === "search" ? op.word : op.prefix;
        return (
          prefix === "" || [...words].some((word) => word.startsWith(prefix))
        );
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, () => {
        const mode = r.int(0, 2);
        return mode === 0
          ? { op: "insert" as const, word: r.word(r.int(1, 8)) }
          : mode === 1
            ? { op: "search" as const, word: r.word(r.int(0, 8)) }
            : { op: "startsWith" as const, prefix: r.word(r.int(0, 4)) };
      }),
    }),
    {
      operations: Array.from({ length: 500 }, (_, i) =>
        i % 2
          ? { op: "startsWith" as const, prefix: "abcdefghij" }
          : {
              op: "insert" as const,
              word:
                "abcdefghij" + String.fromCharCode(97 + (i % 26)).repeat(10),
            },
      ),
    },
  ),
  k(
    "design-add-and-search-words-data-structure",
    dictionarySchema,
    ({ operations }) => {
      const root = trie();
      return operations.map((op) => {
        if (op.op === "addWord") {
          insert(root, op.word);
          return null;
        }
        const search = (node: Trie, i: number): boolean => {
          if (i === op.pattern.length) return node.word !== null;
          const c = op.pattern[i]!;
          if (c !== ".") {
            const next = node.children.get(c);
            return !!next && search(next, i + 1);
          }
          return [...node.children.values()].some((child) =>
            search(child, i + 1),
          );
        };
        return search(root, 0);
      });
    },
    ({ operations }) => {
      const stored = new Set<string>();
      return operations.map((op) => {
        if (op.op === "addWord") {
          stored.add(op.word);
          return null;
        }
        return [...stored].some(
          (word) =>
            word.length === op.pattern.length &&
            [...word].every(
              (c, i) => op.pattern[i] === "." || op.pattern[i] === c,
            ),
        );
      });
    },
    ({ operations }) => {
      const stored = new Set<string>();
      return operations.map((op) => {
        if (op.op === "addWord") {
          stored.add(op.word);
          return null;
        }
        const pattern = op.pattern.replaceAll(".", ".*");
        return [...stored].some((word) =>
          new RegExp("^" + pattern + "$").test(word),
        );
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, () =>
        r.int(0, 1)
          ? { op: "addWord" as const, word: r.word(r.int(1, 8)) }
          : {
              op: "search" as const,
              pattern: Array.from({ length: r.int(0, 8) }, () =>
                r.int(0, 2) ? r.word(1) : ".",
              ).join(""),
            },
      ),
    }),
    {
      operations: [
        ...Array.from({ length: 150 }, (_, i) => ({
          op: "addWord" as const,
          word: "abcdefghijk" + String.fromCharCode(97 + (i % 26)),
        })),
        ...Array.from({ length: 150 }, () => ({
          op: "search" as const,
          pattern: "............",
        })),
      ],
    },
  ),
  k(
    "extra-characters-in-a-string",
    z
      .object({
        text: z
          .string()
          .max(200)
          .regex(/^[a-z]*$/),
        dictionary: z.array(word).max(100),
      })
      .strict(),
    ({ text, dictionary }) => {
      const root = trie();
      for (const word of dictionary) insert(root, word);
      const dp = Array<number>(text.length + 1).fill(0);
      for (let i = text.length - 1; i >= 0; i--) {
        dp[i] = 1 + dp[i + 1]!;
        let node: Trie | undefined = root;
        for (let j = i; j < text.length; j++) {
          node = node.children.get(text[j]!);
          if (!node) break;
          if (node.word !== null) dp[i] = Math.min(dp[i]!, dp[j + 1]!);
        }
      }
      return dp[0]!;
    },
    ({ text, dictionary }) => {
      const set = new Set(dictionary),
        dp = Array<number>(text.length + 1).fill(Infinity);
      dp[0] = 0;
      for (let end = 1; end <= text.length; end++) {
        dp[end] = dp[end - 1]! + 1;
        for (let start = 0; start < end; start++)
          if (set.has(text.slice(start, end)))
            dp[end] = Math.min(dp[end]!, dp[start]!);
      }
      return dp.at(-1)!;
    },
    ({ text, dictionary }) => {
      let extras = 0;
      for (let i = 0; i < text.length;) {
        const options = dictionary
          .filter((word) => text.startsWith(word, i))
          .sort((a, b) => b.length - a.length);
        if (options.length) i += options[0]!.length;
        else {
          i++;
          extras++;
        }
      }
      return extras;
    },
    (r) => ({
      text: r.word(r.int(0, 25)),
      dictionary: Array.from({ length: r.int(0, 12) }, () =>
        r.word(r.int(1, 6)),
      ),
    }),
    { text: "abca".repeat(50), dictionary: ["abc", "ab", "ca"] },
  ),
  k(
    "word-search-ii",
    boardSchema,
    ({ board, words }) => {
      const root = trie();
      for (const word of words) insert(root, word);
      const found = new Set<string>(),
        rows = board.length,
        columns = board[0]?.length ?? 0,
        used = Array.from({ length: rows }, () =>
          Array<boolean>(columns).fill(false),
        );
      const visit = (row: number, column: number, parent: Trie) => {
        if (
          row < 0 ||
          column < 0 ||
          row >= rows ||
          column >= columns ||
          used[row]![column]
        )
          return;
        const node = parent.children.get(board[row]![column]!);
        if (!node) return;
        if (node.word !== null) {
          found.add(node.word);
          node.word = null;
        }
        used[row]![column] = true;
        visit(row + 1, column, node);
        visit(row - 1, column, node);
        visit(row, column + 1, node);
        visit(row, column - 1, node);
        used[row]![column] = false;
      };
      for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++)
          visit(row, column, root);
      return [...found];
    },
    ({ board, words }) => {
      const rows = board.length,
        columns = board[0]?.length ?? 0;
      const contains = (word: string) => {
        const seen = new Set<number>();
        const walk = (r: number, c: number, i: number): boolean => {
          if (
            r < 0 ||
            c < 0 ||
            r >= rows ||
            c >= columns ||
            seen.has(r * columns + c) ||
            board[r]![c] !== word[i]
          )
            return false;
          if (i === word.length - 1) return true;
          seen.add(r * columns + c);
          const yes =
            walk(r + 1, c, i + 1) ||
            walk(r - 1, c, i + 1) ||
            walk(r, c + 1, i + 1) ||
            walk(r, c - 1, i + 1);
          seen.delete(r * columns + c);
          return yes;
        };
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < columns; c++) if (walk(r, c, 0)) return true;
        return false;
      };
      return [...new Set(words)].filter(contains).sort();
    },
    ({ board, words }) => {
      const rows = board.length,
        columns = board[0]?.length ?? 0;
      const search = (word: string, r: number, c: number, i: number): boolean =>
        r >= 0 &&
        c >= 0 &&
        r < rows &&
        c < columns &&
        board[r]![c] === word[i] &&
        (i === word.length - 1 ||
          search(word, r + 1, c, i + 1) ||
          search(word, r - 1, c, i + 1) ||
          search(word, r, c + 1, i + 1) ||
          search(word, r, c - 1, i + 1));
      return [...new Set(words)]
        .filter((word) =>
          board.some((row, r) => row.some((_, c) => search(word, r, c, 0))),
        )
        .sort();
    },
    (r) => ({
      board: Array.from({ length: r.int(0, 3) }, () =>
        Array.from({ length: 3 }, () => r.word(1)),
      ),
      words: Array.from({ length: r.int(0, 12) }, () => r.word(r.int(1, 5))),
    }),
    {
      board: Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 6 }, (_, c) => "abcd"[(r + c) % 4]!),
      ),
      words: Array.from({ length: 100 }, (_, i) =>
        Array.from(
          { length: 4 },
          (_, j) => "abcd"[Math.floor(i / 4 ** j) % 4]!,
        ).join(""),
      ),
    },
  ),
  k(
    "kth-largest-element-in-a-stream",
    z
      .object({
        k: kPosition,
        initial: values.max(500),
        additions: values.max(500),
      })
      .strict(),
    ({ k, initial, additions }) => {
      const heap = new Heap<number>((a, b) => a - b);
      for (const value of initial) {
        heap.push(value);
        if (heap.size > k) heap.pop();
      }
      return additions.map((value) => {
        heap.push(value);
        if (heap.size > k) heap.pop();
        return heap.size === k ? heap.peek()! : null;
      });
    },
    ({ k, initial, additions }) => {
      const all = [...initial];
      return additions.map((value) => {
        all.push(value);
        const sorted = [...all].sort((a, b) => b - a);
        return sorted.length >= k ? sorted[k - 1]! : null;
      });
    },
    ({ k, initial, additions }) => {
      const set = new Set(initial);
      return additions.map((value) => {
        set.add(value);
        return [...set].sort((a, b) => b - a)[k - 1] ?? null;
      });
    },
    (r) => ({
      k: r.int(1, 20),
      initial: randomValues(r, 10),
      additions: randomValues(r, 20),
    }),
    {
      k: 250,
      initial: Array.from({ length: 500 }, (_, i) => i),
      additions: Array.from({ length: 500 }, (_, i) => 1000 - i),
    },
  ),
  k(
    "last-stone-weight",
    z.object({ stones: z.array(positive).max(500) }).strict(),
    ({ stones }) => {
      const heap = new Heap<number>((a, b) => b - a, stones);
      while (heap.size > 1) {
        const first = heap.pop()!,
          second = heap.pop()!;
        if (first !== second) heap.push(first - second);
      }
      return heap.pop() ?? 0;
    },
    ({ stones }) => {
      const pile = [...stones];
      while (pile.length > 1) {
        pile.sort((a, b) => a - b);
        const a = pile.pop()!,
          b = pile.pop()!;
        if (a !== b) pile.push(a - b);
      }
      return pile[0] ?? 0;
    },
    ({ stones }) =>
      stones.length
        ? Math.abs(2 * Math.max(...stones) - stones.reduce((a, b) => a + b, 0))
        : 0,
    (r) => ({
      stones: Array.from({ length: r.int(0, 24) }, () => r.int(1, 30)),
    }),
    { stones: Array.from({ length: 500 }, (_, i) => 1000000 - i) },
  ),
  k(
    "k-closest-points-to-origin",
    closestSchema,
    ({ points, k }) => {
      const heap = new Heap<number>(
        (a, b) => distance(points[b]!) - distance(points[a]!) || b - a,
      );
      points.forEach((_, i) => {
        heap.push(i);
        if (heap.size > k) heap.pop();
      });
      const result: number[] = [];
      while (heap.size) result.push(heap.pop()!);
      return result;
    },
    ({ points, k }) =>
      points
        .map((_, i) => i)
        .sort((a, b) => distance(points[a]!) - distance(points[b]!) || a - b)
        .slice(0, k),
    ({ points, k }) =>
      points
        .map((_, i) => i)
        .sort(
          (a, b) => Math.abs(points[a]![0]) - Math.abs(points[b]![0]) || a - b,
        )
        .slice(0, k),
    (r) => {
      const points = Array.from(
        { length: r.int(0, 25) },
        () => [r.int(-8, 8), r.int(-8, 8)] as [number, number],
      );
      return { points, k: r.int(0, points.length) };
    },
    {
      points: Array.from(
        { length: 500 },
        (_, i) => [i - 250, 250 - i] as [number, number],
      ),
      k: 250,
    },
  ),
  k(
    "kth-largest-element-in-an-array",
    selectionSchema,
    ({ values, k }) => {
      const heap = new Heap<number>((a, b) => a - b);
      for (const value of values) {
        heap.push(value);
        if (heap.size > k) heap.pop();
      }
      return heap.peek()!;
    },
    ({ values, k }) => [...values].sort((a, b) => b - a)[k - 1]!,
    ({ values, k }) =>
      [...new Set(values)].sort((a, b) => b - a)[k - 1] ?? null,
    (r) => {
      const values = randomValues(r);
      if (!values.length) values.push(0);
      return { values, k: r.int(1, values.length) };
    },
    { values: Array.from({ length: 1000 }, (_, i) => i % 17), k: 501 },
  ),
  k(
    "task-scheduler",
    z
      .object({
        tasks: z.array(z.string().regex(/^[A-Z]$/)).max(1000),
        cooldown: z.number().int().min(0).max(100),
      })
      .strict(),
    ({ tasks, cooldown }) => {
      const counts = new Map<string, number>();
      for (const label of tasks)
        counts.set(label, (counts.get(label) ?? 0) + 1);
      const heap = new Heap<{ count: number; label: string }>(
        (a, b) => b.count - a.count || a.label.localeCompare(b.label),
        [...counts].map(([label, count]) => ({ label, count })),
      );
      const waiting: {
        ready: number;
        entry: { count: number; label: string };
      }[] = [];
      let time = 0;
      while (heap.size || waiting.length) {
        if (!heap.size && waiting[0]!.ready > time) time = waiting[0]!.ready;
        while (waiting.length && waiting[0]!.ready <= time)
          heap.push(waiting.shift()!.entry);
        const entry = heap.pop()!;
        entry.count--;
        if (entry.count) waiting.push({ ready: time + cooldown + 1, entry });
        time++;
      }
      return time;
    },
    ({ tasks, cooldown }) => {
      if (!tasks.length) return 0;
      const counts = new Map<string, number>();
      for (const task of tasks) counts.set(task, (counts.get(task) ?? 0) + 1);
      const highest = Math.max(...counts.values()),
        ties = [...counts.values()].filter((n) => n === highest).length;
      return Math.max(tasks.length, (highest - 1) * (cooldown + 1) + ties);
    },
    ({ tasks, cooldown }) =>
      tasks.length
        ? Math.max(
            tasks.length,
            Math.max(
              ...[...new Set(tasks)].map(
                (label) => tasks.filter((t) => t === label).length,
              ),
            ) *
              (cooldown + 1),
          )
        : 0,
    (r) => ({
      tasks: Array.from({ length: r.int(0, 25) }, () => "ABCD"[r.int(0, 3)]!),
      cooldown: r.int(0, 6),
    }),
    { tasks: Array(1000).fill("A"), cooldown: 100 },
  ),
  k(
    "design-twitter",
    twitterSchema,
    ({ operations }) => {
      const follows = new Map<number, Set<number>>(),
        posts = new Map<number, { tweet: number; time: number }[]>();
      let time = 0;
      return operations.map((op) => {
        time++;
        if (op.op === "post") {
          const list = posts.get(op.user) ?? [];
          list.push({ tweet: op.tweet, time });
          posts.set(op.user, list);
          return null;
        }
        if (op.op === "follow" || op.op === "unfollow") {
          if (op.follower !== op.followee) {
            const set = follows.get(op.follower) ?? new Set<number>();
            if (op.op === "follow") set.add(op.followee);
            else set.delete(op.followee);
            follows.set(op.follower, set);
          }
          return null;
        }
        const users = new Set([op.user, ...(follows.get(op.user) ?? [])]);
        const initial: {
          user: number;
          index: number;
          tweet: number;
          time: number;
        }[] = [];
        for (const user of users) {
          const list = posts.get(user);
          if (list?.length) {
            const index = list.length - 1;
            initial.push({ user, index, ...list[index]! });
          }
        }
        const heap = new Heap<(typeof initial)[number]>(
            (a, b) => b.time - a.time,
            initial,
          ),
          feed: number[] = [];
        while (heap.size && feed.length < 10) {
          const entry = heap.pop()!;
          feed.push(entry.tweet);
          if (entry.index > 0)
            heap.push({
              user: entry.user,
              index: entry.index - 1,
              ...posts.get(entry.user)![entry.index - 1]!,
            });
        }
        return feed;
      });
    },
    ({ operations }) => {
      const follows = new Map<number, Set<number>>(),
        log: { user: number; tweet: number }[] = [];
      return operations.map((op) => {
        if (op.op === "post") {
          log.push({ user: op.user, tweet: op.tweet });
          return null;
        }
        if (op.op === "follow" || op.op === "unfollow") {
          const set = follows.get(op.follower) ?? new Set<number>();
          if (op.follower !== op.followee) {
            if (op.op === "follow") set.add(op.followee);
            else set.delete(op.followee);
          }
          follows.set(op.follower, set);
          return null;
        }
        return [...log]
          .reverse()
          .filter(
            (post) =>
              post.user === op.user || follows.get(op.user)?.has(post.user),
          )
          .slice(0, 10)
          .map((post) => post.tweet);
      });
    },
    ({ operations }) => {
      const follows = new Map<number, Set<number>>(),
        log: { user: number; tweet: number }[] = [];
      return operations.map((op) => {
        if (op.op === "post") {
          log.push({ user: op.user, tweet: op.tweet });
          return null;
        }
        if (op.op === "follow" || op.op === "unfollow") {
          const set = follows.get(op.follower) ?? new Set<number>();
          if (op.op === "follow") set.add(op.followee);
          else set.delete(op.followee);
          follows.set(op.follower, set);
          return null;
        }
        return [...log]
          .reverse()
          .filter((post) => follows.get(op.user)?.has(post.user))
          .slice(0, 10)
          .map((post) => post.tweet);
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, (_, i) => {
        const mode = r.int(0, 3),
          user = r.int(0, 4);
        return mode === 0
          ? { op: "post" as const, user, tweet: i }
          : mode === 1
            ? { op: "getFeed" as const, user }
            : {
                op: mode === 2 ? ("follow" as const) : ("unfollow" as const),
                follower: user,
                followee: r.int(0, 4),
              };
      }),
    }),
    {
      operations: [
        ...Array.from({ length: 150 }, (_, i) => ({
          op: "post" as const,
          user: i % 5,
          tweet: i,
        })),
        { op: "follow" as const, follower: 0, followee: 1 },
        { op: "follow" as const, follower: 0, followee: 2 },
        ...Array.from({ length: 148 }, () => ({
          op: "getFeed" as const,
          user: 0,
        })),
      ],
    },
  ),
  k(
    "minimize-deviation-in-array",
    z.object({ values: z.array(positive).min(1).max(500) }).strict(),
    ({ values }) => {
      const normalized = values.map((n) => (n % 2 ? n * 2 : n)),
        heap = new Heap<number>((a, b) => b - a, normalized);
      let low = Math.min(...normalized),
        best = Infinity;
      while (heap.size) {
        const maximum = heap.pop()!;
        best = Math.min(best, maximum - low);
        if (maximum % 2) break;
        const next = maximum / 2;
        low = Math.min(low, next);
        heap.push(next);
      }
      return best;
    },
    ({ values }) => {
      const records: { value: number; list: number }[] = [];
      values.forEach((v, list) => {
        let value = v % 2 ? v * 2 : v;
        for (;;) {
          records.push({ value, list });
          if (value % 2) break;
          value /= 2;
        }
      });
      records.sort((a, b) => a.value - b.value);
      const counts = Array<number>(values.length).fill(0);
      let left = 0,
        covered = 0,
        best = Infinity;
      for (let right = 0; right < records.length; right++) {
        const entry = records[right]!;
        if (counts[entry.list] === 0) covered++;
        counts[entry.list] = counts[entry.list]! + 1;
        while (covered === values.length) {
          best = Math.min(best, entry.value - records[left]!.value);
          const list = records[left++]!.list;
          counts[list] = counts[list]! - 1;
          if (counts[list] === 0) covered--;
        }
      }
      return best;
    },
    ({ values }) => {
      const normalized = values.map((n) => (n % 2 ? n * 2 : n));
      return Math.max(...normalized) - Math.min(...normalized);
    },
    (r) => ({
      values: Array.from({ length: r.int(1, 20) }, () => r.int(1, 100)),
    }),
    { values: Array.from({ length: 500 }, (_, i) => 2 ** (i % 20)) },
  ),
  k(
    "maximum-subsequence-score",
    scoreSchema,
    ({ first, second, k }) => score(first, second, k),
    ({ first, second, k }) => thresholdScore(first, second, k),
    ({ first, second, k }) => {
      const selected = first
        .map((_, i) => i)
        .sort((a, b) => first[b]! - first[a]!)
        .slice(0, k);
      return (
        selected.reduce((sum, i) => sum + first[i]!, 0) *
        Math.min(...selected.map((i) => second[i]!))
      );
    },
    (r) => {
      const n = r.int(1, 20);
      return {
        first: Array.from({ length: n }, () => r.int(0, 20)),
        second: Array.from({ length: n }, () => r.int(0, 20)),
        k: r.int(1, n),
      };
    },
    {
      first: Array(500).fill(10000),
      second: Array.from({ length: 500 }, (_, i) => 10000 - i),
      k: 250,
    },
  ),
  k(
    "single-threaded-cpu",
    cpuSchema,
    ({ tasks }) => {
      const arrivals = tasks
          .map((task, id) => ({ ...task, id }))
          .sort((a, b) => a.enqueue - b.enqueue || a.id - b.id),
        ready = new Heap<(typeof arrivals)[number]>(
          (a, b) => a.duration - b.duration || a.id - b.id,
        ),
        order: number[] = [];
      let time = 0,
        index = 0;
      while (index < arrivals.length || ready.size) {
        if (!ready.size) time = Math.max(time, arrivals[index]!.enqueue);
        while (index < arrivals.length && arrivals[index]!.enqueue <= time)
          ready.push(arrivals[index++]!);
        const task = ready.pop()!;
        order.push(task.id);
        time += task.duration;
      }
      return order;
    },
    ({ tasks }) => {
      const remaining = new Set(tasks.map((_, i) => i)),
        result: number[] = [];
      let time = 0;
      while (remaining.size) {
        let available = [...remaining].filter((i) => tasks[i]!.enqueue <= time);
        if (!available.length) {
          time = Math.min(...[...remaining].map((i) => tasks[i]!.enqueue));
          available = [...remaining].filter((i) => tasks[i]!.enqueue <= time);
        }
        available.sort(
          (a, b) => tasks[a]!.duration - tasks[b]!.duration || a - b,
        );
        const chosen = available[0]!;
        result.push(chosen);
        time += tasks[chosen]!.duration;
        remaining.delete(chosen);
      }
      return result;
    },
    ({ tasks }) =>
      tasks
        .map((_, i) => i)
        .sort((a, b) => tasks[a]!.duration - tasks[b]!.duration || a - b),
    (r) => ({
      tasks: Array.from({ length: r.int(0, 24) }, () => ({
        enqueue: r.int(0, 20),
        duration: r.int(1, 10),
      })),
    }),
    {
      tasks: Array.from({ length: 1000 }, (_, i) => ({
        enqueue: i % 71,
        duration: 1000 - i,
      })),
    },
  ),
  k(
    "seat-reservation-manager",
    seatSchema,
    ({ operations }) => {
      const returned = new Heap<number>((a, b) => a - b);
      let next = 1;
      return operations.map((op) => {
        if (op.op === "unreserve") {
          returned.push(op.seat);
          return null;
        }
        return returned.size ? returned.pop()! : next++;
      });
    },
    ({ seats, operations }) => {
      const reserved = Array<boolean>(seats + 1).fill(false);
      return operations.map((op) => {
        if (op.op === "unreserve") {
          reserved[op.seat] = false;
          return null;
        }
        for (let i = 1; i <= seats; i++)
          if (!reserved[i]) {
            reserved[i] = true;
            return i;
          }
        throw Error("Invalid state");
      });
    },
    ({ operations }) => {
      const returned: number[] = [];
      let next = 1;
      return operations.map((op) => {
        if (op.op === "unreserve") {
          returned.push(op.seat);
          return null;
        }
        if (!returned.length) return next++;
        const largest = Math.max(...returned);
        returned.splice(returned.indexOf(largest), 1);
        return largest;
      });
    },
    (r) => {
      const seats = r.int(1, 8),
        taken = new Set<number>(),
        operations: z.infer<typeof seatSchema>["operations"] = [];
      for (let i = 0, n = r.int(0, 30); i < n; i++) {
        if (taken.size < seats && (!taken.size || r.int(0, 1))) {
          let seat = 1;
          while (taken.has(seat)) seat++;
          taken.add(seat);
          operations.push({ op: "reserve" });
        } else {
          const seat = [...taken][r.int(0, taken.size - 1)]!;
          taken.delete(seat);
          operations.push({ op: "unreserve", seat });
        }
      }
      return { seats, operations };
    },
    {
      seats: 300,
      operations: [
        ...Array.from({ length: 300 }, () => ({ op: "reserve" as const })),
        ...Array.from({ length: 300 }, (_, i) => ({
          op: "unreserve" as const,
          seat: 300 - i,
        })),
        ...Array.from({ length: 300 }, () => ({ op: "reserve" as const })),
      ],
    },
  ),
  k(
    "process-tasks-using-servers",
    serversSchema,
    ({ weights, tasks }) => assignServers(weights, tasks),
    ({ weights, tasks }) => {
      const freeAt = Array<number>(weights.length).fill(0);
      let time = 0;
      return tasks.map((duration, i) => {
        time = Math.max(time, i);
        if (!freeAt.some((end) => end <= time)) time = Math.min(...freeAt);
        let best = -1;
        for (let server = 0; server < weights.length; server++)
          if (
            freeAt[server]! <= time &&
            (best < 0 ||
              weights[server]! < weights[best]! ||
              (weights[server] === weights[best] && server < best))
          )
            best = server;
        freeAt[best] = time + duration;
        return best;
      });
    },
    ({ weights, tasks }) => assignServers(weights, tasks, true),
    (r) => ({
      weights: Array.from({ length: r.int(1, 10) }, () => r.int(1, 8)),
      tasks: Array.from({ length: r.int(0, 30) }, () => r.int(1, 15)),
    }),
    {
      weights: Array.from({ length: 1000 }, (_, i) => 1000 - i),
      tasks: Array(1000).fill(1000000),
    },
  ),
  k(
    "find-the-kth-largest-integer-in-the-array",
    z
      .object({
        numbers: z.array(decimal).min(1).max(500),
        k: z.number().int().min(1).max(500),
      })
      .strict()
      .refine((v) => v.k <= v.numbers.length),
    ({ numbers, k }) => {
      const heap = new Heap<string>(compareDecimal);
      for (const number of numbers) {
        heap.push(number);
        if (heap.size > k) heap.pop();
      }
      return heap.peek()!;
    },
    ({ numbers, k }) =>
      [...numbers].sort((a, b) =>
        BigInt(a) > BigInt(b) ? -1 : BigInt(a) < BigInt(b) ? 1 : 0,
      )[k - 1]!,
    ({ numbers, k }) => [...numbers].sort().reverse()[k - 1]!,
    (r) => {
      const numbers = Array.from({ length: r.int(1, 20) }, () =>
        String(r.int(0, 999999)),
      );
      return { numbers, k: r.int(1, numbers.length) };
    },
    {
      numbers: Array.from(
        { length: 500 },
        (_, i) => "9".repeat(77) + String(i).padStart(3, "0"),
      ),
      k: 250,
    },
  ),
  k(
    "reorganize-string",
    z
      .object({
        text: z
          .string()
          .max(200)
          .regex(/^[a-z]*$/),
      })
      .strict(),
    ({ text }) => {
      const counts = new Map<string, number>();
      for (const c of text) counts.set(c, (counts.get(c) ?? 0) + 1);
      const heap = new Heap<{ letter: string; count: number }>(
        (a, b) => b.count - a.count || a.letter.localeCompare(b.letter),
        [...counts].map(([letter, count]) => ({ letter, count })),
      );
      let previous: { letter: string; count: number } | null = null,
        result = "";
      while (heap.size) {
        const entry = heap.pop()!;
        result += entry.letter;
        entry.count--;
        if (previous?.count) heap.push(previous);
        previous = entry;
      }
      return previous?.count ? "" : result;
    },
    ({ text }) => {
      const counts = new Map<string, number>();
      for (const c of text) counts.set(c, (counts.get(c) ?? 0) + 1);
      const ordered = [...counts].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      );
      if ((ordered[0]?.[1] ?? 0) > Math.ceil(text.length / 2)) return "";
      const result = Array<string>(text.length);
      let position = 0;
      for (const [letter, count] of ordered)
        for (let i = 0; i < count; i++) {
          if (position >= text.length) position = 1;
          result[position] = letter;
          position += 2;
        }
      return result.join("");
    },
    ({ text }) => [...text].sort().join(""),
    (r) => ({ text: r.word(r.int(0, 30)) }),
    { text: "a".repeat(100) + "b".repeat(100) },
  ),
  k(
    "longest-happy-string",
    happySchema,
    ({ a, b, c }) => {
      const heap = new Heap<{ letter: string; count: number }>(
        (a, b) => b.count - a.count || a.letter.localeCompare(b.letter),
        [
          { letter: "a", count: a },
          { letter: "b", count: b },
          { letter: "c", count: c },
        ].filter((v) => v.count),
      );
      let result = "";
      while (heap.size) {
        const first = heap.pop()!;
        if (result.endsWith(first.letter.repeat(2))) {
          if (!heap.size) break;
          const second = heap.pop()!;
          result += second.letter;
          if (--second.count) heap.push(second);
          heap.push(first);
        } else {
          result += first.letter;
          if (--first.count) heap.push(first);
        }
      }
      return result;
    },
    ({ a, b, c }) => {
      const memo = new Map<string, number>();
      const best = (
        x: number,
        y: number,
        z: number,
        last: number,
        run: number,
      ): number => {
        const key = [x, y, z, last, run].join(","),
          cached = memo.get(key);
        if (cached !== undefined) return cached;
        let length = 0;
        const counts = [x, y, z];
        for (let letter = 0; letter < 3; letter++)
          if (counts[letter] && !(letter === last && run === 2)) {
            const next = [...counts];
            next[letter]!--;
            length = Math.max(
              length,
              1 +
                best(
                  next[0]!,
                  next[1]!,
                  next[2]!,
                  letter,
                  letter === last ? run + 1 : 1,
                ),
            );
          }
        memo.set(key, length);
        return length;
      };
      let counts = [a, b, c],
        last = -1,
        run = 0,
        result = "",
        remaining = best(a, b, c, -1, 0);
      while (remaining) {
        for (let letter = 0; letter < 3; letter++)
          if (counts[letter] && !(letter === last && run === 2)) {
            const next = [...counts];
            next[letter]!--;
            const nextRun = letter === last ? run + 1 : 1;
            if (
              1 + best(next[0]!, next[1]!, next[2]!, letter, nextRun) ===
              remaining
            ) {
              result += "abc"[letter];
              counts = next;
              last = letter;
              run = nextRun;
              remaining--;
              break;
            }
          }
      }
      return result;
    },
    ({ a, b, c }) => "a".repeat(a) + "b".repeat(b) + "c".repeat(c),
    (r) => ({ a: r.int(0, 6), b: r.int(0, 6), c: r.int(0, 6) }),
    { a: 33, b: 33, c: 34 },
  ),
  k(
    "car-pooling",
    z
      .object({
        trips: z
          .array(
            z
              .object({
                passengers: positive,
                start: z.number().int().min(0).max(999999),
                end: z.number().int().min(1).max(1000000),
              })
              .strict()
              .refine((t) => t.start < t.end),
          )
          .max(1000),
        capacity: z.number().int().min(0).max(1_000_000_000),
      })
      .strict(),
    ({ trips, capacity }) => {
      const deltas = new Map<number, number>();
      for (const trip of trips) {
        deltas.set(trip.start, (deltas.get(trip.start) ?? 0) + trip.passengers);
        deltas.set(trip.end, (deltas.get(trip.end) ?? 0) - trip.passengers);
      }
      let passengers = 0;
      for (const position of [...deltas.keys()].sort((a, b) => a - b)) {
        passengers += deltas.get(position)!;
        if (passengers > capacity) return false;
      }
      return true;
    },
    ({ trips, capacity }) =>
      [...new Set(trips.map((t) => t.start))].every(
        (position) =>
          trips.reduce(
            (sum, t) =>
              sum +
              (t.start <= position && position < t.end ? t.passengers : 0),
            0,
          ) <= capacity,
      ),
    ({ trips, capacity }) => {
      const events = trips
        .flatMap((t) => [
          { position: t.start, change: t.passengers },
          { position: t.end, change: -t.passengers },
        ])
        .sort((a, b) => a.position - b.position || b.change - a.change);
      let load = 0;
      for (const event of events) {
        load += event.change;
        if (load > capacity) return false;
      }
      return true;
    },
    (r) => ({
      trips: Array.from({ length: r.int(0, 20) }, () => {
        const start = r.int(0, 20);
        return { passengers: r.int(1, 6), start, end: r.int(start + 1, 25) };
      }),
      capacity: r.int(0, 30),
    }),
    {
      trips: Array.from({ length: 1000 }, (_, i) => ({
        passengers: 1000000,
        start: i,
        end: i + 1,
      })),
      capacity: 1000000,
    },
  ),
  k(
    "find-median-from-data-stream",
    medianSchema,
    ({ operations }) => {
      const lower = new Heap<number>((a, b) => b - a),
        upper = new Heap<number>((a, b) => a - b);
      return operations.map((op) => {
        if (op.op === "add") {
          if (!lower.size || op.value <= lower.peek()!) lower.push(op.value);
          else upper.push(op.value);
          if (lower.size > upper.size + 1) upper.push(lower.pop()!);
          if (upper.size > lower.size) lower.push(upper.pop()!);
          return null;
        }
        if (!lower.size) return null;
        if (lower.size > upper.size)
          return { numerator: lower.peek()!, denominator: 1 };
        const sum = lower.peek()! + upper.peek()!;
        return sum % 2
          ? { numerator: sum, denominator: 2 }
          : { numerator: sum / 2, denominator: 1 };
      });
    },
    ({ operations }) => {
      const all: number[] = [];
      return operations.map((op) => {
        if (op.op === "add") {
          all.push(op.value);
          return null;
        }
        if (!all.length) return null;
        const sorted = [...all].sort((a, b) => a - b),
          middle = Math.floor(sorted.length / 2);
        if (sorted.length % 2)
          return { numerator: sorted[middle]!, denominator: 1 };
        const numerator = sorted[middle - 1]! + sorted[middle]!;
        return {
          numerator: numerator % 2 === 0 ? numerator / 2 : numerator,
          denominator: numerator % 2 === 0 ? 1 : 2,
        };
      });
    },
    ({ operations }) => {
      const all: number[] = [];
      return operations.map((op) => {
        if (op.op === "add") {
          all.push(op.value);
          return null;
        }
        if (!all.length) return null;
        const sorted = [...all].sort((a, b) => a - b);
        return {
          numerator: sorted[Math.floor((sorted.length - 1) / 2)]!,
          denominator: 1,
        };
      });
    },
    (r) => ({
      operations: Array.from({ length: r.int(0, 30) }, () =>
        r.int(0, 2)
          ? { op: "add" as const, value: r.int(-10, 10) }
          : { op: "median" as const },
      ),
    }),
    {
      operations: Array.from({ length: 500 }, (_, i) => [
        { op: "add" as const, value: i % 2 ? 1000000 : -1000000 },
        { op: "median" as const },
      ]).flat(),
    },
  ),
  k(
    "maximum-performance-of-a-team",
    performanceSchema,
    ({ speeds, efficiencies, k }) =>
      score(speeds, efficiencies, k, true) % 1000000007,
    ({ speeds, efficiencies, k }) => {
      let maximum = 0;
      for (const limit of new Set(efficiencies)) {
        const eligible = speeds
          .filter((_, i) => efficiencies[i]! >= limit)
          .sort((a, b) => b - a)
          .slice(0, k);
        maximum = Math.max(
          maximum,
          eligible.reduce((sum, n) => sum + n, 0) * limit,
        );
      }
      return maximum % 1000000007;
    },
    ({ speeds, efficiencies, k }) => {
      const ids = speeds
        .map((_, i) => i)
        .sort((a, b) => speeds[b]! - speeds[a]!)
        .slice(0, k);
      return (
        (ids.reduce((sum, i) => sum + speeds[i]!, 0) *
          Math.min(...ids.map((i) => efficiencies[i]!))) %
        1000000007
      );
    },
    (r) => {
      const n = r.int(1, 20);
      return {
        speeds: Array.from({ length: n }, () => r.int(1, 20)),
        efficiencies: Array.from({ length: n }, () => r.int(1, 20)),
        k: r.int(1, n),
      };
    },
    {
      speeds: Array(500).fill(10000),
      efficiencies: Array(500).fill(10000),
      k: 500,
    },
  ),
  k(
    "ipo",
    ipoSchema,
    ({ capital, profits, requirements, k }) => {
      const ordered = profits
          .map((profit, i) => ({ profit, requirement: requirements[i]! }))
          .sort((a, b) => a.requirement - b.requirement),
        heap = new Heap<number>((a, b) => b - a);
      let current = capital,
        index = 0;
      for (let step = 0; step < k; step++) {
        while (index < ordered.length && ordered[index]!.requirement <= current)
          heap.push(ordered[index++]!.profit);
        if (!heap.size) break;
        current += heap.pop()!;
      }
      return current;
    },
    ({ capital, profits, requirements, k }) => {
      let current = capital;
      const used = new Set<number>();
      for (let step = 0; step < k; step++) {
        let chosen = -1;
        for (let i = 0; i < profits.length; i++)
          if (
            !used.has(i) &&
            requirements[i]! <= current &&
            (chosen < 0 || profits[i]! > profits[chosen]!)
          )
            chosen = i;
        if (chosen < 0) break;
        used.add(chosen);
        current += profits[chosen]!;
      }
      return current;
    },
    ({ capital, profits, requirements, k }) => {
      let current = capital;
      const used = new Set<number>();
      for (let step = 0; step < k; step++) {
        const chosen = requirements
          .map((_, i) => i)
          .filter((i) => !used.has(i) && requirements[i]! <= current)
          .sort((a, b) => requirements[a]! - requirements[b]! || a - b)[0];
        if (chosen === undefined) break;
        used.add(chosen);
        current += profits[chosen]!;
      }
      return current;
    },
    (r) => {
      const n = r.int(0, 20);
      return {
        capital: r.int(0, 15),
        profits: Array.from({ length: n }, () => r.int(0, 20)),
        requirements: Array.from({ length: n }, () => r.int(0, 40)),
        k: r.int(0, 25),
      };
    },
    {
      capital: 0,
      profits: Array(1000).fill(1000000),
      requirements: Array.from({ length: 1000 }, (_, i) => i * 1000000),
      k: 1000,
    },
  ),
];
