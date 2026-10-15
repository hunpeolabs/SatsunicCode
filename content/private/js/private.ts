import { z } from "zod/v3";
import { javascriptSlugs, type Observation, type Json } from "../../original/js/schema";
import {
  returned,
  identity,
  state,
  callback,
  thrown,
  environment,
  validateObservations,
  assertScenarioBounds,
  freeze,
  type AuthorEnvironment,
  jsonValue,
  trackPromise,
  normalizePromisePayloads,
  observationLog,
  prototypeAudit,
} from "./fixtures";
export type NativeExports = Record<string, unknown>;
export type AuthorRandom = { int(min: number, max: number): number };
export type SemanticKit<T = unknown> = {
  slug: string;
  schema: z.ZodType<T>;
  scenarios: T[];
  maximumScenario: T;
  controlFields?: ReadonlySet<string>;
  random(r: AuthorRandom): T;
  reference(env: AuthorEnvironment): NativeExports;
  wrong(env: AuthorEnvironment): NativeExports;
  drive(
    exports: NativeExports,
    scenario: T,
    env: AuthorEnvironment,
  ): Observation[] | Promise<Observation[]>;
  oracle(scenario: T): Observation[] | Promise<Observation[]>;
};
const scalar = z.number().int().min(-1000000).max(1000000),
  calls = z.number().int().min(0).max(90);
function kit<T>(value: SemanticKit<T>): SemanticKit {
  return {
    ...value,
    drive: (exports, raw, env) =>
      value.drive(exports, value.schema.parse(raw), env),
    oracle: (raw) => value.oracle(value.schema.parse(raw)),
  };
}
const prototypeSlugs = new Set(["array-prototype-last", "group-by", "call-function-with-custom-context"]);
function prototypeEntry(slug: string, env: AuthorEnvironment): [object, string] | undefined {
  if (slug === "array-prototype-last") return [env.realm.Array.prototype, "last"];
  if (slug === "group-by") return [env.realm.Array.prototype, "groupBy"];
  if (slug === "call-function-with-custom-context") return [env.realm.Function.prototype, "callWithContext"];
  return undefined;
}
export async function runOwnedAuthorCase(
  value: SemanticKit,
  raw: unknown,
  useWrong = false,
): Promise<Observation[]> {
  const input = structuredClone(value.schema.parse(raw));
  assertScenarioBounds(input, value.controlFields);
  freeze(input);
  const env = environment();
  const prototypeContract = prototypeEntry(value.slug, env);
  const audit = prototypeContract && prototypeAudit(env, ...prototypeContract);
  const nativeObservations = await value.drive(
    useWrong ? value.wrong(env) : value.reference(env), input, env,
  );
  await env.clock.checkpoint();
  const actual = normalizePromisePayloads(nativeObservations);
  if (audit) actual.push(identity("onlyNamedPrototypeChanged", audit()));
  validateObservations(actual);
  return actual;
}
export async function expectedAuthorCase(
  value: SemanticKit,
  raw: unknown,
): Promise<Observation[]> {
  const input = structuredClone(value.schema.parse(raw));
  assertScenarioBounds(input, value.controlFields);
  freeze(input);
  const expected = normalizePromisePayloads(await value.oracle(input));
  if (prototypeSlugs.has(value.slug))
    expected.push(identity("onlyNamedPrototypeChanged", true));
  validateObservations(expected);
  return expected;
}
const helloInput = z
  .object({ counts: z.array(z.number().int().min(0).max(64)).max(90) })
  .strict();
const counterInput = z.object({ initial: scalar, calls }).strict();
const counter2Input = z
  .object({
    initial: scalar,
    operations: z.array(z.enum(["increment", "decrement", "reset"])).max(90),
  })
  .strict();
export const javascriptKits = [
  kit({
    slug: "create-hello-world-function",
    controlFields: new Set(["counts"]),
    schema: helloInput,
    scenarios: [{ counts: [0, 2, 4] }, { counts: [] }, { counts: [64] }],
    maximumScenario: { counts: Array<number>(90).fill(64) },
    random: (r) => ({
      counts: Array.from({ length: r.int(0, 20) }, () => r.int(0, 64)),
    }),
    reference: () => ({
      createHelloWorld:
        () =>
        (..._args: unknown[]) =>
          "Hello World",
    }),
    wrong: () => ({
      createHelloWorld:
        () =>
        (...args: unknown[]) =>
          args.length ? "Hello World" : "Hello",
    }),
    drive: (e, s) => {
      const f = (e.createHelloWorld as () => (...args: unknown[]) => unknown)();
      return s.counts.map((n, i) =>
        returned(
          String(i),
          f(...Array.from({ length: n }, (_, j) => j)) as string,
        ),
      );
    },
    oracle: (s) => s.counts.map((_, i) => returned(String(i), "Hello World")),
  }),
  kit({
    slug: "counter",
    schema: counterInput,
    scenarios: [
      { initial: -4, calls: 3 },
      { initial: 0, calls: 0 },
      { initial: 9, calls: 2 },
    ],
    maximumScenario: { initial: 1000000, calls: 90 },
    random: (r) => ({ initial: r.int(-50, 50), calls: r.int(0, 30) }),
    reference: () => ({
      createCounter: (initial: number) => {
        let current = initial;
        return () => current++;
      },
    }),
    wrong: () => ({
      createCounter: (initial: number) => {
        let current = initial;
        return () => ++current;
      },
    }),
    drive: (e, s) => {
      const make = e.createCounter as (n: number) => () => number,
        a = make(s.initial),
        b = make(s.initial);
      const out = s.calls ? [returned("independent", b())] : [];
      for (let i = 0; i < s.calls; i++) out.push(returned(String(i), a()));
      return out;
    },
    oracle: (s) => [
      ...(s.calls ? [returned("independent", s.initial)] : []),
      ...Array.from({ length: s.calls }, (_, i) =>
        returned(String(i), s.initial + i),
      ),
    ],
  }),
  kit({
    slug: "counter-ii",
    controlFields: new Set(["operations"]),
    schema: counter2Input,
    scenarios: [
      {
        initial: 3,
        operations: ["increment", "increment", "reset", "decrement"],
      },
      { initial: 0, operations: [] },
      { initial: -2, operations: ["reset", "decrement"] },
    ],
    maximumScenario: {
      initial: -1000000,
      operations: Array.from(
        { length: 90 },
        (_, i) => (["increment", "reset", "decrement"] as const)[i % 3]!,
      ),
    },
    random: (r) => ({
      initial: r.int(-50, 50),
      operations: Array.from(
        { length: r.int(0, 30) },
        () => (["increment", "decrement", "reset"] as const)[r.int(0, 2)]!,
      ),
    }),
    reference: () => ({
      createCounter: (initial: number) => {
        let n = initial;
        return {
          increment: () => ++n,
          decrement: () => --n,
          reset: () => (n = initial),
        };
      },
    }),
    wrong: () => ({
      createCounter: (initial: number) => {
        let n = initial;
        return {
          increment: () => ++n,
          decrement: () => --n,
          reset: () => (n = 0),
        };
      },
    }),
    drive: (e, s) => {
      const counter = (
        e.createCounter as (n: number) => Record<string, () => number>
      )(s.initial);
      const out = s.operations.map((op, i) =>
        returned(String(i), counter[op]!()),
      );
      const make = e.createCounter as (
        n: number,
      ) => Record<string, () => number>;
      const a = make(s.initial),
        b = make(s.initial);
      a.increment!();
      b.reset!();
      out.push(returned("independentState", a.decrement!()));
      return out;
    },
    oracle: (s) => {
      let delta = 0;
      const out = s.operations.map((op, i) => {
        delta = op === "reset" ? 0 : delta + (op === "increment" ? 1 : -1);
        return returned(String(i), s.initial + delta);
      });
      out.push(returned("independentState", s.initial));
      return out;
    },
  }),
];
const numbers = z.array(scalar).max(64);
const callbackReceiver = (receiver: unknown) => receiver === undefined;
for (const mode of ["map", "filter", "reduce"] as const) {
  const slug =
    mode === "map"
      ? "apply-transform-over-each-element-in-array"
      : mode === "filter"
        ? "filter-elements-from-array"
        : "array-reduce-transformation";
  const schema = z.object({ values: numbers, initial: scalar }).strict();
  javascriptKits.push(
    kit({
      slug,
      schema,
      scenarios: [
        { values: [3, -2, 5], initial: 7 },
        { values: [], initial: 11 },
        { values: [0, 1, 2, 3, 4, 5, 6, 7], initial: -2 },
      ],
      maximumScenario: {
        values: Array<number>(64).fill(1000000),
        initial: 1000000,
      },
      random: (r) => ({
        values: Array.from({ length: r.int(0, 24) }, () => r.int(-8, 8)),
        initial: r.int(-20, 20),
      }),
      reference: () =>
        mode === "map"
          ? {
              mapValues: (
                a: number[],
                fn: (v: number, i: number) => number,
              ) => {
                const out: number[] = [];
                for (let i = 0; i < a.length; i++) out.push(fn(a[i]!, i));
                return out;
              },
            }
          : mode === "filter"
            ? {
                filterValues: (
                  a: number[],
                  fn: (v: number, i: number) => unknown,
                ) => {
                  const out: number[] = [];
                  for (let i = 0; i < a.length; i++)
                    if (fn(a[i]!, i)) out.push(a[i]!);
                  return out;
                },
              }
            : {
                reduceValues: (
                  a: number[],
                  fn: (sum: number, v: number, i: number) => number,
                  initial: number,
                ) => {
                  let out = initial;
                  for (let i = 0; i < a.length; i++) out = fn(out, a[i]!, i);
                  return out;
                },
              },
      wrong: () =>
        mode === "map"
          ? {
              mapValues: (a: number[], fn: (v: number, i: number) => number) =>
                a.map((v, i) => fn(v, i + 1)),
            }
          : mode === "filter"
            ? {
                filterValues: (
                  a: number[],
                  fn: (v: number, i: number) => unknown,
                ) => a.filter((v, i) => fn(v, i) === true),
              }
            : {
                reduceValues: (
                  a: number[],
                  fn: (sum: number, v: number, i: number) => number,
                  _initial: number,
                ) => a.reduce((sum, v, i) => fn(sum, v, i), 0),
              },
      drive: (e, s) => {
        const out: Observation[] = observationLog(),
          source = s.values.slice(),
          before = source.slice();
        let result: number[] | number;
        const mixed: unknown[] = [0, [], false, {}, "", null, "x", undefined];
        if (mode === "map")
          result = (e.mapValues as Function)(
            source,
            function (this: unknown, v: number, i: number) {
              out.push(
                callback(String(i), {
                  value: v,
                  index: i,
                  undefinedReceiver: callbackReceiver(this),
                }),
              );
              return v + i;
            },
          );
        else if (mode === "filter")
          result = (e.filterValues as Function)(
            source,
            function (this: unknown, v: number, i: number) {
              out.push(
                callback(String(i), {
                  value: v,
                  index: i,
                  undefinedReceiver: callbackReceiver(this),
                }),
              );
              return mixed[i % 8];
            },
          );
        else
          result = (e.reduceValues as Function)(
            source,
            function (this: unknown, sum: number, v: number, i: number) {
              out.push(
                callback(String(i), {
                  accumulator: sum,
                  value: v,
                  index: i,
                  undefinedReceiver: callbackReceiver(this),
                }),
              );
              return sum + v + i;
            },
            s.initial,
          );
        out.push(
          returned("result", result),
          identity(
            "inputUnchanged",
            JSON.stringify(before) === JSON.stringify(source),
          ),
        );
        if (Array.isArray(result))
          out.push(identity("newArray", result !== source));
        const marker = Object.freeze({ x: 1 });
        const preserved =
          mode === "map"
            ? (e.mapValues as Function)([1], () => marker)[0] === marker
            : mode === "filter"
              ? (e.filterValues as Function)([marker], () => ({}))[0] === marker
              : (e.reduceValues as Function)([], () => 0, marker) === marker;
        out.push(identity("objectIdentity", preserved));
        return out;
      },
      oracle: (s) => {
        const events = s.values.map((v, i) =>
          callback(
            String(i),
            mode === "reduce"
              ? {
                  accumulator:
                    s.initial +
                    s.values.slice(0, i).reduce((a, b) => a + b, 0) +
                    (i * (i - 1)) / 2,
                  value: v,
                  index: i,
                  undefinedReceiver: true,
                }
              : { value: v, index: i, undefinedReceiver: true },
          ),
        );
        const result =
          mode === "map"
            ? s.values.map((v, i) => v + i)
            : mode === "filter"
              ? s.values.filter(
                  (_, i) =>
                    [false, true, false, true, false, false, true, false][
                      i % 8
                    ],
                )
              : s.initial +
                s.values.reduce((a, b) => a + b, 0) +
                (s.values.length * (s.values.length - 1)) / 2;
        return [
          ...events,
          returned("result", result),
          identity("inputUnchanged", true),
          ...(mode === "reduce" ? [] : [identity("newArray", true)]),
          identity("objectIdentity", true),
        ];
      },
    }),
  );
}
const transforms = {
  add3: [1, 3],
  double: [2, 0],
  negate: [-1, 0],
  minus5: [1, -5],
} as const;
const compositionInput = z
  .object({
    functions: z.array(z.enum(["add3", "double", "negate", "minus5"])).max(8),
    value: z.number().int().min(-1000).max(1000),
  })
  .strict();
