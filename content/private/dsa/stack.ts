import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";

// Author-owned functions only. References and oracles never execute learner code.
const integer = z.number().int().min(-1_000_000).max(1_000_000);
const values = z.array(integer).max(1000);
const letters = z
  .string()
  .max(1000)
  .regex(/^[a-z]*$/);
const canonicalNumber = /^(?:0|-?[1-9][0-9]*)$/;
const scoreToken = z
  .string()
  .max(5)
  .refine((s) => canonicalNumber.test(s) && Math.abs(Number(s)) <= 1000);
const push = z.object({ op: z.literal("push"), value: integer }).strict();
const pop = z.object({ op: z.literal("pop") }).strict();
const top = z.object({ op: z.literal("top") }).strict();
const minimum = z.object({ op: z.literal("min") }).strict();
const empty = z.object({ op: z.literal("empty") }).strict();
const stackSchema = z
  .object({ operations: z.array(z.union([push, pop, top, empty])).max(1000) })
  .strict();
const minSchema = z
  .object({ operations: z.array(z.union([push, pop, top, minimum])).max(1000) })
  .strict();
const freqSchema = z
  .object({ operations: z.array(z.union([push, pop])).max(1000) })
  .strict();
const randomValues = (r: AuthorRandom, limit = 16) =>
  Array.from({ length: r.int(0, limit) }, () => r.int(-5, 5));
const operations = (r: AuthorRandom, queries: readonly string[]) =>
  Array.from({ length: r.int(0, 28) }, () => {
    const op = ["push", ...queries][r.int(0, queries.length)]!;
    return op === "push"
      ? { op: "push" as const, value: r.int(-5, 5) }
      : { op };
  });
function validRounds(rounds: string[]) {
  const scores: number[] = [];
  for (const s of rounds) {
    if (s === "C") {
      if (!scores.length) return false;
      scores.pop();
    } else if (s === "D" || s === "+") {
      if (scores.length < (s === "+" ? 2 : 1)) return false;
      const next =
        s === "D" ? scores.at(-1)! * 2 : scores.at(-1)! + scores.at(-2)!;
      if (Math.abs(next) > 1_000_000) return false;
      scores.push(next);
    } else scores.push(Number(s));
  }
  return true;
}
const roundsSchema = z
  .object({
    rounds: z.array(z.union([scoreToken, z.enum(["C", "D", "+"])])).max(1000),
  })
  .strict()
  .refine((v) => validRounds(v.rounds), "Invalid score state or derived bound");
function validPostfix(tokens: string[]) {
  const pending: number[] = [];
  for (const token of tokens) {
    if (canonicalNumber.test(token)) pending.push(Number(token));
    else {
      if (pending.length < 2) return false;
      const b = pending.pop()!,
        a = pending.pop()!;
      if (token === "/" && b === 0) return false;
      const c =
        token === "+"
          ? a + b
          : token === "-"
            ? a - b
            : token === "*"
              ? a * b
              : Math.trunc(a / b);
      if (!Number.isSafeInteger(c) || Math.abs(c) > 1_000_000_000) return false;
      pending.push(c);
    }
  }
  return pending.length === 1;
}
const postfixSchema = z
  .object({
    tokens: z
      .array(z.union([scoreToken, z.enum(["+", "-", "*", "/"])]))
      .min(1)
      .max(199),
  })
  .strict()
  .refine(
    (v) => validPostfix(v.tokens),
    "Invalid postfix state or intermediate bound",
  );
function validEncoding(encoded: string) {
  let cursor = 0;
  function length(depth: number): number {
    if (depth > 10) throw Error("depth");
    let size = 0,
      pieces = 0;
    while (cursor < encoded.length && encoded[cursor] !== "]") {
      const c = encoded[cursor]!;
      if (/[a-z]/.test(c)) {
        size++;
        cursor++;
      } else if (/[1-9]/.test(c)) {
        const start = cursor;
        while (cursor < encoded.length && /[0-9]/.test(encoded[cursor]!))
          cursor++;
        const count = Number(encoded.slice(start, cursor));
        if (count > 20 || encoded[cursor++] !== "[") throw Error("count");
        const child = length(depth + 1);
        if (encoded[cursor++] !== "]") throw Error("close");
        size += count * child;
      } else throw Error("character");
      pieces++;
      if (size > 1000) throw Error("length");
    }
    if (depth > 0 && !pieces) throw Error("empty group");
    return size;
  }
  try {
    length(0);
    return cursor === encoded.length;
  } catch {
    return false;
  }
}
const encodingSchema = z
  .object({
    encoded: z
      .string()
      .max(1000)
      .regex(/^[a-z0-9\[\]]*$/),
  })
  .strict()
  .refine(
    (v) => validEncoding(v.encoded),
    "Invalid grammar, nesting or decoded length",
  );
