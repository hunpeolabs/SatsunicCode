import { z } from "zod/v3";
import { createContext, runInContext } from "node:vm";
import type { Json, Observation, ValueDescriptor } from "../../original/js/schema";
import { AuthorClock } from "./clock";
export const scalar = z.number().int().min(-1000000).max(1000000);
// Author realm prototypes are approved by identity; names/prototype shape never establish plainness.
const approvedObjectPrototypes = new WeakSet<object>([Object.prototype]);
function wellFormed(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return true;
}
const validString = (value: string) => wellFormed(value) && value.length <= 256;
const string = z.string().refine(validString);
const handle = z.string().regex(/^[a-z][a-z0-9_-]{0,31}$/);
export const descriptorSchema: z.ZodType<ValueDescriptor> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("undefined") }).strict(),
    z
      .object({
        kind: z.literal("scalar"),
        value: z.union([z.null(), z.boolean(), scalar, string]),
      })
      .strict(),
    z
      .object({
        kind: z.literal("array"),
        items: z.array(descriptorSchema).max(64),
        handle: handle.optional(),
      })
      .strict(),
    z
      .object({
        kind: z.literal("object"),
        entries: z.array(z.tuple([string, descriptorSchema])).max(32),
        handle: handle.optional(),
      })
      .strict(),
    z.object({ kind: z.literal("ref"), handle }).strict(),
    z
      .object({
        kind: z.literal("fixture"),
        id: z.enum([
          "error-a",
          "error-b",
          "receiver-a",
          "receiver-b",
          "callback-sum",
          "constructor-base",
          "constructor-child",
          "deferred-a",
        ]),
      })
      .strict(),
  ]),
);
export function validateDescriptors(descriptors: ValueDescriptor[]): void {
  if (!Array.isArray(descriptors) || descriptors.length > 64)
    throw Error("INVALID_TRUSTED_ARGUMENT_LIST");
  const declared = new Set<string>();
  let nodes = 0;
  const visit = (raw: unknown, depth: number): void => {
    if (++nodes > 2048 || depth > 8) throw Error("INVALID_TRUSTED_VALUE_BOUND");
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw Error("INVALID_TRUSTED_DESCRIPTOR");
    const d = raw as Record<string, unknown>;
    if (d.kind === "ref") {
      if (typeof d.handle !== "string" || !declared.has(d.handle))
        throw Error("INVALID_TRUSTED_FORWARD_OR_CYCLIC_REF");
      return;
    }
    if (d.kind === "array" || d.kind === "object") {
      let children: unknown[];
      if (d.kind === "array") {
        if (!Array.isArray(d.items) || d.items.length > 64)
          throw Error("INVALID_TRUSTED_ARRAY_BOUND");
        children = d.items;
      } else {
        if (!Array.isArray(d.entries) || d.entries.length > 32)
          throw Error("INVALID_TRUSTED_OBJECT_BOUND");
        const keys = new Set<string>();
        children = [];
        for (const entry of d.entries) {
          if (
            !Array.isArray(entry) ||
            entry.length !== 2 ||
            typeof entry[0] !== "string" ||
            !validString(entry[0]) ||
            keys.has(entry[0])
          )
            throw Error("INVALID_TRUSTED_DUPLICATE_OR_INVALID_KEY");
          keys.add(entry[0]);
          children.push(entry[1]);
        }
      }
      for (const child of children) visit(child, depth + 1);
      if (d.handle !== undefined) {
        if (typeof d.handle !== "string" || declared.has(d.handle))
          throw Error("INVALID_TRUSTED_DUPLICATE_HANDLE");
        declared.add(d.handle);
      }
    } else if (!["undefined", "scalar", "fixture"].includes(d.kind as string))
      throw Error("INVALID_TRUSTED_DESCRIPTOR_KIND");
  };
  // Structural/node/depth/reference preflight runs BEFORE recursive Zod parsing.
  for (const descriptor of descriptors) visit(descriptor, 0);
  for (const descriptor of descriptors) descriptorSchema.parse(descriptor);
}
export function makeRealm(clock: AuthorClock) {
  const context = createContext({ __authorNow: () => clock.now });
  const realm = runInContext(
    "Date.now=__authorNow; globalThis.performance=Object.freeze({now:__authorNow}); delete globalThis.__authorNow; ({Array,Function,Object,Number,String,Boolean,TypeError,Date,performance, makeArray:()=>[], makeFunction:()=>function(){'use strict';return {receiver:this,args:Array.from(arguments)}}, makeSumFunction:()=>((a,b)=>a+b)})",
    context,
  ) as {
    Array: ArrayConstructor;
    Function: FunctionConstructor;
    Object: ObjectConstructor;
    Number: NumberConstructor;
    String: StringConstructor;
    Boolean: BooleanConstructor;
    TypeError: ErrorConstructor;
    Date: DateConstructor;
    performance: { now(): number };
    makeArray: () => unknown[];
    makeFunction: () => Function;
    makeSumFunction: () => (a: number, b: number) => number;
  };
  approvedObjectPrototypes.add(realm.Object.prototype);
  return realm;
}
export type AuthorEnvironment = {
  clock: AuthorClock;
  realm: ReturnType<typeof makeRealm>;
  errorA: object;
  errorB: object;
  receiverA: object;
  receiverB: object;
  callbackSum: (a: number, b: number) => number;
  deferredA?: {
    promise: Promise<unknown>;
    resolve(value: unknown): void;
    reject(error: unknown): void;
  };
};
export const environment = (): AuthorEnvironment => {
  const clock = new AuthorClock(), realm = makeRealm(clock);
  return {
    clock,
    realm,
    errorA: Object.freeze(Object.assign(new realm.Object(), { fixture: "error-a" })),
    errorB: Object.freeze(Object.assign(new realm.Object(), { fixture: "error-b" })),
    receiverA: Object.freeze(Object.assign(new realm.Object(), { fixture: "receiver-a" })),
    receiverB: Object.freeze(Object.assign(new realm.Object(), { fixture: "receiver-b" })),
    callbackSum: realm.makeSumFunction(),
  };
};
/** Snapshot descriptors and links of fresh realm prototypes; only one named property may differ. */
export function prototypeAudit(
  env: AuthorEnvironment, allowed: object, allowedKey: string,
): () => boolean {
  const prototypes = new Set<object>();
  for (const ctor of [env.realm.Array, env.realm.Function, env.realm.Object,
    env.realm.Number, env.realm.String, env.realm.Boolean, env.realm.Date, env.realm.TypeError]) {
    let prototype = ctor.prototype as object | null;
    while (prototype) {
      prototypes.add(prototype);
      prototype = Object.getPrototypeOf(prototype) as object | null;
    }
  }
  const snapshots = [...prototypes].map((prototype) => ({ prototype,
    parent: Object.getPrototypeOf(prototype),
    descriptors: Object.getOwnPropertyDescriptors(prototype),
    keys: Reflect.ownKeys(prototype),
  }));
  return () => snapshots.every(({ prototype, parent, descriptors, keys }) => {
    if (Object.getPrototypeOf(prototype) !== parent) return false;
    const relevant = (key: PropertyKey) => prototype !== allowed || key !== allowedKey;
    const before = keys.filter(relevant), after = Reflect.ownKeys(prototype).filter(relevant);
    if (before.length !== after.length || before.some((key, i) => key !== after[i])) return false;
    return before.every((key) => {
      const a = Object.getOwnPropertyDescriptor(descriptors, key)?.value as PropertyDescriptor,
        c = Object.getOwnPropertyDescriptor(prototype, key);
      return !!c && a.enumerable === c.enumerable && a.configurable === c.configurable &&
        a.writable === c.writable && a.value === c.value && a.get === c.get && a.set === c.set;
    });
  });
}
export function materialize(
  descriptors: ValueDescriptor[],
  env: AuthorEnvironment,
): unknown[] {
  validateDescriptors(descriptors);
  const handles = new Map<string, unknown>();
  const build = (d: ValueDescriptor): unknown => {
    if (d.kind === "undefined") return undefined;
    if (d.kind === "scalar") return d.value;
    if (d.kind === "ref") return handles.get(d.handle);
    if (d.kind === "fixture") {
      if (d.id === "deferred-a") {
        if (!env.deferredA) {
          let resolve!: (value: unknown) => void,
            reject!: (error: unknown) => void;
          const promise = new Promise<unknown>((a, b) => {
            resolve = a;
            reject = b;
          });
          env.deferredA = { promise, resolve, reject };
        }
        return env.deferredA.promise;
      }
      const fixtures: Record<string, unknown> = {
        "error-a": env.errorA,
        "error-b": env.errorB,
        "receiver-a": env.receiverA,
        "receiver-b": env.receiverB,
        "callback-sum": env.callbackSum,
        "constructor-base": env.realm.Object,
        "constructor-child": env.realm.Array,
      };
      return fixtures[d.id];
    }
    const out: unknown[] | Record<string, unknown> =
      d.kind === "array" ? env.realm.makeArray() : new env.realm.Object() as Record<string, unknown>;
    if (d.kind === "array")
      for (const child of d.items) (out as unknown[]).push(build(child));
    else
      for (const [key, child] of d.entries)
        Object.defineProperty(out, key, {
          value: build(child),
          enumerable: true,
          writable: true,
          configurable: true,
        });
    if (d.handle) handles.set(d.handle, out);
    return out;
  };
  return descriptors.map(build);
}
export function encodeObservedValue(value: unknown): Json {
  const active = new Set<object>();
  let nodes = 0;
  const visit = (v: unknown, depth: number): Json => {
    if (++nodes > 12000 || depth > 30)
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    if (v === undefined) return { kind: "undefined" };
    if (v === null || typeof v === "boolean" || typeof v === "string") {
      if (typeof v === "string" && (!wellFormed(v) || v.length > 65536))
        throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
      return { kind: "scalar", value: v };
    }
    if (typeof v === "number") {
      if (!Number.isSafeInteger(v))
        throw Error("AUTHOR_UNSAFE_OBSERVATION_NUMBER");
      return { kind: "scalar", value: v };
    }
    if (!v || typeof v !== "object" || active.has(v))
      throw Error("AUTHOR_NON_TRANSPORTABLE_RETURN");
    active.add(v);
    const isArray = Array.isArray(v), keys = Reflect.ownKeys(v);
    if (keys.some((key) => typeof key !== "string"))
      throw Error("AUTHOR_UNSUPPORTED_RETURN_PROPERTY");
    const proto = Object.getPrototypeOf(v);
    if (!isArray && proto !== null && !approvedObjectPrototypes.has(proto))
      throw Error("AUTHOR_NON_TRANSPORTABLE_RETURN");
    if (keys.length > 12000 || (isArray && v.length > 12000))
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    const descriptors = Object.getOwnPropertyDescriptors(v);
    for (const key of keys) {
      if (isArray && key === "length") continue;
      const d = descriptors[key as string]!;
      if (!Object.hasOwn(d, "value")) throw Error("AUTHOR_ACCESSOR_RETURN");
      if (!d.enumerable) throw Error("AUTHOR_UNSUPPORTED_RETURN_PROPERTY");
    }
    let result: Json;
    if (isArray) {
      if (keys.length !== v.length + 1 ||
        keys.some((key) => key !== "length" &&
          (!/^(0|[1-9][0-9]*)$/.test(key as string) || Number(key) >= v.length)))
        throw Error("AUTHOR_SPARSE_RETURN");
      const items: Json[] = [];
      for (let i = 0; i < v.length; i++) {
        const d = descriptors[String(i)];
        if (!d) throw Error("AUTHOR_SPARSE_RETURN");
        items.push(visit(d.value, depth + 1));
      }
      result = { kind: "array", items };
    } else result = {
      kind: "object",
      entries: keys.map((key) => [key as string,
        visit(descriptors[key as string]!.value, depth + 1)]),
    };
    active.delete(v);
    return result;
  };
  return visit(value, 0);
}
export const returned = (label: string, value: unknown): Observation =>
  value === undefined
    ? { tag: "undefined", label }
    : { tag: "return", label, value: encodeObservedValue(value) };