javascriptKits.push(
  kit<z.infer<typeof compositionInput>>({
    slug: "function-composition",
    schema: compositionInput,
    scenarios: [
      { functions: ["add3", "double"], value: 4 },
      { functions: [], value: -7 },
      { functions: ["negate", "minus5", "double"], value: 6 },
    ],
    maximumScenario: { functions: Array(8).fill("double"), value: 1000 },
    random: (r) => ({
      functions: Array.from(
        { length: r.int(0, 8) },
        () => (["add3", "double", "negate", "minus5"] as const)[r.int(0, 3)]!,
      ),
      value: r.int(-20, 20),
    }),
    reference: () => ({
      compose: (f: ((v: number) => number)[]) => (x: number) => {
        let out = x;
        for (let i = f.length - 1; i >= 0; i--) out = f[i]!(out);
        return out;
      },
    }),
    wrong: () => ({
      compose: (f: ((v: number) => number)[]) => (x: number) =>
        f.reduce((v, fn) => fn(v), x),
    }),
    drive: (e, s) => {
      const out: Observation[] = observationLog();
      const functions = s.functions.map((id) => (v: number) => {
        out.push(callback(id, { argument: v }));
        const [a, b] = transforms[id];
        return a * v + b;
      });
      const fn = (e.compose as Function)(functions);
      out.push(state("constructionCallbacks", out.length));
      const value = fn(s.value);
      out.push(returned("result", value));
      const marker = Object.freeze({ x: 1 }),
        empty = (e.compose as Function)([]);
      out.push(identity("emptyIdentity", empty(marker) === marker));
      return out;
    },
    oracle: (s) => {
      const out: Observation[] = [state("constructionCallbacks", 0)];
      for (let i = s.functions.length - 1; i >= 0; i--) {
        let a = 1,
          b = 0;
        for (let j = i + 1; j < s.functions.length; j++) {
          const [x, y] = transforms[s.functions[j]!];
          b += a * y;
          a *= x;
        }
        out.push(callback(s.functions[i]!, { argument: a * s.value + b }));
      }
      let a = 1,
        b = 0;
      for (const id of s.functions) {
        const [x, y] = transforms[id];
        b += a * y;
        a *= x;
      }
      out.push(
        returned("result", a * s.value + b),
        identity("emptyIdentity", true),
      );
      return out;
    },
  }),
);
const onceInput = z
  .object({
    mode: z.enum(["value", "throw", "undefined"]),
    args: numbers.max(8),
  })
  .strict();
javascriptKits.push(
  kit({
    slug: "allow-one-function-call",
    schema: onceInput,
    scenarios: [
      { mode: "value", args: [2, 5] },
      { mode: "throw", args: [] },
      { mode: "undefined", args: [0] },
    ],
    maximumScenario: { mode: "throw", args: Array<number>(8).fill(1000000) },
    random: (r) => ({
      mode: (["value", "throw", "undefined"] as const)[r.int(0, 2)]!,
      args: Array.from({ length: r.int(0, 8) }, () => r.int(-20, 20)),
    }),
    reference: () => ({
      once: (fn: Function) => {
        let used = false;
        return function (this: unknown, ...args: unknown[]) {
          if (used) return undefined;
          used = true;
          return Reflect.apply(fn, this, args);
        };
      },
    }),
    wrong: () => ({
      once: (fn: Function) => {
        let used = false;
        return function (this: unknown, ...args: unknown[]) {
          if (used) return undefined;
          const out = Reflect.apply(fn, this, args);
          used = true;
          return out;
        };
      },
    }),
    drive: (e, s, env) => {
      const out: Observation[] = observationLog();
      let count = 0;
      const fn = (e.once as Function)(function (
        this: unknown,
        ...args: number[]
      ) {
        count++;
        out.push(callback("fn", { receiverA: this === env.receiverA, args }));
        if (s.mode === "throw") throw env.errorA;
        return s.mode === "undefined" ? undefined : env.receiverA;
      });
      for (let i = 0; i < 3; i++)
        try {
          const result = Reflect.apply(fn, env.receiverA, s.args);
          out.push(
            result === undefined
              ? returned(String(i), undefined)
              : identity(String(i), result === env.receiverA),
          );
        } catch (error) {
          out.push(thrown(String(i), { sameError: error === env.errorA }));
        }
      out.push(state("callbackCount", count));
      return out;
    },
    oracle: (s) => [
      callback("fn", { receiverA: true, args: s.args }),
      s.mode === "throw"
        ? thrown("0", { sameError: true })
        : s.mode === "value"
          ? identity("0", true)
          : returned("0", undefined),
      returned("1", undefined),
      returned("2", undefined),
      state("callbackCount", 1),
    ],
  }),
);
const memoInput = z
  .object({
    mode: z.enum(["types", "undefined", "throw", "object", "independent"]),
  })
  .strict();
const primitiveToken = (v: unknown) =>
  v === undefined
    ? "undefined"
    : v === null
      ? "null"
      : typeof v + ":" + String(v);
