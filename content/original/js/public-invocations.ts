/** Explicit public samples. Display strings are never parsed/evaluated. No private imports. */
import { PUBLIC_INVOCATION_FORMAT, PUBLIC_SCRIPT_REVISION, PUBLIC_CALLBACK_REVISION,
  PUBLIC_OBSERVER_REVISION, PUBLIC_CLOCK_REVISION, parsePublicInvocation, freezePublicData,
  type PublicInvocation, type PublicWitness, type Action, type Value, type Encoded,
  type CallbackId, type Capture, type CallbackSpec } from "./public-invocation-schema";
const bindings = [
  {"binding": {"slug": "create-hello-world-function", "revision": "dsa-421-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "059bfd02a79d50168eb7ba272c67eed058be7af140eadc6e6fcda9a41e71b3e8"}, "entrypoint": {"kind": "function", "name": "createHelloWorld", "signature": "createHelloWorld() -> (...args) => string"}},
  {"binding": {"slug": "counter", "revision": "dsa-422-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "3481238d332e4a98f13c523f44bfeadd4a0d581df97ecee9631ee19d638aa95e"}, "entrypoint": {"kind": "function", "name": "createCounter", "signature": "createCounter(initial) -> () => number"}},
  {"binding": {"slug": "counter-ii", "revision": "dsa-423-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "80dd11e07cdea7b7a6ccf47d5ece3b06e2eb3cef86389ba6a386747c8f9fcde1"}, "entrypoint": {"kind": "function", "name": "createCounter", "signature": "createCounter(initial) -> {increment,decrement,reset}"}},
  {"binding": {"slug": "apply-transform-over-each-element-in-array", "revision": "dsa-424-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "f67f9b63a6d541ea750b6171c5f0ac341f24ed9397588723b1038ea34706027a"}, "entrypoint": {"kind": "function", "name": "mapValues", "signature": "mapValues(array, callback) -> newArray"}},
  {"binding": {"slug": "filter-elements-from-array", "revision": "dsa-425-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "0c34ad856365d9eeb6036f40f0c66d3bb1a2ca7d0e73fbb50d79a0625ea8a0a4"}, "entrypoint": {"kind": "function", "name": "filterValues", "signature": "filterValues(array, callback) -> newArray"}},
  {"binding": {"slug": "array-reduce-transformation", "revision": "dsa-426-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "738f5df5f9c2af19566151fa9e871e5e8ad069a54af536a2f74790e497059ee7"}, "entrypoint": {"kind": "function", "name": "reduceValues", "signature": "reduceValues(array, callback, initial) -> value"}},
  {"binding": {"slug": "function-composition", "revision": "dsa-427-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "aec35aa3ddbaa264eff729a7f65c659927f93f279e4039c3d3b4f9cafa8b7007"}, "entrypoint": {"kind": "function", "name": "compose", "signature": "compose(functions) -> unaryFunction"}},
  {"binding": {"slug": "allow-one-function-call", "revision": "dsa-428-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "8d29c6a0c275577e4b4ba3039f6142fa153a949cba01d51c1ed65920fedd4173"}, "entrypoint": {"kind": "function", "name": "once", "signature": "once(fn) -> callable"}},
  {"binding": {"slug": "memoize", "revision": "dsa-429-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "3689114b94a0880c68972af79bcdea58228c3aecd46a7f97b67f5d04d9fd8d02"}, "entrypoint": {"kind": "function", "name": "memoize", "signature": "memoize(fn) -> callable"}},
  {"binding": {"slug": "curry", "revision": "dsa-430-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "58d4fac1c6a10d48dfd1f61b35d96edd9da775bdbb1068f349a7d0896abe7442"}, "entrypoint": {"kind": "function", "name": "curry", "signature": "curry(fn) -> callable"}},
  {"binding": {"slug": "sleep", "revision": "dsa-431-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "73bcef2c0e3ad8556e526a58c90f6455aa7bfbb82d4d6bfe2aa1d72feb49223e"}, "entrypoint": {"kind": "function", "name": "sleep", "signature": "sleep(ms) -> Promise<void>"}},
  {"binding": {"slug": "promise-time-limit", "revision": "dsa-432-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "5b9707075b1f9726a6704b9e164ec69fc38b4abbf4666b40725e1667af88e6e0"}, "entrypoint": {"kind": "function", "name": "timeLimit", "signature": "timeLimit(fn,ms) -> Promise-returning wrapper"}},
  {"binding": {"slug": "promise-pool", "revision": "dsa-433-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "e24aee9da6ac05e6592fa919876ff19305e00fd0d4b7749eb6c0e2e0588cc53c"}, "entrypoint": {"kind": "function", "name": "promisePool", "signature": "promisePool(tasks,limit) -> Promise<orderedResults>"}},
  {"binding": {"slug": "cache-with-time-limit", "revision": "dsa-434-v2", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "a69d2776dc712753f5e3284f12a762e93cc6a695e92905af2cede063a5087e31"}, "entrypoint": {"kind": "class", "name": "TimeLimitedCache", "signature": "new TimeLimitedCache(); set(key,value,duration); get(key); count()"}},
  {"binding": {"slug": "debounce", "revision": "dsa-435-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "d30e12ae1b906babae1288a8296788d4ef802b1be734ee23170747a8e185a257"}, "entrypoint": {"kind": "function", "name": "debounce", "signature": "debounce(fn,delay) -> callable"}},
  {"binding": {"slug": "throttle", "revision": "dsa-436-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "852f45d618d02c53739e2ccc968e031c4599d9738d48d288147977e27cba94c1"}, "entrypoint": {"kind": "function", "name": "throttle", "signature": "throttle(fn,delay) -> callable"}},
  {"binding": {"slug": "json-deep-equal", "revision": "dsa-437-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "6b479c786ca5d1d663aeedc10c0379329502634bac7b8c75aaa4a0c354deb4d2"}, "entrypoint": {"kind": "function", "name": "areDeeplyEqual", "signature": "areDeeplyEqual(left,right) -> boolean"}},
  {"binding": {"slug": "convert-object-to-json-string", "revision": "dsa-438-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "4ae0ce4df53fdf84be32f98cc2fba3043f723c24350cd12f90c0eb7a36fc34ae"}, "entrypoint": {"kind": "function", "name": "jsonStringify", "signature": "jsonStringify(value) -> string"}},
  {"binding": {"slug": "array-of-objects-to-matrix", "revision": "dsa-439-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "9fe0fad491c87854e78387ec89eb978c0b70f0ab4dc33968a18b562407f5f5e0"}, "entrypoint": {"kind": "function", "name": "objectsToMatrix", "signature": "objectsToMatrix(objects) -> matrix"}},
  {"binding": {"slug": "differences-between-two-objects", "revision": "dsa-440-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "245b3b0ab9f821eca11750125b0045b32a6a6b008be5969e92e8e54bb5e5d62f"}, "entrypoint": {"kind": "function", "name": "objectDiff", "signature": "objectDiff(left,right) -> diff"}},
  {"binding": {"slug": "chunk-array", "revision": "dsa-441-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "ac659dcba51ee00bb84e8cce1a0fb101ebd5af9b996bd0c301f51315ac54823f"}, "entrypoint": {"kind": "function", "name": "chunk", "signature": "chunk(array,size) -> newChunks"}},
  {"binding": {"slug": "flatten-deeply-nested-array", "revision": "dsa-442-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "9eb6f7738a97f6706925682e2563757a7e5426af76d715911f5375419f2dc1a8"}, "entrypoint": {"kind": "function", "name": "flatten", "signature": "flatten(array,depth) -> newArray"}},
  {"binding": {"slug": "array-prototype-last", "revision": "dsa-443-v2", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "8072c1d7e424479cc2b76bd769ed7263d05d740ba621489675abe33fbe81329e"}, "entrypoint": {"kind": "prototype", "name": "installLast", "signature": "installLast(); Array.prototype.last()"}},
  {"binding": {"slug": "group-by", "revision": "dsa-444-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "97cb4137010a3a4ca5c53558cb04fc133d8ec1d0a64c8e67a9198fb792a9d27d"}, "entrypoint": {"kind": "prototype", "name": "installGroupBy", "signature": "installGroupBy(); Array.prototype.groupBy(callback)"}},
  {"binding": {"slug": "check-if-object-instance-of-class", "revision": "dsa-445-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "897f3ab561b2a9cc641a0251057401c06d66ed3c0418cc1be3056601b234b09f"}, "entrypoint": {"kind": "function", "name": "checkIfInstanceOf", "signature": "checkIfInstanceOf(value,constructor) -> boolean"}},
  {"binding": {"slug": "call-function-with-custom-context", "revision": "dsa-446-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "966828734ba2ceb5ded7df54fcb214d0d066b71955e4bed21411ee88d8114865"}, "entrypoint": {"kind": "prototype", "name": "installCallWithContext", "signature": "installCallWithContext(); Function.prototype.callWithContext(context,...args)"}},
  {"binding": {"slug": "event-emitter", "revision": "dsa-447-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "fd7da391af81949c62e5e2a02c68dbfa7d7f69b405596932e42301f5671bc049"}, "entrypoint": {"kind": "class", "name": "EventEmitter", "signature": "new EventEmitter(); subscribe(name,callback)->{unsubscribe}; emit(name,args)->results"}},
  {"binding": {"slug": "array-wrapper", "revision": "dsa-448-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "a5910796864935d6e68caad40ad4360b40ec6aa705591887ba939d3f0a4a2406"}, "entrypoint": {"kind": "class", "name": "ArrayWrapper", "signature": "new ArrayWrapper(values); numeric/string coercion"}},
  {"binding": {"slug": "generate-fibonacci-sequence", "revision": "dsa-449-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "0df009afcf926028a61a948528ce85169a51a496ae86fb4ce0112a2020c55fb9"}, "entrypoint": {"kind": "generator", "name": "fibonacci", "signature": "fibonacci() -> native generator"}},
  {"binding": {"slug": "nested-array-generator", "revision": "dsa-450-v1", "interface": "js-semantics-v1", "hashFormat": "dsa-public-artifact-v1", "publicArtifactHash": "953ea4dc237e7316d80fbf4cbf53a19f3a1a0736518c81e9d75ce74434a5c7f6"}, "entrypoint": {"kind": "generator", "name": "inorderTraversal", "signature": "inorderTraversal(nested) -> native generator"}},
 ] as const;
const U: Encoded = { kind: "undefined" };
const S = (value: null | boolean | number | string): Encoded => ({ kind: "scalar", value });
const R = (handle: string): Encoded => ({ kind: "ref", handle });
const A = (...items: Encoded[]): Encoded => ({ kind: "array", items });
const O = (...entries: [string, Encoded][]): Encoded => ({ kind: "object", entries });
const V = (save: string, value: Value, protect = false, frozen = false): Action => ({ op: "value", label: `v-${save}`, phase: "setup", save, value, protect, frozen });
const C = (save: string, id: CallbackId, arity: CallbackSpec["arity"], observeReceiver = true, value?: Value, delay?: number, linkFunctionPrototype = false): Action => ({ op: "callback", label: `cb-${save}`, phase: "setup", save, spec: { id, arity, observeReceiver, ...(value === undefined ? {} : { value }), ...(delay === undefined ? {} : { delay }) }, linkFunctionPrototype });
const F = (label: string, target: string, args: Value[], capture: Capture = "value", save?: string, phase: "setup" | "call" = "call", receiver: Value = U): Action => ({ op: "call", label, phase, target, args, receiver, capture, ...(save === undefined ? {} : { save }) });
const M = (label: string, target: string, method: Extract<Action, {op:"method"}>["method"], args: Value[] = [], capture: Capture = "value", save?: string, phase: "setup" | "call" = "call"): Action => ({ op: "method", label, phase, target, method, args, capture, ...(save === undefined ? {} : { save }) });
const N = (save: string, args: Value[] = []): Action => ({ op: "construct", label: `new-${save}`, phase: "setup", save, args });
const Q = (label: string, check: Extract<Action, {op:"check"}>["check"], target: string, against?: string): Action => ({ op: "check", label, phase: "observe", check, target, ...(against === undefined ? {} : { against }) });
const T = (time: number): Action => ({ op: "advance", label: `time-${time}`, phase: "observe", time });
const P = (label = "checkpoint"): Action => ({ op: "checkpoint", label, phase: "observe" });
const I = (label: string, target: string): Action => ({ op: "next", label, phase: "call", target });
const D = (label: string, target: string, index: number, value: Value): Action => ({ op: "mutate", label, phase: "call", target, index, value });
const Z = (): Action => ({ op: "prototype-check", label: "prototype", phase: "observe" });
const W = (...values: Encoded[]): PublicWitness => ({ kind: "values", labels: values.map((_, i) => `r${i}`), values });
const WI = (handle: string): PublicWitness => ({ kind: "identity", handle });
const WT = (channel: "callback" | "promise", ...times: number[]): PublicWitness => ({ kind: "schedule", channel, times });
const out: PublicInvocation[] = [];
function add(index: number, ordinal: 0 | 1 | 2, actions: Action[], witness: PublicWitness): void {
  const row = bindings[index]; if (!row) throw Error("MISSING_PUBLIC_NATIVE_BINDING");
  const timed = index >= 10 && index <= 15;
  out.push(parsePublicInvocation({ format: PUBLIC_INVOCATION_FORMAT, ...row, ordinal,
    caseId: `${row.binding.revision}/public/${ordinal}`, scriptRevision: PUBLIC_SCRIPT_REVISION,
    callbackRevision: PUBLIC_CALLBACK_REVISION, observerRevision: PUBLIC_OBSERVER_REVISION,
    ...(timed ? { clockRevision: PUBLIC_CLOCK_REVISION } : {}), actions, witness }));
}
//421 hello: literal public arguments, no count-based substitute.
add(0,0,[F("make","export",[],"callable","g","setup"),F("r0","g",[])],W(S("Hello World")));
add(0,1,[F("make","export",[],"callable","g","setup"),F("r0","g",[S(4),S(null)])],W(S("Hello World")));
add(0,2,[V("box",O(["a",S(1)])),F("make","export",[],"callable","g","setup"),F("r0","g",[R("box")]),F("r1","g",[S(false)])],W(S("Hello World"),S("Hello World")));
add(1,0,[F("make","export",[S(-3)],"callable","a","setup"),F("r0","a",[]),F("r1","a",[]),F("r2","a",[])],W(S(-3),S(-2),S(-1)));
add(1,1,[F("make-a","export",[S(8)],"callable","a","setup"),F("make-b","export",[S(8)],"callable","b","setup"),F("r0","a",[]),F("r1","a",[]),F("r2","b",[])],W(S(8),S(9),S(8)));
add(1,2,[F("make","export",[S(0)],"callable","a","setup"),F("r0","a",[])],W(S(0)));
add(2,0,[F("make","export",[S(5)],"object","c","setup"),M("r0","c","increment"),M("r1","c","reset"),M("r2","c","decrement")],W(S(6),S(5),S(4)));
add(2,1,[F("make","export",[S(-2)],"object","c","setup"),M("r0","c","decrement"),M("r1","c","increment")],W(S(-3),S(-2)));
add(2,2,[F("make","export",[S(7)],"object","c","setup"),M("r0","c","reset"),M("r1","c","reset")],W(S(7),S(7)));
add(3,0,[V("a",A(S(3),S(5)),true),C("fn","subtract-index",2),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(S(3),S(4))));
add(3,1,[V("a",A(),true),C("fn","fail-if-called",0),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A()));
add(3,2,[V("box",O(["x",S(1)])),V("a",A(S(7)),true),C("fn","return-handle",0,true,R("box")),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(R("box"))));
add(4,0,[V("a",A(S(4),S(7),S(9)),true),C("fn","index-parity",2),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(S(7))));
add(4,1,[V("a",A(S(1),S(2)),true),C("fn","fresh-empty-array",0),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(S(1),S(2))));
add(4,2,[V("a",A(S(1),S(2)),true),C("fn","return-undefined",0),F("r0","export",[R("a"),R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A()));
add(5,0,[V("a",A(S(2),S(4)),true),C("fn","sum-value-index",3),F("r0","export",[R("a"),R("fn"),S(10)]),Q("unchanged","unchanged","a")],W(S(17)));
add(5,1,[V("a",A(),true),V("seed",O(["n",S(1)])),C("fn","fail-if-called",0),F("r0","export",[R("a"),R("fn"),R("seed")]),Q("unchanged","unchanged","a")],WI("seed"));
add(5,2,[V("a",A(S(3),S(5)),true),C("fn","product",2),F("r0","export",[R("a"),R("fn"),S(1)]),Q("unchanged","unchanged","a")],W(S(15)));
add(6,0,[C("add","add3",1,false),C("double","double",1,false),F("make","export",[A(R("add"),R("double"))],"callable","f","setup"),F("r0","f",[S(4)])],W(S(11)));
add(6,1,[V("box",O()),F("make","export",[A()],"callable","f","setup"),F("r0","f",[R("box")])],WI("box"));
add(6,2,[C("fn","negate",1,false),F("make","export",[A(R("fn"))],"callable","f","setup"),F("r0","f",[S(-6)])],W(S(6)));
add(7,0,[C("fn","sum2",2),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[S(2),S(6)]),F("r1","f",[S(8),S(9)])],W(S(8),U));
add(7,1,[V("e",O()),C("fn","throw-known",0,true,R("e")),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[]),F("r1","f",[])],W(R("e"),U));
add(7,2,[C("fn","return-undefined",0),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[]),F("r1","f",[])],W(U,U));
add(8,0,[C("fn","typeof-argument",1),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[S(1)]),F("r1","f",[S("1")]),F("r2","f",[S(1)])],W(S("number"),S("string"),S("number")));
add(8,1,[C("fn","fresh-n-object",1),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[S(3)],"value","a"),F("r1","f",[S(3)],"value","b")],W(O(["n",S(3)]),R("a")));
add(8,2,[V("e",O()),C("fn","throw-known",0,true,R("e")),F("make","export",[R("fn")],"callable","f","setup"),F("r0","f",[S(null)]),F("r1","f",[S(null)])],W(R("e"),R("e")));
add(9,0,[C("fn","sum2",2),F("make","export",[R("fn")],"callable","c","setup"),F("prefix","c",[S(2)],"callable","p","setup"),F("r0","p",[S(4)]),F("r1","p",[S(7)])],W(S(6),S(9)));
add(9,1,[C("fn","arguments-length",0),F("make","export",[R("fn")],"callable","c","setup"),F("r0","c",[])],W(S(0)));
add(9,2,[C("fn","sum2",2),F("make","export",[R("fn")],"callable","c","setup"),F("empty-a","c",[],"callable","p1"),F("prefix","p1",[S(3)],"callable","p2"),F("empty-b","p2",[],"callable","p3"),F("r0","p3",[S(5)])],W(S(8)));
//431..436: exact finite native clock scripts, never property-driver drain7000.
add(10,0,[F("p","export",[S(4)],"promise","p","setup"),T(3),Q("pending-at3","pending","p"),T(4)],WT("promise",4));
add(10,1,[F("p","export",[S(0)],"promise","p","setup"),Q("initial-pending","pending","p"),P(),Q("microtask-pending","pending","p"),T(0)],WT("promise",0));
add(10,2,[F("p","export",[S(8)],"promise","p","setup"),T(12)],WT("promise",8));
add(11,0,[C("fn","delayed-resolve",0,true,S(7),4),F("make","export",[R("fn"),S(5)],"callable","f","setup"),F("p","f",[],"promise","p"),T(4)],WT("promise",4));
add(11,1,[C("fn","delayed-resolve",0,true,S(7),5),F("make","export",[R("fn"),S(5)],"callable","f","setup"),F("p","f",[],"promise","p"),T(5)],WT("promise",5));
add(11,2,[C("fn","already-resolved",0,true,S(9)),F("make","export",[R("fn"),S(0)],"callable","f","setup"),F("p","f",[],"promise","p"),P(),T(0)],WT("promise",0));
add(12,0,[C("t0","delayed-resolve",0,true,S(10),9),C("t1","delayed-resolve",0,true,S(11),3),C("t2","delayed-resolve",0,true,S(12),6),F("p","export",[A(R("t0"),R("t1"),R("t2")),S(2)],"promise","p"),T(3),T(9)],WT("callback",0,0,3));
add(12,1,[V("e",O()),C("t0","delayed-resolve",0,true,S(10),5),C("t1","delayed-reject",0,true,R("e"),2),C("t2","delayed-resolve",0,true,S(12),1),F("p","export",[A(R("t0"),R("t1"),R("t2")),S(2)],"promise","p"),T(2),T(5)],WT("promise",2));
add(12,2,[F("p","export",[A(),S(1)],"promise","p"),P()],WT("promise",0));
add(13,0,[N("c"),M("r0","c","set",[S(2),S(8),S(4)]),T(3),M("r1","c","get",[S(2)]),T(4),M("r2","c","get",[S(2)])],W(S(false),S(8),S(-1)));
add(13,1,[N("c"),M("r0","c","set",[S(1),S(7),S(0)]),M("r1","c","count")],W(S(false),S(0)));
add(13,2,[N("c"),M("initial-set","c","set",[S(1),S(-1),S(8)],"value",undefined,"setup"),T(2),M("r0","c","set",[S(1),S(9),S(5)])],W(S(true)));
add(14,0,[C("fn","record-only",0),F("make","export",[R("fn"),S(5)],"callable","f","setup"),F("r0","f",[S(1)]),T(2),F("r1","f",[S(2)]),T(7)],WT("callback",7));
add(14,1,[C("fn","record-only",0),F("make","export",[R("fn"),S(3)],"callable","f","setup"),F("r0","f",[]),T(3),F("r1","f",[]),T(6)],WT("callback",3,6));
add(14,2,[C("fn","record-only",0),F("make","export",[R("fn"),S(0)],"callable","f","setup"),F("r0","f",[]),Q("initial-zero","callbacks-zero","fn"),P(),Q("microtask-zero","callbacks-zero","fn"),T(0)],WT("callback",0));
add(15,0,[C("fn","record-only",0),F("make","export",[R("fn"),S(5)],"callable","f","setup"),F("r0","f",[S(1)]),T(1),F("r1","f",[S(2)]),T(2),F("r2","f",[S(3)]),T(10)],WT("callback",0,5));
add(15,1,[C("fn","record-only",0),F("make","export",[R("fn"),S(4)],"callable","f","setup"),F("r0","f",[]),T(2),F("r1","f",[]),T(4),F("r2","f",[]),T(8)],WT("callback",0,4,8));
add(15,2,[C("fn","record-only",0),F("make","export",[R("fn"),S(3)],"callable","f","setup"),F("r0","f",[]),T(7),F("r1","f",[])],WT("callback",0,7));
//437..440: preserve ordered construction and exact standard-string output.
for (const [o,left,right,result] of [
  [0,O(["x",S(1)],["y",A(S(2))]),O(["y",A(S(2))],["x",S(1)]),true],
  [1,A(S(1),S(3)),A(S(3),S(1)),false], [2,S(null),O(),false],
] as const) add(16,o,[V("left",left,true),V("right",right,true),F("r0","export",[R("left"),R("right")]),Q("left-unchanged","unchanged","left"),Q("right-unchanged","unchanged","right")],W(S(result)));
for (const [o,input,result] of [[0,O(["z",S(2)],["a",S(1)]),'{"z":2,"a":1}'],[1,A(S(false),S(null),S(3)),"[false,null,3]"],[2,S("\n"),'"\\n"']] as const)
  add(17,o,[V("input",input,true),F("r0","export",[R("input")]),Q("unchanged","unchanged","input")],W(S(result)));
for (const [o,input,result] of [
  [0,A(O(["a",S(1)],["Z",O(["x",S(4)])],["_",S(2)]),O(["a",S(3)])),A(A(S("Z.x"),S("_"),S("a")),A(S(4),S(2),S(1)),A(S(""),S(""),S(3)))],
  [1,A(O(),O()),A(A(),A(),A())], [2,A(O(["a",S("")]),O(["b",S(2)])),A(A(S("a"),S("b")),A(S(""),S("")),A(S(""),S(2)))],
] as const) add(18,o,[V("input",input,true),F("r0","export",[R("input")]),Q("unchanged","unchanged","input")],W(result));
for (const [o,left,right,result] of [
 [0,O(["a",S(2)],["b",S(3)]),O(["a",S(7)],["c",S(4)]),O(["a",A(S(2),S(7))])],
 [1,A(S(1),S(2),S(9)),A(S(1),S(4)),O(["1",A(S(2),S(4))])], [2,S(null),A(),A(S(null),A())],
] as const) add(19,o,[V("left",left,true),V("right",right,true),F("r0","export",[R("left"),R("right")]),Q("left-unchanged","unchanged","left"),Q("right-unchanged","unchanged","right")],W(result));
add(20,0,[V("a",A(S(2),S(4),S(6),S(8),S(10)),true),F("r0","export",[R("a"),S(2)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-chunks","result","a")],W(A(A(S(2),S(4)),A(S(6),S(8)),A(S(10)))));
add(20,1,[V("a",A(),true),F("r0","export",[R("a"),S(3)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-chunks","result","a")],W(A()));
add(20,2,[V("box",O(["x",S(1)])),V("a",A(R("box")),true),F("r0","export",[R("a"),S(8)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-chunks","result","a")],W(A(A(R("box")))));
add(21,0,[V("inner",A(S(3))),V("a",A(S(1),A(S(2),R("inner")),S(4)),true),F("r0","export",[R("a"),S(1)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(S(1),S(2),R("inner"),S(4))));
add(21,1,[V("i0",A()),V("i1",A(S(1))),V("a",A(R("i0"),R("i1")),true),F("r0","export",[R("a"),S(0)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(R("i0"),R("i1"))));
add(21,2,[V("box",O(["x",S(1)])),V("a",A(R("box"),A(S(2))),true),F("r0","export",[R("a"),S(8)],"value","result"),Q("unchanged","unchanged","a"),Q("fresh","fresh-array","result","a")],W(A(R("box"),S(2))));
for (const [o,input,result] of [[0,A(S(5),S(0)),S(0)],[1,A(),S(-1)],[2,A(U),U]] as const)
 add(22,o,[F("install","export",[],"discard",undefined,"setup"),V("a",input),M("r0","a","last"),Z()],W(result));
add(23,0,[F("install","export",[],"discard",undefined,"setup"),V("a",A(S(2),S(3),S(4)),true),C("fn","string-parity",1),M("r0","a","groupBy",[R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("null-proto","null-prototype","result"),Z()],W(O(["0",A(S(2),S(4))],["1",A(S(3))])));
add(23,1,[F("install","export",[],"discard",undefined,"setup"),V("box",O(["x",S(1)])),V("a",A(R("box")),true),C("fn","constant-proto-key",0),M("r0","a","groupBy",[R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("null-proto","null-prototype","result"),Z()],W(O(["__proto__",A(R("box"))])));
add(23,2,[F("install","export",[],"discard",undefined,"setup"),V("a",A(),true),C("fn","fail-if-called",0),M("r0","a","groupBy",[R("fn")],"value","result"),Q("unchanged","unchanged","a"),Q("null-proto","null-prototype","result"),Z()],W(O()));
//445 home-number is the owned reference's actual home realm; never cross-realm instanceof.
add(24,0,[V("ctor",{kind:"fixture",id:"home-number"}),F("r0","export",[S(3),R("ctor")])],W(S(true)));
add(24,1,[V("instance",{kind:"fixture",id:"subclass-value"}),V("ctor",{kind:"fixture",id:"subclass-base"}),F("r0","export",[R("instance"),R("ctor")])],W(S(true)));
add(24,2,[V("instance",{kind:"fixture",id:"same-value"}),V("ctor",{kind:"fixture",id:"same-other"}),F("r0","export",[R("instance"),R("ctor")])],W(S(false)));
add(25,0,[F("install","export",[],"discard",undefined,"setup"),V("box",O(["x",S(1)]),true,true),C("fn","strict-return-this",0,true,undefined,undefined,true),M("r0","fn","callWithContext",[R("box")]),Q("unchanged","unchanged","box"),Z()],WI("box"));
add(25,1,[F("install","export",[],"discard",undefined,"setup"),C("fn","strict-return-this",0,true,undefined,undefined,true),M("r0","fn","callWithContext",[S(null)]),Z()],W(S(null)));
add(25,2,[F("install","export",[],"discard",undefined,"setup"),V("e",O()),C("fn","throw-known",0,true,R("e"),undefined,true),M("r0","fn","callWithContext",[S(7),S(1),S(2)]),Z()],W(R("e")));
for (const [o,mode] of [[0,"duplicates"],[1,"snapshot"],[2,"throws"]] as const) {
 const actions: Action[] = [N("em"),V("e",O()),{op:"emitter-setup",label:"listeners",phase:"setup",target:"em",mode}];
 if (o === 0) actions.push(M("remove","subscription-a","unsubscribe",[],"discard"),M("r0","em","emit",[S("evt"),A()]));
 else if (o === 1) actions.push(M("r0","em","emit",[S("evt"),A()]),M("r1","em","emit",[S("evt"),A()]));
 else actions.push(M("r0","em","emit",[S("evt"),A()]));
 add(26,o,actions,o===0?W(A(S("shared"))):o===1?{kind:"callback-order",names:["listener-a","listener-b","listener-a","listener-c"]}:W(R("e")));
}
add(27,0,[N("a",[A(S(2),S(-1),S(4))]),{op:"coerce",label:"r0",phase:"call",target:"a",mode:"number"},{op:"coerce",label:"r1",phase:"call",target:"a",mode:"string"}],W(S(5),S("[2,-1,4]")));
add(27,1,[N("a",[A()]),{op:"coerce",label:"r0",phase:"call",target:"a",mode:"number"},{op:"coerce",label:"r1",phase:"call",target:"a",mode:"string"}],W(S(0),S("[]")));
add(27,2,[V("source",A(S(3))),N("a",[R("source")]),D("mutation","source",0,S(9)),{op:"coerce",label:"r0",phase:"call",target:"a",mode:"number"}],W(S(3)));
add(28,0,[F("make","export",[],"iterator","g","setup"),...Array.from({length:7},(_,i)=>I(`r${i}`,"g"))],W(...[0,1,1,2,3,5,8].map(S)));
add(28,1,[F("make-a","export",[],"iterator","a","setup"),F("make-b","export",[],"iterator","b","setup"),I("r0","a"),I("r1","a"),I("r2","b")],W(S(0),S(1),S(0)));
add(28,2,[F("make","export",[],"iterator","g","setup"),{op:"return",label:"r0",phase:"call",target:"g",value:S("stop")},I("r1","g")],W(S("stop"),U));
add(29,0,[F("make","export",[A(S(1),A(S(2),A(S(3))),S(4))],"iterator","g","setup"),...Array.from({length:5},(_,i)=>I(`r${i}`,"g"))],W(S(1),S(2),S(3),S(4),U));
add(29,1,[V("nested",A(S(2),S(3))),V("a",A(S(1),R("nested"))),F("make","export",[R("a")],"iterator","g","setup"),I("r0","g"),D("mutation","nested",0,S(9)),I("r1","g")],W(S(1),S(9)));
add(29,2,[F("make","export",[A()],"iterator","g","setup"),I("r0","g")],W(U));
if (out.length !== 90 || new Set(out.map(x=>x.caseId)).size !== 90) throw Error("INCOMPLETE_PUBLIC_NATIVE_REGISTRATION");
export const publicInvocations: readonly PublicInvocation[] = freezePublicData(out);
/** Trusted lookup only: callers cannot upload a replacement program or expectations. */
export function resolvePublicInvocation(binding: PublicInvocation["binding"], ordinal: number): PublicInvocation {
  if (!binding || typeof binding !== "object" || Array.isArray(binding) || !Number.isInteger(ordinal)) throw Error("UNREGISTERED_PUBLIC_NATIVE_INVOCATION");
  const row = publicInvocations.find(x => x.ordinal === ordinal && x.binding.slug === binding.slug && x.binding.revision === binding.revision);
  if (!row || Object.keys(binding).sort().join(",") !== "hashFormat,interface,publicArtifactHash,revision,slug" || Object.keys(row.binding).some(k => Reflect.get(row.binding,k) !== Reflect.get(binding,k))) throw Error("UNREGISTERED_PUBLIC_NATIVE_INVOCATION");
  return row;
}
