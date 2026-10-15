/** Owned-reference author tooling only. node:vm/this process is NOT hostile containment.
 * Never import learner source here, in Functions, browser, CI or developer processes. */
import { types } from "node:util";
import { parsePublicInvocation, type PublicInvocation, type PublicObservation, type Encoded,
  type Value, type Action, type CallbackSpec, assertPublicObservationBounds } from "../../original/js/public-invocation-schema";
import { resolvePublicInvocation } from "../../original/js/public-invocations";
import { environment, prototypeAudit, type AuthorEnvironment } from "./fixtures";
import { javascriptKits, type NativeExports } from "./private";
export type OwnedFactory = (env: AuthorEnvironment) => NativeExports;
const apply = Reflect.apply, construct = Reflect.construct, ownKeys = Reflect.ownKeys,
  descriptor = Object.getOwnPropertyDescriptor, descriptors = Object.getOwnPropertyDescriptors,
  getPrototype = Object.getPrototypeOf, define = Object.defineProperty,
  promiseThen = Promise.prototype.then;
const U: Encoded = { kind: "undefined" };
class AuthorPublicFailure extends Error {}
function fault(message: string): never { throw new AuthorPublicFailure(message); }
function prototypeTarget(slug: string, env: AuthorEnvironment): [object,string] | undefined {
  if (slug === "array-prototype-last") return [env.realm.Array.prototype,"last"];
  if (slug === "group-by") return [env.realm.Array.prototype,"groupBy"];
  if (slug === "call-function-with-custom-context") return [env.realm.Function.prototype,"callWithContext"];
  return undefined;
}
/** Preserve own data descriptors, order, links AND nested references, not JSON equality alone. */
function snapshot(root: unknown): () => boolean {
  const seen = new Set<object>(), saved: { object: object; proto: object|null; keys: PropertyKey[]; values: PropertyDescriptorMap }[] = [], queue = [root];
  while (queue.length) {
    const v = queue.pop(); if (!v || typeof v !== "object" || seen.has(v)) continue;
    seen.add(v); if (seen.size > 2048) fault("AUTHOR_INPUT_GRAPH_EXCESS");
    const values = descriptors(v), keys = ownKeys(v);
    saved.push({ object:v, proto:getPrototype(v), keys, values });
    for (const key of keys) {
      const d = descriptor(values,key)?.value as PropertyDescriptor;
      if (!Object.hasOwn(d,"value")) fault("AUTHOR_INPUT_ACCESSOR");
      queue.push(d.value);
    }
  }
  return () => saved.every(s => getPrototype(s.object) === s.proto &&
    ownKeys(s.object).length === s.keys.length && ownKeys(s.object).every((key,i)=>key===s.keys[i]) &&
    s.keys.every(key => { const a = descriptor(s.values,key)?.value as PropertyDescriptor,
      b = descriptor(s.object,key); return !!b && Object.hasOwn(b,"value") && a.value === b.value &&
      a.enumerable===b.enumerable && a.configurable===b.configurable && a.writable===b.writable; }));
}
/** Full schemas already validate source-owned records. No caller-selected code/program enters. */
export async function runOwnedPublicInvocation(raw: PublicInvocation, ownedFactory?: OwnedFactory): Promise<PublicObservation[]> {
  const parsed = parsePublicInvocation(raw), registered = resolvePublicInvocation(parsed.binding,parsed.ordinal);
  if (JSON.stringify(parsed) !== JSON.stringify(registered)) fault("UNREGISTERED_PUBLIC_NATIVE_SCRIPT");
  const kit = javascriptKits.find(k=>k.slug===registered.binding.slug);
  if (!kit) fault("MISSING_OWNED_NATIVE_REFERENCE");
  const env = environment(), target = prototypeTarget(registered.binding.slug,env);
  // Must precede ANY owned factory/installer/callback execution.
  const audit = target ? prototypeAudit(env,...target) : undefined;
  const timerIds = new Set<number>(), setTimer = env.clock.setTimeout.bind(env.clock), clearTimer = env.clock.clearTimeout.bind(env.clock);
  let disposed = false, callbackEvents = 0, pending = 0, retained = 0;
  env.clock.setTimeout = (fn,ms) => { const id = setTimer(fn,ms); timerIds.add(id); return id; };
  env.clock.clearTimeout = id => { if (id !== undefined) timerIds.delete(id); clearTimer(id); };
  const slots = new Map<string,unknown>(), protectedValues = new Map<string,()=>boolean>(), callbackCounts = new Map<string,number>(), settled = new Map<string,boolean>();
  const observations: PublicObservation[] = [];
  const emit = (event: PublicObservation): void => {
    if (disposed) return;
    if (observations.length >= 12000) fault("AUTHOR_PUBLIC_OBSERVATION_EXCESS");
    observations.push(event);
  };
  const slot = (id: string): unknown => slots.has(id) ? slots.get(id) : fault("AUTHOR_UNDECLARED_NATIVE_HANDLE");
  const bind = (id: string, v: unknown): void => { if (slots.has(id) || slots.size >= 96) fault("AUTHOR_DUPLICATE_NATIVE_HANDLE"); slots.set(id,v); };
  const encoded = (root: unknown, skip?: string): Encoded => {
    const active = new Set<object>(); let nodes = 0;
    const visit = (v: unknown, depth: number): Encoded => {
      if (++nodes > 12000 || depth > 30) return fault("AUTHOR_PUBLIC_OBSERVER_BOUND");
      if (v === undefined) return U;
      if (v === null || typeof v === "boolean" || typeof v === "string") return {kind:"scalar",value:v};
      if (typeof v === "number") { if (!Number.isSafeInteger(v)) return fault("AUTHOR_PUBLIC_UNSAFE_NUMBER"); return {kind:"scalar",value:v}; }
      for (const [id,known] of slots) if (registered.binding.slug !== "differences-between-two-objects" && id !== skip && known === v) return {kind:"ref",handle:id};
      if (!v || typeof v !== "object" || active.has(v)) return fault("AUTHOR_PUBLIC_UNSUPPORTED_RETURN");
      active.add(v);
      const keys = ownKeys(v), ds = descriptors(v);
      if (keys.length > 12001 || keys.some(k=>typeof k !== "string")) return fault("AUTHOR_PUBLIC_UNSUPPORTED_RETURN");
      let result: Encoded;
      if (Array.isArray(v)) {
        if (v.length > 12000 || keys.length !== v.length + 1 || keys.some(k=>k!=="length" && (!/^(0|[1-9][0-9]*)$/.test(k as string) || Number(k)>=v.length))) return fault("AUTHOR_PUBLIC_SPARSE_RETURN");
        result = {kind:"array",items:Array.from({length:v.length},(_,i)=>{
          const d = ds[String(i)]; if (!d || !Object.hasOwn(d,"value") || !d.enumerable) return fault("AUTHOR_PUBLIC_ACCESSOR_RETURN");
          return visit(d.value,depth+1);
        })};
      } else {
        const proto = getPrototype(v);
        if (proto !== null && proto !== Object.prototype && proto !== env.realm.Object.prototype) return fault("AUTHOR_PUBLIC_UNSUPPORTED_RETURN_PROTOTYPE");
        // Returned object key order is unspecified for diff/group; textual stringify stays a scalar.
        result = {kind:"object",entries:(keys as string[]).sort().map(k=>{
          const d = ds[k]!; if (!Object.hasOwn(d,"value") || !d.enumerable) return fault("AUTHOR_PUBLIC_ACCESSOR_RETURN");
          return [k,visit(d.value,depth+1)];
        })};
      }
      active.delete(v); return result;
    };
    return visit(root,0);
  };
  // These ordinary constructors belong to the OWNED host export's home realm. The reference
  // boxes primitive3 with its host Object; passing vm.Number would test an unrelated chain.
  class Base {} class Child extends Base {} const SameA = class Same {}, SameB = class Same {};
  const nativeFixtures: Record<string,unknown> = {"home-number":Number,"subclass-value":new Child(),"subclass-base":Base,"same-value":new SameA(),"same-other":SameB};
  const materialize = (v: Value): unknown => {
    if (++retained > 2048) return fault("AUTHOR_PUBLIC_VALUE_BOUND");
    switch (v.kind) {
      case "undefined": return undefined;
      case "scalar": return v.value;
      case "ref": return slot(v.handle);
      case "fixture": return nativeFixtures[v.id];
      case "array": { const a = env.realm.makeArray(); for (const child of v.items) a.push(materialize(child)); return a; }
      case "object": { const o = new env.realm.Object(); for (const [k,child] of v.entries) define(o,k,{value:materialize(child),enumerable:true,writable:true,configurable:true}); return o; }
    }
  };
  const callbackEvent = (id: string, args: unknown[], receiver: unknown, observeReceiver: boolean): void => {
    if (++callbackEvents > 128 || args.length > 64) fault("AUTHOR_PUBLIC_CALLBACK_EXCESS");
    const ordinal = callbackCounts.get(id) ?? 0; callbackCounts.set(id,ordinal+1);
    emit({tag:"callback",label:id,ordinal,time:env.clock.now,args:args.map(v=>encoded(v)),...(observeReceiver?{receiver:encoded(receiver)}:{})});
  };
  const observedCallback = (id:string,args:unknown[],receiver:unknown,observeReceiver:boolean,body:()=>unknown):unknown => {
    callbackEvent(id,args,receiver,observeReceiver); const ordinal=(callbackCounts.get(id)??1)-1;
    let result:unknown;
    try { result=body(); }
    catch(error){ if(error instanceof AuthorPublicFailure)throw error;
      emit({tag:"callback-result",label:id,ordinal,time:env.clock.now,outcome:"throw",value:encoded(error)});throw error; }
    if(types.isPromise(result))emit({tag:"callback-result",label:id,ordinal,time:env.clock.now,outcome:"promise"});
    else emit({tag:"callback-result",label:id,ordinal,time:env.clock.now,outcome:"return",value:encoded(result)});
    return result;
  };
  const makeCallback = (id: string, spec: CallbackSpec): Function => {
    const body = (receiver: unknown, args: unknown[]): unknown => {
      const n = (i: number): number => { const v = args[i]; if (typeof v !== "number" || !Number.isSafeInteger(v)) return fault("AUTHOR_CALLBACK_ARGUMENT"); return v; };
      switch (spec.id) {
        case "subtract-index": return n(0)-n(1);
        case "index-parity": return n(1)%2;
        case "fresh-empty-array": return env.realm.makeArray();
        case "return-undefined": case "record-only": return undefined;
        case "sum-value-index": return n(0)+n(1)+n(2);
        case "product": return n(0)*n(1);
        case "add3": return n(0)+3;
        case "double": return n(0)*2;
        case "negate": return -n(0);
        case "sum2": return n(0)+n(1);
        case "typeof-argument": return typeof args[0];
        case "fresh-n-object": { const out = new env.realm.Object(); define(out,"n",{value:args[0],enumerable:true,writable:true,configurable:true}); return out; }
        case "throw-known": throw materialize(spec.value!);
        case "arguments-length": return args.length;
        case "return-handle": return materialize(spec.value!);
        case "strict-return-this": return receiver;
        case "string-parity": return String(n(0)%2);
        case "constant-proto-key": return "__proto__";
        case "fail-if-called": return fault("AUTHOR_UNEXPECTED_EMPTY_CALLBACK");
        case "already-resolved": return Promise.resolve(materialize(spec.value!));
        case "delayed-resolve": return new Promise(resolve=>{ env.clock.setTimeout(()=>resolve(materialize(spec.value!)),spec.delay!); });
        case "delayed-reject": return new Promise((_,reject)=>{ env.clock.setTimeout(()=>reject(materialize(spec.value!)),spec.delay!); });
      }
    };
    const run=(receiver:unknown,args:unknown[])=>observedCallback(id,args,receiver,spec.observeReceiver,()=>body(receiver,args));
    // Real named parameters preserve fn.length; rest wrappers would counterfeit curry arity.
    let fn: Function;
    switch (spec.arity) {
      case 0: fn=function(this:unknown){return run(this,Array.from(arguments));}; break;
      case 1: fn=function(this:unknown,_a:unknown){return run(this,Array.from(arguments));}; break;
      case 2: fn=function(this:unknown,_a:unknown,_b:unknown){return run(this,Array.from(arguments));}; break;
      case 3: fn=function(this:unknown,_a:unknown,_b:unknown,_c:unknown){return run(this,Array.from(arguments));}; break;
    }
    if (fn.length !== spec.arity) fault("AUTHOR_CALLBACK_ARITY");
    return fn;
  };
  const callable = (v: unknown): Function => typeof v === "function" ? v : fault("AUTHOR_NONCALLABLE_NATIVE_HANDLE");
  const method = (object: unknown, name: string): Function => callable(Reflect.get(object as object,name));
  const track = (promise: unknown, label: string): void => {
    if (!types.isPromise(promise) || ++pending > 64) fault("AUTHOR_NOT_NATIVE_PROMISE");
    settled.set(label,false); emit({tag:"promise",label,state:"pending",time:env.clock.now});
    const observed = apply(promiseThen,promise,[(v:unknown)=>{
      pending--; settled.set(label,true); emit({tag:"promise",label,state:"fulfilled",time:env.clock.now,value:encoded(v)});
    },(v:unknown)=>{ pending--; settled.set(label,true); emit({tag:"promise",label,state:"rejected",time:env.clock.now,value:encoded(v)}); }]);
    apply(promiseThen,observed,[undefined,(error:unknown)=>env.clock.reportObservationFailure(error)]);
  };
  const capture = (a: Extract<Action,{op:"call"|"method"}>, result: unknown): void => {
    if (a.capture === "value") { emit({tag:"return",label:a.label,phase:a.phase,value:encoded(result)}); }
    else {
      if (a.capture === "callable" && typeof result !== "function") fault("AUTHOR_EXPECTED_CALLABLE");
      if (a.capture === "object" && (!result || typeof result !== "object")) fault("AUTHOR_EXPECTED_OBJECT");
      if (a.capture === "iterator" && !types.isGeneratorObject(result)) fault("AUTHOR_EXPECTED_NATIVE_GENERATOR");
      if (a.capture === "promise" && !types.isPromise(result)) fault("AUTHOR_EXPECTED_NATIVE_PROMISE");
      emit({tag:"control",label:a.label,phase:a.phase,kind:a.capture});
    }
    if (a.save) bind(a.save,result);
    if (a.capture === "promise") track(result,a.save ?? a.label);
  };
  const doEmitterSetup = (a: Extract<Action,{op:"emitter-setup"}>): void => {
    const em = slot(a.target), error = slot("e"); let changed = false;
    const listener = (id:string,result:string,body?:()=>void): Function => function(this:unknown) {
      const args=Array.from(arguments);return observedCallback(id,args,this,true,()=>{body?.();return result;});
    };
    const c = listener("listener-c","C");
    const first = a.mode === "duplicates" ? listener("listener-a","shared") : a.mode === "throws" ? function(this:unknown){const args=Array.from(arguments);return observedCallback("listener-a",args,this,true,()=>{throw error;});} : listener("listener-a","A",()=>{
      if (!changed) {
        changed=true; const b = slot("subscription-b"); apply(method(b,"unsubscribe"),b,[]);
        const added=apply(method(em,"subscribe"),em,["evt",c]);
        if (!added || typeof added !== "object") fault("AUTHOR_EXPECTED_SUBSCRIPTION");
        emit({tag:"control",label:"added-c",phase:"call",kind:"object"});
      }
    });
    const second = a.mode === "duplicates" ? first : listener("listener-b","B");
    bind("listener-a",first); bind("listener-b",second); bind("listener-c",c);
    const s1=apply(method(em,"subscribe"),em,["evt",first]);
    const s2=apply(method(em,"subscribe"),em,["evt",second]);
    if (!s1 || typeof s1!=="object" || !s2 || typeof s2!=="object") fault("AUTHOR_EXPECTED_SUBSCRIPTION");
    bind("subscription-a",s1); emit({tag:"control",label:"subscription-a",phase:"setup",kind:"object"});
    bind("subscription-b",s2); emit({tag:"control",label:"subscription-b",phase:"setup",kind:"object"});
    emit({tag:"check",label:"distinct-subscriptions",value:s1!==s2});
  };
  try {
    const exports = (ownedFactory ?? kit.reference)(env);
    const entry = callable(exports[registered.entrypoint.name]);
    for (const a of registered.actions) {
      switch (a.op) {
        case "value": { const v=materialize(a.value); if(a.frozen && v && typeof v==="object") Object.freeze(v); bind(a.save,v); if(a.protect) protectedValues.set(a.save,snapshot(v)); break; }
        case "callback": { const fn=makeCallback(a.save,a.spec); if(a.linkFunctionPrototype) Object.setPrototypeOf(fn,env.realm.Function.prototype); bind(a.save,fn); break; }
        case "call": case "method": {
          const args=a.args.map(materialize);
          const receiver=a.op==="call"?materialize(a.receiver):slot(a.target);
          const fn=a.op==="call"?(a.target==="export"?entry:callable(slot(a.target))):method(receiver,a.method);
          let result: unknown;
          try { result=apply(fn,receiver,args); }
          catch(error){ if(error instanceof AuthorPublicFailure) throw error; emit({tag:"throw",label:a.label,phase:a.phase,value:encoded(error)}); break; }
          capture(a,result); break;
        }
        case "construct": { const v=construct(entry,a.args.map(materialize)); bind(a.save,v); emit({tag:"control",label:a.label,phase:a.phase,kind:"object"}); break; }
        case "next": case "return": {
          const it=slot(a.target); if(!types.isGeneratorObject(it)) fault("AUTHOR_EXPECTED_NATIVE_GENERATOR");
          const r=apply(method(it,a.op),it,a.op==="return"?[materialize(a.value)]:[]) as IteratorResult<unknown>;
          if(!r || typeof r!=="object" || typeof r.done!=="boolean") fault("AUTHOR_INVALID_ITERATOR_RESULT");
          emit({tag:"iterator",label:a.label,value:encoded(r.value),done:r.done}); break;
        }
        case "mutate": { const array=slot(a.target); if(!Array.isArray(array) || a.index>=array.length) fault("AUTHOR_INVALID_MUTATION"); array[a.index]=materialize(a.value); break; }
        case "coerce": { const v=slot(a.target); const result=a.mode==="number"?+(v as number):String(v); emit({tag:"return",label:a.label,phase:a.phase,value:encoded(result)}); break; }
        case "checkpoint": await env.clock.checkpoint(); break;
        case "advance": await env.clock.advanceTo(a.time); break;
        case "check": {
          const v=slot(a.target); let result: boolean;
          switch(a.check){
            case "unchanged": { const before=protectedValues.get(a.target); if(!before) fault("AUTHOR_MISSING_INPUT_SNAPSHOT"); result=before(); break; }
            case "fresh-array": result=Array.isArray(v)&&v!==slot(a.against!); break;
            case "fresh-chunks": result=Array.isArray(v)&&v!==slot(a.against!)&&v.every(c=>Array.isArray(c)&&c!==slot(a.against!)&&c!==v)&&new Set(v).size===v.length; break;
            case "null-prototype": result=!!v&&typeof v==="object"&&getPrototype(v)===null; break;
            case "pending": result=settled.get(a.target)===false; break;
            case "callbacks-zero": result=(callbackCounts.get(a.target)??0)===0; break;
          }
          emit({tag:"check",label:a.label,value:result}); break;
        }
        case "prototype-check": {
          if(!target || !audit) fault("AUTHOR_MISSING_PROTOTYPE_AUDIT"); const d=descriptor(target[0],target[1]);
          emit({tag:"descriptor",label:"prototype",exists:!!d,enumerable:!!d?.enumerable,configurable:!!d?.configurable,writable:!!d?.writable});
          emit({tag:"check",label:"only-named-prototype",value:audit()}); break;
        }
        case "emitter-setup": doEmitterSetup(a); break;
      }
    }
    env.clock.throwObservationFailure();
    // Final audit also covers factory mutations preceding installation; no extra learner call.
    if(audit && !audit()) fault("AUTHOR_UNEXPECTED_PROTOTYPE_MUTATION");
    assertPublicObservationBounds(observations);
    return observations;
  } finally {
    disposed=true;
    // Partial public clocks are disposed, NEVER drained into additional candidate callbacks.
    for(const id of timerIds) clearTimer(id);
    timerIds.clear(); slots.clear(); protectedValues.clear();
  }
}
export function projectPublicWitness(record: PublicInvocation, trace: readonly PublicObservation[]): unknown {
  const witness=record.witness;
  switch(witness.kind){
    case "values": return witness.labels.map(label=>{
      const values=trace.filter(o=>o.label===label && (o.tag==="return"||o.tag==="throw"||o.tag==="iterator"||(o.tag==="promise"&&o.state!=="pending")));
      if(values.length!==1) fault("AUTHOR_MISSING_PUBLIC_WITNESS"); return (values[0] as {value:Encoded}).value;
    });
    case "identity": return trace.some(o=>o.tag==="return"&&o.value.kind==="ref"&&o.value.handle===witness.handle);
    case "schedule": return trace.filter(o=>witness.channel==="callback"?o.tag==="callback":o.tag==="promise"&&o.state!=="pending").map(o=>(o as {time:number}).time);
    case "callback-order": return trace.filter(o=>o.tag==="callback").map(o=>o.label);
  }
}