javascriptKits.push(
  kit({
    slug: "memoize",
    schema: memoInput,
    scenarios: [
      { mode: "types" },
      { mode: "object" },
      { mode: "throw" },
      { mode: "undefined" },
      { mode: "independent" },
    ],
    maximumScenario: { mode: "types" },
    random: (r) => ({
      mode: (["types", "undefined", "throw", "object", "independent"] as const)[
        r.int(0, 4)
      ]!,
    }),
    reference: () => ({
      memoize: (fn: Function) => {
        type Node = {
          children: Map<unknown, Node>;
          has: boolean;
          value: unknown;
        };
        const root: Node = {
          children: new Map(),
          has: false,
          value: undefined,
        };
        return function (...args: unknown[]) {
          let at = root;
          for (const arg of args) {
            let next = at.children.get(arg);
            if (!next) {
              next = { children: new Map(), has: false, value: undefined };
              at.children.set(arg, next);
            }
            at = next;
          }
          if (at.has) return at.value;
          const value = Reflect.apply(fn, undefined, args);
          at.value = value;
          at.has = true;
          return value;
        };
      },
    }),
    wrong: () => ({
      memoize: (fn: Function) => {
        const cache = new Map();
        return function (...args: unknown[]) {
          const key = JSON.stringify(args);
          if (cache.has(key)) return cache.get(key);
          const value = Reflect.apply(fn, undefined, args);
          cache.set(key, value);
          return value;
        };
      },
    }),
    drive: (e, s, env) => {
      const out: Observation[] = observationLog();
      let count = 0,
        undefinedReceiver = true;
      const fn = function (this: unknown, ...args: unknown[]) {
        count++;
        undefinedReceiver &&= this === undefined;
        if (s.mode === "throw") throw env.errorA;
        if (s.mode === "undefined") return undefined;
        const token = args.map(primitiveToken).join("|");
        return s.mode === "types" ? token : { token };
      };
      const memo = (e.memoize as Function)(fn);
      if (s.mode === "types") {
        const inputs = [["1"], [1], [null], [undefined], [-0], [0], [], [""]];
        out.push(
          returned(
            "results",
            inputs.map((args) => Reflect.apply(memo, env.receiverA, args)),
          ),
        );
      } else if (s.mode === "throw") {
        for (let i = 0; i < 2; i++)
          try {
            memo(3);
          } catch (error) {
            out.push(thrown(String(i), { sameError: error === env.errorA }));
          }
      } else if (s.mode === "undefined") {
        out.push(returned("0", memo(3)), returned("1", memo(3)));
      } else if (s.mode === "object") {
        const a = memo(3),
          b = memo(3);
        out.push(identity("cacheHitObject", a === b), returned("content", a));
      } else {
        const other = (e.memoize as Function)(fn);
        out.push(identity("separateCache", memo(3) !== other(3)));
      }
      out.push(
        state("callbackCount", count),
        identity("undefinedCallbackReceiver", undefinedReceiver),
      );
      return out;
    },
    oracle: (s) => {
      const out: Observation[] =
        s.mode === "types"
          ? [
              returned("results", [
                "string:1",
                "number:1",
                "null",
                "undefined",
                "number:0",
                "number:0",
                "",
                "string:",
              ]),
            ]
          : s.mode === "throw"
            ? [
                thrown("0", { sameError: true }),
                thrown("1", { sameError: true }),
              ]
            : s.mode === "undefined"
              ? [returned("0", undefined), returned("1", undefined)]
              : s.mode === "object"
                ? [
                    identity("cacheHitObject", true),
                    returned("content", { token: "number:3" }),
                  ]
                : [identity("separateCache", true)];
      out.push(
        state(
          "callbackCount",
          s.mode === "types"
            ? 7
            : s.mode === "throw" || s.mode === "independent"
              ? 2
              : 1,
        ),
        identity("undefinedCallbackReceiver", true),
      );
      return out;
    },
  }),
);
const curryInput = z.object({ arity: z.number().int().min(0).max(8) }).strict();
javascriptKits.push(
  kit({
    slug: "curry",
    schema: curryInput,
    scenarios: [{ arity: 2 }, { arity: 0 }, { arity: 3 }],
    maximumScenario: { arity: 8 },
    random: (r) => ({ arity: r.int(0, 8) }),
    reference: () => ({
      curry: (fn: Function) => {
        const collect = (prefix: unknown[]): Function =>
          function (this: unknown, ...args: unknown[]) {
            const all = prefix.concat(args);
            return all.length >= fn.length
              ? Reflect.apply(fn, this, all)
              : collect(all);
          };
        return collect([]);
      },
    }),
    wrong: () => ({
      curry: (fn: Function) => {
        const saved: unknown[] = [];
        const collect = function (this: unknown, ...args: unknown[]) {
          saved.push(...args);
          return saved.length >= fn.length
            ? Reflect.apply(fn, this, saved)
            : collect;
        };
        return collect;
      },
    }),
    drive: (e, s, env) => {
      const out: Observation[] = observationLog();
      const fn = function (this: unknown, ...args: number[]) {
        out.push(
          callback("fn", {
            args,
            receiver:
              this === env.receiverA
                ? "a"
                : this === env.receiverB
                  ? "b"
                  : "other",
          }),
        );
        return args.reduce((a, b) => a + b, 0);
      };
      Object.defineProperty(fn, "length", { value: s.arity });
      const curried = (e.curry as Function)(fn);
      out.push(state("constructionCallbacks", out.length));
      if (!s.arity) {
        out.push(returned("first", Reflect.apply(curried, env.receiverA, [])));
        out.push(
          returned("second", Reflect.apply(curried, env.receiverB, [9])),
        );
        return out;
      }
      const base = s.arity >= 2 ? curried(2) : curried,
        empty = base();
      out.push(
        state(
          "partialCallbacks",
          out.filter((x) => x.tag === "callback").length,
        ),
      );
      const length = s.arity - (s.arity >= 2 ? 1 : 0) + 2;
      out.push(
        returned(
          "first",
          Reflect.apply(base, env.receiverA, Array(length).fill(3)),
        ),
      );
      out.push(
        returned(
          "second",
          Reflect.apply(empty, env.receiverB, Array(length).fill(4)),
        ),
      );
      return out;
    },
    oracle: (s) => {
      if (!s.arity)
        return [
          state("constructionCallbacks", 0),
          callback("fn", { args: [], receiver: "a" }),
          returned("first", 0),
          callback("fn", { args: [9], receiver: "b" }),
          returned("second", 9),
        ];
      const prefix = s.arity >= 2 ? [2] : [],
        length = s.arity - prefix.length + 2,
        a = prefix.concat(Array<number>(length).fill(3)),
        b = prefix.concat(Array<number>(length).fill(4));
      return [
        state("constructionCallbacks", 0),
        state("partialCallbacks", 0),
        callback("fn", { args: a, receiver: "a" }),
        returned(
          "first",
          a.reduce((x, y) => x + y, 0),
        ),
        callback("fn", { args: b, receiver: "b" }),
        returned(
          "second",
          b.reduce((x, y) => x + y, 0),
        ),
      ];
    },
  }),
);
const jsonPair = z.object({ left: jsonValue, right: jsonValue }).strict();
function deepSame(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(
    (key) =>
      Object.hasOwn(b, key) &&
      deepSame(Reflect.get(a, key) as Json, Reflect.get(b, key) as Json),
  );
}
function sortedJson(v: Json): string {
  return JSON.stringify(v, (_key, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, Reflect.get(value, k)]),
        )
      : value,
  );
}
javascriptKits.push(
  kit({
    slug: "json-deep-equal",
    schema: jsonPair,
    scenarios: [
      { left: { a: 1, b: [2] }, right: { b: [2], a: 1 } },
      { left: [1, 2], right: [2, 1] },
      { left: null, right: null },
    ],
    maximumScenario: {
      left: Array.from({ length: 64 }, (_, i) => ({ a: i, b: [i, -i] })),
      right: Array.from({ length: 64 }, (_, i) => ({ b: [i, -i], a: i })),
    },
    random: (r) => {
      const a = Array.from({ length: r.int(0, 20) }, () => r.int(-9, 9));
      return { left: a, right: r.int(0, 1) ? a.slice() : a.slice().reverse() };
    },
    reference: () => ({ areDeeplyEqual: deepSame }),
    wrong: () => ({
      areDeeplyEqual: (a: Json, b: Json) =>
        JSON.stringify(a) === JSON.stringify(b),
    }),
    drive: (e, s) => {
      const a = structuredClone(s.left),
        b = structuredClone(s.right),
        before = JSON.stringify([a, b]);
      return [
        returned("equal", (e.areDeeplyEqual as Function)(a, b)),
        identity("inputsUnchanged", JSON.stringify([a, b]) === before),
      ];
    },
    oracle: (s) => [
      returned("equal", sortedJson(s.left) === sortedJson(s.right)),
      identity("inputsUnchanged", true),
    ],
  }),
);
function stringifyExact(value: Json): string {
  if (value === null) return "null";
  if (typeof value === "boolean" || typeof value === "number")
    return String(value);
  if (typeof value === "string") {
    let out = '"';
    for (const c of value) {
      const code = c.charCodeAt(0);
      out +=
        c === '"'
          ? '\\"'
          : c === "\\"
            ? "\\\\"
            : c === "\b"
              ? "\\b"
              : c === "\f"
                ? "\\f"
                : c === "\n"
                  ? "\\n"
                  : c === "\r"
                    ? "\\r"
                    : c === "\t"
                      ? "\\t"
                      : code < 32
                        ? "\\u" + code.toString(16).padStart(4, "0")
                        : c;
    }
    return out + '"';
  }
  if (Array.isArray(value))
    return "[" + value.map(stringifyExact).join(",") + "]";
  return (
    "{" +
    Object.keys(value)
      .map((key) => stringifyExact(key) + ":" + stringifyExact(value[key]!))
      .join(",") +
    "}"
  );
}
const jsonSingle = z.object({ value: jsonValue }).strict();
javascriptKits.push(
  kit({
    slug: "convert-object-to-json-string",
    schema: jsonSingle,
    scenarios: [
      { value: { z: '\n"', a: [false, null] } },
      { value: "\u0001\\/" },
      { value: { "10": "ten", "2": "two", b: 1, a: 2 } },
    ],
    maximumScenario: {
      value: Array.from({ length: 64 }, (_, i) => ({
        key: i,
        text: '"\\\n'.repeat(30),
      })),
    },
    random: (r) => ({
      value: {
        z: Array.from({ length: r.int(0, 20) }, () => r.int(-9, 9)),
        a: r.int(0, 1) === 1,
      },
    }),
    reference: () => ({ jsonStringify: stringifyExact }),
    wrong: () => ({ jsonStringify: (value: Json) => sortedJson(value) }),
    drive: (e, s) => {
      const input = structuredClone(s.value),
        before = JSON.stringify(input);
      return [
        returned("text", (e.jsonStringify as Function)(input)),
        identity("inputUnchanged", JSON.stringify(input) === before),
      ];
    },
    oracle: (s) => [
      returned("text", JSON.stringify(s.value)),
      identity("inputUnchanged", true),
    ],
  }),
);
function flattenFields(root: Record<string, Json>) {
  const out = new Map<string, Json>();
  const visit = (v: Json, path: string): void => {
    if (v !== null && typeof v === "object") {
      for (const key of Object.keys(v))
        visit(Reflect.get(v, key) as Json, path ? path + "." + key : key);
    } else out.set(path, v);
  };
  visit(root, "");
  return out;
}
function matrixKeysValid(v: Json): boolean {
  return (
    v === null ||
    typeof v !== "object" ||
    Object.entries(v).every(
      ([key, child]) =>
        (Array.isArray(v) ||
          (/^[A-Za-z0-9_]+$/.test(key) && !/^(0|[1-9][0-9]*)$/.test(key))) &&
        matrixKeysValid(child),
    )
  );
}
const matrixInput = z
  .object({
    objects: z
      .array(
        jsonValue.refine(
          (v) =>
            v !== null &&
            typeof v === "object" &&
            !Array.isArray(v) &&
            matrixKeysValid(v),
        ),
      )
      .max(64),
  })
  .strict();
