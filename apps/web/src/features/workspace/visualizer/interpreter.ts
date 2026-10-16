import { safeKey, type Ast } from "./javascript";
import { javascriptAnalysis } from "./language";
import { apply } from "./replay";
import {
  LIMITS,
  TraceFault,
  display,
  emptyState,
  failedTrace,
  unknownEstimate,
  type Delta,
  type Request,
  type Trace,
  type TraceEvent,
  type Value,
} from "./trace";
type Ref = { ref: number };
type Fn = { fn: Ast; env: Env; name: string };
type Builtin = { builtin: string; receiver?: Ref };
type RuntimeValue =
  undefined | null | boolean | number | string | Ref | Fn | Builtin;
type Slot = { value: RuntimeValue; constant: boolean; initialized: boolean };
type Env = {
  id: number;
  frame: number;
  slots: Map<string, Slot>;
  parent?: Env;
};
type Cell = {
  kind: "array" | "object";
  entries: Map<string, RuntimeValue>;
  length: number;
};
type Control =
  | { type: "return"; value: RuntimeValue }
  | { type: "break" | "continue" }
  | undefined;
const isRef = (v: RuntimeValue): v is Ref =>
  v !== null && typeof v === "object" && "ref" in v;
const isFn = (v: RuntimeValue): v is Fn =>
  v !== null && typeof v === "object" && "fn" in v;
