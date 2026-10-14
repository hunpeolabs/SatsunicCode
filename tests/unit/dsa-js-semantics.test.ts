/** Trusted author-only regression suite. Display strings/starters and learner source are never evaluated. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { javascript } from "../../content/original/js/public";
import {
  javascriptSlugs, SEMANTIC_LIMITS, SEMANTIC_HARNESS_REVISION,
  SEMANTIC_CLOCK_REVISION, type Observation, type ValueDescriptor,
} from "../../content/original/js/schema";
import {
  javascriptKits, runOwnedAuthorCase, expectedAuthorCase,
  type SemanticKit, type NativeExports,
} from "../../content/private/js/private";
import {
  assertScenarioBounds, boundedJson, canonicalObservationJson,
  encodeObservedValue, environment, materialize, normalizePromisePayloads,
  observationLog, seedRandom, trackPromise, validateDescriptors,
  validateObservations, type AuthorEnvironment,
} from "../../content/private/js/fixtures";
import { AuthorClock } from "../../content/private/js/clock";
import invalid from "../../content/private/js/bad-cases.json";

const SEEDS = [0, 1, 2, 3, 7, 11, 42, 73, 127, 256, 999, 2026,
  65535, 2147483647, 4294967295, 123456789] as const;
const SAMPLES_PER_SEED = 4;
const CASE_TIMEOUT = 30_000;
const bad = invalid as Record<string, unknown[]>;
const timed = new Set(["sleep", "promise-time-limit", "promise-pool",
  "cache-with-time-limit", "debounce", "throttle"]);
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const equalTrace = (a: Observation[], b: Observation[]) =>
  canonicalObservationJson(a) === canonicalObservationJson(b);
const getKit = (slug: string): SemanticKit => {
  const found = javascriptKits.find((kit) => kit.slug === slug);
  if (!found) throw Error(`MISSING_OWNED_KIT:${slug}`);
  return found;
};
const withReference = (kit: SemanticKit,
  reference: (env: AuthorEnvironment) => NativeExports): SemanticKit => ({ ...kit, reference });

function measure(value: unknown): { bytes: number; nodes: number; depth: number } {
  let nodes = 0, depth = 0;
  const visit = (v: unknown, level: number): void => {
    nodes++; depth = Math.max(depth, level);
    if (v && typeof v === "object")
      for (const child of Object.values(v)) visit(child, level + 1);
  };
  visit(value, 0);
  return { bytes: Buffer.byteLength(JSON.stringify(value)), nodes, depth };
}
function assertObservationBudget(value: Observation[]): void {
  validateObservations(value);
  const size = measure(value);
  expect(size.bytes).toBeLessThanOrEqual(SEMANTIC_LIMITS.observedBytes);
  expect(size.nodes).toBeLessThanOrEqual(SEMANTIC_LIMITS.observedNodes);
  expect(size.depth).toBeLessThanOrEqual(SEMANTIC_LIMITS.observedDepth);
}
async function agrees(kit: SemanticKit, raw: unknown): Promise<Observation[]> {
  expect(kit.schema.safeParse(raw).success, kit.slug).toBe(true);
  assertScenarioBounds(raw, kit.controlFields);
  expect(Buffer.byteLength(JSON.stringify(raw))).toBeLessThanOrEqual(262144);
  const before = JSON.stringify(raw);
  const actual = await runOwnedAuthorCase(kit, raw);
  const expected = await expectedAuthorCase(kit, raw);
  assertObservationBudget(actual); assertObservationBudget(expected);
  expect(actual, `${kit.slug}:${before}`).toEqual(expected);
  expect(JSON.stringify(raw)).toBe(before);
  return expected;
}
async function detects(kit: SemanticKit, raw: unknown): Promise<boolean> {
  const expected = await expectedAuthorCase(kit, raw);
  try {
    const actual = await runOwnedAuthorCase(kit, raw, true);
    assertObservationBudget(actual);
    return !equalTrace(actual, expected);
  } catch (error) {
    // A concrete owned wrong implementation failing a valid invocation is also distinguishable.
    // Reference/oracle exceptions are never caught by agrees(). This is not a learner verdict.
    expect(error).toBeDefined();
    return true;
  }
}
async function mutantDiffers(kit: SemanticKit, raw: unknown,
  reference: (env: AuthorEnvironment) => NativeExports): Promise<void> {
  const actual = await runOwnedAuthorCase(withReference(kit, reference), raw);
  const expected = await expectedAuthorCase(kit, raw);
  expect(equalTrace(actual, expected)).toBe(false);
}

describe("JS30 owned native author suites; no learner evaluation or qualification", () => {
  it("binds exactly thirty identities, native metadata and ninety bilingual display examples", () => {
    expect(javascriptSlugs).toHaveLength(30);
    expect(javascript.map((p) => p.slug)).toEqual(javascriptSlugs);
    expect(javascriptKits.map((k) => k.slug)).toEqual(javascriptSlugs);
    expect(new Set(javascriptSlugs).size).toBe(30);
    expect(javascript.filter((p) => !!p.harness.clockRevision)).toHaveLength(6);
    for (const p of javascript) {
      expect(p.interface).toBe("js-semantics-v1");
      expect(p.gradingAvailable).toBe(false);
      expect(p.authorship).toBe("INDEPENDENT_DRAFT_REVIEW_REQUIRED");
      expect(p.revision.length).toBeGreaterThan(0);
      expect(p.harness.id).toBe(p.slug);
      expect(p.harness.revision).toBe(SEMANTIC_HARNESS_REVISION);
      expect(p.harness.clockRevision).toBe(timed.has(p.slug) ? SEMANTIC_CLOCK_REVISION : undefined);
      expect(p.resources).toEqual(SEMANTIC_LIMITS);
      expect(p.entrypoint.name.trim()).not.toBe("");
      expect(p.entrypoint.signature.trim()).not.toBe("");
      expect(["function", "class", "prototype", "generator"]).toContain(p.entrypoint.kind);
      expect(Object.keys(p.starters).sort()).toEqual(["javascript", "typescript"]);
      for (const source of Object.values(p.starters)) expect(source.trim()).not.toBe("");
      expect(p.examples).toHaveLength(3);
      expect(p.hints.length).toBeGreaterThan(0);
      for (const text of [p.title, p.statement, p.constraints, p.solution, ...p.hints,
        ...p.examples.flatMap((e) => [e.setup, e.calls, e.observed])]) {
        expect(text.en.trim()).not.toBe(""); expect(text.vi.trim()).not.toBe("");
      }
    }
  });

  it("rejects every negative controller and an unknown field on every maximum fixture", () => {
    expect(Object.keys(bad).filter((key) => !key.startsWith("_")).sort())
      .toEqual([...javascriptSlugs].sort());
    for (const kit of javascriptKits) {
      expect(bad[kit.slug]!.length).toBeGreaterThan(0);
      for (const raw of bad[kit.slug]!)
        expect(kit.schema.safeParse(raw).success, `${kit.slug}:${JSON.stringify(raw)}`).toBe(false);
      expect(kit.schema.safeParse({ ...(kit.maximumScenario as object), unexpected: true }).success).toBe(false);
    }
  });

  for (const kit of javascriptKits) {
    it(`${kit.slug}: all owned examples and a meaningful maximum through native calls`, async () => {
      expect(kit.scenarios.length).toBeGreaterThan(0);
      expect(kit.scenarios.length).toBeLessThanOrEqual(32);
      for (const raw of [...kit.scenarios, kit.maximumScenario]) await agrees(kit, raw);
    }, CASE_TIMEOUT);
    it(`${kit.slug}: distinguishes its specific plausible native wrong model`, async () => {
      let distinguished = false;
      for (const raw of [...kit.scenarios, kit.maximumScenario]) {
        if (await detects(kit, raw)) { distinguished = true; break; }
      }
      expect(distinguished).toBe(true);
    }, CASE_TIMEOUT);
    it(`${kit.slug}: sixteen reproducible seeds, four samples each, bounded author banks`, async () => {
      type Record = { scenario: unknown; expected: Observation[] };
      const banks: Record[][] = []; let bank: Record[] = [];
      const flush = () => { if (bank.length) { banks.push(bank); bank = []; } };
      for (const seed of SEEDS) {
        const a = seedRandom(seed), b = seedRandom(seed);
        for (let i = 0; i < SAMPLES_PER_SEED; i++) {
          const raw = kit.random(a);
          // Raw property insertion order is retained, including JSON.stringify input fixtures.
          expect(JSON.stringify(raw)).toBe(JSON.stringify(kit.random(b)));
          const expected = await agrees(kit, raw), record = { scenario: raw, expected };
          const candidate = [...bank, record];
          if (candidate.length > 32 ||
            Buffer.byteLength(JSON.stringify(candidate.map((row) => row.expected))) > 65536 ||
            Buffer.byteLength(JSON.stringify(candidate)) > 2097152) flush();
          bank.push(record);
        }
      }
      flush();
      expect(banks.flat().length).toBe(SEEDS.length * SAMPLES_PER_SEED);
      for (const records of banks) {
        expect(records.length).toBeGreaterThan(0);
        expect(records.length).toBeLessThanOrEqual(32);
        expect(records.length).toBeLessThanOrEqual(256);
        expect(Buffer.byteLength(JSON.stringify(records))).toBeLessThanOrEqual(2097152);
        expect(Buffer.byteLength(JSON.stringify(records.map((row) => row.expected)))).toBeLessThanOrEqual(65536);
        // Recompute independent expected observations; no second native/candidate execution.
        const rebuilt: Record[] = [];
        for (const record of records)
          rebuilt.push({ scenario: record.scenario, expected: await expectedAuthorCase(kit, record.scenario) });
        expect(digest(rebuilt)).toBe(digest(records));
      }
    }, CASE_TIMEOUT);
  }
});

describe("Strict descriptor, JSON and observation boundaries", () => {
  it("rejects all persisted descriptor and observation negative specimens", () => {
    for (const raw of bad._descriptorCases!)
      expect(() => validateDescriptors(raw as ValueDescriptor[])).toThrow();
    for (const raw of bad._observationCases!)
      expect(() => validateObservations(raw as Observation[])).toThrow();
  });
  it("preflights deep/cyclic descriptors before recursive schema parsing", () => {
    let deep: unknown = { kind: "scalar", value: 0 };
    for (let i = 0; i < 10_000; i++) deep = { kind: "array", items: [deep] };
    expect(() => validateDescriptors([deep] as ValueDescriptor[])).toThrow(/INVALID_TRUSTED/);
    const cycle: { kind: string; items: unknown[] } = { kind: "array", items: [] };
    cycle.items.push(cycle);
    expect(() => validateDescriptors([cycle] as ValueDescriptor[])).toThrow(/INVALID_TRUSTED/);
  });
  it("materializes ordered own keys, aliases, undefined and consistent realm/fixed capability identities", () => {
    const env = environment();
    const descriptors: ValueDescriptor[] = [
      { kind: "object", handle: "shared", entries: [["b", { kind: "scalar", value: 2 }],
        ["__proto__", { kind: "scalar", value: 3 }], ["a", { kind: "undefined" }]] },
      { kind: "ref", handle: "shared" },
      { kind: "array", items: [{ kind: "ref", handle: "shared" }] },
      { kind: "fixture", id: "constructor-base" }, { kind: "fixture", id: "constructor-child" },
      { kind: "fixture", id: "callback-sum" }, { kind: "fixture", id: "callback-sum" },
    ];
    const [object, alias, array, ObjectCtor, ArrayCtor, callbackA, callbackB] = materialize(descriptors, env);
    expect(alias).toBe(object); expect((array as unknown[])[0]).toBe(object);
    expect(Object.keys(object as object)).toEqual(["b", "__proto__", "a"]);
    expect(Object.hasOwn(object as object, "a")).toBe(true);
    expect(Reflect.get(object as object, "a")).toBeUndefined();
    expect(Reflect.get(object as object, "__proto__")).toBe(3);
    expect(object instanceof (ObjectCtor as ObjectConstructor)).toBe(true);
    expect(array instanceof (ArrayCtor as ArrayConstructor)).toBe(true);
    expect(callbackA).toBe(callbackB);
    expect(callbackA instanceof env.realm.Function).toBe(true);
    expect((callbackA as (a: number, b: number) => number)(2, 3)).toBe(5);
  });
  it("rejects sparse, extra, hidden, symbol, accessor and unsupported numeric JSON without invoking getters", () => {
    let getterCalls = 0;
    const hole = Array(2) as unknown[] & { extra?: number }; hole[1] = 0; hole.extra = 1;
    const accessor = Object.defineProperty({}, "a", { enumerable: true, get() { getterCalls++; return 1; } });
    const arrayAccessor = Object.defineProperty([0], "0", { enumerable: true, get() { getterCalls++; return 1; } });
    const hidden = Object.defineProperty({}, "x", { value: 1 });
    const symbol = { [Symbol("x")]: 1 };
    for (const raw of [hole, accessor, arrayAccessor, hidden, symbol, NaN, Infinity,
      1.5, 1000001, Number.MAX_SAFE_INTEGER + 1, "\ud800", new Date(0)])
      expect(boundedJson(raw)).toBe(false);
    expect(getterCalls).toBe(0);
    expect(boundedJson(Object.assign(Object.create(null), { a: [1, null, true] }))).toBe(true);
  });
  it("rejects unsupported return projection and retains cross-realm/null-prototype plain objects", () => {
    let getterCalls = 0;
    const getterLength = Object.defineProperty({}, "length", { enumerable: true, get() { getterCalls++; return 1; } });
    const hidden = Object.defineProperty({}, "x", { value: 1 });
    for (const raw of [getterLength, hidden, { [Symbol("x")]: 1 }, new Date(0), new (class Box {})()])
      expect(() => encodeObservedValue(raw)).toThrow(/AUTHOR_/);
    const Named = class Object {};
    Object.setPrototypeOf(Named.prototype, null);
    expect(() => encodeObservedValue(new Named())).toThrow(/NON_TRANSPORTABLE_RETURN/);
    Object.defineProperty(Named, "name", { configurable: true, get() { getterCalls++; return "Object"; } });
    expect(() => encodeObservedValue(new Named())).toThrow(/NON_TRANSPORTABLE_RETURN/);
    expect(getterCalls).toBe(0);
    const env = environment();
    expect(() => encodeObservedValue(new env.realm.Object())).not.toThrow();
    expect(() => encodeObservedValue(Object.create(null))).not.toThrow();
    const user = { kind: "undefined" };
    expect(encodeObservedValue(user)).not.toEqual(encodeObservedValue(undefined));
    expect(encodeObservedValue({ a: undefined })).not.toEqual(encodeObservedValue({}));
  });
  it("rejects oversized containers/strings before projection or whole-output serialization", () => {
    const outer = Array.from({ length: 12001 }, () => ({ tag: "undefined", label: "x" }));
    const items = { kind: "array", items: Array(12001).fill({ kind: "undefined" }) };
    const entries = { kind: "object", entries: Array.from({ length: 12001 }, (_, i) => [String(i), { kind: "undefined" }]) };
    for (const raw of [outer, [{ tag: "return", label: "x", value: items }],
      [{ tag: "return", label: "x", value: entries }],
      [{ tag: "state", label: "x", value: "a".repeat(65537) }]])
      expect(() => validateObservations(raw as Observation[])).toThrow(/RESOURCE_EXCESS/);
  });
  it("applies push-time callback caps and keeps absent/own-undefined observations distinct", () => {
    const log = observationLog();
    for (let i = 0; i < 128; i++) log.push({ tag: "callback", label: String(i), value: {} });
    expect(() => log.push({ tag: "callback", label: "overflow", value: {} })).toThrow(/CALLBACK_EXCESS/);
    expect(log).toHaveLength(128);
    expect(() => validateObservations([{ tag: "undefined", label: "x" }])).not.toThrow();
    expect(() => validateObservations([{ tag: "undefined", label: "x", value: null }])).toThrow();
  });
});

describe("Native Promise settlement and full trusted clock checkpoints", () => {
  it("implements deadline time, equal-time FIFO, same-time insertion and native microtask draining", async () => {
    const env = environment(), events: string[] = [], clock = env.clock;
    clock.setTimeout(() => {
      events.push(`a:${clock.now}:${env.realm.Date.now()}:${env.realm.performance.now()}`);
      Promise.resolve().then(() => Promise.resolve().then(() => events.push("microtasks")));
      clock.setTimeout(() => events.push(`new:${clock.now}`), 0);
    }, 2);
    clock.setTimeout(() => events.push(`b:${clock.now}`), 2);
    const canceled = clock.setTimeout(() => events.push("canceled"), 1);
    clock.clearTimeout(canceled);
    await clock.advanceTo(3); events.push(`external:${clock.now}`);
    expect(events).toEqual(["a:2:2:2", "microtasks", "b:2", "new:2", "external:3"]);
    expect(clock.activeTimers).toBe(0);
  });
  it("rejects all persisted invalid clock requests and active/registered limits", async () => {
    for (const raw of bad._clockCases! as { kind: string; value: number }[]) {
      const clock = new AuthorClock();
      if (raw.kind === "delay") expect(() => clock.setTimeout(() => {}, raw.value)).toThrow(/INVALID_TRUSTED_DELAY/);
      else if (raw.kind === "advance") await expect(clock.advanceTo(raw.value)).rejects.toThrow(/INVALID_TRUSTED_TIME/);
      else if (raw.kind === "backward") {
        await clock.advanceTo(1); await expect(clock.advanceTo(raw.value)).rejects.toThrow(/INVALID_TRUSTED_TIME/);
      } else if (raw.kind === "activeTimers") {
        for (let i = 0; i < raw.value - 1; i++) clock.setTimeout(() => {}, 1);
        expect(() => clock.setTimeout(() => {}, 1)).toThrow(/RESOURCE_EXCESS/);
      } else if (raw.kind === "registeredTimers") {
        for (let i = 0; i < raw.value - 1; i++) clock.clearTimeout(clock.setTimeout(() => {}, 0));
        expect(() => clock.setTimeout(() => {}, 0)).toThrow(/RESOURCE_EXCESS/);
      } else throw Error("UNRECOGNIZED_CLOCK_NEGATIVE");
    }
    await expect(new AuthorClock().advanceTo(0.5)).rejects.toThrow(/INVALID_TRUSTED_TIME/);
  });
  it("keeps a genuine deferred Promise pending until controlled settlement", async () => {
    const env = environment(), out: Observation[] = [];
    const [a, b] = materialize([{ kind: "fixture", id: "deferred-a" }, { kind: "fixture", id: "deferred-a" }], env);
    expect(a).toBe(b); expect(a).toBeInstanceOf(Promise);
    await trackPromise(a as Promise<unknown>, env.clock, out, "deferred");
    await env.clock.checkpoint(); expect(out).toHaveLength(1);
    env.deferredA!.resolve(9); await env.clock.checkpoint();
    expect(out).toHaveLength(2);
    assertObservationBudget(normalizePromisePayloads(out));
  });
  it("captures encoder failure from fulfilled settlement instead of losing a derived rejection", async () => {
    const clock = new AuthorClock(), marker = Object.freeze({ reason: "encoder" });
    await trackPromise(Promise.resolve(1), clock, [], "p", () => { throw marker; });
    await expect(clock.checkpoint()).rejects.toBe(marker);
  });
  it("captures observer push failure from rejected settlement", async () => {
    const clock = new AuthorClock(), log = observationLog();
    await trackPromise(Promise.reject("x".repeat(65537)), clock, log, "p");
    await expect(clock.checkpoint()).rejects.toThrow(/RESOURCE_EXCESS/);
    expect(log).toHaveLength(1);
  });
  it("propagates a settlement observer error through the complete owned author-case path", async () => {
    const original = getKit("sleep"), marker = Object.freeze({ reason: "case-observer" });
    const kit: SemanticKit = { ...original, drive: async (_exports, _raw, env) => {
      await trackPromise(Promise.resolve(1), env.clock, [], "p", () => { throw marker; });
      return [];
    } };
    await expect(runOwnedAuthorCase(kit, { delay: 0 })).rejects.toBe(marker);
  });
});

describe("Task-specific regressions from independent private source review", () => {
  const diff = getKit("differences-between-two-objects");
  for (const [label, left, right] of [
    ["equal user value key", { value: 1 }, { value: 1 }],
    ["nested equal value key", { a: { value: 1 } }, { a: { value: 1 } }],
    ["changed value neighbor", { value: 1, a: 3 }, { value: 2, a: 3 }],
    ["own special key", JSON.parse('{"__proto__":1,"constructor":2}'), JSON.parse('{"__proto__":2,"constructor":2}')],
    ["nested special key", JSON.parse('{"a":{"__proto__":1,"value":4}}'), JSON.parse('{"a":{"__proto__":2,"value":4}}')],
  ] as const) it(`diff oracle: ${label}`, async () => { await agrees(diff, { left, right }); });
  it("matrix oracle preserves own special leaves and UTF-16 header order", async () => {
    await agrees(getKit("array-of-objects-to-matrix"), { objects: [
      JSON.parse('{"__proto__":1,"constructor":2,"Z":{"x":4},"_":5,"a":3}'),
      JSON.parse('{"a":{"__proto__":6},"constructor":7}'),
    ] });
  });
  it("cache accepts a valid version-guarded timer strategy with stale original deadlines", async () => {
    const kit = getKit("cache-with-time-limit");
    const guarded = withReference(kit, (env) => ({ TimeLimitedCache: class {
      private entries = new Map<number, { value: number; deadline: number }>();
      private live(key: number) {
        const item = this.entries.get(key);
        if (item && env.clock.now >= item.deadline) { this.entries.delete(key); return undefined; }
        return item;
      }
      set(key: number, value: number, duration: number) {
        const existed = !!this.live(key), item = { value, deadline: env.clock.now + duration };
        this.entries.set(key, item);
        env.clock.setTimeout(() => { if (this.entries.get(key) === item) this.entries.delete(key); }, duration);
        return existed;
      }
      get(key: number) { return this.live(key)?.value ?? -1; }
      count() { for (const key of this.entries.keys()) this.live(key); return this.entries.size; }
    } }));
    await agrees(guarded, { ttl: 8, replacement: 2 });
    await agrees(guarded, { ttl: 3, replacement: 8 });
  });
  it("cache rejects a one-slot implementation that ignores keys", async () => {
    const kit = getKit("cache-with-time-limit");
    await mutantDiffers(kit, { ttl: 8, replacement: 2 }, (env) => {
      const Base = kit.reference(env).TimeLimitedCache as new () => {
        set(key: number, value: number, duration: number): boolean;
        get(key: number): number; count(): number;
      };
      return { TimeLimitedCache: class extends Base {
        override set(_key: number, value: number, duration: number) { return super.set(1, value, duration); }
        override get(_key: number) { return super.get(1); }
      } };
    });
  });
  it("time limit preserves varying primitive and native object successes", async () => {
    const kit = getKit("promise-time-limit");
    for (const value of [-1000000, -1, 0, 9, 1000000])
      await agrees(kit, { timeout: 5, delay: 1, mode: "resolve", value, objectResult: false });
    await agrees(kit, { timeout: 5, delay: 1, mode: "resolve", value: 9, objectResult: true });
    await mutantDiffers(kit, { timeout: 5, delay: 1, mode: "resolve", value: 9, objectResult: false }, (env) => {
      const base = kit.reference(env).timeLimit as Function;
      return { timeLimit: (fn: Function, ms: number) => {
        const wrapped = base(fn, ms) as Function;
        return function (this: unknown, ...args: unknown[]) {
          return Reflect.apply(wrapped, this, args).then(() => 7);
        };
      } };
    });
    await mutantDiffers(kit, { timeout: 5, delay: 1, mode: "resolve", value: 9, objectResult: true }, (env) => {
      const base = kit.reference(env).timeLimit as Function;
      return { timeLimit: (fn: Function, ms: number) => {
        const wrapped = base(fn, ms) as Function;
        return function (this: unknown, ...args: unknown[]) {
          return (Reflect.apply(wrapped, this, args) as Promise<unknown>).then((value) => structuredClone(value));
        };
      } };
    });
  });
  for (const [slug, installer] of [["array-prototype-last", "installLast"],
    ["group-by", "installGroupBy"], ["call-function-with-custom-context", "installCallWithContext"]] as const)
    it(`${slug}: rejects an unrelated realm prototype mutation`, async () => {
      const kit = getKit(slug);
      await mutantDiffers(kit, kit.scenarios[0], (env) => {
        const owned = kit.reference(env), install = owned[installer] as Function;
        return { ...owned, [installer]: () => {
          Reflect.apply(install, undefined, []);
          Object.defineProperty(env.realm.Object.prototype, "unexpectedMutation", { value: 1, configurable: true });
        } };
      });
    });
  for (const target of ["TypeError", "ErrorAncestor"] as const)
    it(`prototype audit rejects a ${target} mutation outside the allowed installer`, async () => {
      const kit = getKit("array-prototype-last");
      await mutantDiffers(kit, kit.scenarios[0], (env) => {
        const owned = kit.reference(env), install = owned.installLast as Function;
        return { ...owned, installLast: () => {
          Reflect.apply(install, undefined, []);
          const prototype = target === "TypeError" ? env.realm.TypeError.prototype :
            Object.getPrototypeOf(env.realm.TypeError.prototype) as object;
          Object.defineProperty(prototype, "unexpectedMutation", { value: 1, configurable: true });
        } };
      });
    });
  it("callWithContext rejects cloning of a callback's outer return object", async () => {
    const kit = getKit("call-function-with-custom-context");
    await mutantDiffers(kit, { mode: "frozen", args: [1, 2] }, (env) => ({ installCallWithContext: () => {
      Object.defineProperty(env.realm.Function.prototype, "callWithContext", {
        enumerable: false, configurable: true, writable: true,
        value: function (this: Function, receiver: unknown, ...args: unknown[]) {
          const result = Reflect.apply(this, receiver, args);
          return result && typeof result === "object" ? { ...result } : result;
        },
      });
    } }));
  });
  it("pool consumes a second in-flight rejection and preserves the first failure identity", async () => {
    await agrees(getKit("promise-pool"), { mode: "rejectTwice", limit: 3, delay: 2 });
    await agrees(getKit("promise-pool"), { mode: "rejectTwice", limit: 3, delay: 0 });
    // Vitest's unhandled-rejection monitoring remains enabled; no suppression/listener hides a losing rejection.
  });
});