javascriptKits.push(
  kit({
    slug: "array-of-objects-to-matrix",
    schema: matrixInput,
    scenarios: [
      {
        objects: [
          { z: { x: 4 }, a: 1 },
          { a: "", q: [false] },
        ],
      },
      { objects: [{}, {}] },
      { objects: [{ a: [], b: {} }] },
    ],
    maximumScenario: {
      objects: Array.from({ length: 64 }, (_, i) => ({
        a: i,
        b: { x: -i, y: i % 2 === 0 },
        c: [i, null],
      })),
    },
    random: (r) => ({
      objects: Array.from({ length: r.int(0, 12) }, (_, i): Json =>
        r.int(0, 1) ? { a: i, b: { x: r.int(-9, 9) } } : { b: { x: i }, z: "" },
      ),
    }),
    reference: () => ({
      objectsToMatrix: (objects: Record<string, Json>[]) => {
        const rows = objects.map(flattenFields),
          headers = [...new Set(rows.flatMap((row) => [...row.keys()]))].sort();
        return [
          headers,
          ...rows.map((row) =>
            headers.map((key) => (row.has(key) ? row.get(key)! : "")),
          ),
        ];
      },
    }),
    wrong: () => ({
      objectsToMatrix: (objects: Record<string, Json>[]) => {
        const headers = [
          ...new Set(objects.flatMap((o) => Object.keys(o))),
        ].sort();
        return [headers, ...objects.map((o) => headers.map((k) => o[k] ?? ""))];
      },
    }),
    drive: (e, s) => {
      const objects = structuredClone(s.objects),
        before = JSON.stringify(objects);
      return [
        returned("matrix", (e.objectsToMatrix as Function)(objects)),
        identity("inputsUnchanged", JSON.stringify(objects) === before),
      ];
    },
    oracle: (s) => {
      const rows = s.objects.map((object) => {
        const queue: { value: Json; parts: string[] }[] = [
            { value: object, parts: [] },
          ],
          leaves = new Map<string, Json>();
        for (let at = 0; at < queue.length; at++) {
          const { value, parts } = queue[at]!;
          if (value !== null && typeof value === "object")
            for (const key of Object.keys(value))
              queue.push({
                value: Reflect.get(value, key) as Json,
                parts: [...parts, key],
              });
          else leaves.set(parts.join("."), value);
        }
        return leaves;
      });
      const headers = [
        ...new Set(rows.flatMap((row) => [...row.keys()])),
      ].sort();
      return [
        returned("matrix", [
          headers,
          ...rows.map((row) =>
            headers.map((key) => (row.has(key) ? row.get(key)! : "")),
          ),
        ]),
        identity("inputsUnchanged", true),
      ];
    },
  }),
);
function difference(a: Json, b: Json): Json {
  if (a === b) return {};
  const ak = a === null ? "null" : Array.isArray(a) ? "array" : typeof a,
    bk = b === null ? "null" : Array.isArray(b) ? "array" : typeof b;
  if (
    ak !== bk ||
    a === null ||
    typeof a !== "object" ||
    b === null ||
    typeof b !== "object"
  )
    return [a, b];
  const out: Record<string, Json> = {};
  for (const key of Object.keys(a))
    if (Object.hasOwn(b, key)) {
      const child = difference(
        Reflect.get(a, key) as Json,
        Reflect.get(b, key) as Json,
      );
      if (Array.isArray(child) || Object.keys(child as object).length)
        Object.defineProperty(out, key, {
          value: child,
          enumerable: true,
          writable: true,
          configurable: true,
        });
    }
  return out;
}
javascriptKits.push(
  kit({
    slug: "differences-between-two-objects",
    schema: jsonPair,
    scenarios: [
      { left: { a: 2, b: 3 }, right: { a: 7, c: 4 } },
      { left: [1, { x: 2 }, 9], right: [1, { x: 4 }] },
      { left: null, right: [] },
    ],
    maximumScenario: {
      left: Array.from({ length: 64 }, (_, i) => ({ a: i, b: [i] })),
      right: Array.from({ length: 64 }, (_, i) => ({ a: -i, b: [i + 1] })),
    },
    random: (r) => ({
      left: { a: r.int(-9, 9), b: [r.int(0, 3)] },
      right: { a: r.int(-9, 9), c: 8, b: [r.int(0, 3)] },
    }),
    reference: () => ({ objectDiff: difference }),
    wrong: () => ({
      objectDiff: (a: Json, b: Json) => (deepSame(a, b) ? {} : [a, b]),
    }),
    drive: (e, s) => {
      const a = structuredClone(s.left),
        b = structuredClone(s.right),
        before = JSON.stringify([a, b]);
      return [
        returned("diff", (e.objectDiff as Function)(a, b)),
        identity("inputsUnchanged", JSON.stringify([a, b]) === before),
      ];
    },
    oracle: (s) => {
      const kind = (v: Json) =>
        v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
      const setOwn = (parent: Record<string, Json>, key: string, value: Json) =>
        Object.defineProperty(parent, key, {
          value, enumerable: true, writable: true, configurable: true,
        });
      const root: Record<string, Json> = {},
        queue: {
          a: Json;
          b: Json;
          parent: Record<string, Json>;
          key: string;
        }[] = [{ a: s.left, b: s.right, parent: root, key: "value" }];
      for (let at = 0; at < queue.length; at++) {
        const node = queue[at]!,
          { a, b, parent, key } = node;
        if (a === b) {
          setOwn(parent, key, {});
          continue;
        }
        if (
          kind(a) !== kind(b) ||
          a === null ||
          b === null ||
          typeof a !== "object" ||
          typeof b !== "object"
        ) {
          setOwn(parent, key, [a, b]);
          continue;
        }
        const child: Record<string, Json> = {};
        setOwn(parent, key, child);
        for (const k of Object.keys(a))
          if (Object.hasOwn(b, k))
            queue.push({
              a: Reflect.get(a, k) as Json,
              b: Reflect.get(b, k) as Json,
              parent: child,
              key: k,
            });
      }
      for (let at = queue.length - 1; at >= 0; at--) {
        const node = queue[at]!,
          v = node.parent[node.key];
        if (
          v &&
          !Array.isArray(v) &&
          typeof v === "object" &&
          !Object.keys(v).length &&
          node !== queue[0]
        )
          delete node.parent[node.key];
      }
      return [returned("diff", root.value!), identity("inputsUnchanged", true)];
    },
  }),
);
const chunkInput = z
  .object({ values: numbers, size: z.number().int().min(1).max(64) })
  .strict();
javascriptKits.push(
  kit({
    slug: "chunk-array",
    schema: chunkInput,
    scenarios: [
      { values: [2, 4, 6, 8, 10], size: 2 },
      { values: [], size: 3 },
      { values: [0, 1], size: 8 },
    ],
    maximumScenario: {
      values: Array.from({ length: 64 }, (_, i) => i),
      size: 1,
    },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 32) }, () => r.int(-9, 9)),
      size: r.int(1, 12),
    }),
    reference: () => ({
      chunk: (a: unknown[], size: number) => {
        const out: unknown[][] = [];
        for (let i = 0; i < a.length; i += size) out.push(a.slice(i, i + size));
        return out;
      },
    }),
    wrong: () => ({
      chunk: (a: unknown[], size: number) => {
        const out: unknown[][] = [];
        for (let i = 0; i < a.length; i += size) out.push(a.slice(i, i + size));
        if (out.length === 1) out[0] = a;
        return out;
      },
    }),
    drive: (e, s) => {
      const marker = { x: 1 },
        source: Json[] = s.values.map((v, i) => (i ? v : marker)),
        before = JSON.stringify(source),
        out = (e.chunk as Function)(source, s.size) as Json[][];
      return [
        returned("chunks", out),
        identity("newOuter", out !== source),
        identity(
          "newChunks",
          out.every((row) => row !== source),
        ),
        identity(
          "elementsPreserved",
          out.flat().every((v, i) => v === source[i]),
        ),
        identity("inputUnchanged", JSON.stringify(source) === before),
      ];
    },
    oracle: (s) => {
      const source: Json[] = s.values.map((v, i) => (i ? v : { x: 1 })),
        rows: Json[][] = [];
      source.forEach((v, i) => {
        const at = Math.floor(i / s.size);
        (rows[at] ??= []).push(v);
      });
      return [
        returned("chunks", rows),
        identity("newOuter", true),
        identity("newChunks", true),
        identity("elementsPreserved", true),
        identity("inputUnchanged", true),
      ];
    },
  }),
);
const flattenInput = z
  .object({
    values: z.array(jsonValue).max(64),
    depth: z.number().int().min(0).max(8),
  })
  .strict();
javascriptKits.push(
  kit({
    slug: "flatten-deeply-nested-array",
    schema: flattenInput,
    scenarios: [
      { values: [1, [2, [3]], { x: 4 }], depth: 1 },
      { values: [[], [1]], depth: 0 },
      { values: [], depth: 8 },
    ],
    maximumScenario: {
      values: Array.from({ length: 32 }, (_, i) => [i, [i + 1]]),
      depth: 2,
    },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 16) }, () => [
        r.int(-9, 9),
        [r.int(-9, 9)],
      ]),
      depth: r.int(0, 3),
    }),
    reference: () => ({
      flatten: (array: unknown[], depth: number) => {
        const out: unknown[] = [];
        const add = (a: unknown[], d: number): void => {
          for (const value of a)
            if (Array.isArray(value) && d > 0) add(value, d - 1);
            else out.push(value);
        };
        add(array, depth);
        return out;
      },
    }),
    wrong: () => ({
      flatten: (array: unknown[], _depth: number) => array.flat(Infinity),
    }),
    drive: (e, s) => {
      const a = structuredClone(s.values),
        before = JSON.stringify(a),
        out = (e.flatten as Function)(a, s.depth) as Json[];
      const expectedRefs = (a as unknown[]).flat(s.depth);
      return [
        returned("flat", out),
        identity("newOuter", out !== a),
        identity(
          "leafReferences",
          out.length === expectedRefs.length &&
            out.every((v, i) => v === expectedRefs[i]),
        ),
        identity("inputUnchanged", JSON.stringify(a) === before),
      ];
    },
    oracle: (s) => [
      returned("flat", (s.values as unknown[]).flat(s.depth)),
      identity("newOuter", true),
      identity("leafReferences", true),
      identity("inputUnchanged", true),
    ],
  }),
);
const lastInput = z
  .object({ values: numbers, mode: z.enum(["number", "undefined", "object"]) })
  .strict();
const descriptorObservation = (
  label: string,
  object: object,
  key: string,
): Observation => {
  const d = Object.getOwnPropertyDescriptor(object, key);
  return {
    tag: "descriptor",
    label,
    value: {
      exists: !!d,
      enumerable: d?.enumerable ?? true,
      writable: d?.writable ?? false,
      configurable: d?.configurable ?? false,
    },
  };
};
javascriptKits.push(
  kit({
    slug: "array-prototype-last",
    schema: lastInput,
    scenarios: [
      { values: [8, 0], mode: "number" },
      { values: [], mode: "number" },
      { values: [3], mode: "undefined" },
      { values: [1], mode: "object" },
    ],
    maximumScenario: { values: Array<number>(64).fill(0), mode: "number" },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 32) }, () => r.int(-3, 3)),
      mode: (["number", "undefined", "object"] as const)[r.int(0, 2)]!,
    }),
    reference: (env) => ({
      installLast: () =>
        Object.defineProperty(env.realm.Array.prototype, "last", {
          configurable: true,
          writable: true,
          enumerable: false,
          value: function (this: unknown[]) {
            if (!Array.isArray(this))
              throw new env.realm.TypeError("Array receiver required");
            return this.length ? this[this.length - 1] : -1;
          },
        }),
    }),
    wrong: (env) => ({
      installLast: () =>
        Object.defineProperty(env.realm.Array.prototype, "last", {
          configurable: true,
          writable: true,
          enumerable: false,
          value: function (this: unknown[]) {
            return this[this.length - 1] || -1;
          },
        }),
    }),
    drive: (e, s, env) => {
      (e.installLast as Function)();
      const a = env.realm.makeArray();
      a.push(...s.values);
      if (s.mode !== "number") {
        if (!a.length) a.push(0);
        a[a.length - 1] = s.mode === "undefined" ? undefined : { x: 1 };
      }
      const method = Reflect.get(env.realm.Array.prototype, "last") as Function,
        value = Reflect.apply(method, a, []);
      const out = [
        returned("last", value as Json | undefined),
        identity("elementIdentity", !a.length || value === a[a.length - 1]),
        descriptorObservation("last", env.realm.Array.prototype, "last"),
      ];
      let rejected = false;
      try {
        Reflect.apply(method, {}, []);
      } catch (error) {
        rejected = (error as Error).name === "TypeError";
      }
      out.push(state("invalidReceiverTypeError", rejected));
      return out;
    },
    oracle: (s) => {
      const value =
        s.mode === "undefined"
          ? undefined
          : s.mode === "object"
            ? { x: 1 }
            : s.values.length
              ? s.values[s.values.length - 1]!
              : -1;
      return [
        returned("last", value),
        identity("elementIdentity", true),
        {
          tag: "descriptor",
          label: "last",
          value: {
            exists: true,
            enumerable: false,
            writable: true,
            configurable: true,
          },
        },
        state("invalidReceiverTypeError", true),
      ];
    },
  }),
);
const groupInput = z
  .object({ values: numbers, mode: z.enum(["parity", "dangerous"]) })
  .strict();
const groupKey = (mode: string, v: number, i: number) =>
  mode === "parity"
    ? String(Math.abs(v) % 2)
    : ["__proto__", "constructor", "safe"][i % 3]!;