function encode(v: RuntimeValue): Value {
  if (v === undefined) return { special: "undefined" };
  if (typeof v === "number" && (!Number.isFinite(v) || Object.is(v, -0)))
    return { special: Object.is(v, -0) ? "-0" : String(v) };
  if (isFn(v)) return { special: `[function ${v.name}]` };
  if (v && typeof v === "object" && "builtin" in v)
    return { special: `[${v.builtin}]` };
  return v;
}
/** Candidate code is interpreted, never evaluated by the JavaScript host. */
export function interpret(request: Request, onRunning?: () => void): Trace {
  const trace = failedTrace(request, "ready", "");
  if (request.language !== "javascript")
    return failedTrace(
      request,
      "unsupported",
      "Tracing currently supports the JavaScript subset only.",
    );
  const heap = new Map<number, Cell>(),
    state = emptyState();
  let frame = 0,
    serial = 0,
    scope = 0,
    slots = 0,
    bytes = 0,
    pendingBytes = 0,
    pending: Delta[] = [],
    current: Ast | undefined;
  const started = Date.now();
  const fault = (outcome: Trace["outcome"], message: string): never => {
    throw new TraceFault(outcome, message, current?.loc.start);
  };
  const limit = (message: string): never =>
    fault("execution limit reached", message);
  function tick(n: Ast) {
    current = n;
    if (
      ++trace.metrics.instructions > LIMITS.instructions ||
      Date.now() - started > LIMITS.deadline
    )
      limit("Execution limit reached. The recorded trace is partial.");
  }
  function allocate(count: number) {
    if (slots + count > LIMITS.slots)
      limit("Collection and variable allocation limit reached.");
    slots += count;
    trace.metrics.peakSlots = Math.max(trace.metrics.peakSlots, slots);
  }
  function queue(...changes: Delta[]) {
    for (const change of changes) {
      const cost = JSON.stringify(change).length * 3; // conservative UTF-8 upper bound
      if (bytes + pendingBytes + cost > LIMITS.bytes)
        limit("Trace size limit reached. The recorded trace is partial.");
      pendingBytes += cost;
      pending.push(change);
    }
  }
  function emit(
    kind: TraceEvent["kind"],
    n: Ast,
    detail: string,
    extra: Partial<Pick<TraceEvent, "object" | "key" | "accesses">> = {},
  ) {
    const event: TraceEvent = {
      runId: request.runId,
      seq: trace.events.length,
      location: { line: n.loc.start.line, column: n.loc.start.column },
      kind,
      frame,
      detail: detail.slice(0, 500),
      deltas: pending,
      ...extra,
    };
    const cost = JSON.stringify(event).length * 3;
    if (trace.events.length >= LIMITS.events || bytes + cost > LIMITS.bytes)
      limit("Trace size limit reached. The recorded trace is partial.");
    bytes += cost;
    pending = [];
    pendingBytes = 0;
    apply(state, event.deltas);
    trace.events.push(event);
    if (event.seq % 100 === 0) {
      const checkpointBytes = JSON.stringify(state).length * 3;
      if (bytes + checkpointBytes > LIMITS.bytes)
        limit("Checkpoint size limit reached. The recorded trace is partial.");
      bytes += checkpointBytes;
      trace.checkpoints.push({ at: event.seq, state: structuredClone(state) });
    }
  }
  function env(parent?: Env, frameId = frame): Env {
    return { id: ++scope, frame: frameId, slots: new Map(), parent };
  }
  const label = (e: Env, name: string) => `${name} · ${e.id}`;
  function bind(
    e: Env,
    name: string,
    value: RuntimeValue,
    constant = false,
    initialized = true,
  ) {
    if (e.slots.has(name))
      fault("unsupported", "Duplicate declarations are unsupported.");
    allocate(1);
    e.slots.set(name, { value, constant, initialized });
    if (initialized)
      queue({
        op: "local",
        frame: e.frame,
        name: label(e, name),
        value: encode(value),
      });
  }
  function lookup(e: Env, name: string): { env: Env; slot: Slot } {
    const slot = e.slots.get(name);
    if (slot) {
      if (!slot.initialized)
        fault("runtime error", `Cannot access ${name} before initialization.`);
      return { env: e, slot };
    }
    if (e.parent) return lookup(e.parent, name);
    return fault("runtime error", `${name} is not defined.`);
  }
  function cleanup(e: Env) {
    for (const name of e.slots.keys())
      queue({ op: "delete", frame: e.frame, name: label(e, name) });
  }
  function create(
    kind: Cell["kind"],
    entries: [string, RuntimeValue][],
    length = 0,
  ): Ref {
    if (kind === "array" && length > LIMITS.slots)
      limit("Array length exceeds the visualization limit.");
    // Bound aggregate serialization before building a large heap delta (e.g. repeated long strings).
    let projected = 100;
    for (const [k, v] of entries) {
      projected +=
        60 + k.length * 3 + (typeof v === "string" ? v.length * 6 : 100);
      if (bytes + pendingBytes + projected > LIMITS.bytes)
        limit("Collection snapshot exceeds the trace limit.");
    }
    allocate(entries.length + 1);
    const id = ++serial;
    heap.set(id, { kind, entries: new Map(entries), length });
    trace.metrics.peakCollectionSize = Math.max(
      trace.metrics.peakCollectionSize,
      kind === "array" ? length : heap.get(id)!.entries.size,
    );
    queue({
      op: "heap",
      id,
      value: {
        kind,
        entries: Object.fromEntries(entries.map(([k, v]) => [k, encode(v)])),
        ...(kind === "array" ? { length } : {}),
      },
    });
    return { ref: id };
  }
  let inputNodes = 0;
  function input(v: unknown, depth = 0): RuntimeValue {
    if (++inputNodes > LIMITS.slots || depth > LIMITS.depth)
      limit("Input exceeds visualization limits.");
    if (
      v === null ||
      typeof v === "boolean" ||
      (typeof v === "number" && Number.isFinite(v))
    )
      return v;
    if (typeof v === "string") {
      trace.estimate = unknownEstimate(
        "Variable-length string input is outside the fixed-size scalar complexity rules.",
      );
      if (v.length > LIMITS.string) limit("Input string limit reached.");
      return v;
    }
    if (Array.isArray(v))
      return create(
        "array",
        v.map((x, i) => [String(i), input(x, depth + 1)]),
        v.length,
      );
    if (
      v &&
      typeof v === "object" &&
      Object.getPrototypeOf(v) === Object.prototype
    )
      return create(
        "object",
        Object.entries(v).map(([k, x]) => [safeKey(k), input(x, depth + 1)]),
      );
    return fault("unsupported", "Input must contain JSON values only.");
  }
  function primitive(
    v: RuntimeValue,
  ): null | boolean | number | string | undefined {
    if (typeof v === "object" && v !== null)
      return fault("unsupported", "Implicit object conversion is unsupported.");
    return v;
  }
  function number(v: RuntimeValue): number {
    return Number(primitive(v));
  }
  function key(v: RuntimeValue): string {
    return safeKey(String(primitive(v)));
  }
  function string(v: RuntimeValue): string {
    const s = String(primitive(v));
    if (s.length > LIMITS.string) limit("String size limit reached.");
    return s;
  }
  function read(object: RuntimeValue, name: string, n: Ast): RuntimeValue {
    safeKey(name);
    if (isRef(object)) {
      const h = heap.get(object.ref)!;
      let value: RuntimeValue;
      if (h.kind === "array" && name === "length") value = h.length;
      else if (h.kind === "array" && ["push", "pop"].includes(name))
        value = { builtin: name, receiver: object };
      else {
        if (h.kind === "array" && !/^(0|[1-9]\d*)$/.test(name))
          fault(
            "unsupported",
            "This array member is unsupported; use indices, length, push or pop.",
          );
        if (
          [
            "toString",
            "valueOf",
            "hasOwnProperty",
            "toLocaleString",
            "isPrototypeOf",
            "propertyIsEnumerable",
            "__defineGetter__",
            "__defineSetter__",
            "__lookupGetter__",
            "__lookupSetter__",
          ].includes(name)
        )
          fault("unsupported", "Prototype methods are unsupported.");
        value = h.entries.get(name);
      }
      emit(
        "read",
        n,
        `Read ${display(encode(object))}[${name}] = ${display(encode(value))}.`,
        { object: object.ref, key: name },
      );
      return value;
    }
    if (object && typeof object === "object" && "builtin" in object) {
      if (
        object.builtin === "Math" &&
        ["floor", "ceil", "abs", "min", "max"].includes(name)
      )
        return { builtin: `Math.${name}` };
      if (object.builtin === "console" && name === "log")
        return { builtin: "console.log" };
      fault("unsupported", "This built-in member is unsupported.");
    }
    if (typeof object === "string") {
      if (name === "length") return object.length;
      if (/^(0|[1-9]\d*)$/.test(name)) return object[Number(name)];
      fault("unsupported", "String methods are unsupported.");
    }
    return fault(
      object === null || object === undefined ? "runtime error" : "unsupported",
      "Cannot read this property in the supported subset.",
    );
  }
  function write(
    object: RuntimeValue,
    name: string,
    value: RuntimeValue,
    n: Ast,
  ) {
    safeKey(name);
    if (!isRef(object))
      return fault("runtime error", "Assignment requires an array or record.");
    const h = heap.get(object.ref)!;
    if (
      h.kind === "array" &&
      (!/^(0|[1-9]\d*)$/.test(name) || Number(name) >= LIMITS.slots)
    )
      fault(
        "unsupported",
        "Array writes require an index within the visualization limit.",
      );
    if (!h.entries.has(name)) allocate(1);
    h.entries.set(name, value);
    trace.metrics.peakCollectionSize = Math.max(
      trace.metrics.peakCollectionSize,
      h.kind === "array"
        ? Math.max(h.length, Number(name) + 1)
        : h.entries.size,
    );
    if (h.kind === "array") h.length = Math.max(h.length, Number(name) + 1);
    queue({
      op: "write",
      id: object.ref,
      key: name,
      value: encode(value),
      ...(h.kind === "array" ? { length: h.length } : {}),
    });
    trace.metrics.writes++;
    emit(
      "write",
      n,
      `Write ${display(encode(value))} to #${object.ref}[${name}].`,
      { object: object.ref, key: name },
    );
  }
  function reference(n: Ast, e: Env) {
    if (n.type === "Identifier") {
      const found = lookup(e, n.name);
      return {
        get: () => found.slot.value,
        set: (value: RuntimeValue) => {
          if (found.slot.constant)
            fault("runtime error", `Cannot assign to const ${n.name}.`);
          const old = found.slot.value;
          found.slot.value = value;
          queue({
            op: "local",
            frame: found.env.frame,
            name: label(found.env, n.name),
            value: encode(value),
          });
          trace.metrics.writes++;
          emit(
            "assign",
            n,
            `Update ${n.name} from ${display(encode(old))} to ${display(encode(value))}.`,
          );
        },
      };
    }
    const object = expression(n.object, e),
      name = n.computed
        ? key(expression(n.property, e))
        : safeKey(n.property.name);
    return {
      get: () => read(object, name, n),
      set: (v: RuntimeValue) => write(object, name, v, n),
    };
  }
  function binary(op: string, a: RuntimeValue, b: RuntimeValue): RuntimeValue {
    if (op === "===" || op === "!==") {
      const same = isRef(a) && isRef(b) ? a.ref === b.ref : a === b;
      return op === "===" ? same : !same;
    }
    const x = primitive(a),
      y = primitive(b);
    switch (op) {
      case "+":
        if (typeof x === "string" || typeof y === "string") {
          const sx = String(x),
            sy = String(y);
          if (sx.length + sy.length > LIMITS.string)
            limit("String size limit reached.");
          return sx + sy;
        }
        return Number(x) + Number(y);
      case "-":
        return Number(x) - Number(y);
      case "*":
        return Number(x) * Number(y);
      case "/":
        return Number(x) / Number(y);
      case "%":
        return Number(x) % Number(y);
      case "**":
        return Number(x) ** Number(y);
      case "<":
        return typeof x === "string" && typeof y === "string"
          ? x < y
          : Number(x) < Number(y);
      case "<=":
        return typeof x === "string" && typeof y === "string"
          ? x <= y
          : Number(x) <= Number(y);
      case ">":
        return typeof x === "string" && typeof y === "string"
          ? x > y
          : Number(x) > Number(y);
      case ">=":
        return typeof x === "string" && typeof y === "string"
          ? x >= y
          : Number(x) >= Number(y);
      default:
        return fault("unsupported", `Unsupported operator ${op}.`);
    }
  }
  function invoke(
    callee: RuntimeValue,
    args: RuntimeValue[],
    n: Ast,
  ): RuntimeValue {
    if (callee && typeof callee === "object" && "builtin" in callee) {
      const b = callee.builtin;
      if (b.startsWith("Math.")) {
        const nums = args.map(number);
        if (b === "Math.floor") return Math.floor(nums[0] ?? NaN);
        if (b === "Math.ceil") return Math.ceil(nums[0] ?? NaN);
        if (b === "Math.abs") return Math.abs(nums[0] ?? NaN);
        if (b === "Math.min") return Math.min(...nums);
        return Math.max(...nums);
      }
      if (b === "Error" && n.type !== "NewExpression")
        fault("unsupported", "Use throw new Error(message).");
      if (b === "Error")
        return create("object", [
          ["name", "Error"],
          ["message", args[0] === undefined ? "" : string(args[0])],
        ]);
      if (b === "console.log") {
        const line = args.map((v) => display(encode(v))).join(" ");
        if (state.output.length >= 100 || line.length > LIMITS.string)
          limit("Console output limit reached.");
        queue({ op: "output", value: line });
        emit("line", n, "Append console output.");
        return undefined;
      }
      if (callee.receiver) {
        const h = heap.get(callee.receiver.ref)!;
        if (b === "push") {
          for (const v of args) {
            tick(n);
            write(callee.receiver, String(h.length), v, n);
          }
          return h.length;
        }
        if (b === "pop") {
          if (!h.length) return undefined;
          const k = String(h.length - 1),
            value = h.entries.get(k);
          h.entries.delete(k);
          h.length--;
          queue({
            op: "write",
            id: callee.receiver.ref,
            key: k,
            length: h.length,
          });
          trace.metrics.writes++;
          emit("write", n, `Remove #${callee.receiver.ref}[${k}].`, {
            object: callee.receiver.ref,
            key: k,
          });
          return value;
        }
      }
      return fault("unsupported", "This built-in is not callable.");
    }
    if (!isFn(callee))
      return fault("runtime error", "Value is not a function.");
    if (state.frames.length > LIMITS.calls)
      limit("Maximum call depth reached.");
    const previous = frame;
    frame = ++serial;
    const local = env(callee.env, frame);
    queue({ op: "frame", frame: { id: frame, name: callee.name, locals: {} } });
    callee.fn.params.forEach((p, i) => bind(local, p.name, args[i]));
    emit(
      "call",
      n,
      `Call ${callee.name}(${args.map((v) => display(encode(v))).join(", ")}).`,
    );
    trace.metrics.maxDepth = Math.max(
      trace.metrics.maxDepth,
      state.frames.length - 1,
    );
    const control = statement(callee.fn.body, local);
    const result = control?.type === "return" ? control.value : undefined;
    queue({ op: "pop", id: frame });
    emit(
      "return",
      callee.fn.body,
      `Return ${display(encode(result))} from ${callee.name}.`,
    );
    frame = previous;
    return result;
  }
  function expression(n: Ast, e: Env, asCallee = false): RuntimeValue {
    tick(n);
    switch (n.type) {
      case "Literal":
        return n.value as null | boolean | number | string;
      case "Identifier":
        return lookup(e, n.name).slot.value;
      case "ArrayExpression": {
        const entries: [string, RuntimeValue][] = [];
        n.elements.forEach((x, i) => {
          if (x) entries.push([String(i), expression(x, e)]);
        });
        return create("array", entries, n.elements.length);
      }
      case "ObjectExpression":
        return create(
          "object",
          n.properties.map((p) => [
            safeKey(
              p.key.type === "Identifier" ? p.key.name : String(p.key.value),
            ),
            expression(p.value as Ast, e),
          ]),
        );
      case "MemberExpression": {
        const value = read(
          expression(n.object, e),
          n.computed
            ? key(expression(n.property, e))
            : safeKey(n.property.name),
          n,
        );
        if (
          value &&
          typeof value === "object" &&
          "builtin" in value &&
          !asCallee
        )
          return fault(
            "unsupported",
            "Built-in methods must be called directly; extracting them is unsupported.",
          );
        return value;
      }
      case "CallExpression":
      case "NewExpression":
        return invoke(
          expression(n.callee, e, true),
          n.arguments.map((a) => expression(a, e)),
          n,
        );
      case "BinaryExpression": {
        const start = trace.events.length,
          a = expression(n.left, e),
          middle = trace.events.length,
          b = expression(n.right, e),
          result = binary(n.operator, a, b);
        if (["<", "<=", ">", ">=", "===", "!=="].includes(n.operator)) {
          const lastRead = (from: number, to: number) => {
            for (let i = to - 1; i >= from; i--) {
              const event = trace.events[i]!;
              if (
                event.kind === "read" &&
                event.object !== undefined &&
                event.key !== undefined
              )
                return { object: event.object, key: event.key };
            }
            return undefined;
          };
          const reads = [
            lastRead(start, middle),
            lastRead(middle, trace.events.length),
          ].filter((r): r is { object: number; key: string } => !!r);
          trace.metrics.comparisons++;
          emit(
            "compare",
            n,
            `Compare ${display(encode(a))} ${n.operator} ${display(encode(b))}: ${result}.`,
            { accesses: reads },
          );
        }
        return result;
      }
      case "LogicalExpression": {
        const a = expression(n.left, e);
        return n.operator === "&&"
          ? a && expression(n.right, e)
          : a || expression(n.right, e);
      }
      case "ConditionalExpression":
        return expression(
          expression(n.test, e) ? n.consequent : n.alternate,
          e,
        );
      case "UnaryExpression": {
        if (n.operator === "typeof" && n.argument.type === "Identifier") {
          let cursor: Env | undefined = e;
          while (cursor && !cursor.slots.has(n.argument.name))
            cursor = cursor.parent;
          if (!cursor) return "undefined";
        }
        const v = expression(n.argument, e);
        if (n.operator === "!") return !v;
        if (n.operator === "-") return -number(v);
        if (n.operator === "+") return number(v);
        return isFn(v) ||
          (v &&
            typeof v === "object" &&
            "builtin" in v &&
            !["Math", "console"].includes(v.builtin))
          ? "function"
          : isRef(v)
            ? "object"
            : typeof v;
      }
      case "AssignmentExpression": {
        const r = reference(n.left, e);
        const before = n.operator === "=" ? undefined : r.get();
        const right = expression(n.right, e);
        const v =
          n.operator === "="
            ? right
            : binary(n.operator.slice(0, -1), before, right);
        r.set(v);
        return v;
      }
      case "UpdateExpression": {
        const r = reference(n.argument, e),
          old = number(r.get()),
          next = old + (n.operator === "++" ? 1 : -1);
        r.set(next);
        return n.prefix ? next : old;
      }
      default:
        return fault("unsupported", `Unsupported expression ${n.type}.`);
    }
  }
  function prepare(body: Ast[], e: Env) {
    for (let node of body) {
      if (node.type === "ExportNamedDeclaration") node = node.declaration;
      if (node.type === "FunctionDeclaration")
        bind(e, node.id.name, { fn: node, env: e, name: node.id.name });
      if (node.type === "VariableDeclaration")
        for (const d of node.declarations)
          bind(e, d.id.name, undefined, node.kind === "const", false);
    }
  }
  function statement(n: Ast, e: Env): Control {
    tick(n);
    switch (n.type) {
      case "Program":
      case "BlockStatement": {
        const local = n.type === "Program" ? e : env(e);
        prepare(n.body, local);
        for (const child of n.body) {
          const c = statement(child, local);
          if (c) {
            if (n.type !== "Program") cleanup(local);
            return c;
          }
        }
        if (n.type !== "Program") cleanup(local);
        return;
      }
      case "FunctionDeclaration":
      case "EmptyStatement":
        return;
      case "ExportNamedDeclaration":
        return statement(n.declaration, e);
      case "VariableDeclaration":
        for (const d of n.declarations) {
          if (!e.slots.has(d.id.name))
            bind(e, d.id.name, undefined, n.kind === "const", false);
          const value = d.init ? expression(d.init, e) : undefined,
            slot = e.slots.get(d.id.name)!;
          slot.value = value;
          slot.initialized = true;
          queue({
            op: "local",
            frame: e.frame,
            name: label(e, d.id.name),
            value: encode(value),
          });
          trace.metrics.writes++;
          emit("assign", d, `Set ${d.id.name} to ${display(encode(value))}.`);
        }
        return;
      case "ExpressionStatement":
        emit("line", n, `Execute line ${n.loc.start.line}.`);
        expression(n.expression, e);
        return;
      case "IfStatement":
        emit("line", n, `Check condition on line ${n.loc.start.line}.`);
        if (expression(n.test, e)) return statement(n.consequent, e);
        if (n.alternate) return statement(n.alternate, e);
        return;
      case "ForStatement": {
        let local = env(e);
        if (n.init) {
          if (n.init.type === "VariableDeclaration") statement(n.init, local);
          else expression(n.init, local);
        }
        {
          while (!n.test || expression(n.test, local)) {
            tick(n);
            emit("line", n, `Enter loop on line ${n.loc.start.line}.`);
            const c = statement(n.body, local);
            if (c?.type === "return") {
              cleanup(local);
              return c;
            }
            if (c?.type === "break") break;
            // A fresh lexical environment per iteration preserves let captures.
            const next = env(e);
            for (const [name, slot] of local.slots)
              bind(next, name, slot.value, slot.constant, slot.initialized);
            cleanup(local);
            local = next;
            if (n.update) expression(n.update, local);
          }
        }
        cleanup(local);
        return;
      }
      case "WhileStatement":
        while (expression(n.test, e)) {
          tick(n);
          emit("line", n, `Enter loop on line ${n.loc.start.line}.`);
          const c = statement(n.body, e);
          if (c?.type === "return") return c;
          if (c?.type === "break") break;
        }
        return;
      case "ReturnStatement": {
        const value = n.argument ? expression(n.argument, e) : undefined;
        emit("line", n, `Return expression = ${display(encode(value))}.`);
        return { type: "return", value };
      }
      case "BreakStatement":
        return { type: "break" };
      case "ContinueStatement":
        return { type: "continue" };
      case "ThrowStatement": {
        const v = expression(n.argument, e);
        const message = isRef(v) ? heap.get(v.ref)?.entries.get("message") : v;
        return fault("runtime error", `Thrown: ${display(encode(message))}`);
      }
      default:
        return fault("unsupported", `Unsupported statement ${n.type}.`);
    }
  }
  try {
    const ast = javascriptAnalysis.parse(request.source);
    current = ast;
    onRunning?.();
    trace.estimate = javascriptAnalysis.estimate(ast, request.entry);
    if (trace.estimate.time === "O(n)") {
      const arrays = trace.estimate.variables.every((bound) => {
        const path = bound.split(".").slice(1, -1);
        let collection: unknown = request.input;
        for (const property of path) {
          if (
            !collection ||
            typeof collection !== "object" ||
            !Object.hasOwn(collection, property)
          )
            return false;
          collection = (collection as Record<string, unknown>)[property];
        }
        return Array.isArray(collection);
      });
      if (!arrays)
        trace.estimate = unknownEstimate(
          "The selected input does not satisfy the array-bound assumptions of the static rule.",
        );
    }
    if (
      new TextEncoder().encode(JSON.stringify(request.input)).byteLength >
      LIMITS.input
    )
      limit("Input exceeds 64 KiB.");
    const root = env();
    queue({ op: "frame", frame: { id: 0, name: "Program", locals: {} } });
    for (const b of ["Math", "console", "Error"])
      bind(root, b, { builtin: b }, true);
    bind(root, "undefined", undefined, true);
    bind(root, "NaN", NaN, true);
    bind(root, "Infinity", Infinity, true);
    const value = input(request.input);
    trace.metrics.inputSize = inputNodes;
    statement(ast, root);
    const entry = lookup(root, request.entry).slot.value;
    trace.result = encode(invoke(entry, [value], isFn(entry) ? entry.fn : ast));
    emit("line", current ?? ast, `Completed: ${display(trace.result)}.`);
    trace.message = "Local trace completed. This is not a grading result.";
  } catch (e) {
    const error =
      e instanceof TraceFault
        ? e
        : new TraceFault(
            "runtime error",
            "The interpreter could not complete this program.",
          );
    trace.outcome = error.outcome;
    trace.message = error.message.slice(0, 500);
    trace.partial = trace.events.length > 0;
    // Never flush unrecorded mutations after a resource limit; the last valid event is the boundary.
    if (current && error.outcome === "runtime error") {
      try {
        emit("exception", current, trace.message);
      } catch {
        /* retain the bounded prefix */
      }
    }
    delete trace.result;
  }
  return trace;
}
