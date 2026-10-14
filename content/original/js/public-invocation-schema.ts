/** Public author data only. No learner loading, publication or execution authority. */
import type { DsaReaderBinding } from "../dsa/public-index-contract";
export const PUBLIC_INVOCATION_FORMAT = "js-public-invocation-v1" as const;
export const PUBLIC_SCRIPT_REVISION = "native-public-scripts-v1" as const;
export const PUBLIC_CALLBACK_REVISION = "native-public-callbacks-v1" as const;
export const PUBLIC_OBSERVER_REVISION = "native-public-observer-v1" as const;
export const PUBLIC_CLOCK_REVISION = "native-microtask-virtual-timer-v1" as const;
export type Encoded = { kind: "undefined" } | { kind: "scalar"; value: null | boolean | number | string } |
  { kind: "ref"; handle: string } | { kind: "array"; items: Encoded[] } |
  { kind: "object"; entries: [string, Encoded][] };
export type Value = Encoded | { kind: "fixture"; id: "home-number" | "subclass-value" | "subclass-base" | "same-value" | "same-other" };
export type CallbackId = "subtract-index" | "index-parity" | "fresh-empty-array" | "return-undefined" |
  "sum-value-index" | "product" | "add3" | "double" | "negate" | "sum2" | "typeof-argument" |
  "fresh-n-object" | "throw-known" | "arguments-length" | "return-handle" | "strict-return-this" |
  "string-parity" | "constant-proto-key" | "record-only" | "fail-if-called" |
  "delayed-resolve" | "delayed-reject" | "already-resolved";
export type CallbackSpec = { id: CallbackId; arity: 0 | 1 | 2 | 3; observeReceiver: boolean; value?: Value; delay?: number };
type Named = { label: string; phase: "setup" | "call" | "observe" };
export type Capture = "value" | "callable" | "object" | "iterator" | "promise" | "discard";
export type Action = Named & (
  { op: "value"; save: string; value: Value; protect: boolean; frozen: boolean } |
  { op: "callback"; save: string; spec: CallbackSpec; linkFunctionPrototype: boolean } |
  { op: "call"; target: "export" | string; receiver: Value; args: Value[]; capture: Capture; save?: string } |
  { op: "construct"; args: Value[]; save: string } |
  { op: "method"; target: string; method: "increment" | "decrement" | "reset" | "set" | "get" | "count" |
    "last" | "groupBy" | "callWithContext" | "subscribe" | "unsubscribe" | "emit"; args: Value[]; save?: string; capture: Capture } |
  { op: "next"; target: string } | { op: "return"; target: string; value: Value } |
  { op: "mutate"; target: string; index: number; value: Value } |
  { op: "coerce"; target: string; mode: "number" | "string" } |
  { op: "checkpoint" } | { op: "advance"; time: number } |
  { op: "check"; target: string; check: "unchanged" | "fresh-array" | "fresh-chunks" | "null-prototype" | "pending" | "callbacks-zero"; against?: string } |
  { op: "prototype-check" } |
  { op: "emitter-setup"; target: string; mode: "duplicates" | "snapshot" | "throws" }
);
export type PublicWitness = { kind: "values"; labels: string[]; values: Encoded[] } | { kind: "identity"; handle: string } |
  { kind: "schedule"; channel: "callback" | "promise"; times: number[] } | { kind: "callback-order"; names: string[] };