javascriptKits.push(
  kit({
    slug: "group-by",
    schema: groupInput,
    scenarios: [
      { values: [2, 3, 4], mode: "parity" },
      { values: [1, 2, 3, 4], mode: "dangerous" },
      { values: [], mode: "parity" },
    ],
    maximumScenario: {
      values: Array.from({ length: 64 }, (_, i) => i),
      mode: "dangerous",
    },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 32) }, () => r.int(-9, 9)),
      mode: r.int(0, 1) ? "parity" : "dangerous",
    }),
    reference: (env) => ({
      installGroupBy: () =>
        Object.defineProperty(env.realm.Array.prototype, "groupBy", {
          enumerable: false,
          writable: true,
          configurable: true,
          value: function (this: unknown[], fn: Function) {
            const out = Object.create(null) as Record<string, unknown[]>;
            for (let i = 0; i < this.length; i++) {
              const value = this[i],
                key = Reflect.apply(fn, undefined, [value, i]) as string;
              (out[key] ??= []).push(value);
            }
            return out;
          },
        }),
    }),
    wrong: (env) => ({
      installGroupBy: () =>
        Object.defineProperty(env.realm.Array.prototype, "groupBy", {
          enumerable: true,
          writable: true,
          configurable: true,
          value: function (this: unknown[], fn: Function) {
            const out: Record<string, unknown[]> = {};
            for (let i = 0; i < this.length; i++) {
              const key = Reflect.apply(fn, undefined, [this[i], i]) as string;
              if (!Object.hasOwn(out, key))
                Object.defineProperty(out, key, {
                  value: [],
                  enumerable: true,
                  writable: true,
                  configurable: true,
                });
              out[key]!.push(this[i]);
            }
            return out;
          },
        }),
    }),
    drive: (e, s, env) => {
      (e.installGroupBy as Function)();
      const a = env.realm.makeArray();
      a.push(...s.values.map((v) => Object.freeze({ v })));
      const events: Observation[] = observationLog();
      const result = Reflect.apply(
        Reflect.get(env.realm.Array.prototype, "groupBy") as Function,
        a,
        [
          function (this: unknown, value: { v: number }, i: number) {
            events.push(
              callback(String(i), {
                value: value.v,
                index: i,
                undefinedReceiver: this === undefined,
              }),
            );
            return groupKey(s.mode, value.v, i);
          },
        ],
      ) as Record<string, Json[]>;
      return [
        ...events,
        returned("groups", result),
        identity("nullPrototype", Object.getPrototypeOf(result) === null),
        identity(
          "elementIdentity",
          a.every((value, i) =>
            result[groupKey(s.mode, (value as { v: number }).v, i)]?.includes(
              value as Json,
            ),
          ),
        ),
        descriptorObservation("groupBy", env.realm.Array.prototype, "groupBy"),
      ];
    },
    oracle: (s) => {
      const groups: Record<string, Json[]> = {};
      s.values.forEach((v, i) => {
        const key = groupKey(s.mode, v, i);
        if (!Object.hasOwn(groups, key))
          Object.defineProperty(groups, key, {
            value: [],
            enumerable: true,
            writable: true,
            configurable: true,
          });
        groups[key]!.push({ v });
      });
      return [
        ...s.values.map((v, i) =>
          callback(String(i), { value: v, index: i, undefinedReceiver: true }),
        ),
        returned("groups", groups),
        identity("nullPrototype", true),
        identity("elementIdentity", true),
        {
          tag: "descriptor",
          label: "groupBy",
          value: {
            exists: true,
            enumerable: false,
            writable: true,
            configurable: true,
          },
        },
      ];
    },
  }),
);
const instanceInput = z
  .object({
    id: z.enum([
      "sameName",
      "subclass",
      "number",
      "boolean",
      "string",
      "null",
      "nullPrototype",
      "invalidConstructor",
      "object",
    ]),
  })
  .strict();
javascriptKits.push(
  kit({
    slug: "check-if-object-instance-of-class",
    schema: instanceInput,
    scenarios: [
      { id: "sameName" },
      { id: "subclass" },
      { id: "number" },
      { id: "boolean" },
      { id: "string" },
      { id: "null" },
      { id: "nullPrototype" },
      { id: "invalidConstructor" },
      { id: "object" },
    ],
    maximumScenario: { id: "subclass" },
    random: (r) => ({
      id: (
        [
          "sameName",
          "subclass",
          "number",
          "boolean",
          "string",
          "null",
          "nullPrototype",
          "invalidConstructor",
          "object",
        ] as const
      )[r.int(0, 8)]!,
    }),
    reference: () => ({
      checkIfInstanceOf: (value: unknown, ctor: unknown) => {
        if (
          typeof ctor !== "function" ||
          !ctor.prototype ||
          typeof ctor.prototype !== "object" ||
          value == null
        )
          return false;
        let current = Object.getPrototypeOf(Object(value));
        while (current) {
          if (current === ctor.prototype) return true;
          current = Object.getPrototypeOf(current);
        }
        return false;
      },
    }),
    wrong: () => ({
      checkIfInstanceOf: (value: unknown, ctor: unknown) =>
        value != null &&
        typeof ctor === "function" &&
        Object(value).constructor?.name === ctor.name,
    }),
    drive: (e, s) => {
      const A = class Same {},
        B = class Same {},
        Child = class extends A {};
      const table: Record<string, [unknown, unknown]> = {
        sameName: [new A(), B],
        subclass: [new Child(), A],
        number: [3, Number],
        boolean: [false, Boolean],
        string: ["x", String],
        null: [null, Object],
        nullPrototype: [Object.create(null), Object],
        invalidConstructor: [{}, () => 0],
        object: [3, Object],
      };
      return [
        returned(
          "instance",
          (e.checkIfInstanceOf as Function)(...table[s.id]!),
        ),
      ];
    },
    oracle: (s) => [
      returned(
        "instance",
        ["subclass", "number", "boolean", "string", "object"].includes(s.id),
      ),
    ],
  }),
);
const contextInput = z
  .object({
    mode: z.enum([
      "frozen",
      "null",
      "undefined",
      "number",
      "string",
      "boolean",
    ]),
    args: numbers.max(8),
  })
  .strict();
javascriptKits.push(
  kit<z.infer<typeof contextInput>>({
    slug: "call-function-with-custom-context",
    schema: contextInput,
    scenarios: [
      { mode: "frozen", args: [1, 2] },
      { mode: "null", args: [] },
      { mode: "undefined", args: [3] },
      { mode: "number", args: [0] },
    ],
    maximumScenario: { mode: "frozen", args: Array<number>(8).fill(1000000) },
    random: (r) => ({
      mode: (
        ["frozen", "null", "undefined", "number", "string", "boolean"] as const
      )[r.int(0, 5)]!,
      args: Array.from({ length: r.int(0, 8) }, () => r.int(-9, 9)),
    }),
    reference: (env) => ({
      installCallWithContext: () =>
        Object.defineProperty(env.realm.Function.prototype, "callWithContext", {
          enumerable: false,
          writable: true,
          configurable: true,
          value: function (
            this: unknown,
            context: unknown,
            ...args: unknown[]
          ) {
            if (typeof this !== "function")
              throw new env.realm.TypeError("Callable receiver required");
            return Reflect.apply(this, context, args);
          },
        }),
    }),
    wrong: (env) => ({
      installCallWithContext: () =>
        Object.defineProperty(env.realm.Function.prototype, "callWithContext", {
          enumerable: false,
          writable: true,
          configurable: true,
          value: function (
            this: Function,
            context: unknown,
            ...args: unknown[]
          ) {
            return Reflect.apply(this, Object(context), args);
          },
        }),
    }),
    drive: (e, s, env) => {
      (e.installCallWithContext as Function)();
      const method = Reflect.get(
          env.realm.Function.prototype,
          "callWithContext",
        ) as Function,
        fn = env.realm.makeFunction(),
        contexts = {
          frozen: env.receiverA,
          null: null,
          undefined: undefined,
          number: 7,
          string: "hi",
          boolean: false,
        },
        context = contexts[s.mode],
        result = Reflect.apply(method, fn, [context, ...s.args]) as {
          receiver: unknown;
          args: Json[];
        };
      let invalid = false;
      try {
        Reflect.apply(method, {}, [context]);
      } catch (error) {
        invalid = (error as Error).name === "TypeError";
      }
      const thrower = function () {
        throw env.errorA;
      };
      let sameThrow = false;
      try {
        Reflect.apply(method, thrower, [context]);
      } catch (error) {
        sameThrow = error === env.errorA;
      }
      return [
        identity("exactReceiver", result.receiver === context),
        returned("arguments", result.args),
        identity("returnIdentity", Reflect.apply(method, () => env.receiverB,
          [context, ...s.args]) === env.receiverB),
        state("noncallableTypeError", invalid),
        identity("throwIdentity", sameThrow),
        identity(
          "contextUnchanged",
          Object.isFrozen(env.receiverA) &&
            Object.keys(env.receiverA).join(",") === "fixture",
        ),
        descriptorObservation(
          "callWithContext",
          env.realm.Function.prototype,
          "callWithContext",
        ),
      ];
    },
    oracle: (s) => [
      identity("exactReceiver", true),
      returned("arguments", s.args),
      identity("returnIdentity", true),
      state("noncallableTypeError", true),
      identity("throwIdentity", true),
      identity("contextUnchanged", true),
      {
        tag: "descriptor",
        label: "callWithContext",
        value: {
          exists: true,
          enumerable: false,
          writable: true,
          configurable: true,
        },
      },
    ],
  }),
);
type Listener = { fn: Function; active: boolean };
function emitterClass(broken = false) {
  return class EventEmitter {
    private listeners = new Map<string, Listener[]>();
    subscribe(name: string, fn: Function) {
      const entry = { fn, active: true };
      const list = this.listeners.get(name) ?? [];
      list.push(entry);
      this.listeners.set(name, list);
      return {
        unsubscribe: () => {
          if (!entry.active) return;
          entry.active = false;
          this.listeners.set(
            name,
            (this.listeners.get(name) ?? []).filter((x) =>
              broken ? x.fn !== fn : x !== entry,
            ),
          );
        },
      };
    }
    emit(name: string, args: unknown[] = []) {
      const list = this.listeners.get(name) ?? [],
        snapshot = broken ? list : list.slice(),
        out: unknown[] = [];
      for (const listener of snapshot)
        out.push(Reflect.apply(listener.fn, undefined, args));
      return out;
    }
  };
}
const emitterInput = z
  .object({
    mode: z.enum(["duplicates", "snapshot", "reentrant", "throw", "bulk"]),
    count: z.number().int().min(1).max(64),
  })
  .strict();