const trimZeros = (s: string) => s.replace(/^0+/, "") || "0";

export const stackKits = [
  k(
    "valid-parentheses",
    z
      .object({
        text: z
          .string()
          .max(1000)
          .regex(/^[()[\]{}]*$/),
      })
      .strict(),
    ({ text }) => {
      const pending: string[] = [];
      const match: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      for (const c of text) {
        if ("([{".includes(c)) pending.push(c);
        else if (pending.pop() !== match[c]) return false;
      }
      return pending.length === 0;
    },
    ({ text }) => {
      let reduced = text;
      for (;;) {
        const next = reduced.replace(/\(\)|\[\]|\{\}/g, "");
        if (next === reduced) return !next;
        reduced = next;
      }
    },
    ({ text }) => {
      const counts = new Map<string, number>();
      const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      for (const c of text) {
        const key = pairs[c] ?? c;
        const n = (counts.get(key) ?? 0) + (pairs[c] ? -1 : 1);
        if (n < 0) return false;
        counts.set(key, n);
      }
      return [...counts.values()].every((n) => n === 0);
    },
    (r) => ({
      text: Array.from(
        { length: r.int(0, 24) },
        () => "()[]{}"[r.int(0, 5)]!,
      ).join(""),
    }),
    { text: "(".repeat(500) + ")".repeat(500) },
  ),
  k(
    "baseball-game",
    roundsSchema,
    ({ rounds }) => {
      const active: number[] = [];
      let sum = 0;
      for (const token of rounds) {
        if (token === "C") sum -= active.pop()!;
        else {
          const next =
            token === "D"
              ? active.at(-1)! * 2
              : token === "+"
                ? active.at(-1)! + active.at(-2)!
                : Number(token);
          active.push(next);
          sum += next;
        }
      }
      return sum;
    },
    ({ rounds }) => {
      const ledger: { score: number; active: boolean }[] = [];
      for (const token of rounds) {
        const live = ledger.filter((entry) => entry.active);
        if (token === "C") live.at(-1)!.active = false;
        else if (token === "D")
          ledger.push({ score: live.at(-1)!.score * 2, active: true });
        else if (token === "+")
          ledger.push({
            score: live.at(-1)!.score + live.at(-2)!.score,
            active: true,
          });
        else ledger.push({ score: Number(token), active: true });
      }
      return ledger.reduce(
        (sum, entry) => sum + (entry.active ? entry.score : 0),
        0,
      );
    },
    ({ rounds }) => {
      const scores: number[] = [];
      for (const token of rounds)
        if (token === "C") scores.pop();
        else
          scores.push(
            token === "D"
              ? scores.at(-1)! + 2
              : token === "+"
                ? scores.at(-1)! + scores.at(-2)!
                : Number(token),
          );
      return scores.reduce((a, b) => a + b, 0);
    },
    (r) => {
      const rounds: string[] = [],
        active: number[] = [];
      for (let i = 0, n = r.int(0, 28); i < n; i++) {
        const mode = r.int(0, 3);
        if (mode === 1 && active.length) {
          rounds.push("C");
          active.pop();
        } else if (
          mode === 2 &&
          active.length &&
          Math.abs(active.at(-1)! * 2) <= 1_000_000
        ) {
          rounds.push("D");
          active.push(active.at(-1)! * 2);
        } else if (
          mode === 3 &&
          active.length > 1 &&
          Math.abs(active.at(-1)! + active.at(-2)!) <= 1_000_000
        ) {
          rounds.push("+");
          active.push(active.at(-1)! + active.at(-2)!);
        } else {
          const value = r.int(-8, 8);
          rounds.push(String(value));
          active.push(value);
        }
      }
      return { rounds };
    },
    { rounds: Array.from({ length: 250 }, () => ["7", "D", "+", "C"]).flat() },
  ),
  k(
    "implement-stack-using-queues",
    stackSchema,
    ({ operations }) => {
      // Linked FIFO queue: rotate on push; no array pop or back read.
      type Node = { value: number; next: Node | null };
      let front: Node | null = null,
        back: Node | null = null,
        size = 0;
      const enqueue = (value: number) => {
        const node: Node = { value, next: null };
        if (back) back.next = node;
        else front = node;
        back = node;
        size++;
      };
      const dequeue = () => {
        if (!front) return null;
        const value = front.value;
        front = front.next;
        size--;
        if (!front) back = null;
        return value;
      };
      return operations.map((operation) => {
        if (operation.op === "push") {
          const earlier = size;
          enqueue(operation.value);
          for (let i = 0; i < earlier; i++) enqueue(dequeue()!);
          return null;
        }
        if (operation.op === "pop") return dequeue();
        if (operation.op === "top") return front?.value ?? null;
        return size === 0;
      });
    },
    ({ operations }) => {
      const stored: number[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          stored.push(operation.value);
          return null;
        }
        if (operation.op === "pop") return stored.pop() ?? null;
        if (operation.op === "top") return stored.at(-1) ?? null;
        return stored.length === 0;
      });
    },
    ({ operations }) => {
      const fifo: number[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          fifo.push(operation.value);
          return null;
        }
        if (operation.op === "pop") return fifo.shift() ?? null;
        if (operation.op === "top") return fifo[0] ?? null;
        return fifo.length === 0;
      });
    },
    (r) => ({
      operations: operations(r, ["pop", "top", "empty"]) as z.infer<
        typeof stackSchema
      >["operations"],
    }),
    {
      operations: [
        ...Array.from({ length: 500 }, (_, i) => ({
          op: "push" as const,
          value: i,
        })),
        ...Array.from({ length: 500 }, () => ({ op: "pop" as const })),
      ],
    },
  ),
  k(
    "min-stack",
    minSchema,
    ({ operations }) => {
      const entries: { value: number; minimum: number }[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          entries.push({
            value: operation.value,
            minimum: Math.min(
              operation.value,
              entries.at(-1)?.minimum ?? Infinity,
            ),
          });
          return null;
        }
        if (operation.op === "pop") return entries.pop()?.value ?? null;
        return operation.op === "top"
          ? (entries.at(-1)?.value ?? null)
          : (entries.at(-1)?.minimum ?? null);
      });
    },
    ({ operations }) => {
      const stored: number[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          stored.push(operation.value);
          return null;
        }
        if (operation.op === "pop") return stored.pop() ?? null;
        if (operation.op === "top") return stored.at(-1) ?? null;
        return stored.length ? Math.min(...stored) : null;
      });
    },
    ({ operations }) => {
      const stored: number[] = [];
      let low = Infinity;
      return operations.map((operation) => {
        if (operation.op === "push") {
          stored.push(operation.value);
          low = Math.min(low, operation.value);
          return null;
        }
        if (operation.op === "pop") return stored.pop() ?? null;
        if (operation.op === "top") return stored.at(-1) ?? null;
        return stored.length ? low : null;
      });
    },
    (r) => ({
      operations: operations(r, ["pop", "top", "min"]) as z.infer<
        typeof minSchema
      >["operations"],
    }),
    {
      operations: [
        ...Array.from({ length: 400 }, (_, i) => ({
          op: "push" as const,
          value: 400 - i,
        })),
        ...Array.from({ length: 200 }, () => [
          { op: "pop" as const },
          { op: "min" as const },
        ]).flat(),
        ...Array.from({ length: 200 }, () => ({ op: "top" as const })),
      ],
    },
  ),
  k(
    "evaluate-reverse-polish-notation",
    postfixSchema,
    ({ tokens }) => {
      const stack: number[] = [];
      for (const token of tokens) {
        if (canonicalNumber.test(token)) stack.push(Number(token));
        else {
          const right = stack.pop()!,
            left = stack.pop()!;
          stack.push(
            token === "+"
              ? left + right
              : token === "-"
                ? left - right
                : token === "*"
                  ? left * right
                  : Math.trunc(left / right),
          );
        }
      }
      return stack[0]!;
    },
    ({ tokens }) => {
      let cursor = tokens.length - 1;
      function expression(): number {
        const token = tokens[cursor--]!;
        if (canonicalNumber.test(token)) return Number(token);
        const right = expression(),
          left = expression();
        switch (token) {
          case "+":
            return left + right;
          case "-":
            return left - right;
          case "*":
            return left * right;
          default: {
            const quotient = left / right;
            return quotient < 0 ? Math.ceil(quotient) : Math.floor(quotient);
          }
        }
      }
      return expression();
    },
    ({ tokens }) => {
      const pending: number[] = [];
      for (const token of tokens)
        if (canonicalNumber.test(token)) pending.push(Number(token));
        else {
          const b = pending.pop()!,
            a = pending.pop()!;
          pending.push(
            token === "+"
              ? a + b
              : token === "-"
                ? a - b
                : token === "*"
                  ? a * b
                  : Math.floor(a / b),
          );
        }
      return pending[0]!;
    },
    (r) => {
      const tokens = [String(r.int(-9, 9))];
      let value = Number(tokens[0]);
      for (let i = 0, n = r.int(0, 14); i < n; i++) {
        const b = r.int(1, 4);
        let op = ["+", "-", "*", "/"][r.int(0, 3)]!;
        if (op === "*" && Math.abs(value * b) > 1_000_000_000) op = "+";
        tokens.push(String(b), op);
        value =
          op === "+"
            ? value + b
            : op === "-"
              ? value - b
              : op === "*"
                ? value * b
                : Math.trunc(value / b);
      }
      return { tokens };
    },
    {
      tokens: [
        "-7",
        "2",
        "/",
        ...Array.from({ length: 98 }, () => ["1", "+"]).flat(),
      ],
    },
  ),
  k(
    "removing-stars-from-a-string",
    z
      .object({
        text: z
          .string()
          .max(1000)
          .regex(/^[a-z*]*$/),
      })
      .strict()
      .refine(({ text }) => {
        let balance = 0;
        for (const c of text) {
          balance += c === "*" ? -1 : 1;
          if (balance < 0) return false;
        }
        return true;
      }, "Star without a retained letter"),
    ({ text }) => {
      const stack: string[] = [];
      for (const c of text)
        if (c === "*") stack.pop();
        else stack.push(c);
      return stack.join("");
    },
    ({ text }) => {
      let result = text;
      for (;;) {
        const star = result.indexOf("*");
        if (star < 0) return result;
        result = result.slice(0, star - 1) + result.slice(star + 1);
      }
    },
    ({ text }) => {
      let result = text;
      for (;;) {
        const star = result.indexOf("*");
        if (star < 0) return result;
        result = result.slice(0, star) + result.slice(star + 2);
      }
    },
    (r) => {
      let text = "",
        retained = 0;
      for (let i = 0, n = r.int(0, 30); i < n; i++) {
        if (retained && r.int(0, 2) === 0) {
          text += "*";
          retained--;
        } else {
          text += r.word(1);
          retained++;
        }
      }
      return { text };
    },
    { text: "ab*".repeat(333) + "z" },
  ),
  k(
    "validate-stack-sequences",
    z
      .object({ pushed: values, popped: values })
      .strict()
      .refine(
        (v) =>
          v.pushed.length === v.popped.length &&
          new Set(v.pushed).size === v.pushed.length &&
          new Set(v.popped).size === v.popped.length,
        "Equal lengths and distinct values required",
      ),
    ({ pushed, popped }) => {
      const stack: number[] = [];
      let cursor = 0;
      for (const value of pushed) {
        stack.push(value);
        while (stack.length && stack.at(-1) === popped[cursor]) {
          stack.pop();
          cursor++;
        }
      }
      return cursor === popped.length;
    },
    ({ pushed, popped }) => {
      const positions = new Map(pushed.map((value, index) => [value, index]));
      const alive = Array(pushed.length).fill(false);
      let next = 0;
      for (const value of popped) {
        const target = positions.get(value);
        if (target === undefined) return false;
        if (target >= next) {
          for (; next <= target; next++) alive[next] = true;
        }
        let highest = next - 1;
        while (highest >= 0 && !alive[highest]) highest--;
        if (highest !== target) return false;
        alive[target] = false;
      }
      return true;
    },
    ({ pushed, popped }) => {
      const a = [...pushed].sort((x, y) => x - y),
        b = [...popped].sort((x, y) => x - y);
      return a.every((v, i) => v === b[i]);
    },
    (r) => {
      const pushed = Array.from({ length: r.int(0, 14) }, (_, i) => i - 7),
        popped = [...pushed];
      for (let i = popped.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [popped[i], popped[j]] = [popped[j]!, popped[i]!];
      }
      if (popped.length && r.int(0, 5) === 0) popped[0] = 100;
      return { pushed, popped };
    },
    {
      pushed: Array.from({ length: 1000 }, (_, i) => i),
      popped: Array.from({ length: 1000 }, (_, i) => 999 - i),
    },
  ),
  k(
    "generate-parentheses",
    z.object({ pairs: z.number().int().min(0).max(6) }).strict(),
    ({ pairs }) => {
      const result: string[] = [];
      function visit(prefix: string, open: number, close: number) {
        if (prefix.length === pairs * 2) {
          result.push(prefix);
          return;
        }
        if (open < pairs) visit(prefix + "(", open + 1, close);
        if (close < open) visit(prefix + ")", open, close + 1);
      }
      visit("", 0, 0);
      return result;
    },
    ({ pairs }) => {
      const result: string[] = [];
      for (let mask = 0; mask < 2 ** (pairs * 2); mask++) {
        let balance = 0,
          valid = true,
          text = "";
        for (let i = pairs * 2 - 1; i >= 0; i--) {
          const close = (mask >> i) & 1;
          balance += close ? -1 : 1;
          text += close ? ")" : "(";
          if (balance < 0) valid = false;
        }
        if (valid && balance === 0) result.push(text);
      }
      return result.sort();
    },
    ({ pairs }) => ["(".repeat(pairs) + ")".repeat(pairs)],
    (r) => ({ pairs: r.int(0, 5) }),
    { pairs: 6 },
  ),
  k(
    "asteroid-collision",
    z
      .object({ bodies: z.array(integer.refine((n) => n !== 0)).max(1000) })
      .strict(),
    ({ bodies }) => {
      const survivors: number[] = [];
      for (const body of bodies) {
        let alive = true;
        while (alive && body < 0 && (survivors.at(-1) ?? 0) > 0) {
          const other = survivors.at(-1)!;
          if (other < -body) survivors.pop();
          else if (other === -body) {
            survivors.pop();
            alive = false;
          } else alive = false;
        }
        if (alive) survivors.push(body);
      }
      return survivors;
    },
    ({ bodies }) => {
      const result = [...bodies];
      for (;;) {
        let index = -1;
        for (let i = 0; i + 1 < result.length; i++)
          if (result[i]! > 0 && result[i + 1]! < 0) {
            index = i;
            break;
          }
        if (index < 0) return result;
        const left = result[index]!,
          right = -result[index + 1]!;
        if (left === right) result.splice(index, 2);
        else if (left < right) result.splice(index, 1);
        else result.splice(index + 1, 1);
      }
    },
    ({ bodies }) => {
      const result: number[] = [];
      for (const body of bodies) {
        let alive = true;
        while (
          alive &&
          result.length &&
          Math.sign(result.at(-1)!) !== Math.sign(body)
        ) {
          if (Math.abs(result.at(-1)!) < Math.abs(body)) result.pop();
          else if (Math.abs(result.at(-1)!) === Math.abs(body)) {
            result.pop();
            alive = false;
          } else alive = false;
        }
        if (alive) result.push(body);
      }
      return result;
    },
    (r) => ({
      bodies: Array.from(
        { length: r.int(0, 20) },
        () => r.int(1, 9) * (r.int(0, 1) ? 1 : -1),
      ),
    }),
    { bodies: [...Array(500).fill(7), ...Array(500).fill(-7)] },
  ),
  k(
    "daily-temperatures",
    z
      .object({
        temperatures: z.array(z.number().int().min(-100).max(100)).max(1000),
      })
      .strict(),
    ({ temperatures }) => {
      const answer = Array<number>(temperatures.length).fill(0),
        waiting: number[] = [];
      for (let day = 0; day < temperatures.length; day++) {
        while (
          waiting.length &&
          temperatures[waiting.at(-1)!]! < temperatures[day]!
        ) {
          const before = waiting.pop()!;
          answer[before] = day - before;
        }
        waiting.push(day);
      }
      return answer;
    },
    ({ temperatures }) =>
      temperatures.map((temperature, i) => {
        for (let j = i + 1; j < temperatures.length; j++)
          if (temperatures[j]! > temperature) return j - i;
        return 0;
      }),
    ({ temperatures }) =>
      temperatures.map((temperature, i) => {
        for (let j = i + 1; j < temperatures.length; j++)
          if (temperatures[j]! >= temperature) return j - i;
        return 0;
      }),
    (r) => ({ temperatures: randomValues(r, 24) }),
    { temperatures: [...Array(999).fill(-100), 100] },
  ),
  k(
    "online-stock-span",
    z
      .object({
        prices: z.array(z.number().int().min(1).max(1_000_000)).max(1000),
      })
      .strict(),
    ({ prices }) => {
      const stack: { price: number; span: number }[] = [];
      return prices.map((price) => {
        let span = 1;
        while (stack.length && stack.at(-1)!.price <= price)
          span += stack.pop()!.span;
        stack.push({ price, span });
        return span;
      });
    },
    ({ prices }) =>
      prices.map((price, i) => {
        let start = i;
        while (start > 0 && prices[start - 1]! <= price) start--;
        return i - start + 1;
      }),
    ({ prices }) =>
      prices.map((price, i) => {
        let start = i;
        while (start > 0 && prices[start - 1]! < price) start--;
        return i - start + 1;
      }),
    (r) => ({
      prices: Array.from({ length: r.int(0, 24) }, () => r.int(1, 9)),
    }),
    { prices: Array.from({ length: 1000 }, (_, i) => Math.floor(i / 2) + 1) },
  ),
  k(
    "car-fleet",
    z
      .object({
        target: z.number().int().min(1).max(1_000_000),
        cars: z
          .array(
            z
              .object({
                position: z.number().int().min(0).max(999999),
                speed: z.number().int().min(1).max(1_000_000),
              })
              .strict(),
          )
          .max(1000),
      })
      .strict()
      .refine(
        (v) =>
          v.cars.every((c) => c.position < v.target) &&
          new Set(v.cars.map((c) => c.position)).size === v.cars.length,
        "Distinct positions before target required",
      ),
    ({ target, cars }) => {
      const sorted = [...cars].sort((a, b) => b.position - a.position);
      let fleets = 0,
        distance = 0,
        speed = 1;
      for (const car of sorted) {
        const d = target - car.position;
        if (!fleets || d * speed > distance * car.speed) {
          fleets++;
          distance = d;
          speed = car.speed;
        }
      }
      return fleets;
    },
    ({ target, cars }) =>
      cars.filter((car) =>
        cars.every(
          (ahead) =>
            ahead.position <= car.position ||
            (target - car.position) * ahead.speed >
              (target - ahead.position) * car.speed,
        ),
      ).length,
    ({ target, cars }) => {
      let count = 0,
        d = 0,
        s = 1;
      for (const car of [...cars].sort((a, b) => b.position - a.position)) {
        const distance = target - car.position;
        if (!count || distance * s >= d * car.speed) {
          count++;
          d = distance;
          s = car.speed;
        }
      }
      return count;
    },
    (r) => {
      const target = r.int(1, 30),
        positions = Array.from({ length: target }, (_, i) => i);
      for (let i = positions.length - 1; i > 0; i--) {
        const j = r.int(0, i);
        [positions[i], positions[j]] = [positions[j]!, positions[i]!];
      }
      return {
        target,
        cars: positions
          .slice(0, r.int(0, Math.min(target, 14)))
          .map((position) => ({ position, speed: r.int(1, 12) })),
      };
    },
    {
      target: 1_000_000,
      cars: Array.from({ length: 1000 }, (_, i) => ({
        position: 999000 + i,
        speed: 1000 - i,
      })),
    },
  ),
  k(
    "simplify-path",
    z
      .object({
        path: z
          .string()
          .min(1)
          .max(1000)
          .regex(/^\/[a-z0-9._/\-]*$/),
      })
      .strict(),
    ({ path }) => {
      const directories: string[] = [];
      for (const part of path.split("/"))
        if (part === "..") directories.pop();
        else if (part && part !== ".") directories.push(part);
      return "/" + directories.join("/");
    },
    ({ path }) => {
      const names = path
        .split("/")
        .filter((part) => part && part !== ".")
        .map((name) => ({ name, retained: true }));
      for (let i = 0; i < names.length; i++)
        if (names[i]!.name === "..") {
          names[i]!.retained = false;
          for (let j = i - 1; j >= 0; j--)
            if (names[j]!.retained) {
              names[j]!.retained = false;
              break;
            }
        }
      return (
        "/" +
        names
          .filter((entry) => entry.retained)
          .map((entry) => entry.name)
          .join("/")
      );
    },
    ({ path }) => {
      const names: string[] = [];
      for (const part of path.split("/"))
        if (part === "..") names.pop();
        else if (part && !part.startsWith(".")) names.push(part);
      return "/" + names.join("/");
    },
    (r) => ({
      path:
        "/" +
        Array.from(
          { length: r.int(0, 22) },
          () => ["", ".", "..", "...", ".cache", "x", "ab", "_2"][r.int(0, 7)]!,
        ).join("/"),
    }),
    { path: "/" + "a/../".repeat(199) + ".tmp" },
  ),
  k(
    "decode-string",
    encodingSchema,
    ({ encoded }) => {
      const frames: { prefix: string; count: number }[] = [];
      let current = "",
        count = 0;
      for (const c of encoded) {
        if (/[0-9]/.test(c)) count = count * 10 + Number(c);
        else if (c === "[") {
          frames.push({ prefix: current, count });
          current = "";
          count = 0;
        } else if (c === "]") {
          const frame = frames.pop()!;
          current = frame.prefix + current.repeat(frame.count);
        } else current += c;
      }
      return current;
    },
    ({ encoded }) => {
      let cursor = 0;
      function sequence(): string {
        let result = "";
        while (cursor < encoded.length && encoded[cursor] !== "]") {
          if (/[a-z]/.test(encoded[cursor]!)) result += encoded[cursor++];
          else {
            const start = cursor;
            while (/[0-9]/.test(encoded[cursor] ?? "")) cursor++;
            const count = Number(encoded.slice(start, cursor));
            cursor++;
            const part = sequence();
            cursor++;
            for (let i = 0; i < count; i++) result += part;
          }
        }
        return result;
      }
      return sequence();
    },
    ({ encoded }) => {
      const frames: { prefix: string; count: number }[] = [];
      let current = "",
        count = 0;
      for (const c of encoded) {
        if (/[0-9]/.test(c)) count = Number(c);
        else if (c === "[") {
          frames.push({ prefix: current, count });
          current = "";
          count = 0;
        } else if (c === "]") {
          const frame = frames.pop()!;
          current = frame.prefix + current.repeat(frame.count);
        } else current += c;
      }
      return current;
    },
    (r) => {
      function piece(depth: number): string {
        if (depth === 0 || r.int(0, 2) === 0) return r.word(r.int(1, 3));
        return (
          String(r.int(1, 3)) + "[" + piece(depth - 1) + piece(depth - 1) + "]"
        );
      }
      return { encoded: r.int(0, 6) === 0 ? "" : piece(3) };
    },
    { encoded: "10[10[abcdefghij]]" },
  ),
  k(
    "remove-k-digits",
    z
      .object({
        digits: z
          .string()
          .min(1)
          .max(1000)
          .regex(/^[0-9]+$/),
        k: z.number().int().min(0).max(1000),
      })
      .strict()
      .refine((v) => v.k <= v.digits.length, "k exceeds digit count"),
    ({ digits, k }) => {
      const stack: string[] = [];
      let remaining = k;
      for (const digit of digits) {
        while (remaining && stack.length && stack.at(-1)! > digit) {
          stack.pop();
          remaining--;
        }
        stack.push(digit);
      }
      stack.length -= remaining;
      return trimZeros(stack.join(""));
    },
    ({ digits, k }) => {
      let chosen = "",
        start = 0;
      for (let needed = digits.length - k; needed > 0; needed--) {
        const last = digits.length - needed;
        let best = start;
        for (let i = start + 1; i <= last; i++)
          if (digits[i]! < digits[best]!) best = i;
        chosen += digits[best];
        start = best + 1;
      }
      return chosen.replace(/^0+/, "") || "0";
    },
    ({ digits, k }) => trimZeros(digits.slice(k)),
    (r) => {
      const digits = Array.from({ length: r.int(1, 24) }, () =>
        String(r.int(0, 9)),
      ).join("");
      return { digits, k: r.int(0, digits.length) };
    },
    { digits: "9876543210".repeat(100), k: 500 },
  ),
  k(
    "remove-all-adjacent-duplicates-in-string-ii",
    z.object({ text: letters, k: z.number().int().min(2).max(50) }).strict(),
    ({ text, k }) => {
      const runs: { letter: string; count: number }[] = [];
      for (const c of text) {
        if (runs.at(-1)?.letter === c) runs.at(-1)!.count++;
        else runs.push({ letter: c, count: 1 });
        if (runs.at(-1)!.count === k) runs.pop();
      }
      return runs.map((run) => run.letter.repeat(run.count)).join("");
    },
    ({ text, k }) => {
      let result = text;
      for (;;) {
        let first = -1,
          run = 0;
        for (let i = 0; i < result.length; i++) {
          run = i > 0 && result[i] === result[i - 1] ? run + 1 : 1;
          if (run === k) {
            first = i - k + 1;
            break;
          }
        }
        if (first < 0) return result;
        result = result.slice(0, first) + result.slice(first + k);
      }
    },
    ({ text, k }) => {
      let result = "";
      for (let i = 0; i < text.length;) {
        let end = i + 1;
        while (end < text.length && text[end] === text[i]) end++;
        result += text[i]!.repeat((end - i) % k);
        i = end;
      }
      return result;
    },
    (r) => ({ text: r.word(r.int(0, 35)), k: r.int(2, 6) }),
    { text: "a".repeat(250) + "b".repeat(500) + "a".repeat(250), k: 50 },
  ),
  k(
    "132-pattern",
    z.object({ values: z.array(integer).max(200) }).strict(),
    ({ values }) => {
      const pending: number[] = [];
      let middle = -Infinity;
      for (let i = values.length - 1; i >= 0; i--) {
        const value = values[i]!;
        if (value < middle) return true;
        while (pending.length && pending.at(-1)! < value)
          middle = pending.pop()!;
        pending.push(value);
      }
      return false;
    },
    ({ values }) => {
      for (let i = 0; i < values.length; i++)
        for (let j = i + 1; j < values.length; j++)
          for (let last = j + 1; last < values.length; last++)
            if (values[i]! < values[last]! && values[last]! < values[j]!)
              return true;
      return false;
    },
    ({ values }) => {
      for (let i = 0; i < values.length; i++)
        for (let j = i + 1; j < values.length; j++)
          for (let last = j + 1; last < values.length; last++)
            if (values[i]! <= values[last]! && values[last]! <= values[j]!)
              return true;
      return false;
    },
    (r) => ({ values: randomValues(r, 16) }),
    { values: Array.from({ length: 200 }, (_, i) => i) },
  ),
  k(
    "maximum-frequency-stack",
    freqSchema,
    ({ operations }) => {
      const frequencies = new Map<number, number>(),
        groups = new Map<number, number[]>();
      let maximum = 0;
      return operations.map((operation) => {
        if (operation.op === "push") {
          const frequency = (frequencies.get(operation.value) ?? 0) + 1;
          frequencies.set(operation.value, frequency);
          const group = groups.get(frequency) ?? [];
          group.push(operation.value);
          groups.set(frequency, group);
          maximum = Math.max(maximum, frequency);
          return null;
        }
        if (!maximum) return null;
        const group = groups.get(maximum)!,
          value = group.pop()!;
        frequencies.set(value, frequencies.get(value)! - 1);
        if (!group.length) maximum--;
        return value;
      });
    },
    ({ operations }) => {
      const live: number[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          live.push(operation.value);
          return null;
        }
        if (!live.length) return null;
        const counts = new Map<number, number>();
        for (const value of live)
          counts.set(value, (counts.get(value) ?? 0) + 1);
        let best = live.length - 1;
        for (let i = live.length - 2; i >= 0; i--)
          if (counts.get(live[i]!)! > counts.get(live[best]!)!) best = i;
        return live.splice(best, 1)[0]!;
      });
    },
    ({ operations }) => {
      const live: number[] = [];
      return operations.map((operation) => {
        if (operation.op === "push") {
          live.push(operation.value);
          return null;
        }
        if (!live.length) return null;
        const counts = new Map<number, number>();
        for (const value of live)
          counts.set(value, (counts.get(value) ?? 0) + 1);
        let selected = live[0]!;
        for (const [value, count] of counts)
          if (
            count > counts.get(selected)! ||
            (count === counts.get(selected)! && value < selected)
          )
            selected = value;
        live.splice(live.lastIndexOf(selected), 1);
        return selected;
      });
    },
    (r) => ({
      operations: operations(r, ["pop"]) as z.infer<
        typeof freqSchema
      >["operations"],
    }),
    {
      operations: [
        ...Array.from({ length: 600 }, (_, i) => ({
          op: "push" as const,
          value: i % 7,
        })),
        ...Array.from({ length: 400 }, () => ({ op: "pop" as const })),
      ],
    },
  ),
  k(
    "largest-rectangle-in-histogram",
    z
      .object({
        heights: z.array(z.number().int().min(0).max(1_000_000)).max(1000),
      })
      .strict(),
    ({ heights }) => {
      const pending: { height: number; start: number }[] = [];
      let best = 0;
      for (let i = 0; i <= heights.length; i++) {
        const height = heights[i] ?? 0;
        let start = i;
        while (pending.length && pending.at(-1)!.height > height) {
          const previous = pending.pop()!;
          best = Math.max(best, previous.height * (i - previous.start));
          start = previous.start;
        }
        if (height > 0 && (!pending.length || pending.at(-1)!.height < height))
          pending.push({ height, start });
      }
      return best;
    },
    ({ heights }) => {
      let best = 0;
      for (let left = 0; left < heights.length; left++) {
        let low = Infinity;
        for (let right = left; right < heights.length; right++) {
          low = Math.min(low, heights[right]!);
          best = Math.max(best, low * (right - left + 1));
        }
      }
      return best;
    },
    ({ heights }) => (heights.length ? Math.max(...heights) : 0),
    (r) => ({
      heights: Array.from({ length: r.int(0, 24) }, () => r.int(0, 12)),
    }),
    { heights: Array(1000).fill(1_000_000) },
  ),
];