export type PublicInvocation = {
  format: typeof PUBLIC_INVOCATION_FORMAT;
  binding: DsaReaderBinding & { interface: "js-semantics-v1" };
  entrypoint: { kind: "function" | "class" | "prototype" | "generator"; name: string; signature: string };
  ordinal: 0 | 1 | 2;
  caseId: string;
  scriptRevision: typeof PUBLIC_SCRIPT_REVISION;
  callbackRevision: typeof PUBLIC_CALLBACK_REVISION;
  observerRevision: typeof PUBLIC_OBSERVER_REVISION;
  clockRevision?: typeof PUBLIC_CLOCK_REVISION;
  actions: Action[];
  witness: PublicWitness;
};
export type PublicObservation =
  { tag: "control"; label: string; phase: Named["phase"]; kind: Exclude<Capture, "value"> } |
  { tag: "return" | "throw"; label: string; phase: Named["phase"]; value: Encoded } |
  { tag: "callback"; label: string; ordinal: number; time: number; args: Encoded[]; receiver?: Encoded } |
  { tag: "callback-result"; label: string; ordinal: number; time: number; outcome: "return" | "throw"; value: Encoded } |
  { tag: "callback-result"; label: string; ordinal: number; time: number; outcome: "promise" } |
  { tag: "iterator"; label: string; value: Encoded; done: boolean } |
  { tag: "promise"; label: string; state: "pending"; time: number } |
  { tag: "promise"; label: string; state: "fulfilled" | "rejected"; time: number; value: Encoded } |
  { tag: "check"; label: string; value: boolean } |
  { tag: "descriptor"; label: string; exists: boolean; enumerable: boolean; configurable: boolean; writable: boolean };