javascriptKits.push(
  kit({
    slug: "event-emitter",
    schema: emitterInput,
    scenarios: [
      { mode: "duplicates", count: 1 },
      { mode: "snapshot", count: 1 },
      { mode: "reentrant", count: 1 },
      { mode: "throw", count: 1 },
    ],
    maximumScenario: { mode: "bulk", count: 64 },
    random: (r) => ({
      mode: (["duplicates", "snapshot", "reentrant", "throw", "bulk"] as const)[
        r.int(0, 4)
      ]!,
      count: r.int(1, 64),
    }),
    reference: () => ({ EventEmitter: emitterClass() }),
    wrong: () => ({ EventEmitter: emitterClass(true) }),
    drive: (e, s, env) => {
      const E = e.EventEmitter as ReturnType<typeof emitterClass>,
        emitter = new E(),
        out: Observation[] = observationLog();
      const listen = (name: string) =>
        function (this: unknown, value: number) {
          out.push(
            callback(name, { value, undefinedReceiver: this === undefined }),
          );
          return name + ":" + value;
        };
      if (s.mode === "duplicates") {
        const fn = listen("d"),
          a = emitter.subscribe("x", fn),
          b = emitter.subscribe("x", fn);
        out.push(identity("distinctHandles", a !== b));
        out.push(returned("first", emitter.emit("x", [2]) as Json));
        a.unsubscribe();
        a.unsubscribe();
        out.push(returned("second", emitter.emit("x", [3]) as Json));
      } else if (s.mode === "snapshot") {
        let b: { unsubscribe(): void };
        emitter.subscribe("x", function (this: unknown, value: number) {
          out.push(
            callback("a", { value, undefinedReceiver: this === undefined }),
          );
          b.unsubscribe();
          emitter.subscribe("x", listen("c"));
          return "a:" + value;
        });
        b = emitter.subscribe("x", listen("b"));
        out.push(returned("first", emitter.emit("x", [2]) as Json));
        out.push(returned("second", emitter.emit("x", [3]) as Json));
      } else if (s.mode === "reentrant") {
        let depth = 0;
        emitter.subscribe("x", function (this: unknown, value: number) {
          out.push(
            callback("a", { value, undefinedReceiver: this === undefined }),
          );
          if (!depth) {
            depth = 1;
            out.push(returned("nested", emitter.emit("x", [9]) as Json));
            depth = 0;
          }
          return "a:" + value;
        });
        emitter.subscribe("x", listen("b"));
        out.push(returned("outer", emitter.emit("x", [2]) as Json));
      } else if (s.mode === "throw") {
        const a = emitter.subscribe(
          "x",
          function (this: unknown, value: number) {
            out.push(
              callback("a", { value, undefinedReceiver: this === undefined }),
            );
            throw env.errorA;
          },
        );
        emitter.subscribe("x", listen("b"));
        try {
          emitter.emit("x", [2]);
        } catch (error) {
          out.push(thrown("first", { sameError: error === env.errorA }));
        }
        a.unsubscribe();
        out.push(returned("second", emitter.emit("x", [3]) as Json));
      } else {
        for (let i = 0; i < s.count; i++)
          emitter.subscribe("x", listen(String(i)));
        out.push(returned("bulk", emitter.emit("x", [5]) as Json));
      }
      out.push(returned("missing", emitter.emit("absent", []) as Json));
      return out;
    },
    oracle: (s) => {
      const event = (name: string, value: number) =>
        callback(name, { value, undefinedReceiver: true });
      let out: Observation[];
      if (s.mode === "duplicates")
        out = [
          identity("distinctHandles", true),
          event("d", 2),
          event("d", 2),
          returned("first", ["d:2", "d:2"]),
          event("d", 3),
          returned("second", ["d:3"]),
        ];
      else if (s.mode === "snapshot")
        out = [
          event("a", 2),
          event("b", 2),
          returned("first", ["a:2", "b:2"]),
          event("a", 3),
          event("c", 3),
          returned("second", ["a:3", "c:3"]),
        ];
      else if (s.mode === "reentrant")
        out = [
          event("a", 2),
          event("a", 9),
          event("b", 9),
          returned("nested", ["a:9", "b:9"]),
          event("b", 2),
          returned("outer", ["a:2", "b:2"]),
        ];
      else if (s.mode === "throw")
        out = [
          event("a", 2),
          thrown("first", { sameError: true }),
          event("b", 3),
          returned("second", ["b:3"]),
        ];
      else
        out = [
          ...Array.from({ length: s.count }, (_, i) => event(String(i), 5)),
          returned(
            "bulk",
            Array.from({ length: s.count }, (_, i) => i + ":5"),
          ),
        ];
      out.push(returned("missing", []));
      return out;
    },
  }),
);
const wrapperInput = z.object({ values: numbers }).strict();
function wrapperClass(copy: boolean) {
  return class ArrayWrapper {
    private values: number[];
    constructor(values: number[]) {
      this.values = copy ? values.slice() : values;
    }
    valueOf() {
      return this.values.reduce((sum, v) => sum + v, 0);
    }
    toString() {
      return "[" + this.values.join(",") + "]";
    }
  };
}
javascriptKits.push(
  kit({
    slug: "array-wrapper",
    schema: wrapperInput,
    scenarios: [{ values: [2, -1, 4] }, { values: [] }, { values: [0] }],
    maximumScenario: { values: Array<number>(64).fill(1000000) },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 32) }, () => r.int(-9, 9)),
    }),
    reference: () => ({ ArrayWrapper: wrapperClass(true) }),
    wrong: () => ({ ArrayWrapper: wrapperClass(false) }),
    drive: (e, s) => {
      const C = e.ArrayWrapper as ReturnType<typeof wrapperClass>,
        source = s.values.slice(),
        a = new C(source),
        b = new C([1, 2]);
      if (source.length) source[0] = 999;
      else source.push(999);
      return [
        returned("numeric", +a),
        returned("string", String(a)),
        returned(
          "addition",
          (a as unknown as number) + (b as unknown as number),
        ),
      ];
    },
    oracle: (s) => {
      let sum = 0;
      for (const value of s.values) sum += value;
      return [
        returned("numeric", sum),
        returned("string", "[" + s.values.join(",") + "]"),
        returned("addition", sum + 3),
      ];
    },
  }),
);
const fibonacciInput = z
  .object({ take: z.number().int().min(0).max(70) })
  .strict();
function iteratorObservation(
  label: string,
  result: IteratorResult<unknown>,
): Observation {
  return {
    tag: "iterator",
    label,
    value: {
      done: result.done === true,
      ...(result.value === undefined
        ? { undefined: true }
        : { value: result.value as Json }),
    },
  };
}
javascriptKits.push(
  kit({
    slug: "generate-fibonacci-sequence",
    schema: fibonacciInput,
    scenarios: [{ take: 7 }, { take: 0 }, { take: 2 }],
    maximumScenario: { take: 70 },
    random: (r) => ({ take: r.int(0, 70) }),
    reference: () => ({
      fibonacci: function* () {
        let a = 0,
          b = 1;
        for (;;) {
          yield a;
          [a, b] = [b, a + b];
        }
      },
    }),
    wrong: () => ({
      fibonacci: function* () {
        let a = 1,
          b = 1;
        for (;;) {
          yield a;
          [a, b] = [b, a + b];
        }
      },
    }),
    drive: (e, s) => {
      const make = e.fibonacci as () => Generator<number, unknown, unknown>,
        a = make(),
        b = make(),
        out: Observation[] = [identity("independentIterators", a !== b)];
      for (let i = 0; i < s.take; i++)
        out.push(iteratorObservation(String(i), a.next()));
      out.push(iteratorObservation("fresh", b.next()));
      out.push(iteratorObservation("return", a.return("stop")));
      out.push(iteratorObservation("afterReturn", a.next()));
      return out;
    },
    oracle: (s) => {
      const choose = (n: number, k: number) => {
        let value = 1n;
        for (let i = 1; i <= k; i++)
          value = (value * BigInt(n - i + 1)) / BigInt(i);
        return value;
      };
      const out: Observation[] = [identity("independentIterators", true)];
      for (let n = 0; n < s.take; n++) {
        let f = 0n;
        for (let k = 0; k <= Math.floor((n - 1) / 2); k++)
          f += choose(n - 1 - k, k);
        out.push(
          iteratorObservation(String(n), { value: Number(f), done: false }),
        );
      }
      out.push(
        iteratorObservation("fresh", { value: 0, done: false }),
        iteratorObservation("return", { value: "stop", done: true }),
        iteratorObservation("afterReturn", { value: undefined, done: true }),
      );
      return out;
    },
  }),
);
const nestedInput = z
  .object({
    values: z.array(jsonValue).max(64),
    take: z.number().int().min(0).max(70),
    mutate: z.boolean(),
  })
  .strict()
  .refine(
    (s) =>
      !s.mutate ||
      (s.values.length === 2 &&
        s.values[0] === 1 &&
        Array.isArray(s.values[1]) &&
        s.values[1].length === 2 &&
        s.values[1][0] === 2 &&
        s.values[1][1] === 3),
  );
javascriptKits.push(
  kit({
    slug: "nested-array-generator",
    schema: nestedInput,
    scenarios: [
      { values: [1, [2, 3]], take: 5, mutate: true },
      { values: [[], [4, [5]], { x: 2 }], take: 4, mutate: false },
      { values: [], take: 0, mutate: false },
    ],
    maximumScenario: {
      values: [Array.from({ length: 64 }, (_, i) => i)],
      take: 70,
      mutate: false,
    },
    random: (r) => ({
      values: Array.from({ length: r.int(0, 16) }, () => [
        r.int(-9, 9),
        [r.int(-9, 9)],
      ]),
      take: r.int(0, 40),
      mutate: false,
    }),
    reference: () => ({
      inorderTraversal: function* (
        nested: Json[],
      ): Generator<Json, unknown, unknown> {
        for (const item of nested)
          if (Array.isArray(item)) yield* walkNested(item);
          else yield item;
        function* walkNested(a: Json[]): Generator<Json, unknown, unknown> {
          for (const item of a)
            if (Array.isArray(item)) yield* walkNested(item);
            else yield item;
          return undefined;
        }
        return undefined;
      },
    }),
    wrong: () => ({
      inorderTraversal: function* (nested: Json[]) {
        const values = (nested as unknown[]).flat(Infinity);
        for (const item of values) yield item;
      },
    }),
    drive: (e, s) => {
      const a = structuredClone(s.values),
        make = e.inorderTraversal as (
          v: Json[],
        ) => Generator<Json, unknown, unknown>,
        iterator = make(a),
        other = make(a),
        out: Observation[] = [
          identity("independentIterators", iterator !== other),
        ];
      for (let i = 0; i < s.take; i++) {
        const item = iterator.next();
        out.push(iteratorObservation(String(i), item));
        if (s.mutate && i === 0) (a[1] as Json[])[0] = 9;
        if (item.done) break;
      }
      out.push(
        iteratorObservation("return", iterator.return("stop")),
        iteratorObservation("afterReturn", iterator.next()),
      );
      return out;
    },
    oracle: (s) => {
      const a = structuredClone(s.values);
      if (s.mutate && s.take > 0) (a[1] as Json[])[0] = 9;
      const values = (a as unknown[]).flat(Infinity) as Json[],
        out: Observation[] = [identity("independentIterators", true)];
      for (let i = 0; i < s.take; i++) {
        const done = i >= values.length;
        out.push(
          iteratorObservation(String(i), {
            value: done ? undefined : values[i],
            done,
          }),
        );
        if (done) break;
      }
      out.push(
        iteratorObservation("return", { value: "stop", done: true }),
        iteratorObservation("afterReturn", { value: undefined, done: true }),
      );
      return out;
    },
  }),
);
const delay = z.number().int().min(0).max(1000);
const sleepInput = z.object({ delay }).strict();
javascriptKits.push(
  kit({
    slug: "sleep",
    schema: sleepInput,
    scenarios: [{ delay: 0 }, { delay: 3 }, { delay: 10 }],
    maximumScenario: { delay: 1000 },
    random: (r) => ({ delay: r.int(0, 1000) }),
    reference: (env) => ({
      sleep: (ms: number) =>
        new Promise<void>((resolve) => {
          env.clock.setTimeout(resolve, ms);
        }),
    }),
    wrong: () => ({ sleep: (_ms: number) => Promise.resolve() }),
    drive: async (e, s, env) => {
      const p = (e.sleep as Function)(s.delay) as Promise<void>,
        out: Observation[] = [identity("nativePromise", p instanceof Promise)];
      await trackPromise(p, env.clock, out, "sleep");
      out.push(
        state(
          "pendingBeforeAdvance",
          !out.some(
            (x) =>
              x.tag === "promise" &&
              x.value &&
              Reflect.get(x.value as object, "state") === "fulfilled",
          ),
        ),
      );
      await env.clock.advanceTo(s.delay);
      out.push(state("activeTimers", env.clock.activeTimers));
      return out;
    },
    oracle: (s): Observation[] => [
      identity("nativePromise", true),
      { tag: "promise", label: "sleep", value: { state: "pending", time: 0 } },
      state("pendingBeforeAdvance", true),
      {
        tag: "promise",
        label: "sleep",
        value: { state: "fulfilled", time: s.delay, undefined: true },
      },
      state("activeTimers", 0),
    ],
  }),
);
const limitInput = z
  .object({
    timeout: delay,
    delay,
    value: scalar,
    objectResult: z.boolean(),
    mode: z.enum(["resolve", "reject", "syncThrow", "fulfilled", "rejected"]),
  })
  .strict();