export function normalizePromisePayloads(
  observations: Observation[],
): Observation[] {
  if (!Array.isArray(observations) || observations.length > 12000)
    throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
  return observations.map((item) => {
    if (
      item.tag !== "promise" ||
      !item.value ||
      typeof item.value !== "object" ||
      Array.isArray(item.value) ||
      !Object.hasOwn(item.value, "value")
    )
      return item;
    return {
      ...item,
      value: { ...item.value, value: encodeObservedValue(item.value.value) },
    };
  });
}
export const identity = (label: string, value: boolean): Observation => ({
  tag: "identity",
  label,
  value,
});
export const state = (label: string, value: Json): Observation => ({
  tag: "state",
  label,
  value,
});
export const callback = (label: string, value: Json): Observation => ({
  tag: "callback",
  label,
  value,
});
export const thrown = (label: string, value: Json): Observation => ({
  tag: "throw",
  label,
  value,
});
function validateEncodedReturn(root: unknown): void {
  const queue: { value: unknown; depth: number }[] = [
    { value: root, depth: 0 },
  ];
  let nodes = 0;
  for (let at = 0; at < queue.length; at++) {
    const { value, depth } = queue[at]!;
    if (
      ++nodes > 12000 ||
      depth > 30 ||
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
    )
      throw Error("INVALID_ENCODED_OBSERVATION");
    const v = value as Record<string, unknown>,
      keys = Object.keys(v).sort().join(",");
    if (v.kind === "undefined") {
      if (keys !== "kind") throw Error("INVALID_ENCODED_OBSERVATION");
    } else if (v.kind === "scalar") {
      if (
        keys !== "kind,value" ||
        !(
          v.value === null ||
          typeof v.value === "boolean" ||
          (typeof v.value === "string" && wellFormed(v.value)) ||
          (typeof v.value === "number" && Number.isSafeInteger(v.value))
        )
      )
        throw Error("INVALID_ENCODED_OBSERVATION");
    } else if (v.kind === "array") {
      if (
        keys !== "items,kind" ||
        !Array.isArray(v.items) ||
        v.items.length > 12000 - queue.length ||
        Object.keys(v.items).length !== v.items.length
      )
        throw Error("INVALID_ENCODED_OBSERVATION");
      for (const child of v.items)
        queue.push({ value: child, depth: depth + 1 });
    } else if (v.kind === "object") {
      if (keys !== "entries,kind" || !Array.isArray(v.entries) ||
        v.entries.length > 12000 - queue.length)
        throw Error("INVALID_ENCODED_OBSERVATION");
      const seen = new Set<string>();
      for (const entry of v.entries) {
        if (
          !Array.isArray(entry) ||
          entry.length !== 2 ||
          typeof entry[0] !== "string" ||
          !wellFormed(entry[0]) ||
          seen.has(entry[0])
        )
          throw Error("INVALID_ENCODED_OBSERVATION");
        seen.add(entry[0]);
        queue.push({ value: entry[1], depth: depth + 1 });
      }
    } else throw Error("INVALID_ENCODED_OBSERVATION");
  }
}
export function validateObservations(observations: Observation[]): void {
  const tags = new Set([
    "return",
    "undefined",
    "throw",
    "callback",
    "identity",
    "descriptor",
    "iterator",
    "promise",
    "state",
  ]);
  let nodes = 0, events = 0, bytes = 0;
  const active = new Set<object>();
  const add = (size: number) => {
    bytes += size;
    if (bytes > 65536) throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
  };
  const stringBytes = (value: string): number => {
    if (value.length > 65536 || !wellFormed(value))
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    return Buffer.byteLength(JSON.stringify(value));
  };
  const walk = (value: unknown, depth: number): void => {
    if (++nodes > 12000 || depth > 32)
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    if (value === null) { add(4); return; }
    if (typeof value === "boolean") { add(value ? 4 : 5); return; }
    if (typeof value === "string") { add(stringBytes(value)); return; }
    if (typeof value === "number") {
      if (!Number.isSafeInteger(value)) throw Error("AUTHOR_UNSAFE_OBSERVATION_NUMBER");
      add(String(value).length); return;
    }
    if (!value || typeof value !== "object" || active.has(value))
      throw Error("AUTHOR_NON_JSON_OBSERVATION");
    const isArray = Array.isArray(value), proto = Object.getPrototypeOf(value);
    if (!isArray && proto !== null && !approvedObjectPrototypes.has(proto))
      throw Error("AUTHOR_NON_JSON_OBSERVATION");
    if (isArray && value.length > 12000 - nodes)
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    const keys = Reflect.ownKeys(value);
    if (keys.length > 12000 - nodes + (isArray ? 1 : 0))
      throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
    if (keys.some((key) => typeof key !== "string"))
      throw Error("AUTHOR_NON_JSON_OBSERVATION");
    if (isArray && keys.length !== value.length + 1)
      throw Error("AUTHOR_NON_JSON_OBSERVATION");
    active.add(value);
    add(2);
    let children = 0;
    for (const key of keys) {
      if (isArray && key === "length") continue;
      if (isArray && (!/^(0|[1-9][0-9]*)$/.test(key as string) || Number(key) >= value.length))
        throw Error("AUTHOR_NON_JSON_OBSERVATION");
      const d = Object.getOwnPropertyDescriptor(value, key)!;
      if (!Object.hasOwn(d, "value") || !d.enumerable)
        throw Error("AUTHOR_NON_JSON_OBSERVATION");
      if (children++) add(1);
      if (!isArray) add(stringBytes(key as string) + 1);
      walk(d.value, depth + 1);
    }
    active.delete(value);
  };
  if (!Array.isArray(observations) || observations.length > 12000)
    throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
  walk(observations, 0);
  for (const item of observations) {
    if (
      !tags.has(item.tag) ||
      typeof item.label !== "string" ||
      !item.label.trim() ||
      Object.keys(item).some(
        (key) => !["tag", "label", "value"].includes(key),
      ) ||
      (item.tag === "undefined"
        ? Object.hasOwn(item, "value")
        : !Object.hasOwn(item, "value"))
    )
      throw Error("INVALID_AUTHOR_OBSERVATION");
    if (item.tag === "return") validateEncodedReturn(item.value);
    if (item.tag === "identity" && typeof item.value !== "boolean")
      throw Error("INVALID_IDENTITY_OBSERVATION");
    if (item.tag === "descriptor") {
      const d = item.value;
      if (
        !d ||
        typeof d !== "object" ||
        Array.isArray(d) ||
        Object.keys(d).sort().join(",") !==
          "configurable,enumerable,exists,writable" ||
        Object.values(d).some((v) => typeof v !== "boolean")
      )
        throw Error("INVALID_DESCRIPTOR_OBSERVATION");
    }
    if (item.tag === "promise") {
      const p = item.value as Record<string, Json> | undefined;
      if (
        !p ||
        typeof p !== "object" ||
        Array.isArray(p) ||
        !["pending", "fulfilled", "rejected"].includes(p.state as string) ||
        !Number.isInteger(p.time) ||
        Number(p.time) < 0 ||
        Number(p.time) > 10000
      )
        throw Error("INVALID_PROMISE_OBSERVATION");
      const keys = Object.keys(p).sort().join(",");
      if (p.state === "pending") {
        if (keys !== "state,time") throw Error("INVALID_PROMISE_OBSERVATION");
      } else if (Object.hasOwn(p, "value")) {
        if (keys !== "state,time,value")
          throw Error("INVALID_PROMISE_OBSERVATION");
        validateEncodedReturn(p.value);
      } else if (keys !== "state,time,undefined" || p.undefined !== true)
        throw Error("INVALID_PROMISE_OBSERVATION");
    }
    if (item.tag === "iterator") {
      const i = item.value as Record<string, Json> | undefined;
      if (
        !i ||
        typeof i !== "object" ||
        Array.isArray(i) ||
        typeof i.done !== "boolean" ||
        (Object.hasOwn(i, "value")
          ? Object.keys(i).sort().join(",") !== "done,value"
          : Object.keys(i).sort().join(",") !== "done,undefined" ||
            i.undefined !== true)
      )
        throw Error("INVALID_ITERATOR_OBSERVATION");
    }
    if (
      item.tag === "callback" &&
      (!item.value ||
        typeof item.value !== "object" ||
        Array.isArray(item.value))
    )
      throw Error("INVALID_CALLBACK_OBSERVATION");
    if (item.tag === "throw") {
      const v = item.value as Record<string, Json> | undefined;
      if (
        !v ||
        typeof v !== "object" ||
        Array.isArray(v) ||
        typeof v.sameError !== "boolean" ||
        Object.keys(v).some((k) => !["sameError", "fixture"].includes(k)) ||
        (Object.hasOwn(v, "fixture") && typeof v.fixture !== "string")
      )
        throw Error("INVALID_THROW_OBSERVATION");
    }
    if (item.tag === "callback" && ++events > 128)
      throw Error("AUTHOR_CALLBACK_EXCESS");
  }
}
export function assertScenarioBounds(
  value: unknown,
  controlFields: ReadonlySet<string> = new Set(),
): void {
  let nodes = 0;
  const walk = (x: unknown, depth: number, key = ""): void => {
    if (++nodes > 2048 || depth > 8)
      throw Error("INVALID_TRUSTED_SCENARIO_BOUND");
    if (typeof x === "string" && !validString(x))
      throw Error("INVALID_TRUSTED_STRING");
    if (typeof x === "number" && !Number.isSafeInteger(x))
      throw Error("INVALID_TRUSTED_NUMBER");
    if (Array.isArray(x)) {
      if (x.length > (controlFields.has(key) ? 96 : 64))
        throw Error("INVALID_TRUSTED_ARRAY_BOUND");
      x.forEach((v) => walk(v, depth + 1));
    } else if (x && typeof x === "object") {
      if (Object.keys(x).length > 32)
        throw Error("INVALID_TRUSTED_OBJECT_BOUND");
      for (const [k, v] of Object.entries(x)) walk(v, depth + 1, k);
    }
  };
  walk(value, 0);
}
export const freeze = (value: unknown): void => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
};
export function seedRandom(seed: number) {
  let n = seed >>> 0;
  return {
    int: (min: number, max: number) => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return min + Math.floor((n / 4294967296) * (max - min + 1));
    },
  };
}
export async function trackPromise(
  promise: Promise<unknown>,
  clock: AuthorClock,
  out: Observation[],
  label: string,
  encode: (v: unknown) => Json = (v) => v as Json,
) {
  out.push({
    tag: "promise",
    label,
    value: { state: "pending", time: clock.now },
  });
  const observed = promise.then(
    (v) =>
      out.push({
        tag: "promise",
        label,
        value: {
          state: "fulfilled",
          time: clock.now,
          ...(v === undefined ? { undefined: true } : { value: encode(v) }),
        },
      }),
    (v) =>
      out.push({
        tag: "promise",
        label,
        value: { state: "rejected", time: clock.now, value: encode(v) },
      }),
  );
  // Consume observer failures immediately, then surface them at the next trusted checkpoint.
  // This does not await the source, which may intentionally remain pending.
  void observed.then(undefined, (error: unknown) => {
    clock.reportObservationFailure(error);
  });
}
export function boundedJson(raw: unknown): raw is Json {
  let nodes = 0;
  const active = new Set<object>();
  const visit = (v: unknown, depth: number): boolean => {
    if (++nodes > 2048 || depth > 8) return false;
    if (v === null || typeof v === "boolean") return true;
    if (typeof v === "string") return validString(v);
    if (typeof v === "number")
      return Number.isSafeInteger(v) && Math.abs(v) <= 1000000;
    if (!v || typeof v !== "object" || active.has(v)) return false;
    if (
      !Array.isArray(v) &&
      Object.getPrototypeOf(v) !== Object.prototype &&
      Object.getPrototypeOf(v) !== null
    )
      return false;
    const keys = Reflect.ownKeys(v);
    if (keys.some((key) => typeof key !== "string")) return false;
    const descriptors = Object.getOwnPropertyDescriptors(v);
    const isArray = Array.isArray(v);
    if (isArray) {
      if (v.length > 64 || keys.length !== v.length + 1) return false;
      for (let i = 0; i < v.length; i++) {
        const d = descriptors[String(i)];
        if (!d || !Object.hasOwn(d, "value") || !d.enumerable) return false;
      }
      if (keys.some((key) => key !== "length" &&
        (!/^(0|[1-9][0-9]*)$/.test(key as string) || Number(key) >= v.length)))
        return false;
    } else if (keys.length > 32) return false;
    active.add(v);
    let valid = true;
    for (const key of keys) {
      if (isArray && key === "length") continue;
      const d = descriptors[key as string]!;
      if (!validString(key as string) || !Object.hasOwn(d, "value") ||
        !d.enumerable || !visit(d.value, depth + 1)) {
        valid = false;
        break;
      }
    }
    active.delete(v);
    return valid;
  };
  return visit(raw, 0);
}
export const jsonValue = z.custom<Json>(boundedJson);
export function canonicalObservationJson(value: unknown): string {
  const normalize = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(normalize)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, normalize(Reflect.get(v, k))]),
          )
        : v;
  return JSON.stringify(normalize(value));
}
/** Push-time author observer caps. The qualified remote observer must enforce these independently. */
export function observationLog(): Observation[] {
  return new (class extends Array<Observation> {
    override push(...items: Observation[]): number {
      if (this.length + items.length > 12000)
        throw Error("AUTHOR_OBSERVER_RESOURCE_EXCESS");
      validateObservations(normalizePromisePayloads([...this, ...items]));
      return super.push(...items);
    }
  })();
}