const callbackIds: CallbackId[] = ["subtract-index", "index-parity", "fresh-empty-array", "return-undefined", "sum-value-index", "product", "add3", "double", "negate", "sum2", "typeof-argument", "fresh-n-object", "throw-known", "arguments-length", "return-handle", "strict-return-this", "string-parity", "constant-proto-key", "record-only", "fail-if-called", "delayed-resolve", "delayed-reject", "already-resolved"];
const callbackArities: Record<CallbackId, number> = {
  "subtract-index": 2, "index-parity": 2, "fresh-empty-array": 0, "return-undefined": 0,
  "sum-value-index": 3, product: 2, add3: 1, double: 1, negate: 1, sum2: 2,
  "typeof-argument": 1, "fresh-n-object": 1, "throw-known": 0, "arguments-length": 0,
  "return-handle": 0, "strict-return-this": 0, "string-parity": 1, "constant-proto-key": 0,
  "record-only": 0, "fail-if-called": 0, "delayed-resolve": 0, "delayed-reject": 0, "already-resolved": 0,
};
function fail(): never { throw new Error("INVALID_PUBLIC_NATIVE_INVOCATION"); }
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
function fields(v: unknown, required: string[], optional: string[] = []): asserts v is Record<string, unknown> {
  if (!plain(v) || required.some(k => !Object.hasOwn(v, k)) || Object.keys(v).some(k => !required.includes(k) && !optional.includes(k))) fail();
}
const handle = (v: unknown): v is string => typeof v === "string" && /^[a-z][a-z0-9_-]{0,31}$/.test(v);
function string(v: unknown, max = 256): asserts v is string {
  if (typeof v !== "string" || v.length > max) fail();
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) { const n = v.charCodeAt(++i); if (!(n >= 0xdc00 && n <= 0xdfff)) fail(); }
    else if (c >= 0xdc00 && c <= 0xdfff) fail();
  }
}
/** Iterative preflight precedes recursive descriptor parsing/stringification. */
function preflight(raw: unknown): void {
  const active = new Set<object>(), stack: { value: unknown; depth: number; exit?: boolean }[] = [{ value: raw, depth: 0 }];
  let nodes = 0;
  while (stack.length) {
    const item = stack.pop()!;
    if (item.exit) { active.delete(item.value as object); continue; }
    if (++nodes > 12000 || item.depth > 40) fail();
    const v = item.value;
    if (v === null || typeof v === "boolean") continue;
    if (typeof v === "string") { string(v); continue; }
    if (typeof v === "number") { if (!Number.isSafeInteger(v)) fail(); continue; }
    if (!v || typeof v !== "object" || active.has(v) || (!Array.isArray(v) && !plain(v))) fail();
    active.add(v); stack.push({ ...item, exit: true });
    const keys = Reflect.ownKeys(v);
    if (keys.some(k => typeof k !== "string") || keys.length > 12001) fail();
    if (Array.isArray(v) && (keys.length !== v.length + 1 || keys.some(k => k !== "length" && (!/^(0|[1-9][0-9]*)$/.test(k as string) || Number(k) >= v.length)))) fail();
    for (const key of keys) {
      if (Array.isArray(v) && key === "length") continue;
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (!Object.hasOwn(d, "value") || !d.enumerable) fail();
      stack.push({ value: d.value, depth: item.depth + 1 });
    }
  }
  if (new TextEncoder().encode(JSON.stringify(raw)).byteLength > 65536) fail();
}
function value(raw: unknown, known: Set<string>, depth = 0, budget = { nodes: 0 }, input = true): asserts raw is Value {
  if (++budget.nodes > 2048 || depth > 8) fail();
  if (!plain(raw)) fail();
  switch (raw.kind) {
    case "undefined": fields(raw, ["kind"]); break;
    case "scalar":
      fields(raw, ["kind", "value"]);
      if (typeof raw.value === "number") { if (!Number.isSafeInteger(raw.value) || (input && Math.abs(raw.value) > 1000000)) fail(); }
      else if (typeof raw.value === "string") string(raw.value, input ? 256 : 65536);
      else if (raw.value !== null && typeof raw.value !== "boolean") fail();
      break;
    case "ref": fields(raw, ["kind", "handle"]); if (!handle(raw.handle) || !known.has(raw.handle)) fail(); break;
    case "fixture": fields(raw, ["kind", "id"]); if (!input || !["home-number", "subclass-value", "subclass-base", "same-value", "same-other"].includes(raw.id as string)) fail(); break;
    case "array":
      fields(raw, ["kind", "items"]); if (!Array.isArray(raw.items) || raw.items.length > (input ? 64 : 12000)) fail();
      for (const child of raw.items) value(child, known, depth + 1, budget, input); break;
    case "object": {
      fields(raw, ["kind", "entries"]); if (!Array.isArray(raw.entries) || raw.entries.length > (input ? 32 : 12000)) fail();
      const keys = new Set<string>();
      for (const entry of raw.entries) {
        if (!Array.isArray(entry) || entry.length !== 2) fail();
        string(entry[0]); if (keys.has(entry[0])) fail(); keys.add(entry[0]); value(entry[1], known, depth + 1, budget, input);
      }
      break;
    }
    default: fail();
  }
}
const methods: Record<string, string[]> = {
  "counter-ii": ["increment", "decrement", "reset"], "cache-with-time-limit": ["set", "get", "count"],
  "array-prototype-last": ["last"], "group-by": ["groupBy"], "call-function-with-custom-context": ["callWithContext"],
  "event-emitter": ["subscribe", "unsubscribe", "emit"],
};
export function parsePublicInvocation(raw: unknown): PublicInvocation {
  preflight(raw);
  fields(raw, ["format", "binding", "entrypoint", "ordinal", "caseId", "scriptRevision", "callbackRevision", "observerRevision", "actions", "witness"], ["clockRevision"]);
  if (raw.format !== PUBLIC_INVOCATION_FORMAT || raw.scriptRevision !== PUBLIC_SCRIPT_REVISION || raw.callbackRevision !== PUBLIC_CALLBACK_REVISION || raw.observerRevision !== PUBLIC_OBSERVER_REVISION || ![0, 1, 2].includes(raw.ordinal as number)) fail();
  fields(raw.binding, ["slug", "revision", "interface", "hashFormat", "publicArtifactHash"]);
  const b = raw.binding;
  if (typeof b.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug) || typeof b.revision !== "string" || !/^dsa-\d{3}-v[1-9]\d*$/.test(b.revision) || b.interface !== "js-semantics-v1" || b.hashFormat !== "dsa-public-artifact-v1" || typeof b.publicArtifactHash !== "string" || !/^[0-9a-f]{64}$/.test(b.publicArtifactHash) || raw.caseId !== `${b.revision}/public/${raw.ordinal}`) fail();
  fields(raw.entrypoint, ["kind", "name", "signature"]);
  if (!["function", "class", "prototype", "generator"].includes(raw.entrypoint.kind as string) || typeof raw.entrypoint.name !== "string" || !/^[A-Za-z][A-Za-z0-9]*$/.test(raw.entrypoint.name)) fail();
  string(raw.entrypoint.signature); if (!raw.entrypoint.signature.trim()) fail();
  const timed = ["sleep", "promise-time-limit", "promise-pool", "cache-with-time-limit", "debounce", "throttle"].includes(b.slug);
  if ((timed && raw.clockRevision !== PUBLIC_CLOCK_REVISION) || (!timed && Object.hasOwn(raw, "clockRevision"))) fail();
  if (!Array.isArray(raw.actions) || raw.actions.length < 1 || raw.actions.length > 96) fail();
  const known = new Set<string>(), labels = new Set<string>(), nodeBudget = { nodes: 0 };
  const need = (v: unknown) => { if (!handle(v) || !known.has(v)) fail(); };
  const save = (v: unknown) => { if (!handle(v) || known.has(v) || known.size >= 96) fail(); known.add(v); };
  let lastTime = 0;
  for (const a of raw.actions) {
    if (!plain(a) || !handle(a.label) || labels.has(a.label) || !["setup", "call", "observe"].includes(a.phase as string)) fail();
    labels.add(a.label);
    const base = ["op", "label", "phase"];
    const vals = (args: unknown) => { if (!Array.isArray(args) || args.length > 64) fail(); for (const v of args) value(v, known, 0, nodeBudget); };
    switch (a.op) {
      case "value": fields(a, [...base, "save", "value", "protect", "frozen"]); if (typeof a.protect !== "boolean" || typeof a.frozen !== "boolean") fail(); value(a.value, known, 0, nodeBudget); save(a.save); break;
      case "callback": {
        fields(a, [...base, "save", "spec", "linkFunctionPrototype"]); if (typeof a.linkFunctionPrototype !== "boolean") fail();
        fields(a.spec, ["id", "arity", "observeReceiver"], ["value", "delay"]);
        const spec = a.spec; if (!callbackIds.includes(spec.id as CallbackId) || spec.arity !== callbackArities[spec.id as CallbackId] || typeof spec.observeReceiver !== "boolean") fail();
        const withValue = ["throw-known", "return-handle", "delayed-resolve", "delayed-reject", "already-resolved"].includes(spec.id as string);
        if (withValue !== Object.hasOwn(spec, "value")) fail();
        if (withValue) value(spec.value, known, 0, nodeBudget);
        const delayed = ["delayed-resolve", "delayed-reject"].includes(spec.id as string);
        if (delayed !== Object.hasOwn(spec, "delay") || (delayed && (!Number.isInteger(spec.delay) || Number(spec.delay) < 0 || Number(spec.delay) > 1000))) fail();
        save(a.save); break;
      }
      case "call": fields(a, [...base, "target", "receiver", "args", "capture"], ["save"]); if (a.target !== "export") need(a.target); value(a.receiver, known, 0, nodeBudget); vals(a.args); if (!["value", "callable", "object", "iterator", "promise", "discard"].includes(a.capture as string)) fail(); if (a.save !== undefined) save(a.save); break;
      case "construct": fields(a, [...base, "args", "save"]); if (raw.entrypoint.kind !== "class") fail(); vals(a.args); save(a.save); break;
      case "method": fields(a, [...base, "target", "method", "args", "capture"], ["save"]); need(a.target); if (!(methods[b.slug] ?? []).includes(a.method as string) || !["value", "callable", "object", "iterator", "promise", "discard"].includes(a.capture as string)) fail(); vals(a.args); if (a.save !== undefined) save(a.save); break;
      case "next": fields(a, [...base, "target"]); if (raw.entrypoint.kind !== "generator") fail(); need(a.target); break;
      case "return": fields(a, [...base, "target", "value"]); if (raw.entrypoint.kind !== "generator") fail(); need(a.target); value(a.value, known, 0, nodeBudget); break;
      case "mutate": fields(a, [...base, "target", "index", "value"]); need(a.target); if (!Number.isInteger(a.index) || Number(a.index) < 0 || Number(a.index) > 63) fail(); value(a.value, known, 0, nodeBudget); break;
      case "coerce": fields(a, [...base, "target", "mode"]); if (b.slug !== "array-wrapper" || !["number", "string"].includes(a.mode as string)) fail(); need(a.target); break;
      case "checkpoint": fields(a, base); if (!timed) fail(); break;
      case "advance": fields(a, [...base, "time"]); if (!timed || !Number.isInteger(a.time) || Number(a.time) < lastTime || Number(a.time) > 10000) fail(); lastTime = Number(a.time); break;
      case "check": fields(a, [...base, "target", "check"], ["against"]); need(a.target); if (!["unchanged", "fresh-array", "fresh-chunks", "null-prototype", "pending", "callbacks-zero"].includes(a.check as string)) fail(); if (["fresh-array", "fresh-chunks"].includes(a.check as string)) need(a.against); else if (Object.hasOwn(a, "against")) fail(); break;
      case "prototype-check": fields(a, base); if (raw.entrypoint.kind !== "prototype") fail(); break;
      case "emitter-setup": fields(a, [...base, "target", "mode"]); if (b.slug !== "event-emitter" || !["duplicates", "snapshot", "throws"].includes(a.mode as string)) fail(); need(a.target); for (const id of ["listener-a", "listener-b", "listener-c", "subscription-a", "subscription-b"]) save(id); break;
      default: fail();
    }
  }
  fields(raw.witness, ["kind"], ["labels", "values", "handle", "channel", "times", "names"]);
  switch (raw.witness.kind) {
    case "values": fields(raw.witness, ["kind", "labels", "values"]); if (!Array.isArray(raw.witness.labels) || raw.witness.labels.length > 96 || raw.witness.labels.some(x => !handle(x) || !labels.has(x)) || new Set(raw.witness.labels).size !== raw.witness.labels.length) fail(); if (!Array.isArray(raw.witness.values) || raw.witness.values.length > 96) fail(); if (raw.witness.values.length !== raw.witness.labels.length) fail(); for (const v of raw.witness.values) value(v, known, 0, { nodes: 0 }, false); break;
    case "identity": fields(raw.witness, ["kind", "handle"]); need(raw.witness.handle); break;
    case "schedule": fields(raw.witness, ["kind", "channel", "times"]); if (!["callback", "promise"].includes(raw.witness.channel as string)) fail(); if (!Array.isArray(raw.witness.times) || raw.witness.times.length > 128 || raw.witness.times.some(t => !Number.isInteger(t) || t < 0 || t > 10000)) fail(); break;
    case "callback-order": fields(raw.witness, ["kind", "names"]); if (!Array.isArray(raw.witness.names) || raw.witness.names.length > 128) fail(); for (const n of raw.witness.names) string(n); break;
    default: fail();
  }
  return raw as unknown as PublicInvocation;
}
export function freezePublicData<T>(v: T): T {
  if (v && typeof v === "object") { for (const x of Object.values(v)) freezePublicData(x); Object.freeze(v); }
  return v;
}
/** Strict author observation contract. This is validation, never proof of hostile runtime integrity. */
export function assertPublicObservationBounds(raw: unknown): asserts raw is PublicObservation[] {
  const active = new Set<object>(), stack: {v:unknown;depth:number;exit?:boolean}[]=[{v:raw,depth:0}]; let nodes=0;
  while(stack.length){
    const item=stack.pop()!; if(item.exit){active.delete(item.v as object);continue;}
    if(++nodes>12000||item.depth>32) fail(); const v=item.v;
    if(v===null||typeof v==="boolean") continue;
    if(typeof v==="string"){string(v,65536);continue;}
    if(typeof v==="number"){if(!Number.isSafeInteger(v))fail();continue;}
    if(!v||typeof v!=="object"||active.has(v)||(!Array.isArray(v)&&!plain(v)))fail();
    active.add(v);stack.push({...item,exit:true}); const keys=Reflect.ownKeys(v);
    if(keys.length>12001||keys.some(k=>typeof k!=="string")||(Array.isArray(v)&&(keys.length!==v.length+1||keys.some(k=>k!=="length"&&(!/^(0|[1-9][0-9]*)$/.test(k as string)||Number(k)>=v.length)))))fail();
    for(const key of keys){if(Array.isArray(v)&&key==="length")continue;const d=Object.getOwnPropertyDescriptor(v,key)!;
      if(!Object.hasOwn(d,"value")||!d.enumerable)fail();stack.push({v:d.value,depth:item.depth+1});}
  }
  if(!Array.isArray(raw)||raw.length>12000||new TextEncoder().encode(JSON.stringify(raw)).byteLength>65536)fail();
  function encoded(root:unknown):void {
    const q=[{v:root,depth:0}];
    for(let i=0;i<q.length;i++){
      const {v,depth}=q[i]!; if(depth>30||!plain(v))fail();
      switch(v.kind){
        case "undefined":fields(v,["kind"]);break;
        case "scalar":fields(v,["kind","value"]);if(typeof v.value==="string")string(v.value,65536);else if(typeof v.value==="number"){if(!Number.isSafeInteger(v.value))fail();}else if(v.value!==null&&typeof v.value!=="boolean")fail();break;
        case "ref":fields(v,["kind","handle"]);if(!handle(v.handle))fail();break;
        case "array":fields(v,["kind","items"]);if(!Array.isArray(v.items))fail();for(const x of v.items)q.push({v:x,depth:depth+1});break;
        case "object":fields(v,["kind","entries"]);if(!Array.isArray(v.entries))fail();{
          const keys=new Set<string>();for(const pair of v.entries){if(!Array.isArray(pair)||pair.length!==2)fail();string(pair[0],65536);if(keys.has(pair[0]))fail();keys.add(pair[0]);q.push({v:pair[1],depth:depth+1});}}break;
        default:fail();
      }
    }
  }
  const phase=(v:unknown)=>{if(!["setup","call","observe"].includes(v as string))fail();};
  const time=(v:unknown)=>{if(!Number.isInteger(v)||Number(v)<0||Number(v)>10000)fail();};
  let callbacks=0;
  for(const o of raw){
    if(!plain(o)||!handle(o.label))fail();
    switch(o.tag){
      case "control":fields(o,["tag","label","phase","kind"]);phase(o.phase);if(!["callable","object","iterator","promise","discard"].includes(o.kind as string))fail();break;
      case "return":case "throw":fields(o,["tag","label","phase","value"]);phase(o.phase);encoded(o.value);break;
      case "callback":fields(o,["tag","label","ordinal","time","args"],["receiver"]);time(o.time);
        if(++callbacks>128||!Number.isInteger(o.ordinal)||Number(o.ordinal)<0||Number(o.ordinal)>127||!Array.isArray(o.args)||o.args.length>64)fail();
        for(const a of o.args)encoded(a);if(Object.hasOwn(o,"receiver"))encoded(o.receiver);break;
      case "callback-result":if(o.outcome==="promise")fields(o,["tag","label","ordinal","time","outcome"]);else{fields(o,["tag","label","ordinal","time","outcome","value"]);if(!["return","throw"].includes(o.outcome as string))fail();encoded(o.value);}time(o.time);if(!Number.isInteger(o.ordinal)||Number(o.ordinal)<0||Number(o.ordinal)>127)fail();break;
      case "iterator":fields(o,["tag","label","value","done"]);if(typeof o.done!=="boolean")fail();encoded(o.value);break;
      case "promise":if(o.state==="pending")fields(o,["tag","label","state","time"]);else{fields(o,["tag","label","state","time","value"]);if(!["fulfilled","rejected"].includes(o.state as string))fail();encoded(o.value);}time(o.time);break;
      case "check":fields(o,["tag","label","value"]);if(typeof o.value!=="boolean")fail();break;
      case "descriptor":fields(o,["tag","label","exists","enumerable","configurable","writable"]);if([o.exists,o.enumerable,o.configurable,o.writable].some(v=>typeof v!=="boolean"))fail();break;
      default:fail();
    }
  }
}