function timeLimitFactory(env: AuthorEnvironment, timeoutFirst: boolean) {
  return (fn: Function, ms: number) =>
    function (this: unknown, ...args: unknown[]) {
      const receiver = this;
      return new Promise((resolve, reject) => {
        let timer: number | undefined;
        const expire = () => {
          timer = env.clock.setTimeout(() => reject("Time Limit Exceeded"), ms);
        };
        if (timeoutFirst) expire();
        let returnedValue: unknown;
        try {
          returnedValue = Reflect.apply(fn, receiver, args);
        } catch (error) {
          env.clock.clearTimeout(timer);
          reject(error);
          return;
        }
        if (!timeoutFirst) expire();
        Promise.resolve(returnedValue).then(
          (value) => {
            env.clock.clearTimeout(timer);
            resolve(value);
          },
          (error) => {
            env.clock.clearTimeout(timer);
            reject(error);
          },
        );
      });
    };
}
javascriptKits.push(
  kit({
    slug: "promise-time-limit",
    schema: limitInput,
    scenarios: [
      { timeout: 5, delay: 4, value: 9, objectResult: false, mode: "resolve" },
      { timeout: 5, delay: 5, value: 9, objectResult: false, mode: "resolve" },
      { timeout: 0, delay: 0, value: -3, objectResult: false, mode: "fulfilled" },
      { timeout: 3, delay: 1, value: -3, objectResult: false, mode: "reject" },
      { timeout: 0, delay: 0, value: -3, objectResult: false, mode: "syncThrow" },
      { timeout: 0, delay: 0, value: -3, objectResult: false, mode: "rejected" },
      { timeout: 4, delay: 1, value: 17, objectResult: true, mode: "resolve" },
    ],
    maximumScenario: { timeout: 1000, delay: 1000, value: -3, objectResult: false, mode: "reject" },
    random: (r) => ({
      timeout: r.int(0, 20),
      delay: r.int(0, 20),
      value: r.int(-1000000, 1000000),
      objectResult: !!r.int(0, 1),
      mode: (
        ["resolve", "reject", "syncThrow", "fulfilled", "rejected"] as const
      )[r.int(0, 4)]!,
    }),
    reference: (env) => ({ timeLimit: timeLimitFactory(env, true) }),
    wrong: (env) => ({ timeLimit: timeLimitFactory(env, false) }),
    drive: async (e, s, env) => {
      const out: Observation[] = observationLog();
      const fn = function (this: unknown, ...args: unknown[]) {
        out.push(
          callback("fn", {
            time: env.clock.now,
            receiverA: this === env.receiverA,
            args: [args[0] as Json, args[1] === env.receiverB ? "receiver-b" : "other"],
          }),
        );
        if (s.mode === "syncThrow") throw env.errorA;
        if (s.mode === "fulfilled") return Promise.resolve(s.objectResult ? args[1] : args[0]);
        if (s.mode === "rejected") return Promise.reject(env.errorA);
        return new Promise((resolve, reject) => {
          env.clock.setTimeout(
            () => (s.mode === "reject" ? reject(env.errorA) : resolve(s.objectResult ? args[1] : args[0])),
            s.delay,
          );
        });
      };
      const wrapped = (e.timeLimit as Function)(fn, s.timeout),
        p = Reflect.apply(wrapped, env.receiverA, [s.value, env.receiverB]) as Promise<unknown>;
      out.push(identity("nativePromise", p instanceof Promise));
      await trackPromise(p, env.clock, out, "limited", (value) =>
        value === env.errorA
          ? { sameError: true, fixture: "error-a" }
          : value === env.receiverB
            ? { sameValue: true, fixture: "receiver-b" }
            : (value as Json),
      );
      await env.clock.advanceTo(Math.max(s.delay, s.timeout));
      out.push(state("activeTimers", env.clock.activeTimers));
      return out;
    },
    oracle: (s): Observation[] => {
      const immediate = ["syncThrow", "fulfilled", "rejected"].includes(s.mode),
        timeout = !immediate && s.delay >= s.timeout,
        rejected =
          timeout ||
          s.mode === "reject" ||
          s.mode === "syncThrow" ||
          s.mode === "rejected",
        time = immediate ? 0 : Math.min(s.delay, s.timeout),
        value: Json = timeout
          ? "Time Limit Exceeded"
          : rejected
            ? { sameError: true, fixture: "error-a" }
            : s.objectResult ? { sameValue: true, fixture: "receiver-b" } : s.value;
      return [
        callback("fn", { time: 0, receiverA: true, args: [s.value, "receiver-b"] }),
        identity("nativePromise", true),
        {
          tag: "promise",
          label: "limited",
          value: { state: "pending", time: 0 },
        },
        {
          tag: "promise",
          label: "limited",
          value: { state: rejected ? "rejected" : "fulfilled", time, value },
        },
        state("activeTimers", 0),
      ];
    },
  }),
);
const poolInput = z
  .object({
    mode: z.enum(["order", "reject", "rejectTwice", "syncThrow", "empty", "bulk"]),
    limit: z.number().int().min(1).max(64),
    delay: z.number().int().min(0).max(100),
  })
  .strict();
const poolSize = (mode: string) =>
  mode === "empty" ? 0 : mode === "bulk" ? 64 : 3;
const taskDelay = (mode: string, index: number, base: number) =>
  mode === "bulk" ? base : [3 * base, base, 2 * base][index]!;
function poolFactory() {
  return (tasks: (() => Promise<unknown>)[], limit: number) =>
    new Promise<unknown[]>((resolve, reject) => {
      if (!tasks.length) {
        resolve([]);
        return;
      }
      const results: unknown[] = Array(tasks.length);
      let next = 0,
        active = 0,
        done = 0,
        failed = false;
      const start = (): void => {
        while (!failed && active < limit && next < tasks.length) {
          const index = next++;
          active++;
          let promise: Promise<unknown>;
          try {
            promise = Reflect.apply(tasks[index]!, undefined, []);
          } catch (error) {
            active--;
            failed = true;
            reject(error);
            return;
          }
          Promise.resolve(promise).then(
            (value) => {
              active--;
              results[index] = value;
              done++;
              if (!failed) {
                if (done === tasks.length) resolve(results);
                else start();
              }
            },
            (error) => {
              active--;
              if (!failed) {
                failed = true;
                reject(error);
              }
            },
          );
        }
      };
      start();
    });
}
javascriptKits.push(
  kit({
    slug: "promise-pool",
    schema: poolInput,
    scenarios: [
      { mode: "order", limit: 2, delay: 3 },
      { mode: "reject", limit: 2, delay: 2 },
      { mode: "rejectTwice", limit: 3, delay: 2 },
      { mode: "syncThrow", limit: 3, delay: 2 },
      { mode: "empty", limit: 1, delay: 0 },
    ],
    maximumScenario: { mode: "bulk", limit: 64, delay: 100 },
    random: (r) => ({
      mode: (["order", "reject", "rejectTwice", "syncThrow", "empty", "bulk"] as const)[
        r.int(0, 5)
      ]!,
      limit: r.int(1, 64),
      delay: r.int(0, 50),
    }),
    reference: () => ({ promisePool: poolFactory() }),
    wrong: () => ({
      promisePool: (tasks: (() => Promise<unknown>)[], _limit: number) =>
        Promise.all(tasks.map((fn) => Promise.resolve().then(fn))),
    }),
    drive: async (e, s, env) => {
      const out: Observation[] = observationLog();
      let active = 0,
        peak = 0;
      const tasks = Array.from(
        { length: poolSize(s.mode) },
        (_, index) => () => {
          active++;
          peak = Math.max(peak, active);
          out.push(callback("start", { index, time: env.clock.now }));
          if (s.mode === "syncThrow" && index === 1) {
            active--;
            throw env.errorA;
          }
          return new Promise((resolve, reject) =>
            env.clock.setTimeout(
              () => {
                active--;
                const rejected = (s.mode === "reject" || s.mode === "rejectTwice") && index === 1 ||
                  s.mode === "rejectTwice" && index === 2;
                out.push(
                  callback("finish", {
                    index,
                    time: env.clock.now,
                    status: rejected ? "rejected" : "fulfilled",
                  }),
                );
                if (rejected) reject(index === 2 ? env.errorB : env.errorA);
                else resolve(index + 10);
              },
              taskDelay(s.mode, index, s.delay),
            ),
          );
        },
      );
      const p = (e.promisePool as Function)(tasks, s.limit) as Promise<
        unknown[]
      >;
      out.push(identity("nativePromise", p instanceof Promise));
      await trackPromise(p, env.clock, out, "pool", (value) =>
        value === env.errorA
          ? { sameError: true, fixture: "error-a" }
          : (value as Json),
      );
      await env.clock.advanceTo(7000);
      out.push(
        state("peakActive", peak),
        state("activeAtEnd", active),
        state("activeTimers", env.clock.activeTimers),
      );
      return out;
    },
    oracle: (s) => {
      const n = poolSize(s.mode),
        out: Observation[] = observationLog(),
        jobs: { index: number; time: number; sequence: number }[] = [],
        results: number[] = Array(n);
      let next = 0,
        active = 0,
        peak = 0,
        finished = 0,
        failed = false,
        settled = false,
        sequence = 0;
      const reject = (time: number) => {
        failed = true;
        settled = true;
        out.push({
          tag: "promise",
          label: "pool",
          value: {
            state: "rejected",
            time,
            value: { sameError: true, fixture: "error-a" },
          },
        });
      };
      let initialThrow = false;
      const launch = (time: number, initial = false) => {
        while (!failed && active < s.limit && next < n) {
          const index = next++;
          active++;
          peak = Math.max(peak, active);
          out.push(callback("start", { index, time }));
          if (s.mode === "syncThrow" && index === 1) {
            active--;
            failed = true;
            if (initial) initialThrow = true;
            else reject(time);
            break;
          }
          jobs.push({
            index,
            time: time + taskDelay(s.mode, index, s.delay),
            sequence: sequence++,
          });
        }
      };
      launch(0, true);
      out.push(identity("nativePromise", true), {
        tag: "promise",
        label: "pool",
        value: { state: "pending", time: 0 },
      });
      if (initialThrow) reject(0);
      if (!n) {
        settled = true;
        out.push({
          tag: "promise",
          label: "pool",
          value: { state: "fulfilled", time: 0, value: [] },
        });
      }
      while (jobs.length) {
        jobs.sort((a, b) => a.time - b.time || a.sequence - b.sequence);
        const job = jobs.shift()!;
        active--;
        const rejected = (s.mode === "reject" || s.mode === "rejectTwice") && job.index === 1 ||
          s.mode === "rejectTwice" && job.index === 2;
        out.push(
          callback("finish", {
            index: job.index,
            time: job.time,
            status: rejected ? "rejected" : "fulfilled",
          }),
        );
        if (rejected) {
          if (!settled) reject(job.time);
        } else {
          results[job.index] = job.index + 10;
          finished++;
          if (!failed) {
            if (finished === n) {
              settled = true;
              out.push({
                tag: "promise",
                label: "pool",
                value: { state: "fulfilled", time: job.time, value: results },
              });
            } else launch(job.time);
          }
        }
      }
      out.push(
        state("peakActive", peak),
        state("activeAtEnd", 0),
        state("activeTimers", 0),
      );
      return out;
    },
  }),
);
const cacheInput = z.object({ ttl: delay, replacement: delay }).strict();
function cacheClass(env: AuthorEnvironment, strictExpiry: boolean) {
  return class TimeLimitedCache {
    private entries = new Map<number, { value: number; deadline: number }>();
    private live(key: number) {
      const item = this.entries.get(key);
      if (
        item &&
        (strictExpiry
          ? env.clock.now > item.deadline
          : env.clock.now >= item.deadline)
      ) {
        this.entries.delete(key);
        return undefined;
      }
      return item;
    }
    set(key: number, value: number, duration: number) {
      const exists = !!this.live(key);
      this.entries.set(key, { value, deadline: env.clock.now + duration });
      return exists;
    }
    get(key: number) {
      return this.live(key)?.value ?? -1;
    }
    count() {
      for (const key of this.entries.keys()) this.live(key);
      return this.entries.size;
    }
  };
}
javascriptKits.push(
  kit({
    slug: "cache-with-time-limit",
    schema: cacheInput,
    scenarios: [
      { ttl: 3, replacement: 8 },
      { ttl: 0, replacement: 0 },
      { ttl: 8, replacement: 2 },
    ],
    maximumScenario: { ttl: 1000, replacement: 1000 },
    random: (r) => ({ ttl: r.int(0, 1000), replacement: r.int(0, 1000) }),
    reference: (env) => ({ TimeLimitedCache: cacheClass(env, false) }),
    wrong: (env) => ({ TimeLimitedCache: cacheClass(env, true) }),
    drive: async (e, s, env) => {
      const C = e.TimeLimitedCache as ReturnType<typeof cacheClass>,
        a = new C(),
        b = new C(),
        out: Observation[] = observationLog();
      out.push(
        returned("set", a.set(1, 4, s.ttl)),
        returned("get", a.get(1)),
        returned("count", a.count()),
        returned("otherInstance", b.get(1)),
        returned("replaceNegative", a.set(1, -1, s.replacement)),
        returned("negativeValue", a.get(1)),
        returned("replaceAgain", a.set(1, 8, s.replacement)),
        returned("secondSet", a.set(2, 11, s.ttl)),
        returned("secondGet", a.get(2)),
        returned("countTwoKeys", a.count()),
        returned("firstKeyUnaffected", a.get(1)),
      );
      const probe = Math.max(0, Math.min(s.ttl, s.replacement - 1));
      await env.clock.advanceTo(probe);
      out.push(returned("oldExpiryCannotRemoveReplacement", a.get(1)));
      await env.clock.advanceTo(s.replacement);
      out.push(
        returned("atDeadline", a.get(1)),
        returned("secondKeyAtDeadline", a.get(2)),
        returned("countAtDeadline", a.count()),
      );
      await env.clock.advanceTo(Math.max(s.ttl, s.replacement));
      out.push(returned("bothExpired", a.count()));
      return out;
    },
    oracle: (s) => [
      returned("set", false),
      returned("get", s.ttl ? 4 : -1),
      returned("count", s.ttl ? 1 : 0),
      returned("otherInstance", -1),
      returned("replaceNegative", s.ttl > 0),
      returned("negativeValue", -1),
      returned("replaceAgain", s.replacement > 0),
      returned("secondSet", false),
      returned("secondGet", s.ttl ? 11 : -1),
      returned("countTwoKeys", Number(s.ttl > 0) + Number(s.replacement > 0)),
      returned("firstKeyUnaffected", s.replacement ? 8 : -1),
      returned("oldExpiryCannotRemoveReplacement", s.replacement ? 8 : -1),
      returned("atDeadline", -1),
      returned("secondKeyAtDeadline", s.ttl > s.replacement ? 11 : -1),
      returned("countAtDeadline", Number(s.ttl > s.replacement)),
      returned("bothExpired", 0),
    ],
  }),
);
const debounceInput = z.object({ delay, gap: delay }).strict();
const throttleInput = z.object({ delay: delay.min(1), gap: delay }).strict();
for (const mode of ["debounce", "throttle"] as const)
  javascriptKits.push(
    kit({
      slug: mode,
      schema: mode === "debounce" ? debounceInput : throttleInput,
      scenarios:
        mode === "debounce"
          ? [
              { delay: 5, gap: 2 },
              { delay: 0, gap: 0 },
              { delay: 3, gap: 3 },
            ]
          : [
              { delay: 5, gap: 2 },
              { delay: 4, gap: 2 },
              { delay: 3, gap: 3 },
            ],
      maximumScenario: { delay: 1000, gap: 999 },
      random: (r) => ({
        delay: r.int(mode === "debounce" ? 0 : 1, 30),
        gap: r.int(0, 30),
      }),
      reference: (env) =>
        mode === "debounce"
          ? {
              debounce: (fn: Function, ms: number) => {
                let timer: number | undefined;
                return function (this: unknown, ...args: unknown[]) {
                  env.clock.clearTimeout(timer);
                  const receiver = this;
                  timer = env.clock.setTimeout(
                    () => Reflect.apply(fn, receiver, args),
                    ms,
                  );
                  return undefined;
                };
              },
            }
          : {
              throttle: (fn: Function, ms: number) => {
                let active = false,
                  pending: { receiver: unknown; args: unknown[] } | undefined;
                const tick = () => {
                  if (pending) {
                    const last = pending;
                    pending = undefined;
                    Reflect.apply(fn, last.receiver, last.args);
                    env.clock.setTimeout(tick, ms);
                  } else active = false;
                };
                return function (this: unknown, ...args: unknown[]) {
                  if (!active) {
                    active = true;
                    Reflect.apply(fn, this, args);
                    env.clock.setTimeout(tick, ms);
                  } else pending = { receiver: this, args };
                  return undefined;
                };
              },
            },
      wrong: (env) =>
        mode === "debounce"
          ? {
              debounce: (fn: Function, _ms: number) =>
                function (this: unknown, ...args: unknown[]) {
                  Reflect.apply(fn, this, args);
                  return undefined;
                },
            }
          : {
              throttle: (fn: Function, ms: number) => {
                let busy = false;
                return function (this: unknown, ...args: unknown[]) {
                  if (!busy) {
                    busy = true;
                    Reflect.apply(fn, this, args);
                    env.clock.setTimeout(() => {
                      busy = false;
                    }, ms);
                  }
                  return undefined;
                };
              },
            },
      drive: async (e, s, env) => {
        const out: Observation[] = observationLog();
        const wrapped = (e[mode] as Function)(function (
          this: unknown,
          ...args: number[]
        ) {
          out.push(
            callback("fn", {
              time: env.clock.now,
              receiver: this === env.receiverA ? "a" : "b",
              args,
            }),
          );
        }, s.delay);
        for (let i = 0; i < 3; i++) {
          await env.clock.advanceTo(i * s.gap);
          out.push(
            returned(
              "call" + i,
              Reflect.apply(wrapped, i === 1 ? env.receiverB : env.receiverA, [
                i + 1,
              ]) as undefined,
            ),
          );
        }
        await env.clock.advanceTo(2 * s.gap + 2 * s.delay);
        out.push(state("activeTimers", env.clock.activeTimers));
        return out;
      },
      oracle: (s) => {
        const fire = (index: number, time: number) =>
          callback("fn", {
            time,
            receiver: index === 1 ? "b" : "a",
            args: [index + 1],
          });
        const out: Observation[] = observationLog();
        if (mode === "debounce") {
          let pending: { index: number; deadline: number } | undefined;
          for (let i = 0; i < 3; i++) {
            const time = i * s.gap;
            if (pending && pending.deadline <= time) {
              out.push(fire(pending.index, pending.deadline));
              pending = undefined;
            }
            out.push(returned("call" + i, undefined));
            pending = { index: i, deadline: time + s.delay };
          }
          if (pending) out.push(fire(pending.index, pending.deadline));
        } else if (s.gap >= s.delay) {
          for (let i = 0; i < 3; i++)
            out.push(fire(i, i * s.gap), returned("call" + i, undefined));
        } else {
          out.push(
            fire(0, 0),
            returned("call0", undefined),
            returned("call1", undefined),
          );
          if (2 * s.gap >= s.delay) out.push(fire(1, s.delay));
          out.push(
            returned("call2", undefined),
            fire(2, 2 * s.gap < s.delay ? s.delay : 2 * s.delay),
          );
        }
        out.push(state("activeTimers", 0));
        return out;
      },
    }),
  );

javascriptKits.sort(
  (a, b) => javascriptSlugs.indexOf(a.slug) - javascriptSlugs.indexOf(b.slug),
);
